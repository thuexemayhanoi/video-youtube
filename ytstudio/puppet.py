"""Short rối bóng (皮影): màn vải rọi đèn dầu, rối da nhuộm có khớp do Opus khắc (SVG), que điều khiển,
run tay, tắt/bật đèn chuyển cảnh, bảng phụ đề sơn mài, nhạc trống-chiêng tổng hợp bằng numpy.

Ánh sáng theo mô hình 'xuyên sáng': ảnh = đèn × (da nhuộm nhân dồn) × vải. Lỗ khắc sáng nhất, chồng lớp tối đi.
"""
from __future__ import annotations

import json
import math
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from .cine import SR, _ease, load_audio, plan, split_caption
from .render import write_srt
from .rig import pose, wave_amp

W, H, FPS = 1080, 1920, 24
CW, CH = 1300, 2310
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_R = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"

KEYMAP = [  # từ khoá phong cảnh -> mảnh phông
    (("moon", "night"), "moon"), (("sun", "red sky", "fire", "dawn", "sunset"), "sun"),
    (("cloud", "sky", "storm", "rain", "heaven", "mist"), "clouds"),
    (("mountain", "peak", "snow", "ridge", "kunlun", "hill"), "mountains"),
    (("cliff", "rock", "stone", "gorge", "crag"), "cliff"), (("pine", "tree", "forest", "bamboo"), "pine"),
    (("temple", "pavilion", "house", "hut", "village", "hall", "shrine"), "pavilion"),
    (("gate", "palace", "city", "door", "court", "wall"), "gate"), (("cave", "den", "grotto"), "cave"),
    (("bell",), "bell"), (("sea", "wave", "ocean", "flood", "whirlpool"), "waves"),
    (("river", "lake", "reed", "marsh", "bank", "lotus", "pond", "well", "water"), "reeds"),
]
# vị trí trên khung thế giới: (cx, đáy, cao) theo tỷ lệ
PLACE = {"moon": (0.70, 0.36, 0.26), "sun": (0.66, 0.36, 0.26), "clouds": (0.35, 0.40, 0.22),
         "mountains": (0.5, 0.80, 0.24), "cliff": (0.16, 0.88, 0.55), "pine": (0.84, 0.88, 0.40),
         "pavilion": (0.78, 0.88, 0.30), "gate": (0.72, 0.88, 0.34), "cave": (0.30, 0.88, 0.36),
         "bell": (0.78, 0.55, 0.30), "waves": (0.5, 1.0, 0.20), "reeds": (0.5, 1.0, 0.18)}
BACK = ("moon", "sun", "clouds", "mountains")


def pieces_for(landscape: str) -> list[str]:
    q = (landscape or "").lower()
    out = []
    for keys, name in KEYMAP:
        if any(k in q for k in keys) and name not in out:
            out.append(name)
    if not any(p in out for p in ("mountains", "waves", "reeds")):
        out.append("mountains")
    if "moon" in out and "sun" in out:
        out.remove("sun")
    return out[:5]


# ---------- vật liệu ----------
def _noise(h, w, seed, scales=(4, 16, 64)):
    r = np.random.default_rng(seed)
    n = np.zeros((h, w), np.float32)
    for sc in scales:
        g = r.random((max(2, h // sc), max(2, w // sc))).astype(np.float32)
        n += np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    n -= n.min()
    return n / (n.max() + 1e-6)


def cloth() -> np.ndarray:
    """Vải bông: sợi dệt + đốm + mép tối. Giá trị truyền sáng 0..1 (W×H×3)."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    weave = 0.5 + 0.5 * np.sin(xx * 1.9) * np.sin(yy * 1.9)
    blot = _noise(H, W, 5, (60, 240))
    speck = _noise(H, W, 9, (2, 3))
    v = 0.86 + 0.05 * weave + 0.07 * blot + 0.03 * speck
    edge = np.minimum(np.minimum(xx, W - xx) / (W * 0.18), np.minimum(yy, H - yy) / (H * 0.12)).clip(0, 1)
    v *= 0.72 + 0.28 * edge ** 0.6
    tint = np.array([1.0, 0.93, 0.80], np.float32)
    return v[..., None] * tint


def lamp(intensity: float, t: float, seed=0) -> np.ndarray:
    """Đèn dầu sau màn: quầng rộng + tâm sáng, chập chờn ~7 Hz."""
    if not hasattr(lamp, "_base"):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d1 = ((xx - W * 0.5) / (W * 0.85)) ** 2 + ((yy - H * 0.42) / (H * 0.62)) ** 2
        d2 = ((xx - W * 0.52) / (W * 0.30)) ** 2 + ((yy - H * 0.40) / (H * 0.22)) ** 2
        lamp._base = (np.exp(-d1 * 1.4) * 1.0 + np.exp(-d2 * 1.8) * 0.55).astype(np.float32)
    fl = 1 + 0.035 * math.sin(t * 2 * math.pi * 7.3 + seed) + 0.02 * math.sin(t * 2 * math.pi * 13.1 + 2 * seed)
    return lamp._base * (1.45 * intensity * fl)


def hide_tex(size, seed=3) -> Image.Image:
    n = _noise(size[1], size[0], seed, (3, 12, 48))
    v = (0.80 + 0.20 * n) * 255
    return Image.fromarray(np.dstack([v, v * 0.97, v * 0.9]).astype(np.uint8), "RGB")


def svg_raster(svg: str, w: int, h: int) -> Image.Image:
    import cairosvg
    import io
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=w, output_height=h)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def multiply_into(trans: Image.Image, piece: Image.Image, xy, tex: Image.Image | None = None):
    """Nhân mảnh da (RGBA) vào canvas truyền sáng (RGB trắng) tại xy."""
    x, y = int(xy[0]), int(xy[1])
    box = (max(0, x), max(0, y), min(trans.width, x + piece.width), min(trans.height, y + piece.height))
    if box[2] <= box[0] or box[3] <= box[1]:
        return
    pc = piece.crop((box[0] - x, box[1] - y, box[2] - x, box[3] - y))
    rgb = pc.convert("RGB")
    if tex is not None:
        rgb = ImageChops.multiply(rgb, tex.crop((0, 0, rgb.width, rgb.height)).resize(rgb.size)
                                  if tex.size != rgb.size else tex)
    layer = Image.new("RGB", pc.size, (255, 255, 255))
    layer.paste(rgb, mask=pc.getchannel("A"))
    region = trans.crop(box)
    trans.paste(ImageChops.multiply(region, layer), box[:2])


def finish(trans_rgb: np.ndarray, light: np.ndarray, cl: np.ndarray) -> Image.Image:
    hdr = light[..., None] * cl * (trans_rgb.astype(np.float32) / 255)
    img = 1 - np.exp(-hdr * np.array([1.05, 0.92, 0.70], np.float32))
    img = np.clip(img, 0, 1)
    img = img * img * (3 - 2 * img) * 0.35 + img * 0.65  # S-curve nhẹ
    return Image.fromarray((img * 255).astype(np.uint8), "RGB")


def bloom(im: Image.Image) -> Image.Image:
    small = im.resize((W // 6, H // 6)).filter(ImageFilter.GaussianBlur(10)).resize((W, H))
    return ImageChops.add(im, ImageChops.multiply(small, Image.new("RGB", (W, H), (70, 52, 34))))


# ---------- sân khấu ----------
def stage(frame: Image.Image, k: float, t: float) -> Image.Image:
    """Nhìn từ ghế khán giả: khung sơn mài + đầu khán giả; k=1 là đầy màn."""
    if k >= 0.999:
        return frame
    bg = Image.new("RGB", (W, H), (24, 12, 9))
    d = ImageDraw.Draw(bg)
    fw, fh = int(W * k), int(H * k)
    x0, y0 = (W - fw) // 2, int((H - fh) * 0.42)
    pad = int(60 * k)
    d.rectangle([x0 - pad, y0 - pad * 2, x0 + fw + pad, y0 + fh + pad], fill=(96, 26, 18))
    d.rectangle([x0 - pad + 12, y0 - pad * 2 + 12, x0 + fw + pad - 12, y0 + fh + pad - 12], outline=(190, 150, 70),
                width=4)
    bg.paste(frame.resize((fw, fh)), (x0, y0))
    hd = ImageDraw.Draw(bg, "RGBA")
    r = np.random.default_rng(4)
    for i in range(9):  # đầu khán giả
        cx = W * (i + 0.5) / 9 + r.uniform(-30, 30)
        rr = r.uniform(70, 95)
        cy = H - 140 + math.sin(t * 0.8 + i) * 3
        hd.ellipse([cx - rr, cy - rr * 1.15, cx + rr, cy + rr], fill=(10, 6, 5, 255))
        hd.ellipse([cx - rr * 1.5, cy + rr * 0.5, cx + rr * 1.5, cy + rr * 2.6], fill=(10, 6, 5, 255))
    return bg


def placard(img: Image.Image, text: str, y: int, size=44, alpha=1.0):
    d = ImageDraw.Draw(img, "RGBA")
    f = ImageFont.truetype(SERIF, size)
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        nx = f"{cur} {w_}".strip()
        if cur and d.textlength(nx, font=f) > W - 240:
            lines.append(cur)
            cur = w_
        else:
            cur = nx
    if cur:
        lines.append(cur)
    lh = int(size * 1.3)
    bw = max(d.textlength(ln, font=f) for ln in lines) + 90
    bh = lh * len(lines) + 46
    x0 = (W - bw) / 2
    a = int(235 * alpha)
    d.rounded_rectangle([x0, y, x0 + bw, y + bh], 10, fill=(38, 20, 14, a))
    d.rounded_rectangle([x0 + 9, y + 9, x0 + bw - 9, y + bh - 9], 6, outline=(196, 158, 78, a), width=2)
    for i, ln in enumerate(lines):
        d.text(((W - d.textlength(ln, font=f)) / 2, y + 23 + i * lh), ln, font=f, fill=(246, 230, 196, int(255 * alpha)))


def plaque(img: Image.Image, title: str, sub: str, k: float):
    """Bảng tên phim bằng da tối, chữ khắc sáng; ép lên màn (to-mờ -> nét)."""
    pl = Image.new("RGBA", (W - 140, 520), (0, 0, 0, 0))
    d = ImageDraw.Draw(pl)
    d.rounded_rectangle([0, 0, pl.width - 1, pl.height - 1], 30, fill=(46, 24, 16, 245), outline=(20, 10, 8), width=6)
    d.rounded_rectangle([18, 18, pl.width - 19, pl.height - 19], 22, outline=(200, 150, 70), width=3)
    f = ImageFont.truetype(SERIF, 66)
    words, lines, cur = title.split(), [], ""
    for w_ in words:
        nx = f"{cur} {w_}".strip()
        if cur and d.textlength(nx, font=f) > pl.width - 120:
            lines.append(cur)
            cur = w_
        else:
            cur = nx
    lines.append(cur)
    y = 70
    for ln in lines[:3]:
        d.text(((pl.width - d.textlength(ln, font=f)) / 2, y), ln, font=f, fill=(255, 214, 140))
        y += 86
    fs = ImageFont.truetype(SERIF_R, 42)
    d.text(((pl.width - d.textlength(sub, font=fs)) / 2, y + 30), sub, font=fs, fill=(232, 120, 90))
    s = 1 + 0.22 * (1 - k)
    pl2 = pl.resize((int(pl.width * s), int(pl.height * s)))
    if k < 1:
        pl2 = pl2.filter(ImageFilter.GaussianBlur(14 * (1 - k)))
    pl2.putalpha(pl2.getchannel("A").point(lambda v: int(v * min(1, k * 1.5))))
    img.paste(pl2, ((W - pl2.width) // 2, int(H * 0.36 - pl2.height / 2)), pl2)


# ---------- âm thanh: trống, mõ, chiêng ----------
def _env(n, dec):
    return np.exp(-np.arange(n) / (SR * dec)).astype(np.float32)


def woodblock():
    n = int(SR * 0.08)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1750 * t) * 0.8 + np.random.default_rng(1).standard_normal(n) * 0.15) * _env(n, 0.012)


def drum():
    n = int(SR * 0.6)
    t = np.arange(n) / SR
    f = 55 + 45 * np.exp(-t * 18)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(n, 0.18) + \
        np.random.default_rng(2).standard_normal(n) * 0.08 * _env(n, 0.02)


def gong(big=True):
    n = int(SR * (3.5 if big else 1.2))
    t = np.arange(n) / SR
    base = 180 if big else 520
    bend = (1 - 0.06 * (1 - np.exp(-t * 2))) if big else (1 + 0.10 * (1 - np.exp(-t * 6)))  # kuang rơi, tai lên
    out = np.zeros(n, np.float32)
    for m, a in ((1, 1), (1.47, 0.6), (2.09, 0.45), (2.56, 0.3), (3.3, 0.2)):
        out += a * np.sin(2 * np.pi * np.cumsum(base * m * bend) / SR).astype(np.float32)
    return out * _env(n, 1.1 if big else 0.35) * (1 - np.exp(-t * 300))


def score(shots, total) -> np.ndarray:
    from .cine import _pluck
    n = int(SR * (total + 4))
    out = np.zeros(n, np.float32)
    rng = np.random.default_rng(5)

    def put(sig, at, g):
        i = int(at * SR)
        if 0 <= i < n:
            out[i:i + len(sig)] += g * sig[:n - i]
    wb, dr, gb, gs = woodblock(), drum(), gong(True), gong(False)
    t = 0.0
    for si, s in enumerate(shots):
        key = si == 0 or any(a["action"] in ("tails_fan", "leap", "appear", "fly") for a in s["actors"])
        if key:  # trống dồn rồi chiêng lớn
            for k in range(8):
                put(dr if k % 3 == 0 else wb, t - 0.9 + 0.9 * (1 - (0.82 ** k)), 0.5)
            put(gb, t + 0.05, 0.55)
        else:
            put(gs, t + 0.05, 0.4)
        moving = any(a["action"] in ("walk", "enter_walk", "run_off", "slither", "crawl", "swim") for a in s["actors"])
        if moving:  # mõ theo bước
            step = 0.48
            tt = t + 0.6
            while tt < t + s["_dur"] - 0.3:
                put(wb, tt, 0.22)
                tt += step
        t += s["_dur"]
    scale = [146.83, 174.61, 196.0, 220.0, 261.63]
    tt = 1.2
    while tt < total - 2:  # đàn tam gảy thưa
        put(_pluck(scale[int(rng.integers(5))] * 2, 1.5, rng), tt, 0.35)
        tt += float(rng.uniform(1.4, 3.2))
    put(gb, total - 3.2, 0.6)
    return out / (np.abs(out).max() + 1e-6)


# ---------- dựng ----------
def render_puppet(script: dict, sb: dict, channel: dict, rigs: dict, scenery_dir: Path, out_dir: Path,
                  preset="medium") -> dict:
    from . import cine
    cine.XF = 0.0  # rối bóng: chuyển cảnh bằng tắt/bật đèn, không hoà trộn
    out_dir.mkdir(parents=True, exist_ok=True)
    shots = plan(sb, channel)
    end_dur = 3.8
    cl = cloth()
    tex = hide_tex((1400, 1400))
    cache = {}

    def piece(name, w, h):
        k = (name, w, h)
        if k not in cache:
            p = scenery_dir / f"{name}.svg"
            if p.is_file():  # SVG vuông: vẽ vuông rồi kéo giãn cho dải núi/sóng
                sq = max(w, h)
                cache[k] = svg_raster(p.read_text(), sq, sq).resize((w, h))
            else:
                cache[k] = None
        return cache[k]

    tmp = Path(tempfile.mkdtemp())
    video = tmp / "v.mp4"
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", preset, "-crf", "19",
                           "-pix_fmt", "yuv420p", str(video)], stdin=subprocess.PIPE)
    cues, t0, thumb, last = [], 0.0, None, None
    for si, s in enumerate(shots):
        # phông tĩnh của cảnh (canvas truyền sáng thế giới)
        world = Image.new("RGB", (CW, CH), (255, 255, 255))
        names = pieces_for(s["landscape"])
        for nm in sorted(names, key=lambda n: n not in BACK):
            cx, bot, hh = PLACE[nm]
            ph = int(hh * CH)
            pw = ph if nm not in ("mountains", "waves", "reeds") else CW
            img = piece(nm, pw, ph)
            if img is None:
                continue
            if nm in ("mountains", "waves", "reeds"):
                img = img.resize((CW, ph))
            if nm in BACK:
                img = img.copy()
                img.putalpha(img.getchannel("A").point(lambda v: int(v * 0.7)))
            multiply_into(world, img, (cx * CW - img.width / 2, bot * CH - img.height), None)
        gd = ImageDraw.Draw(world)  # dải đất khắc
        gy = int(CH * 0.875)
        gd.rectangle([0, gy, CW, gy + 26], fill=(120, 84, 52))
        for x in range(0, CW, 38):
            gd.ellipse([x + 8, gy + 7, x + 20, gy + 19], fill=(255, 255, 255))
        dim = 0.62 if "dusk" in s["fx"] else 1.0
        nfr = int(s["_dur"] * FPS)
        for fi in range(nfr):
            t, u = fi / FPS, fi / max(1, nfr - 1)
            trans = world.copy()
            for ai, a in enumerate(s["actors"]):
                rig = rigs.get(a["who"])
                if not rig:
                    continue
                act = a["action"]
                uu = _ease(u) if act in ("walk", "enter_walk", "run_off", "slither", "swim", "crawl", "fly") else u
                x = a["from_x"] + (a["to_x"] - a["from_x"]) * uu
                y = a["from_y"] + (a["to_y"] - a["from_y"]) * uu
                ang, dy = pose(rig, act, t, u)
                trem = math.sin(t * 2.3 + ai) * 0.9 + math.sin(t * 5.1 + 2 * ai) * 0.5  # run tay người điều khiển
                ang["body"] = ang.get("body", 0) + trem
                if act == "leap":
                    y -= 0.28 * math.sin(math.pi * min(1.0, u * 1.1))
                elif act == "fly":
                    y += 0.012 * math.sin(t * 2.2)
                px = int(min(1300, max(180, a["size"] * CH * 0.9)))
                im = rig.render(ang, px, dy + trem * 2, flip=a["facing"] == "left", t=t, wave=wave_amp(rig, act))
                if act == "appear":  # ép lên màn: to, mờ -> nét
                    k = _ease(min(1.0, u * 2.2))
                    sc = 1 + 0.3 * (1 - k)
                    im = im.resize((int(px * sc), int(px * sc))).filter(ImageFilter.GaussianBlur(16 * (1 - k)))
                    im.putalpha(im.getchannel("A").point(lambda v, k=k: int(v * (0.3 + 0.7 * k))))
                wx = CW * 0.09 + x * CW * 0.82 - im.width / 2
                gy_ = CH * (0.60 + 0.28 * y) if act not in ("fly", "leap") else CH * (0.09 + 0.82 * y)
                wy = gy_ - im.height * 0.9
                multiply_into(trans, im, (wx, wy), tex)
                # que điều khiển: từ thân và đầu xuống mép dưới màn
                rd = ImageDraw.Draw(trans)
                for pid in ("body", "head"):
                    if pid in rig.parts:
                        _, rx, ry = rig.parts[pid]
                        if a["facing"] == "left":
                            rx = 1000 - rx
                        sx, sy = wx + rx / 1000 * im.width, wy + ry / 1000 * im.height
                        rd.line([sx, sy, sx + (40 if pid == "head" else -30), CH], fill=(150, 140, 128), width=4)
            bx, by, bw, bh = cine.camera_box(s["camera"], u)
            tr = trans.crop((int(bx), int(by), int(bx + bw), int(by + bh))).resize((W, H), Image.BILINEAR)
            fade_in = _ease(min(1.0, t / 0.45)) if si > 0 else 1.0
            fade_out = _ease(min(1.0, (s["_dur"] - t) / 0.4)) if si < len(shots) - 1 else 1.0
            flare = 1 + 0.12 * math.sin(math.pi * min(1.0, t / 0.45)) if si > 0 and t < 0.45 else 1.0
            light = lamp(dim * (0.25 + 0.75 * fade_in * fade_out) * flare, t0 + t, si)
            fr = bloom(finish(np.asarray(tr), light, cl))
            if si == 0 and t < 1.6:  # mở đầu từ ghế khán giả, đẩy vào màn
                fr = stage(fr, 0.74 + 0.26 * _ease(t / 1.6), t)
            if s["caption"] and t < s["_dur"] - 0.4:
                placard(fr, s["caption"], 230, 64)
            ff.stdin.write(_subs(fr, s, t).tobytes())
            last = fr
        if s["narration"].strip():
            parts = split_caption(s["narration"], False, 32)
            tot = sum(len(p) for p in parts) or 1
            st = t0 + 0.4
            for p in parts:
                d_ = s["_narr"] * len(p) / tot
                cues.append((st, st + d_, p))
                st += d_
        if thumb is None and any(a["action"] in ("tails_fan", "leap", "fly", "appear") for a in s["actors"]):
            thumb = last.copy()
        t0 += s["_dur"]
    # kết: bảng tên phim ép lên màn, rồi lùi về ghế khán giả
    for k in range(int(end_dur * FPS)):
        tt = k / FPS
        fr = last.copy()
        plaque(fr, sb["end_title"], sb["end_line"], _ease(min(1.0, tt / 0.6)))
        if tt > end_dur - 1.6:
            fr = stage(fr, 1 - 0.26 * _ease((tt - (end_dur - 1.6)) / 1.6), tt)
        ff.stdin.write(fr.tobytes())
    ff.stdin.close()
    ff.wait()
    total = t0 + end_dur

    n = int(SR * total)
    voice = np.zeros(n, np.float32)
    tt = 0.0
    for s in shots:
        if s["_audio"]:
            a = load_audio(s["_audio"])
            i = int((tt + 0.4) * SR)
            voice[i:i + len(a)] += a[:max(0, n - i)]
        tt += s["_dur"]
    env = np.convolve((np.abs(voice) > 0.01).astype(np.float32), np.ones(int(SR * 0.4)) / (SR * 0.4), "same")
    duck = 1 - 0.75 * np.clip(env * 3, 0, 1)  # ~ -12 dB dưới lời
    mix = voice + 0.30 * score(shots, total)[:n] * duck
    mix[-int(SR * 1.5):] *= np.linspace(1, 0, int(SR * 1.5))
    raw = tmp / "a.f32"
    raw.write_bytes(mix.astype(np.float32).tobytes())
    out = out_dir / "video.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-f", "f32le", "-ar", str(SR), "-ac", "1",
                    "-i", str(raw), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    "-shortest", "-movflags", "+faststart", str(out)], check=True)
    if cues:
        write_srt(cues, out_dir / "subtitles.vi.srt")
    th = (thumb or last).copy()
    placard(th, script["title"], 200, 62)
    th.save(out_dir / "thumbnail.jpg", quality=88)
    (out_dir / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"duration_sec": round(total, 2), "shots": len(shots), "cues": cues}


_CUES: list = []


def _subs(fr: Image.Image, s: dict, t: float) -> Image.Image:
    """Phụ đề trên bảng sơn mài, theo nhịp lời của cảnh hiện tại."""
    if s["narration"].strip() and s["_narr"] > 0:
        parts = split_caption(s["narration"], False, 32)
        tot = sum(len(p) for p in parts) or 1
        st = 0.4
        for p in parts:
            d_ = s["_narr"] * len(p) / tot
            if st <= t < st + max(d_, 1.2):
                fr = fr.copy()
                placard(fr, p, H - 520, 46)
                break
            st += d_
    return fr
