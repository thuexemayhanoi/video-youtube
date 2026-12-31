"""One AI picture becomes a place the camera can move through and the light can live in.

`Cam` (two depth layers, no torn edges) comes from skills/production-designer/layered-background/scripts/
parallax.py of youtube-phimtruong; relighting, flicker curves, camera moves and depth fog are new here.
Depth: Depth Anything V2 Small (Apache-2.0). The Large model is non-commercial and must not be used."""

import hashlib
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

from engine.cfg import FPS, H, K, W

LUM = np.float32([0.30, 0.59, 0.11])


def smooth(u):
    u = np.clip(u, 0, 1)
    return u ** 3 * (u * (6 * u - 15) + 10)


def keys(k, t):
    """Value of [(second, value), ...] at t, eased between keys."""
    if not isinstance(k, (list, tuple)):
        return float(k)
    if t <= k[0][0]:
        return float(k[0][1])
    for (a, u), (b, v) in zip(k, k[1:]):
        if t <= b:
            return float(u + (v - u) * smooth((t - a) / max(b - a, 1e-6)))
    return float(k[-1][1])


def load(path, size=(W, H)):
    """Picture filling the frame, RGB float 0..1."""
    im = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if im is None:
        raise FileNotFoundError(path)
    w, h = size
    s = max(w / im.shape[1], h / im.shape[0])
    im = cv2.resize(im, (round(im.shape[1] * s), round(im.shape[0] * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    y, x = (im.shape[0] - h) // 2, (im.shape[1] - w) // 2
    return cv2.cvtColor(im[y:y + h, x:x + w], cv2.COLOR_BGR2RGB).astype(np.float32) / 255


# ------------------------------------------------------------------ depth
def depth_of(im, model, cache=None):
    """0 far .. 1 near. Kept on disk: it is the same for every shot in a set."""
    key = hashlib.sha256((im[::4, ::4] * 255).astype(np.uint8).tobytes() + b"dav2s-2").hexdigest()[:16]
    f = Path(cache) / f"{key}.png" if cache else None
    if f and f.exists():
        d = cv2.imread(str(f), cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535
    else:
        import onnxruntime as ort

        x = cv2.resize(im, (686, 392), interpolation=cv2.INTER_AREA)
        x = ((x - np.float32([.485, .456, .406])) / np.float32([.229, .224, .225])).transpose(2, 0, 1)[None].astype(np.float32)
        o = ort.SessionOptions()
        o.log_severity_level = 3
        s = ort.InferenceSession(str(model), o, providers=["CPUExecutionProvider"])
        d = s.run(None, {s.get_inputs()[0].name: x})[0].squeeze().astype(np.float32)
        lo, hi = np.percentile(d, [1, 99])
        d = np.clip((d - lo) / (hi - lo + 1e-6), 0, 1)
        if f:
            f.parent.mkdir(parents=True, exist_ok=True)
            cv2.imwrite(str(f), (d * 65535).astype(np.uint16))
    h, w = im.shape[:2]
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    k = max(3, w // 160 | 1)
    return cv2.GaussianBlur(cv2.dilate(d, np.ones((k, k), np.uint8)), (0, 0), w / 420)


def slope(h, w, horizon=0.5):
    """Depth of a plain floor, for tests and for pictures without a model."""
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    return np.repeat(np.where(y > horizon, (y - horizon) / (1 - horizon), 0).astype(np.float32), w, 1)


def _fill(im, hole):
    a, k = im.astype(np.float32), (hole == 0).astype(np.float32)
    m = lambda q: q[..., None] if a.ndim == 3 else q
    P = [(a * m(k), k)]
    while min(P[-1][1].shape) > 4:
        s = (max(1, P[-1][1].shape[1] // 2), max(1, P[-1][1].shape[0] // 2))
        P.append(tuple(cv2.resize(x, s, interpolation=cv2.INTER_AREA) for x in P[-1]))
    f = P[-1][0] / np.maximum(m(P[-1][1]), 1e-4)
    for x, w in reversed(P[:-1]):
        f = x + cv2.resize(f, (w.shape[1], w.shape[0]), interpolation=cv2.INTER_LINEAR) * (1 - m(np.clip(w, 0, 1)))
    return f


class Cam:
    """Near and far are parted first, then each moves by its depth, so outlines do not tear."""

    def __init__(self, d, anchor=(0.5, 0.5)):
        d = d.astype(np.float32)
        self.h, self.w = d.shape
        self.X, self.Y = np.meshgrid(np.arange(self.w, dtype=np.float32), np.arange(self.h, dtype=np.float32))
        self.cx, self.cy = self.w * anchor[0], self.h * anchor[1]
        u8 = (d * 255).astype(np.uint8)
        th = cv2.threshold(u8, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[0]
        m = (u8 > th).astype(np.uint8)
        gx, gy = cv2.Sobel(d, cv2.CV_32F, 1, 0), cv2.Sobel(d, cv2.CV_32F, 0, 1)
        edge = np.hypot(gx, gy)[cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0]
        self.edge = float(np.percentile(edge, 40)) * self.w / 854 if len(edge) else 0.0
        self.two = self.edge > 0.12 and 0.02 < m.mean() < 0.9
        k = max(3, self.w // 210) | 1
        E = np.ones((k, k), np.uint8)
        sm = lambda x: cv2.GaussianBlur(x, (0, 0), self.w / 90)
        if self.two:
            self.a = cv2.GaussianBlur(cv2.dilate(m, E).astype(np.float32), (0, 0), k / 3)
            self.hole = (self.a > 0.02).astype(np.uint8)
            self.df, self.db = sm(_fill(d, 1 - cv2.erode(m, E))), sm(_fill(d, self.hole))
        else:
            self.db = sm(d)

    def _warp(self, d, tx, ty, tz, over):
        gx, gy = (self.X - self.cx) / over + self.cx, (self.Y - self.cy) / over + self.cy
        mx, my = gx, gy
        for _ in range(2):
            q = cv2.remap(d, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            k = 1 / (1 + tz * (0.25 + 0.75 * q))
            mx = (self.cx + (gx - self.cx) * k + tx * self.w * (q - 0.3)).astype(np.float32)
            my = (self.cy + (gy - self.cy) * k + ty * self.h * (q - 0.3)).astype(np.float32)
        return mx, my

    def view(self, im, tx=0, ty=0, tz=0, over=1.06, extra=()):
        """`extra`: more pictures (depth, masks) carried along by the same move."""
        g = lambda q, M: cv2.remap(q, *M, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        B = self._warp(self.db, tx, ty, tz, over)
        if not self.two:
            return g(im, B), [g(q, B) for q in extra]
        F = self._warp(self.df, tx, ty, tz, over)
        a = g(self.a, F)
        back = g(_fill(im, self.hole), B)
        out = back + (g(im, F) - back) * a[..., None]
        return out, [g(q, B) * (1 - a) + g(q, F) * a for q in extra]


# ------------------------------------------------------------------ camera moves
MOVES = {  # tx, ty, tz over the whole shot; limits keep the picture from tearing
    "static": (0, 0, 0), "push": (0, 0, 0.14), "slow_push": (0, 0, 0.07), "pull": (0, 0, -0.10), "slide_l": (-0.030, 0, 0.02),
    "slide_r": (0.030, 0, 0.02), "rise": (0, -0.026, 0.02), "sink": (0, 0.026, 0.02), "creep": (0.012, 0.006, 0.10), "handheld": (0, 0, 0.03),
}


def camera(n, move="slow_push", amount=1.0, seed=0, hand=None):
    """Per-frame (tx, ty, tz). Every move keeps a breath of operator; `static` is a locked tripod."""
    if move not in MOVES:
        raise ValueError(f"unknown camera move {move}")
    tx, ty, tz = (v * amount for v in MOVES[move])
    if abs(tx) > 0.05 or abs(ty) > 0.04 or not -0.35 <= tz <= 0.35:
        raise ValueError("camera move too large: |tx| <= 0.05, |ty| <= 0.04, |tz| <= 0.35")
    u = np.linspace(0, 1, n)
    # A move that is already under way at the cut and has not stopped at the next one.
    e = 0.7 * u + 0.3 * smooth(u)
    r = np.random.default_rng(seed + 401)
    hand = {"static": 0.0, "handheld": 1.0}.get(move, 0.22) if hand is None else hand
    w = lambda s: (lambda q: q / (q.std() + 1e-6))(gaussian_filter1d(r.normal(0, 1, n + 200), s)[100:100 + n])
    jig = lambda a: hand * a * (w(FPS * 0.42) + 0.35 * w(FPS * 0.11))
    c = e - 0.5 if tx or ty else e * 0
    z = tz * e if tz >= 0 else -tz * (1 - e)  # pulling back starts near and ends on the full picture
    return np.stack([2 * tx * c + jig(0.0035), 2 * ty * c + jig(0.0030), z], 1)


# ------------------------------------------------------------------ light
def flicker(kind, n, seed=0):
    """Brightness of one lamp per frame, 0..1.15. Picture and buzz use the same curve and seed.
    Never more than three full flashes in any second (photosensitive viewers)."""
    r = np.random.default_rng(seed)
    t = np.arange(n) / FPS
    g = lambda s: (lambda q: q / (q.std() + 1e-6))(gaussian_filter1d(r.normal(0, 1, n + 120), s)[60:60 + n])
    if kind == "steady":
        return 1 + 0.008 * g(6)
    if kind == "candle":
        return np.clip(0.92 + 0.07 * g(3) + 0.05 * g(12), 0.6, 1.12)
    if kind == "tv":
        return np.clip(0.75 + 0.14 * g(8) + 0.08 * np.sign(g(14)), 0.4, 1.1)
    y = 1 + 0.015 * g(3)
    if kind in ("bulb", "dying"):
        c = r.uniform(0.3, 1.0)
        while c < n / FPS:
            deep = r.uniform(0.35, 0.7) if kind == "bulb" else r.uniform(0.05, 0.4)
            long = r.uniform(0.07, 0.18) if kind == "bulb" else r.uniform(0.10, 0.55)
            y *= 1 - (1 - deep) * np.clip(np.minimum((t - c) / 0.03, (c + long - t) / 0.06), 0, 1)
            c += long + (r.uniform(0.9, 2.8) if kind == "bulb" else r.uniform(0.40, 1.3))
        return np.clip(y, 0, 1.15)
    raise ValueError(f"unknown flicker {kind}")


class Light:
    """spec: ambient [r,g,b] left when every lamp is out; lamps: at [x,y] 0..1, reach 0..1, colour, kind,
    level (number or keys), seed. The picture as delivered is what all lamps at 1 look like."""

    def __init__(self, spec, n, shape, depth=None):
        spec = spec or {}
        h, w = shape
        self.amb = np.float32(spec.get("ambient", [0.16, 0.20, 0.30]))
        self.gain = spec.get("gain", 1.0)
        self.lamps = []
        yy, xx = np.mgrid[0:h:4, 0:w:4].astype(np.float32)
        total = np.zeros(yy.shape, np.float32)
        for j, q in enumerate(spec.get("lamps", [])):
            x, y = q["at"][0] * w, q["at"][1] * h
            m = np.exp(-(((xx - x) ** 2 + (yy - y) ** 2) / (q.get("reach", 0.6) * w) ** 2))
            if depth is not None and "depth" in q:  # a lamp at the back of a hall does not light what is near
                m = m * np.exp(-((cv2.resize(depth, (m.shape[1], m.shape[0])) - q["depth"]) / 0.45) ** 2)
            f = flicker(q.get("kind", "steady"), n, q.get("seed", 10 + j))
            f = f * np.array([keys(q.get("level", 1.0), i / FPS) for i in range(n)])
            self.lamps.append((m, np.float32(q.get("colour", [1, 1, 1])), f, (q["at"][0], q["at"][1])))
            total += m
        self.norm = np.maximum(total, 1.0)
        self.size = (w, h)

    def map(self, i):
        out = np.ones((*self.norm.shape, 3), np.float32) * self.amb
        if not self.lamps:
            return np.ones((self.size[1], self.size[0], 3), np.float32) * self.gain
        for m, c, f, _ in self.lamps:
            out += (m / self.norm)[..., None] * np.maximum(c - self.amb, 0) * f[i]
        return cv2.resize(out, self.size, interpolation=cv2.INTER_LINEAR) * self.gain

    def level(self, i):
        """How bright the lamps are now, against all of them on: for faces, windows and the lamp buzz."""
        return float(np.mean([f[i] for _, _, f, _ in self.lamps])) if self.lamps else 1.0

    def on_face(self, side=1, key=(1.0, 0.86, 0.68), fill=(0.20, 0.27, 0.40), hardness=0.75):
        """Portrait light: a key from one side that follows the lamps, cold fill, and darkness between."""
        key, fill = np.float32(key), np.float32(fill)

        def paint(c, i, eyes, face_h):
            xx = np.arange(c.shape[1], dtype=np.float32)[None, :]
            u = np.clip((xx - eyes[0]) / (0.95 * face_h) * side * 0.5 + 0.5, 0, 1)
            u = u * u * (3 - 2 * u)
            k = (fill + (key - fill) * (1 - hardness + hardness * u)[..., None] * self.level(i)) * self.gain
            return c * k
        return paint
