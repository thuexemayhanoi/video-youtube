#!/usr/bin/env python3
"""horror_narrate.py - Vietnamese horror narration: VieNeu-TTS (offline, Apache-2.0) + emotion FX.

Input lines.json:
[
 {"id": "N1", "text": "Hồi nhỏ, bà tôi hay dặn... đừng bao giờ quay đầu lại.", "voice": "Ngọc Linh",
  "emotion": "kể chuyện"},
 {"id": "G1", "text": "Ngân ơi...", "voice": "Đoan Trang", "emotion": "ma gọi"}
]
  python horror_narrate.py lines.json -o voice_out/ [--seed 7] [--fx-amount 0.7]
Writes voice_out/<id>.wav (48 kHz stereo, FX applied), voice_out/<id>_dry.wav and lines_out.json
(durations measured from the files). Pause markup inside text:
  "..."  -> 0.7 s suspense pause      "—" -> 0.35 s      "[pause=1.5]" -> exact pause
  "(thở)" -> inserted breath (synthesized), never read aloud
Requires the 'vieneu-tts' skill (installed venv ~/.vieneu-tts) and 'emotional-voice-acting'.
"""
import argparse, json, os, re, subprocess, sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000


def find_skill(name):
    repo = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(HERE))))  # repo root when vendored in studio/skills/
    roots = [os.environ.get("HORROR_SKILLS_ROOT", ""), os.path.dirname(os.path.dirname(HERE)),
             os.path.join(repo, "vendor"), os.path.join(repo, "studio", "skills"),
             os.path.expanduser("~/.claude/skills"), "/mnt/skills/user", "/mnt/skills/public"]
    import glob
    roots += glob.glob(os.path.expanduser("~/.claude/skills/synced/*"))
    for r in roots:
        p = os.path.join(r, name, "scripts")
        if r and os.path.isdir(p):
            return p
    raise SystemExit(f"skill '{name}' not found; install it (see SKILL.md)")


def vieneu_python():
    for p in (os.environ.get("VIENEU_PY", ""), os.path.expanduser("~/.vieneu-tts/venv/bin/python"),
              os.path.expanduser("~/.vieneu-tts/venv/Scripts/python.exe")):
        if p and os.path.exists(p):
            return p
    raise SystemExit("VieNeu venv not found: run <vieneu-tts>/scripts/install.sh first")


def split_pauses(text):
    """Return list of ('say', str) / ('pause', seconds) / ('breath', seconds)."""
    text = text.replace("…", "...")
    tokens = re.split(r"(\[pause=[0-9.]+\]|\.\.\.|—|\(thở\))", text)
    out = []
    for tok in tokens:
        if not tok or not tok.strip():
            continue
        if tok.startswith("[pause="):
            out.append(("pause", float(tok[7:-1])))
        elif tok == "...":
            if out and out[-1][0] == "say":
                out[-1] = ("say", out[-1][1].rstrip(" ,") + ".")
            out.append(("pause", 0.7))
        elif tok == "—":
            out.append(("pause", 0.35))
        elif tok == "(thở)":
            out.append(("breath", 0.9))
        else:
            out.append(("say", tok.strip(" ,")))
    return [o for o in out if not (o[0] == "say" and not re.search(r"\w", o[1]))]


def load(path):
    sr, x = wavfile.read(path)
    kind, bits = x.dtype.kind, x.dtype.itemsize * 8
    x = x.astype(np.float64)
    if kind == "i":
        x /= float(2 ** (bits - 1))
    if x.ndim > 1:
        x = x.mean(axis=1)
    return signal.resample_poly(x, SR, sr) if sr != SR else x


def breath(d, rng):
    n = int(d * SR)
    tt = np.arange(n) / SR
    env = np.sin(np.pi * tt / d) ** 1.5
    sos = signal.butter(2, [600 / (SR / 2), 3200 / (SR / 2)], btype="band", output="sos")
    return signal.sosfilt(sos, rng.standard_normal(n)) * env * 0.05


def synth_line(line, out_dir, vpy, vtts, seed):
    rng = np.random.default_rng(seed)
    from importlib import util
    spec = util.spec_from_file_location("voice_fx", os.path.join(find_skill("emotional-voice-acting"), "voice_fx.py"))
    vfx = util.module_from_spec(spec)
    spec.loader.exec_module(vfx)
    plan = vfx.EMOTION_PLAN.get(line.get("emotion", "kể chuyện"), vfx.EMOTION_PLAN["kể chuyện"])
    speed = line.get("speed", plan["speed"])
    parts, segs, pos = [], [], 0
    for k, (kind, val) in enumerate(split_pauses(line["text"])):
        if kind == "say":
            seg = os.path.join(out_dir, f"{line['id']}_seg{k}.wav")
            cmd = [vpy, os.path.join(vtts, "vieneu_tts.py"), "say", val, "-o", seg, "--voice", line.get("voice", "Ngọc Linh"),
                   "--speed", str(speed), "--seed", str(seed)]
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode not in (0, 2) or not os.path.exists(seg):
                raise SystemExit(f"TTS failed for {line['id']}: {r.stderr[-400:]}")
            a = load(seg)
            segs.append({"text": val, "start": round(pos / SR, 3), "end": round((pos + len(a)) / SR, 3)})
            parts.append(a)
            parts.append(np.zeros(int(plan["pause_comma"] * SR)))
            pos += len(a) + int(plan["pause_comma"] * SR)
            continue
        elif kind == "pause":
            parts.append(np.zeros(int(val * SR)))
            pos += int(val * SR)
        else:
            b = breath(val, rng)
            parts.append(b)
            pos += len(b)
    dry = np.concatenate(parts) if parts else np.zeros(SR)
    dry = dry / (np.max(np.abs(dry)) + 1e-9) * 0.9
    dry_path = os.path.join(out_dir, f"{line['id']}_dry.wav")
    wavfile.write(dry_path, SR, dry.astype(np.float32))
    wet = vfx.apply(dry, line.get("fx", plan["preset"]), float(line.get("fx_amount", 0.7)), seed)
    path = os.path.join(out_dir, f"{line['id']}.wav")
    wavfile.write(path, SR, wet.astype(np.float32))
    fx_name = line.get("fx", plan["preset"])
    offset = 0.6 if fx_name == "ghost" else 0.0  # ghost preset adds a 0.6 s reverse pre-echo
    for sg in segs:
        sg["start"] = round(sg["start"] + offset, 3)
        sg["end"] = round(sg["end"] + offset, 3)
    return {**line, "segments": segs, "file": os.path.abspath(path), "dry": os.path.abspath(dry_path), "seconds": round(len(wet) / SR, 3), "speed": speed,
            "fx": line.get("fx", plan["preset"])}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lines")
    ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--seed", type=int, default=7)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    lines = json.load(open(a.lines, encoding="utf-8"))
    vpy, vtts = vieneu_python(), find_skill("vieneu-tts")
    res = [synth_line(l, a.out, vpy, vtts, a.seed) for l in lines]
    json.dump(res, open(os.path.join(a.out, "lines_out.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"ok": True, "lines": len(res), "total_s": round(sum(r["seconds"] for r in res), 2)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
