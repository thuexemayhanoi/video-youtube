"""Rain in three depths, fog that thickens with distance, lightning with a safety limit.
Rain tiles and the flash curve: skills/vfx-supervisor/weather-effects/scripts/atmosphere.py (youtube-phimtruong),
rewritten for 30 fps and float pictures; fog now uses the depth map instead of a fixed band."""

import cv2
import numpy as np

from engine.air import _noise
from engine.cfg import FPS, H, W


def safe_bolts(bolts):
    b = sorted(float(x) for x in bolts)
    if any(sum(x <= y < x + 1 for y in b) > 3 for x in b):
        raise ValueError("more than 3 lightning flashes in one second: dangerous for people with epilepsy")
    return b


class Weather:
    def __init__(self, spec, seed=3):
        s = self.s = dict(rain=0, fog=0, wind=-0.2, bolts=[], fog_colour=[0.30, 0.34, 0.40]) | (spec or {})
        self.bolts = safe_bolts(s["bolts"])
        r = np.random.default_rng(seed)
        self.tiles, k = [], H / 480
        if s["rain"]:
            for n, ln, th, v, al in ((900, .035, 1, 1.5, .20), (380, .075, 1, 2.3, .32), (70, .16, 2, 3.4, .30)):
                t, long = np.zeros((H, W), np.uint8), ln * H
                m = int(n * s["rain"])
                for x, y, q in zip(r.random(m) * W, r.random(m) * H, .5 + .5 * r.random(m)):
                    for ox in (-W, 0, W):
                        for oy in (-H, 0):
                            a = (int((x + ox) * 8), int((y + oy) * 8))
                            b = (int((x + ox + s["wind"] * long) * 8), int((y + oy + long) * 8))
                            cv2.line(t, a, b, int(255 * q), max(1, round(th * k * 0.7)), cv2.LINE_AA, 3)
                self.tiles.append((cv2.GaussianBlur(t, (0, 0), (.7 if th == 1 else 1.4) * k * 0.7).astype(np.float32) / 255 * al, v * H))
        self.cloud = [_noise(r, (H // 2, W)), _noise(r, (H // 2, W))] if s["fog"] else []

    def flash(self, i):
        t, v = i / FPS, 0.0
        for b in self.bolts:
            if t >= b:
                v = max(v, min(1, (t - b) / .06) * float(np.exp(-max(0, t - b - .06) * 4.5)))
        return v

    def apply(self, im, i, depth=None, where=None):
        """where: mask of what is outdoors (a window), so it never rains on the carpet."""
        t, o, f = i / FPS, im, self.flash(i)
        if f:
            y = np.linspace(1.15, 0.35, o.shape[0], dtype=np.float32)[:, None, None]
            w = 1 if where is None else (0.25 + 0.75 * where[..., None])
            o = o * (1 + 0.9 * f * y * w) + np.float32([0.05, 0.07, 0.12]) * f * y * w
        if self.cloud:
            roll = lambda c, v: np.roll(c, int(v * W * t), 1)
            n = roll(self.cloud[0], self.s["wind"] * 0.045) * .6 + roll(self.cloud[1], -self.s["wind"] * 0.08) * .4
            n = cv2.resize(n, (W, H), interpolation=cv2.INTER_LINEAR)
            far = 1 - depth if depth is not None else np.linspace(1, 0.2, H, dtype=np.float32)[:, None]
            k = np.clip((0.35 + 0.95 * n) * far ** 1.4 * self.s["fog"], 0, 0.94)
            if where is not None:
                k = k * where
            o = o + (np.float32(self.s["fog_colour"]) * (0.55 + 0.6 * float(o.mean()) + 0.5 * f) - o) * k[..., None]
        if self.tiles:
            lit = cv2.resize(cv2.blur(cv2.resize(o, (32, 18), interpolation=cv2.INTER_AREA), (9, 9)), (W, H)).mean(2)
            li = np.clip(lit * 0.9 + 0.20 + 0.3 * f, 0, 0.9)
            for q, v in self.tiles:
                dy = int(v * t) % H
                p = np.roll(q, (dy, int(v * t * self.s["wind"]) % W), (0, 1))
                if where is not None:
                    p = p * where
                o = o + (li - o.mean(2))[..., None] * p[..., None]
        return o.astype(np.float32)
