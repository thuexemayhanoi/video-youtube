"""Line art for 'Vì sao bầu trời màu xanh' in the srt-whiteboard-animation visual spec:
paper #F5EBD7, dark grey sketch lines, sparing red/orange/blue accents, no text."""
import json, math, random, sys
from pathlib import Path
from PIL import Image, ImageDraw

PAPER = (245, 235, 215); INK = (58, 58, 58); RED = (205, 72, 62)
ORANGE = (236, 150, 48); BLUE = (52, 116, 200); VIOLET = (128, 90, 170)
rnd = random.Random(7)

class Pen:
    def __init__(s, d, box, lw):
        s.d, s.lw = d, lw
        s.x, s.y, s.w, s.h = box
    def P(s, u, v):  # unit coords inside box (aspect kept by caller)
        return (s.x + u * s.w, s.y + v * s.h)
    def line(s, pts, col=INK, w=None, jitter=1.6, passes=2):
        w = w or s.lw
        pts = [s.P(*p) for p in pts]
        for k in range(passes):
            q = [(x + rnd.uniform(-jitter, jitter), y + rnd.uniform(-jitter, jitter)) for x, y in pts]
            s.d.line(q, fill=col, width=w if k == 0 else max(1, w // 2), joint="curve")
    def circle(s, cu, cv, r, col=INK, fill=None, w=None, n=60):
        R = r * min(s.w, s.h)
        cx, cy = s.P(cu, cv)
        if fill:
            s.d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=fill)
        pts = []
        for i in range(n + 4):
            t = 2 * math.pi * i / n
            rr = R * (1 + rnd.uniform(-0.015, 0.015))
            pts.append(((cx + rr * math.cos(t) - s.x) / s.w, (cy + rr * math.sin(t) - s.y) / s.h))
        s.line(pts, col, w, passes=1)
    def wave(s, u0, u1, v, amp, cycles, col, w=None):
        pts = [(u0 + (u1 - u0) * i / 200, v + amp * math.sin(2 * math.pi * cycles * i / 200)) for i in range(201)]
        s.line(pts, col, w, jitter=0.8)
    def arrow(s, a, b, col=INK, w=None, head=0.06):
        s.line([a, b], col, w)
        ax, ay = s.P(*a); bx, by = s.P(*b)
        ang = math.atan2(by - ay, bx - ax); L = head * min(s.w, s.h)
        for da in (2.6, -2.6):
            hx, hy = bx + L * math.cos(ang + da), by + L * math.sin(ang + da)
            s.line([b, ((hx - s.x) / s.w, (hy - s.y) / s.h)], col, w, passes=1)

# ---- elements (each draws inside its box) ----
def sun(p):
    p.circle(.5, .5, .22, ORANGE, fill=(250, 214, 150))
    for i in range(12):
        t = 2 * math.pi * i / 12
        p.line([(.5 + .3 * math.cos(t) * p.h / max(p.w, p.h) * (p.w / p.w), .5 + .3 * math.sin(t)),
                (.5 + .42 * math.cos(t), .5 + .42 * math.sin(t))], ORANGE)
def beam_prism(p):
    for dv in (-.06, 0, .06):
        p.line([(0, .5 + dv), (.55, .5 + dv)], INK)
    p.line([(.55, .2), (.85, .8), (.25, .8), (.55, .2)], INK)
    for k, col in enumerate((RED, ORANGE, BLUE)):
        p.line([(.7, .5), (1.0, .38 + .12 * k)], col)
def spectrum(p):
    p.wave(.05, .95, .25, .07, 2, RED)
    p.wave(.05, .95, .5, .06, 4, ORANGE)
    p.wave(.05, .95, .75, .05, 8, BLUE)
    p.line([(.05, .1), (.05, .9)], INK)
def earth(p):
    pts = [(i / 100, .75 - .45 * math.sin(math.pi * i / 100)) for i in range(101)]
    p.line(pts, INK)
    pts2 = [(i / 100, .45 - .4 * math.sin(math.pi * i / 100)) for i in range(101)]
    p.line(pts2, BLUE, w=max(2, p.lw - 2), jitter=2.5)
    for i in range(14):
        u = .05 + .9 * i / 13
        p.line([(u, .82), (u + .02, .9)], INK, passes=1)
def small_sun_ray(p):
    p.circle(.25, .3, .16, ORANGE, fill=(250, 214, 150))
    p.arrow((.42, .45), (.95, .9), INK)
def molecules(p):
    for u, v, r in [(.2, .25, .07), (.55, .2, .06), (.8, .4, .08), (.35, .6, .07), (.65, .75, .06), (.15, .82, .05), (.88, .8, .05)]:
        p.circle(u, v, r, INK)
        p.circle(u + r * .9, v - r * .3, r * .6, INK)
def scatter(p):
    p.circle(.45, .5, .1, INK, fill=(232, 222, 200))
    p.arrow((0, .5), (.33, .5), INK)
    p.arrow((.57, .5), (1.0, .5), RED)
    for t in range(0, 360, 40):
        a = math.radians(t + 20)
        p.arrow((.45 + .16 * math.cos(a), .5 + .26 * math.sin(a)), (.45 + .36 * math.cos(a), .5 + .45 * math.sin(a)), BLUE)
def person(p):
    p.circle(.5, .18, .12, INK)
    p.line([(.5, .3), (.5, .65)], INK)
    p.line([(.5, .4), (.25, .52)], INK); p.line([(.5, .4), (.75, .3)], INK)
    p.line([(.5, .65), (.3, .95)], INK); p.line([(.5, .65), (.7, .95)], INK)
    for k in range(3):
        p.arrow((.5 + (k - 1) * .25, -0.0 + .02), (.5 + (k - 1) * .12, .06 + 0.0), BLUE, head=.05)
def eye(p):
    top = [(i / 100, .5 - .35 * math.sin(math.pi * i / 100)) for i in range(101)]
    bot = [(i / 100, .5 + .35 * math.sin(math.pi * i / 100)) for i in range(101)]
    p.line(top, INK); p.line(bot, INK)
    p.circle(.5, .5, .26, BLUE, fill=(150, 190, 235))
    p.circle(.5, .5, .1, INK, fill=INK)
    p.wave(.02, .3, .08, .025, 5, VIOLET, w=max(2, p.lw - 2))
def sunset(p):
    for i in range(6):
        v = .15 + .08 * i
        p.line([(.02, v), (.98, v)], (ORANGE if i % 2 else RED), w=max(2, p.lw - 3), jitter=2.5, passes=1)
    p.line([(0, .72), (1, .72)], INK)
    p.circle(.82, .72, .16, RED, fill=(240, 160, 110))
    p.arrow((.68, .66), (.05, .5), ORANGE)
def hills(p):
    pts = [(i / 100, .55 - .25 * math.sin(math.pi * i / 33) ** 2) for i in range(101)]
    p.line(pts, INK)
    for u in (.15, .45, .8):
        p.line([(u, .55), (u, .85)], INK); p.circle(u, .45, .1, INK)

SCENES = {
    "scene-01-anh-sang": [("sun", sun), ("beam", beam_prism), ("spectrum", spectrum)],
    "scene-02-tan-xa": [("earth", earth), ("sunray", small_sun_ray), ("molecules", molecules), ("scatter", scatter), ("person", person)],
    "scene-03-hoang-hon": [("eye", eye), ("sunset", sunset), ("hills", hills)],
}
# boxes as fractions of the canvas, per orientation; boxes inside a scene don't overlap
LAYOUT = {
    "landscape": {
        "scene-01-anh-sang": [(.05, .22, .26, .5), (.33, .3, .3, .36), (.66, .18, .3, .62)],
        "scene-02-tan-xa": [(.03, .66, .94, .3), (.03, .05, .27, .46), (.31, .1, .3, .5), (.62, .06, .3, .55), (.82, .62, .15, .0)],
        "scene-03-hoang-hon": [(.04, .18, .3, .42), (.38, .08, .58, .62), (.04, .74, .92, .24)],
    },
    "portrait": {
        "scene-01-anh-sang": [(.22, .05, .56, .28), (.08, .35, .84, .24), (.08, .62, .84, .32)],
        "scene-02-tan-xa": [(.04, .78, .92, .2), (.05, .03, .5, .2), (.1, .25, .8, .22), (.08, .49, .84, .26), (.62, .02, .3, .0)],
        "scene-03-hoang-hon": [(.1, .04, .8, .24), (.04, .31, .92, .4), (.04, .74, .92, .22)],
    },
}

def render(orient, size, outdir):
    W, H = size; out = {}
    lw = max(4, round(min(W, H) / 200))
    for name, elems in SCENES.items():
        im = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(im)
        boxes = []
        for (eid, fn), (fx, fy, fw, fh) in zip(elems, LAYOUT[orient][name]):
            if eid == "person":  # person sits on the earth curve, below the scatter box
                fh = (.97 - fy) if orient == "landscape" else (.2)
            box = (round(fx * W), round(fy * H), round(fw * W), round(fh * H))
            fn(Pen(d, box, lw)); boxes.append((eid, box))
        p = Path(outdir) / f"{name}.png"; im.save(p); out[name] = boxes
    return out

if __name__ == "__main__":
    orient, outdir = sys.argv[1], sys.argv[2]
    size = (1920, 1080) if orient == "landscape" else (1080, 1920)
    Path(outdir).mkdir(parents=True, exist_ok=True)
    json.dump(render(orient, size, outdir), open(Path(outdir) / "boxes.json", "w"), indent=1)
