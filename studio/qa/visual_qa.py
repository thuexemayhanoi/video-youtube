#!/usr/bin/env python3
"""Visual QA for rendered films (adds to film_qa.py; it does not replace any of its checks).

  python3 studio/qa/visual_qa.py film.mp4 [--heads heads.jsonl ...] [--plan plan.json] [--events events.json]
         [--vo vo.json] [--stepped 12] [--json out.json]

One pass over the picture at 160x90 (grey) measures, per frame, the change to the previous frame, then reports:
  black      runs of near-black frames (>= 0.5 s) outside the first/last second (fades)
  frozen     runs without change >= 2 s while the film is not supposed to hold (a stuck render, a lost chunk)
  judder     uneven cadence: repeated frames on a 2-3-2-3 pattern (12 steps/s shown at 30 fps) instead of steady twos
  glitch     single-frame spikes: a frame unlike both neighbours while they match each other (flash, garbage, seam slip)
  seams      chunk boundaries (plan.json) whose change is far above the local motion (a jump where chunks meet)
  head_crop  sampled frames where a character's head box (render_v2 heads.jsonl) is cut by the top/side of the frame
  lipsync    spoken lines (events.json + vo.json): the voice must start within 120 ms of the mouth (only when given)
Verdict: exit 1 on a hard fail (black/frozen/glitch/seam), 2 on warnings (judder, head crop, lip-sync), 0 clean.
"""
import argparse, json, math, subprocess, sys
import numpy as np

W, H = 160, 90


def probe(f):
    s = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate,nb_frames:format=duration",
                                   "-of", "json", f], capture_output=True, text=True, check=True).stdout)
    n, d = s["streams"][0]["r_frame_rate"].split("/"); return float(n) / float(d), float(s["format"]["duration"])


def frames(f):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H: break
        yield np.frombuffer(b, np.uint8).astype(np.float32) / 255
    p.wait()


def runs(mask, fps, min_s):
    out, i, n = [], 0, len(mask)
    while i < n:
        if mask[i]:
            j = i
            while j < n and mask[j]: j += 1
            if (j - i) / fps >= min_s: out.append([round(i / fps, 2), round(j / fps, 2)])
            i = j
        else: i += 1
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("mp4"); ap.add_argument("--heads", nargs="*", default=[]); ap.add_argument("--plan")
    ap.add_argument("--events"); ap.add_argument("--vo"); ap.add_argument("--stepped", type=float, default=0, help="steps/s of a stepped look (claymation 12)")
    ap.add_argument("--json"); a = ap.parse_args()
    fps, dur = probe(a.mp4)
    mean, d1, d2 = [], [], []          # luma mean; |f(i)-f(i-1)|; |f(i)-f(i-2)|
    p1 = p2 = None
    for fr in frames(a.mp4):
        mean.append(float(fr.mean()))
        d1.append(float(np.abs(fr - p1).mean()) if p1 is not None else 0.0)
        d2.append(float(np.abs(fr - p2).mean()) if p2 is not None else 0.0)
        p2, p1 = p1, fr
    n = len(mean); mean, d1, d2 = map(np.array, (mean, d1, d2))
    rep = {"file": a.mp4, "fps": fps, "frames": n, "duration": round(dur, 2), "checks": {}}
    C = rep["checks"]; hard, warn = [], []
    # black (ignore the first/last second: fades)
    blk = runs((mean < .03) & (np.arange(n) > fps) & (np.arange(n) < n - fps), fps, .5)
    C["black"] = {"runs": blk}; hard += ["black"] if blk else []
    # frozen: no change for >= 2 s (a stepped look changes every 2-3 frames, so it never trips this)
    still = d1 < .0008; still[0] = False
    frz = runs(still, fps, 2.0); C["frozen"] = {"runs": frz}; hard += ["frozen"] if frz else []
    # cadence. Clean looks: lengths of runs of identical pictures (a 2-3-2-3 mix = judder). Grainy looks (claymation) change
    # every frame through the grain, so there the steps show only as a rhythm in the frame differences: the spectrum of d1 has
    # its peak at 1/2 cycle per frame for steady twos, at 1/5 and 2/5 for 12 steps shown at 30 fps (2-3 pulldown).
    rep_lens = []; k = 1
    for i in range(1, n):
        if d1[i] < .0008: k += 1
        else: rep_lens.append(k); k = 1
    rep_lens.append(k)
    hist = {str(x): rep_lens.count(x) for x in sorted(set(rep_lens)) if x <= 6}
    moving = [x for x in rep_lens if x <= 6]
    twos, threes = moving.count(2), moving.count(3)
    steps = twos + threes   # only a pattern: a few repeats (a held pose, a cut) are not a cadence
    uneven = steps >= 10 and steps > .1 * len(moving) and min(twos, threes) > .15 * steps
    spec = {}
    if n > 24:
        x = d1[2:] - d1[2:].mean(); X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; fr = np.fft.rfftfreq(len(x))
        band = lambda f0: float(X[np.abs(fr - f0) < .02].sum() / max(1e-12, X[fr > .05].sum()))
        spec = {"share_at_1/2": round(band(.5), 3), "share_at_1/5+2/5": round(band(.2) + band(.4), 3)}
    stepped = a.stepped
    if not stepped and a.plan:
        try: stepped = {"claymation": 12}.get(json.load(open(a.plan)).get("look"), 0)
        except Exception: pass
    pulldown = bool(stepped) and abs(fps / stepped - round(fps / stepped)) > .01   # e.g. 12 steps/s at 30 fps
    C["cadence"] = {"repeat_run_histogram": hist, "uneven_2_3": bool(uneven), "spectrum": spec, "stepped_per_s": stepped,
                    "pulldown": pulldown, "note": f"{stepped} steps/s at {fps:g} fps" if stepped else "full motion"}
    measured = spec.get("share_at_1/5+2/5", 0) > .35   # bench: claymation 30 fps 0.43 (v1 0.86), 24 fps 0.06, smooth looks ≤ 0.11
    C["cadence"]["pulldown_measured"] = measured
    if uneven or pulldown or measured: warn.append("judder")
    # glitch spikes: frame unlike both neighbours (d1[i], d1[i+1] high) while neighbours agree (d2[i+1] low)
    sp = []
    for i in range(1, n - 1):
        lo = d2[i + 1]; hi = min(d1[i], d1[i + 1])
        if hi > .06 and lo < hi * .25: sp.append(round(i / fps, 2))
    C["glitch"] = {"frames_s": sp[:50], "count": len(sp)}; hard += ["glitch"] if sp else []
    # seams at chunk boundaries
    if a.plan:
        P = json.load(open(a.plan)); bad = []; checked = 0
        ch = P.get("chunks", [])
        for prev, c in zip(ch, ch[1:]):
            # a boundary that is also a shot cut is meant to change; only a shot split across two chunks must be continuous
            if not (prev.get("shots") and c.get("shots") and prev["shots"][-1] == c["shots"][0]): continue
            f = int(c["f0"] * fps / P["fps"]) if P["fps"] != fps else c["f0"]
            if f >= n or f < 3: continue
            checked += 1
            loc = np.median(d1[max(1, f - 12):min(n, f + 12)])
            if d1[f] > max(.02, 6 * loc): bad.append({"frame": f, "jump": round(float(d1[f]), 4), "local": round(float(loc), 4)})
        C["seams"] = {"boundaries": max(0, len(ch) - 1), "inside_shot_checked": checked, "bad": bad}; hard += ["seams"] if bad else []
    # head crop from the renderer's projected head boxes
    if a.heads:
        # the shot's subject (heads.jsonl "focus") must keep the whole head in frame; a partner partly in frame (dirty single,
        # over-the-shoulder) is counted apart as information. Without a focus every head counts as a subject.
        tot = cut = ptot = pcut = 0; ex = []
        for hf in a.heads:
            for line in open(hf):
                r = json.loads(line); foc = r.get("focus")
                for who, (x0, y0, x1, y1) in r["heads"].items():
                    vis_w = max(0, min(1, x1) - max(0, x0)); vis_h = max(0, min(1, y1) - max(0, y0))
                    area = max(1e-6, (x1 - x0) * (y1 - y0)); inside = vis_w * vis_h / area
                    if inside < .25: continue          # (almost) off screen: not a crop, the character is just out of shot
                    bad = inside < .92 or y0 < -.01    # part of the head outside the frame (top cut is the classic error)
                    if foc and who != foc: ptot += 1; pcut += bad; continue
                    tot += 1
                    if bad:
                        cut += 1; ex.append({"t": r["t"], "who": who, "inside": round(inside, 2)}) if len(ex) < 30 else None
        rate = cut / max(1, tot)
        C["head_crop"] = {"samples": tot, "cropped": cut, "rate": round(rate, 3), "examples": ex, "partner_samples": ptot, "partner_cut": pcut}
        if rate > .05: warn.append("head_crop")
    # lip-sync: voice onset vs the line start the mouth animation uses
    if a.vo:
        vo = json.load(open(a.vo)); sr = 16000
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", a.mp4, "-vn", "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"], capture_output=True).stdout
        x = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768; hop = sr // 100
        env = np.sqrt(np.convolve(x * x, np.ones(hop) / hop, "same")[::hop] + 1e-12); db = 20 * np.log10(env)
        off = []
        for v in vo:
            i0 = int(v["start"] * 100); seg = db[max(0, i0 - 30):i0 + 60]
            if len(seg) < 10: continue
            thr = np.median(db[max(0, i0 - 100):i0 - 20]) + 10 if i0 > 120 else -40
            on = next((j for j, e in enumerate(seg) if e > thr), None)
            if on is not None: off.append(round((on - 30) / 100, 2))
        late = [o for o in off if abs(o) > .12]
        C["lipsync"] = {"lines": len(vo), "measured": len(off), "median_offset_s": float(np.median(off)) if off else None, "out_of_sync": len(late)}
        if off and len(late) > .1 * len(off): warn.append("lipsync")
    rep["hard_fail"] = hard; rep["warnings"] = warn
    rep["verdict"] = "FAIL" if hard else "WARN" if warn else "PASS"
    out = json.dumps(rep, indent=1)
    if a.json: open(a.json, "w").write(out)
    print(out); sys.exit(1 if hard else 2 if warn else 0)


if __name__ == "__main__":
    main()
