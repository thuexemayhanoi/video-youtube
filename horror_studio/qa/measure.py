"""From motion_v5/engine/qa.py (youtube-phimtruong 3f6e7a6); horror thresholds and the flash count are new.

Measures, not opinions. Every number here is read from the finished pixels
or samples. They decide whether a shot is rendered again; they never award a
PASS for looks or acting, which stays a human decision."""

from pathlib import Path

import cv2
import numpy as np


def picture(frames):
    """frames: uint8 (n,h,w,3)."""
    small = np.stack([cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA) for f in frames]).astype(np.float32)
    lum = small @ np.array([0.3, 0.59, 0.11], np.float32)
    d = np.abs(np.diff(lum, axis=0)).mean((1, 2))
    m = lum.mean((1, 2))
    jump = np.abs(m[2:] - 2 * m[1:-1] + m[:-2]) if len(m) > 2 else np.zeros(1)
    # A horror picture is dark on purpose, so what counts is whether the brightest twentieth can still be read.
    read = np.percentile(lum.reshape(len(lum), -1), 95, axis=1)
    return dict(frames=len(frames), mean=round(float(lum.mean()), 1), darkest=round(float(m.min()), 1), readable=round(float(np.median(read)), 1),
                unreadable=int((read < 22).sum()), frozen=int((d < 0.06).sum()),
                flicker=round(float(np.percentile(jump, 95)), 3), biggest_cut=round(float(d.max() / max(np.median(d), 1e-3)), 1))


class Who:
    """Is this still the same person? OpenCV's SFace (Apache-2.0): cosine of two
    face prints; its authors put the line between two people at 0.363."""

    def __init__(self, models):
        self.net = cv2.FaceRecognizerSF.create(str(Path(models) / "sface" / "face_recognition_sface_2021dec.onnx"), "")

    def print(self, rgb, p):
        five = [p[[0, 6, 12, 18]].mean(0), p[[24, 30, 36, 42]].mean(0), p[202], p[48], p[66]]
        five = sorted(five[:2], key=lambda q: q[0]) + [five[2]] + sorted(five[3:], key=lambda q: q[0])
        lo, hi = p.min(0), p.max(0)
        box = np.array([[*lo, *(hi - lo), *np.concatenate(five), 1.0]], np.float32)
        return self.net.feature(self.net.alignCrop(rgb[..., ::-1].copy(), box)).copy()

    def same(self, a, b):
        return float(self.net.match(a, b, cv2.FaceRecognizerSF_FR_COSINE))


def face(nets, frames, guess, portrait, models, loud=None, stride=1):
    """Eyes, lips and identity read back from the rendered film."""
    eye, lip, ident, pts = [], [], [], None
    who = Who(models)
    still = np.clip(portrait.rgb, 0, 255).astype(np.uint8)
    ref = who.print(still, portrait.pts)
    box = guess
    for j, f in enumerate(frames[::stride]):
        pts = nets.landmarks(f, box, 3 if pts is None else 1)
        c = (pts.max(0) + pts.min(0)) / 2
        box = (c[0], c[1], float(np.ptp(pts[:, 1])) * 0.75)
        d = lambda a, b: np.linalg.norm(pts[a] - pts[b])
        eye.append((d(6, 18) / d(0, 12) + d(30, 42) / d(24, 36)) / 2)
        lip.append(d(90, 102) / d(48, 66))
        if j % 4 == 0:
            ident.append(who.same(ref, who.print(f, pts)))
    eye, lip, ident = np.array(eye), np.array(lip), np.array(ident)
    out = dict(eye_open=round(float(np.median(eye)), 3), blinks=int(((eye[1:] < 0.45 * np.median(eye)) & (eye[:-1] >= 0.45 * np.median(eye))).sum()),
               lip_range=round(float(np.ptp(lip)), 3), same_person=round(float(np.median(ident)), 3), same_person_worst=round(float(ident.min()), 3),
               eye_vs_still=round(float(np.percentile(eye, 75) / max(1e-3, float(np.mean(portrait.eye_ratio)))), 2))
    if loud is not None and loud.max() > 0:
        l = loud[::stride][: len(lip)]
        best = max(((np.corrcoef(np.roll(lip, -k)[8:-8], l[8:-8])[0, 1], k) for k in range(-6, 7)), key=lambda q: q[0])
        out.update(lip_voice_corr=round(float(best[0]), 3), lip_lag_frames=int(best[1] * stride))
    return out, dict(eye=eye, lip=lip)


def flashes(frames, fps):
    """General flashes, simplified from WCAG 2.3.1: a quarter of the picture swings by a tenth, up then down."""
    y = np.stack([cv2.cvtColor(cv2.resize(f, (160, 90), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY) for f in frames]).astype(np.float32) / 255
    ev, ref = [], y[0].copy()
    for i in range(1, len(y)):
        d = y[i] - ref
        up, dn = (d > 0.1).mean() >= 0.25, (d < -0.1).mean() >= 0.25
        if up or dn:
            if not ev or ev[-1][1] != (1 if up else -1):
                ev.append((i, 1 if up else -1))
            ref = y[i].copy()
    at = [i for i, _ in ev[1::2]]
    return dict(count=len(at), worst_second=max([sum(a <= b < a + fps for b in at) for a in at], default=0))


def verdict(sh, m):
    """Technical faults that trigger another take. `quiet: true` on a shot allows a held picture."""
    p, bad = m["picture"], []
    if sh["kind"] != "card":
        if p["frozen"] > (0.5 if sh.get("quiet") else 0.05) * p["frames"] + 2:
            bad.append("frozen")
        if p["unreadable"] > 0.35 * p["frames"] and not sh.get("dark_ok"):
            bad.append("too_dark")
        if p["flicker"] > 6 and not sh.get("weather", {}).get("bolts"):
            bad.append("flicker")
    if m["flash"]["worst_second"] > 3:
        bad.append("unsafe_flash")
    f = m.get("face")
    if f:
        if f.get("same_person", 1) < 0.5 or f.get("same_person_worst", 1) < 0.363:
            bad.append("face_drift")
        # Fear that does not reach the eyes is not fear. Lowered eyes are allowed when the action asks for them.
        q, need = sh.get("actor", {}), {"terror": 1.22, "fear": 1.12}
        if q.get("beat") not in ("look_down", "look_up", "nod") and q.get("mood") in need and f.get("eye_vs_still", 9) < need[q["mood"]] and f.get("eye_open", 0) < 0.46:
            bad.append("flat_fear")
        if "lip_voice_corr" in f and f["lip_voice_corr"] < 0.25:
            bad.append("lips_off_voice")
        if abs(f.get("lip_lag_frames", 0)) > 4:
            bad.append("lip_lag")
    return bad


def sound(path):
    """Loudness as a broadcaster would read it."""
    import re
    import subprocess

    t = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    t = t[t.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s*(-?[\d.]+)", t)[1])
    return dict(lufs=g("I"), true_peak=g("Peak"), range=g("LRA"))
