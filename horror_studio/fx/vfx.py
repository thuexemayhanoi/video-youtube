#!/usr/bin/env python3
"""vfx.py - horror visual effects in post, CPU only (OpenCV uint8 + LUTs, no models, no paid services).

  python vfx.py in.mp4|frames_dir -o out.mp4|out_frames/ --fx fx.json [--fps 24] [--size 1280x720] [--seed 1]
  python vfx.py --check-flash out.mp4                     # photosensitive-epilepsy guard (Harding-style)
  python vfx.py --demo -o demo.mp4                        # every effect on a generated plate, one per second

fx.json = list of layers applied in order; each has "type", optional "start"/"end" seconds (default whole shot),
"fade" seconds, "amount" 0..1 and its own keys:
  ghost        {"layer": dir_or_png (RGBA), "opacity": 0.6, "pos": [x,y] (0..1), "scale": 1, "stutter": 3,
                "wrap": 0.5, "desat": 0.7, "blur": 0}       composite a figure: colour-matched, light-wrapped, grain-matched
  apparition   {"layer": ..., "flicker": 0.6}               figure that blinks in and out on held frames
  chroma       {"px": 3}                                    radial chromatic aberration (cheap lens)
  vhs          {"lines": 0.35, "bleed": 2, "noise": 0.25, "tracking": 0.4, "stamp": "22:47 12-07-1998"}
  glitch       {"rate": 4, "blocks": 12}                    block displacement + RGB split bursts
  stutter      {"hold": 3}                                  hold every frame N frames (uncanny, stop-motion entity)
  echo         {"trail": 0.55, "decay": 0.8}                time smear / ghost trails
  warp         {"strength": 6, "scale": 40, "region": [x,y,r]}  heat-haze distortion (a presence in the room)
  eye_glow     {"points": [[x,y],[x,y]], "radius": 6, "color": [180,255,255]} (or "auto": true via MediaPipe)
  dust         {"count": 120, "beam": [x0,y0,x1,y1]}         floating motes in a light shaft
  shadow_creep {"speed": 0.25}                              darkness closing in from the frame edges
  burn         {"color": [40,120,255]}                      film burn / light leak
  flash        {"at": [3.2], "frames": 1, "layer": png}     subliminal 1-frame insert (checked for safety)
  bloom        {"threshold": 200, "size": 25}               glow around practical lights
Finishing (grain, fog, vignette, LUT, flicker) belongs to horror-lighting/scripts/grade.py - not duplicated here.
"""
import argparse
import glob
import json
import math
import os
import subprocess
import sys

import cv2
import numpy as np


# ---------------------------------------------------------------- IO
def read_frames(src, size=None):
    if os.path.isdir(src):
        for f in sorted(glob.glob(os.path.join(src, "*.png")) + glob.glob(os.path.join(src, "*.jpg"))):
            im = cv2.imread(f)
            yield cv2.resize(im, size, interpolation=cv2.INTER_AREA) if size and im.shape[1::-1] != size else im
        return
    cap = cv2.VideoCapture(src)
    while True:
        ok, im = cap.read()
        if not ok:
            break
        yield cv2.resize(im, size, interpolation=cv2.INTER_AREA) if size and im.shape[1::-1] != size else im
    cap.release()


def probe(src):
    if os.path.isdir(src):
        files = sorted(glob.glob(os.path.join(src, "*.png")) + glob.glob(os.path.join(src, "*.jpg")))
        h, w = cv2.imread(files[0]).shape[:2]
        return w, h, len(files), None
    cap = cv2.VideoCapture(src)
    w, h = int(cap.get(3)), int(cap.get(4))
    n, fps = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)), cap.get(cv2.CAP_PROP_FPS)
    cap.release()
    return w, h, n, fps


class FrameDir:
    """Output to a folder of PNGs (so horror-lighting/grade.py can run next, as the SKILL recommends)."""

    def __init__(self, path):
        self.path, self.i = path, 0
        os.makedirs(path, exist_ok=True)

    def write(self, im):
        self.i += 1
        cv2.imwrite(os.path.join(self.path, f"f{self.i:05d}.png"), im)

    def close(self):
        pass


class Writer:
    def __init__(self, path, w, h, fps, audio_from=None):
        cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}",
               "-r", str(fps), "-i", "-"]
        if audio_from and not os.path.isdir(audio_from):
            cmd += ["-i", audio_from, "-map", "0:v", "-map", "1:a?", "-c:a", "copy"]
        cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-shortest", path]
        self.p = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    def write(self, im):
        self.p.stdin.write(np.ascontiguousarray(im).tobytes())

    def close(self):
        self.p.stdin.close()
        self.p.wait()


class Layer:
    """RGBA source (png or folder of pngs, looping) for ghost/apparition/flash."""

    def __init__(self, path):
        self.files = sorted(glob.glob(os.path.join(path, "*.png"))) if os.path.isdir(path) else [path]
        self.cache = {}

    def get(self, i):
        f = self.files[i % len(self.files)]
        if f not in self.cache:
            im = cv2.imread(f, cv2.IMREAD_UNCHANGED)
            if im.shape[2] == 3:  # no alpha: luminance key (white figure on black)
                a = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
                im = np.dstack([im, a])
            self.cache[f] = im
            if len(self.cache) > 64:
                self.cache.pop(next(iter(self.cache)))
        return self.cache[f]


# ---------------------------------------------------------------- helpers
def env(t, fx):
    s, e, fd = fx.get("start", 0), fx.get("end", 1e9), max(1e-3, fx.get("fade", 0.0))
    if t < s or t > e:
        return 0.0
    k = min(1.0, (t - s) / fd, (e - t) / fd) if fx.get("fade") else 1.0
    return max(0.0, min(1.0, k)) * fx.get("amount", 1.0)


def composite(plate, rgba, opacity, pos=(0.5, 0.5), scale=1.0, wrap=0.5, desat=0.7, blur=0.0, rng=None):
    H, W = plate.shape[:2]
    g = rgba
    if scale != 1.0:
        g = cv2.resize(g, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR)
    gh, gw = g.shape[:2]
    x0, y0 = int(pos[0] * W - gw / 2), int(pos[1] * H - gh / 2)
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + gw), min(H, y0 + gh)
    if xa >= xb or ya >= yb:
        return plate
    g = g[ya - y0:yb - y0, xa - x0:xb - x0]
    col, a = g[..., :3].astype(np.float32), g[..., 3].astype(np.float32) / 255.0
    if blur > 0:
        col = cv2.GaussianBlur(col, (0, 0), blur)
        a = cv2.GaussianBlur(a, (0, 0), blur)
    bg = plate[ya:yb, xa:xb].astype(np.float32)
    # colour match: pull the figure toward the plate's mean colour and exposure, then desaturate
    gray = cv2.cvtColor(col.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)[..., None]
    col = col * (1 - desat) + gray * desat
    pm, gm = bg.reshape(-1, 3).mean(0), col.reshape(-1, 3).mean(0) + 1e-3
    col = col * (0.6 + 0.4 * pm / gm)
    # light wrap: blurred background bleeds over the figure edges (sits in the plate instead of on top)
    if wrap > 0:
        edge = np.clip(a - cv2.erode(a, np.ones((5, 5), np.uint8)), 0, 1)[..., None]
        col = col * (1 - wrap * edge) + cv2.GaussianBlur(bg, (0, 0), 6) * wrap * edge
    al = (a * opacity)[..., None]
    out = plate.copy()
    out[ya:yb, xa:xb] = np.clip(bg * (1 - al) + col * al, 0, 255).astype(np.uint8)
    return out


# ---------------------------------------------------------------- effects (frame-level)
def fx_chroma(im, k, fx, st):
    px = fx.get("px", 3) * k
    if px < 0.3:
        return im
    h, w = im.shape[:2]
    b, g, r = cv2.split(im)

    def zoom(c, s):
        M = cv2.getRotationMatrix2D((w / 2, h / 2), 0, s)
        return cv2.warpAffine(c, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return cv2.merge([zoom(b, 1 - px / w), g, zoom(r, 1 + px / w)])


def fx_vhs(im, k, fx, st):
    h, w = im.shape[:2]
    rng = st["rng"]
    out = im.copy()
    if "scan" not in st:
        st["scan"] = np.tile(((np.arange(h) % 2) * 255).astype(np.uint8)[:, None], (1, w))
    out = cv2.addWeighted(out, 1.0, cv2.merge([st["scan"]] * 3), -0.12 * fx.get("lines", 0.35) * k, 0)
    ycc = cv2.cvtColor(out, cv2.COLOR_BGR2YCrCb)
    bl = int(fx.get("bleed", 2) * k * 3) * 2 + 1
    ycc[..., 1] = cv2.blur(ycc[..., 1], (bl, 1))
    ycc[..., 2] = cv2.blur(ycc[..., 2], (bl, 1))
    sh = int(2 * k)
    ycc[..., 1] = np.roll(ycc[..., 1], sh, axis=1)
    out = cv2.cvtColor(ycc, cv2.COLOR_YCrCb2BGR)
    if rng.random() < fx.get("tracking", 0.4) * k * 0.3:  # tracking band rolls through
        y = rng.integers(0, h)
        hh = int(h * rng.uniform(0.02, 0.08))
        band = out[y:y + hh]
        out[y:y + hh] = np.roll(band, int(rng.integers(-w // 30, w // 30)), axis=1)
        noise = rng.integers(0, 255, band.shape[:2], dtype=np.uint8)
        out[y:y + hh] = cv2.addWeighted(out[y:y + hh], 0.7, cv2.merge([noise] * 3), 0.3, 0)
    nz = rng.normal(0, 18 * fx.get("noise", 0.25) * k, (h, w)).astype(np.int16)
    out = np.clip(out.astype(np.int16) + nz[..., None], 0, 255).astype(np.uint8)
    if fx.get("stamp"):
        cv2.putText(out, fx["stamp"], (int(w * 0.06), int(h * 0.92)), cv2.FONT_HERSHEY_SIMPLEX, h / 900, (40, 40, 40), 4, cv2.LINE_AA)
        cv2.putText(out, fx["stamp"], (int(w * 0.06), int(h * 0.92)), cv2.FONT_HERSHEY_SIMPLEX, h / 900, (220, 230, 235), 2, cv2.LINE_AA)
    return out


def fx_glitch(im, k, fx, st):
    rng = st["rng"]
    if rng.random() > fx.get("rate", 4) / st["fps"] * k:
        return im
    h, w = im.shape[:2]
    out = im.copy()
    for _ in range(int(fx.get("blocks", 12) * rng.uniform(0.3, 1))):
        y, hh = rng.integers(0, h), rng.integers(2, max(3, h // 18))
        out[y:y + hh] = np.roll(out[y:y + hh], int(rng.integers(-w // 8, w // 8)), axis=1)
    b, g, r = cv2.split(out)
    s = int(rng.integers(3, 10))
    return cv2.merge([np.roll(b, -s, 1), g, np.roll(r, s, 1)])


def fx_stutter(im, k, fx, st):
    hold = max(1, int(fx.get("hold", 3)))
    if k <= 0:
        st.pop("held", None)
        return im
    if st["i"] % hold == 0 or "held" not in st:
        st["held"] = im
    return st["held"]


def fx_echo(im, k, fx, st):
    acc = st.get("acc")
    f = im.astype(np.float32)
    acc = f if acc is None else np.maximum(acc * fx.get("decay", 0.8), f) if fx.get("mode") == "max" else \
        acc * fx.get("decay", 0.8) + f * (1 - fx.get("decay", 0.8))
    st["acc"] = acc
    return cv2.addWeighted(im, 1 - fx.get("trail", 0.55) * k, acc.astype(np.uint8), fx.get("trail", 0.55) * k, 0)


def fx_warp(im, k, fx, st):
    h, w = im.shape[:2]
    if "grid" not in st:
        st["grid"] = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
        rng = st["rng"]
        st["nx"] = cv2.resize(rng.normal(0, 1, (h // 16 + 2, w // 16 + 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        st["ny"] = cv2.resize(rng.normal(0, 1, (h // 16 + 2, w // 16 + 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    gx, gy = st["grid"]
    t = st["t"]
    s = fx.get("strength", 6) * k
    mask = 1.0
    if fx.get("region"):
        cx, cy, r = fx["region"]
        mask = np.clip(1 - np.hypot(gx / w - cx, gy / h - cy) / r, 0, 1) ** 1.5
    dx = np.roll(st["nx"], int(t * 30) % h, axis=0) * s * mask
    dy = np.roll(st["ny"], int(t * 22) % w, axis=1) * s * mask
    return cv2.remap(im, gx + dx, gy + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def _auto_eyes(im, st):
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import mp_models as M
        if "fl" not in st:
            st["fl"] = M.face_landmarker(video=False)
        r = st["fl"].detect(M.mp_image(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)))
        if r.face_landmarks:
            lm = r.face_landmarks[0]
            return [[lm[468].x, lm[468].y], [lm[473].x, lm[473].y]] if len(lm) > 473 else [[lm[33].x, lm[33].y], [lm[263].x, lm[263].y]]
    except Exception as exc:
        st.setdefault("warn", str(exc))
    return []


def fx_eye_glow(im, k, fx, st):
    h, w = im.shape[:2]
    pts = _auto_eyes(im, st) if fx.get("auto") else fx.get("points", [])
    if not pts or k <= 0:
        return im
    glow = np.zeros_like(im)
    col = tuple(int(c) for c in fx.get("color", [180, 255, 255]))
    for x, y in pts:
        cv2.circle(glow, (int(x * w), int(y * h)), max(1, int(fx.get("radius", 6) * h / 720)), col, -1, cv2.LINE_AA)
    big = cv2.GaussianBlur(cv2.resize(glow, (w // 4, h // 4)), (0, 0), 3)
    glow = cv2.add(glow, cv2.resize(big, (w, h)), dtype=cv2.CV_8U)
    return cv2.add(im, (glow * k).astype(np.uint8))


def fx_dust(im, k, fx, st):
    h, w = im.shape[:2]
    rng = st["rng"]
    n = fx.get("count", 120)
    if "motes" not in st:
        st["motes"] = np.column_stack([rng.uniform(0, 1, n), rng.uniform(0, 1, n), rng.uniform(0.5, 2.5, n),
                                       rng.uniform(0, 6.28, n)])
    m = st["motes"]
    m[:, 0] += 0.0008 * np.sin(st["t"] * 0.7 + m[:, 3])
    m[:, 1] += 0.0006 * (0.4 + np.cos(st["t"] * 0.5 + m[:, 3]))
    m[:, :2] %= 1.0
    layer = np.zeros((h, w), np.uint8)
    for x, y, r, ph in m:
        cv2.circle(layer, (int(x * w), int(y * h)), int(r * h / 720 + 0.5), int(140 + 90 * math.sin(st["t"] * 2 + ph)), -1, cv2.LINE_AA)
    layer = cv2.GaussianBlur(layer, (0, 0), 1.2)
    if fx.get("beam"):
        x0, y0, x1, y1 = fx["beam"]
        beam = np.zeros((h, w), np.uint8)
        pts = np.array([[x0 * w - w * 0.05, y0 * h], [x0 * w + w * 0.05, y0 * h], [x1 * w + w * 0.15, y1 * h], [x1 * w - w * 0.15, y1 * h]], np.int32)
        cv2.fillPoly(beam, [pts], 255)
        beam = cv2.GaussianBlur(beam, (0, 0), w / 40)
        layer = cv2.multiply(layer, beam, scale=1 / 255)
    return cv2.add(im, cv2.merge([(layer * k * 0.6).astype(np.uint8)] * 3))


def fx_shadow_creep(im, k, fx, st):
    h, w = im.shape[:2]
    if "creep_noise" not in st:
        rng = st["rng"]
        st["creep_noise"] = cv2.resize(rng.random((24, 40)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        st["edge"] = np.minimum(np.minimum(xx / w, 1 - xx / w), np.minimum(yy / h, 1 - yy / h)) * 2
    prog = min(1.0, (st["t"] - fx.get("start", 0)) * fx.get("speed", 0.25)) * k
    d = st["edge"] + 0.25 * st["creep_noise"]
    mask = np.clip((prog * 1.1 - d) / 0.15, 0, 1)
    return (im.astype(np.float32) * (1 - 0.92 * mask[..., None])).astype(np.uint8)


def fx_burn(im, k, fx, st):
    h, w = im.shape[:2]
    t = st["t"]
    layer = np.zeros((h // 4, w // 4, 3), np.float32)
    col = np.array(fx.get("color", [40, 120, 255]), np.float32)
    for j in range(3):
        cx = 0.5 + 0.45 * math.sin(t * (0.4 + j * 0.23) + j * 2)
        cy = 0.5 + 0.4 * math.cos(t * (0.3 + j * 0.17) + j)
        cv2.circle(layer, (int(cx * w / 4), int(cy * h / 4)), int(h / 4 * (0.25 + 0.1 * j)), tuple(float(c) for c in col), -1)
    layer = cv2.GaussianBlur(layer, (0, 0), h / 20)
    layer = cv2.resize(layer, (w, h))
    return np.clip(im.astype(np.float32) + layer * k * 0.8, 0, 255).astype(np.uint8)


def fx_bloom(im, k, fx, st):
    h, w = im.shape[:2]
    small = cv2.resize(im, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    _, br = cv2.threshold(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), fx.get("threshold", 200), 255, cv2.THRESH_TOZERO)
    glow = cv2.GaussianBlur(cv2.merge([br] * 3), (0, 0), fx.get("size", 25) / 4)
    glow = cv2.multiply(glow, small, scale=1 / 255)
    return cv2.add(im, (cv2.resize(glow, (w, h)) * k).astype(np.uint8))


FRAME_FX = {"chroma": fx_chroma, "vhs": fx_vhs, "glitch": fx_glitch, "stutter": fx_stutter, "echo": fx_echo,
            "warp": fx_warp, "eye_glow": fx_eye_glow, "dust": fx_dust, "shadow_creep": fx_shadow_creep,
            "burn": fx_burn, "bloom": fx_bloom}


def process(frames, fx_list, fps, seed=1):
    states = [{"rng": np.random.default_rng(seed + i), "fps": fps} for i in range(len(fx_list))]
    layers = {i: Layer(fx["layer"]) for i, fx in enumerate(fx_list) if fx.get("layer")}
    for i, im in enumerate(frames):
        t = i / fps
        for j, fx in enumerate(fx_list):
            st = states[j]
            st.update(i=i, t=t)
            k = env(t, fx)
            typ = fx["type"]
            if typ in ("ghost", "apparition"):
                if k <= 0:
                    continue
                hold = fx.get("stutter", 1 if typ == "ghost" else 3)
                src = layers[j].get((i // hold) * hold)
                op = fx.get("opacity", 0.6) * k
                if typ == "apparition":  # visible on held, irregular frames only
                    if (i // hold) % 2 and st["rng"].random() < fx.get("flicker", 0.6):
                        op = 0.0
                im = composite(im, src, op, fx.get("pos", (0.5, 0.5)), fx.get("scale", 1.0), fx.get("wrap", 0.5),
                               fx.get("desat", 0.7), fx.get("blur", 0.0))
            elif typ == "flash":
                for at in fx.get("at", []):
                    if int(at * fps) <= i < int(at * fps) + fx.get("frames", 1):
                        im = composite(im, layers[j].get(0), fx.get("opacity", 0.9), fx.get("pos", (0.5, 0.5)),
                                       fx.get("scale", 1.0), 0.2, fx.get("desat", 0.5))
            elif typ in FRAME_FX:
                im = FRAME_FX[typ](im, k, fx, st) if (k > 0 or typ == "stutter") else im
            else:
                raise SystemExit(f"unknown fx type {typ}")
        yield im
    for st in states:
        if "fl" in st:
            st["fl"].close()


# ---------------------------------------------------------------- safety
def check_flash(src, fps=None):
    """Count general flashes: frame-to-frame mean luminance change >= 10 % on >= 25 % of the frame, opposite
    direction pairs; more than 3 per any 1-second window fails (WCAG 2.3.1 / Harding-style simplification)."""
    w, h, n, vfps = probe(src)
    fps = fps or vfps or 24
    prev = None
    events = []
    for i, im in enumerate(read_frames(src)):
        y = cv2.cvtColor(cv2.resize(im, (160, 90)), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        if prev is not None:
            d = y - prev
            up, dn = (d > 0.1).mean(), (d < -0.1).mean()
            if up >= 0.25:
                events.append((i, 1))
            elif dn >= 0.25:
                events.append((i, -1))
        prev = y
    flashes = [events[k][0] for k in range(1, len(events)) if events[k][1] != events[k - 1][1]]
    worst = max([sum(1 for g in flashes if f <= g < f + fps) for f in flashes] or [0])
    return {"flashes": len(flashes), "max_per_second": worst, "status": "PASS" if worst <= 3 else "FAIL",
            "note": "keep lightning/strobe/glitch bursts to <= 3 flashes per second, or reduce contrast/area"}


# ---------------------------------------------------------------- demo
def demo(out, fps=24, size=(960, 540)):
    import tempfile
    w, h = size
    tmp = tempfile.mkdtemp()
    ghost = np.zeros((int(h * 0.8), int(h * 0.35), 4), np.uint8)
    gh, gw = ghost.shape[:2]
    cv2.ellipse(ghost, (gw // 2, int(gh * 0.12)), (int(gw * 0.18), int(gh * 0.1)), 0, 0, 360, (235, 235, 235, 255), -1)
    pts = np.array([[gw * 0.25, gh * 0.2], [gw * 0.75, gh * 0.2], [gw * 0.95, gh], [gw * 0.05, gh]], np.int32)
    cv2.fillPoly(ghost, [pts], (225, 225, 230, 255))
    ghost[..., 3] = cv2.GaussianBlur(ghost[..., 3], (0, 0), 3)
    cv2.imwrite(os.path.join(tmp, "ghost.png"), ghost)
    yy, xx = np.mgrid[0:h, 0:w]
    base = np.clip(30 + 60 * np.exp(-((xx - w * 0.7) ** 2 + (yy - h * 0.3) ** 2) / (2 * (h * 0.25) ** 2)), 0, 255).astype(np.uint8)
    plate = cv2.merge([base + 6, base + 3, base])
    cv2.rectangle(plate, (int(w * 0.2), int(h * 0.15)), (int(w * 0.35), int(h * 0.95)), (18, 14, 12), -1)  # doorway
    cv2.circle(plate, (int(w * 0.7), int(h * 0.3)), 6, (210, 235, 255), -1)  # bulb
    names = ["chroma", "vhs", "glitch", "stutter", "echo", "warp", "eye_glow", "dust", "shadow_creep", "burn", "bloom",
             "ghost", "apparition"]
    fxl = []
    for k, nm in enumerate(names):
        f = {"type": nm, "start": k, "end": k + 1, "amount": 1.0}
        if nm in ("ghost", "apparition"):
            f.update(layer=os.path.join(tmp, "ghost.png"), pos=(0.28, 0.6), opacity=0.55)
        if nm == "eye_glow":
            f["points"] = [[0.27, 0.35], [0.30, 0.35]]
        if nm == "dust":
            f["beam"] = [0.7, 0.3, 0.6, 1.0]
        fxl.append(f)
    n = len(names) * fps
    frames = (np.roll(plate, int(3 * math.sin(i / 9)), axis=1) for i in range(n))
    wr = Writer(out, w, h, fps)
    for im, i in zip(process(frames, fxl, fps), range(n)):
        cv2.putText(im, names[i // fps], (16, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2, cv2.LINE_AA)
        wr.write(im)
    wr.close()
    return {"out": out, "effects": names, "seconds": len(names)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src", nargs="?")
    ap.add_argument("-o", "--out", default="vfx_out.mp4")
    ap.add_argument("--fx", help="json file or inline json list")
    ap.add_argument("--fps", type=float)
    ap.add_argument("--size")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--check-flash", action="store_true")
    ap.add_argument("--demo", action="store_true")
    a = ap.parse_args()
    if a.demo:
        print(json.dumps(demo(a.out)))
        return
    if a.check_flash:
        print(json.dumps(check_flash(a.src, a.fps)))
        return
    fxl = json.loads(a.fx) if a.fx.strip().startswith("[") else json.load(open(a.fx))
    w, h, n, vfps = probe(a.src)
    fps = a.fps or vfps or 24
    size = tuple(int(x) for x in a.size.split("x")) if a.size else (w, h)
    to_dir = a.out.endswith("/") or not os.path.splitext(a.out)[1]
    wr = FrameDir(a.out) if to_dir else Writer(a.out, size[0], size[1], fps, audio_from=a.src)
    for im in process(read_frames(a.src, size), fxl, fps, a.seed):
        wr.write(im)
    wr.close()
    print(json.dumps({"out": a.out, "frames": n, "fx": [f["type"] for f in fxl], "flash": check_flash(a.out, fps)}))


if __name__ == "__main__":
    main()
