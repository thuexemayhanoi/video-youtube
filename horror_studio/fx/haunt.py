"""Things that move by themselves: doors, objects, shadows, figures. All drawn on the plate before the
camera move, so perspective, light and grain treat them as part of the room."""

from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

from engine.cfg import FPS, H, K, W
from .room import keys

ROOT = Path(__file__).resolve().parents[1]
px = lambda pts: np.float32([[x * W, y * H] for x, y in pts])


def poly(pts, soft=1.2):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round(px(pts) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(m, (0, 0), soft * K).astype(np.float32) / 255


class Door:
    """A real hinge in real perspective, from the four corners of the shut door in the picture.

    quad: TL, TR, BR, BL (0..1). hinge: left | right. angle: degrees or keys. swing: in (away) | out.
    beyond: darkness 0..1 of the next room, or plate: a picture of it; glow: light on the far side."""

    def __init__(self, s, plate):
        self.s, q = s, px(s["quad"])
        self.q = q
        # Camera and door shape from the four corners: the two edge directions must be square to each
        # other (gives the lens) and the door is 2.03 m tall (gives its width).
        dh = s.get("tall", 2.03)
        G = cv2.getPerspectiveTransform(np.float32([[0, 0], [1, 0], [1, 1], [0, 1]]), q).astype(np.float64)
        G = np.float64([[1, 0, -W / 2], [0, 1, -H / 2], [0, 0, 1]]) @ G
        f = s.get("focal", 1.0) * W
        if "focal" not in s and abs(G[2, 0] * G[2, 1]) > 1e-9:
            f2 = -(G[0, 0] * G[0, 1] + G[1, 0] * G[1, 1]) / (G[2, 0] * G[2, 1])
            if (0.6 * W) ** 2 < f2 < (2.2 * W) ** 2:
                f = float(np.sqrt(f2))
        A = np.float64([[f, 0, W / 2], [0, f, H / 2], [0, 0, 1]])
        h = np.diag([1 / f, 1 / f, 1]) @ G
        dw = float(np.clip(dh * np.linalg.norm(h[:, 0]) / np.linalg.norm(h[:, 1]), 0.5, 1.4))
        h = h / (np.linalg.norm(h[:, 1]) / dh)
        x, y, t = h[:, 0] / np.linalg.norm(h[:, 0]), h[:, 1] / np.linalg.norm(h[:, 1]), h[:, 2]
        y = y - x * (x @ y)
        y /= np.linalg.norm(y)
        z = np.cross(x, y)
        if z[2] < 0:
            z = -z  # z points away from the camera
        self.A, self.x, self.y, self.z, self.t, self.dw, self.dh = A, x, y, z, t, dw, dh
        self.fix = np.eye(3)
        self.fix = cv2.getPerspectiveTransform(self.corners(0), q)  # whatever the model misses, so that shut is exactly shut
        # Straighten the door once; this texture is what swings.
        self.tw, self.th = 700, int(700 * dh / dw)
        T = np.float32([[0, 0], [self.tw, 0], [self.tw, self.th], [0, self.th]])
        self.T = T
        self.tex = cv2.warpPerspective(plate, cv2.getPerspectiveTransform(q, T), (self.tw, self.th), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 1)
        self.open = poly(s["quad"], 0.8)
        if s.get("plate"):
            from .room import load

            b = load(ROOT / s["plate"])
            self.room = b * s.get("beyond_gain", 0.6)
        else:  # an unlit room: a hint of floor light near the sill, then nothing
            lo, hi = q[:, 1].min(), q[:, 1].max()
            v = np.clip((np.arange(H, dtype=np.float32) - lo) / max(1, hi - lo), 0, 1)[:, None, None]
            floor = np.float32(s.get("glow", [0.034, 0.032, 0.032]))
            self.room = np.broadcast_to(np.float32([0.006, 0.007, 0.010]) + floor * v ** 9, (H, W, 3)).copy()

    def corners(self, deg):
        a = np.radians(deg) * (1 if self.s.get("swing", "in") == "in" else -1)
        out = []
        for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
            r = u if self.s.get("hinge", "left") == "left" else 1 - u  # distance from the hinge
            base = 0 if self.s.get("hinge", "left") == "left" else self.dw
            sgn = 1 if base == 0 else -1
            p = self.t + self.x * (base + sgn * r * self.dw * np.cos(a)) + self.z * (r * self.dw * np.sin(a)) + self.y * v * self.dh
            q = self.A @ p
            out.append(q[:2] / max(q[2], 1e-3))
        return cv2.perspectiveTransform(np.float32(out)[None], self.fix.astype(np.float32))[0]

    def draw(self, im, t, light=1.0, inside=None):
        deg = keys(self.s.get("angle", 0), t)
        if abs(deg) < 0.05:
            return im
        room = self.room if inside is None else inside(self.room.copy(), t)
        o = im * (1 - self.open[..., None]) + room * self.open[..., None]
        M = cv2.getPerspectiveTransform(self.T, self.corners(deg))
        face = cv2.warpPerspective(self.tex, M, (W, H), flags=cv2.INTER_LINEAR)
        m = cv2.warpPerspective(np.ones(self.tex.shape[:2], np.float32), M, (W, H), flags=cv2.INTER_LINEAR)
        m = cv2.GaussianBlur(m, (0, 0), 0.7 * K)
        into = self.s.get("swing", "in") == "in"
        if into:
            m = m * self.open
        shade = np.cos(np.radians(min(deg, 88))) ** 0.8 * (0.75 if into else 0.9) + 0.10
        o = o * (1 - m[..., None]) + face * shade * m[..., None]
        # Dark crack along the hinge and a thin lit edge on the free side: a door has thickness.
        c = self.corners(deg)
        e = (1, 2) if self.s.get("hinge", "left") == "left" else (0, 3)
        rim = np.zeros((H, W), np.float32)
        cv2.line(rim, tuple(int(v) for v in c[e[0]]), tuple(int(v) for v in c[e[1]]), 1.0, max(1, int(3 * K)), cv2.LINE_AA)
        rim = cv2.GaussianBlur(rim, (0, 0), 1.0 * K) * (self.open if into else 1)
        return o + rim[..., None] * o * 0.9 * light


class Thing:
    """An object cut from the plate that slides, rocks, swings or falls.

    poly: its outline. move: {dx, dy, rot, scale} each a number or keys (dx, dy in picture heights).
    spin: degrees a second, for things that turn. pivot [x,y]; rock: {deg, hz, damp, from}: a chair or a lamp that swings and dies down.
    clean: picture of the same room without the object. Without it the hole is painted in, good for small things."""

    def __init__(self, s, plate):
        self.s = s
        self.m = poly(s["poly"], 0.9)
        p = px(s["poly"])
        self.c = px([s["pivot"]])[0] if "pivot" in s else np.float32([p[:, 0].mean(), p[:, 1].max()])
        self.src = plate
        # The hole reaches past the outline, so the object's old contact shadow leaves with it.
        r = int(s.get("grow", 7) * K) * 2 + 1
        self.wide = cv2.GaussianBlur(cv2.dilate(self.m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))), (0, 0), 2 * K)
        if s.get("clean"):
            from .room import load

            self.bg = load(ROOT / s["clean"])
        else:
            q = 4
            small = (cv2.resize(plate, (W // q, H // q), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8)
            hole = (cv2.resize(self.wide, (W // q, H // q)) > 0.02).astype(np.uint8)
            fill = cv2.resize(cv2.inpaint(small, hole, 5, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
            # Painted-in areas are too smooth: borrow the fine texture of the wall beside the object.
            fine = plate - cv2.GaussianBlur(plate, (0, 0), 7 * K)
            (x0, y0), (x1, y1), pad = p.min(0), p.max(0), 20 * K
            sx, sy = int((x1 - x0) + pad), int((y1 - y0) + pad)
            on, best = self.wide > 0.05, None
            for vx, vy in ((0, sy), (0, -sy), (sx, 0), (-sx, 0)):  # the plainest neighbour: no door frame, no crack
                if x0 + vx >= 0 and x1 + vx <= W and y0 + vy >= 0 and y1 + vy <= H:
                    f = np.roll(fine, (-vy, -vx), (0, 1))
                    busy = float(np.percentile(np.abs(f[on]), 99))
                    if best is None or busy < best[0]:
                        best = busy, f
            if best:
                fill = (fill + best[1]).clip(0, 1)
            g = self.wide[..., None]
            self.bg = plate * (1 - g) + fill * g

    def pose(self, t):
        mv = self.s.get("move", {})
        dx, dy, rot, sc = (keys(mv.get(k, z), t) for k, z in (("dx", 0), ("dy", 0), ("rot", 0), ("scale", 1)))
        rot += self.s.get("spin", 0) * t  # tape reels, a ceiling fan
        rk = self.s.get("rock")
        if rk and t >= rk.get("from", 0):
            u = t - rk.get("from", 0)
            rot += rk["deg"] * np.exp(-u * rk.get("damp", 0.15)) * np.sin(2 * np.pi * rk["hz"] * u) * min(1, u / 0.5)
        return dx, dy, rot, sc

    def draw(self, im, t, light=1.0, **_):
        dx, dy, rot, sc = self.pose(t)
        # `im` is already lit: carry its light over to the hole and the moved object.
        ratio = cv2.resize(cv2.blur(cv2.resize(im, (W // 8, H // 8)), (9, 9)) / np.maximum(cv2.blur(cv2.resize(self.src, (W // 8, H // 8)), (9, 9)), 0.02), (W, H))
        M = cv2.getRotationMatrix2D((float(self.c[0]), float(self.c[1])), -rot, sc)
        M[:, 2] += [dx * H, dy * H]
        a = cv2.warpAffine(self.m, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
        gone = max(abs(dx), abs(dy), abs(rot) / 60, abs(sc - 1)) * 400  # nothing changes until the object really moves
        h = (self.wide * min(1.0, float(gone)))[..., None]
        o = im * (1 - h) + self.bg * ratio * h
        if self.s.get("shadow", True):
            sh = cv2.GaussianBlur(np.roll(a[..., 0], (int(0.012 * H), int(0.010 * H)), (0, 1)), (0, 0), 9 * K)[..., None]
            o = o * (1 - 0.40 * sh * (1 - a))
        return o * (1 - a) + cv2.warpAffine(self.src, M, (W, H), flags=cv2.INTER_LINEAR) * ratio * a


class Shadow:
    """Somebody passes in front of a lamp we do not see. path: x keys (0..1), wide, dark, lean."""

    def __init__(self, s, plate):
        self.s = s
        w = int(s.get("wide", 0.16) * W)
        m = np.zeros((H // 4, W // 4), np.float32)
        cx, r = W // 8, w // 8
        cv2.ellipse(m, (cx, int(H / 4 * 0.24)), (int(r * 0.42), int(r * 0.52)), 0, 0, 360, 1.0, -1, cv2.LINE_AA)
        cv2.fillPoly(m, [np.int32([[cx - r, H // 4], [cx - r * 0.85, H / 4 * 0.42], [cx - r * 0.3, H / 4 * 0.33], [cx + r * 0.3, H / 4 * 0.33], [cx + r * 0.85, H / 4 * 0.42], [cx + r, H // 4]])], 1.0, cv2.LINE_AA)
        self.m = cv2.GaussianBlur(m, (0, 0), s.get("soft", 0.020) * W / 4)
        self.m /= max(self.m.max(), 1e-6)
        self.where = poly(s["where"], 6) if s.get("where") else None

    def draw(self, im, t, light=1.0, **_):
        x = keys(self.s["path"], t)
        M = np.float32([[4, 4 * self.s.get("lean", 0.12), (x - 0.5) * W - 4 * self.s.get("lean", 0.12) * H / 8], [0, 4, 0]])
        a = cv2.warpAffine(self.m, M, (W, H), flags=cv2.INTER_LINEAR) * keys(self.s.get("dark", 0.7), t)
        if self.where is not None:
            a = a * self.where
        return im * (1 - a[..., None])


class Figure:
    """A cut-out person (RGBA picture) standing in the room: feet on the floor, a shadow, the light of the
    place, and a body that is never quite still.

    file, feet [x,y], tall (picture heights), gait: stand | walk | glide | jerk | sway, path: {x, y, tall} keys,
    dim: 0 black silhouette .. 1 as in the picture, show: opacity keys, light_from: -1 left, 1 right."""

    def __init__(self, s, plate, rgba=None):
        self.s = s
        if rgba is None:
            im = cv2.imread(str(ROOT / s["file"]), cv2.IMREAD_UNCHANGED)
            if im is None or im.shape[2] != 4:
                raise FileNotFoundError(f"{s['file']}: figure needs a picture with transparency")
            rgba = cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA).astype(np.float32) / 255
        on = np.argwhere(rgba[..., 3] > 0.3)
        (y0, x0), (y1, x1) = on.min(0), on.max(0) + 1
        self.p = np.dstack([rgba[y0:y1, x0:x1, :3] * rgba[y0:y1, x0:x1, 3:], rgba[y0:y1, x0:x1, 3]])
        d = np.load(ROOT / "data" / "human_sway.npz")
        self.st, self.wk = d["stand_chest"] - d["stand_chest"].mean(0), d["walk_pelvis"]
        self.fps = float(d["stand_fps"])
        self.seed = s.get("seed", 5)

    def _step(self, t):
        g = self.s.get("gait", "stand")
        if g == "jerk":  # the entity holds each pose for four frames, then is somewhere else
            t = np.floor(t * FPS / 4) * 4 / FPS
        return g, t

    def draw(self, im, t, light=1.0, **_):
        g, t = self._step(t)
        s, path = self.s, self.s.get("path", {})
        fx, fy = keys(path.get("x", s["feet"][0]), t), keys(path.get("y", s["feet"][1]), t)
        tall = keys(path.get("tall", s["tall"]), t) * H
        h0, w0 = self.p.shape[:2]
        k = tall / h0
        h, w = max(8, int(tall)), max(4, int(w0 * k))
        q = cv2.resize(self.p, (w, h), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC).clip(0, 1)
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        up = 1 - yy / h  # 0 feet .. 1 head
        m = tall / 1.70
        j = (t + self.seed) * self.fps
        a, b = int(j) % len(self.st), int(j + 1) % len(self.st)
        body = self.st[a] + (self.st[b] - self.st[a]) * (j % 1)
        amp = {"stand": 1.6, "sway": 5.0, "jerk": 2.2, "walk": 1.0, "glide": 0.4}[g]
        dx, dy, ph = body[2] * m * amp * up ** 1.4, 0.0, None
        if g == "walk":  # seen from the front or back, legs take turns: each half shortens as its foot lifts
            hz = s.get("steps", 1.75) / 2
            ph = 2 * np.pi * hz * t
            side = np.where(xx < w / 2, 1, -1)
            lift = np.maximum(0, np.sin(ph) * side) * np.clip((0.50 - up) / 0.42, 0, 1) * 0.085 * h
            bob = -abs(np.cos(ph)) * 0.012 * h
            dx = dx + np.sin(ph) * 0.016 * h * up
            dy = lift - bob * 1.0
        if g == "jerk":
            r = np.random.default_rng(int(t * FPS) + self.seed)
            head = np.clip((up - 0.80) / 0.1, 0, 1)
            dx = dx + head * r.normal(0, 0.012) * h
        q = cv2.remap(q, (xx - dx).astype(np.float32), (yy + dy).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        lay = np.zeros((H, W, 4), np.float32)
        X, Y = int(fx * W - w / 2), int(fy * H - h)
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + w), min(H, Y + h)
        if x1 <= x0 or y1 <= y0:
            return im
        lay[y0:y1, x0:x1] = q[y0 - Y:y1 - Y, x0 - X:x1 - X]
        show = keys(s.get("show", 1.0), t)
        A = lay[..., 3] * show
        # Light of the place, read from the plate around the feet and the body.
        around = im[max(0, y0):y1, max(0, x0 - w):min(W, x1 + w)]
        tone = np.float32(around.reshape(-1, 3).mean(0)) + 0.02
        col = lay[..., :3] / np.maximum(lay[..., 3:], 1e-3)
        col = col * (tone / tone.mean()) * np.clip(tone.mean() * 2.6, 0.08, 1.1) * keys(s.get("dim", 0.7), t)
        rim = np.clip(A - np.roll(A, int(s.get("light_from", 1) * -3 * K), 1), 0, 1)
        # The edge takes the light of what is right behind it: bright at a window, almost none on a dark floor.
        q = 8
        behind = cv2.resize(cv2.GaussianBlur(cv2.resize(im, (W // q, H // q), interpolation=cv2.INTER_AREA), (0, 0), 14 * K / q), (W, H))
        col = col + cv2.GaussianBlur(rim, (0, 0), 1.2 * K)[..., None] * behind * s.get("rim", 0.7)
        soft = s.get("blur", 0.8) * K
        A, col = cv2.GaussianBlur(A, (0, 0), soft), cv2.GaussianBlur(col, (0, 0), soft)
        o = im
        if s.get("shadow", 0.55) and fy < 1.02:
            sh = np.float32([[1, -0.55 * s.get("light_from", 1) * -1, 0], [0, -0.22, 0]])  # lies on the floor, away from the lamp
            fxp, fyp = fx * W, fy * H
            sh[0, 2] = fxp - sh[0, 0] * fxp - sh[0, 1] * fyp
            sh[1, 2] = fyp - sh[1, 0] * fxp - sh[1, 1] * fyp
            floor = cv2.GaussianBlur(cv2.warpAffine(A, sh, (W, H)), (0, 0), 7 * K)
            foot = np.zeros((H, W), np.float32)
            cv2.ellipse(foot, (int(fxp), int(fyp - 0.01 * h)), (int(w * 0.42), max(2, int(h * 0.018))), 0, 0, 360, 1.0, -1, cv2.LINE_AA)
            foot = cv2.GaussianBlur(foot, (0, 0), 5 * K)
            o = o * (1 - np.clip(floor * 0.6 + foot * 0.8, 0, 1)[..., None] * s.get("shadow", 0.55) * show)
        return o * (1 - A[..., None]) + col.clip(0, 1) * A[..., None]


KINDS = {"door": Door, "thing": Thing, "shadow": Shadow, "figure": Figure}


def build(specs, plate):
    out = []
    for s in specs or []:
        if s["type"] not in KINDS:
            raise ValueError(f"unknown haunt {s['type']}: use {', '.join(KINDS)}")
        out.append(KINDS[s["type"]](s, plate))
    return out
