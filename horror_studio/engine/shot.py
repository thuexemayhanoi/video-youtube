"""From motion_v5/engine/shot.py (youtube-phimtruong 3f6e7a6), changed for 1920x1080, 30 fps and one shared light
for face and room; the warm period-drama grade was replaced by fx/look.py.

Shot type "close": a neural face inside a living body, in a real place.

Layers, back to front: the hall (moved by the camera, out of focus), the actor
(breathes, sways, beard and cloth lag behind the head), light wrap, grade."""

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

from .act import FPS, gf, spring
from .cfg import H, K, W

GREEN = (0.10, 0.34, 0.14)


def _blur(x, s):
    """Gaussian blur. A wide one is worked out on a smaller picture: nobody can
    tell, and it takes a tenth of the time."""
    if s < 6:
        return cv2.GaussianBlur(x, (0, 0), s)
    h, w = x.shape[:2]
    k = 4 if s >= 12 else 2
    y = cv2.GaussianBlur(cv2.resize(x, (w // k, h // k), interpolation=cv2.INTER_AREA), (0, 0), s / k)
    return cv2.resize(y, (w, h), interpolation=cv2.INTER_LINEAR).reshape(x.shape)


def bokeh(im, radius):
    """Lens blur: bright lamps open into discs instead of smearing."""
    r = max(1, int(radius))
    k = np.zeros((2 * r + 1, 2 * r + 1), np.float32)
    cv2.circle(k, (r, r), r, 1, -1, cv2.LINE_AA)
    k /= k.sum()
    lin = im ** 2.2
    lin = lin * (1 + 5 * np.clip(lin.max(2, keepdims=True) - 0.55, 0, 1))
    return np.clip(cv2.filter2D(lin, -1, k, borderType=cv2.BORDER_REFLECT_101), 0, 1) ** (1 / 2.2)


class Brow:
    """Optical flow loses a brow that the network lifts, and its hairs smear. Here
    the whole brow is laid over the lifted one, turned and stretched to fit, so
    the hairs of the still can go with it."""

    def __init__(self, points, still):
        hull = np.zeros((512, 512), np.uint8)
        cv2.fillConvexPoly(hull, cv2.convexHull(np.float32(points)).round().astype(np.int32), 255)
        x, y, w, h = cv2.boundingRect(np.float32(points))
        self.at = slice(max(0, y - 40), y + h + 22), slice(max(0, x - 22), x + w + 22)
        self.hull = cv2.dilate(hull, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))[self.at]
        self.still, self.m = cv2.GaussianBlur(still, (0, 0), 1.6)[self.at], np.eye(2, 3, dtype=np.float32)
        yy, xx = np.mgrid[0:self.hull.shape[0], 0:self.hull.shape[1]].astype(np.float32)
        self.xx, self.yy = xx, yy

    def follow(self, grey, flow, sure):
        try:
            _, m = cv2.findTransformECC(cv2.GaussianBlur(grey, (0, 0), 1.6)[self.at], self.still, self.m.copy(), cv2.MOTION_AFFINE,
                                        (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 40, 1e-4), self.hull, 1)
            if np.abs(m - self.m).max() < 25 and 0.7 < np.linalg.det(m[:, :2]) < 1.5:
                self.m = m
        except cv2.error:
            pass  # not found this time: it stays where it was
        m = self.m
        there = cv2.remap(self.hull, m[0, 0] * self.xx + m[0, 1] * self.yy + m[0, 2], m[1, 0] * self.xx + m[1, 1] * self.yy + m[1, 2], cv2.INTER_LINEAR)
        k = cv2.GaussianBlur(there.astype(np.float32) / 255, (0, 0), 4)[..., None]
        go = np.dstack([(m[0, 0] - 1) * self.xx + m[0, 1] * self.yy + m[0, 2], m[1, 0] * self.xx + (m[1, 1] - 1) * self.yy + m[1, 2]])
        flow[self.at] = flow[self.at] * (1 - k) + go * k
        sure[self.at] = np.maximum(sure[self.at], k)


class Actor:
    """The still of one character, cut out, with a head that can act. The torso
    never moves with the head: the network redraws only what is above it."""

    def __init__(self, nets, plate):
        from .face import Portrait

        rgba, box = plate["rgba"], plate["box"]
        a = rgba[..., 3:].astype(np.float32) / 255
        self.rgb = rgba[..., :3].astype(np.float32) / 255
        self.h, self.w = self.rgb.shape[:2]
        # The network paints a head on a green screen; the real set comes later.
        # When the head turns, the screen shows where there is no longer a head.
        bg = np.full_like(self.rgb, GREEN)
        self.flat, self.a = self.rgb * a + bg * (1 - a), a[..., 0]
        self.p = Portrait(nets, (self.flat * 255).round().astype(np.uint8), box)
        self.face_h = float(np.ptp(self.p.pts[:, 1]))
        self.eyes, self.chin_y = self.p.pts[[0, 6, 12, 18, 24, 30, 36, 42]].mean(0), float(self.p.pts[:, 1].max())
        S = self.S = int(round(512 * max(1.0, self.p.zoom)))
        k = S / 512
        self.Mk = np.diag([k, k]) @ self.p.M
        crop = lambda x, b=cv2.BORDER_REPLICATE: cv2.warpAffine(x, self.Mk, (S, S), flags=cv2.INTER_CUBIC, borderMode=b)
        self.src, self.src_a = crop(self.rgb).clip(0, 1), crop(self.a).clip(0, 1)
        t = plate["torso"].astype(np.float32) / 255
        y = np.arange(self.h, dtype=np.float32)[:, None]
        # A long beard hangs over the robe: how far down does it reach?
        mid = int(self.p.pts[self.p.pts[:, 1].argmax(), 0])
        near = slice(max(0, int(mid - 0.3 * self.face_h)), int(mid + 0.3 * self.face_h))
        free = ((self.a[:, near] > 0.5) & (t[:, near] < 0.4)).sum(1) > 0.03 * self.face_h
        free[: int(self.chin_y)] = True
        self.tip = float(np.argmin(np.r_[free, False]))
        t = np.maximum(t, np.clip((y - max(self.tip, self.chin_y + 1.1 * self.face_h)) / (0.2 * self.face_h), 0, 1))  # below it all is torso
        self.torso = np.clip((crop(t) - 0.30) / 0.40, 0, 1)
        f0, _ = next(iter(self.p.render(dict(exp=np.zeros((1, 21, 3), np.float32)))))
        self.g0 = self._gray(f0)
        self.up0 = cv2.resize(f0, (S, S), interpolation=cv2.INTER_CUBIC)
        self.lost = self.src * self.src_a[..., None] + crop(bg) * (1 - self.src_a[..., None]) - self.up0
        self.dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
        self.gx, self.gy = xx, yy
        # Where the animated square is trusted when pasted back over the still.
        u = np.minimum.reduce([xx, S - 1 - xx, (yy + S * 0.03), S - 1 - yy]) / S
        self.mask = np.clip((u - 0.015) / 0.10, 0, 1)
        self.mask = self.mask ** 2 * (3 - 2 * self.mask)
        lm = self.p.lm
        self.chin = lm[lm[:, 1].argmax()]
        self.brows = [Brow(lm[q], self.g0) for q in (slice(145, 165), slice(165, 185))] if plate.get("pale_brows") else []
        # Row by row below the chin: how much of the picture there the network moves.
        self.led = cv2.warpAffine(self.mask, cv2.invertAffineTransform(self.Mk), (self.w, self.h))[:, mid]
        # Hair that rises out of the animated square rides along with the skull.
        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        self.px, self.py = xx, yy
        up = np.clip((self.eyes[1] + 0.25 * self.face_h - yy) / (0.7 * self.face_h), 0, 1)
        self.ride = (up * up * (3 - 2 * up)).astype(np.float32)
        crown = self.src_a[: S // 3] * np.clip((self.mask[: S // 3] - 0.25) * 4, 0, 1)
        self.crown = crown * np.clip(1 - self.torso[: S // 3], 0, 1) + 1e-6

    @staticmethod
    def _gray(f):
        return cv2.cvtColor((f * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)

    @staticmethod
    def _screen(x):
        """How much green screen is in each pixel, 0..1."""
        full = GREEN[1] - max(GREEN[0], GREEN[2])
        return np.clip((x[..., 1] - np.maximum(x[..., 0], x[..., 2])) / full * 1.06 - 0.03, 0, 1)

    def frames(self, perf):
        """Yields (rgb premultiplied by nothing, alpha, chin shift in plate px)."""
        S, k = self.S, self.S / 512
        inv = cv2.invertAffineTransform(self.Mk)
        m = cv2.warpAffine(self.mask, inv, (self.w, self.h), flags=cv2.INTER_LINEAR)[..., None]
        green = np.float32(GREEN)
        prev, faces, flows = None, [], []
        for f, occ in self.p.render(perf):
            grey = self._gray(f)
            prev = self.dis.calc(grey, self.g0, prev.copy() if prev is not None else None)
            flow, sure = prev.copy(), np.zeros((512, 512, 1), np.float32)
            for b in self.brows:
                b.follow(grey, flow, sure)
            faces.append((f * 255 + 0.5).astype(np.uint8)), flows.append(np.dstack([flow, sure]).astype(np.float16))
        # Single hairs must not be found anew in every picture, or a beard shimmers:
        # the path they travel is smoothed over time, without lag.
        flows = gf(np.stack(flows).astype(np.float32), 1.1, axis=0, mode="nearest").astype(np.float16)
        for f, flow in zip(faces, flows):
            f = f.astype(np.float32) / 255
            flow = _blur(flow.astype(np.float32), 1.2)
            flow, sure = flow[..., :2], cv2.resize(flow[..., 2], (S, S), interpolation=cv2.INTER_LINEAR)
            big = cv2.resize(flow, (S, S), interpolation=cv2.INTER_LINEAR) * k
            mx, my = self.gx + big[..., 0], self.gy + big[..., 1]
            pull = lambda x: cv2.remap(x, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            # Pores and hairs come from the still, carried along the optical flow,
            # wherever the flow explains the picture (not inside an opening mouth or
            # under a closing lid). The network adds only what is larger than a hair.
            up = cv2.resize(f, (S, S), interpolation=cv2.INTER_CUBIC)
            new = up - pull(self.up0)
            soft = _blur(new, 2.2 * k)
            trust = np.maximum(np.exp(-(_blur(np.abs(soft).mean(2), 1.5) / 0.032) ** 2), 0.9 * sure)[..., None]
            y = pull(self.up0) + pull(self.lost) * trust + new * (1 - trust) + soft * trust
            al = pull(self.src_a)
            key = 1 - self._screen(_blur(up, 0.8))
            d = np.clip((np.abs(key - al) - 0.12) / 0.25, 0, 1)
            al = al + (key - al) * _blur(d * d * (3 - 2 * d), 1.0)
            # Take the green back out so edges sit on any set.
            soft = al[..., None]
            c = np.where(soft > 0.02, (y - green * (1 - soft)) / np.maximum(soft, 0.02), y).clip(0, 1)
            # Hair at the edge keeps its light but takes the colour of the hair inside.
            edge = np.clip(_blur(1 - al, 2.5) * 5, 0, 1)[..., None]
            lum = np.float32([0.3, 0.59, 0.11])
            w = np.clip((al - 0.9) / 0.1, 0, 1)
            calm = _blur(c * w[..., None], 7) / np.maximum(_blur(w, 7), 1e-3)[..., None]
            tinted = (c @ lum)[..., None] * calm / np.maximum(calm @ lum, 1e-3)[..., None]
            c = c + (tinted - c) * edge
            c[..., 1] = np.minimum(c[..., 1], (c[..., 0] + c[..., 2]) * 0.53 + 0.004)
            # The robe and the neck stay where the body is; a beard may hang over them.
            stay = (self.torso * (1 - _blur(np.clip((1 - pull(self.torso) - 0.15) / 0.5, 0, 1), 1.0)))[..., None]
            c, al = c * (1 - stay) + self.src * stay, al * (1 - stay[..., 0]) + self.src_a * stay[..., 0]
            rgb = cv2.warpAffine(c.astype(np.float32), inv, (self.w, self.h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            al = cv2.warpAffine(al.astype(np.float32), inv, (self.w, self.h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            fx, fy = [float((big[: S // 3, :, q] * self.crown).sum() / self.crown.sum() * 512 / S * self.p.zoom) for q in (0, 1)]
            mv = lambda q: cv2.remap(q, self.px + fx * self.ride, self.py + fy * self.ride, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            still, still_a = mv(self.rgb), mv(self.a)
            c0 = np.clip(self.chin, 12, 499).astype(int)
            shift = -flow[c0[1] - 12:c0[1] + 12, c0[0] - 12:c0[0] + 12].reshape(-1, 2).mean(0) * self.p.zoom
            yield (still * (1 - m) + rgb * m).clip(0, 1), (still_a * (1 - m[..., 0]) + al * m[..., 0]).clip(0, 1), shift


def dye(rgba, cloth, colour, gain=1.0):
    """Give a robe another colour. The sash, the skin and the lamplight on the
    folds stay as they are."""
    x = rgba[..., :3].astype(np.float32) / 255
    warm = x[..., 0] - x[..., 2]
    k = np.clip(cloth.astype(np.float32) / 255 * 1.3 - 0.15, 0, 1) * np.clip((0.085 - warm) / 0.05, 0, 1) * np.clip((0.42 - x.max(2)) / 0.12, 0, 1)
    k = _blur(k, 1.4)[..., None]
    lum = np.float32([0.3, 0.5, 0.2])
    y = (x @ lum)[..., None] * np.float32(colour) / float(np.dot(colour, lum)) * gain
    out = rgba.copy()
    out[..., :3] = ((x * (1 - k) + y * k).clip(0, 1) * 255 + 0.5).astype(np.uint8)
    return out


class Framing:
    """Where the actor stands in the picture: face height and position."""

    def __init__(self, actor, face=0.40, x=0.46, y=0.40):
        self.s = face * H / actor.face_h
        cut = actor.a[:3].max() > 0.5  # the picture stops above the forehead: the frame must stop there too
        if cut:
            self.s = max(self.s, 1.09 * H / actor.h)
        self.o = np.array([x * W, y * H]) - actor.eyes * self.s
        if cut:
            self.o[1] = min(self.o[1], -0.035 * H)
        # Never show where the still ends: neither below nor at a shoulder it cuts off.
        self.o[1] = max(self.o[1], H * 1.03 - actor.h * self.s)
        low = actor.a[actor.h // 2:]
        if low[:, :3].max() > 0.5:
            self.o[0] = min(self.o[0], -0.03 * W)
        elif low[:, -3:].max() > 0.5:
            self.o[0] = max(self.o[0], W * 1.03 - actor.w * self.s)


def close(actor, act, back, frame, camera, air, look=None):
    """back(i) -> sharp set plate (H,W,3). camera: dict(push, slide) over the shot."""
    n = len(act["perf"]["pitch"])
    look = dict(blur=11, wrap=0.35, set_gain=0.80, smoke=0.16) | (look or {})
    push = np.linspace(0, 1, n)
    push = push * push * (3 - 2 * push) * 0.35 + push * 0.65
    rng = np.random.default_rng(look.get("seed", 3))
    hand = gf(rng.normal(0, 1, (n + 60, 2)), 9, axis=0)[30:30 + n]
    hand = hand / hand.std(0) * [1.3, 0.9] * K * look.get('hand', 1.0)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    buf, chins = [], []
    for rgb, al, d in actor.frames(act["perf"]):
        buf.append(((rgb * 65535).astype(np.uint16), (al * 255).astype(np.uint8))), chins.append(d)
    chins = np.array(chins)
    fh, ex, chin = actor.face_h, actor.eyes[0], actor.chin_y
    waist, sh = chin + 3.1 * fh, chin + 0.42 * fh  # in plate pixels
    lean, br = act["lean"], act["breath"]
    sway = act["sway"] * fh / 0.19  # a face is about 19 cm from brow to chin
    # A beard follows the jaw softly and a little late, less towards its tip. Up to
    # the edge of the animated square the network has moved it already.
    late = np.stack([spring(gf(chins[:, q], 1.0), 2.4, 0.75) for q in (0, 1)], 1)
    long = float(np.clip(((actor.tip - chin) / fh - 0.35) / 0.45, 0, 1))  # a short beard is one with the jaw
    robe = np.stack([spring(x, 1.1, 0.55) - x for x in (sway[:, 0] + lean * fh * 0.02, sway[:, 1])], 1)
    f = act["facing"]
    for i in range(n):
        rgb, al = buf[i]
        buf[i] = None
        z = 1 + camera.get("push", 0.03) * push[i]
        cx, cy = K * camera.get("slide", 0) * push[i] + hand[i, 0], K * camera.get("rise", 0) * push[i] + hand[i, 1]
        ox, oy = frame.o + actor.eyes * frame.s
        # Inverse map: screen -> zoom about the eyes -> plate -> body.
        px = ((xx - ox - cx) / z + ox - frame.o[0]) / frame.s
        py = ((yy - oy - cy) / z + oy - frame.o[1]) / frame.s
        u = np.clip((waist - py) / (waist - sh), 0, 1)
        u = u * u * (3 - 2 * u)
        low = np.clip((py - sh) / (1.6 * fh), 0, 1)
        th = np.radians(lean[i]) * u
        chest = np.exp(-((py - sh - 0.75 * fh) / (0.75 * fh)) ** 2)
        reach = np.clip((py - chin) / max(1.0, actor.tip - chin), 0, 1)
        hang = np.clip((py - chin + 0.16 * fh) / (0.30 * fh), 0, 1) ** 1.3 * np.exp(-((px - ex - 0.10 * fh * f) / (0.28 * fh)) ** 2) * np.clip((actor.tip + 0.22 * fh - py) / (0.22 * fh), 0, 1)
        led = np.interp(py, np.arange(actor.h), actor.led)
        pull = [long * hang * (late[i, q] * (1 - 0.40 * reach) - chins[i, q] * led) for q in (0, 1)]
        dx = f * th * (waist - py) + sway[i, 0] * (0.55 + 0.45 * u) + robe[i, 0] * low + (px - ex) * 0.018 * br[i] * chest + pull[0]
        dy = f * th * (px - ex) - sway[i, 1] * u - br[i] * 0.040 * fh * u * (0.35 + 0.65 * np.clip((py - chin) / (0.3 * fh), 0, 1)) - robe[i, 1] * low + pull[1]
        mx, my = (px - dx).astype(np.float32), (py - dy).astype(np.float32)
        c = cv2.remap(rgb, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 65535
        a = cv2.remap(al, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT).astype(np.float32) / 255
        bg = (bokeh(back(i), look["blur"] * K) if look["blur"] else back(i))
        bg = air.haze(bg * look["set_gain"], i, look["smoke"], 1.6)
        # Light wrap: the room spills over the outline, and its flames move on him.
        inner = np.clip(1 - _blur(a, 9 * K), 0, 1)[..., None] * a[..., None]
        c = 1 - (1 - c) * (1 - _blur(bg, 22 * K) * inner * look["wrap"] * 1.6)
        # The same lamp that lights the room lights the face: one flicker curve for both.
        if look.get("light"):
            c = look["light"](c, i, (ox + cx, oy + cy), fh * frame.s)
        if look.get('behind'):
            bg = look['behind'](bg, a, i)
        im = c * a[..., None] + bg * (1 - a[..., None])
        if look.get("front"):
            near = look["front"](i, (cx, cy))
            im = im * (1 - near[..., 3:]) + near[..., :3]
        yield (air.motes(air.haze(im, i, look["smoke"] * 0.22, 2.6, bg), i, look.get('motes', 0.35))).astype(np.float32)
