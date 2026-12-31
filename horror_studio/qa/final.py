"""Last look at the finished file by machine: format, length, sound, sync of scares, held and black pictures.
It never says PASS for acting or fright: `status` is at best READY-FOR-REVIEW, a person gives the score."""

import json
import re
import subprocess

from engine.cfg import FPS, SIZES


def check(film, path, snd, clear, shots):
    E, N = [], []
    q = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)], capture_output=True, text=True).stdout)
    v = next(s for s in q["streams"] if s["codec_type"] == "video")
    a = next((s for s in q["streams"] if s["codec_type"] == "audio"), None)
    want = sum(s["frames"] for s in film["shots"])
    got = int(v.get("nb_frames", 0))
    info = dict(size=f"{v['width']}x{v['height']}", fps=v["r_frame_rate"], frames=got, seconds=round(float(q["format"]["duration"]), 2), mib=round(int(q["format"]["size"]) / 2 ** 20, 1))
    if (v["width"], v["height"]) != SIZES["final"]:
        N.append(f"size {info['size']}: a draft, not the 1920x1080 delivery")
    if v["r_frame_rate"] != f"{FPS}/1":
        E.append(f"frame rate {v['r_frame_rate']}")
    if got != want:
        E.append(f"{got} frames, {want} planned")
    if a is None:
        E.append("no sound")
    elif abs(float(a["duration"]) - want / FPS) > 0.08:
        E.append("sound and picture differ in length")
    if abs(snd["lufs"] + 14) > 1:
        E.append(f"loudness {snd['lufs']} LUFS, wanted -14 +-1")
    if snd["true_peak"] > -1:
        E.append(f"true peak {snd['true_peak']} dBTP, wanted <= -1")
    for c in clear:
        if c["over_db"] < 5:
            E.append(f"line at {c['at']}s only {c['over_db']} dB above the rest: {c['text']}")
        elif c["over_db"] < 8:
            N.append(f"line at {c['at']}s {c['over_db']} dB above the rest")
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vf", "scale=320:-2,blackdetect=d=0.10:pix_th=0.05,freezedetect=n=0.0006:d=1.2", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    calm = [(s["start"] / FPS, (s["start"] + s["frames"]) / FPS) for s in film["shots"] if s.get("quiet") or s["kind"] == "card" or s.get("dark_ok")]
    ok = lambda t: any(x - 0.3 <= t <= y + 0.3 for x, y in calm)
    for x, _ in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", e):
        if not ok(float(x)):
            E.append(f"black picture at {float(x):.2f}s")
    for x in re.findall(r"freeze_start: ([\d.]+)", e):
        if not ok(float(x)):
            E.append(f"picture stands still from {float(x):.2f}s")
    cuts = [s["start"] / FPS for s in film["shots"]]
    at = {s["id"]: s["start"] / FPS for s in film["shots"]}
    for m in film.get("music", []):
        if m["type"] == "stinger":
            t = at[m["from"]] + m.get("at", 0)
            if not m.get("inside") and min(abs(t - c) for c in cuts) > 2.5 / FPS:
                E.append(f"stinger at {t:.2f}s is not on a cut")
    for s, m in zip(film["shots"], shots):
        if m["faults"]:
            E.append(f"{s['id']}: {', '.join(m['faults'])}")
    return dict(status="HOLD" if E else "READY-FOR-REVIEW", errors=E, warnings=N, film=info, sound=snd, lines=clear, shots=shots)
