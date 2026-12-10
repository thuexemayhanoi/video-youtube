"""Re-print generated art for the two panel styles (no re-drawing, only printing).

  manga   black ink on warm paper: line/hatching areas hard-thresholded, flat areas turned into a 45° dot
          screen (AM dots, coverage capped), one flat spot colour where the art was painted pure red.
  comic   cut paper: colours kept but flattened toward print (slight posterise + plate rim), figures keyed off
          green and given a cream card edge so they read as cut-out paper.

usage: python prep.py manga|comic <in.png> <out.png> [--w PX] [--cell PX] [--key] [--acc #RRGGBB]
       python prep.py batch <manifest.json>     ([{mode,in,out,w,key,cell}], one process for the whole film)
Everything is numpy/scipy/Pillow; ~0.3 s per 1920 px image.
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

PAPER = np.array([243, 240, 232], np.float32); INK = np.array([18, 18, 18], np.float32)
CARD = np.array([245, 236, 214], np.float32)


def hexrgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def load(path, w):
    im = Image.open(path).convert('RGB')
    if w and im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    return np.asarray(im).astype(np.float32)


def green_alpha(a):
    """1 = keep. Pure-green background, soft 1 px edge, despill."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gd = g - np.maximum(r, b)
    al = np.clip(1 - (gd - 40) / 60, 0, 1)
    al = ndi.binary_opening(al > .5, iterations=1).astype(np.float32)
    # keep the biggest blobs only (drop specks of green-screen noise)
    lab, n = ndi.label(al > .5)
    if n > 1:
        sizes = ndi.sum(np.ones_like(al), lab, range(1, n + 1)); keep = np.isin(lab, 1 + np.where(sizes > sizes.max() * .02)[0])
        al = al * keep
    al = ndi.gaussian_filter(al, .7)
    a = a.copy(); spill = g > np.maximum(r, b); a[..., 1] = np.where(spill, np.maximum(r, b), g)
    return a, np.clip(al, 0, 1)


def screen(cov, cell, ang=45):
    """AM dot screen: coverage (0..1) → ink mask."""
    h, w = cov.shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    c, s = np.cos(np.radians(ang)), np.sin(np.radians(ang))
    u, v = (x * c + y * s) / cell, (-x * s + y * c) / cell
    fu, fv = u - np.floor(u) - .5, v - np.floor(v) - .5
    d = np.sqrt(fu * fu + fv * fv)            # 0 at dot centre, ~.707 at the corner
    rad = np.sqrt(np.clip(cov, 0, 1) / np.pi)  # dot radius for that area coverage (in cells)
    return d < rad


def manga(a, cell=7, acc='#F03C1E', key=False):
    al = None
    if key: a, al = green_alpha(a)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = (r > 150) & (g < 110) & (b < 110) & (r - np.maximum(g, b) > 80)
    red = ndi.binary_opening(red, iterations=1)
    L = (.299 * r + .587 * g + .114 * b) / 255
    # local contrast: lines and hatching have it, flat grey areas do not
    m = ndi.uniform_filter(L, 5); v = ndi.uniform_filter(L * L, 5) - m * m
    detail = v > .004
    ink = np.zeros(L.shape, bool)
    ink |= detail & (L < .5)                       # inked lines stay crisp
    cov = np.clip(1 - L, 0, 1)
    flat = ~detail
    solid = flat & (cov > .84)
    tone = flat & (cov > .07) & ~solid
    dots = screen(np.minimum(cov, .62), cell)
    ink |= solid | (tone & dots)
    # spot colour: flat ACC, its own shadows as ink dots
    out = np.where(ink[..., None], INK, PAPER)
    accv = hexrgb(acc)
    Lr = (r / 255); shade = np.clip(.75 - Lr, 0, .62) * 1.5
    rink = screen(shade, cell) & (shade > .08)
    out = np.where((red & ~rink)[..., None], accv, out); out = np.where((red & rink)[..., None], INK, out)
    out = np.where((red & (L < .12))[..., None], INK, out)
    return out, al


def comic(a, key=False):
    al = None
    if key: a, al = green_alpha(a)
    # print look: gentle posterise (plates), lifted blacks to warm ink, paper-coloured whites
    q = np.round(a / 255 * 7) / 7 * 255
    q = .65 * q + .35 * a
    L = (.299 * q[..., 0] + .587 * q[..., 1] + .114 * q[..., 2]) / 255
    q = np.where((L < .14)[..., None], np.array([43, 34, 25], np.float32), q)
    q = np.where((L > .93)[..., None], CARD, q)
    rng = np.random.default_rng(7); grain = rng.normal(0, 4, L.shape).astype(np.float32)
    q = np.clip(q + grain[..., None], 0, 255)
    if al is not None:
        # cream card edge: dilate the silhouette a few px and lay the card colour under the art
        edge = ndi.gaussian_filter(ndi.binary_dilation(al > .5, iterations=6).astype(np.float32), .8)
        q = q * al[..., None] + CARD * (1 - al[..., None])
        al = np.maximum(al, edge)
    return q, al


def save(out, al, path):
    out = np.clip(out, 0, 255).astype(np.uint8)
    if al is not None: Image.fromarray(np.dstack([out, (al * 255).astype(np.uint8)]), 'RGBA').save(path, optimize=True)
    else: Image.fromarray(out, 'RGB').save(path, optimize=True)


def run(mode, src, dst, w=None, cell=7, key=False, acc='#F03C1E'):
    a = load(src, w)
    out, al = manga(a, cell, acc, key) if mode == 'manga' else comic(a, key)
    save(out, al, dst)


if __name__ == '__main__':
    if sys.argv[1] == 'batch':
        for j in json.load(open(sys.argv[2])):
            run(j['mode'], j['in'], j['out'], j.get('w'), j.get('cell', 7), j.get('key', False), j.get('acc', '#F03C1E'))
        sys.exit(0)
    mode, src, dst = sys.argv[1:4]; opt = sys.argv[4:]
    get = lambda k, d=None: opt[opt.index(k) + 1] if k in opt else d
    run(mode, src, dst, int(get('--w', 0)) or None, int(get('--cell', 7)), '--key' in opt, get('--acc', '#F03C1E'))
