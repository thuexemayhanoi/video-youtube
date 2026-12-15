"""Nền tranh thủy mặc vẽ bằng thuật toán (không ảnh ngoài, không bản quyền, chạy CPU).

Mỗi cảnh: giấy dó + các lớp núi mực loang chìm dần vào sương + mô-típ theo từ khóa ảnh của cảnh
(trăng, nước, thác, đền/cổng, chim, đèn lồng, tuyết, trời đỏ, cây tùng) + ấn son. Cùng seed cho cùng ảnh.
"""
from __future__ import annotations

import hashlib
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PAPER = np.array([236, 226, 204], np.float32)
INK = np.array([22, 20, 19], np.float32)
SEAL = (178, 46, 36)


def _rng(key: str) -> np.random.Generator:
    return np.random.default_rng(int(hashlib.sha256(key.encode("utf-8")).hexdigest()[:12], 16))


def _noise1(n: int, rng, octaves=6, base=4) -> np.ndarray:
    out, amp, tot = np.zeros(n), 1.0, 0.0
    x = np.linspace(0, 1, n)
    for o in range(octaves):
        k = base * 2 ** o
        pts = rng.standard_normal(k + 2)
        out += amp * np.interp(x * k, np.arange(k + 2), pts)
        tot += amp
        amp *= 0.5
    return out / tot


def _noise2(h: int, w: int, rng, scale=8) -> np.ndarray:
    img = Image.fromarray((rng.random((max(2, h // scale), max(2, w // scale))) * 255).astype(np.uint8))
    return np.asarray(img.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(scale / 2)),
                      np.float32) / 255.0


def _has(q: str, *words) -> bool:
    return any(w in q for w in words)


def _soft(img: Image.Image, polys: list, blur: float) -> Image.Image:
    """Vẽ các mảng mực (pts, fill RGBA) lên lớp riêng, làm nhòe mép như mực loang rồi phủ lên tranh."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    for pts, fill in polys:
        ld.polygon(pts, fill=fill)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(img.convert("RGBA"), layer).convert(img.mode)


def paint(query: str, size: tuple[int, int], seed: int = 0) -> Image.Image:
    """Vẽ một bức thủy mặc cỡ `size` (lớn hơn khung để máy quay trôi)."""
    W, H = size
    q = (query or "").lower()
    rng = _rng(f"{q}|{seed}")
    # giấy dó: nền ấm + sợi + loang nhẹ
    fib = _noise2(H, W, rng, 3) * 0.5 + _noise2(H, W, rng, 40) * 0.5
    warm = 1.0 if not _has(q, "red", "fire", "sunset", "blood", "crimson") else 0.0
    paper = PAPER[None, None, :] * (0.93 + 0.09 * fib[..., None])
    if warm == 0.0:  # trời đỏ: quầng son phía trên
        yy = np.linspace(0, 1, H)[:, None, None]
        paper = paper * (1 - 0.35 * np.exp(-((yy - 0.28) / 0.22) ** 2)) + np.array([205, 92, 70]) * 0.35 * np.exp(
            -((yy - 0.28) / 0.22) ** 2)
    dark = np.zeros((H, W), np.float32)  # độ đậm mực 0..1

    # trăng / mặt trời
    if _has(q, "moon", "night", "sun", "eclipse", "star", "lantern") or rng.random() < 0.35:
        cx, cy, r = W * rng.uniform(0.25, 0.75), H * rng.uniform(0.12, 0.26), W * rng.uniform(0.07, 0.11)
        yy, xx = np.mgrid[0:H, 0:W]
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        red_sun = _has(q, "sun", "red", "fire")
        disk = np.clip((r - d) / 6, 0, 1)
        if red_sun:
            paper = paper * (1 - disk[..., None] * 0.7) + np.array([196, 60, 44]) * disk[..., None] * 0.7
        else:
            dark += np.clip((d - r) / 3, 0, 1) * np.exp(-((d - r) / (r * 0.6)) ** 2) * 0.18  # quầng mực quanh trăng
            paper = paper * (1 - disk[..., None] * 0.25) + 255 * disk[..., None] * 0.25

    # các lớp núi: xa nhạt, gần đậm; sương che chân núi
    water = _has(q, "sea", "ocean", "river", "lake", "water", "wave", "carp", "well", "pond", "flood", "bay")
    layers = int(rng.integers(3, 6))
    horizon = H * (0.62 if water else 0.80)
    xs = np.arange(W)
    for k in range(layers):
        t = k / max(1, layers - 1)
        base = H * (0.30 + 0.42 * t)
        if water:
            base = min(base, horizon - H * 0.02)
        amp = H * rng.uniform(0.10, 0.22) * (1.15 - 0.5 * t)
        ridge = base - amp * (0.5 + 0.5 * _noise1(W, rng, 6, int(rng.integers(2, 5))))
        # đỉnh nhọn kiểu Hoàng Sơn ở lớp giữa
        if 0 < k < layers - 1 and rng.random() < 0.6:
            for _ in range(int(rng.integers(1, 4))):
                px, pw = rng.uniform(0, W), rng.uniform(W * 0.05, W * 0.14)
                ridge -= H * rng.uniform(0.05, 0.14) * np.exp(-((xs - px) / pw) ** 2)
        yy = np.arange(H)[:, None]
        below = yy - ridge[None, :]
        fall = H * (0.10 + 0.10 * t)
        body = np.clip(below / 4, 0, 1) * np.exp(-np.clip(below, 0, None) / fall)  # đậm ở sống núi, nhạt dần
        streak = _noise2(H, W, rng, 6)  # vân nét cọ khô
        density = (0.16 + 0.62 * t) * (0.65 + 0.55 * streak)
        dark = dark + (1 - dark) * np.clip(body * density, 0, 1)
        # sương: dải trắng ngang
        mist_y = base + amp * 0.2
        mist = np.exp(-((yy - mist_y) / (H * 0.05)) ** 2) * (0.55 + 0.45 * _noise2(H, W, rng, 60))
        dark *= 1 - 0.85 * mist

    # nước: vùng dưới đường chân trời, gợn ngang, phản chiếu mờ
    if water:
        yy = np.arange(H)[:, None]
        sea = (yy > horizon).astype(np.float32)
        ripple = np.abs(np.sin((yy / H) * 220 + _noise2(H, W, rng, 30) * 9)) ** 8
        refl = np.flipud(dark) * 0.25
        dark = dark * (1 - sea) + sea * np.clip(refl[-H:] + ripple * 0.10 * (yy / H) * _noise2(H, W, rng, 20), 0, 1)

    img = Image.fromarray(np.clip(paper * (1 - dark[..., None]) + INK * dark[..., None], 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img, "RGBA")

    # cành tùng vươn từ mép khung: nét cành mảnh + chùm lá kim dẹt
    if _has(q, "pine", "tree", "forest", "cliff") or rng.random() < 0.3:
        side = -1 if rng.random() < 0.5 else 1
        x, y = (0 if side < 0 else W), H * rng.uniform(0.10, 0.22)
        pts = [(x, y)]
        for i in range(6):
            pts.append((pts[-1][0] - side * W * 0.07, pts[-1][1] + rng.uniform(-H * 0.012, H * 0.02)))
        d.line(pts, fill=(30, 28, 26, 230), width=int(W * 0.012), joint="curve")
        for (bx, by) in pts[1:]:
            for _ in range(int(rng.integers(10, 18))):
                a = rng.uniform(-math.pi, 0)
                L = W * rng.uniform(0.02, 0.05)
                d.line([(bx, by), (bx + math.cos(a) * L * 1.6, by + math.sin(a) * L * 0.6)], fill=(28, 26, 24, 170), width=2)
    # đền / cổng / chùa: chùa nhỏ ở xa, đứng trên mỏm đá (không lơ lửng), tông nhạt, cao hơn đầu nhân vật
    if _has(q, "temple", "gate", "pagoda", "palace", "shrine", "tower", "city", "village", "house", "court"):
        cx, cy, s = W * rng.uniform(0.40, 0.60), H * rng.uniform(0.36, 0.42), W * rng.uniform(0.09, 0.12)
        ink, ink2 = (78, 72, 66, 190), (60, 55, 50, 205)
        # mỏm núi đỡ chùa: sườn lởm chởm, loe dần xuống và tan vào dải sương
        yb0, yb1 = cy + s * 0.02, H * 0.62
        pts = [(cx - s * 0.75, yb0), (cx + s * 0.75, yb0)]
        n = 9
        for i in range(1, n + 1):
            u = i / n
            pts.append((cx + s * (0.75 + 2.2 * u) + W * rng.uniform(-0.012, 0.012), yb0 + (yb1 - yb0) * u))
        for i in range(n, 0, -1):
            u = i / n
            pts.append((cx - s * (0.75 + 2.0 * u) + W * rng.uniform(-0.012, 0.012), yb0 + (yb1 - yb0) * u))
        img = _soft(img, [(pts, (112, 105, 97, 135))], max(3, W / 260))
        d = ImageDraw.Draw(img, "RGBA")
        lv = int(rng.integers(1, 4))
        for lvl in range(lv):
            yb = cy - lvl * s * 0.42
            wd = s * (1 - lvl * 0.2)
            for px in (cx - wd * 0.3, cx + wd * 0.3):  # cột
                d.line([(px, yb), (px, yb - s * 0.26)], fill=ink, width=max(2, int(s * 0.04)))
            d.rectangle([cx - wd * 0.24, yb - s * 0.24, cx + wd * 0.24, yb - s * 0.02], fill=(95, 88, 80, 150))
            d.polygon([(cx - wd * 0.66, yb - s * 0.20), (cx - wd * 0.5, yb - s * 0.25), (cx + wd * 0.5, yb - s * 0.25),
                       (cx + wd * 0.66, yb - s * 0.20), (cx + wd * 0.33, yb - s * 0.40), (cx - wd * 0.33, yb - s * 0.40)],
                      fill=ink2)
        if _has(q, "lantern", "red", "temple", "gate"):
            d.ellipse([cx - 6, cy - s * 0.18, cx + 6, cy - s * 0.18 + 15], fill=(*SEAL, 220))

    # đèn lồng đỏ treo
    if _has(q, "lantern", "festival", "new year"):
        for _ in range(int(rng.integers(2, 5))):
            lx, ly = W * rng.uniform(0.15, 0.85), H * rng.uniform(0.08, 0.25)
            d.line([(lx, 0), (lx, ly)], fill=(30, 30, 30, 200), width=3)
            d.ellipse([lx - 30, ly, lx + 30, ly + 70], fill=(*SEAL, 240))

    # chim: nét chữ V bay xa
    if _has(q, "bird", "crane", "crow", "phoenix", "wing", "flock", "fly"):
        for _ in range(int(rng.integers(3, 9))):
            bx, by, s = W * rng.uniform(0.15, 0.85), H * rng.uniform(0.12, 0.35), rng.uniform(10, 26)
            d.line([(bx - s, by - s * 0.4), (bx, by), (bx + s, by - s * 0.5)], fill=(25, 24, 23, 220), width=4)

    # thác nước: nhiều nét nước mảnh, đậm nhạt khác nhau, tan vào sương ở chân thác
    if _has(q, "waterfall", "cascade", "dragon gate"):
        fx = W * rng.uniform(0.38, 0.62)
        top, bot = H * 0.24, H * 0.72
        cliffs = []
        for side in (-1, 1):  # vách đá hai bên thác: mép lởm chởm, nhạt dần xuống
            pts = [(fx + side * W * 0.03, top)]
            for i in range(1, 10):
                pts.append((fx + side * W * (0.03 + rng.uniform(0.0, 0.012)), top + (bot - top) * i / 9))
            for i in range(9, -1, -1):
                pts.append((fx + side * W * (0.10 + 0.05 * i / 9 + rng.uniform(-0.015, 0.015)), top + (bot - top) * i / 9))
            cliffs.append((pts, (80, 75, 69, 115)))
        img = _soft(img, cliffs, max(3, W / 220))
        d = ImageDraw.Draw(img, "RGBA")
        for _ in range(26):
            x0 = fx + W * rng.uniform(-0.03, 0.03)
            y0 = top + H * rng.uniform(0, 0.05)
            y1 = bot - H * rng.uniform(0, 0.08)
            d.line([(x0, y0), (x0 + W * rng.uniform(-0.006, 0.006), y1)],
                   fill=(250, 247, 240, int(rng.uniform(70, 170))), width=int(rng.uniform(2, 7)))
        for k in range(6):  # bọt nước / sương chân thác
            r = W * (0.05 + 0.025 * k)
            d.ellipse([fx - r, bot - r * 0.35, fx + r, bot + r * 0.35], fill=(248, 245, 238, 40))

    img = img.filter(ImageFilter.GaussianBlur(1.1))
    # tuyết
    if _has(q, "snow", "winter", "ice", "frozen"):
        d = ImageDraw.Draw(img, "RGBA")
        for _ in range(500):
            x, y, r = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1.5, 4)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 190))

    # ấn son góc dưới
    d = ImageDraw.Draw(img, "RGBA")
    s = int(W * 0.06)
    sx, sy = int(W * 0.84), int(H * 0.86)
    d.rounded_rectangle([sx, sy, sx + s, sy + s], radius=6, fill=(*SEAL, 225))
    d.rectangle([sx + s * 0.22, sy + s * 0.22, sx + s * 0.78, sy + s * 0.78], outline=(236, 226, 204, 220), width=3)
    return img


def make_ink_bg(query: str, size: tuple[int, int], seed: int = 0) -> Image.Image:
    """Bức thủy mặc + lớp tối nhẹ để chữ trắng và phụ đề vẫn đọc rõ."""
    W, H = size
    img = paint(query, size, seed).convert("RGBA")
    shade = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(shade)
    for y in range(H):
        t = y / H
        a = 50 + int(85 * math.exp(-((t - 0.36) / 0.16) ** 2)) + int(110 * max(0.0, (t - 0.72) / 0.28))
        d.line([(0, y), (W, y)], fill=(12, 10, 9, min(a, 215)))
    return Image.alpha_composite(img, shade).convert("RGB")
