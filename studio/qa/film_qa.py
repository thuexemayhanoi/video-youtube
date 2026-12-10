#!/usr/bin/env python3
"""film_qa.py - one-pass automated QA for a rendered film (no network, no paid API).

Usage:  python3 studio/qa/film_qa.py FILM.mp4 [--out DIR] [--sheet N] [--target-lufs -14]
Writes  DIR/<name>.qa.json, DIR/<name>.qa.md and DIR/<name>.sheet.jpg (contact sheet).
Exit:   0 PASS, 2 WARN, 1 FAIL.

Checks (single ffmpeg decode): container/codec/res/fps/duration, integrated loudness +
true peak (ebur128), black segments, frozen segments, silences. Thresholds are tuned for
YouTube animation: freezes and silences are WARN (held shots and pauses are legitimate),
black frames inside the film and loudness/true-peak out of range are FAIL.
"""
import argparse, json, os, re, subprocess, sys

def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)

def probe(path):
    r = sh(["ffprobe", "-v", "error", "-show_entries",
            "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels,pix_fmt",
            "-of", "json", path])
    if r.returncode:
        raise SystemExit(f"ffprobe failed: {r.stderr.strip()}")
    j = json.loads(r.stdout)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    f = j["format"]
    fps = None
    if v and "/" in v.get("r_frame_rate", ""):
        n, d = v["r_frame_rate"].split("/")
        fps = round(float(n) / float(d), 3) if float(d) else None
    return {"duration": float(f.get("duration", 0)), "size_mib": round(int(f.get("size", 0)) / 2**20, 1),
            "video": v and {"codec": v["codec_name"], "w": v["width"], "h": v["height"], "fps": fps, "pix_fmt": v.get("pix_fmt")},
            "audio": a and {"codec": a["codec_name"], "rate": int(a.get("sample_rate", 0)), "ch": a.get("channels")}}

def analyse(path, has_audio):
    vf = "blackdetect=d=0.5:pic_th=0.98:pix_th=0.10,freezedetect=n=0.003:d=3"
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vf", vf]
    if has_audio:
        cmd += ["-af", "silencedetect=n=-50dB:d=3,ebur128=peak=true"]
    else:
        cmd += ["-an"]
    cmd += ["-f", "null", "-"]
    err = sh(cmd).stderr
    black = [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", err)]
    fz_s = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", err)]
    fz_e = [float(x) for x in re.findall(r"freeze_end: ([\d.]+)", err)]
    si_s = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    si_e = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    out = {"black": black, "freeze": list(zip(fz_s, fz_e + [None] * (len(fz_s) - len(fz_e)))),
           "silence": list(zip(si_s, si_e + [None] * (len(si_s) - len(si_e))))}
    summ = err[err.rfind("Summary:"):] if "Summary:" in err else ""
    m = re.search(r"I:\s+(-?[\d.]+) LUFS", summ); out["lufs"] = float(m.group(1)) if m else None
    m = re.search(r"LRA:\s+([\d.]+) LU", summ); out["lra"] = float(m.group(1)) if m else None
    m = re.search(r"True peak:\s+Peak:\s+(-?[\d.inf]+) dBFS", summ, re.S); out["true_peak"] = float(m.group(1)) if m else None
    return out

def sheet(path, dur, dst, n):
    cols = 4 if n >= 8 else n
    rows = -(-n // cols)
    tmp = dst + ".d"; os.makedirs(tmp, exist_ok=True)
    frames = []
    for i in range(n):
        t = dur * (i + 0.5) / n
        p = os.path.join(tmp, f"{i:02d}.jpg")
        sh(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", path, "-frames:v", "1",
            "-vf", f"scale=480:-2,drawtext=text='{int(t//60):02d}\\:{t%60:04.1f}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6", p])
        if os.path.exists(p): frames.append(p)
    if frames:
        inp = sum((["-i", p] for p in frames), [])
        chain = "".join(f"[{i}:v]" for i in range(len(frames))) + f"concat=n={len(frames)}:v=1:a=0,tile={cols}x{rows}"
        sh(["ffmpeg", "-v", "error", "-y", *inp, "-filter_complex", chain, "-frames:v", "1", "-q:v", "3", dst])
    for p in frames: os.remove(p)
    os.rmdir(tmp)
    return dst if os.path.exists(dst) else None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("film"); ap.add_argument("--out"); ap.add_argument("--sheet", type=int, default=12)
    ap.add_argument("--target-lufs", type=float, default=-14.0); ap.add_argument("--lufs-tol", type=float, default=1.5)
    ap.add_argument("--max-tp", type=float, default=-1.0); ap.add_argument("--min-height", type=int, default=720)
    a = ap.parse_args()
    out = a.out or os.path.dirname(os.path.abspath(a.film)); os.makedirs(out, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.film))[0]
    p = probe(a.film); an = analyse(a.film, bool(p["audio"]))
    checks = []
    def chk(name, ok, level, detail): checks.append({"check": name, "status": "PASS" if ok else level, "detail": detail})
    v = p["video"] or {}
    chk("video stream", bool(v), "FAIL", v)
    chk("resolution", v.get("h", 0) >= a.min_height, "FAIL", f"{v.get('w')}x{v.get('h')}")
    chk("fps", (v.get("fps") or 0) >= 23.9, "FAIL", v.get("fps"))
    chk("pix_fmt yuv420p", v.get("pix_fmt") == "yuv420p", "WARN", v.get("pix_fmt"))
    chk("audio stream", bool(p["audio"]), "FAIL", p["audio"])
    if p["audio"]:
        L = an["lufs"]; chk("loudness", L is not None and abs(L - a.target_lufs) <= a.lufs_tol, "FAIL", f"{L} LUFS (target {a.target_lufs}±{a.lufs_tol})")
        T = an["true_peak"]; chk("true peak", T is not None and T <= a.max_tp + 0.3, "FAIL", f"{T} dBTP (max {a.max_tp})")
        long_sil = [s for s in an["silence"] if s[1] and s[1] - s[0] >= 3]
        chk("no long silence", not long_sil, "WARN", long_sil[:5])
    D = p["duration"]
    inner_black = [b for b in an["black"] if b[0] > 1.0 and b[1] < D - 1.0]
    long_black = [b for b in inner_black if b[1] - b[0] >= 1.5]
    chk("no black gap >= 1.5 s inside film", not long_black, "FAIL", long_black[:5])
    chk("short dark frames (title cards/act breaks: eyeball)", not [b for b in inner_black if b not in long_black], "WARN",
        [b for b in inner_black if b not in long_black][:5])
    long_fz = [f for f in an["freeze"] if (f[1] or D) - f[0] >= 6]
    chk("no frozen picture >= 6 s", not long_fz, "WARN", long_fz[:5])
    sh_path = sheet(a.film, D, os.path.join(out, name + ".sheet.jpg"), a.sheet) if a.sheet else None
    verdict = "FAIL" if any(c["status"] == "FAIL" for c in checks) else "WARN" if any(c["status"] == "WARN" for c in checks) else "PASS"
    rep = {"film": os.path.abspath(a.film), "verdict": verdict, "probe": p, "analysis": an, "checks": checks, "contact_sheet": sh_path}
    with open(os.path.join(out, name + ".qa.json"), "w") as f: json.dump(rep, f, indent=1)
    md = [f"# QA {name}: **{verdict}**", "", f"{D:.1f} s · {p['size_mib']} MiB · {v.get('w')}x{v.get('h')} @ {v.get('fps')} · "
          f"{an.get('lufs')} LUFS · TP {an.get('true_peak')} · LRA {an.get('lra')}", "", "| Check | Status | Detail |", "|---|---|---|"]
    md += [f"| {c['check']} | {c['status']} | {str(c['detail'])[:120]} |" for c in checks]
    with open(os.path.join(out, name + ".qa.md"), "w") as f: f.write("\n".join(md) + "\n")
    print("\n".join(md))
    sys.exit({"PASS": 0, "WARN": 2, "FAIL": 1}[verdict])

if __name__ == "__main__":
    main()
