"""What keeps a place alive when nobody moves: lamps that flicker, incense
smoke that drifts, dust in the light. Nothing repeats: every lamp has its own
random walk and the smoke is noise that is carried and stretched."""

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

from .cfg import FPS, H, K, W


def _noise(r, size, octaves=((3, 1.0), (7, 0.55), (15, 0.32), (31, 0.18), (63, 0.10))):
    """Soft cloud that tiles, 0..1."""
    out = np.zeros(size, np.float32)
    for k, a in octaves:
        g = r.random((max(2, round(k * size[0] / size[1])), k)).astype(np.float32)
        g = np.pad(g, 2, mode="wrap")
        big = cv2.resize(g, None, fx=size[1] / k, fy=size[0] / (g.shape[0] - 4), interpolation=cv2.INTER_CUBIC)
        oy, ox = round(2 * size[0] / (g.shape[0] - 4)), round(2 * size[1] / k)
        out += a * big[oy:oy + size[0], ox:ox + size[1]]
    out -= out.min()
    return out / out.max()


class Air:
    def __init__(self, n, seed=0, fps=FPS):
        r = np.random.default_rng(seed)
        self.n, self.fps, self.r = n, fps, r
        # Flames: slow breathing plus sudden small dips, one track per cell.
        slow = gaussian_filter1d(r.normal(0, 1, (n + 48, 5, 9)), 5.5, axis=0)[24:24 + n]
        fast = gaussian_filter1d(r.normal(0, 1, (n + 48, 5, 9)), 1.1, axis=0)[24:24 + n]
        self.fire = 0.10 * np.tanh((0.050 * slow / slow.std() + 0.028 * fast / fast.std()) / 0.10).astype(np.float32)  # a lamp never goes half out
        self.a, self.b = _noise(r, (512, 1024)), _noise(r, (512, 1024))
        self.w = (r.uniform(-7, 7), r.uniform(-9, -5))  # draught, pixels per second
        m = 34
        self.dust = dict(p=r.uniform([0, 0], [W, H], (m, 2)), v=r.normal(0, 1, (m, 2)) * np.array([7, 5]) * K + np.array([4, -3]) * K, s=r.uniform(0.7, 2.6, m), g=r.uniform(0.2, 1.0, m),
                         w=gaussian_filter1d(r.normal(0, 1, (n + 80, m, 2)), 18, axis=0)[40:40 + n] * 60, k=gaussian_filter1d(r.normal(0, 1, (n + 80, m)), 9, axis=0)[40:40 + n] * 3)

    def lamps(self, im, i, amount=1.0):
        """Only what glows is touched, and what it lights a little."""
        f = cv2.resize(self.fire[i], (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC)
        glow = np.clip((im.max(2) - 0.42) / 0.38, 0, 1) * np.clip((im[..., 0] - im[..., 2] - 0.10) / 0.25, 0, 1)
        k = 0.22 + 1.6 * cv2.GaussianBlur(glow, (0, 0), 3)
        return im * (1 + amount * f * k)[..., None]

    def smoke(self, i, scale=1.0, lift=0.0):
        """Density 0..1 of the smoke at frame i, full picture."""
        t = i / self.fps
        h, w = 360, 640
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        swirl = 16 * np.sin(yy / 71 + t * 0.31 + 1.3) + 9 * np.sin(yy / 29 - t * 0.47)
        x1, y1 = (xx / scale + swirl - self.w[0] * t) % 1024, (yy / scale * 0.8 - self.w[1] * t) % 512
        x2, y2 = (xx / scale * 1.7 - swirl * 0.6 + 300 - self.w[0] * 1.6 * t) % 1024, (yy / scale * 1.5 - self.w[1] * 1.9 * t) % 512
        a = cv2.remap(self.a, x1, y1, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        b = cv2.remap(self.b, x2, y2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        d = np.clip((a * 0.62 + b * 0.38 - 0.44 + lift) / 0.30, 0, 1)
        return cv2.resize(cv2.GaussianBlur(d * d * (3 - 2 * d), (0, 0), 3), (W, H), interpolation=cv2.INTER_CUBIC)

    def haze(self, im, i, amount=0.10, scale=1.0, light=None):
        """Smoke takes its light from the lamps around it."""
        lit = cv2.GaussianBlur(cv2.resize(light if light is not None else im, (160, 90), interpolation=cv2.INTER_AREA), (0, 0), 9)
        lit = cv2.resize(lit, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC) * 1.5 + np.float32([0.045, 0.036, 0.030])
        d = (self.smoke(i, scale) * amount)[..., None]
        return im * (1 - d) + np.clip(lit * 1.35, 0, 1) * d * 1.15

    def motes(self, im, i, amount=0.35):
        d = self.dust
        t = i / self.fps
        lay = np.zeros(im.shape[:2], np.float32)
        p = (d["p"] + d["v"] * t + d["w"][i]) % [W, H]
        for (x, y), s, g, k in zip(p, d["s"], d["g"], d["k"][i]):
            v = g * np.clip(0.55 + 0.45 * k, 0, 1)
            cv2.circle(lay, (int(x * 8), int(y * 8)), int(s * 8 * K), float(v), -1, cv2.LINE_AA, 3)
        lay = cv2.GaussianBlur(lay, (0, 0), 0.9)
        near = cv2.GaussianBlur(cv2.resize(im, (160, 90), interpolation=cv2.INTER_AREA), (0, 0), 6)
        near = cv2.resize(near, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LINEAR)
        return im + lay[..., None] * near * np.float32([1.5, 1.25, 0.9]) * amount
