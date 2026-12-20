#!/usr/bin/env python3
"""DH001–DH015 · Đồ họa, bản đồ, hồ sơ cho kênh phim tài liệu bí ẩn (PNG 1920×1080 + preview 960×540).
Vẽ hoàn toàn bằng Python PIL + numpy, không dùng ảnh ngoài. Đường bờ biển/hồ: Natural Earth (public domain),
đã làm gọn trong data/ne_simpl.json. Font: DejaVu (Bitstream Vera license, tự do dùng) — hiển thị đủ dấu tiếng Việt.
Chạy:  python3 cine3d/kinhdi/graphics/make_dh.py [DH001 DH002 ...]   (mặc định: tất cả)
Nguyên tắc nội dung: không nêu tên nghi phạm như hung thủ, không địa chỉ nhà riêng, ghi rõ 'minh họa' khi không theo tỷ lệ."""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PREV = os.path.join(HERE, '..', 'previews')
S = 2                      # siêu lấy mẫu → khử răng cưa
W, H = 1920 * S, 1080 * S
FD = '/usr/share/fonts/truetype/dejavu/'
FONTS = {'sans': 'DejaVuSans.ttf', 'sansb': 'DejaVuSans-Bold.ttf', 'serif': 'DejaVuSerif.ttf', 'serifb': 'DejaVuSerif-Bold.ttf',
         'mono': '../liberation/LiberationMono-Regular.ttf', 'monob': '../liberation/LiberationMono-Bold.ttf', 'cond': 'DejaVuSansCondensed.ttf', 'condb': 'DejaVuSansCondensed-Bold.ttf'}
_fc = {}
def F(kind, px):
    k = (kind, px)
    if k not in _fc:
        p = FD + FONTS[kind]
        if not os.path.exists(p): p = FD + FONTS[kind.replace('cond', 'sans')]
        _fc[k] = ImageFont.truetype(p, int(px * S))
    return _fc[k]
NE = json.load(open(os.path.join(HERE, 'data', 'ne_simpl.json')))
def rings(key):
    for r in NE[key]:
        yield [(r[i] / 100, r[i + 1] / 100) for i in range(0, len(r), 2)]

# ------------------------------------------------------------------ nền & chất liệu
def noise(h, w, scale, seed):
    rs = np.random.RandomState(seed); g = rs.rand(h // scale + 2, w // scale + 2).astype(np.float32)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(im, np.float32) / 255
def fbm(h, w, seed, oct=5, base=256):
    acc = np.zeros((h, w), np.float32); a = .5; tot = 0
    for o in range(oct):
        sc = max(2, base >> o); acc += a * noise(h, w, sc, seed + o); tot += a; a *= .5
    return acc / tot
def paper(color=(196, 160, 112), seed=1, fiber=True, vig=.35, grain=4, size=(W, H)):
    w, h = size; n = fbm(h // 4, w // 4, seed, 5, 64); n = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    rs = np.random.RandomState(seed + 9); g = rs.randn(h, w).astype(np.float32) * grain
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    v = 1 - vig * np.clip(d - .55, 0, 1) ** 1.4
    arr = np.stack([np.clip((c * (.86 + .26 * n) + g) * v, 0, 255) for c in color], -1).astype(np.uint8)
    im = Image.fromarray(arr, 'RGB')
    if fiber:
        d = ImageDraw.Draw(im, 'RGBA'); r = random.Random(seed)
        for _ in range(int(w * h / 9000)):
            x, y = r.uniform(0, w), r.uniform(0, h); a = r.uniform(0, math.pi); l = r.uniform(6, 30) * S
            d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=(60, 40, 20, r.randint(8, 26)), width=1)
    return im
def dark_bg(top=(12, 16, 24), bot=(4, 6, 10), seed=3, glow=None, mottle=.3):
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]; base = np.array(top, np.float32) * (1 - yy[..., None]) + np.array(bot, np.float32) * yy[..., None]
    base = np.repeat(base, W, 1)
    n = fbm(H // 8, W // 8, seed, 4, 32); n = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    base = base * (1 - mottle / 2 + mottle * n[..., None])
    if glow:
        gx, gy, gr, gc = glow; yy2, xx2 = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt((xx2 - gx * S) ** 2 + (yy2 - gy * S) ** 2) / (gr * S)
        base += np.array(gc, np.float32) * np.exp(-d * d)[..., None]
    rs = np.random.RandomState(seed); base += rs.randn(H // S, W // S, 1).astype(np.float32).repeat(S, 0).repeat(S, 1) * 1.2
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')
def vignette(im, k=.5):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    v = (1 - k * np.clip(d - .6, 0, 1) ** 1.3)[..., None]
    return Image.fromarray(np.clip(np.asarray(im, np.float32) * v, 0, 255).astype(np.uint8), 'RGB')

# ------------------------------------------------------------------ chữ & hình
def P(*xy): return [v * S for v in xy]
def text(d, xy, s, font, fill, anchor='la', shadow=None, spacing=0):
    x, y = xy[0] * S, xy[1] * S
    if shadow: d.text((x + 2 * S, y + 2 * S), s, font=font, fill=shadow, anchor=anchor)
    d.text((x, y), s, font=font, fill=fill, anchor=anchor)
def tw(s, font): return font.getlength(s) / S
def wrap(s, font, maxw):
    out, line = [], ''
    for w_ in s.split(' '):
        t = (line + ' ' + w_).strip()
        if tw(t, font) <= maxw: line = t
        else: out.append(line); line = w_
    if line: out.append(line)
    return out
def para(d, xy, s, font, fill, maxw, lh):
    y = xy[1]
    for ln in wrap(s, font, maxw): text(d, (xy[0], y), ln, font, fill); y += lh
    return y
def dashed(d, pts, fill, width=3, dash=14, gap=10):
    pts = [(x * S, y * S) for x, y in pts]; on = True; rem = dash * S
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); t = 0
        while t < L:
            st = min(rem, L - t); a = t / L; b = (t + st) / L
            if on: d.line([(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], fill=fill, width=int(width * S))
            t += st; rem -= st
            if rem <= 0: on = not on; rem = (dash if on else gap) * S
def pin(d, x, y, col=(214, 40, 40), r=11, label=None, font=None, lcol=(240, 236, 228), lx=16, ly=-4, ring=True):
    if ring: d.ellipse(P(x - r * 2.2, y - r * 2.2, x + r * 2.2, y + r * 2.2), outline=col + (110,), width=2 * S)
    d.ellipse(P(x - r, y - r, x + r, y + r), fill=col, outline=(255, 235, 230), width=int(1.5 * S))
    d.ellipse(P(x - r * .35, y - r * .35, x + r * .35, y + r * .35), fill=(255, 220, 210))
    if label: text(d, (x + lx, y + ly), label, font, lcol, anchor='lm', shadow=(0, 0, 0, 180))
def stamp(im, s, xy, size=64, col=(190, 30, 30), angle=-12, box=True, alpha=200):
    f = F('sansb', size); w_, h_ = int(tw(s, f) * S + 60 * S), int(size * 1.6 * S)
    lay = Image.new('RGBA', (w_, h_), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    if box: d.rectangle([4 * S, 4 * S, w_ - 4 * S, h_ - 4 * S], outline=col + (alpha,), width=5 * S); d.rectangle([12 * S, 12 * S, w_ - 12 * S, h_ - 12 * S], outline=col + (alpha,), width=2 * S)
    d.text((w_ / 2, h_ / 2), s, font=f, fill=col + (alpha,), anchor='mm')
    m = (fbm(h_ // 2, w_ // 2, 7, 4, 16) > .38).astype(np.uint8) * 255; m = Image.fromarray(m).resize((w_, h_))
    a = np.asarray(lay.split()[3], np.float32) * (np.asarray(m, np.float32) / 255 * .75 + .25); lay.putalpha(Image.fromarray(a.astype(np.uint8)))
    lay = lay.rotate(angle, expand=True, resample=Image.BICUBIC); im.paste(lay, (int(xy[0] * S - lay.width / 2), int(xy[1] * S - lay.height / 2)), lay)
def card_shadow(im, box, r=18, off=(10, 14), blur=22, alpha=150):
    sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).rounded_rectangle(P(box[0] + off[0], box[1] + off[1], box[2] + off[0], box[3] + off[1]), r * S, fill=alpha)
    sh = sh.filter(ImageFilter.GaussianBlur(blur * S)); im.paste(Image.new('RGB', im.size, (0, 0, 0)), (0, 0), sh)
def paste_paper(im, box, color, seed, r=6, rot=0, vig=.25):
    w_, h_ = int((box[2] - box[0]) * S), int((box[3] - box[1]) * S)
    pp = paper(color, seed, size=(w_, h_), vig=vig); m = Image.new('L', (w_, h_), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w_ - 1, h_ - 1], r * S, fill=255)
    if rot: pp = pp.rotate(rot, expand=True, resample=Image.BICUBIC); m = m.rotate(rot, expand=True, resample=Image.BICUBIC)
    im.paste(pp, (int(box[0] * S - (pp.width - w_) / 2), int(box[1] * S - (pp.height - h_) / 2)), m)
def para_clip(d, xy, s, font, fill, maxw, lh, ymax):
    y = xy[1]
    for ln in wrap(s, font, maxw):
        if y + lh > ymax: break
        text(d, (xy[0], y), ln, font, fill); y += lh
    return y
def footer(d, s, col=(170, 170, 170), x=60, y=1040):
    text(d, (x, y), s, F('sans', 17), col)

# ------------------------------------------------------------------ phép chiếu bản đồ
def equirect(lon0, lon1, lat0, lat1, box):
    x0, y0, x1, y1 = box
    return lambda lon, lat: (x0 + (lon - lon0) / (lon1 - lon0) * (x1 - x0), y0 + (lat1 - lat) / (lat1 - lat0) * (y1 - y0))
def mercator(lon0, lon1, lat0, lat1, box):
    x0, y0, x1, y1 = box; m = lambda la: math.log(math.tan(math.pi / 4 + math.radians(la) / 2))
    a, b = m(lat0), m(lat1)
    return lambda lon, lat: (x0 + (lon - lon0) / (lon1 - lon0) * (x1 - x0), y1 - (m(max(-85, min(85, lat))) - a) / (b - a) * (y1 - y0))
def ortho(lon0, lat0, cx, cy, R):
    l0, p0 = math.radians(lon0), math.radians(lat0)
    def f(lon, lat):
        l, p = math.radians(lon), math.radians(lat)
        c = math.sin(p0) * math.sin(p) + math.cos(p0) * math.cos(p) * math.cos(l - l0)
        x = R * math.cos(p) * math.sin(l - l0); y = R * (math.cos(p0) * math.sin(p) - math.sin(p0) * math.cos(p) * math.cos(l - l0))
        return (cx + x, cy - y, c > 0)
    f.limb = (cx, cy, R)
    return f
def draw_land(d, proj, key, fill, outline=None, width=1.5, bbox=None, ortho_mode=False):
    for r in rings(key):
        if bbox:
            xs = [p[0] for p in r]; ys = [p[1] for p in r]
            if max(xs) < bbox[0] or min(xs) > bbox[1] or max(ys) < bbox[2] or min(ys) > bbox[3]: continue
        if ortho_mode:
            pts = [proj(*p) for p in r]
            if not any(v for _, _, v in pts): continue
            # cắt thô: kéo điểm khuất ra rìa để không vẽ xuyên địa cầu
            cx_, cy_, R_ = proj.limb
            def lim(x, y, v):
                if v: return (x * S, y * S)
                dx, dy = x - cx_, y - cy_; L = math.hypot(dx, dy) or 1
                return ((cx_ + dx / L * R_) * S, (cy_ + dy / L * R_) * S)
            pp = [lim(*q) for q in pts]
        else:
            pp = [(proj(*p)[0] * S, proj(*p)[1] * S) for p in r]
        d.polygon(pp, fill=fill, outline=outline, width=int(width * S) if outline else 0)
def clipped(im, shape, fn, ellipse=False):
    """Vẽ fn(draw) lên lớp riêng rồi dán vào im, cắt theo khung (hoặc elip) — bản đồ không tràn ra ngoài."""
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); fn(ImageDraw.Draw(lay, 'RGBA'))
    m = Image.new('L', im.size, 0); (ImageDraw.Draw(m).ellipse if ellipse else ImageDraw.Draw(m).rectangle)(P(*shape), fill=255)
    im.paste(lay, (0, 0), ImageChops.multiply(m, lay.split()[3]))
def graticule(d, proj, lons, lats, col, width=1, steps=60):
    for lo in lons: d.line([(proj(lo, la)[0] * S, proj(lo, la)[1] * S) for la in np.linspace(lats[0], lats[-1], steps)], fill=col, width=int(width * S))
    for la in lats: d.line([(proj(lo, la)[0] * S, proj(lo, la)[1] * S) for lo in np.linspace(lons[0], lons[-1], steps)], fill=col, width=int(width * S))
def compass(d, x, y, r, col, font):
    for a, L in ((0, 1), (90, .6), (180, .6), (270, .6)):
        t = math.radians(a); tip = (x + math.sin(t) * r * L, y - math.cos(t) * r * L)
        for s_ in (-1, 1):
            t2 = t + s_ * math.pi / 2; side = (x + math.sin(t2) * r * .14, y - math.cos(t2) * r * .14)
            d.polygon([P(*tip)[0], P(*tip)[1], P(*side)[0], P(*side)[1], x * S, y * S], fill=col if s_ > 0 else None, outline=col)
    d.ellipse(P(x - r * .3, y - r * .3, x + r * .3, y + r * .3), outline=col, width=2 * S)
    text(d, (x, y - r - 14), 'B', font, col, anchor='ms')

def save(im, ID):
    os.makedirs(PREV, exist_ok=True)
    out = im.convert('RGB').resize((1920, 1080), Image.LANCZOS); out.save(os.path.join(HERE, ID + '.png'), optimize=True)
    out.resize((960, 540), Image.LANCZOS).save(os.path.join(PREV, ID + '.jpg'), quality=88)
    print('OK', ID, os.path.getsize(os.path.join(HERE, ID + '.png')) // 1024, 'KB')

# ==================================================================== DH001 bản đồ thế giới định vị (địa cầu + bản đồ phẳng)
CASES = [('KA01', 59.45, 61.75), ('KA02', 138.51, -34.98), ('KA03', 5.32, 60.39), ('KA04', 11.4, 48.6), ('KA05', -122.42, 37.77), ('KA06', -90.07, 29.95),
         ('KA07', -43.1, -22.9), ('KA08', -17.25, 38.33), ('KA09', -7.59, 58.29), ('KA10', 135.5, 34.7), ('KA11', -122.3, 47.45), ('KA12', -121.6, 39.1),
         ('KA13', -2.1, 52.42), ('KA14', -87.63, 41.88), ('KA15', 5.04, 47.32), ('KA16', -94.98, 40.93), ('KA17', -.06, 51.52), ('KA18', 139.65, 35.64),
         ('KA19', -94.05, 33.43), ('KA20', 24.67, 60.25), ('KA21', -8.47, 54.27), ('KA22', -74.35, 40.65), ('KA23', -73.42, 40.68), ('KA24', -71.15, 41.7),
         ('KA25', -70.19, 42.05), ('KA26', -118.24, 34.05), ('KA27', -81.69, 41.5), ('KA28', 11.25, 43.77), ('KA29', -97.74, 30.27), ('KA30', -74.03, 40.74)]
def DH001():
    im = dark_bg((10, 14, 22), (3, 4, 8), 11, glow=(560, 540, 520, (14, 26, 44))); d = ImageDraw.Draw(im, 'RGBA')
    cx, cy, R = 560, 560, 430; g = ortho(-30, 30, cx, cy, R)
    # địa cầu: biển + quầng khí quyển
    for k in range(18, 0, -1): d.ellipse(P(cx - R - k * 3, cy - R - k * 3, cx + R + k * 3, cy + R + k * 3), outline=(60, 120, 190, int(5 + (18 - k) * .6)), width=3 * S)
    d.ellipse(P(cx - R, cy - R, cx + R, cy + R), fill=(13, 26, 42))
    for lo in range(-180, 181, 30):
        pts = [g(lo, la) for la in range(-90, 91, 3)]; seg = [(x * S, y * S) for x, y, v in pts if v]
        if len(seg) > 1: d.line(seg, fill=(70, 110, 150, 60), width=S)
    for la in range(-60, 61, 30):
        pts = [g(lo, la) for lo in range(-180, 181, 3)]; seg = [(x * S, y * S) for x, y, v in pts if v]
        if len(seg) > 1: d.line(seg, fill=(70, 110, 150, 60), width=S)
    clipped(im, (cx - R, cy - R, cx + R, cy + R), lambda dd: draw_land(dd, g, 'land110', (44, 58, 72), (96, 130, 156), 1.2, ortho_mode=True), ellipse=True); d = ImageDraw.Draw(im, 'RGBA')
    sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).ellipse(P(cx - R, cy - R, cx + R, cy + R), fill=255)
    lit = np.asarray(sh, np.float32) / 255; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    shade = np.clip(1 - ((xx - (cx - R * .45) * S) ** 2 + (yy - (cy - R * .45) * S) ** 2) / (2.3 * R * S) ** 2, .35, 1)
    arr = np.asarray(im, np.float32); arr = arr * (1 - lit[..., None]) + arr * shade[..., None] * lit[..., None]; im = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    for code, lo, la in CASES:
        x, y, v = g(lo, la)
        if v: d.ellipse(P(x - 5, y - 5, x + 5, y + 5), fill=(230, 50, 45), outline=(255, 210, 200), width=S)
    # bảng phẳng bên phải: bản đồ thế giới + 30 ghim có mã
    box = (1080, 170, 1860, 560); pe = equirect(-180, 180, -60, 80, box)
    d.rectangle(P(*box), fill=(10, 18, 28), outline=(70, 100, 130), width=2 * S)
    clipped(im, box, lambda dd: (graticule(dd, pe, list(range(-180, 181, 30)), list(range(-60, 81, 20)), (50, 80, 110, 80)), draw_land(dd, pe, 'land110', (40, 52, 64), (88, 118, 142), 1))); d = ImageDraw.Draw(im, 'RGBA')
    f = F('condb', 13)
    for code, lo, la in CASES:
        x, y = pe(lo, la); d.ellipse(P(x - 4, y - 4, x + 4, y + 4), fill=(232, 52, 46), outline=(255, 220, 210), width=S)
    # phóng to Bắc Đại Tây Dương (cụm Mỹ – châu Âu)
    box2 = (1080, 600, 1860, 960); pm = equirect(-128, 32, 25, 66, box2)
    d.rectangle(P(*box2), fill=(10, 18, 28), outline=(70, 100, 130), width=2 * S)
    clipped(im, box2, lambda dd: (graticule(dd, pm, list(range(-120, 31, 15)), list(range(30, 66, 10)), (50, 80, 110, 70)), draw_land(dd, pm, 'land50', (40, 52, 64), (88, 118, 142), 1, bbox=(-130, 35, 20, 70)))); d = ImageDraw.Draw(im, 'RGBA')
    placed = []
    for code, lo, la in CASES:
        if -128 < lo < 32 and 25 < la < 66:
            x, y = pm(lo, la); d.ellipse(P(x - 5, y - 5, x + 5, y + 5), fill=(232, 52, 46), outline=(255, 220, 210), width=S)
            lx, ly = x + 9, y - 9
            while any(abs(lx - a) < 40 and abs(ly - b) < 14 for a, b in placed): ly += 14
            placed.append((lx, ly)); text(d, (lx, ly), code, f, (236, 226, 214), anchor='lm', shadow=(0, 0, 0, 200))
    x0, y0 = pe(-128, 66); x1, y1 = pe(32, 25); d.rectangle(P(x0, y0, x1, y1), outline=(230, 190, 90, 200), width=2 * S)
    text(d, (60, 70), 'BẢN ĐỒ ĐỊNH VỊ', F('sansb', 44), (236, 230, 220))
    text(d, (60, 128), '30 hồ sơ bí ẩn · Ghim đỏ: nơi sự việc được ghi nhận', F('sans', 22), (160, 176, 190))
    text(d, (1080, 140), 'Toàn cầu', F('sansb', 20), (200, 210, 220)); text(d, (1080, 572), 'Phóng to: Bắc Mỹ – châu Âu', F('sansb', 20), (230, 190, 90))
    footer(d, 'Đường bờ biển: Natural Earth (phạm vi công cộng) · Vị trí gần đúng cấp thành phố/khu vực, minh họa', (120, 134, 146))
    save(vignette(im, .4), 'DH001')

# ==================================================================== DH002 thẻ hồ sơ vụ án (giấy kraft, dấu đỏ)
def DH002():
    im = dark_bg((28, 24, 20), (10, 8, 7), 5); d = ImageDraw.Draw(im, 'RGBA')
    # mặt bàn gỗ tối
    wood = fbm(H // 4, W // 4, 21, 4, 64); wood = np.asarray(Image.fromarray((wood * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    yy = np.mgrid[0:H, 0:W][0].astype(np.float32); stripes = .5 + .5 * np.sin(yy / (9 * S) + wood * 14)
    arr = np.stack([38 + 26 * stripes * wood, 26 + 16 * stripes * wood, 18 + 10 * stripes * wood], -1); im = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    box = (330, 150, 1590, 930); card_shadow(im, box); paste_paper(im, box, (192, 152, 100), 4, r=10); d = ImageDraw.Draw(im, 'RGBA')
    # tab hồ sơ + lỗ ghim + dây buộc
    d.rounded_rectangle(P(360, 112, 700, 170), 10 * S, fill=(178, 140, 92)); text(d, (380, 128), 'HỒ SƠ SỐ KA08', F('monob', 26), (60, 36, 18))
    ink = (48, 30, 18); f1, f2, f3 = F('serifb', 58), F('monob', 26), F('mono', 26)
    text(d, (400, 230), 'CON TÀU MARY CELESTE', f1, ink)
    d.line(P(400, 312, 1520, 312), fill=ink + (160,), width=2 * S)
    rows = [('Năm', '1872'), ('Nơi phát hiện', 'Đại Tây Dương, giữa quần đảo Açores và Bồ Đào Nha'), ('Quốc gia', 'Tàu mang cờ Hoa Kỳ'),
            ('Loại hồ sơ', 'Mất tích trên biển · tàu trôi dạt không người'), ('Số người trên tàu', '10 (thuyền trưởng, gia đình, thủy thủ)'), ('Phát hiện bởi', 'Tàu Dei Gratia, ngày 04/12/1872')]
    y = 350
    for k, v in rows:
        text(d, (400, y), k.upper(), f2, (110, 70, 36)); text(d, (800, y), v, f3, ink)
        dashed(d, [(400, y + 44), (1520, y + 44)], ink + (70,), 1, 6, 6); y += 70
    para(d, (400, 784), 'Ghi chú: tàu còn nguyên hàng hóa và đồ đạc; chiếc xuồng cứu sinh không còn trên tàu.', F('serif', 24), (80, 54, 30), 640, 34)
    stamp(im, 'CHƯA CÓ LỜI GIẢI', (1310, 836), 50, angle=-9)
    stamp(im, 'LƯU TRỮ', (1420, 230), 34, col=(40, 70, 130), angle=8, alpha=170)
    d = ImageDraw.Draw(im, 'RGBA'); d.ellipse(P(1550, 180, 1572, 202), fill=(40, 30, 22))
    footer(d, 'Mẫu thẻ hồ sơ dùng chung cho 30 video — đổi tên vụ, năm, quốc gia, loại hồ sơ', (150, 130, 110))
    save(vignette(im, .55), 'DH002')

# ==================================================================== DH003 dòng thời gian
def DH003():
    im = dark_bg((14, 18, 26), (5, 6, 10), 7); d = ImageDraw.Draw(im, 'RGBA')
    text(d, (80, 70), 'DÒNG THỜI GIAN', F('sansb', 46), (236, 230, 220)); text(d, (80, 132), 'Hải đăng quần đảo Flannan (Scotland) · 1899–1901', F('sans', 24), (150, 170, 186))
    y0 = 600; d.line(P(120, y0, 1800, y0), fill=(200, 205, 215), width=4 * S)
    for x in range(120, 1801, 40): d.line(P(x, y0 - 6, x, y0 + 6), fill=(120, 130, 140), width=S)
    ev = [(250, '07/12/1899', 'Ngọn hải đăng được thắp sáng lần đầu', 'up'), (720, '15/12/1900', 'Tàu Archtor đi ngang, ghi nhận đèn không sáng', 'down'),
          (1180, '26/12/1900', 'Tàu tiếp tế Hesperus cập đảo: không ai ra đón, ba người gác không còn trên đảo', 'up'), (1640, '01/1901', 'Báo cáo điều tra: nhiều khả năng bị sóng lớn cuốn trôi khi ra bến phía tây', 'down')]
    for i, (x, dt, s, side) in enumerate(ev):
        hl = i == 2; col = (232, 70, 56) if hl else (230, 190, 90)
        d.ellipse(P(x - 14, y0 - 14, x + 14, y0 + 14), fill=col, outline=(20, 20, 24), width=3 * S)
        cw, chh = 380, 190; cy0 = y0 - 60 - chh if side == 'up' else y0 + 60
        d.line(P(x, y0 + (-14 if side == 'up' else 14), x, cy0 + (chh if side == 'up' else 0)), fill=col, width=2 * S)
        bx0 = max(80, min(1840 - cw, x - cw / 2)); card_shadow(im, (bx0, cy0, bx0 + cw, cy0 + chh), 12, (6, 8), 12, 160); d = ImageDraw.Draw(im, 'RGBA')
        d.rounded_rectangle(P(bx0, cy0, bx0 + cw, cy0 + chh), 12 * S, fill=(28, 34, 46) if not hl else (52, 26, 26), outline=col, width=2 * S)
        text(d, (bx0 + 22, cy0 + 20), dt, F('monob', 30), col); para(d, (bx0 + 22, cy0 + 70), s, F('sans', 22), (226, 228, 232), cw - 44, 30)
        text(d, (bx0 + cw - 22, cy0 + 22), f'{i + 1:02d}', F('sansb', 20), (130, 140, 150), anchor='ra')
    footer(d, 'Mẫu dòng thời gian: thẻ sự kiện bật lên theo thứ tự (đánh số 01→04); ngày theo hồ sơ Northern Lighthouse Board', (120, 134, 146))
    save(vignette(im, .45), 'DH003')

# ==================================================================== DH004 thẻ trạng thái pháp lý
def DH004():
    im = dark_bg((16, 18, 24), (6, 6, 9), 8); d = ImageDraw.Draw(im, 'RGBA')
    box = (360, 140, 1560, 940); card_shadow(im, box); d = ImageDraw.Draw(im, 'RGBA')
    d.rounded_rectangle(P(*box), 22 * S, fill=(236, 232, 222)); d.rounded_rectangle(P(box[0], box[1], box[2], box[1] + 120), 22 * S, fill=(30, 40, 58)); d.rectangle(P(box[0], box[1] + 90, box[2], box[1] + 120), fill=(30, 40, 58))
    text(d, (410, 178), 'TRẠNG THÁI PHÁP LÝ', F('sansb', 40), (240, 236, 226)); text(d, (1510, 186), 'Cập nhật: 06/2026', F('sans', 24), (170, 186, 204), anchor='ra')
    ink = (34, 34, 40); text(d, (410, 300), 'KA20 · Hồ Bodom, Phần Lan (1960)', F('serifb', 40), ink)
    d.rounded_rectangle(P(410, 380, 860, 446), 33 * S, fill=(196, 150, 40)); text(d, (635, 413), 'CHƯA CÓ LỜI GIẢI', F('sansb', 28), (30, 24, 10), anchor='mm')
    d.rounded_rectangle(P(890, 380, 1270, 446), 33 * S, outline=(60, 120, 70), width=3 * S); text(d, (1080, 413), 'ĐÃ XÉT XỬ', F('sansb', 28), (50, 110, 60), anchor='mm')
    rows = [('2004', 'Cơ quan điều tra khởi tố một người từng có mặt tại hiện trường.'), ('2005', 'Tòa án quận tuyên TRẮNG ÁN; bản án có hiệu lực, không ai bị kết tội.'), ('Hiện nay', 'Hồ sơ chưa xác định được thủ phạm.')]
    y = 490
    for k, v in rows:
        d.ellipse(P(420, y + 8, 440, y + 28), fill=(30, 40, 58)); text(d, (462, y), k, F('sansb', 28), (30, 40, 58)); para(d, (640, y + 2), v, F('sans', 27), ink, 860, 36); y += 92
    d.rounded_rectangle(P(410, 790, 1510, 900), 14 * S, fill=(250, 240, 214), outline=(200, 160, 70), width=2 * S)
    text(d, (440, 812), '⚠  LƯU Ý', F('sansb', 24), (150, 100, 20))
    para(d, (440, 848), 'Các giả thuyết trong video chỉ là giả thuyết đã được công bố, không phải kết luận về trách nhiệm của bất kỳ ai.', F('sans', 22), (90, 70, 40), 1040, 28)
    footer(d, 'Mẫu thẻ trạng thái pháp lý — luôn kiểm tra lại tình trạng vụ án trước khi xuất bản', (120, 128, 140))
    save(vignette(im, .4), 'DH004')

# ==================================================================== DH005 bản đồ địa hình núi (đồng mức + tuyến nét đứt)
def DH005():
    w4, h4 = W // 4, H // 4
    hgt = fbm(h4, w4, 31, 6, 128)
    yy, xx = np.mgrid[0:h4, 0:w4].astype(np.float32) / np.array([h4, w4], np.float32)[:, None, None]
    ridge = np.exp(-(((xx - .62) * 1.3) ** 2 + ((yy - .38) * 1.6) ** 2) * 6) * .9 + np.exp(-(((xx - .3) * 1.5) ** 2 + ((yy - .7) * 1.2) ** 2) * 7) * .45
    hgt = hgt * .55 + ridge; hgt = (hgt - hgt.min()) / (hgt.max() - hgt.min())
    hi = np.asarray(Image.fromarray((hgt * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    gy, gx = np.gradient(hi); shade = np.clip(.75 + (-gx + gy) * 260, .45, 1.15)
    base = np.array([214, 206, 184], np.float32) * (.9 + .12 * hi[..., None]) * shade[..., None]
    snow = np.clip((hi - .62) * 4, 0, 1)[..., None]; base = base * (1 - snow) + np.array([238, 240, 244], np.float32) * shade[..., None] * snow
    forest = ((hi < .38) & (fbm(H // 8, W // 8, 44, 3, 16)[np.arange(H) // 8 % (H // 8)][:, np.arange(W) // 8 % (W // 8)] > .45))[..., None]
    base = np.where(forest, base * np.array([.78, .88, .74], np.float32), base)
    lev = hi * 24; frac = np.abs(lev - np.round(lev)); minor = frac < .045; major = (np.abs(hi * 4.8 - np.round(hi * 4.8)) < .012)
    base[minor] *= .78; base[major] = base[major] * .55 + np.array([90, 60, 30], np.float32) * .2
    im = Image.fromarray(base.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    # tuyến đi (nét đứt) và các mốc
    route = [(240, 980), (420, 880), (560, 760), (760, 640), (980, 520), (1120, 430)]
    dashed(d, route, (190, 40, 30, 230), 5, 18, 12)
    tent = (1120, 430); cedar = (900, 760)
    dashed(d, [tent, (1060, 540), (980, 650), cedar], (40, 70, 160, 230), 4, 10, 10)
    peak = (1280, 300)
    d.polygon([P(peak[0], peak[1] - 16)[0], P(peak[0], peak[1] - 16)[1], P(peak[0] - 14, peak[1] + 10)[0], P(peak[0] - 14, peak[1] + 10)[1], P(peak[0] + 14, peak[1] + 10)[0], P(peak[0] + 14, peak[1] + 10)[1]], fill=(60, 40, 30))
    f = F('sansb', 24); fs = F('sans', 21)
    text(d, (peak[0] + 22, peak[1] - 6), 'Đỉnh 1079 (Kholat Syakhl)', f, (50, 34, 24))
    pin(d, *tent, (200, 40, 30), 11, 'Lều · sườn dốc phía đông', f, (40, 26, 18), ring=False)
    pin(d, *cedar, (40, 70, 160), 11, 'Rìa rừng · cây tuyết tùng', f, (24, 34, 70), ring=False)
    text(d, (1000, 610), '≈ 1,5 km', fs, (24, 34, 70), shadow=(255, 255, 255, 120))
    pin(d, *route[0], (60, 60, 60), 9, 'Hướng tiếp cận từ thung lũng Auspiya', fs, (40, 30, 20), ring=False)
    d.rectangle(P(40, 40, 760, 170), fill=(246, 242, 230, 225), outline=(80, 60, 40), width=2 * S)
    text(d, (64, 58), 'ĐÈO DYATLOV · BẮC URAL (02/1959)', F('sansb', 32), (60, 40, 26)); text(d, (64, 110), 'Sơ đồ địa hình minh họa · không theo tỷ lệ', F('sans', 22), (100, 80, 60))
    d.rectangle(P(1440, 900, 1880, 1040), fill=(246, 242, 230, 225), outline=(80, 60, 40), width=2 * S)
    dashed(d, [(1464, 935), (1544, 935)], (190, 40, 30), 5, 18, 12); text(d, (1560, 935), 'Tuyến đi của nhóm', fs, (50, 34, 24), anchor='lm')
    dashed(d, [(1464, 975), (1544, 975)], (40, 70, 160), 4, 10, 10); text(d, (1560, 975), 'Dấu chân xuống dốc', fs, (50, 34, 24), anchor='lm')
    d.line(P(1464, 1012, 1544, 1012), fill=(110, 80, 50), width=2 * S); text(d, (1560, 1012), 'Đường đồng mức', fs, (50, 34, 24), anchor='lm')
    compass(d, 1800, 120, 46, (60, 40, 26), F('sansb', 20))
    save(vignette(im, .3), 'DH005')

# ==================================================================== DH006 sơ đồ mặt bằng blueprint
def DH006():
    im = dark_bg((18, 42, 78), (10, 26, 52), 9); d = ImageDraw.Draw(im, 'RGBA')
    for x in range(0, 1920, 40): d.line(P(x, 0, x, 1080), fill=(120, 170, 230, 26 if x % 200 else 50), width=S)
    for y in range(0, 1080, 40): d.line(P(0, y, 1920, y), fill=(120, 170, 230, 26 if y % 200 else 50), width=S)
    L = (220, 210, 240); ox, oy = 300, 220
    rooms = [('BẾP', (0, 0, 380, 300)), ('PHÒNG KHÁCH', (380, 0, 760, 300)), ('PHÒNG NGỦ', (0, 300, 380, 560)), ('PHÒNG NGỦ NHỎ', (380, 300, 600, 560)),
             ('HÀNH LANG', (600, 300, 760, 560)), ('CHUỒNG GIA SÚC', (760, 0, 1180, 380)), ('KHO / RƠM', (760, 380, 1180, 560))]
    hl = 'PHÒNG KHÁCH'
    for name, (a, b, c, e) in rooms:
        if name == hl: d.rectangle(P(ox + a, oy + b, ox + c, oy + e), fill=(255, 220, 120, 60))
        d.rectangle(P(ox + a, oy + b, ox + c, oy + e), outline=L, width=3 * S)
        text(d, (ox + (a + c) / 2, oy + (b + e) / 2), name, F('condb', 24 if c - a > 300 else 17), (255, 226, 140) if name == hl else (230, 236, 250), anchor='mm')
        text(d, (ox + (a + c) / 2, oy + (b + e) / 2 + 30), f'{(c - a) / 100:.1f} × {(e - b) / 100:.1f} m', F('mono', 17), (160, 190, 230), anchor='mm')
    d.rectangle(P(ox - 8, oy - 8, ox + 1188, oy + 568), outline=L, width=6 * S)
    for x0, y0, x1, y1 in [(150, 300, 230, 300), (500, 300, 560, 300), (380, 120, 380, 190), (760, 120, 760, 200), (600, 420, 600, 480), (860, 560, 960, 560), (240, -8, 330, -8)]:
        d.line(P(ox + x0, oy + y0, ox + x1, oy + y1), fill=(18, 42, 78), width=9 * S)
        if x0 == x1: d.arc(P(ox + x0 - (y1 - y0), oy + y0, ox + x0 + (y1 - y0), oy + y0 + 2 * (y1 - y0)), 270, 360, fill=L, width=S)
        else: d.arc(P(ox + x0, oy + y0 - (x1 - x0), ox + x0 + 2 * (x1 - x0), oy + y0 + (x1 - x0)), 180, 270, fill=L, width=S)
    for x0, y0, x1, y1 in [(60, -8, 160, -8), (480, -8, 620, -8), (-8, 380, -8, 480), (1188, 120, 1188, 260)]:
        d.line(P(ox + x0, oy + y0, ox + x1, oy + y1), fill=(180, 220, 255), width=4 * S)
    d.line(P(ox, oy + 640, ox + 1180, oy + 640), fill=L, width=2 * S)
    for x in (ox, ox + 1180): d.line(P(x, oy + 625, x, oy + 655), fill=L, width=2 * S)
    text(d, (ox + 590, oy + 670), '≈ 11,8 m', F('mono', 22), L, anchor='ma')
    text(d, (ox, 90), 'SƠ ĐỒ MẶT BẰNG · TRANG TRẠI NÔNG THÔN', F('sansb', 40), (240, 244, 255)); text(d, (ox, 146), 'Bản vẽ minh họa kiểu blueprint · phòng đang nhắc tới được làm sáng', F('sans', 22), (150, 186, 230))
    d.rectangle(P(1540, 840, 1880, 1040), outline=L, width=2 * S); text(d, (1560, 860), 'BẢN VẼ SỐ', F('mono', 18), (150, 186, 230)); text(d, (1560, 890), 'KA04 · A-01', F('monob', 28), L)
    text(d, (1560, 940), 'Tỷ lệ: minh họa', F('mono', 18), (150, 186, 230)); text(d, (1560, 970), 'Không phải bản vẽ gốc', F('mono', 18), (150, 186, 230))
    compass(d, 1760, 260, 50, L, F('sansb', 20))
    save(vignette(im, .35), 'DH006')

# ==================================================================== DH007 bảng mật mã 3D
def DH007():
    im = dark_bg((10, 12, 18), (3, 3, 6), 12, glow=(960, 520, 700, (18, 22, 34))); d = ImageDraw.Draw(im, 'RGBA')
    glyphs = list('ABCDEFGHIJKLMNOPRSTUVWXYZ') + list('ΘΦΨΩΔΛΣΓΠ') + list('◐◑▲▼◆●■□+⊕⊗/\\')
    r = random.Random(7); cols, rows = 17, 12; cw, ch = 76, 62; ox = (1920 - cols * cw) / 2; oy = 170
    path = [(i, (i * 3) % cols) for i in range(rows)]
    for j in range(rows):
        for i in range(cols):
            x, y = ox + i * cw, oy + j * ch; g = r.choice(glyphs); on = (j, i) in path; done = on and j < 7
            d.rounded_rectangle(P(x + 6, y + 8, x + cw - 2, y + ch), 6 * S, fill=(0, 0, 0, 160))
            top = (54, 40, 30) if on else (36, 40, 50)
            d.rounded_rectangle(P(x + 2, y + 2, x + cw - 6, y + ch - 6), 6 * S, fill=top, outline=(232, 170, 70) if on else (70, 78, 92), width=(3 if on else 1) * S)
            d.line(P(x + 6, y + 4, x + cw - 10, y + 4), fill=(255, 255, 255, 40), width=S)
            col = (255, 214, 120) if on else (200, 206, 216)
            text(d, (x + cw / 2 - 2, y + ch / 2 - 1), g, F('monob', 32), (0, 0, 0, 200), anchor='mm')
            text(d, (x + cw / 2 - 4, y + ch / 2 - 3), g, F('monob', 32), col, anchor='mm')
            if done: d.rounded_rectangle(P(x + 2, y + 2, x + cw - 6, y + ch - 6), 6 * S, fill=(255, 190, 60, 40))
    pts = [(ox + i * cw + cw / 2 - 2, oy + j * ch + ch / 2 - 2) for j, i in path[:7]]
    d.line([(x * S, y * S) for x, y in pts], fill=(255, 190, 60, 160), width=3 * S)
    text(d, (ox, 80), 'BẢNG MẬT MÃ', F('sansb', 44), (236, 230, 220)); text(d, (ox, 136), 'Lưới 17 cột minh họa (không phải bản mật mã gốc) · ô vàng: bước giải đang xét', F('sans', 22), (150, 160, 176))
    d.rounded_rectangle(P(ox, 930, ox + cols * cw - 4, 1010), 10 * S, fill=(24, 28, 36), outline=(232, 170, 70), width=2 * S)
    text(d, (ox + 24, 970), 'BƯỚC 7/12 · đọc chéo xuống phải, mỗi hàng dịch 3 cột', F('monob', 26), (255, 214, 120), anchor='lm')
    save(vignette(im, .45), 'DH007')

# ==================================================================== DH008 bản đồ lộ trình nhiều điểm (bản đồ cổ)
def DH008():
    im = paper((206, 182, 138), 8, vig=.5); d = ImageDraw.Draw(im, 'RGBA')
    box = (90, 90, 1830, 990); pm = mercator(-8, 12, 42, 56, box)
    d.rectangle(P(*box), fill=(186, 176, 146, 120))
    def _m(dd):
        graticule(dd, pm, list(range(-8, 13, 2)), list(range(42, 57, 2)), (120, 90, 60, 70))
        for k in range(4, 0, -1): draw_land(dd, pm, 'land50', None, (120, 96, 66, 26 + k * 6), 2 + k * 6, bbox=(-12, 16, 38, 60))  # vệt sóng ven bờ kiểu bản đồ cổ
        draw_land(dd, pm, 'land50', (222, 204, 160, 255), (110, 80, 50), 2, bbox=(-12, 16, 38, 60))
    clipped(im, box, _m); d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle(P(*box), outline=(80, 56, 34), width=4 * S); d.rectangle(P(box[0] - 12, box[1] - 12, box[2] + 12, box[3] + 12), outline=(80, 56, 34), width=2 * S)
    stops = [('Leeds', -1.55, 53.8, None), ('Bourges', 2.4, 47.08, None), ('Dijon', 5.04, 47.32, '16/09/1890 · lên tàu đi Paris')]
    pts = [pm(lo, la) for _, lo, la, _ in stops]
    for a, b in zip(pts, pts[1:]): dashed(d, [a, b], (150, 30, 24, 230), 4, 16, 10)
    dashed(d, [pts[-1], pm(2.35, 48.86)], (150, 30, 24, 120), 4, 6, 10)
    f = F('serifb', 30); fs = F('serif', 22)
    for i, ((n, lo, la, note), (x, y)) in enumerate(zip(stops, pts)):
        pin(d, x, y, (160, 30, 24), 12, None, ring=False)
        text(d, (x - 4, y + 4), str(i + 1), F('sansb', 14), (255, 240, 230), anchor='mm')
        text(d, (x + 22, y - 18), n, f, (60, 36, 20))
        if note: text(d, (x + 22, y + 20), note, fs, (130, 30, 24))
    x, y = pm(2.35, 48.86); d.ellipse(P(x - 12, y - 12, x + 12, y + 12), outline=(160, 30, 24), width=3 * S); text(d, (x + 22, y - 56), 'Paris ?', f, (60, 36, 20))
    text(d, (x + 22, y - 18), 'điểm đến · không được ghi nhận đã tới', fs, (130, 30, 24))
    d.rectangle(P(1240, 120, 1800, 270), fill=(230, 214, 176, 230), outline=(80, 56, 34), width=2 * S)
    text(d, (1260, 138), 'LỘ TRÌNH CUỐI · 1890', F('serifb', 34), (60, 36, 20)); text(d, (1260, 190), 'Hồ sơ KA15 · điểm đánh số theo thứ tự', F('serif', 22), (90, 60, 36))
    text(d, (1260, 222), 'Chỉ ghi ngày đã được ghi chép rõ', F('serif', 22), (90, 60, 36))
    compass(d, 200, 880, 60, (80, 56, 34), F('serifb', 22))
    footer(d, 'Bờ biển: Natural Earth (phạm vi công cộng) · bản đồ minh họa phong cách cổ', (100, 76, 50), 110, 1020)
    save(vignette(im, .25), 'DH008')

# ==================================================================== DH009 khung sự thật vs truyền thuyết
def DH009():
    im = dark_bg((14, 16, 22), (5, 5, 8), 13); d = ImageDraw.Draw(im, 'RGBA')
    text(d, (960, 70), 'SỰ THẬT  ·  TRUYỀN THUYẾT', F('sansb', 46), (236, 232, 222), anchor='ma'); text(d, (960, 136), 'KA09 · Hải đăng Flannan, tháng 12/1900', F('sans', 24), (150, 166, 180), anchor='ma')
    L = [(60, 200, 930, 1000, (36, 120, 80), 'SỰ THẬT ĐÃ GHI NHẬN', '✔', ['Ba người gác không còn trên đảo khi tàu tiếp tế đến ngày 26/12/1900.', 'Một bộ áo dầu còn treo trong phòng; hai bộ không còn.', 'Bến phía tây có dấu vết hư hại do bão, lan can sắt bị xoắn.', 'Báo cáo điều tra năm 1901 cho rằng họ có thể bị sóng lớn cuốn đi.']),
         (990, 200, 1860, 1000, (200, 160, 40), 'TRUYỀN THUYẾT LAN TRUYỀN', '?', ['Bữa ăn còn dang dở trên bàn, ghế bị xô ngã.', 'Đồng hồ trong phòng dừng hẳn.', 'Những dòng nhật ký kỳ lạ về bão tố và cầu nguyện.', 'Chim biển bỏ đảo trước khi sự việc xảy ra.'])]
    for x0, y0, x1, y1, col, title, mark, items in L:
        card_shadow(im, (x0, y0, x1, y1), 16); d = ImageDraw.Draw(im, 'RGBA')
        d.rounded_rectangle(P(x0, y0, x1, y1), 16 * S, fill=(24, 28, 36), outline=col, width=3 * S)
        d.rounded_rectangle(P(x0, y0, x1, y0 + 96), 16 * S, fill=col); d.rectangle(P(x0, y0 + 70, x1, y0 + 96), fill=col)
        text(d, (x0 + 36, y0 + 48), title, F('sansb', 32), (16, 16, 18), anchor='lm')
        y = y0 + 140
        for it in items:
            d.ellipse(P(x0 + 36, y - 4, x0 + 92, y + 52), fill=col)
            text(d, (x0 + 64, y + 24), mark, F('sansb', 34), (16, 16, 18), anchor='mm')
            y = para(d, (x0 + 120, y), it, F('sans', 27), (226, 228, 232), x1 - x0 - 160, 38) + 54
    text(d, (960, 1040), 'Truyền thuyết: chi tiết xuất hiện về sau trong thơ ca, báo chí — không có trong báo cáo chính thức', F('sans', 19), (130, 140, 150), anchor='ma')
    save(vignette(im, .4), 'DH009')

# ==================================================================== DH010 bản đồ điểm sự kiện thành phố (minh họa)
def DH010():
    im = dark_bg((16, 18, 22), (8, 9, 11), 14); d = ImageDraw.Draw(im, 'RGBA')
    r = random.Random(10); mx0, my0, mx1, my1 = 80, 80, 1500, 1000
    d.rectangle(P(mx0, my0, mx1, my1), fill=(30, 32, 36))
    def _m(d):
        # sông uốn
        river = [(mx0, 620)] + [(mx0 + t, 620 - 120 * math.sin(t / 260) - t * .12) for t in range(0, mx1 - mx0 + 1, 20)]
        d.line([(x * S, y * S) for x, y in river], fill=(36, 60, 84), width=70 * S); d.line([(x * S, y * S) for x, y in river], fill=(44, 72, 100), width=56 * S)
        # đường phố lưới lệch + đại lộ chéo
        for i in range(0, 15):
            x = mx0 + 40 + i * 98 + r.uniform(-10, 10); d.line(P(x, my0, x + 60, my1), fill=(64, 66, 72), width=(6 if i % 4 == 0 else 3) * S)
        for j in range(0, 10):
            y = my0 + 40 + j * 96 + r.uniform(-8, 8); d.line(P(mx0, y, mx1, y - 50), fill=(64, 66, 72), width=(6 if j % 3 == 0 else 3) * S)
        d.line(P(mx0, my1 - 40, mx1 - 200, my0 + 60), fill=(90, 86, 70), width=8 * S)
        for _ in range(60):  # khối nhà
            x, y = r.uniform(mx0, mx1 - 60), r.uniform(my0, my1 - 40); d.rectangle(P(x, y, x + r.uniform(20, 60), y + r.uniform(14, 40)), fill=(42, 44, 50))
        d.rectangle(P(1040, 160, 1260, 330), fill=(34, 48, 36)); text(d, (1150, 245), 'CÔNG VIÊN', F('condb', 18), (110, 140, 110), anchor='mm')
    clipped(im, (mx0, my0, mx1, my1), _m); d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle(P(mx0, my0, mx1, my1), outline=(150, 150, 150), width=2 * S)
    pts = [(380, 300, '1'), (720, 470, '2'), (1110, 640, '3'), (520, 820, '4'), (1300, 380, '5')]
    for k, (x, y, n) in enumerate(pts):
        a = 1 - k * .14
        for rr in (46, 32): d.ellipse(P(x - rr, y - rr, x + rr, y + rr), outline=(232, 60, 50, int(110 * a)), width=2 * S)
        d.ellipse(P(x - 18, y - 18, x + 18, y + 18), fill=(222, 52, 44), outline=(255, 220, 210), width=2 * S)
        text(d, (x, y), n, F('sansb', 20), (255, 255, 255), anchor='mm')
    d.line([(x * S, y * S) for x, y, _ in pts], fill=(232, 60, 50, 90), width=2 * S)
    text(d, (1560, 100), 'BẢN ĐỒ', F('sansb', 40), (236, 230, 220)); text(d, (1560, 150), 'ĐIỂM SỰ KIỆN', F('sansb', 40), (236, 230, 220))
    text(d, (1560, 214), 'Thành phố thời kỳ · minh họa', F('sans', 22), (150, 160, 170))
    y = 300
    for k, (_, _, n) in enumerate(pts):
        d.ellipse(P(1560, y - 16, 1592, y + 16), fill=(222, 52, 44)); text(d, (1576, y), n, F('sansb', 18), (255, 255, 255), anchor='mm')
        text(d, (1610, y), f'Sự kiện {n} · mốc thời gian', F('sans', 22), (210, 210, 214), anchor='lm'); y += 62
    para(d, (1560, 660), 'Các chấm hiện lần lượt theo thứ tự thời gian. Bản đồ là sơ đồ cách điệu, không phải bản đồ thực, không hiển thị địa chỉ.', F('sans', 20), (140, 146, 154), 320, 28)
    save(vignette(im, .35), 'DH010')

# ==================================================================== DH011 trang báo (báo hư cấu, nội dung trung tính)
def DH011():
    im = dark_bg((22, 20, 18), (8, 7, 6), 15); box = (420, 40, 1500, 1040)
    card_shadow(im, box, 4, (14, 18), 26, 180); paste_paper(im, box, (226, 216, 192), 11, r=2, vig=.35); d = ImageDraw.Draw(im, 'RGBA')
    ink = (30, 26, 22); x0, x1 = 460, 1460
    text(d, (960, 70), 'NHẬT BÁO THÀNH PHỐ', F('serifb', 64), ink, anchor='ma')
    d.line(P(x0, 160, x1, 160), fill=ink, width=3 * S); d.line(P(x0, 166, x1, 166), fill=ink, width=S)
    text(d, (x0, 176), 'Số 1919 · Thứ Sáu', F('serif', 20), ink); text(d, (960, 176), 'BẢN ĐẶC BIỆT', F('serifb', 20), ink, anchor='ma'); text(d, (x1, 176), 'Giá 3 xu', F('serif', 20), ink, anchor='ra')
    d.line(P(x0, 210, x1, 210), fill=ink, width=S)
    text(d, (960, 240), 'LÁ THƯ LẠ GỬI TÒA SOẠN', F('serifb', 66), ink, anchor='ma')
    text(d, (960, 340), 'Người viết hẹn trước một đêm tháng Ba — cả thành phố bàn tán', F('serif', 32), ink, anchor='ma')
    d.line(P(x0, 400, x1, 400), fill=ink, width=S)
    # ảnh minh họa (khắc gỗ): phố ban công sắt
    ix0, iy0, ix1, iy1 = x0, 420, 1100, 760; d.rectangle(P(ix0, iy0, ix1, iy1), fill=(200, 190, 170), outline=ink, width=2 * S)
    for k in range(0, 90): d.line(P(ix0, iy0 + k * 3.8, ix1, iy0 + k * 3.8), fill=(120, 110, 96, 50), width=S)
    for bx_ in range(ix0 + 20, ix1 - 60, 150):
        d.rectangle(P(bx_, iy0 + 60, bx_ + 120, iy1), fill=(110, 100, 86)); d.rectangle(P(bx_ - 6, iy0 + 140, bx_ + 126, iy0 + 150), fill=ink)
        for q in range(bx_, bx_ + 120, 10): d.line(P(q, iy0 + 150, q, iy0 + 190), fill=ink, width=S)
        d.rectangle(P(bx_ - 6, iy0 + 190, bx_ + 126, iy0 + 196), fill=ink)
        for wy in (iy0 + 80, iy0 + 220): d.rectangle(P(bx_ + 20, wy, bx_ + 50, wy + 46), fill=(60, 54, 46)); d.rectangle(P(bx_ + 70, wy, bx_ + 100, wy + 46), fill=(60, 54, 46))
    text(d, (ix0, iy1 + 8), 'Phố cổ với dãy ban công sắt (tranh khắc minh họa)', F('serif', 18), ink)
    filler = ('Tòa soạn sáng nay nhận được một bức thư không ký tên thật, viết bằng giọng văn kỳ quặc. Bức thư được đăng nguyên văn theo yêu cầu của người gửi. '
              'Cảnh sát đề nghị người dân giữ bình tĩnh, khóa cửa cẩn thận và báo ngay khi thấy điều bất thường. Nhiều gia đình cho biết sẽ thức trắng đêm. '
              'Các nhạc công trong khu phố cũ dự định chơi nhạc suốt đêm. Ban biên tập sẽ tiếp tục cập nhật diễn biến trong các số báo tới.')
    y = para_clip(d, (1120, 420), filler, F('serif', 21), ink, 340, 29, 770)
    for c in range(3):
        cx0 = x0 + c * 340; para_clip(d, (cx0, 800), filler[c * 60:] + ' ' + filler[:c * 60], F('serif', 19), ink, 315, 26, 1020)
    for c in (1, 2): d.line(P(x0 + c * 340 - 12, 800, x0 + c * 340 - 12, 1010), fill=ink + (120,), width=S)
    footer(d, 'Tờ báo hư cấu dựng lại theo phong cách năm 1919 · không sao chép trang báo thật', (150, 140, 126), 40, 1050)
    save(vignette(im, .5), 'DH011')

# ==================================================================== DH012 cây phả hệ ADN
def DH012():
    im = dark_bg((8, 14, 22), (3, 5, 9), 16, glow=(960, 900, 500, (10, 40, 60))); d = ImageDraw.Draw(im, 'RGBA')
    text(d, (80, 70), 'CÂY PHẢ HỆ ADN', F('sansb', 46), (220, 240, 250)); text(d, (80, 132), 'Phả hệ di truyền: các nhánh họ hàng khớp ADN hội tụ về một danh tính', F('sans', 24), (130, 170, 196))
    gens = [[('Cặp tổ tiên A', 1)], [('Nhánh A1', 1), ('Nhánh A2', 1), ('Nhánh A3', 0)], [('Họ hàng xa', 1), ('Họ hàng 2', 1), ('Họ hàng 3', 1), ('Họ hàng 4', 0), ('Nhánh ngoài', 0)],
            [('Khớp ADN · 3,1%', 1), ('Khớp ADN · 1,8%', 1), ('Khớp ADN · 0,9%', 1), ('Không khớp', 0)], [('?', 2)]]
    ys = [230, 390, 560, 730, 900]; pos = []
    for gi, (gen, y) in enumerate(zip(gens, ys)):
        n = len(gen); row = []
        for k, (name, on) in enumerate(gen):
            x = 960 + (k - (n - 1) / 2) * (1500 / max(n, 1)) * (1 if n > 1 else 0); row.append((x, y, name, on))
        pos.append(row)
    links = {1: [(0, 0), (1, 0), (2, 0)], 2: [(0, 0), (1, 0), (2, 1), (3, 1), (4, 2)], 3: [(0, 0), (1, 1), (2, 2), (3, 3)], 4: [(0, 0), (0, 1), (0, 2)]}
    for gi in range(1, 5):
        for a, b in links[gi]:
            if gi < 4: c, p = pos[gi][a], pos[gi - 1][b]
            else: c, p = pos[4][0], pos[3][b]
            on = c[3] and p[3]; col = (80, 220, 255, 220) if on else (70, 90, 110, 120)
            my = (c[1] + p[1]) / 2; d.line(P(p[0], p[1] + 34, p[0], my, c[0], my, c[0], c[1] - 34), fill=col, width=(4 if on else 2) * S, joint='curve')
    for row in pos:
        for x, y, name, on in row:
            if on == 2:
                for rr in range(90, 40, -8): d.ellipse(P(x - rr, y - rr * .7, x + rr, y + rr * .7), fill=(80, 220, 255, 10))
                d.rounded_rectangle(P(x - 140, y - 40, x + 140, y + 40), 20 * S, fill=(20, 60, 80), outline=(120, 240, 255), width=3 * S)
                text(d, (x, y), 'DANH TÍNH ẨN', F('sansb', 26), (200, 250, 255), anchor='mm'); continue
            w_ = max(150, tw(name, F('sans', 20)) + 40)
            d.rounded_rectangle(P(x - w_ / 2, y - 32, x + w_ / 2, y + 32), 16 * S, fill=(16, 40, 56) if on else (24, 28, 34), outline=(80, 220, 255) if on else (70, 80, 92), width=2 * S)
            text(d, (x, y), name, F('sans', 20), (210, 244, 255) if on else (130, 140, 150), anchor='mm')
    footer(d, 'Tên và tỷ lệ khớp là minh họa · không hiển thị người thật', (110, 140, 160))
    save(vignette(im, .4), 'DH012')

# ==================================================================== DH013 sơ đồ đường bay Seattle–Reno + vùng nhảy dù
def DH013():
    im = dark_bg((14, 20, 26), (6, 9, 12), 17); d = ImageDraw.Draw(im, 'RGBA')
    box = (60, 60, 1300, 1020); pm = mercator(-126, -114, 38.2, 49.5, box)
    d.rectangle(P(*box), fill=(18, 34, 48))
    # địa hình: lớp nhiễu trong vùng đất
    land = Image.new('L', im.size, 0); dl = ImageDraw.Draw(land); draw_land(dl, pm, 'land50', 255, None, bbox=(-130, -110, 35, 52))
    rel = fbm(H // 4, W // 4, 61, 6, 64); rel = np.asarray(Image.fromarray((rel * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    gy, gx = np.gradient(rel); sh = np.clip(.8 + (-gx + gy) * 500, .5, 1.2)
    terr = np.stack([60 * sh * (.8 + .4 * rel), 72 * sh * (.8 + .4 * rel), 62 * sh * (.8 + .4 * rel)], -1)
    bm = Image.new('L', im.size, 0); ImageDraw.Draw(bm).rectangle(P(*box), fill=255); land = ImageChops.multiply(land, bm)
    m = (np.asarray(land, np.float32) / 255)[..., None]; arr = np.asarray(im, np.float32) * (1 - m) + terr * m; im = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    clipped(im, box, lambda dd: (draw_land(dd, pm, 'land50', None, (130, 160, 150), 1.5, bbox=(-130, -110, 35, 52)), draw_land(dd, pm, 'lakes50', (24, 44, 62), (90, 130, 150), 1, bbox=(-130, -110, 35, 52)),
                                 graticule(dd, pm, list(range(-126, -113, 2)), list(range(39, 50, 2)), (120, 150, 170, 40)))); d = ImageDraw.Draw(im, 'RGBA')
    SEA, RNO, PDX = (-122.31, 47.45), (-119.77, 39.5), (-122.6, 45.59)
    path = [SEA, (-122.6, 46.6), (-122.6, 45.9), PDX, (-122.3, 44.6), (-121.4, 42.2), RNO]
    pp = [pm(*p) for p in path]
    d.line([(x * S, y * S) for x, y in pp], fill=(255, 255, 255, 60), width=10 * S); dashed(d, pp, (240, 200, 90), 4, 18, 10)
    ex, ey = pm(-122.55, 45.92); ew, eh = 70, 110
    for k in range(6): d.ellipse(P(ex - ew - k * 4, ey - eh - k * 4, ex + ew + k * 4, ey + eh + k * 4), outline=(230, 70, 60, 60 - k * 8), width=2 * S)
    d.ellipse(P(ex - ew, ey - eh, ex + ew, ey + eh), fill=(230, 70, 60, 70), outline=(240, 90, 70), width=3 * S)
    f = F('sansb', 24); fs = F('sans', 20)
    for (lo, la), name, off in [(SEA, 'Seattle · cất cánh', (18, -4)), (PDX, 'Portland', (18, 30)), (RNO, 'Reno · hạ cánh', (18, -4))]:
        x, y = pm(lo, la); pin(d, x, y, (240, 200, 90), 9, name, f, (240, 236, 220), *off, ring=False)
    tx, ty = pm(-122.75, 45.72); d.rectangle(P(tx - 7, ty - 7, tx + 7, ty + 7), fill=(120, 200, 255), outline=(255, 255, 255), width=S)
    text(d, (tx - 16, ty + 44), 'Tena Bar · tìm thấy tiền (1980)', fs, (170, 220, 255), anchor='ra', shadow=(0, 0, 0, 200))
    text(d, (ex + ew + 16, ey - eh - 4), 'Vùng có thể đã nhảy dù', f, (255, 150, 130), shadow=(0, 0, 0, 200)); text(d, (ex + ew + 16, ey - eh + 28), '(ước tính, nhiều phương án)', fs, (230, 170, 160), shadow=(0, 0, 0, 200))
    d.rectangle(P(*box), outline=(120, 150, 170), width=2 * S)
    text(d, (1350, 90), 'ĐƯỜNG BAY', F('sansb', 44), (236, 232, 222)); text(d, (1350, 148), 'Seattle → Reno · 24/11/1971', F('sans', 26), (170, 190, 204))
    d.line(P(1350, 210, 1860, 210), fill=(80, 100, 120), width=S); y = 240
    for col, lab in [((240, 200, 90), 'Tuyến bay gần đúng (Boeing 727)'), ((240, 90, 70), 'Vùng nhảy dù ước tính'), ((120, 200, 255), 'Điểm phát hiện về sau')]:
        d.rectangle(P(1350, y, 1380, y + 30), fill=col); text(d, (1396, y + 15), lab, F('sans', 22), (210, 214, 220), anchor='lm'); y += 54
    para(d, (1350, 440), 'Vị trí nhảy dù chưa từng được xác định; elip thể hiện vùng tìm kiếm ước tính, không phải điểm chắc chắn.', F('sans', 21), (150, 160, 170), 500, 30)
    compass(d, 1220, 150, 44, (200, 214, 220), F('sansb', 20))
    footer(d, 'Bờ biển & hồ: Natural Earth (phạm vi công cộng)', (110, 126, 140), 1350, 980); footer(d, 'Địa hình: cách điệu procedural, minh họa', (110, 126, 140), 1350, 1006)
    save(vignette(im, .35), 'DH013')

# ==================================================================== DH014 hải đồ & sơ đồ tàu
def DH014():
    im = paper((214, 200, 166), 14, vig=.45); d = ImageDraw.Draw(im, 'RGBA')
    box = (70, 70, 1340, 1010); pm = mercator(-76, -4, 30, 46, box)
    d.rectangle(P(*box), fill=(190, 200, 190, 90))
    def _m(dd):
        for k, c in enumerate([(150, 170, 170, 90), (140, 162, 164, 80)]): draw_land(dd, pm, 'land50', None, c, 18 - k * 8, bbox=(-80, 0, 25, 50))  # vùng nước nông ven bờ
        draw_land(dd, pm, 'land50', (226, 210, 168), (100, 80, 50), 2, bbox=(-80, 0, 25, 50))
        graticule(dd, pm, list(range(-75, -3, 5)), list(range(30, 47, 5)), (90, 80, 60, 80))
    clipped(im, box, _m); d = ImageDraw.Draw(im, 'RGBA')
    r = random.Random(3)
    for _ in range(95):  # số đo độ sâu kiểu hải đồ
        lo, la = r.uniform(-74, -6), r.uniform(31, 45); x, y = pm(lo, la)
        if im.getpixel((int(x * S), int(y * S)))[0] < 215: text(d, (x, y), str(r.randint(800, 5200)), F('serif', 12), (90, 90, 80, 110), anchor='mm')
    NY, SM, FOUND = (-74.0, 40.6), (-25.1, 36.95), (-17.25, 38.33)
    route = [pm(*NY), pm(-60, 39.5), pm(-45, 38.2), pm(*SM)]; dashed(d, route, (40, 50, 90), 4, 16, 10)
    drift = [pm(*SM), pm(-22.5, 37.4), pm(-19.8, 37.9), pm(*FOUND)]; dashed(d, drift, (170, 30, 24), 4, 8, 8)
    f = F('serifb', 26); fs = F('serif', 21)
    x, y = pm(*NY); pin(d, x, y, (40, 50, 90), 9, None, ring=False); text(d, (x + 16, y + 22), 'New York · 07/11/1872', fs, (40, 40, 60))
    x, y = pm(*SM); pin(d, x, y, (40, 50, 90), 9, None, ring=False); text(d, (x - 10, y + 24), 'Đảo Santa Maria · nhật ký cuối 25/11', fs, (40, 40, 60), anchor='ma')
    x, y = pm(*FOUND); pin(d, x, y, (170, 30, 24), 11, None, ring=False); text(d, (x - 8, y - 46), 'Tìm thấy trôi dạt', f, (150, 26, 20), anchor='ra'); text(d, (x - 8, y - 16), '04/12/1872', fs, (150, 26, 20), anchor='ra')
    d.rectangle(P(*box), outline=(70, 56, 36), width=4 * S)
    # sơ đồ mặt cắt tàu (brigantine) bên phải
    sx0, sy0 = 1380, 120; d.rectangle(P(sx0, sy0, 1860, 1010), fill=(226, 214, 180, 200), outline=(70, 56, 36), width=2 * S)
    text(d, (sx0 + 24, sy0 + 20), 'MẶT CẮT TÀU', F('serifb', 30), (60, 40, 24)); text(d, (sx0 + 24, sy0 + 62), 'Brigantine hai cột buồm · minh họa', fs, (90, 66, 40))
    hx0, hx1, wl = sx0 + 40, 1820, 640
    hull = [(hx0, wl - 70), (hx1, wl - 80), (hx1 - 40, wl + 10), (hx1 - 120, wl + 60), (hx0 + 60, wl + 60), (hx0 + 10, wl + 10)]
    d.polygon([v * S for p in hull for v in p], fill=(60, 52, 44), outline=(30, 24, 18))
    d.line(P(hx0 + 10, wl + 10, hx1 - 40, wl + 10), fill=(160, 40, 30), width=3 * S)
    d.line(P(hx0, wl - 40, hx1, wl - 40), fill=(150, 130, 100), width=S)
    for mx_, top in ((hx0 + 140, 240), (hx0 + 300, 220)):
        d.line(P(mx_, wl - 70, mx_, top), fill=(40, 30, 20), width=4 * S)
    for k, (yy0, yy1, wd) in enumerate([(270, 340, 120), (350, 430, 140), (440, 520, 150)]):
        d.polygon(P(hx0 + 140 - wd / 2, yy0, hx0 + 140 + wd / 2, yy0, hx0 + 140 + wd / 2 + 8, yy1, hx0 + 140 - wd / 2 - 8, yy1), fill=(236, 228, 206), outline=(90, 70, 50))
    d.polygon(P(hx0 + 300, 240, hx0 + 300, wl - 80, hx0 + 420, wl - 80), fill=(236, 228, 206), outline=(90, 70, 50))
    d.polygon(P(hx0 + 140, 260, hx0 - 30, wl - 72, hx0 + 120, wl - 72), fill=(236, 228, 206), outline=(90, 70, 50))
    text(d, (sx0 + 24, 730), '• Khoang hàng: 1 701 thùng cồn công nghiệp', fs, (60, 40, 24)); text(d, (sx0 + 24, 770), '• Cabin thuyền trưởng ở đuôi tàu', fs, (60, 40, 24))
    text(d, (sx0 + 24, 810), '• Xuồng cứu sinh: không còn trên tàu', fs, (150, 26, 20))
    text(d, (sx0 + 24, 870), 'Tuyến (xanh): hành trình dự kiến', fs, (40, 50, 90)); text(d, (sx0 + 24, 906), 'Tuyến (đỏ): trôi dạt ước tính', fs, (150, 26, 20))
    compass(d, 1240, 170, 54, (70, 56, 36), F('serifb', 22))
    d.rectangle(P(86, 84, 700, 150), fill=(226, 214, 180, 235), outline=(70, 56, 36), width=2 * S); text(d, (104, 96), 'HẢI ĐỒ · ĐẠI TÂY DƯƠNG 1872', F('serifb', 34), (60, 40, 24))
    footer(d, 'Bờ biển: Natural Earth (phạm vi công cộng) · số độ sâu là trang trí, không dùng để hàng hải', (100, 80, 56), 90, 1030)
    save(vignette(im, .25), 'DH014')

# ==================================================================== DH015 infographic niêm phong an toàn lọ thuốc
def DH015():
    im = dark_bg((238, 240, 242), (214, 218, 224), 18, mottle=.04); d = ImageDraw.Draw(im, 'RGBA')
    text(d, (80, 60), 'NIÊM PHONG AN TOÀN RA ĐỜI NHƯ THẾ NÀO', F('sansb', 44), (24, 30, 40)); text(d, (80, 120), 'Lọ thuốc không nhãn hiệu · minh họa tách lớp', F('sans', 24), (80, 90, 104))
    cx = 620
    def layer(y, h, wtop, wbot, fill, outline, label, num, note):
        d.polygon(P(cx - wtop / 2, y, cx + wtop / 2, y, cx + wbot / 2, y + h, cx - wbot / 2, y + h), fill=fill, outline=outline)
        d.ellipse(P(cx - wtop / 2, y - 18, cx + wtop / 2, y + 18), fill=tuple(min(255, c + 20) for c in fill[:3]), outline=outline, width=2 * S)
        d.line(P(cx + wbot / 2 + 20, y + h / 2, 960, y + h / 2), fill=(60, 70, 84), width=2 * S); d.ellipse(P(950, y + h / 2 - 22, 994, y + h / 2 + 22), fill=(220, 60, 50))
        text(d, (972, y + h / 2), num, F('sansb', 22), (255, 255, 255), anchor='mm'); text(d, (1016, y + h / 2 - 26), label, F('sansb', 30), (24, 30, 40)); text(d, (1016, y + h / 2 + 14), note, F('sans', 22), (80, 90, 104))
    layer(190, 70, 240, 250, (230, 232, 236), (90, 96, 110), 'Nắp vặn', '1', 'Có vòng răng bẻ gãy khi mở lần đầu')
    layer(320, 30, 250, 250, (210, 210, 214), (120, 120, 130), 'Màng co bọc nắp', '2', 'Màng nhựa trong, phải xé mới mở được')
    layer(400, 16, 230, 230, (196, 200, 208), (130, 130, 140), 'Màng nhôm dán miệng lọ', '3', 'Rách là thấy ngay, không dán lại được')
    layer(470, 300, 260, 260, (248, 248, 250), (100, 106, 120), 'Lọ thuốc', '4', 'Nhãn ghi rõ: "không dùng nếu niêm phong bị hở"')
    layer(830, 110, 340, 340, (190, 150, 100), (120, 90, 60), 'Hộp giấy dán kín hai đầu', '5', 'Lớp ngoài cùng, cũng có dấu niêm phong')
    for y, dy in [(275, 30), (360, 26), (425, 30), (780, 36)]: d.line(P(cx, y, cx, y + dy), fill=(150, 156, 170), width=2 * S)
    d.rounded_rectangle(P(1016, 820, 1850, 1010), 16 * S, fill=(24, 30, 40))
    text(d, (1046, 846), 'MỐC THỜI GIAN (Mỹ)', F('sansb', 24), (240, 200, 90))
    text(d, (1046, 892), '1982 · Quy định liên bang về bao bì chống can thiệp', F('sans', 23), (230, 232, 236))
    text(d, (1046, 934), '1983 · Luật chống can thiệp sản phẩm tiêu dùng', F('sans', 23), (230, 232, 236))
    text(d, (1046, 976), 'Sau đó · viên nang dần thay bằng viên nén bao phim', F('sans', 23), (230, 232, 236))
    footer(d, 'Infographic minh họa · không có thương hiệu thật · không mô tả cách can thiệp vào thuốc', (100, 110, 124))
    save(im, 'DH015')

ALL = [f'DH{i:03d}' for i in range(1, 16)]
if __name__ == '__main__':
    for ID in (sys.argv[1:] or ALL): globals()[ID]()
