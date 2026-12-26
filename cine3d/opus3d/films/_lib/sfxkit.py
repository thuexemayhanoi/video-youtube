# Bộ tiếng động tổng hợp (không bản ghi, không model) + nhạc cụ dân gian tổng hợp. Dùng chung cho mọi phim.
import os, sys, numpy as np
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, f'{LIB}/core/audio')
import sfx
from sfx import SR, add, step, ding, whoosh, creak, thump, click, clack, bp, lp, hp, noise, norm, env_exp, brown
from scipy.signal import fftconvolve, lfilter
rng = np.random.default_rng(7)
def reseed(n):
    global rng; rng = np.random.default_rng(n)
def chirp(f0=3200, d=.12, v=.05):
    t = np.arange(int(d * SR)) / SR; f = f0 * (1 + .35 * np.sin(np.pi * t / d)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.sin(np.pi * t / d) ** 2 * v
def cricket(d=2.0):
    t = np.arange(int(d * SR)) / SR; car = np.sin(2 * np.pi * 4300 * t); am = (np.sin(2 * np.pi * 28 * t) > .2) * (np.sin(2 * np.pi * .9 * t) > -.3)
    return car * am * .03
def crowd(d):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 9)):
        s = int(rng.uniform(0, d - .6) * SR); m = int(rng.uniform(.2, .55) * SR); f = rng.uniform(140, 320)
        tt = np.arange(m) / SR; v = np.sin(2 * np.pi * f * tt * (1 + .08 * np.sin(2 * np.pi * 5 * tt))) * np.sin(np.pi * tt / tt[-1]) ** 2
        x[s:s + m] += bp(v + .3 * rng.standard_normal(m), 200, 2500) * rng.uniform(.01, .03)
    return x
def crackle(d):
    x = lp(brown(d), 300) * .04
    for _ in range(int(d * 14)):
        s = int(rng.uniform(0, d - .02) * SR); m = int(.006 * SR); x[s:s + m] += rng.standard_normal(m) * rng.uniform(.05, .2)
    return x
def splash(v=1.0, d=.55):
    n = noise(d); e = env_exp(d, .09) * (1 - np.exp(-np.arange(len(n)) / (SR * .004))); x = bp(n, 500, 6000) * e
    for j in range(7):
        t = int(rng.uniform(.05, .45) * SR); f = rng.uniform(700, 1600); m = int(.05 * SR)
        if t + m < len(x): tt = np.arange(m) / SR; x[t:t + m] += np.sin(2 * np.pi * f * (1 + 2 * tt) * tt) * np.exp(-tt / .015) * .25
    return norm(x, v)
def cluck():
    out = np.zeros(int(.9 * SR))
    for k in range(4):
        m = int(.07 * SR); tt = np.arange(m) / SR; f = 520 + 60 * k; v = np.sin(2 * np.pi * f * tt + 3 * np.sin(2 * np.pi * 90 * tt)) * np.exp(-tt / .03)
        s = int((.05 + k * .18) * SR); out[s:s + m] += v * .4
    return out
def flutter(d=.8):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 22)): s = int(k / 22 * SR); m = int(.025 * SR); x[s:s + m] += bp(rng.standard_normal(m), 300, 2500) * np.hanning(m) * .3
    return x
def magic():
    x = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1318, 1568, 1976, 2637, 2093]):
        tt = np.arange(int(1.2 * SR)) / SR; s = int(k * .09 * SR); x[s:s + len(tt)] += np.sin(2 * np.pi * f * tt) * np.exp(-tt / .35) * .18
    return x
def snore():
    d = 1.5; x = lp(brown(d), 260) * 1.2; tt = np.arange(len(x)) / SR; e = np.sin(np.pi * np.clip(tt / .9, 0, 1)) ** 2 * (tt < .9)
    buzz = np.sin(2 * np.pi * 70 * tt + 2 * np.sin(2 * np.pi * 9 * tt)) * .3 * e
    return (x * e + buzz) * .5
def laugh(n=5, kid=True):
    x = np.zeros(int(2.2 * SR))
    for v in range(n):
        f0 = rng.uniform(320, 460) if kid else rng.uniform(150, 230); s0 = rng.uniform(0, .25)
        for k in range(6):
            m = int(.11 * SR); tt = np.arange(m) / SR; f = f0 * (1 - .04 * k)
            sy = np.sin(2 * np.pi * f * tt) + .5 * np.sin(4 * np.pi * f * tt) + .3 * rng.standard_normal(m)
            s = int((s0 + k * .17) * SR)
            if s + m < len(x): x[s:s + m] += bp(sy, 300, 3500) * np.sin(np.pi * tt / tt[-1]) ** 2 * .12 * (1 - k * .1)
    return x
def scream():
    d = .7; tt = np.arange(int(d * SR)) / SR; f = 950 + 250 * np.sin(np.pi * tt / d) + 30 * np.sin(2 * np.pi * 7 * tt)
    v = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return bp(v + .2 * rng.standard_normal(len(v)), 500, 4500) * np.sin(np.pi * tt / d) ** .5 * .25
def spit():
    m = int(.09 * SR); tt = np.arange(m) / SR; return bp(rng.standard_normal(m), 1200, 5000) * np.exp(-tt / .02) * .5
def twang():
    d = .5; tt = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * 180 * tt * (1 + .3 * np.exp(-tt / .05))) * np.exp(-tt / .08) * .5 + bp(noise(d), 2000, 6000) * np.exp(-tt / .03) * .4)
def screech():
    d = 1.0; tt = np.arange(int(d * SR)) / SR; f = 1800 - 700 * tt + 120 * np.sin(2 * np.pi * 11 * tt)
    return bp(np.sin(2 * np.pi * np.cumsum(f) / SR) + .4 * rng.standard_normal(len(tt)), 900, 5000) * np.sin(np.pi * tt / d) ** .6 * .3
def thunder():
    d = 3.5; x = lp(brown(d), 400) * 2.2; tt = np.arange(len(x)) / SR; return x * (np.exp(-tt / .9) * (1 - np.exp(-tt / .03))) + bp(noise(d), 800, 4000) * np.exp(-tt / .12) * .5
def clang():
    x = np.zeros(int(1.2 * SR)); tt = np.arange(len(x)) / SR
    for f in (420, 1130, 2210, 3170): x += np.sin(2 * np.pi * f * tt) * np.exp(-tt / (.35 if f < 1000 else .15)) * .15
    return x
def dan():   # đàn nguyệt: vài nốt ngũ cung gảy
    x = np.zeros(int(4.0 * SR)); notes = [392, 440, 523, 587, 659, 587, 523, 440]
    for k, f in enumerate(notes):
        m = int(1.2 * SR); tt = np.arange(m) / SR; v = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(4 * np.pi * f * tt) + .25 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / .45) * (1 - np.exp(-tt / .003))
        s0 = int(k * .42 * SR); x[s0:s0 + m] += v[:max(0, len(x) - s0)][:m] * .14
    return x
def song():
    x = np.zeros(int(1.8 * SR))
    for k in range(7): c = chirp(2800 + 400 * (k % 3), .1, .25); s = int(k * .22 * SR); x[s:s + len(c)] += c
    return x

def tone(f, d, am=None, harm=(1, .5, .25)):
    n = int(d * SR); tt = np.arange(n) / SR; f = np.broadcast_to(np.asarray(f, float), n) if np.ndim(f) == 0 else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(f)), f); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(a * np.sin((k + 1) * ph) for k, a in enumerate(harm)); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .5
    return x * e * (1 if am is None else am(tt)) / sum(harm)
def beast(k):
    r = rng.uniform
    if k in ('trau', 'bo'): return lp(tone([120, 150, 140, 105], 1.3, harm=(1, .8, .6, .5, .3)) + .1 * noise(1.3), 1200) * .45
    if k in ('ho', 'sutu', 'gau', 'gam'): return lp(brown(1.6), 420)[:int(1.6 * SR)] * np.sin(np.pi * np.linspace(0, 1, int(1.6 * SR))) ** .7 * 2.2 + lp(tone([95, 130, 80], 1.6, am=lambda t: .6 + .4 * np.sin(2 * np.pi * 27 * t), harm=(1, .9, .7, .5)), 900) * .4
    if k in ('cho', 'soi'): x = np.zeros(int(.75 * SR)); b = bp(tone([420, 560, 300], .16, harm=(1, .8, .6, .4)) + .5 * noise(.16), 250, 3200) * .5; x[:len(b)] += b; s = int(.32 * SR); x[s:s + len(b)] += b * .9; return x
    if k == 'hu': return tone([330, 520, 560, 540, 360], 2.2, harm=(1, .35, .15)) * .3
    if k in ('ga',): return np.concatenate([tone(f, d, harm=(1, .8, .5, .3)) * .3 for f, d in ((620, .16), (780, .14), (900, .22), ([980, 900, 620], .75))])
    if k in ('gamai', 'vit', 'thiennga'): x = np.zeros(int(.8 * SR)); b = bp(tone([500, 380], .12, harm=(1, .9, .8, .6)) + .3 * noise(.12), 400, 2800) * .4; [x.__setitem__(slice(int(o * SR), int(o * SR) + len(b)), b) for o in (0, .24, .5)]; return x
    if k in ('meo',): return tone([480, 820, 700, 420], .7, harm=(1, .6, .5, .2)) * .3
    if k in ('lon',): return np.concatenate([bp(tone([160, 210, 120], .18, am=lambda t: .5 + .5 * np.sign(np.sin(2 * np.pi * 55 * t)), harm=(1, .9, .8, .7)) + .3 * noise(.18), 120, 1800) * .5, np.zeros(int(.1 * SR)), bp(tone([170, 230, 130], .22, am=lambda t: .5 + .5 * np.sign(np.sin(2 * np.pi * 60 * t)), harm=(1, .9, .8, .7)), 120, 1800) * .5])
    if k in ('de', 'cuu'): return tone([430, 460, 440, 400], .9, am=lambda t: .6 + .4 * np.sin(2 * np.pi * 9 * t), harm=(1, .8, .6, .4)) * .3
    if k in ('ech', 'ca_oc'): return np.concatenate([bp(tone([190, 240], .16, am=lambda t: .5 + .5 * np.sin(2 * np.pi * 42 * t), harm=(1, .9, .7, .5)), 150, 2200) * .6, np.zeros(int(.09 * SR))] * 2)
    if k == 'muoi': return tone([610, 660, 590, 640, 600], 1.6, am=lambda t: .7 + .3 * np.sin(2 * np.pi * 5 * t), harm=(1, .8, .6, .5)) * .12
    if k == 'voi': return bp(tone([420, 700, 760, 640, 420], 1.2, harm=(1, .9, .9, .7, .5)) + .15 * noise(1.2), 300, 4000) * .4
    if k in ('ngua', 'bachma'): return bp(tone([900, 1100, 800, 950, 600, 420], 1.1, am=lambda t: .55 + .45 * np.sin(2 * np.pi * 13 * t), harm=(1, .7, .5)), 300, 4000) * .3
    if k in ('khi',): return np.concatenate([tone([500, 900], .12, harm=(1, .5)) * .3, np.zeros(int(.06 * SR))] * 4)
    if k in ('chuot', 'soc'): return np.concatenate([tone([2600, 3200], .06, harm=(1, .3)) * .14, np.zeros(int(.07 * SR))] * 3)
    if k in ('chim', 'hac', 'qua'): return song() if k == 'chim' else np.concatenate([bp(tone([700, 520], .25, harm=(1, .9, .8, .6)), 400, 3000) * .35, np.zeros(int(.14 * SR))] * 2)
    if k == 'rong': return beast('ho') * 1.1
    if k == 'ran': return hp(noise(1.0), 3500) * np.sin(np.pi * np.linspace(0, 1, int(1.0 * SR))) ** 1.5 * .14
    return None
def baby():
    return np.concatenate([bp(tone([420, 620, 560, 400], .5, harm=(1, .8, .7, .5, .3)), 350, 4000) * .26, np.zeros(int(.16 * SR))] * 3)
def sob():
    x = np.zeros(int(1.5 * SR))
    for o, f in ((0, 330), (.38, 310), (.72, 290)): b = bp(tone([f, f * 1.15, f * .85], .26, harm=(1, .6, .3)) + .25 * noise(.26), 220, 2800) * .13; s = int(o * SR); x[s:s + len(b)] += b
    return x
def gong(): 
    d = 4.5; tt = np.arange(int(d * SR)) / SR; return sum(np.sin(2 * np.pi * f * tt * (1 + .002 * np.sin(2 * np.pi * 3 * tt))) * np.exp(-tt / td) * a for f, a, td in ((98, .5, 2.2), (196, .3, 1.6), (293, .2, 1.2), (437, .14, .8), (611, .08, .5))) * (1 - np.exp(-tt / .01))
def bell():
    d = 3.0; tt = np.arange(int(d * SR)) / SR; return sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / td) * a for f, a, td in ((330, .3, 1.4), (662, .2, 1.0), (930, .15, .7), (1320, .1, .4)))
def trong(): return np.concatenate([thump(.9, 72)[:int(.3 * SR)]])
def coins():
    x = np.zeros(int(.9 * SR))
    for k in range(9): f = rng.uniform(2400, 5200); m = int(.18 * SR); tt = np.arange(m) / SR; s = int(rng.uniform(0, .65) * SR); x[s:s + m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt / .04) * .12
    return x
# ———— nhạc cụ dân gian tổng hợp ————
_pc = {}
def pluck(f, d=2.4, br=.5):
    k = (round(f, 1), d, br)
    if k in _pc: return _pc[k]
    P = SR / f; Pi = int(P); fr = P - Pi; n = int(d * SR); ex = np.zeros(n); r = np.random.default_rng(int(f)); ex[:Pi] = lp(r.uniform(-1, 1, Pi + 64), 2500 + 5000 * br)[:Pi]; g = .5 ** (1 / (f * d * .33)); a = np.zeros(Pi + 3); a[0] = 1; h = br * .5 + .5; a[Pi] = -g * h * (1 - fr); a[Pi + 1] = -g * (h * fr + (1 - h) * (1 - fr)); a[Pi + 2] = -g * (1 - h) * fr
    y = lfilter([1], a, ex); y *= np.minimum(1, np.arange(n)[::-1] / (SR * .1)); y = y / (np.abs(y).max() + 1e-9); _pc[k] = y; return y
def flute(f, d, r):
    n = int(d * SR); tt = np.arange(n) / SR; vb = 1 + .006 * np.sin(2 * np.pi * 5.1 * tt) * np.clip((tt - .25) / .4, 0, 1); sl = 1 - .03 * np.exp(-tt / .05); ph = 2 * np.pi * np.cumsum(f * vb * sl) / SR; e = np.clip(tt / .09, 0, 1) * np.clip((d - tt) / .16, 0, 1)
    return (np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph) + .05 * bp(r.standard_normal(n), f, f * 4)) * e * .5
def bau(f, d, r):   # đàn bầu: gảy + luyến
    n = int(d * SR); tt = np.arange(n) / SR; gl = 2 ** ((r.choice([-2, 2, 0, 3]) / 12) * np.exp(-tt / .12)); vb = 1 + .012 * np.sin(2 * np.pi * 5.6 * tt) * np.clip((tt - .3) / .5, 0, 1); ph = 2 * np.pi * np.cumsum(f * gl * vb) / SR
    return (np.sin(ph) + .35 * np.sin(2 * ph) + .12 * np.sin(3 * ph)) * np.exp(-tt / (d * .45)) * np.clip(tt / .006, 0, 1) * np.clip((d - tt) / .1, 0, 1) * .6
def pad(fs, d, r):
    n = int(d * SR); tt = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * (1 + dt) * tt + r.uniform(0, 6)) / (1 + i * .4) for i, f in enumerate(fs) for dt in (-.0018, .0021)); return x * np.clip(tt / 1.6, 0, 1) * np.clip((d - tt) / 1.6, 0, 1) / len(fs) * .22
def theme(mood, seed, dur=64):
    """nhạc nền ngũ cung nguyên bản, sinh theo hạt giống của phim"""
    r = np.random.default_rng(seed * 101 + hash_s(mood)); N = int((dur + 4) * SR); out = np.zeros((N, 2)); root = 146.83 * 2 ** (r.integers(-3, 4) / 12)
    SC = {'diu': [0, 2, 4, 7, 9], 'buon': [0, 3, 5, 7, 10], 'bian': [0, 3, 5, 7, 10], 'vui': [0, 2, 5, 7, 9]}.get(mood, [0, 2, 4, 7, 9]); bpm = {'diu': 72, 'buon': 58, 'bian': 54, 'vui': 104}.get(mood, 72); bt = 60 / bpm
    nt = lambda i: root * 2 ** ((SC[i % 5] + 12 * (i // 5)) / 12)
    def putx(x, t, g, pan): s = int(t * SR); e = min(N, s + len(x)); out[s:e, 0] += x[:e - s] * g * min(1, 1 - pan); out[s:e, 1] += x[:e - s] * g * min(1, 1 + pan)
    bars = int(dur / (4 * bt)); prog = [[0, 2, 3], [1, 3, 5], [2, 3, 5], [0, 3, 5]]; phr = []
    for p in range(2):
        L, i = [], int(r.integers(5, 9))
        for q in range(2):
            b = 0.0
            while b < 4: l = float(r.choice([.5, 1, 1, 1.5, 2] if mood != 'vui' else [.5, .5, .5, 1, 1])); l = min(l, 4 - b); L.append((q * 4 + b, i, l)); b += l; i = int(np.clip(i + r.choice([-2, -1, -1, 1, 1, 2]), 4, 12))
        phr.append(L)
    lead = {'diu': flute, 'buon': bau, 'bian': bau, 'vui': None}.get(mood)
    for b in range(0, bars):
        t0 = b * 4 * bt; ch = prog[(b // 2) % 4]
        if mood != 'vui' and b % 2 == 0: putx(pad([nt(c) for c in ch] + [root / 2], min(8 * bt + 1.5, dur - t0 + 2), r), t0, .5 if mood != 'bian' else .8, 0)
        ar = [0, 2, 3, 5, 7, 5, 3, 2] if mood != 'bian' else [0, None, None, 3, None, 5, None, None]
        for k, a in enumerate(ar):
            if a is None or r.random() < (.12 if mood != 'buon' else .4): continue
            putx(pluck(nt(ch[0] + a), 2.2, .45), t0 + k * bt / 2 + r.uniform(0, .012), .16 * r.uniform(.75, 1.1), -.25)
        if mood == 'vui':
            for k in (0, 2): putx(thump(.5, 95), t0 + k * bt, .25, .1); putx(click(.5, .4), t0 + (k + 1) * bt, .12, .2)
    for b in range(0, bars - 1, 2):
        if b % 8 == 6 and mood != 'vui' or mood == 'bian' and b % 4: continue
        for o, i, l in phr[(b // 2) % 3 // 2]:
            f = nt(i); t = b * 4 * bt + o * bt; putx(lead(f, l * bt * .98, r) if lead else pluck(f, 1.6, .75), t, .17 if lead is flute else .24 if lead else .3, .15)
    ir = np.random.default_rng(3).standard_normal((int(1.8 * SR), 2)) * np.exp(-np.arange(int(1.8 * SR)) / (SR * .42))[:, None]; wet = np.stack([fftconvolve(out[:, c], ir[:, c])[:N] for c in (0, 1)], 1); wet *= .28 * np.abs(out).max() / (np.abs(wet).max() + 1e-9) * 1.6
    x = out + wet; x = x[:int(dur * SR)]; return (x / (np.abs(x).max() + 1e-9) * .5).astype(np.float32)
def hash_s(s): return sum(ord(c) * (i + 1) for i, c in enumerate(s))

def quango(v=1.0):   # quân cờ gỗ đặt xuống bàn: hai tiếng chạm sát nhau, bàn gỗ ngân ngắn
    n = int(.42 * SR); tt = np.arange(n) / SR; x = np.zeros(n)
    for dt, g in ((0, 1.0), (.021 + rng.uniform(0, .008), .34)):
        s = int(dt * SR); t2 = tt[:n - s]; f = rng.uniform(.97, 1.03)
        x[s:] += g * (sum(a * np.sin(2 * np.pi * fr * f * t2) * np.exp(-t2 / td) for fr, a, td in ((410, .55, .05), (985, .5, .028), (1720, .34, .016), (2890, .2, .008))) + bp(noise((n - s) / SR + .01)[:n - s], 1400, 5200) * np.exp(-t2 / .004) * .7)
    return np.tanh(x * 1.1) * .55 * v
def bantinh(d=1.5):   # gảy bàn tính: hạt gỗ chạy lách cách, càng lúc càng nhanh
    x = np.zeros(int((d + .2) * SR)); t = .02; gap = .13
    while t < d - .05:
        m = int(.06 * SR); tt = np.arange(m) / SR; f = rng.uniform(1900, 3100); s = int(t * SR); y = (np.sin(2 * np.pi * f * tt) * .5 + np.sin(2 * np.pi * f * 1.7 * tt) * .25) * np.exp(-tt / .008) + bp(noise(.07)[:m], 2500, 7000) * np.exp(-tt / .003) * .5; x[s:s + m] += y * rng.uniform(.5, 1) * .3; t += gap * rng.uniform(.6, 1.3); gap = max(.045, gap * .94)
    return x
def ngua(d=1.6):   # vó ngựa phi
    x = np.zeros(int((d + .3) * SR)); t = 0
    while t < d:
        for k in (0, .085, .17): y = thump(.35, 150 + rng.uniform(-20, 20)); s = int((t + k) * SR); y = y[:len(x) - s]; x[s:s + len(y)] += y * rng.uniform(.6, 1)
        t += .39
    return x * .7
