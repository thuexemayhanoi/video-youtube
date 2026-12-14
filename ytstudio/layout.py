"""Dựng khung hình bằng Pillow: nền (ảnh/gradient) + lớp chữ trong suốt. Hỗ trợ 16:9 & 9:16, đa ngôn ngữ."""
from __future__ import annotations

import hashlib
import re
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps, features

from .config import NO_SPACE, ROOT, RTL

CACHE = ROOT / "cache" / "img"
HAS_RAQM = features.check("raqm")


def hex_rgb(c: str):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


class Typo:
    def __init__(self, fonts: dict, lang: str):
        self.fonts, self.lang = fonts, (lang or "en").lower()
        self.base = self.lang.split("-")[0]
        self.rtl = self.base in RTL
        self.nospace = self.lang in NO_SPACE or self.base in NO_SPACE
        self.cjk_ok = self.base in ("zh", "ja", "ko")
        self._cache = {}

    def font(self, weight: str, size: int):
        k = (weight, size)
        if k not in self._cache:
            path, idx = self.fonts[weight]
            self._cache[k] = ImageFont.truetype(path, size, index=idx,
                                                layout_engine=ImageFont.Layout.RAQM if HAS_RAQM else None)
        return self._cache[k]

    def _kw(self):
        return {"direction": "rtl", "language": self.base} if (self.rtl and HAS_RAQM) else {}

    def length(self, d, text, font):
        return d.textlength(text, font=font, **self._kw())

    def wrap(self, d, text, font, max_w):
        tokens = list(text) if self.nospace else text.split()
        sep = "" if self.nospace else " "
        lines, cur = [], ""
        for tok in tokens:
            t = (cur + sep + tok) if cur else tok
            if self.length(d, t, font) <= max_w:
                cur = t
            else:
                if cur:
                    lines.append(cur.strip())
                cur = tok
        if cur.strip():
            lines.append(cur.strip())
        return lines

    def fit(self, d, text, weight, size, max_w, max_lines, min_size=30):
        while size > min_size:
            f = self.font(weight, size)
            lines = self.wrap(d, text, f, max_w)
            if len(lines) <= max_lines:
                return f, lines
            size -= 4
        f = self.font(weight, min_size)
        lines = self.wrap(d, text, f, max_w)
        if len(lines) > max_lines:
            lines = lines[:max_lines]
            lines[-1] = lines[-1].rstrip(" ,.") + "…"
        return f, lines

    def block(self, d, x0, x1, y, lines, font, fill, spacing=1.2, stroke=3):
        lh = int(font.size * spacing)
        for ln in lines:
            x = x1 - self.length(d, ln, font) if self.rtl else x0
            d.text((x, y), ln, font=font, fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0), **self._kw())
            y += lh
        return y


def fetch_image(src: str | None, base_dir: Path | None = None) -> Image.Image | None:
    if not src:
        return None
    try:
        if src.startswith(("http://", "https://")):
            CACHE.mkdir(parents=True, exist_ok=True)
            p = CACHE / hashlib.sha1(src.encode()).hexdigest()
            if not p.exists():
                req = urllib.request.Request(src, headers={"User-Agent": "ytstudio/1.0"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    p.write_bytes(r.read())
        else:
            p = Path(src)
            if not p.is_absolute():
                p = (base_dir / p) if base_dir and (base_dir / p).exists() else ROOT / p
        im = Image.open(p)
        im.load()
        return im.convert("RGB")
    except Exception as e:
        print(f"    ! bỏ qua ảnh {src}: {e}")
        return None


def make_bg(img, size, theme, seed=0):
    W, H = size
    if img is not None:
        bg = ImageOps.fit(img, size, method=Image.LANCZOS)
    else:
        top = hex_rgb(theme["primary"])
        bot = tuple(max(0, int(c * 0.25)) for c in top)
        grad = Image.linear_gradient("L").resize(size)
        if seed % 2:
            grad = grad.transpose(Image.FLIP_TOP_BOTTOM)
        bg = Image.composite(Image.new("RGB", size, bot), Image.new("RGB", size, top), grad)
    shade = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(shade)
    for y in range(H):
        a = int(80 + 140 * max(0.0, (y - H * 0.3) / (H * 0.7)))
        d.line([(0, y), (W, y)], fill=(0, 0, 0, min(a, 215)))
    return Image.alpha_composite(bg.convert("RGBA"), shade).convert("RGB")


_CJK = re.compile(r"[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]+")


def strip_cjk(t: str) -> str:
    t = _CJK.sub("", t or "")
    t = re.sub(r"\(\s*\)|（\s*）", "", t)
    t = re.sub(r"\s+([:,.;!?])", r"\1", t)
    return re.sub(r"\s{2,}", " ", t).strip(" -–—")


def make_fg(scene: dict, kind: str, size, channel: dict, ty: Typo):
    """kind: title | content | outro"""
    W, H = size
    portrait = H > W
    theme = channel["theme"]
    accent = hex_rgb(theme["accent"])
    fg = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(fg)
    ml, mr = (80, 150) if portrait else (130, 130)
    x0, x1 = ml, W - mr
    max_w = (x1 - x0) if portrait else min(x1 - x0, 1400)
    if ty.rtl and not portrait:
        x0 = x1 - max_w

    # nhãn kênh
    bf = ty.font("bold", 40 if portrait else 34)
    label = channel["name"]
    bw = ty.length(d, label, bf)
    by = 170 if portrait else 60
    bx = (x1 - bw - 56) if ty.rtl else x0
    d.rounded_rectangle([bx, by, bx + bw + 56, by + bf.size + 34], radius=(bf.size + 34) // 2,
                        fill=(*hex_rgb(theme["primary"]), 230))
    d.text((bx + 28, by + 14), label, font=bf, fill=(255, 255, 255), **ty._kw())

    heading, text = scene.get("heading", ""), scene.get("text", "")
    if not ty.cjk_ok:  # font chữ Latin không có chữ Hán: bỏ chữ Hán khỏi màn hình thay vì hiện ô vuông
        heading, text = strip_cjk(heading), strip_cjk(text)
    if kind == "title":
        f, lines = ty.fit(d, heading, "bold", 92 if portrait else 96, max_w, 5 if portrait else 3)
        lh = int(f.size * 1.2)
        bottom = int(H * (0.64 if portrait else 0.76))
        y = bottom - lh * len(lines)
        bar_x = (x0 + max_w - 140) if ty.rtl else x0
        d.rectangle([bar_x, y - 40, bar_x + 140, y - 26], fill=accent)
        ty.block(d, x0, x0 + max_w, y, lines, f, (255, 255, 255))
    else:
        y = int(H * (0.30 if portrait else 0.30))
        if scene.get("label"):
            lf = ty.font("bold", 120 if portrait else 96)
            ty.block(d, x0, x0 + max_w, y, [str(scene["label"])], lf, accent, stroke=4)
            y += int(lf.size * 1.25)
        color = accent if kind == "outro" else (255, 255, 255)
        f, lines = ty.fit(d, heading, "bold", 76 if portrait else 72, max_w, 4 if portrait else 3)
        y = ty.block(d, x0, x0 + max_w, y, lines, f, color)
        if text:
            tf, tl = ty.fit(d, text, "regular", 46 if portrait else 44, max_w, 4 if portrait else 3)
            ty.block(d, x0, x0 + max_w, y + 28, tl, tf, (238, 238, 238), 1.3)
    return fg
