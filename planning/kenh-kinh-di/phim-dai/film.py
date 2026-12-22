#!/usr/bin/env python3
"""Dựng 1 phim dài từ kichban/KAxx.json:  python3 film.py KA01 [--stage voice|video|all]
giọng VieNeu → cảnh 3D (lib/) + thẻ đồ họa → nhạc/SFX → out/KAxx.mp4 (1080p24, −14 LUFS, BT.709, phụ đề mềm) + .srt + .jpg"""
import json, sys, re, subprocess, pathlib, argparse, math, random, shutil, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
HERE = pathlib.Path(__file__).resolve().parent; REPO = HERE.parents[2]; LIB = HERE / 'lib'; AUD = REPO / 'cine3d/kinhdi/audio/out'
W, H, FPS, LEAD, TAIL = 1920, 1080, 24, .8, 9.0
FD = pathlib.Path('/usr/share/fonts/truetype/dejavu')
def fc(q): return subprocess.run(['fc-match', '-f', '%{file}|%{index}', q], capture_output=True, text=True).stdout.split('|')
_F = {'b': fc('Inter Display:style=Bold'), 'x': fc('Inter Display:style=ExtraBold'), 'r': fc('Inter:style=Regular'), 's': [str(FD / 'DejaVuSerif.ttf'), '0']}
def F(k, z): return ImageFont.truetype(_F[k][0], z, index=int(_F[k][1]) & 0xffff)
RED, PAPER, DIM = (212, 62, 46), (240, 235, 224), (202, 198, 188)
def run(c, **k):
    r = subprocess.run([str(x) for x in c], capture_output=True, text=True, **k)
    if r.returncode: raise SystemExit('LỖI: ' + ' '.join(map(str, c))[:300] + '\n' + r.stderr[-1500:])
    return r
def wrap(d, t, f, w):
    L = ['']
    for x in t.split():
        c = (L[-1] + ' ' + x).strip()
        if d.textlength(c, font=f) <= w or not L[-1]: L[-1] = c
        else: L.append(x)
    return L
def fit(d, t, k, z, w, lines=1):
    while z > 20 and len(wrap(d, t, F(k, z), w)) > lines or max(d.textlength(l, font=F(k, z)) for l in wrap(d, t, F(k, z), w)) > w:
        z -= 4
    return F(k, z)
def layer(): i = Image.new('RGBA', (W, H), (0, 0, 0, 0)); return i, ImageDraw.Draw(i)

# ---------- giọng ----------
def voice(K, S):
    vd = HERE / 'voice' / K; vd.mkdir(parents=True, exist_ok=True)
    L = ['[voice=Thiện Minh]']
    for c in S['chuong']: L += [f"# {c['ten']}"] + [x for b in c['beats'] for x in (b['t'].replace('\n', ' ').strip(), '')]
    txt = '\n'.join(L); (vd / 'narration.txt').write_text(txt); (vd / 'lex.json').write_text(json.dumps({'words': S.get('phien_am', {})}, ensure_ascii=False))
    r = subprocess.run([os.path.expanduser('~/.vieneu-tts/venv/bin/python'), REPO / 'vendor/vieneu-tts/scripts/vieneu_tts.py', 'script', vd / 'narration.txt', '-o', vd, '--lexicon', vd / 'lex.json', '--formats', 'wav,mp3', '--speed', '0.94', '--threads', os.environ.get('TTS_THREADS', '4')], capture_output=True, text=True)
    if r.returncode == 1: raise SystemExit('TTS lỗi ' + r.stderr[-800:])
    if r.returncode == 2: print(K, 'CẢNH BÁO QA giọng: xem voice/%s/qa_report.md' % K)

def beats_time(K, S):
    T = json.load(open(HERE / 'voice' / K / 'timeline.json')); segs = T['segments']; key = lambda s: re.sub(r'\W+', '', s).lower(); i = 0; out = []
    for ci, c in enumerate(S['chuong']):
        for bi, b in enumerate(c['beats']):
            want = key(b['t']); got = ''; s0 = segs[i]['start']
            while i < len(segs) and len(got) < len(want): got += key(segs[i]['text']); i += 1
            if got != want: raise SystemExit(f'{K}: lệch giọng/kịch bản ở chương {ci+1} nhịp {bi+1}: {b["t"][:60]}')
            out.append(dict(b, ci=ci, bi=bi, start=s0 + LEAD))
    return out, T['durationSec'] + LEAD + TAIL

# ---------- thẻ đồ họa: trả về các lớp PNG (hiện lần lượt) ----------
LAND = json.load(open(REPO / 'cine3d/kinhdi/graphics/data/ne_simpl.json'))
LAND['lakes50'] = json.load(open(HERE / 'ne_lakes50.json'))  # Natural Earth 1:50m lakes, phạm vi công cộng
def card(v, d):
    k = v['card']; L = []
    if k in ('fact', 'name'):
        i, g = layer(); f = fit(g, v['big'], 'x', 210 if k == 'fact' else 130, 1500, 1 if k == 'fact' else 2); y = 400
        for l in wrap(g, v['big'], f, 1500): g.text((W / 2, y), l, font=f, fill=PAPER, anchor='mm'); y += f.size * 1.15
        g.rectangle([W / 2 - 60, y - f.size * .35, W / 2 + 60, y - f.size * .35 + 6], fill=RED); L.append(i)
        j, g = layer(); f2 = F('r', 50); y += 50
        for l in wrap(g, v.get('small', ''), f2, 1400): g.text((W / 2, y), l, font=f2, fill=DIM, anchor='mm'); y += 66
        L.append(j)
    elif k == 'quote':
        i, g = layer(); f = F('s', 60); ls = wrap(g, '“' + v['text'].strip('“”"') + '”', f, 1360); y = 500 - len(ls) * 44
        g.rectangle([240, y - 30, 248, y + len(ls) * 88], fill=RED)
        for l in ls: g.text((290, y), l, font=f, fill=PAPER); y += 88
        L.append(i); j, g = layer(); g.text((290, y + 24), v.get('by', ''), font=fit(g, v.get('by', '') or ' ', 'r', 38, 1360), fill=DIM); L.append(j)
    elif k == 'timeline':
        it = v['items'][:5]; i, g = layer(); y0 = 540 - (len(it) - 1) * 75; g.line([560, y0 - 50, 560, y0 + (len(it) - 1) * 150 + 50], fill=(150, 146, 138), width=4); L.append(i)
        for n, (a, b) in enumerate(it):
            j, g = layer(); y = y0 + n * 150; g.ellipse([546, y - 14, 574, y + 14], fill=RED)
            g.text((515, y), str(a), font=fit(g, str(a), 'b', 50, 400), fill=PAPER, anchor='rm'); f = F('r', 46); ls = wrap(g, b, f, 1180)
            for q, l in enumerate(ls): g.text((615, y + (q - (len(ls) - 1) / 2) * 56), l, font=f, fill=PAPER, anchor='lm')
            L.append(j)
    elif k == 'list':
        it = v['items'][:5]; i, g = layer(); y = 540 - len(it) * 55 - 40; g.text((300, y), v['title'], font=fit(g, v['title'], 'b', 68, 1320), fill=PAPER, anchor='lm'); g.rectangle([300, y + 55, 420, y + 61], fill=RED); L.append(i)
        for n, b in enumerate(it): j, g = layer(); yy = y + 145 + n * 105; g.text((300, yy), f'{n+1}', font=F('b', 50), fill=RED, anchor='lm'); g.text((375, yy), b, font=fit(g, b, 'r', 50, 1250), fill=PAPER, anchor='lm'); L.append(j)
    elif k == 'map': return mapimg(v)
    else: raise SystemExit('thẻ lạ ' + k)
    return L
def mapimg(v):
    S2 = 2; WW, HH = W * S2, H * S2; P = [(p[0], float(p[1]), float(p[2])) for p in v['points']]
    lats = [p[1] for p in P]; lons = [p[2] for p in P]; cy = (min(lats) + max(lats)) / 2; cx = (min(lons) + max(lons)) / 2; kx = max(.25, math.cos(math.radians(cy)))
    need = max((max(lons) - min(lons)) * kx, (max(lats) - min(lats)) * 1.4); lens = len(P) > 1 and need < 1.9
    span = max((max(lons) - min(lons)) * kx * 1.9, (max(lats) - min(lats)) * 1.9 * W / H, 30 if len(P) == 1 else 16 if lens else 12); sc = WW / span
    ox = .33 if lens else .5; X = lambda lon, lat: (WW * ox + (lon - cx) * kx * sc, HH / 2 - (lat - cy) * sc)
    im = Image.new('RGB', (WW, HH), (15, 21, 28)); g = ImageDraw.Draw(im)
    def poly(R, fill, line):
        for r in R:
            pts = [X(r[n] / 100, r[n + 1] / 100) for n in range(0, len(r), 2)]
            if len(pts) > 2 and max(p[0] for p in pts) > 0 and min(p[0] for p in pts) < WW and max(p[1] for p in pts) > 0 and min(p[1] for p in pts) < HH: g.polygon(pts, fill=fill); g.line(pts + pts[:1], fill=line, width=3)
    poly(LAND['land50'], (46, 50, 50), (98, 100, 94)); poly(LAND['lakes50'], (15, 21, 28), (70, 76, 78))
    st = next(s for s in (1, 2, 5, 10, 20, 30) if span / s < 14)
    for a in range(-180, 181, st): x = X(a, cy)[0]; g.line([x, 0, x, HH], fill=(30, 38, 45), width=1)
    for a in range(-90, 91, st): y = X(cx, a)[1]; g.line([0, y, WW, y], fill=(30, 38, 45), width=1)
    pts = [X(p[2], p[1]) for p in P]
    if lens: # các điểm quá gần nhau: chấm 1 điểm trên bản đồ vùng + ống kính phóng to có thước tỷ lệ
        x0, y0 = WW * ox, HH / 2; LX, LY, R = WW * .70, HH * .5, 760; q = 2 * R * .62 / max(need, .002)
        g.line([x0, y0, LX, LY], fill=(150, 146, 138), width=4); g.ellipse([x0 - 40, y0 - 40, x0 + 40, y0 + 40], outline=RED, width=6); g.ellipse([x0 - 14, y0 - 14, x0 + 14, y0 + 14], fill=RED)
        g.ellipse([LX - R, LY - R, LX + R, LY + R], fill=(26, 32, 37), outline=(196, 190, 178), width=6)
        for t in range(-5, 6):
            o = t * R / 5; h = math.sqrt(max(0, R * R - o * o)) - 8
            if h > 0: g.line([LX + o, LY - h, LX + o, LY + h], fill=(40, 48, 54), width=2); g.line([LX - h, LY + o, LX + h, LY + o], fill=(40, 48, 54), width=2)
        pts = [(LX + (p[2] - cx) * kx * q, LY - (p[1] - cy) * q) for p in P]
        km = next((k for k in (100, 50, 20, 10, 5, 2, 1, .5, .2, .1, .05) if k / 111.2 * q < R * .7), .05); bw = km / 111.2 * q; by = LY + R * .80
        g.line([LX - bw / 2, by, LX + bw / 2, by], fill=PAPER, width=6); g.line([LX - bw / 2, by - 14, LX - bw / 2, by + 14], fill=PAPER, width=6); g.line([LX + bw / 2, by - 14, LX + bw / 2, by + 14], fill=PAPER, width=6)
        g.text((LX, by - 40), (f'{km:g} km' if km >= 1 else f'{int(km*1000)} m'), font=F('r', 52), fill=DIM, anchor='mm')
    if len(pts) > 1 and not lens: g.line(pts, fill=RED, width=5)
    used = []; box = lambda p: (p[0] - 40, p[1] - 40, p[0] + 40, p[1] + 40)
    edge = lambda y: WW * .70 + math.sqrt(max(0, 760 ** 2 - (y - HH / 2) ** 2)) - 20 if lens else WW - 160
    for (n, _, _), (x, y) in zip(P, pts):
        g.ellipse([x - 34, y - 34, x + 34, y + 34], outline=RED, width=5); g.ellipse([x - 13, y - 13, x + 13, y + 13], fill=RED); f = F('b', 76); tw = g.textlength(n, font=f)
        for dx, dy, an in ((55, 0, 'lm'), (-55, 0, 'rm'), (0, -95, 'mm'), (0, 95, 'mm'), (55, 110, 'lm'), (55, -110, 'lm'), (-55, 110, 'rm'), (-55, -110, 'rm')):
            tx, ty = x + dx, y + dy; x0 = tx - (tw if an == 'rm' else tw / 2 if an == 'mm' else 0); bx = (x0, ty - 45, x0 + tw, ty + 45)
            if x0 > (WW * .70 - 800 if lens else 160) and x0 + tw < edge(ty) and (not lens or x0 > 2 * WW * .70 - edge(ty)) and not any(bx[0] < u[2] and bx[2] > u[0] and bx[1] < u[3] and bx[3] > u[1] for u in used + [box(q) for q in pts if q != (x, y)]): break
        used.append(bx); g.text((tx, ty), n, font=f, fill=PAPER, anchor=an, stroke_width=6, stroke_fill=(12, 16, 20))
    # bản đồ thế giới thu nhỏ để định vị
    iw, ih, ix, iy = 860, 430, 340, HH - 430 - 300
    if span < 90 and not any(ix - 60 < u[2] and ix + iw + 60 > u[0] and iy - 60 < u[3] for u in used):
        g.rectangle([ix - 8, iy - 8, ix + iw + 8, iy + ih + 8], fill=(10, 14, 18), outline=(120, 118, 110), width=3)
        for q in LAND['land110']: g.polygon([(ix + (q[n] / 100 + 180) / 360 * iw, iy + (90 - q[n + 1] / 100) / 180 * ih) for n in range(0, len(q), 2)], fill=(74, 78, 76))
        px, py = ix + (cx + 180) / 360 * iw, iy + (90 - cy) / 180 * ih; g.ellipse([px - 26, py - 26, px + 26, py + 26], outline=RED, width=6); g.ellipse([px - 7, py - 7, px + 7, py + 7], fill=RED)
    vg = Image.new('L', (WW // 8, HH // 8), 0); ImageDraw.Draw(vg).ellipse([-40, -40, WW // 8 + 40, HH // 8 + 40], fill=255); vg = vg.filter(ImageFilter.GaussianBlur(50)).resize((WW, HH)); im = Image.composite(im, ImageEnhance.Brightness(im).enhance(.35), vg)
    i, g = layer(); f = fit(g, v.get('title', '') or ' ', 'b', 56, 1500); g.rectangle([90, 112, 98, 184], fill=RED); g.text((125, 148), v.get('title', ''), font=f, fill=PAPER, anchor='lm'); g.text((W - 60, H - 92), 'Bản đồ: Natural Earth', font=F('r', 24), fill=DIM, anchor='rm')
    return im, i

# ---------- cảnh ----------
ENC = ['-an', '-r', FPS, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-video_track_timescale', '12288']
GR = "eq=contrast=1.10:gamma=1.16:saturation=0.9,colorbalance=bs=.05:rs=-.02:rh=.03:bh=-.03,vignette=PI/4.6"
def seg_clip(clip, ss, n, out, over=None, fin=False, fout=False):
    d = n / FPS; vf = f"[0:v]scale={W}:{H}:flags=lanczos,unsharp=5:5:0.5,{GR}"
    if fin: vf += ',fade=t=in:st=0:d=0.5'
    if fout: vf += f',fade=t=out:st={d-.4:.3f}:d=0.4'
    c = ['ffmpeg', '-y', '-v', 'error', '-ss', f'{ss:.3f}', '-i', clip]
    if over: # chữ phủ (tên chương / tên phim)
        c += ['-loop', 1, '-framerate', FPS, '-i', over[0]]; e = min(over[1], d - .1)
        vf += f"[v];[1:v]format=rgba,fade=t=in:st=0.3:d=0.6:alpha=1,fade=t=out:st={e-.6:.3f}:d=0.6:alpha=1[o];[v][o]overlay=shortest=0:format=auto"
    run(c + ['-filter_complex', vf + ',tpad=stop_mode=clone:stop_duration=2,noise=alls=3:allf=t,format=yuv420p', '-frames:v', n, *ENC, out])
def seg_card(v, bg, ss, n, out, tmp):
    d = n / FPS; L = card(v, d)
    if isinstance(L, tuple):
        a, b = tmp + '_m.png', tmp + '_t.png'; L[0].resize((2880, 1620), Image.LANCZOS).save(a, compress_level=1); L[1].save(b, compress_level=1)
        run(['ffmpeg', '-y', '-v', 'error', '-i', a, '-loop', 1, '-framerate', FPS, '-i', b, '-filter_complex', f"[0:v]zoompan=z='1+0.14*on/{n}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d={n}:s={W}x{H}:fps={FPS},fade=t=in:st=0:d=0.4[m];[1:v]format=rgba,fade=t=in:st=0.3:d=0.5:alpha=1[t];[m][t]overlay,drawbox=y=0:h=62:color=black:t=fill,drawbox=y=ih-62:h=62:color=black:t=fill,format=yuv420p", '-frames:v', n, *ENC, out]); return
    c = ['ffmpeg', '-y', '-v', 'error', '-ss', f'{ss:.3f}', '-i', bg]; vf = f"[0:v]scale=480:270,gblur=sigma=7,scale={W}:{H}:flags=bicubic,eq=brightness=-0.05:contrast=0.7:saturation=0.45,drawbox=color=0x0a0d12@0.62:t=fill,tpad=stop_mode=clone:stop_duration=12[v0]"
    st = min(1.0, max(.25, (d - 1.8) / max(1, len(L))))
    for q, im in enumerate(L):
        p = f'{tmp}_{q}.png'; bb = im.getbbox() or (0, 0, 2, 2); im.crop(bb).save(p, compress_level=1); c += ['-loop', 1, '-framerate', FPS, '-i', p]
        vf += f";[{q+1}:v]format=rgba,fade=t=in:st={.15+q*st:.2f}:d=0.5:alpha=1[l{q}];[v{q}][l{q}]overlay=x={bb[0]}:y='{bb[1]}+18*max(0,1-(t-{.15+q*st:.2f})/0.7)'[v{q+1}]"
    run(c + ['-filter_complex', vf + f';[v{len(L)}]noise=alls=3:allf=t,drawbox=y=0:h=62:color=black:t=fill,drawbox=y=ih-62:h=62:color=black:t=fill,format=yuv420p', '-frames:v', n, *ENC, out])

BO = {'HC004_B', 'HC006_B', 'HC013_B', 'HC015_B', 'HC024_B', 'BC015_C', 'BC026_C', 'BC027_C', 'BC029_C', 'BC034_B', 'BC035_B', 'DC054_B', 'DC066_B', 'DC075_B'}  # góc cắt đầu nhân vật/đồ vật, lộ mép phim trường hoặc bị che ống kính
def variants(i): return [p for p in (LIB / f'{i}_{x}.mp4' for x in 'ABC') if p.exists() and p.stem not in BO]
def need(S): return sorted({i for c in S['chuong'] for b in c['beats'] for i in b['v'].get('a', [])})
def over_png(p, lines, kind):
    i, g = layer()
    if kind == 'film':
        f = fit(g, lines[0], 'x', 120, 1600, 2); ls = wrap(g, lines[0], f, 1600); y = 540 - (len(ls) - 1) * f.size * .6
        sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle([0, y - 190, W, y + len(ls) * f.size * 1.2 + 90], fill=150); i.putalpha(sh.filter(ImageFilter.GaussianBlur(70))); g = ImageDraw.Draw(i)
        for l in ls: g.text((W / 2, y), l, font=f, fill=PAPER, anchor='mm'); y += f.size * 1.2
        g.rectangle([W / 2 - 70, y - 40, W / 2 + 70, y - 34], fill=RED); g.text((W / 2, y + 10), lines[1], font=F('r', 42), fill=DIM, anchor='mm')
    else:
        f = fit(g, lines[1], 'b', 64, 1300); sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle([-100, 780, 500 + int(g.textlength(lines[1], font=f)), 960], fill=170); i.putalpha(sh.filter(ImageFilter.GaussianBlur(60))); g = ImageDraw.Draw(i)
        g.rectangle([100, 806, 108, 936], fill=RED); g.text((140, 826), lines[0], font=F('r', 34), fill=DIM, anchor='lm'); g.text((140, 894), lines[1], font=f, fill=PAPER, anchor='lm')
    i.save(p, compress_level=1)

def video(K, S):
    B, tot = beats_time(K, S); sd = HERE / 'seg' / K; shutil.rmtree(sd, ignore_errors=True); sd.mkdir(parents=True); rnd = random.Random(K); use = {}; segs = []; lastbg = LIB / 'BC001_A.mp4'
    fr = lambda t: round(t * FPS); endv = tot - TAIL + .6; starts = [0] + [fr(b['start'] - .15) for b in B[1:]] + [fr(endv)]
    def pick(i):
        vs = variants(i); u = use.get(i, 0); use[i] = u + 1; return vs[u % len(vs)], u // len(vs)
    jobs = []
    for x, b in enumerate(B):
        n = starts[x + 1] - starts[x]; v = b['v']; ov = None
        if b['bi'] == 0 and b['ci'] == 1: ov = ('film', [S['ten_phim'], S.get('dong_phu', 'Hồ sơ bí ẩn')], 5.0)
        elif b['bi'] == 0 and b['ci'] > 1: ov = ('ch', [f"CHƯƠNG {b['ci']}", S['chuong'][b['ci']]['ten']], 4.2)
        lastb = x + 1 == len(B) or B[x + 1]['ci'] != b['ci']
        if 'card' in v: jobs.append(('card', v, lastbg, n, None, b['bi'] == 0, lastb)); continue
        ids = v['a']; m = max(len(ids), math.ceil(n / FPS / 7.9)); ids = [ids[q % len(ids)] for q in range(m)] if m > len(ids) else ids
        if m > len(ids): ids = ids * m
        ids = sorted(ids[:m], key=ids.index) if False else ids[:m]; cut = [round(n * q / m) for q in range(m + 1)]
        for q, i in enumerate(ids):
            c, rep = pick(i); lastbg = c; jobs.append(('clip', c, None, cut[q + 1] - cut[q], ov if q == 0 else None, b['bi'] == 0 and q == 0, lastb and q == m - 1))
    # kết: nguồn + ghi chú
    from concurrent.futures import ThreadPoolExecutor
    def do(a):
        z, (ty, c, bg, n, ov, fi, fo) = a; out = sd / f'{z:03d}.mp4'; tmp = str(sd / f'{z:03d}')
        if ty == 'card': seg_card(c, bg, rnd2(z) * .5, n, out, tmp)
        else:
            o = None
            if ov: over_png(tmp + '_o.png', ov[1], ov[0]); o = (tmp + '_o.png', ov[2])
            elif z == 0:
                i, g = layer(); g.text((60, 32), 'Hình ảnh tái dựng minh họa bằng 3D · giọng đọc tạo bằng AI', font=F('r', 30), fill=(225, 222, 214, 190), anchor='lm'); i.save(tmp + '_o.png'); o = (tmp + '_o.png', 6.0)
            seg_clip(c, rnd2(z) * max(0, 7.95 - n / FPS), n, out, o, fi, fo)
        return out
    rr = [rnd.random() for _ in range(len(jobs) + 5)]; rnd2 = lambda z: rr[z]
    with ThreadPoolExecutor(int(os.environ.get('FJ', '3'))) as ex: segs = list(ex.map(do, enumerate(jobs)))
    nend = fr(tot) - starts[-1]; i, g = layer(); i.paste((8, 10, 13, 255), [0, 0, W, H]); g.text((W / 2, 190), 'NGUỒN THAM KHẢO', font=F('b', 46), fill=PAPER, anchor='mm'); y = 290
    for s in S['nguon'][:9]: t = s['ten']; g.text((W / 2, y), t, font=fit(g, t, 'r', 34, 1500), fill=DIM, anchor='mm'); y += 58
    g.text((W / 2, 900), 'Hình ảnh là tái dựng 3D minh họa, không phải tư liệu thật. Giọng đọc tạo bằng AI (VieNeu-TTS).', font=F('r', 30), fill=DIM, anchor='mm'); p = sd / 'end.png'; i.convert('RGB').save(p)
    run(['ffmpeg', '-y', '-v', 'error', '-loop', 1, '-framerate', FPS, '-i', p, '-vf', f'fade=t=in:st=0:d=0.8,fade=t=out:st={nend/FPS-1.2:.2f}:d=1.2,format=yuv420p', '-frames:v', nend, *ENC, sd / 'end.mp4']); segs.append(sd / 'end.mp4')
    (sd / 'l.txt').write_text(''.join(f"file '{p}'\n" for p in segs)); run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', 0, '-i', sd / 'l.txt', '-c', 'copy', sd / 'v.mp4'])
    # âm thanh
    cs = [next(b['start'] for b in B if b['ci'] == c) for c in range(len(S['chuong']))] + [tot]; cs[0] = 0
    ins = ['-i', HERE / 'voice' / K / 'narration.wav']; fcx = [f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={int(LEAD*1000)}|{int(LEAD*1000)},apad=whole_dur={tot:.3f},asplit=2[vo][sc]"]; mus = []; sf = []; k = 1
    for c, ch in enumerate(S['chuong']):
        a, d = cs[c], cs[c + 1] - cs[c]
        for nm, gain, lab, xf in [(ch.get('nhac') or 'NH001', -15, mus, 2.0)] + [(m, -25, sf, 1.5) for m in ch.get('am', [])[:2]]:
            f = AUD / f'{nm}.ogg'
            if not f.exists(): print(K, 'thiếu âm', nm); continue
            a0 = max(0, a - (1 if lab is mus else 0)); dd = min(d + 1.5, tot - a0); ins += ['-stream_loop', -1, '-i', f]
            fcx.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{dd:.2f},asetpts=PTS-STARTPTS,afade=t=in:st=0:d={xf},afade=t=out:st={dd-xf:.2f}:d={xf},volume={gain}dB,adelay={int(a0*1000)}|{int(a0*1000)}[x{k}]"); lab.append(f'[x{k}]'); k += 1
    fcx.append(f"{''.join(mus)}amix=inputs={len(mus)}:normalize=0,apad=whole_dur={tot:.3f}[mm];[mm][sc]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=500[md]")
    fcx.append(f"[vo][md]{''.join(sf)}amix=inputs={2+len(sf)}:normalize=0,atrim=0:{tot:.3f},afade=t=out:st={tot-2.5:.2f}:d=2.5,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    run(['ffmpeg', '-y', '-v', 'error', *ins, '-filter_complex', ';'.join(fcx), '-map', '[a]', '-t', f'{tot:.3f}', '-c:a', 'aac', '-b:a', '160k', sd / 'a.m4a'])
    def sh(m): h, mi, s, ms = map(int, m.groups()); q = round((h * 3600 + mi * 60 + s + ms / 1000 + LEAD) * 1000); return f'{q//3600000:02d}:{q//60000%60:02d}:{q//1000%60:02d},{q%1000:03d}'
    O = HERE / 'out'; (O / f'{K}.srt').write_text(re.sub(r'(\d\d):(\d\d):(\d\d),(\d{3})', sh, (HERE / 'voice' / K / 'captions.srt').read_text()))
    s = S['seo']; run(['ffmpeg', '-y', '-v', 'error', '-i', sd / 'v.mp4', '-i', sd / 'a.m4a', '-i', O / f'{K}.srt', '-map', '0:v', '-map', '1:a', '-map', 2, '-c', 'copy', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=vie', '-metadata', f"title={s['tieu_de']}", '-metadata', 'comment=Giọng đọc tạo bằng AI (VieNeu-TTS); hình tái dựng 3D minh họa', '-movflags', '+faststart', O / f'{K}.mp4'])
    chap = [(cs[c], S['chuong'][c]['ten']) for c in range(len(S['chuong']))]; (O / f'{K}.chapters.json').write_text(json.dumps(chap, ensure_ascii=False)); shutil.rmtree(sd)

def thumb(K, S):
    t = S['thumb']; v = variants(t['asset']); p = HERE / 'out' / f'_{K}.png'; run(['ffmpeg', '-y', '-v', 'error', '-ss', 4, '-i', v[1 if len(v) > 1 and t.get('gan') else 0], '-frames:v', 1, p]); im = Image.open(p).convert('RGB'); b = round(im.height * .062); im = im.crop((round(b * 16 / 9), b, im.width - round(b * 16 / 9), im.height - b)).resize((W, H), Image.LANCZOS); p.unlink()
    if t['asset'][:2] in ('DC', 'PT', 'NV'): # vật thể ở giữa: dời sang phải để chữ không che, mép trái là ảnh soi gương (sẽ bị lớp tối phủ)
        from PIL import ImageOps
        o = 420; j = Image.new('RGB', (W, H)); j.paste(ImageOps.mirror(im.crop((0, 0, o, H))), (0, 0)); j.paste(im, (o, 0)); im = j
    g0 = im.convert('L'); mean = sum(g0.resize((32, 18)).getdata()) / 576; im = ImageEnhance.Brightness(im).enhance(min(1.7, max(.75, 85 / max(mean, 1)))); im = ImageEnhance.Contrast(im).enhance(1.25); im = ImageEnhance.Color(im).enhance(1.15)
    m = Image.linear_gradient('L').rotate(90).resize((W, H)); m = m.point(lambda q: int(q * .85)); im = Image.composite(Image.new('RGB', (W, H), (6, 8, 11)), im, m if m.getpixel((5, 5)) > 100 else m.transpose(Image.FLIP_LEFT_RIGHT)); g = ImageDraw.Draw(im)
    f = None; z = 230; big = t['chu_lon'].upper()
    while z > 90 and (len(wrap(g, big, F('x', z), 1080)) > 3 or len(wrap(g, big, F('x', z), 1080)) * z * 1.27 > 760 or max(g.textlength(l, font=F('x', z)) for l in wrap(g, big, F('x', z), 1080)) > 1080): z -= 6
    f = F('x', z); ls = wrap(g, big, f, 1080); y = 480 - (len(ls) - 1) * z * .635
    for l in ls: g.text((90, y), l, font=f, fill=(250, 246, 236), anchor='lm', stroke_width=5, stroke_fill=(8, 8, 10)); y += z * 1.27
    f2 = fit(g, t['chu_nho'], 'b', 74, 1000); y = min(y + 10, 960); tw = g.textlength(t['chu_nho'], font=f2); g.rectangle([90, y - 58, 90 + tw + 60, y + 58], fill=RED); g.text((120, y), t['chu_nho'], font=f2, fill=(255, 255, 255), anchor='lm')
    im.resize((1280, 720), Image.LANCZOS).save(HERE / 'out' / f'{K}.jpg', quality=90)
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('k'); ap.add_argument('--stage', default='all'); a = ap.parse_args(); S = json.load(open(HERE / f'kichban/{a.k}.json'))
    if a.stage in ('all', 'voice'): voice(a.k, S)
    if a.stage in ('all', 'video'): video(a.k, S); thumb(a.k, S)
    if a.stage == 'thumb': thumb(a.k, S)
    print('XONG', a.k, a.stage)
