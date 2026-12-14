"""Claude vẽ linh thú bằng SVG (Claude API không sinh ảnh pixel; nó vẽ bằng mã vector).

Mỗi kịch bản một bức: Claude Opus nhận tên linh thú, tên phim và các cảnh, trả về SVG nét mực thủy mặc
nền trong suốt. SVG được lọc theo allowlist (không script, không link ngoài), rồi rasterize bằng cairosvg
và thêm chất mực (loang nhẹ). Kết quả lưu ở channels/<kênh>/art/<script_id>.svg để không gọi lại API.
"""
from __future__ import annotations

import io
import os
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageFilter

from .writer import DEFAULT_MODEL, prepare_credentials

SVG_NS = "http://www.w3.org/2000/svg"
ALLOWED = {"svg", "g", "path", "circle", "ellipse", "polygon", "polyline", "line", "rect", "defs",
           "linearGradient", "radialGradient", "stop", "title", "desc"}
ALLOWED_ATTR = {"d", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "width", "height", "points",
                "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity",
                "stroke-opacity", "transform", "id", "offset", "stop-color", "stop-opacity", "gradientUnits",
                "fx", "fy", "viewBox", "xmlns", "fill-rule", "stroke-dasharray", "gradientTransform"}

ART_SYSTEM = """You are a master of Chinese ink-wash painting (水墨画) who paints with SVG code.
Paint ONE creature from Chinese mythology as a finished illustration for a vertical YouTube Short.

Hard rules:
- Output only one <svg> element, nothing else. viewBox="0 0 1000 1000", no width/height, TRANSPARENT background
  (no full-canvas rect, no paper, no landscape: the landscape is added separately).
- Allowed elements only: g, path, circle, ellipse, polygon, polyline, line, rect, defs, linearGradient,
  radialGradient, stop. No filter, mask, clipPath, pattern, text, image, use, style, script, foreignObject, href.
- Ink-wash look: build the body from many layered semi-transparent brush-stroke paths (fill-opacity 0.05-0.9)
  in ink tones #111 #2a2725 #4a4642 #7a746c #b5ada2, wet washes as large soft low-opacity shapes, crisp dry-brush
  contour strokes with stroke-linecap round and varying widths, tapered hair/fur/scale/feather strokes.
  ONE vermilion accent (#b23a2b) at most in 1-3 small places (eye, flame, mark).
- Anatomy and attributes must follow the classical description you know (e.g. nine tails, one leg, six legs and
  four wings with no face, a dragon's long scaled body with antlers and whiskers). Dynamic, characterful pose,
  three-quarter view, creature fills about 70% of the canvas, centered slightly low. Elegant, mysterious, not cute,
  not gory.
- Rich detail: at least 120 shapes. Keep the SVG under 60000 characters."""


def _clean(svg: str) -> str:
    m = re.search(r"<svg[\s\S]*</svg>", svg)
    if not m and "<svg" in svg:  # bị cắt giữa chừng: giữ tới phần tử trọn vẹn cuối cùng rồi đóng thẻ
        body = svg[svg.index("<svg"):]
        body = body[:max(body.rfind("/>") + 2, body.rfind("</g>") + 4, body.rfind("</defs>") + 7)]
        opened = len(re.findall(r"<g[\s>]", body)) - body.count("</g>")
        if body.count("<defs") > body.count("</defs>"):
            body += "</defs>"
        body += "</g>" * max(0, opened) + "</svg>"
        m = re.search(r"<svg[\s\S]*</svg>", body)
    if not m:
        raise ValueError("Claude không trả về SVG")
    ET.register_namespace("", SVG_NS)
    root = ET.fromstring(m.group(0))

    def tag(e):
        return e.tag.split("}")[-1]

    def walk(e):
        for c in list(e):
            if tag(c) not in ALLOWED:
                e.remove(c)
                continue
            for k in list(c.attrib):
                kk = k.split("}")[-1]
                if kk not in ALLOWED_ATTR or "url(" in c.attrib[k] and not c.attrib[k].strip().startswith("url(#"):
                    del c.attrib[k]
            walk(c)
    if tag(root) != "svg":
        raise ValueError("Phần tử gốc không phải svg")
    for k in list(root.attrib):
        if k.split("}")[-1] not in ALLOWED_ATTR:
            del root.attrib[k]
    root.set("viewBox", "0 0 1000 1000")
    root.attrib.pop("width", None)
    root.attrib.pop("height", None)
    walk(root)
    return ET.tostring(root, encoding="unicode")


def art_prompt(script: dict) -> str:
    scenes = "\n".join(f"- {s.get('heading', '')}: {s.get('narration', '')}" for s in script.get("scenes", []))
    return (f"Film title: {script.get('title', '')}\n"
            f"Creature: the mythological creature named in the title (Vietnamese Hán-Việt name; give it its "
            f"classical Chinese form).\nShort narration for context:\n{scenes}\n\nPaint the creature now.")


def draw(script: dict, client=None, model: str | None = None) -> tuple[str, dict]:
    if client is None:
        import anthropic
        prepare_credentials()
        client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    with client.messages.stream(model=model, max_tokens=64000, system=ART_SYSTEM,
                                output_config={"effort": "high"},
                                messages=[{"role": "user", "content": art_prompt(script)}]) as st:
        msg = st.get_final_message()
    text = "".join(b.text for b in msg.content if b.type == "text")
    usage = {"input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens}
    return _clean(text), usage


def ensure_art(script_path: Path, client=None) -> tuple[Path | None, dict]:
    """Vẽ (nếu chưa có) SVG cho một kịch bản. Trả về (đường dẫn svg, usage)."""
    import json
    script = json.loads(script_path.read_text(encoding="utf-8"))
    out = script_path.parent.parent / "art" / f"{script['id']}.svg"
    if out.is_file():
        return out, {}
    svg, usage = draw(script, client)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(svg, encoding="utf-8")
    return out, usage


def raster(svg_path: Path, px: int) -> Image.Image:
    """SVG -> RGBA px×px, thêm chất mực: loang nhẹ ở mép."""
    import cairosvg
    png = cairosvg.svg2png(bytestring=svg_path.read_bytes(), output_width=px, output_height=px)
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    wet = im.filter(ImageFilter.GaussianBlur(px / 400))
    soft = im.filter(ImageFilter.GaussianBlur(px / 120))
    a = Image.blend(soft, wet, 0.75)
    return Image.alpha_composite(a, Image.blend(im, wet, 0.5))
