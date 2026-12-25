"""Short thủy mặc có lời thoại nhân vật: mỗi nhân vật một giọng VieNeu, miệng (bộ phận `jaw`) mở theo tiếng.

Luồng: kịch bản -> Opus viết storyboard có thoại (người kể, linh thú, người đi núi) -> VieNeu đọc từng câu
(offline, CPU) -> đường bao âm lượng từng câu điều khiển góc hàm -> dựng khung hình như cine.py -> MP4.
Chỉ dùng Claude API cho chữ và rig; giọng, nhạc, gió tạo trên máy.
"""
from __future__ import annotations

import glob
import json
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from . import cine
from .cine import (ACTIONS, CAMERAS, CH, CW, FPS, FX, H, KIND_ACTIONS, SR, W, XF, Fonts, _ease, _snow, camera_box,
                   draw_fx, load_audio, mist_layer, music, seal, text_center, wind)
from .inkwash import paint
from .render import write_srt
from .rig import pose, wave_amp
from .writer import DEFAULT_MODEL, prepare_credentials

SPEAKERS = ["narrator", "creature", "traveler"]
END_DUR, MAX_SEC = 3.0, 54.5
# Người kể là MC nữ Thu Hà, khoá theo channels/linh-thu-thuy-mac/voices/voice_bible.json (N01). Người đi núi cố định cả series; mỗi linh thú chọn một giọng hợp tính cách, không dùng giọng nền của MC.
CAST_FIXED = {"narrator": {"voice": "Quỳnh Anh", "speed": 0.93}, "traveler": {"voice": "Xuân Vĩnh", "speed": 1.0}}
CREATURE_VOICES = {
    "Ngọc Linh": ("nữ, trầm, huyền bí", 0.88), "Đoan Trang": ("nữ, trong, cao ngạo", 0.92),
    "Ngọc Huyền": ("nữ, trẻ, trong trẻo", 0.95), "Thanh Bình": ("nam, già, uy nghiêm", 0.88),
    "Thái Sơn": ("nam, trầm, cổ xưa", 0.86), "Quốc Tuấn": ("nam, mạnh, dữ dội", 0.92),
    "Quang Sơn": ("nam, miền Trung, hoang dã", 0.9),
}


def cast_for(sb: dict) -> dict:
    v = sb.get("creature_voice") or "Ngọc Linh"
    if v == CAST_FIXED["narrator"]["voice"]:  # storyboard cũ: nhường giọng này cho MC
        v = "Ngọc Huyền"
    return {**CAST_FIXED, "creature": {"voice": v, "speed": CREATURE_VOICES.get(v, ("", 0.9))[1]}}
SUB_COLOR = {"narrator": (255, 255, 255, 255), "creature": (246, 196, 182, 255), "traveler": (240, 226, 176, 255)}

TALK_SCHEMA = json.loads(json.dumps(cine.SB_SCHEMA))
_shot = TALK_SCHEMA["properties"]["shots"]["items"]
_shot["properties"].pop("narration")
_shot["required"] = [r if r != "narration" else "lines" for r in _shot["required"]]
TALK_SCHEMA["required"].append("creature_voice")
TALK_SCHEMA["properties"]["creature_voice"] = {"type": "string", "enum": list(CREATURE_VOICES)}
_shot["properties"]["lines"] = {"type": "array", "items": {
    "type": "object", "additionalProperties": False, "required": ["speaker", "text"],
    "properties": {"speaker": {"type": "string", "enum": SPEAKERS}, "text": {"type": "string"}}}}

TALK_SYSTEM_HEAD = """You are the director of a Vietnamese YouTube Shorts channel of animated Chinese ink-wash (水墨) myth films.
Turn the given trailer script into a STORYBOARD for a 45-55 second vertical animated short with SPOKEN DIALOGUE.

Principles:
- The characters TALK to each other on screen; a narrator only frames the scene (opening line, one bridge, the
  closing question). Speakers: "narrator", "creature" (the myth creature, who speaks with an uncanny human voice),
  "traveler" (a young scholar crossing the mountains). Every line is short, natural spoken Vietnamese
  (max 14 words), the kind of line an actor says, not an essay. 8 to 12 lines in total, at most 95 words in all.
  Creature lines: few, slow, enigmatic. Traveler lines: curious, afraid, brave.
- Show, don't tell. Characters MOVE in every shot (walk, turn, fan tails, appear from mist).
- A character who speaks in a shot must be IN that shot, large enough to see the mouth (size 0.38-0.62),
  x between 0.25 and 0.75, doing a calm action (idle, look_back, sit, walk slowly). Put two speakers facing each
  other (creature on one side facing the traveler, traveler on the other side facing the creature).
  Use camera static, push_in or pull_out for dialogue shots; pans and wide shots for shots without speech.
- 7 to 8 shots, 4-8 seconds each. Keep the script's facts: what classical texts record vs. what the channel invents
  (the narrator says which part is the channel's invention).
- Shot 1 is a hook in the first 2 seconds (striking motion + a 3-6 word caption). The last shot ends on a question.
  Other captions are empty.
- Actors: "creature" and "traveler". Coordinates are fractions of the frame: x 0 (left) .. 1 (right), y = where the
  feet touch the ground, 0.55..0.95. size = puppet height as a fraction of frame height (0.15 far .. 0.7 close-up).
  For walk/run actions from and to differ; for others they are equal. run_off ends outside the frame.
- Actions: idle, walk, enter_walk, run_off, tails_fan, look_back, sit, appear. Cameras: push_in, pull_out, pan_left,
  pan_right, rise, sink, static. fx: snowfall, footprints, mist, dusk.
- landscape: English keywords for the painted background (e.g. "snow mountain moon pine", "cliff mist").
- end_title: the long film title (Vietnamese). end_line: one short line, e.g. "Phim dài sắp ra mắt".
- creature_voice: the voice that fits the creature (VOICES below)."""


TALK_SYSTEM = TALK_SYSTEM_HEAD + "\nVOICES: " + "; ".join(f"{k} = {v[0]}" for k, v in CREATURE_VOICES.items())


def storyboard(script: dict, kind: str = "quadruped", model: str | None = None) -> tuple[dict, dict]:
    import anthropic
    prepare_credentials()
    client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    body = json.dumps({k: script.get(k) for k in ("title", "description", "scenes")}, ensure_ascii=False)
    body += (f"\n\nThe creature puppet is a {kind}. Allowed actions for the creature: {KIND_ACTIONS[kind]}. "
             "The traveler can idle, walk, enter_walk, run_off, look_back. Flying actors may use y as low as 0.2.")
    with client.messages.stream(model=model, max_tokens=16000, system=TALK_SYSTEM,
                                output_config={"effort": "high", "format": {"type": "json_schema",
                                                                            "schema": TALK_SCHEMA}},
                                messages=[{"role": "user", "content": body}]) as st:
        msg = st.get_final_message()
    text = next(b.text for b in msg.content if b.type == "text")
    return json.loads(text), {"input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens}


# ---------------- giọng ----------------
def _vieneu() -> tuple[str, str]:
    py = os.environ.get("VIENEU_PY") or str(Path.home() / ".vieneu-tts/venv/bin/python")
    sc = os.environ.get("VIENEU_SCRIPT")
    if not sc:
        hits = glob.glob(str(Path.home() / ".claude/plugins/**/vieneu-tts/scripts/vieneu_tts.py"), recursive=True)
        hits += glob.glob(str(Path(__file__).resolve().parent.parent / "vendor/vieneu-tts/scripts/vieneu_tts.py"))
        sc = hits[0] if hits else ""
    if not (Path(py).exists() and sc):
        raise RuntimeError("Chưa cài VieNeu (đặt VIENEU_PY và VIENEU_SCRIPT)")
    return py, sc


def voice_lines(shots: list, cast: dict, out: Path) -> dict:
    """Đọc mọi câu thoại bằng VieNeu, trả {id: mảng float32 44.1 kHz}."""
    items = []
    for si, s in enumerate(shots):
        for li, L in enumerate(s["lines"]):
            c = cast.get(L["speaker"], cast["narrator"])
            items.append({"id": f"s{si}_l{li}", "text": L["text"], "voice": c["voice"], "speed": c.get("speed", 1.0)})
    out.mkdir(parents=True, exist_ok=True)
    (out / "lines.json").write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
    py, sc = _vieneu()
    r = subprocess.run([py, sc, "lines", str(out / "lines.json"), str(out)], capture_output=True, text=True)
    if r.returncode not in (0, 2):
        raise RuntimeError(r.stderr[-2000:])
    return {it["id"]: load_audio(out / f"{it['id']}.wav") for it in items}


def mouth_env(a: np.ndarray) -> np.ndarray:
    """Độ mở miệng 0..1 cho từng khung hình (RMS cửa sổ 1/FPS, làm mượt, chuẩn hóa theo đỉnh của câu)."""
    hop = SR // FPS
    n = max(1, len(a) // hop)
    rms = np.array([math.sqrt(float(np.mean(a[i * hop:(i + 1) * hop] ** 2)) + 1e-12) for i in range(n)])
    rms = np.convolve(rms, [0.25, 0.5, 0.25], "same")
    pk = np.percentile(rms, 95) or 1.0
    m = np.clip((rms / pk - 0.12) / 0.88, 0, 1)
    # khép miệng giữa các âm tiết cho rõ nhịp
    return m ** 0.8


def plan(sb: dict, cast: dict, tmp: Path, have_voice: bool = True) -> list[dict]:
    shots = [dict(s) for s in sb["shots"]]
    audio = voice_lines(shots, cast, tmp / "voices") if have_voice else {}
    for si, s in enumerate(shots):
        t, prev, timed = 0.45, None, []
        for li, L in enumerate(s["lines"]):
            a = audio.get(f"s{si}_l{li}")
            dur = len(a) / SR if a is not None else 0.38 * len(L["text"].split()) + 0.3
            if prev is not None:
                t += 0.28 if prev == L["speaker"] else 0.5
            timed.append({**L, "start": t, "dur": dur, "audio": a,
                          "mouth": mouth_env(a) if a is not None else None})
            t += dur
            prev = L["speaker"]
        s["_lines"] = timed
        s["_end"] = t
        s["_dur"] = max(float(s["seconds"]), t + 0.9) + XF
    # Master Matrix: short 45-55 s, kể cả khung kết. Rút phần lặng, không cắt lời.
    total = sum(s["_dur"] for s in shots) - XF * (len(shots) - 1) + END_DUR
    if total > MAX_SEC:
        slack = [max(0.0, s["_dur"] - (s["_end"] + 0.5 + XF)) for s in shots]
        k = min(1.0, (total - MAX_SEC) / (sum(slack) or 1))
        for s, sl in zip(shots, slack):
            s["_dur"] -= sl * k
    return shots


def _speaking(s: dict, who: str, t: float) -> tuple[float, str]:
    """(độ mở miệng 0..1, kiểu câu: '?' hỏi, '!' kêu, '.' thường, '' không nói)."""
    for L in s["_lines"]:
        if L["speaker"] == who and L["start"] <= t < L["start"] + L["dur"]:
            txt = L["text"].strip()
            kind = "?" if txt.endswith("?") else ("!" if "!" in txt else ".")
            if L["mouth"] is None:  # máy thử không có giọng: nhép theo nhịp âm tiết
                return 0.5 + 0.5 * math.sin((t - L["start"]) * 2 * math.pi * 3.2), kind
            k = int((t - L["start"]) * FPS)
            return float(L["mouth"][min(k, len(L["mouth"]) - 1)]), kind
    return 0.0, ""


def _listening(s: dict, who: str, t: float) -> bool:
    return any(L["speaker"] not in (who, "narrator") and L["start"] <= t < L["start"] + L["dur"] + 0.4
               for L in s["_lines"])


# ---------------- dựng ----------------
def render_talk(script: dict, sb: dict, channel: dict, rigs: dict, out_dir: Path, preset="medium",
                cast: dict | None = None, have_voice: bool = True) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    cast = cast or cast_for(sb)
    fonts = Fonts(channel)
    tmp = Path(tempfile.mkdtemp())
    shots = plan(sb, cast, tmp, have_voice)
    end_dur = END_DUR
    snow, mist = _snow(), mist_layer()
    video = tmp / "v.mp4"
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", preset, "-crf", "20",
                           "-pix_fmt", "yuv420p", str(video)], stdin=subprocess.PIPE)
    cues, t0, prev_tail, thumb = [], 0.0, [], None
    xf_n = int(XF * FPS)
    for si, s in enumerate(shots):
        world = paint(s["landscape"], (CW, CH), seed=si).convert("RGB")
        if "dusk" in s["fx"]:
            world = Image.blend(world, Image.new("RGB", world.size, (60, 52, 50)), 0.25)
        nfr = int(s["_dur"] * FPS)
        frames_out = []
        for fi in range(nfr):
            t, u = fi / FPS, fi / max(1, nfr - 1)
            canvas = world.copy().convert("RGBA")
            if "footprints" in s["fx"]:
                cd = ImageDraw.Draw(canvas, "RGBA")
                for k in range(int(18 * min(1.0, u * 1.4))):
                    px_, py_ = CW * (0.2 + 0.035 * k), CH * (0.86 - 0.012 * k) + (14 if k % 2 else -14)
                    cd.ellipse([px_ - 11, py_ - 7, px_ + 11, py_ + 7], fill=(40, 36, 34, 150))
            for a in _stage(s["actors"]):
                rig = rigs.get(a["who"])
                if not rig:
                    continue
                act = a["action"]
                uu = _ease(u) if act in ("walk", "enter_walk", "run_off", "slither", "swim", "crawl", "fly") else u
                x = a["from_x"] + (a["to_x"] - a["from_x"]) * uu
                y = a["from_y"] + (a["to_y"] - a["from_y"]) * uu
                px = int(min(1500, max(160, a["size"] * CH * 0.82)))
                ang, dy = pose(rig, act, t, u)
                m, kind = _speaking(s, a["who"], t)
                if "jaw" in rig.parts:
                    ang["jaw"] = (28 if kind == "!" else 24) * m
                # biểu cảm: gật theo nhịp nói, ngẩng đầu khi hỏi, hất mạnh khi kêu, nghiêng đầu khi nghe
                head = ang.get("head", 0) + 2.5 * m * math.sin(t * 7)
                if kind == "?":
                    head -= 5
                elif kind == "!":
                    head += 3 * m * math.sin(t * 11)
                elif not kind and _listening(s, a["who"], t):
                    head += 4
                ang["head"] = head
                if act == "leap":
                    y -= 0.28 * math.sin(math.pi * min(1.0, u * 1.1))
                im = rig.render(ang, px, dy, flip=a["facing"] == "left", t=t, wave=wave_amp(rig, act))
                if act == "appear":
                    k = _ease(u * 1.6)
                    im = im.filter(ImageFilter.GaussianBlur(10 * (1 - k)))
                    im.putalpha(im.getchannel("A").point(lambda v, k=k: int(v * k)))
                wx = CW * 0.09 + x * CW * 0.82 - px / 2
                wy = CH * 0.09 + y * CH * 0.82 - px * 0.9
                canvas.alpha_composite(im, (int(wx), int(wy)))
            bx, by, bw, bh = camera_box(s["camera"], u)
            fr = canvas.crop((int(bx), int(by), int(bx + bw), int(by + bh))).resize((W, H), Image.BICUBIC)
            if "mist" in s["fx"] or "snowfall" in s["fx"]:
                off = int((t * 30 + si * 200) % W)
                fr.alpha_composite(mist.crop((off, 0, off + W, H)))
            draw_fx(fr, s["fx"], t + si * 3, snow)
            if "rain" in s["landscape"] and "no rain" not in s["landscape"]:
                _rain(fr, t + si * 3)
            if s["caption"] and t < s["_dur"] - XF:
                text_center(ImageDraw.Draw(fr, "RGBA"), 300, s["caption"], fonts.bold(78))
            frames_out.append(fr)
        for L in s["_lines"]:
            cues.append((t0 + L["start"], t0 + L["start"] + L["dur"] + 0.15, L["text"], L["speaker"]))
        for k, fr in enumerate(frames_out):
            if k < len(prev_tail):
                fr = Image.blend(prev_tail[k], fr, (k + 1) / (len(prev_tail) + 1))
            if si == len(shots) - 1 or k < nfr - xf_n:
                ff.stdin.write(_subs(fr, cues, t0 + k / FPS, fonts).convert("RGB").tobytes())
        prev_tail = frames_out[-xf_n:] if si < len(shots) - 1 else []
        if thumb is None and any(L["speaker"] == "creature" for L in s["_lines"]):
            thumb = frames_out[len(frames_out) // 2].copy()
        s["_t0"] = t0
        t0 += s["_dur"] - XF
    t0 += XF
    last = frames_out[-1]
    for k in range(int(end_dur * FPS)):
        a = _ease(k / (FPS * 0.8))
        fr = Image.blend(last, Image.new("RGBA", (W, H), (18, 15, 13, 255)), 0.55 * a)
        d = ImageDraw.Draw(fr, "RGBA")
        y = text_center(d, 760, sb["end_title"], fonts.bold(72), fill=(255, 255, 255, int(255 * a)))
        text_center(d, y + 40, sb["end_line"], fonts.reg(48), fill=(214, 95, 75, int(255 * a)))
        seal(d)
        ff.stdin.write(fr.convert("RGB").tobytes())
    ff.stdin.close()
    ff.wait()
    total = t0 + end_dur

    n = int(SR * total)
    voice = np.zeros(n, np.float32)
    for s in shots:
        for L in s["_lines"]:
            if L["audio"] is not None:
                i = int((s["_t0"] + L["start"]) * SR)
                a = L["audio"][:max(0, n - i)]
                voice[i:i + len(a)] += a * (10 ** (-20 / 20) / (np.sqrt(np.mean(a ** 2)) + 1e-9))
    env = np.convolve((np.abs(voice) > 0.01).astype(np.float32), np.ones(int(SR * 0.4)) / (SR * 0.4), "same")
    duck = 1 - 0.65 * np.clip(env * 3, 0, 1)
    mix = voice + 0.12 * music(total)[:n] * duck + 0.03 * wind(total)[:n]
    fade = np.ones(n, np.float32)
    fade[-int(SR * 2):] = np.linspace(1, 0, int(SR * 2))
    wav = tmp / "a.f32"
    wav.write_bytes((mix * fade).astype(np.float32).tobytes())
    out = out_dir / "video.mp4"
    master = _master(wav, tmp)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(master),
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    "-shortest", "-movflags", "+faststart", str(out)], check=True)
    write_srt([(a, b, txt) for a, b, txt, _ in cues], out_dir / "subtitles.vi.srt")
    th = (thumb or frames_out[len(frames_out) // 2]).copy()
    text_center(ImageDraw.Draw(th, "RGBA"), 260, script["title"], fonts.bold(84))
    th.convert("RGB").save(out_dir / "thumbnail.jpg", quality=88)
    (out_dir / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"duration_sec": round(total, 2), "shots": len(shots),
            "lines": sum(len(s["_lines"]) for s in shots)}


def _rain(fr: Image.Image, t: float, n: int = 160):
    """Mưa nét bút mảnh, xiên, rơi theo thời gian."""
    d = ImageDraw.Draw(fr, "RGBA")
    rng = np.random.default_rng(5)
    xs, ys, sp = rng.uniform(0, W, n), rng.uniform(0, H, n), rng.uniform(900, 1500, n)
    for x, y, v in zip(xs, ys, sp):
        yy = (y + v * t) % (H + 120) - 60
        xx = (x - 0.18 * v * t) % W
        d.line([(xx, yy), (xx - 9, yy + 46)], fill=(70, 66, 62, 90), width=2)


def _lufs(p: Path, raw: bool = False) -> float:
    inp = ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(p)] if raw else ["-i", str(p)]
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *inp, "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float([ln for ln in e.splitlines() if ln.strip().startswith("I:")][-1].split()[1])


def _master(raw: Path, tmp: Path, target: float = -14.0) -> Path:
    """Đưa về −14 LUFS: tăng/giảm tuyến tính + limiter đỉnh −1,5 dBTP, đo lại và bù tối đa 3 lượt."""
    out, gain = tmp / "master.wav", target - _lufs(raw, raw=True)
    for _ in range(3):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw),
                        "-af", f"volume={gain:.2f}dB,alimiter=limit=0.79:attack=3:release=60:level=false",
                        "-ar", "48000", "-c:a", "pcm_s24le", str(out)], check=True)
        err = target - _lufs(out)
        if abs(err) < 0.4:
            break
        gain += err
    return out


def _stage(actors: list) -> list:
    """Giữ nhân vật trong khung: không cắt chân, hai người đối thoại đứng tách nhau, cỡ vừa để thấy miệng."""
    out = [dict(a) for a in actors]
    for a in out:
        if a["action"] in ("fly", "leap"):
            a["size"] = min(a["size"], 0.42)
        for k in ("from_y", "to_y"):
            if a["action"] not in ("fly", "leap"):
                a[k] = min(a[k], 0.86 if a["size"] < 0.4 else 0.83)
            a[k] = max(a[k], 0.9 * a["size"] + 0.1)  # đầu/cánh không ra khỏi mép trên
    still = [a for a in out if a["from_x"] == a["to_x"] and a["action"] not in ("run_off", "enter_walk")]
    if len(out) >= 2 and len(still) >= 2:
        still.sort(key=lambda a: a["from_x"])
        for a, x in zip((still[0], still[-1]), (0.27, 0.75)):
            a["size"] = min(a["size"], 0.36 if a["who"] == "creature" else 0.42)
            a["from_x"] = a["to_x"] = x
            a["facing"] = "right" if x < 0.5 else "left"
    return out


def _subs(fr: Image.Image, cues, t: float, fonts: Fonts) -> Image.Image:
    for a, b, txt, who in cues:
        if a <= t < b:
            fr = fr.copy()
            text_center(ImageDraw.Draw(fr, "RGBA"), 560, txt, fonts.bold(54), fill=SUB_COLOR[who])
            break
    return fr


if __name__ == "__main__":  # thử nhanh: python -m ytstudio.talk script.json storyboard.json out/
    sys.exit("dùng qua ytstudio task hoặc script thử")
