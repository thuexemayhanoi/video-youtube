#!/usr/bin/env python3
"""film.json + voice/ → out/mix.wav (48 kHz stereo) + lips.json. Chạy trong thư mục phim: python ../_lib/mix.py"""
import json, os, sys, subprocess, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfxkit as K; from sfxkit import *
F = json.load(open('film.json')); DUR = F['dur']; N = int(DUR * SR) + SR; f32 = np.float32; K.reseed(F['seed']); rng = K.rng; FPS = 24
buf = lambda: np.zeros((N, 2), f32)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
def put(dst, x, at, g=1.0, pan=0.0):
    if x is None: return
    x = np.asarray(x, f32); s = int(at * SR)
    if s < 0: x = x[-s:]; s = 0
    if s >= N: return
    if x.ndim == 1: x = np.stack([x * g * min(1, 1 - pan), x * g * min(1, 1 + pan)], 1)
    else: x = x * g
    e = min(N, s + len(x)); dst[s:e] += x[:e - s]
# ———— giọng + khẩu hình ————
voice = buf(); duck = np.zeros(int(DUR * 100) + 200); lips = {}; room = np.zeros(int(.09 * SR)); room[0] = 1; room[int(.023 * SR)] = .16; room[int(.041 * SR)] = .1; room[int(.067 * SR)] = .05
def xof(who, t): 
    for k in F['tracks'].get(who, []):
        if k['t0'] - .05 <= t < k['t1']: return k['x']
    return 0
for l in F['lines']:
    w, sr = sf.read(f"voice/{l['id']}.wav"); w = w if w.ndim == 1 else w.mean(1); assert sr == SR
    hop = sr // FPS; n = len(w) // hop; r = np.sqrt((w[:n * hop].reshape(n, hop) ** 2).mean(1)); e = np.convolve(np.clip(r / (np.percentile(r, 95) + 1e-9), 0, 1), [.2, .6, .2], 'same'); lips[l['id']] = [round(float(x), 2) for x in e]
    w = hp(w, 85); w = sfx.compress(w, thr=.3, ratio=3, att=.004, rel=.09); nar = l['who'] == 'N'
    if not nar: w = fftconvolve(w, room)[:len(w)]
    w = norm(w, .8) * (.95 if nar else 1.0) if 'gain' not in l else norm(w, .56) * 10 ** (l['gain'] / 20); put(voice, w, l['at'], 1.0, 0 if nar else float(np.clip(xof(l['who'], l['at']) * .05, -.16, .16))); a, b = int(l['at'] * 100), int((l['at'] + len(w) / SR) * 100); duck[max(0, a - 10):b + 35] = 1
json.dump(lips, open('lips.json', 'w'), separators=(',', ':'))
if '--lips' in sys.argv: sys.exit()
g = np.zeros_like(duck); y = 0.0
for i, d in enumerate(duck): y += (d - y) * (.15 if d > y else .022); g[i] = y
gA = np.interp(np.arange(N) / SR, np.arange(len(g)) / 100, g).astype(f32)
# ———— nhạc theo tâm trạng cảnh ————
MD = os.environ.get('MUSIC', '/home/claude/vy_now/cine3d/music/cine3d'); sh = [-2, -1, 0, 1, 2, -3, 3][F['seed'] % 7]; rate = 2 ** (sh / 12)
N4 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'nhac4')   # 14 bản tự sáng tác (music4.py): ghi thẳng tên bản vào ô tâm trạng
def bed(k):
    x = load(f'{N4}/{k[3:]}.ogg' if k.startswith('n4:') else f'{MD}/{k}.ogg'); L = int(len(x) / rate); i = np.linspace(0, len(x) - 1, L); return np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(f32)
MOOD = {'vui': ['lowpoly', 'th:vui'], 'hai': ['claymation', 'th:vui'], 'diu': ['th:diu', 'stylized'], 'buon': ['th:buon'], 'bian': ['th:bian', 'photoreal'], 'cang': ['photoreal'], 'sang': ['lowpoly', 'celshaded'], 'hung': ['celshaded', 'photoreal']}
LV = {'photoreal': .85, 'lowpoly': .72, 'stylized': .8, 'claymation': .66, 'celshaded': .72, 'th:diu': .95, 'th:buon': 1.0, 'th:bian': 1.0, 'th:vui': .8}; TR = {}; cnt = {}
def track(k):
    if k not in TR: TR[k] = theme(k[3:], F['seed']) if k.startswith('th:') else norm(bed(k), .5).astype(f32)
    return TR[k]
for f4 in sorted(os.listdir(N4)) if os.path.isdir(N4) else []:
    if f4.endswith('.ogg'): MOOD[f4[:-4]] = ['n4:' + f4[:-4]]; LV['n4:' + f4[:-4]] = .8
music = buf(); XF = 1.6
for x in {s['mood'] for s in F['scenes']} - set(MOOD): print(f'THIẾU NHẠC {x}: không thấy assets/nhac4/{x}.ogg, dùng tạm nhạc êm')
for i, s in enumerate(F['scenes']):
    L = MOOD.get(s['mood'], MOOD['diu']); c = cnt.get(s['mood'], F['seed']); cnt[s['mood']] = c + 1; k = L[c % len(L)]; tr = track(k); t0, t1 = s['t0'], s['t1']; n = int((t1 - t0 + XF) * SR); off = int(((c * 23) % 36) * SR) if not k.startswith('th:') else 0; idx = (np.arange(n) + off) % len(tr); kk = np.ones(n, f32); fd = int(.9 * SR)
    for w0 in np.where(np.diff(idx) < 0)[0]: a, b = max(0, w0 - fd), min(n, w0 + fd); kk[a:b] = np.minimum(kk[a:b], np.abs(np.arange(a, b) - w0) / fd * .85 + .15)
    env = np.ones(n, f32); fi = min(int(XF * SR), n // 2); env[:fi] = np.linspace(0, 1, fi); env[-fi:] = np.minimum(env[-fi:], np.linspace(1, 0, fi)); put(music, tr[idx] * (kk * env * LV[k])[:, None], max(0, t0 - XF / 2))
music *= ((1 - .72 * gA) * .92)[:, None]; e = int((DUR - 2.5) * SR); music[e:] *= np.linspace(1, 0, N - e)[:, None] ** .8
# ———— nền theo bối cảnh ————
SET4 = dict(coloa='nui', nhasan='rung', bacthang='nui', lut='bien', vongphu='nui', trangda='dem', dongtien='nui', thiendinh='may', tayho='lang', honmang='hang', samac='cat', batu='cho', nhanhat='lang', daoquy='bien', mecung='hang', hylap='nui', phoau='cho', khieuvu='cung', xuongo='nha', bungca='thuycung', gachvang='lang', vuonla='lang', laubang='tuyet')   # bối cảnh mới dùng nền tiếng của bối cảnh gần giống
amb = buf(); NIGHT = ('night', 'dusk')
for s in F['scenes']:
    t0, t1 = s['t0'], s['t1']; d = t1 - t0 + .5; tk = s['set'].split(); st = SET4.get(tk[0], tk[0]); T = s['time']; ind = st in ('nha', 'nhagiau', 'cung', 'chuatrong', 'hang', 'phongtay', 'lop', 'bep'); water = st in ('bien', 'thuycung') or 'song' in tk or 'ho' in tk; birds = st in ('lang', 'rung', 'nui', 'ruong', 'dem', 'cho', 'gach', 'kho')
    if not ind and st != 'thuycung':
        w = lp(brown(d), 800) * (.045 if st not in ('nui', 'tuyet', 'cat') else .075); put(amb, w, t0, 1, -.2); put(amb, np.roll(w, 5000), t0, .8, .25)
        if birds and T in ('day', 'dawn'):
            for k in range(int(d / 2.6)): put(amb, chirp(2500 + rng.uniform(0, 1400), rng.uniform(.08, .14), .03), t0 + rng.uniform(0, d - .3), 1, rng.uniform(-.6, .6))
        if T in NIGHT and st not in ('tuyet', 'may', 'bien', 'cat'): put(amb, cricket(d) * .5, t0, 1, .3)
    if ind and T in NIGHT: put(amb, cricket(d) * .22, t0, 1, -.4)
    if st == 'bien': w = lp(brown(d), 500) * .085; k = (1 + np.sin(2 * np.pi * np.arange(len(w)) / SR / 6.5)) * .5; put(amb, w * (.4 + .6 * k), t0, 1, .2)
    elif water: put(amb, bp(brown(d), 200, 1200) * .045, t0, 1, .1)
    if st == 'thuycung': put(amb, lp(brown(d), 220) * .07, t0)
    if st == 'hang': put(amb, lp(brown(d), 180) * .05, t0)
    if st == 'bep' or 'bep' in tk: put(amb, crackle(d) * .7, t0, 1, .3)
    if st == 'cung': put(amb, lp(brown(d), 250) * .025, t0)
    if st == 'cho' or 'cho' in tk[1:]: put(amb, crowd(d) * .8, t0, 1, -.2); put(amb, crowd(d) * .7, t0, 1, .25)
for c in F['crowd']:
    if c['n'] >= 3: d = c['t1'] - c['t0']; g0 = {'ngac': 1.4, 'cuoi': 1.3, 'gian': 1.3, 'so': 1.1}.get(c.get('expr'), .8); put(amb, crowd(d) * g0, c['t0'], 1, -.25); put(amb, crowd(d) * g0 * .8, c['t0'], 1, .25)
# ———— tiếng động theo sự kiện ————
fx = buf(); EV = []; ev = lambda t, k, g=1.0, pan=0.0: EV.append((t, k, g, pan)); px = lambda x: float(np.clip(x * .09, -.5, .5))
for i, s in enumerate(F['scenes']):
    if i: ev(s['t0'], 'whoosh', .5)
ev(.25, 'gong' if F['seed'] % 2 else 'trongmo', .5)
for cid, tr in F['tracks'].items():
    c = F['cast'][cid]; an = c['animal']; big = c['type'] in ('trau', 'bo', 'voi', 'ngua', 'bachma', 'ho', 'sutu', 'gau', 'rong'); lastcry = -99
    for k in tr:
        ps = (k.get('pose') or '').split('+'); d = k['t1'] - k['t0']
        if k.get('mv'):
            run = 'chay' in ps; sp = (.24 if run else .42) if not an else (.18 if run else .34); t = k['t0'] + .1
            if c['type'] not in ('ca', 'ran', 'chim', 'muoi', 'rong', 'hac', 'qua', 'ma') and 'bay' not in ps:
                while t < k['t0'] + k['mv']: ev(t, 'step', (.5 if big else .3) * (1.2 if run else 1), px(k['x'])); t += sp
        if an and k['t0'] - lastcry > 7 and (k.get('expr') in ('gian', 'gam', 'dau', 'so', 'vui', 'cuoi') or k.get('mv') or 'gam' in ps): ev(k['t0'] + .3, 'thu:' + c['type'], .5 if not (k.get('expr') in ('gian', 'gam')) else .8, px(k['x'])); lastcry = k['t0']
        m = {'chop': ('chop', .9), 'cuoc': ('chop', 1.1), 'pound': ('pound', .9), 'cay': None, 'cook': ('bep', 3), 'trongdanh': ('drum', .55), 'danh': ('thwack', .6), 'fight': ('clang', .8), 'strike': ('clang', .9), 'danhtrong': ('drum', .55), 'cheo': ('cheo', 1.5), 'play': ('dan', 4.2), 'sweep': ('quet', 1.0), 'giat': ('splash', 1.4), 'quat': None, 'ngu': None}
        for p in ps:
            if m.get(p):
                n, per = m[p]; t = k['t0'] + .3
                while t < k['t1'] - .3: ev(t, n, .45, px(k['x'])); t += per
        if 'khoc' in ps or k.get('expr') == 'khoc':
            t = k['t0'] + .2; q = 0
            while t < k['t1'] - 1.2 and q < 3: ev(t, 'sob', .5, px(k['x'])); t += 4.5; q += 1
        if 'cuoi' in ps: ev(k['t0'] + .1, 'laughK' if c['type'] in ('be', 'begai', 'tbe', 'tbegai') else 'laughA', .35, px(k['x']))
        if k.get('expr') == 'ngu' and d > 2:
            t = k['t0'] + .8; q = 0
            while t < k['t1'] - 1.4 and q < 4: ev(t, 'snore', .3, px(k['x'])); t += 3.2; q += 1
        if 'nam' in ps and not k.get('expr') == 'ngu' and k['t0'] > F['scenes'][k['scene']]['t0'] + .5: ev(k['t0'] + .05, 'thud', .5, px(k['x']))
        if 'nhay' in ps: ev(k['t0'], 'whoosh', .4)
for f in F['fx']:
    k, a, d = f['k'], f['t0'], f['t1'] - f['t0']
    if k in ('mua', 'bao'):
        put(amb, hp(noise(d + .4), 1500) * .042, a, 1, -.2); put(amb, hp(noise(d + .4), 1700) * .042, a, 1, .2)
        if k == 'bao': put(amb, lp(brown(d + .4), 130) * .12, a)
    if k == 'gio': w = bp(brown(d + .3), 250, 1400) * .12; put(amb, w * (.6 + .4 * np.sin(2 * np.pi * np.arange(len(w)) / SR / 3.1)), a)
    if k in ('bao', 'sam'):
        t = .7
        while t < d: ev(a + t + .15, 'thunder', .75); t += 4.6
    if k in ('lua', 'khoiden') and d > .3: put(amb, crackle(d) * 1.8, a, 1, .1)
    q = {'haoquang': [(0, 'magic', .7)], 'lunglinh': [(.1, 'chime', .6), (.8, 'chime', .4)], 'bum': [(0, 'boom', .8), (.1, 'magic', .5)], 'nuocban': [(.05, 'bigsplash', .7)], 'vangroi': [(0, 'coins', .7), (.7, 'coins', .6), (1.5, 'coins', .5)], 'bui': [(.05, 'thud', .7)], 'rung': [(0, 'boom', .8), (.8, 'thud', .6)], 'nhac': [(.2, 'dan', .6)], 'than': [(.05, 'tung', .5)], 'hoi': [(.05, 'hoi', .4)], 'tim': [(.1, 'chime', .4)], 'saobang': [(.2, 'chime', .5)], 'sang': [(0, 'magic', .6)], 'hoachien': [(0, 'gong', .7), (.3, 'whoosh', .7), (.9, 'boom', .55), (1.4, 'boom', .5)], 'binhma': [(.2, 'whoosh', .5), (.5, 'ngua', .5), (2.0, 'ngua', .4)], 'hoamai': [(0, 'boom', 1.0), (.15, 'magic', .5), (.8, 'chime', .35)], 'bomlua': [(0, 'whoosh', .6), (.1, 'magic', .3)], 'buisao': [(.1, 'chime', .5), (.9, 'chime', .4), (1.7, 'chime', .3)], 'khoihuong': [(.1, 'magic', .45), (1.2, 'chime', .3)], 'bongmo': [(0, 'magic', .35)], 'tienchi': [(0, 'magic', .6), (.9, 'gong', .3)], 'domnang': [(0, 'chime', .25)], 'bantinh': [(0, 'bantinh', .5)], 'phaono': [(0, 'boom', 1.2), (.05, 'thunder', .8)]}.get(k, [])
    for dt, n, gg in q: ev(a + dt, n, gg)
for c in F.get('co', []):   # mỗi nước cờ: tiếng quân gỗ chạm bàn đúng lúc hạ quân
    for i in range(max(0, c['k1'] - c['k0'])): ev(c['t0'] + i * c['nhip'] + .8 * 1.15, 'quango', .85)
S1 = {'whoosh': lambda: whoosh(.6, .45), 'step': lambda: step(.3 + .1 * rng.random()), 'splash': lambda: splash(.6, .45), 'bigsplash': lambda: splash(1.0, 1.1), 'magic': magic, 'chime': lambda: ding(.4), 'thud': lambda: thump(.6, 90), 'boom': lambda: thump(.9, 55), 'thunder': thunder, 'clang': clang, 'dan': dan, 'snore': snore, 'laughK': lambda: laugh(3, True), 'laughA': lambda: laugh(4, False), 'chop': lambda: thump(.5, 140), 'pound': lambda: thump(.75, 70), 'drum': lambda: thump(1.0, 62), 'thwack': lambda: click(1.0, .6), 'sob': sob, 'coins': coins, 'gong': gong, 'trongmo': lambda: np.concatenate([trong(), trong() * .8, trong()]), 'quet': lambda: bp(noise(.45), 1500, 6000) * np.hanning(int(.45 * SR)) * .25, 'cheo': lambda: splash(.35, .6), 'bep': lambda: crackle(2.4), 'tung': lambda: ding(.5), 'hoi': lambda: ding(.35), 'bell': bell, 'quango': quango, 'bantinh': bantinh, 'ngua': ngua}
for t, k, gg, pan in sorted(EV):
    x = beast(k[4:]) if k.startswith('thu:') else S1[k]()
    if k.startswith('thu:') and x is not None: x = norm(x, .5)
    put(fx, x, t, gg, pan)
fx *= (1 - .45 * gA)[:, None]; amb *= (1 - .35 * gA)[:, None]
m = voice + music + amb * .9 + fx * .8; m = np.tanh(m * .9) / .9; m = m[:int(DUR * SR)]; pk = float(np.abs(m).max()); m *= min(1, .97 / pk); os.makedirs('out', exist_ok=True); sf.write('out/mix.wav', m.astype(f32), SR, subtype='PCM_24')
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); mask = gA[:len(m)] > .8
print(f"out/mix.wav {len(m)/SR:.1f}s · {len(EV)} tiếng động · khi có lời: giọng {db(voice[:len(m)][mask]):.1f} dB, nhạc {db(music[:len(m)][mask]):.1f}, nền+foley {db((amb+fx)[:len(m)][mask]):.1f} · lúc nghỉ: nhạc {db(music[:len(m)][~mask]):.1f}")
