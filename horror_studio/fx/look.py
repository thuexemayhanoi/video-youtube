"""One film stock for the whole picture: cold shadows, muted colour, halation, vignette, moving grain.
Shadows keep detail (never crushed to zero), so phones and YouTube compression still show the dark."""

import cv2
import numpy as np

from engine.cfg import K
from engine.shot import _blur

LUM = np.float32([0.30, 0.59, 0.11])
LOOKS = {
    "night": dict(sat=0.62, cool=0.055, lift=0.010, contrast=0.42, exposure=1.0, vignette=0.42, grain=0.017),
    "lamp": dict(sat=0.74, cool=0.030, lift=0.008, contrast=0.38, exposure=1.0, vignette=0.38, grain=0.015),
    "day_grey": dict(sat=0.55, cool=0.030, lift=0.012, contrast=0.24, exposure=1.0, vignette=0.24, grain=0.012),
    "clinic": dict(sat=0.50, cool=0.012, lift=0.012, contrast=0.32, exposure=1.0, vignette=0.28, grain=0.013, green=0.018),
    "memory": dict(sat=0.42, cool=-0.040, lift=0.028, contrast=0.18, exposure=1.04, vignette=0.50, grain=0.026),
}
_V = {}


def grade(im, i, look="night"):
    q = LOOKS[look] if isinstance(look, str) else dict(LOOKS["night"], **look)
    x = np.maximum(im * q["exposure"], 0).astype(np.float32)
    glow = _blur(np.clip(x - 0.68, 0, 1), 16 * K)
    x = 1 - (1 - x.clip(0, 1)) * (1 - glow * np.float32([0.80, 0.42, 0.22]))
    l = (x @ LUM)[..., None]
    x = l + (x - l) * q["sat"]
    dark = (1 - l) ** 2.2
    x = x + dark * l ** 0.5 * q["cool"] * np.float32([-0.9, 0.15, 1.25])
    if q.get("green"):
        x = x + l * (1 - l) * 4 * q["green"] * np.float32([-0.6, 1.0, -0.2])
    x = x.clip(0, 1)
    x = x * (1 - q["contrast"]) + x * x * (3 - 2 * x) * q["contrast"]
    h, w = l.shape[:2]
    if (h, w) not in _V:
        yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w * 1j].astype(np.float32)
        _V[h, w] = np.clip(xx ** 2 * 0.75 + yy ** 2 * 0.55 - 0.18, 0, 1)[..., None]
    x = x * (1 - q["vignette"] * _V[h, w]) + q["lift"] * np.float32([0.8, 0.95, 1.15])
    r = np.random.default_rng(9000 + i)
    g = cv2.resize(r.standard_normal((h // 2 + 1, w // 2 + 1), np.float32), (w, h), interpolation=cv2.INTER_LINEAR) if K > 1 else _blur(r.standard_normal((h, w), np.float32), 0.7)
    x = x + g[..., None] * q["grain"] * (0.45 + 0.55 * (1 - np.abs(2 * l - 0.6).clip(0, 1)))
    return (x.clip(0, 1) * 255 + 0.5).astype(np.uint8)
