"""Turns any character picture into an actor the engine can use.

BEN2 (MIT) separates the person from the background down to single hairs.
MediaPipe's multiclass segmenter (Apache-2.0) tells head, neck, hands and
clothes apart, so that later only the head is animated and the robe stays put."""

from pathlib import Path

import cv2
import numpy as np


def _square(x):
    h, w = x.shape[:2]
    n = max(h, w)
    return cv2.copyMakeBorder(x, 0, n - h, 0, n - w, cv2.BORDER_REPLICATE), n


def _guided(guide, x, r=9, eps=4e-4):
    """Guided filter: gives a coarse mask the edges of the picture."""
    box = lambda q: cv2.boxFilter(q, -1, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)
    mg, mx = box(guide), box(x)
    a = (box(guide * x) - mg * mx) / (box(guide * guide) - mg * mg + eps)
    return (box(a) * guide + box(mx - a * mg)).clip(0, 1)


class Parser:
    """Background, hair, body skin, face skin, clothes, other: 20 ms a picture."""

    def __init__(self, models):
        import openvino as ov

        self.kind = ov.Core().compile_model(str(Path(models) / "parts" / "selfie_multiclass_256x256.tflite"), "CPU")

    def __call__(self, rgb):
        """uint8 picture -> (h, w, 6) probabilities, same size, soft edges."""
        h, w = rgb.shape[:2]
        sq, n = _square(rgb)
        y = self.kind([cv2.resize(sq, (256, 256), interpolation=cv2.INTER_AREA)[None].astype(np.float32) / 255])[0][0]
        y = cv2.resize(y, (n, n), interpolation=cv2.INTER_CUBIC)[:h, :w]
        e = np.exp((y - y.max(2, keepdims=True)) * 2.5)
        return e / e.sum(2, keepdims=True)


class Cutter:
    """BEN2 through OpenVINO: 2.5 s a picture where the processor has bf16, against
    22 s with ONNX Runtime."""

    def __init__(self, models):
        import openvino as ov

        core = ov.Core()
        quick = "BF16" in core.get_property("CPU", "OPTIMIZATION_CAPABILITIES")
        self.hair = core.compile_model(str(Path(models) / "ben2" / "onnx" / "model_fp16.onnx"), "CPU",
                                       {"INFERENCE_PRECISION_HINT": "bf16" if quick else "f32", "PERFORMANCE_HINT": "LATENCY"})
        self.parse = Parser(models)

    def matte(self, rgb):
        """uint8 picture -> alpha 0..1, same size."""
        h, w = rgb.shape[:2]
        sq, n = _square(rgb)
        x = cv2.resize(sq, (1024, 1024), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
        x = (x - np.float32([0.485, 0.456, 0.406])) / np.float32([0.229, 0.224, 0.225])
        y = self.hair([x.transpose(2, 0, 1)[None]])[0][0, 0].astype(np.float32)
        return cv2.resize(y, (n, n), interpolation=cv2.INTER_AREA if n < 1024 else cv2.INTER_CUBIC)[:h, :w].clip(0, 1)

    def parts(self, rgb):
        """-> cloth, skin of neck and hands: soft masks, same size."""
        e = self.parse(rgb)
        # Where the face is, for the landmark network: centre and half height.
        n_, lab, st, mid = cv2.connectedComponentsWithStats((e[..., 3] > 0.5).astype(np.uint8))
        k = 1 + int(st[1:, 4].argmax()) if n_ > 1 else 0
        self.face = [int(mid[k][0]), int(mid[k][1]), int(max(st[k][2], st[k][3]) * 0.62)] if k else None
        g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
        return _guided(g, e[..., 4]), _guided(g, e[..., 2])


def clean(rgb, a):
    """Remove the old background from half-transparent hair (its colour is
    estimated from the pixels around the person) and spread the edge colour
    outwards, so the actor can stand anywhere."""
    x = rgb.astype(np.float32) / 255
    w = np.clip(1 - a * 4, 0, 1)
    blur = lambda q, s: cv2.GaussianBlur(q, (0, 0), s)
    back = blur(x * w[..., None], 18) / np.maximum(blur(w, 18), 1e-3)[..., None]
    f = np.where(a[..., None] > 0.03, (x - back * (1 - a[..., None])) / np.maximum(a[..., None], 0.12), x)
    f = f.clip(0, 1)
    solid = np.clip((a - 0.86) / 0.1, 0, 1)
    acc, have = f * solid[..., None], solid.copy()
    for s in (2, 5, 12, 30):
        v = blur(solid, s)
        fill = blur(f * solid[..., None], s) / np.maximum(v, 1e-3)[..., None]
        need = np.clip(1 - have, 0, 1) * (v > 1e-3)
        acc += fill * need[..., None]
        have = np.minimum(1, have + need)
    # Fine hairs keep their own light, everything fainter takes the edge colour.
    k = np.clip((a - 0.25) / 0.4, 0, 1)[..., None]
    return ((f * k + acc * (1 - k)).clip(0, 1) * 255 + 0.5).astype(np.uint8)


def actor(cutter, rgb):
    """-> RGBA picture and torso mask (what must not follow the head)."""
    a = cutter.matte(rgb)
    cloth, skin = cutter.parts(rgb)
    return np.dstack([clean(rgb, a), (a * 255 + 0.5).astype(np.uint8)]), ((cloth + skin).clip(0, 1) * 255).astype(np.uint8), (cloth * 255).astype(np.uint8)


def back_marks(a):
    """On a back view: where the collar is and how many pixels make a metre.
    Read from the outline, a grown man's head with its cloth being 21 cm wide."""
    on = a > 0.5
    rows = np.flatnonzero(on.any(1))
    wide = np.array([np.ptp(np.flatnonzero(on[y])) + 1 if on[y].any() else 0 for y in range(len(a))], np.float32)
    body = float(np.median(wide[rows[len(rows) // 2:]]))
    head = wide[rows[0]:rows[0] + int(0.9 * body)]
    top = head[: int(np.argmax(head > 0.62 * body))] if (head > 0.62 * body).any() else head  # above the shoulders
    skull = float(np.percentile(top, 80))
    y = rows[0] + len(top)
    x = np.flatnonzero(on[max(rows[0], y - int(0.45 * skull))])
    return dict(collar=[int((x[0] + x[-1]) / 2), int(y - 0.10 * skull)], ppm=round(skull / 0.21))
