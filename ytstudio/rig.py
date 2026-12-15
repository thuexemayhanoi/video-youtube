"""Nhân vật có khớp (cut-out rig) do Claude vẽ bằng SVG, rồi chuyển động từng khung hình.

Claude API không sinh video. Thay vào đó Opus vẽ nhân vật thành các bộ phận rời (đầu, thân, từng đuôi,
từng chân, tay...), mỗi bộ phận là một <g id=".." data-pivot="x y"> quay quanh khớp. Bộ dựng xoay/dịch
từng bộ phận theo hành động (đi, chạy, xòe đuôi, ngoái đầu, thở...) rồi rasterize mỗi khung bằng cairosvg.
"""
from __future__ import annotations

import io
import math
import os
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageFilter

from .art import ALLOWED, ALLOWED_ATTR, SVG_NS
from .writer import DEFAULT_MODEL, prepare_credentials

PARTS = {
    "quadruped": "Top-level groups, in this exact back-to-front order (omit ones the creature does not have): "
                 "wing_l, leg_bl, leg_fl, tail_1 ... tail_N (one group per tail, N = the classical number of tails, "
                 "usually 1), body, leg_br, leg_fr, head (with horns, mane, face), wing_r. leg_bl/leg_fl are the "
                 "far-side legs (a bit darker/smaller), leg_br/leg_fr near-side. A one-legged creature has only leg_fr. "
                 "An ape-like creature uses leg_fl/leg_fr as its long arms.",
    "serpent": "A long dragon or serpent shown in side view as a gentle horizontal S-curve spanning x 80..920 (head at the "
               "RIGHT end), the whole body lying around y 450..750 (the program bends it in a travelling wave). "
               "Top-level groups back-to-front: wing_l, leg_bl, leg_fl, body (the entire scaled body and tail in one "
               "group), leg_br, leg_fr, head (antlers, whiskers, mane, jaw, pearl), wing_r. Omit legs/wings the "
               "creature does not have (a snake has only body and head).",
    "bird": "A bird in side view, wings folded at rest. Top-level groups back-to-front: wing_l (far wing), leg_bl, "
            "tail_1 (the tail plumes as one group, pivot at the tail root), body, leg_br, head (crest, beak, eye, neck), "
            "wing_r (near wing, pivot at the shoulder). A one-legged bird has only leg_br.",
    "fish": "A carp in side view spanning x 120..880, head at the RIGHT, centered at y 600 (no feet; y=900 is just "
            "below the belly). Top-level groups back-to-front: tail_1 (the tail fin, pivot at the tail root), body "
            "(body, scales, dorsal and belly fins), head (head, whiskers, eye, gill).",
    "creature": "Top-level groups, in this exact back-to-front order (omit ones the creature does not have): "
                "wing_l, leg_bl, leg_fl, tail_1 ... tail_N (one group per tail, N = the classical number of tails; "
                "a dragon or snake body uses body_1 ... body_6 segments instead of legs/tails), body, leg_br, leg_fr, "
                "head, wing_r. leg_bl/leg_fl are the far-side legs (drawn a bit darker/smaller), leg_br/leg_fr near-side.",
    "traveler": "A lone Chinese mountain traveler/scholar in a wide straw hat and long robe, carrying a staff. "
                "Top-level groups back-to-front: arm_l, leg_l, body (torso + robe), leg_r, head (with hat), arm_r "
                "(holding a long staff that reaches the ground).",
}

JAW = {
    "traveler": " For speech, put the lower face (chin, lower lip and beard) in its own top-level group jaw, drawn "
                "right after head, pivot at the cheek hinge just below the ear; closed at rest. The head keeps the "
                "upper lip, nose, eyes and hat.",
}
JAW_DEFAULT = (" For speech, the lower jaw / lower beak is its own top-level group jaw, drawn right after head, "
               "pivot at the jaw hinge (back of the mouth); closed at rest, so rotating it by +10..25 degrees opens "
               "the mouth. The head keeps the upper jaw, eyes, ears, horns and mane.")

RIG_SYSTEM = """You are a master of Chinese ink-wash painting (水墨画) and a cut-out animation rigger. You paint with SVG.
Paint ONE character as an animation PUPPET: separate body parts that a program will rotate around their joints.

Hard rules:
- Output only one <svg> element. viewBox="0 0 1000 1000", no width/height, TRANSPARENT background, no ground,
  no landscape, no text.
- The character stands in profile / three-quarter view FACING RIGHT, feet on the ground line y=900, centered at x=500,
  about 600-750 units tall or long. Neutral rest pose (legs straight down, tails folded together trailing behind and up,
  wings folded), so animation can move them.
- {parts}
- Every top-level part is <g id="PART" data-pivot="X Y"> where X Y is the joint (where the part attaches to the body:
  hip, shoulder, neck base, tail root) in viewBox coordinates. body's pivot is its center of mass.
- Joints must survive rotation of +-35 degrees: each limb/tail/head extends 25-40 units past its pivot INTO the body,
  and the body has a filled area around each joint, so no gaps open when parts rotate.
- Allowed elements only: g, path, circle, ellipse, polygon, polyline, line, rect, defs, linearGradient, radialGradient,
  stop. No filter, mask, clipPath, pattern, text, image, use, style, script. No transform on the top-level groups.
- Ink-wash look: layered semi-transparent brush-stroke paths (fill-opacity 0.05-0.9) in ink tones #111 #2a2725 #4a4642
  #7a746c #b5ada2, soft washes, crisp dry-brush contours with round caps and varying widths, tapered fur/feather strokes.
  ONE vermilion accent (#b23a2b) at most, in 1-3 small places (eye, mark).
- Elegant, characterful, mysterious; follows the classical description. About 80-160 shapes, under 50000 characters."""


PUPPET_SYSTEM = """You are a master carver of Chinese shadow puppets (皮影戏, Shaanxi / Huayin style) and a rigger. You carve with SVG.
Carve ONE character as a jointed SHADOW PUPPET made of separate pieces that a program rotates around their rivets.
It will be pressed against a back-lit cotton screen and composited with MULTIPLY: colour comes from light passing
through dyed translucent hide, carved holes glow brightest, overlaps go darker.

Hard rules:
- Output only one <svg> element. viewBox="0 0 1000 1000", no width/height, TRANSPARENT background, no scenery, no text.
- Strict side PROFILE facing RIGHT, feet on the ground line y=900, centered at x=500, about 600-750 units tall or long.
  Neutral rest pose (legs down, tails trailing, wings folded) so animation can move them. Head about 1.2x natural size,
  ornate (crest, horns, mane as carved lace).
- {parts}
- Every top-level part is <g id="PART" data-pivot="X Y">; X Y is its rivet (hip, shoulder, neck, tail root) in viewBox
  coordinates; body's pivot is its center. Each piece overlaps 25-40 units past its rivet INTO the body, ending in a
  ROUND JOINT LOBE, so nothing gaps when it rotates +-35 degrees. Draw each rivet: a small dark ring (#1a1410) with a
  pale knot (#f3e3c0) at the pivot.
- Material: flat pieces of translucent dyed hide. Use 3-4 saturated dyes for this character chosen from vermilion
  #c0392b, ochre #d4a017, malachite #2e8b57, indigo #2c3e8f, jade #3aa58c, plus raw hide #e2c28a as the neutral and ink
  #1a1410 for outlines and dark details. Flat fills (fill-opacity 0.8-1), NO gradients, no soft shading.
- Every region has a carved dark outline (stroke #1a1410, stroke-width 3-5, round joins).
- HEAVY OPENWORK CARVING: inside each piece cut holes so 35-55% of its area is open. Make holes as compound paths with
  fill-rule="evenodd" (outer outline + inner hole subpaths), so holes are truly transparent. Cut vocabulary: crescent
  rows for scales and fur, diamond lattice, coin holes (round hole with a small square of hide left inside), cloud
  scrolls and collars, tapered slits for feathers/fur, rows of small circles along borders. Thin carved strips remain.
- Readable silhouette in profile; sympathetic beings have an open-cut face (features as thin strips around a hole),
  fearsome ones a solid face. About 100-200 shapes, under 55000 characters."""

SCENERY_SYSTEM = """You are a master carver of Chinese shadow-puppet (皮影) scenery. You carve with SVG.
Carve ONE scenery set piece of translucent dyed hide that will be pressed against a back-lit cotton screen and
composited with MULTIPLY (holes glow, overlaps darken).
Rules: one <svg> element, viewBox="0 0 1000 1000", transparent background, no text. Flat fills from: vermilion #c0392b,
ochre #d4a017, malachite #2e8b57, indigo #2c3e8f, jade #3aa58c, raw hide #e2c28a, ink #1a1410 (2-3 dyes per piece),
fill-opacity 0.8-1, no gradients. Dark carved outlines (stroke #1a1410, width 3-5). Heavy openwork: compound paths with
fill-rule="evenodd" so 35-55% of the area is cut away in lace patterns (crescent rows, diamond lattice, cloud scrolls,
strata lines along ridges, leaf holes in canopies, wave scrolls). Allowed elements: g, path, circle, ellipse, polygon,
polyline, line, rect. Under 50000 characters."""


def draw_scenery(brief: str, model: str | None = None) -> tuple[str, dict]:
    import anthropic
    prepare_credentials()
    client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    with client.messages.stream(model=model, max_tokens=64000, system=SCENERY_SYSTEM,
                                output_config={"effort": "high"},
                                messages=[{"role": "user", "content": brief}]) as st:
        msg = st.get_final_message()
    text = "".join(b.text for b in msg.content if b.type == "text")
    return _clean_rig(text), {"input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens}


def _clean_rig(svg: str) -> str:
    m = re.search(r"<svg[\s\S]*</svg>", svg)
    if not m and "<svg" in svg:  # bị cắt: giữ tới phần tử trọn vẹn cuối cùng rồi đóng thẻ
        body = svg[svg.index("<svg"):]
        body = body[:max(body.rfind("/>") + 2, body.rfind("</g>") + 4)]
        opened = len(re.findall(r"<g[\s>]", body)) - body.count("</g>")
        body += "</g>" * max(0, opened) + "</svg>"
        m = re.search(r"<svg[\s\S]*</svg>", body)
    if not m:
        raise ValueError("Claude không trả về SVG")
    ET.register_namespace("", SVG_NS)
    root = ET.fromstring(m.group(0))
    ok = ALLOWED_ATTR | {"data-pivot", "clip-rule"}

    def tag(e):
        return e.tag.split("}")[-1]

    def walk(e):
        for c in list(e):
            if tag(c) not in ALLOWED:
                e.remove(c)
                continue
            for k in list(c.attrib):
                kk = k.split("}")[-1]
                if kk not in ok or ("url(" in c.attrib[k] and not c.attrib[k].strip().startswith("url(#")):
                    del c.attrib[k]
            walk(c)
    for k in list(root.attrib):
        if k.split("}")[-1] not in ALLOWED_ATTR:
            del root.attrib[k]
    root.set("viewBox", "0 0 1000 1000")
    walk(root)
    for g in root:
        if tag(g) == "g" and g.get("id"):
            g.attrib.pop("transform", None)
    return ET.tostring(root, encoding="unicode")


def draw_rig(kind: str, brief: str, ref_svg: str = "", model: str | None = None, style: str = "puppet",
             talk: bool = False) -> tuple[str, dict]:
    import anthropic
    prepare_credentials()
    client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    msg_txt = brief
    if ref_svg:
        how = "carve it in the shadow-puppet style" if style == "puppet" else "paint it as the ink-wash puppet"
        msg_txt += ("\n\nThis earlier painting shows the character's anatomy and distinctive features. Keep them, "
                    f"but {how} described above:\n" + ref_svg[:30000])
    parts = PARTS[kind] + ((JAW.get(kind, JAW_DEFAULT)) if talk else "")
    system = (PUPPET_SYSTEM if style == "puppet" else RIG_SYSTEM).format(parts=parts)
    with client.messages.stream(model=model, max_tokens=64000, system=system,
                                output_config={"effort": "high"},
                                messages=[{"role": "user", "content": msg_txt}]) as st:
        msg = st.get_final_message()
    text = "".join(b.text for b in msg.content if b.type == "text")
    return _clean_rig(text), {"input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens}


# ---------------- chuyển động ----------------
class Rig:
    """SVG có các bộ phận <g id data-pivot>; pose(t) -> ảnh RGBA."""

    def __init__(self, svg_text: str, kind: str = "quadruped"):
        self.kind = kind
        ET.register_namespace("", SVG_NS)
        self.root = ET.fromstring(svg_text)
        self.parts = {}
        parent = {c: p for p in self.root.iter() for c in p}

        def in_part(e):
            e = parent.get(e)
            while e is not None:
                if e.get("data-pivot") is not None and e.get("id"):
                    return True
                e = parent.get(e)
            return False
        cand = [g for g in self.root.iter() if g.tag.split("}")[-1] == "g" and g.get("id") and g.get("data-pivot")
                and not in_part(g)]
        for g in cand:
            pid, pv = g.get("id"), g.get("data-pivot")
            if pid and pv:
                try:
                    x, y = [float(v) for v in re.split(r"[ ,]+", pv.strip())[:2]]
                except ValueError:
                    continue
                self.parts[pid] = (g, x, y)
        self.tails = sorted([p for p in self.parts if p.startswith("tail_")], key=lambda s: int(s.split("_")[1]))
        self.segs = sorted([p for p in self.parts if p.startswith("body_")], key=lambda s: int(s.split("_")[1]))

    def svg(self, angles: dict, body_dy: float = 0.0, flip: bool = False) -> bytes:
        for pid, (g, x, y) in self.parts.items():
            a = angles.get(pid, 0.0)
            tr = f"translate(0 {body_dy:.2f}) rotate({a:.2f} {x:.1f} {y:.1f})"
            if pid == "jaw" and "head" in self.parts:  # hàm đi theo đầu, rồi mở quanh khớp hàm
                _, hx, hy = self.parts["head"]
                tr = (f"translate(0 {body_dy:.2f}) rotate({angles.get('head', 0.0):.2f} {hx:.1f} {hy:.1f}) "
                      f"rotate({a:.2f} {x:.1f} {y:.1f})")
            g.set("transform", tr)
        root = self.root
        if flip:
            wrap = ET.Element(f"{{{SVG_NS}}}svg", {"viewBox": "0 0 1000 1000"})
            gg = ET.SubElement(wrap, f"{{{SVG_NS}}}g", {"transform": "translate(1000 0) scale(-1 1)"})
            gg.extend(list(root))
            out = ET.tostring(wrap, encoding="unicode").encode()
            return out
        return ET.tostring(root, encoding="unicode").encode()

    def render(self, angles: dict, px: int, body_dy=0.0, flip=False, t: float = 0.0, wave: float = 0.0
               ) -> Image.Image:
        import cairosvg
        png = cairosvg.svg2png(bytestring=self.svg(angles, body_dy, flip), output_width=px, output_height=px)
        im = Image.open(io.BytesIO(png)).convert("RGBA")
        if wave > 0 and self.kind in ("serpent", "fish"):
            im = wave_warp(im, wave, t, flip)
        wet = im.filter(ImageFilter.GaussianBlur(max(1, px / 500)))
        return Image.blend(im, wet, 0.45)


def wave_warp(im: Image.Image, amp: float, t: float, flip: bool) -> Image.Image:
    """Uốn thân rồng/rắn/cá theo sóng chạy dọc thân (mạnh ở đuôi, nhẹ ở đầu)."""
    import numpy as np
    a = np.asarray(im)
    h, w = a.shape[:2]
    x = np.arange(w) / w
    head = (1 - x) if flip else x  # 1 ở phía đầu
    env = 0.15 + 0.85 * (1 - head) ** 1.2
    off = (amp * h * env * np.sin(2 * math.pi * (1.6 * x) + (-1 if flip else 1) * t * 3.2)).astype(int)
    out = np.zeros_like(a)
    for i in range(w):
        o = off[i]
        if o >= 0:
            out[o:, i] = a[:h - o, i]
        else:
            out[:h + o, i] = a[-o:, i]
    return Image.fromarray(out, "RGBA")


def pose(rig: Rig, action: str, t: float, u: float, speed: float = 1.0) -> tuple[dict, float]:
    """Góc quay từng bộ phận (độ) + độ nhún thân, theo hành động.
    t: giây kể từ đầu cảnh; u: tiến độ 0..1 trong cảnh."""
    A, s = {}, math.sin
    breathe = s(t * 2.2) * 1.2
    sway = lambda i, amp=6, f=1.3: amp * s(t * f * 2 * math.pi / 2 + i * 0.7)  # noqa: E731
    dy = 0.0
    walk = action in ("walk", "enter_walk", "run", "run_off", "slither", "swim", "crawl")
    if walk:
        f = (2.4 if action.startswith("run") else 1.4) * speed
        amp = 30 if action.startswith("run") else 20
        ph = t * f * 2 * math.pi
        for leg, off in (("leg_fl", 0), ("leg_br", 0.1), ("leg_fr", math.pi), ("leg_bl", math.pi + 0.1),
                         ("leg_l", 0), ("leg_r", math.pi), ("arm_l", math.pi), ("arm_r", 0)):
            if leg in rig.parts:
                A[leg] = amp * s(ph + off) * (0.6 if leg.startswith("arm") else 1)
        dy = -abs(s(ph)) * (14 if action.startswith("run") else 7)
        A["head"] = 3 * s(ph * 2)
        A["body"] = 1.5 * s(ph)
    else:
        A["head"] = 2 * s(t * 0.9) + breathe * 0.5
        A["body"] = breathe * 0.3
        for leg in ("arm_l", "arm_r"):
            A[leg] = 2 * s(t * 1.1)
    n = len(rig.tails)
    for i, tp in enumerate(rig.tails):
        base = sway(i, 5 if not walk else 9, 1.0 if not walk else 2.0)
        if action == "tails_fan" and n:
            # từng chiếc đuôi lần lượt xòe ra theo hình quạt
            k = max(0.0, min(1.0, (u * 1.25 * n - i) / 1.0))
            k = k * k * (3 - 2 * k)
            spread = (-55 + 110 * (i / max(1, n - 1))) if n > 1 else 0
            base = base * 0.5 + spread * (1 - k)  # tư thế gốc đã xòe: bắt đầu từ chụm lại rồi xòe ra
        A[tp] = base
    for i, sp in enumerate(rig.segs):  # rồng/rắn: sóng chạy dọc thân
        A[sp] = 7 * s(t * 2.5 - i * 0.9)
    if action == "look_back":
        k = min(1.0, u * 2.5)
        A["head"] = A.get("head", 0) - 28 * (k * k * (3 - 2 * k))
    if action == "sit":
        k = min(1.0, u * 3)
        for leg in ("leg_bl", "leg_br"):
            if leg in rig.parts:
                A[leg] = -35 * k
        dy += 40 * k
    fly = action in ("fly", "leap")
    for w in ("wing_l", "wing_r"):
        if w in rig.parts:
            if fly:
                A[w] = -38 * s(t * 2 * math.pi * 1.6) - 15  # vỗ cánh
            else:
                A[w] = 4 * s(t * 1.5)
    if fly:
        for leg in ("leg_fl", "leg_fr", "leg_bl", "leg_br"):
            if leg in rig.parts:
                A[leg] = 35  # co chân khi bay
        dy = -10 * s(t * 2 * math.pi * 1.6)
    if rig.kind == "fish":
        A["tail_1"] = 22 * s(t * 2 * math.pi * (1.8 if walk or fly else 0.9))
        A["head"] = 2 * s(t * 2)
    if rig.kind == "bird" and "tail_1" in rig.parts and not fly:
        A["tail_1"] = 6 * s(t * 1.2)
    return A, dy


def wave_amp(rig: Rig, action: str) -> float:
    if rig.kind not in ("serpent", "fish"):
        return 0.0
    return 0.05 if action in ("slither", "swim", "fly", "walk", "enter_walk", "run_off", "leap") else 0.02
