#!/usr/bin/env python3
"""22 bản nhạc nền tự sáng tác (gói 138) — tổng hợp hoàn toàn bằng toán học, không mẫu thu, không model, không bản quyền của ai khác.
Dùng:  python3 films/_lib/music4.py [ten …] [-o assets/nhac4]      → assets/nhac4/<ten>.ogg (48 kHz stereo, lặp liền mạch)
Trong film.txt: ghi tên bản nhạc vào ô tâm trạng của cảnh, ví dụ  == Cảnh | dongtien | day | thantien
Bản: quevui queem hainghich danbau tranmac cungdinh huyenbi thantien auvui aubuon nhacbatu nhacnhat trunghoa nhachylap nhacando nhacnga nhachan nhacmongco nhacchauphi congchieng nhacnoel amti kydai kydaihung"""
import sys, os, re, subprocess, functools
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 48000; f32 = np.float32; PI = np.pi
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x)
def T(d): return np.arange(int(d * SR)) / SR
def adsr(n, a, r, s=1.0, d=.08):
    e = np.ones(n) * s; A = min(int(a * SR) + 1, n); D = min(int(d * SR), n - A); R = min(int(r * SR) + 1, n); e[:A] = np.linspace(0, 1, A) ** 1.2
    if D > 0: e[A:A + D] = np.linspace(1, s, D)
    e[-R:] *= np.linspace(1, 0, R) ** 1.4; return e
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
nz = lambda n, s: np.random.default_rng(int(s) & 0xffff).standard_normal(n)
# ——— nhạc cụ: hàm(midi, giây, seed) → sóng mono ———
def ks(m, d, seed=0, bright=.5, damp=.996, pick=.17, body=(180, 420, 900), bg=.35):
    f = hz(m); N = SR / f - .5; Ni = int(N); fr = N - Ni; n = int((d + .25) * SR); x = np.zeros(n); e = nz(Ni + 1, seed + m * 7); e = filt(np.concatenate([e, e]), min(.45 * SR, 900 + 9000 * bright * (f / 220) ** .3))[Ni + 1:]; p = max(1, int(Ni * pick)); e = e - np.roll(e, p); x[:Ni + 1] = e / (np.abs(e).max() + 1e-9)
    a = np.zeros(Ni + 3); a[0] = 1; g = damp ** (220 / f * .5 + .5); c = [(1 - fr) * .5, .5, fr * .5]; a[Ni] -= g * c[0]; a[Ni + 1] -= g * c[1]; a[Ni + 2] -= g * c[2]
    y = lfilter([1], a, x); y = y + bg * sum(filt(y, [b * .8, b * 1.25], 'band', 1) for b in body); y *= adsr(n, .001, .22); return y / (np.abs(y).max() + 1e-9)
def nguyet(m, d, s=0): return ks(m, d, s, .45, .9945, .21, (260, 520, 1100), .5)
def tranh(m, d, s=0):
    y = ks(m, max(d, 1.1), s, .8, .9978, .11, (300, 750, 1600), .3); t = np.arange(len(y)) / SR; vib = np.cumsum(1 + .0035 * np.sin(2 * PI * 5.2 * t) * np.clip((t - .22) / .3, 0, 1)); return np.interp(vib, np.arange(len(y)), y)
def koto(m, d, s=0): return ks(m, max(d, 1.2), s, .95, .9972, .08, (240, 620, 1500), .4)
def zheng(m, d, s=0): return tranh(m, d, s + 3)
def oud(m, d, s=0): return ks(m, d, s, .3, .993, .24, (140, 300, 640), .8)
def lute(m, d, s=0): return ks(m, d, s, .5, .9965, .2, (200, 410, 820), .45)
def lyre(m, d, s=0): return ks(m, max(d, .9), s, .6, .9968, .3, (220, 440, 1300), .35)
def harp(m, d, s=0): return ks(m, max(d, 1.5), s, .38, .998, .4, (160, 330, 700), .3)
def shami(m, d, s=0): y = ks(m, d, s, 1.0, .987, .06, (420, 980, 2100), .7); k = min(len(y), 900); y[:k] += .5 * filt(nz(k, s), [500, 3000], 'band') * np.exp(-np.arange(k) / 160); return y
def pizz(m, d, s=0): return ks(m, .5, s, .22, .978, .3, (190, 380, 760), .8)
def bass(m, d, s=0): n = int((d + .15) * SR); t = np.arange(n) / SR; f = hz(m); y = sum(a * np.sin(2 * PI * f * k * t) * np.exp(-t * (1.6 + .9 * k)) for k, a in ((1, 1), (2, .5), (3, .22), (4, .1))); return y * adsr(n, .006, .12)
def bau(m, d, s=0, frm=None, bend=0):
    n = int((d + .5) * SR); t = np.arange(n) / SR; p = np.full(n, float(m)); g = min(.17, d * .35)
    if frm is not None: p += (frm - m) * np.clip(1 - t / g, 0, 1) ** 1.6
    if bend: p += bend * np.exp(-((t - d * .62) / (.09 + d * .05)) ** 2)
    p += .34 * np.sin(2 * PI * 5.4 * t) * np.clip((t - .25) / .4, 0, 1) * np.clip(1.3 - t / (d + .5), .3, 1); ph = 2 * PI * np.cumsum(hz(p)) / SR
    y = sum(a * np.sin(k * ph) * np.exp(-t * (.75 + .38 * k)) for k, a in ((1, 1), (2, .42), (3, .3), (4, .12), (5, .1), (6, .05))); k = min(n, 700); y[:k] += .1 * nz(k, s) * np.exp(-np.arange(k) / 90); return y * adsr(n, .004, .35)
def wind(m, d, s, harm, breath, vr, vd, att, grace=0, bp=(1500, 6000)):
    n = int((d + .06) * SR); t = np.arange(n) / SR; p = np.full(n, float(m)) - .35 * np.exp(-t / .03)
    if grace: p += grace * (t < .055)
    p += vd * np.sin(2 * PI * vr * t + s) * np.clip((t - .18) / .35, 0, 1); ph = 2 * PI * np.cumsum(hz(p)) / SR; e = adsr(n, att, min(.09, d * .4), .86, .12); y = sum(a * np.sin(k * ph + k) for k, a in enumerate(harm, 1)); br = filt(nz(n, s + m), bp, 'band', 1); return (y / sum(harm) + breath * br * (1 + 1.8 * np.exp(-t / .035))) * e * (1 + .1 * np.sin(2 * PI * vr * t + s) * np.clip((t - .18) / .35, 0, 1))
def sao(m, d, s=0, gr=0): return wind(m, d, s, [1, .34, .16, .05, .03], .05, 5.4, .2, .035, gr)
def dizi(m, d, s=0, gr=0): return wind(m, d, s, [1, .5, .42, .22, .2, .12, .1], .04, 5.8, .18, .02, gr, (3000, 9000))
def shaku(m, d, s=0, gr=0): return wind(m, d, s, [1, .22, .22, .04, .03], .13, 4.2, .34, .08, gr, (900, 4500))
def ney(m, d, s=0, gr=0): return wind(m, d, s, [1, .45, .2, .12, .05], .12, 4.8, .22, .06, gr, (1200, 5000))
def reed(m, d, s=0, gr=0): return filt(wind(m, d, s, [.5, .8, 1, .85, .62, .5, .36, .26, .18, .12], .015, 5.6, .16, .018, gr), [260, 5200], 'band', 1)
def bow(m, d, s=0, frm=None, cut=3600, vd=.24):
    n = int((d + .1) * SR); t = np.arange(n) / SR; p = np.full(n, float(m))
    if frm is not None: p += (frm - m) * np.clip(1 - t / min(.12, d * .3), 0, 1) ** 2
    p += vd * np.sin(2 * PI * 5.6 * t + s) * np.clip((t - .14) / .3, 0, 1); ph = np.cumsum(hz(p)) / SR; K = int(min(26, 9000 / hz(m))); y = sum(np.sin(2 * PI * k * ph) / k ** 1.05 for k in range(1, K + 1)); y = y + .5 * filt(y, [450, 750], 'band', 1) + .8 * filt(y, [1100, 1700], 'band', 1) + .02 * nz(n, s); return filt(y, cut) * adsr(n, .055, .09, .9, .1) * .5
def nhi(m, d, s=0, frm=None): return bow(m, d, s, frm, 3000, .3)
def viol(m, d, s=0, frm=None): return bow(m, d, s, frm, 4600, .22)
@functools.lru_cache(400)
def _pad(m, d, cut, att):
    n = int((d + .7) * SR); t = np.arange(n) / SR; o = np.zeros((n, 2)); K = int(min(14, 5000 / hz(m)))
    for i, dt in enumerate((-.11, -.05, .04, .1, .0)):
        ph = hz(m + dt + .03 * np.sin(2 * PI * (.7 + .13 * i) * t + i)); ph = np.cumsum(ph) / SR + i * .37; y = sum(np.sin(2 * PI * k * ph) / k ** 1.25 for k in range(1, K + 1)); pn = i / 4; o[:, 0] += y * (1 - pn * .7); o[:, 1] += y * (.3 + pn * .7)
    return np.stack([filt(o[:, c], cut) for c in (0, 1)], 1) * adsr(n, att, .7)[:, None] * .2
def pad(m, d, s=0): return _pad(m, round(d, 3), 1500, .5)
def stac(m, d, s=0): return _pad(m, .16, 2600, .015)
def choir(m, d, s=0):
    n = int((d + .8) * SR); t = np.arange(n) / SR; o = np.zeros((n, 2)); K = int(min(18, 4500 / hz(m)))
    for i in range(4):
        ph = np.cumsum(hz(m + .07 * (i - 1.5) + .12 * np.sin(2 * PI * (4.7 + .3 * i) * t + i * 2) * np.clip(t - .3, 0, 1))) / SR + i * .3; y = sum(np.sin(2 * PI * k * ph) / k for k in range(1, K + 1)); v = .25 * filt(y, 500) + filt(y, [620, 900], 'band', 1) + .6 * filt(y, [1000, 1400], 'band', 1) + .2 * filt(y, [2400, 3200], 'band', 1); pn = i / 3; o[:, 0] += v * (1 - pn * .7); o[:, 1] += v * (.3 + pn * .7)
    return o * adsr(n, .45, .8)[:, None] * .22
def horn(m, d, s=0):
    n = int((d + .15) * SR); t = np.arange(n) / SR; e = adsr(n, .05, .14, .8, .15); ph = np.cumsum(hz(m - .25 * np.exp(-t / .03))) / SR; K = int(min(16, 5000 / hz(m))); return sum(np.sin(2 * PI * k * ph) * e ** (1 + .28 * k) / k ** .75 for k in range(1, K + 1)) * .42
def bell(m, d, s=0, parts=((1, 1, 3), (2.76, .5, 5), (5.4, .22, 9), (8.9, .08, 14))): n = int(2.2 * SR); t = np.arange(n) / SR; f = hz(m); return sum(a * np.sin(2 * PI * f * r * t) * np.exp(-t * k) for r, a, k in parts if f * r < 18000) * adsr(n, .001, .3)
def celesta(m, d, s=0): return bell(m, d, s, ((1, 1, 2.6), (2, .12, 4), (4.0, .35, 8), (10.1, .05, 20)))
def chuong(m, d, s=0): return bell(m, d, s, ((.5, .4, 1.1), (1, 1, 1.4), (1.19, .5, 1.8), (1.5, .3, 2.2), (2, .5, 2.4), (2.74, .3, 3.6), (4.1, .15, 6)))
def marimba(m, d, s=0): n = int(.7 * SR); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * PI * f * t) * np.exp(-t * 7) + .35 * np.sin(2 * PI * f * 3.93 * t) * np.exp(-t * 22) + .12 * np.sin(2 * PI * f * 9.6 * t) * np.exp(-t * 50)) * adsr(n, .001, .1)
def trung(m, d, s=0): y = marimba(m, d, s); k = 1400; y[:k] += .16 * filt(nz(k, s), [900, 4000], 'band', 1) * np.exp(-np.arange(k) / 200); return y
def accord(m, d, s=0):
    n = int((d + .05) * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for dt in (-.06, .07): ph = hz(m + dt) * t; y += sum(np.sin(2 * PI * k * ph) * a for k, a in enumerate((1, .6, .7, .35, .4, .2, .2, .1), 1))
    return filt(y, 4200) * adsr(n, .025, .06, .85, .1) * .16
def fagot(m, d, s=0): return filt(wind(m, min(d, .8), s, [.7, 1, .8, .7, .35, .25, .15, .1], .01, 5, .08, .015), 2300)
# ——— gõ ———
def drum(f, dec, sweep=.6, noise=.2, nf=(200, 2500), d=1.2, s=1): n = int(d * SR); t = np.arange(n) / SR; ph = 2 * PI * np.cumsum(f * (1 + sweep * np.exp(-t * 28))) / SR; y = np.sin(ph) * np.exp(-t * dec) + .35 * np.sin(1.59 * ph) * np.exp(-t * dec * 1.8); return y + noise * filt(nz(n, s), nf, 'band', 1) * np.exp(-t * 45)
PERC = {'dai': lambda s: drum(62, 4.2, .7, .35, (120, 1500), 1.6, s), 'chau': lambda s: drum(92, 6, .5, .4, (200, 2600), 1.1, s), 'com': lambda s: drum(175, 11, .35, .3, (400, 3500), .6, s), 'comcao': lambda s: drum(260, 16, .25, .45, (900, 5000), .45, s), 'tangsau': lambda s: np.tanh(drum(1050, 60, .1, .9, (1500, 7000), .2, s)),
        'mo': lambda s: bell(79, 0, 0, ((1, 1, 32), (2.4, .4, 60)))[:12000] * .9, 'mocao': lambda s: bell(86, 0, 0, ((1, 1, 38), (2.4, .4, 70)))[:12000] * .8, 'senh': lambda s: filt(nz(5000, s), [3500, 11000], 'band', 1) * np.exp(-np.arange(5000) / 420) * .9, 'lac': lambda s: filt(nz(9000, s), [6000, 14000], 'band', 1) * np.exp(-np.arange(9000) / 1700) * .45,
        'chum': lambda s: filt(nz(int(1.6 * SR), s), [3500, 15000], 'band', 1) * np.exp(-T(1.6) * 3.2) * .5 + bell(88, 0)[:int(1.6 * SR)] * .05, 'cong': lambda s: sum(a * np.sin(2 * PI * f * T(4) + i) * np.exp(-T(4) * k) for i, (f, a, k) in enumerate(((98, 1, .8), (147, .6, 1.1), (196.7, .5, 1.3), (263, .35, 1.7), (331, .25, 2.2), (512, .14, 3)))) * np.minimum(1, T(4) / .012) * .5,
        'dum': lambda s: drum(98, 9, .45, .15, (200, 1500), .7, s), 'tek': lambda s: np.tanh(1.4 * drum(620, 38, .1, .9, (1800, 7500), .25, s)) * .8, 'ka': lambda s: np.tanh(drum(480, 45, .1, .8, (1200, 6000), .2, s)) * .5, 'tam': lambda s: filt(nz(9000, s), [4500, 13000], 'band', 1) * (np.exp(-np.arange(9000) / 1500) + .6 * np.exp(-((np.arange(9000) - 1100) / 500) ** 2)) * .5, 'giot': lambda s: np.sin(2 * PI * np.cumsum(700 + 900 * np.minimum(1, T(.35) / .05)) / SR) * np.exp(-T(.35) * 17) * .7}
PCH = {}
# ——— bộ trộn ———
DYN = {'nhacando': [.65, .8, .95, .7, .9, 1, .8, 1], 'nhacnga': [.65, .75, .9, 1, .7, .9, 1, 1], 'nhachan': [.7, .8, 1, .9, .8, .95, 1, .85], 'nhacmongco': [.6, .85, 1, .75, 1, 1, .9, .7], 'nhacchauphi': [.6, .85, 1, 1, .65, .95, 1, 1], 'congchieng': [.6, .8, .9, 1, 1, .75, 1, .9], 'nhacnoel': [.65, .8, .9, 1, .8, 1, 1, .95], 'tranmac': [.4, .7, 1, 1, .85, .4, .75, 1, 1.05, .7], 'auvui': [.55, .75, .95, 1, .5, .75, 1, 1], 'quevui': [.7, .85, 1, 1, .65, .85, 1, .95], 'hainghich': [.7, .8, 1, .9, .7, .9, 1, 1], 'cungdinh': [.6, .8, 1, .8, 1, .9], 'nhacbatu': [.65, .8, 1, .7, .9, .75, 1, 1], 'trunghoa': [.7, .8, 1, .8, .75, .9, 1, 1], 'nhachylap': [.65, .8, .95, .75, 1, 1, .85, .6]}
BALANCE = {'quevui': dict(bass=.6, com=.8, senh=3, mo=2.2, comcao=1.2), 'queem': dict(pad=.8, tranh=1.25), 'hainghich': dict(fagot=1.35, sao=1.3, senh=2.5, mo=1.2), 'danbau': dict(tranh=1.5), 'tranmac': dict(dai=.45, bass=.5, stac=1.5, chau=.8, tangsau=2.6, choir=1.3), 'cungdinh': dict(dai=.5, bass=.6, reed=1.5, tranh=1.3, senh=2.6, nhi=.8), 'huyenbi': dict(bass=.6, dai=.7, celesta=1.3, giot=1.3),
           'thantien': dict(bass=.8, celesta=.9), 'auvui': dict(bass=.5, dum=.6, accord=1.4, tam=1.7, sao=1.2), 'aubuon': dict(bass=.8), 'nhacbatu': dict(dum=.6, ney=1.3, tam=2, ka=2), 'nhacnhat': dict(dai=.7, koto=1.5, shami=1.8, mo=1.6), 'trunghoa': dict(bass=.55, zheng=1.5, chau=.7, mo=1.6, lac=3, dizi=1.2), 'nhachylap': dict(bass=.5, dum=.6, reed=1.3, lyre=1.2, tam=2)}
class Song:
    def __init__(s, bpm, beats, seed, rev=1.8, wet=.24, swing=0): s.q = 60 / bpm; s.L = beats * s.q; s.n = int((s.L + 7) * SR); s.dry = np.zeros((s.n, 2), np.float64); s.send = np.zeros((s.n, 2), np.float64); s.rng = np.random.default_rng(seed); s.rev, s.wet, s.swing, s.seed = rev, wet, swing, seed; s.c = {}; s.E = {}; s.dyn = DYN.get(sys._getframe(1).f_code.co_name); s.bal = BALANCE.get(sys._getframe(1).f_code.co_name, {})
    def put(s, y, t, g, pan=0, send=1.0):
        i = int(t * SR)
        if i < 0: y = y[-i:]; i = 0
        y = y[:s.n - i]
        if y.ndim == 1: a = (pan + 1) * PI / 4; y = np.stack([y * np.cos(a), y * np.sin(a)], 1) * 1.2
        s.dry[i:i + len(y)] += y * g; s.send[i:i + len(y)] += y * g * send
    def tm(s, b): f = b % 1; return (b + (s.swing * .5 if .4 < f < .6 else 0)) * s.q
    def note(s, ins, m, b, d, g=.3, pan=0, send=1.0, hum=.006, **kw):
        g *= s.bal.get(ins.__name__, 1)
        if kw: y = ins(m, d * s.q, int(s.rng.integers(9)), **kw)
        else:
            k = (ins.__name__, m, round(d * s.q, 3), int(s.rng.integers(3)))
            if k not in s.c: s.c[k] = ins(m, d * s.q, k[3])
            y = s.c[k]
        s.log(ins.__name__, y, g)
        s.put(y, max(0, s.tm(b) + s.rng.normal(0, hum)), g * (1 + s.rng.normal(0, .07)), pan, send)
    def log(s, n, y, g):   # năng lượng nghe được (bỏ dưới 150 Hz) của từng nhạc cụ, để cân bản phối: BAL=1 python3 music4.py …
        if 'BAL' in os.environ: s.E[n] = s.E.get(n, 0) + (filt(y if y.ndim == 1 else y[:, 0], 150, 'high') ** 2).sum() * g * g
    def hit(s, p, b, g=.4, pan=0, send=.7):
        k = (p, int(s.rng.integers(3))); g *= s.bal.get(p, 1)
        if k not in PCH: PCH[k] = PERC[p](k[1] + 1)
        s.log('·' + p, PCH[k], g)
        s.put(PCH[k], max(0, s.tm(b) + s.rng.normal(0, .004)), g * (1 + s.rng.normal(0, .09)), pan, send)
    def pat(s, p, txt, b0, bars, step=.5, g=.4, pan=0):
        """mẫu gõ: X mạnh, x vừa, o nhẹ, . nghỉ"""
        t = txt.replace(' ', '')
        for r in range(bars):
            for i, c in enumerate(t):
                if c != '.': s.hit(p, b0 + (r * len(t) + i) * step, g * {'X': 1, 'x': .68, 'o': .4}[c], pan)
    def out(s, lufs=-20):
        n = int(s.rev * SR * 1.4); r = np.random.default_rng(s.seed + 99); t = np.arange(n) / SR; ir = np.stack([filt(filt(r.standard_normal(n) * np.exp(-t * 6.9 / s.rev), 5200, 'low', 1), 180, 'high', 1) for _ in (0, 1)], 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0)); w = np.stack([fftconvolve(s.send[:, c], ir[:, c])[:s.n] for c in (0, 1)], 1); x = s.dry + w * s.wet * 1.6
        if s.dyn: k = len(s.dyn); c = (np.arange(k) + .5) / k * s.L; c = np.concatenate([[c[-1] - s.L], c, [c[0] + s.L]]); v = [s.dyn[-1], *s.dyn, s.dyn[0]]; x = x * np.interp((np.arange(s.n) / SR) % s.L, c, v)[:, None]   # dáng to nhỏ theo từng đoạn, khép vòng
        m = int(s.L * SR); y = x[:m].copy(); tl = x[m:]; y[:len(tl)] += tl; y = np.stack([filt(y[:, c], 32, 'high') for c in (0, 1)], 1); pk = np.percentile(np.abs(y), 99.9); y = np.tanh(y / pk * .5) / .5; s.E and print('  ', ' '.join(f'{k} {10 * np.log10(v / sum(s.E.values())):.0f}' for k, v in sorted(s.E.items(), key=lambda q: -q[1]))); return (y / np.abs(y).max() * .82).astype(f32)
def mel(txt, scale, root):
    """'5 6_ 1'_ 2':2 -' → [(midi, phách, dài)]: bậc 1..n của thang âm, ' lên quãng tám, , xuống, _ nửa phách, = một phần tư, :k dài k phách, - nghỉ, # và b biến âm"""
    o, b = [], 0.0
    for w in txt.replace('|', ' ').split():
        q = re.fullmatch(r"(-|\d)([#b]?)([',]*)(_|=|\.|:[\d.]+)?", re.sub(r"([',]+)([#b])", r"\2\1", w)); assert q, w; d = {'_': .5, '=': .25, '.': 1.5, None: 1}.get(q[4]) or float(q[4][1:])
        if q[1] != '-': i = int(q[1]) - 1; o.append((root + scale[i % len(scale)] + 12 * (i // len(scale)) + 12 * q[3].count("'") - 12 * q[3].count(',') + {'#': 1, 'b': -1, '': 0}[q[2]], b, d))
        b += d
    return o, b
def line(s, ins, txt, scale, root, b0, g=.3, pan=0, leg=.96, slide=0, grace=0, up=0, send=1.0):
    pan *= .55; N, L = mel(txt, scale, root); pv = None
    for i, (m, b, d) in enumerate(N):
        kw = {}
        if slide and pv is not None and abs(pv - m) <= 5 and i % 2 == 0: kw['frm'] = pv + up
        if grace and d >= 1 and i % 3 == 0: kw['gr'] = grace
        s.note(ins, m + up, b0 + b, d * leg, g * (1.1 if b % 4 == 0 else 1), pan, send, **kw); pv = m
    return L
def arp(s, ins, chords, b0, per, pat, step, g=.2, pan=0, d=1.0):
    for i, c in enumerate(chords):
        for j in range(int(per / step)): k = pat[j % len(pat)]; k is None or s.note(ins, c[k % len(c)] + 12 * (k // len(c)), b0 + i * per + j * step, d, g * (1.15 if j == 0 else .9), pan)
def chd(s, ins, chords, b0, per, g=.12, pan=0):
    for i, c in enumerate(chords):
        for m in c: s.note(ins, m, b0 + i * per, per * .97, g, pan, hum=.0)
def fit(txt, scale, root, deft, pool, per):
    """hoà âm theo giai điệu: mỗi ô nhịp chọn hợp âm hợp nhất với nốt đang hát (ưu tiên hợp âm định sẵn)"""
    N, _ = mel(txt, scale, root); o = []
    for k, c0 in enumerate(deft):
        def sc(c):
            v = .8 if c is c0 else 0
            for m, b, d in N:
                w = max(0, min(b + d, (k + 1) * per) - max(b, k * per)) * (1.5 if abs(b - k * per) < .1 else 1); q = min(min((m - x) % 12, (x - m) % 12) for x in c); v += w * (1 if q == 0 else -1.3 if q == 1 else 0)
            return v
        o.append(max([c0] + pool, key=sc))
    return o
BAC = [0, 2, 5, 7, 9]; NAM = [0, 3, 5, 7, 10]; CUNG = [0, 2, 4, 7, 9]; MAJ = [0, 2, 4, 5, 7, 9, 11]; MIN = [0, 2, 3, 5, 7, 8, 10]; HAR = [0, 2, 3, 5, 7, 8, 11]; HIJ = [0, 1, 4, 5, 7, 8, 10]; MIYA = [0, 1, 5, 7, 8]; PHR = [0, 1, 3, 5, 7, 8, 10]; LYD = [0, 2, 4, 6, 7, 9, 11]
# ═══════════ 14 bản ═══════════
def quevui():
    s = Song(112, 128, 1, 1.3, .2); R = 62; A = "5_ 6_ 1'_ 6_ 5 4_ 5_ | 6_ 5_ 4_ 2_ 1 2 | 4_ 5_ 6_ 1'_ 2' 1'_ 6_ | 5_ 6_ 4_ 5_ 2:2"; A = A.replace('4', '3').replace('5', '4').replace('6', '5')
    A2 = "4_ 5_ 1'_ 5_ 4 3_ 4_ | 5_ 4_ 3_ 2_ 1 2 | 3_ 4_ 5_ 1'_ 2' 1'_ 5_ | 4_ 3_ 2_ 3_ 1:2"; B = "1' 1'_ 2'_ 3' 2'_ 1'_ | 5 5_ 1'_ 4:2 | 3_ 4_ 5_ 4_ 3 2 | 1_ 2_ 3_ 5_ 4:2"; B2 = "1' 1'_ 2'_ 3' 2'_ 1'_ | 5_ 1'_ 5_ 4_ 3:2 | 2_ 3_ 4_ 5_ 1' 5_ 4_ | 3_ 4_ 2_ 3_ 1:2"
    bs = [38, 38, 43, 45]; form = [A, A2, B, B2, A, A2, B, B2]
    for i, m in enumerate(form):
        b = i * 16; line(s, sao if i % 4 < 3 else nguyet, m, BAC, R + 12, b, .3 if i % 4 < 3 else .42, -.15, grace=2 if i % 4 < 3 else 0)
        if i >= 2: line(s, nguyet, m, BAC, R, b, .3, .3, .8)
        for k in range(4): ro = bs[k]; s.note(bass, ro, b + k * 4, 1.4, .42); s.note(bass, ro + 7, b + k * 4 + 2, 1.2, .3); arp(s, trung, [[ro + 24, ro + 31, ro + 36]], b + k * 4, 4, [0, 1, 2, 1, 0, 2, 1, 2], .5, .16, .45)
        if i == 4: continue   # nghỉ trống một câu cho thoáng
        s.pat('com', 'X..x X.o.', b, 4, .5, .4, -.2); s.pat('comcao', '..x...xx', b, 4, .5, .26, -.1); s.pat('senh', 'o.x.o.x.', b, 4, .5, .16, .5); s.pat('mo', '...x...x', b, 4, .5, .1, .3)
    return s.out()
def queem():
    s = Song(70, 80, 2, 2.4, .32); R = 60; M = ["3:2 5 6 | 1':3 6 | 5 6_ 5_ 3 2 | 1:4", "2:2 3 5 | 6:3 5 | 3 5_ 3_ 2 1 | 2:4", "3:2 5 6 | 1':2 2' 1' | 6 1'_ 6_ 5 3 | 5:4", "6:2 5 3 | 2:3 3 | 5 3_ 2_ 1 6, | 1:4"]; M = [m.replace("6", "9").replace("5", "4").replace("9", "5") for m in M]
    C = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 53, 60, 69], [43, 55, 62, 67], [50, 57, 62, 69], [45, 52, 60, 64], [41, 53, 60, 65], [43, 55, 62, 67]]
    for i in range(5):
        b = i * 16; ch = C[(i % 2) * 4:(i % 2) * 4 + 4]; ch = fit(M[i - 1], CUNG, R, ch, C, 4) if i else ch; arp(s, tranh, ch, b, 4, [0, 1, 2, 3, 4, 3, 2, 1], .5, .17, .3, 1.6); chd(s, pad, [c[1:] for c in ch], b, 4, .16)
        for k, c in enumerate(ch): s.note(bass, c[0] - 12 if c[0] > 44 else c[0], b + k * 4, 3, .24)
        if i: line(s, sao, M[i - 1], CUNG, R + 12, b, .26, -.12, .98, grace=2)
        else: line(s, tranh, "1' 2' 3' 4' | 5':4 | 4' 3' 2' 1' | 5:4", CUNG, R + 12, b, .2, .3)
    return s.out()
def hainghich():
    s = Song(126, 128, 3, .9, .14, .34); R = 60; A = "1_ -_ 3_ -_ 5_ 4#_ 5 | 3_ -_ 1_ -_ 6,_ 5,#_ 6, | 2_ -_ 4_ -_ 6_ 5#_ 6 | 5_ 4_ 3_ 2_ 1_ -_ 1_ -_"; B = "6_ 6_ -_ 6_ 5 3 | 4_ 4_ -_ 4_ 3 1 | 2_ 3_ 4_ 4#_ 5 7 | 1'_ -_ 5_ -_ 1 -"
    H = [[48, 55], [45, 52], [50, 57], [43, 50]]; HB = [[41, 48], [48, 55], [43, 50], [48, 43]]
    for i in range(8):
        b = i * 16; m, h = (A, H) if i % 4 != 2 else (B, HB); ins = [pizz, fagot, marimba, pizz, fagot, marimba, sao, pizz][i]; line(s, ins, m, MAJ, R + {pizz: 0, fagot: -12, marimba: 12, sao: 12}[ins], b, {pizz: .5, fagot: .3, marimba: .38, sao: .22}[ins], -.2, .6)
        if i > 3: line(s, pizz, m, MAJ, R + 12, b, .2, .3, .6)
        for k, (x, y) in enumerate(h):
            for j in range(4): s.note(pizz, (x if j % 2 == 0 else y) - 12, b + k * 4 + j, .4, .5); s.note(pizz, x + 16 - (1 if k in (1, 2) and h is H else 0), b + k * 4 + j + .5, .3, .16, .35); s.note(pizz, x + 19, b + k * 4 + j + .5, .3, .16, .35)
        s.pat('mo', 'x...x.x.', b, 4, .5, .2, .3); s.pat('mocao', '..x....x', b, 4, .5, .17, .4); s.pat('senh', '..o...o.', b, 4, .5, .14, -.4)
        s.hit('tek', b + 15, .3); s.hit('comcao', b + 15.5, .34)
    return s.out()
def danbau():
    s = Song(54, 64, 4, 3.0, .36); R = 57; M = ["1:2 3 4 | 5:3 4_ 3_ | 4:2 3 1 | 5,:4", "1 3 4 5 | 1':3 5_ 4_ | 5 4_ 3_ 4 3_ 1_ | 1:4", "5:2 1' 2'b | 1':2 5:2 | 4 5_ 4_ 3 1 | 3:4", "4:2 3 1 | 5,:2 1:2 | 3 4_ 3_ 1 5, | 1:4"]; M = [m.replace("2'b", "2'") for m in M]; C = [[45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [40, 52, 55, 59]]
    for i in range(4):
        N, _ = mel(M[i], NAM, R + 12); pv = None
        for j, (m, b, d) in enumerate(N): s.note(bau, m, i * 16 + b, d * .98, .42, -.08, 1.1, frm=pv if pv is not None and abs(pv - m) < 6 else m - 2, bend=(2 if d >= 2 else 0)); pv = m
        chd(s, pad, [c[1:] for c in C], i * 16, 4, .15); arp(s, tranh, C, i * 16, 4, [0, None, 1, None, 2, 3, None, 2], .5, .11, .4, 1.8)
        for k, c in enumerate(C): s.note(bass, c[0] - (12 if c[0] > 43 else 0), i * 16 + k * 4, 3.4, .2)
        if i in (1, 3): line(s, nhi, ["1:4 | 5,:4 | 4,:4 | 5,:4", "", "", "3:4 | 5:4 | 4:4 | 1:4"][i] or "1:4 | 5,:4 | 3,:4 | 5,:4", NAM, R, i * 16, .13, .3, .98)
    return s.out()
def tranmac():
    s = Song(138, 160, 5, 1.7, .22); R = 50; C = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 55, 58, 62], [45, 52, 57, 61]]
    A = "1:2 5:2 | 6:3 5 | 4:2 3 2 | 5:4"; B = "1':2 7_ 6_ 5 | 6:2 4:2 | 5 4_ 3_ 2 7, | 1:4"
    PL = C + [[41, 53, 57, 60], [43, 50, 58, 62], [48, 55, 60, 64]]
    for i in range(10):
        b = i * 16; f = i > 0; H = fit(A if i % 4 in (1, 2) else B, HAR if i % 4 in (3, 0) else MIN, R, C, PL, 4) if f and i != 5 else C
        for k, c in enumerate(H):
            for j in range(16):
                if i != 5: s.note(stac, c[[0, 2, 1, 2, 0, 3, 1, 2][j % 8]], b + k * 4 + j * .25 * 1, .2, .26 if j % 4 == 0 else .17)
            s.note(bass, c[0] - 12, b + k * 4, 1.8, .5); s.note(bass, c[0] - 12, b + k * 4 + 2.5, 1, .4)
        s.pat('dai', 'X..x..X.x.X.xxXx' if i % 2 else 'X.....X...X...x.', b, 4, .25, .62); s.pat('chau', '....x..x....x.xx', b, 4, .25, .42, -.3); s.pat('tangsau', '..o...o...o.o.o.', b, 4, .25, .13, .4)
        if f and i != 5: line(s, horn, A if i % 4 in (1, 2) else B, HAR if i % 4 in (3, 0) else MIN, R + 12, b, .3, .12, .96); line(s, horn, A if i % 4 in (1, 2) else B, HAR if i % 4 in (3, 0) else MIN, R, b, .22, -.2, .96)
        if i >= 6: chd(s, choir, [c[1:] for c in H], b, 4, .22)
        if i == 5: chd(s, pad, [c[1:] for c in C], b, 4, .2); line(s, nhi, "5:4 | 6:4 | 4:3 5_ 4_ | 3:2 2:2", MIN, R + 12, b, .22, 0)
        s.hit('chum', b, .4); s.hit('chum', b + 8, .22, .3)
    return s.out()
def cungdinh():
    s = Song(80, 96, 6, 2.2, .28); R = 62; A = "1:2 2_ 3_ 5 | 4. 5_ 4 3 | 2:2 3_ 2_ 1 | 2:4"; A = A.replace(" 5 |", " 4 |"); B = "4:2 5 1' | 5. 4_ 3 4 | 2 3_ 4_ 3 2 | 1:4"; C2 = "1' 5_ 1'_ 2':2 | 1' 5_ 4_ 5:2 | 3 4_ 5_ 4 3 | 2:2 1:2"
    for i in range(6):
        b = i * 16; m = [A, B, C2, A, C2, B][i]
        if i: line(s, reed, m, BAC, R + 12, b, .2, -.18, .97, grace=2); line(s, nhi, m, BAC, R, b, .2, .22, .97, slide=1)
        else: line(s, chuong, "1:4 | 4:4 | 2:4 | 1:4", BAC, R, b, .26)
        N, _ = mel(m, BAC, R)
        for k, (p, bb, d) in enumerate(N):
            for j in range(int(d * 2)): s.note(tranh, p + 12 * (j % 2), b + bb + j * .5, .6, .15, .42)
        for k, ro in enumerate([38, 43, 45, 38]): s.note(bass, ro, b + k * 4, 3, .4); s.note(chuong, ro + 36, b + k * 4, 3, .12, .4); chd(s, pad, [[ro + 12, ro + 19, ro + 24]], b + k * 4, 4, .15)
        s.pat('dai', 'X...x...X..xx...', b, 2, .5, .5); s.pat('chau', '..x..x....x..x.x', b, 2, .5, .3, -.3); s.pat('senh', 'x..ox..ox..ox.oo', b, 2, .5, .15, .4); s.hit('cong', b, .42); s.hit('chum', b + 14, .16, -.4)
    return s.out()
def huyenbi():
    s = Song(60, 72, 7, 4.2, .46); R = 50
    for i in range(9): b = i * 8; chd(s, pad, [[38, 45, 50 + [0, 1, 0, 3, 0, 1, 5, 3, 1][i], 57]], b, 8, .19); s.note(bass, 26 + 12, b, 6, .24)
    for i, m in enumerate(["5:3 6 | 5:2 3:2", "2:2 1:2 | 5,:4", "1':3 2'_ 1'_ | 6:2 5:2", "4:2 3:2 | 2:1 1:3"]): line(s, shaku, m, PHR, R + 12, 8 + i * 16, .24, -.2, .98, grace=1)
    for i in range(30): m = R + 24 + [0, 1, 7, 8, 12, 13, 5, 3][(i * 5) % 8]; s.note(celesta, m, i * 2.4 + .5 * (i % 3), 1, .1, ((i * 37) % 9 - 4) / 6, 1.6)
    for i in range(12): s.hit('giot', i * 6 + 1.3 + (i % 4) * .7, .16, ((i * 5) % 7 - 3) / 5, 2.2)
    for i in (0, 24, 48): s.hit('cong', i, .4, 0, 1.4)
    for i in range(6): chd(s, choir, [[62 + [0, 1, 0, 3, 1, 0][i], 69]], 12 + i * 10, 6, .1)
    for i in range(18): s.hit('dai', i * 4 + 2, .16, 0, 1.2); s.hit('dai', i * 4 + 2.4, .1, 0, 1.2)
    return s.out()
def thantien():
    s = Song(76, 80, 8, 3.2, .38); R = 65; C = [[53, 60, 65, 69, 72], [52, 60, 64, 67, 72], [50, 57, 62, 65, 69], [46, 58, 62, 65, 70], [55, 58, 62, 65, 70], [48, 58, 60, 64, 67], [53, 60, 65, 69, 72], [48, 60, 64, 67, 72]]; M = ["3:2 5:2 | 1':3 7_ 6_ | 5:2 3 4 | 5:4", "6:2 5 4 | 3:2 2 1 | 2:2 3 5 | 5:4", "3':2 2' 1' | 7:2 1' 5 | 6 1'_ 6_ 5 3 | 4:4", "6:2 1' 6 | 5:2 4 3 | 4 3_ 2_ 1:2 | 1:4"]
    for i in range(5):
        b = i * 16; ch = C[(i % 2) * 4:(i % 2) * 4 + 4]; ch = fit(M[i - 1], MAJ, R, ch, C, 4) if i else ch; arp(s, harp, ch, b, 4, [0, 1, 2, 3, 4, 6, 7, 8, 9, 8, 7, 6, 4, 3, 2, 1], .25, .16, .25, 1.4); chd(s, choir, [c[1:4] for c in ch], b, 4, .15); chd(s, pad, [c[1:] for c in ch], b, 4, .1)
        for k, c in enumerate(ch): s.note(bass, c[0] - 12, b + k * 4, 3.4, .24); [s.note(celesta, c[j % 5] + 24, b + k * 4 + 1 + j * .75, 1, .08, .5 - j * .25) for j in range(4)]
        if i: line(s, [sao, viol, sao, viol][i - 1], M[i - 1], MAJ, R + (12 if i % 2 else 0), b, .24 if i % 2 else .2, -.14, .98)
        for j in range(22): s.note(harp, R + [0, 2, 4, 7, 9][j % 5] + 12 * (j // 5) - 12, b + 14.6 + j * .062, .8, .09, j / 22 - .5, hum=.002)
        s.note(celesta, R + 24, b, 2, .14)
    return s.out()
def auvui():
    s = Song(118, 128, 9, 1.2, .18); R = 62; S3 = 1 / 3; A = "1 3 5 1' 5 3 | 4 6 1' 6 4 2 | 1 3 5 1' 7 1' | 2' 7 5 1':3"; B = "5' 3' 1' 5' 3' 1' | 4' 2' 7 4' 2' 7 | 1' 3' 2' 1' 7 6 | 5 7 2' 1':3"
    def jig(ins, txt, up, b0, g, pan, l=.85): N, L = mel(txt, MAJ, R + up); [s.note(ins, m, b0 + b * S3, d * S3 * l, g * (1.2 if b % 3 == 0 else .9), pan) for m, b, d in N]
    CA = [50, 50, 43, 45, 50, 50, 45, 50]; CB = [50, 50, 45, 45, 47, 43, 45, 50]
    for i in range(16):
        b = i * 8; m, c = (A, CA) if (i // 2) % 2 == 0 else (B, CB); ins = [viol, viol, viol, viol, accord, accord, viol, viol][i % 8]; jig(ins, m, 12, b, .22 if ins is viol else .34, -.15)
        if i >= 4: jig(lute, m, 0, b, .24, .3)
        if i >= 8: jig(sao, m, 24 if m is A else 12, b, .12, .1)
        for k, ro in enumerate(c):
            mi = 1 if ro == 47 else 0; s.note(bass, ro - 12, b + k, .6, .44); s.note(lute, ro + 12, b + k + 2 * S3, .3, .2, .4); s.note(lute, ro + 16 - mi, b + k + 2 * S3, .3, .2, .4); s.note(lute, ro + 19, b + k + 2 * S3, .3, .2, .4); s.note(accord, ro + 12, b + k, .3, .14, -.35); s.note(accord, ro + 19, b + k, .3, .12, -.35)
            if i in (8, 9): continue
            s.hit('dum', b + k, .36 if k % 2 == 0 else .24, -.1); s.hit('tam', b + k + 2 * S3, .22, .3); s.hit('tam', b + k, .1, .3)
        if i % 4 == 3: [s.hit('tek', b + 7 + j * S3, .24) for j in range(3)]
    return s.out()
def aubuon():
    s = Song(84, 96, 10, 2.8, .34); R = 57; A = "5:2 6_ 5_ | 3:2 1 | 2 3_ 2_ 1 | 7,:3 | 1:2 3 | 5:2 4 | 3 2 7, | 1:3"; B = "1':2 7 | 6:2 5 | 6 5 4 | 3:3 | 4:2 3 | 2:2 1 | 7, 2 5 | 1:3"
    CA = [[45, 57, 60, 64], [45, 57, 60, 64], [38, 53, 57, 62], [40, 52, 56, 59], [41, 53, 57, 60], [43, 55, 59, 62], [40, 52, 56, 59], [45, 57, 60, 64]]; CB = [[41, 53, 57, 60], [48, 55, 60, 64], [38, 53, 57, 62], [45, 57, 60, 64], [38, 53, 57, 62], [41, 53, 57, 60], [40, 52, 56, 59], [45, 57, 60, 64]]
    for i in range(4):
        b = i * 24; m, C = (A, CA) if i != 2 else (B, CB); C = fit(m, HAR, R, C, CA + CB + [[43, 55, 59, 62], [48, 55, 60, 64]], 3)
        if i == 0: line(s, celesta, m, HAR, R + 24, b, .24, .1)
        else: line(s, viol, m, HAR, R + 12, b, .24, -.14, .98, slide=1)
        if i == 3: line(s, celesta, m, HAR, R + 24, b, .12, .3)
        for k, c in enumerate(C):
            s.note(bass, c[0] - (12 if c[0] > 44 else 0), b + k * 3, 2.6, .3); [s.note(harp, x, b + k * 3 + j, 1.2, .15, .3) for j in (1, 2) for x in c[1:]]; chd(s, pad, [c[1:]], b + k * 3, 3, .17 if i else .08)
    return s.out()
def nhacbatu():
    s = Song(100, 128, 11, 1.8, .24); R = 62; A = "1_ 2_ 3 3_ 4_ 3_ 2_ | 3_ 4_ 5 5_ 6_ 5_ 4_ | 6_ 5_ 4_ 3_ 4_ 3_ 2_ 3_ | 1:3 -"; B = "5 5_ 6_ 7 6_ 5_ | 6_ 7_ 6_ 5_ 4:2 | 5_ 6_ 5_ 4_ 3_ 4_ 3_ 2_ | 1_ 2_ 3_ 2_ 1:2"; L = "1':3 7_ 6_ | 5:3 6_ 5_ | 4:2 3 2 | 3:2 1:2"
    for i in range(8):
        b = i * 16; m = [A, A, B, L, A, L, B, A][i]; ins = ney if m is L or i == 6 else oud
        line(s, ins, m, HIJ, R + (0 if ins is oud else 12), b, .52 if ins is oud else .24, -.15, .9, grace=1 if ins is ney else 0)
        if i >= 4: line(s, viol, m, HIJ, R + 12, b, .13, .25, .95)
        for k, ro in enumerate([38, 38, 39 if m is not L else 43, 38]):
            for q, g in ((0, .5), (1.5, .3), (2, .34), (3, .3)): s.note(oud, ro if q != 2 else ro + 7, b + k * 4 + q, .7, g, .2)
            chd(s, pad, [[ro + 12, ro + 19]], b + k * 4, 4, .13)
        s.pat('dum', 'X.....x.X.......', b, 4, .25, .55); s.pat('tek', '..x.x.....x.x.oo', b, 4, .25, .3, .2); s.pat('ka', '.o.o.o.o.o.o.o.o', b, 4, .25, .16, .3); s.pat('tam', 'o...x...o...x...', b, 4, .25, .16, -.4)
    return s.out()
def nhacnhat():
    s = Song(66, 80, 12, 3.0, .34); R = 57; K = ["1' 5_ 4_ 3 2_ 1_ | 2 1_ 5,_ 1:2 | 3_ 4_ 5_ 1'_ 5 4 | 3:2 1:2", "4_ 5_ 1' 2'_ 1'_ 5 | 4 3_ 2_ 1:2 | 5,_ 1_ 2_ 3_ 4:2 | 3_ 2_ 1:3"]; F = ["4:3 5_ 4_ | 3:4 | 2:2 1 5, | 1:4", "1':3 5_ 4_ | 5:4 | 4:2 3 2 | 1:4"]
    for i in range(5):
        b = i * 16; line(s, koto, K[i % 2], MIYA, R + 12, b, .32, .2, .9); arp(s, koto, [[45, 52, 57], [45, 50, 57], [41, 52, 57], [45, 52, 57]], b, 4, [0, None, 1, 2, None, 1, 2, None], .5, .2, .35, 1.2)
        if i in (1, 2, 4): line(s, shaku, F[i % 2], MIYA, R + 12, b, .26, -.2, .98, grace=1)
        if i == 3: line(s, shami, K[1], MIYA, R, b, .34, -.25, .7)
        chd(s, pad, [[45, 52, 57], [45, 50, 57], [41, 53, 57], [45, 52, 57]], b, 4, .1)
        s.hit('dai', b, .5); s.hit('dai', b + 7, .3); s.hit('dai', b + 7.5, .36); s.hit('dai', b + 14, .3); s.hit('mo', b + 3, .16, .4); s.hit('mo', b + 11, .16, .4); [s.note(koto, 69 + MIYA[j % 5] + 12 * (j // 5), b + 15.2 + j * .08, .6, .12, .1 * j - .3) for j in range(8)]
        s.note(chuong, 81, b + 8, 3, .06, .5)
    return s.out()
def trunghoa():
    s = Song(104, 128, 13, 1.6, .22); R = 62; A = "3_ 5_ 6 1'_ 6_ 5 | 6_ 5_ 3_ 2_ 3:2 | 5_ 6_ 1' 2'_ 1'_ 6 | 5_ 3_ 2_ 3_ 1:2"; B = "1'. 2'_ 3' 2'_ 1'_ | 6. 1'_ 5:2 | 3_ 5_ 6_ 5_ 3 2 | 1_ 2_ 3_ 5_ 2:2"; f5 = lambda m: m.replace('6', '9').replace('5', '4').replace('9', '5')
    for i in range(8):
        b = i * 16; m = f5(A if i % 4 in (0, 1, 3) else B); ins = [dizi, nhi, nhi, dizi][i % 4]; line(s, ins, m, CUNG, R + 12, b, .2 if ins is dizi else .24, -.15, .95, **({'grace': 2} if ins is dizi else {'slide': 1}))
        N, _ = mel(m, CUNG, R)
        for p, bb, d in N: [s.note(zheng, p + (12 if j % 2 else 0), b + bb + j * .25, .5, .15, .35) for j in range(int(d * 4))] if i > 1 else s.note(zheng, p + 12, b + bb, 1, .22, .35)
        for k, ro in enumerate([38, 47 - 12, 43, 45]): s.note(bass, ro, b + k * 4, 1.6, .4); s.note(bass, ro + 7, b + k * 4 + 2, 1.4, .3); arp(s, zheng, [[ro + 24, ro + 31, ro + 36, ro + 43]], b + k * 4, 4, [0, 1, 2, 3], 1, .14, .45)
        s.pat('mo', 'x..xx.x.', b, 4, .5, .15, .3); s.pat('chau', 'X...x..x', b, 4, .5, .28, -.2); s.pat('lac', '..x...x.', b, 4, .5, .14, .5); s.hit('chum', b + 15, .16, -.4); i % 2 or s.hit('cong', b, .22)
        [s.note(zheng, R + [0, 2, 4, 7, 9][j % 5] + 12 * (j // 5), b + 15 + j * .06, .7, .08, j / 15 - .4, hum=.002) for j in range(15)]
    return s.out()
def nhachylap():
    s = Song(144, 210, 14, 1.8, .24); R = 64; A = "1 2 3 | 4 3 | 2 1 | 5:3 | 4:2 | 3:2 | 4 5 6 | 5 4 | 3 2 | 3 2 1 | 7,:2 | 1:2 |"; B = "1':3 | 7 6 | 5:2 | 6 5 4 | 5:2 | 4:2 | 3 4 5 | 4 3 | 2 7, | 1:3 | 2:2 | 1:2 |"; A = A.rstrip('|'); B = B.rstrip('|'); bar = 7; ch = [[40, 52, 59, 64], [41, 53, 60, 65], [38, 50, 57, 62], [40, 52, 59, 64]]; tot = 0; i = 0
    while tot < 196 + 14:
        b = tot; m = [A, A, B, A, B, B, A, A][i % 8] if i < 8 else A; ins = [lyre, reed, reed, lyre, shaku, reed, lyre, lyre][i % 8]
        if tot + 28 <= 210: line(s, ins, m, PHR, R + (12 if ins in (shaku, reed) else 0), b, {lyre: .46, reed: .17, shaku: .22}[ins], -.15, .92); ins is not lyre and line(s, lyre, m, PHR, R, b, .2, .3, .9)
        n = 4 if tot + 28 <= 210 else (210 - tot) // 7
        for k in range(n):
            c = ch[k]; q = b + k * 7; s.note(bass, c[0], q, 2.4, .42); s.note(bass, c[0] + 7, q + 3, 1.6, .3); s.note(bass, c[0], q + 5, 1.6, .3); [s.note(lyre, c[1 + j % 3] + (12 if j > 3 else 0), q + j, 1, .17, .35) for j in range(7)]; chd(s, pad, [[40, 52, 59]], q, 7, .1)
            for j, g in ((0, .5), (3, .34), (5, .34)): s.hit('dum', q + j, g)
            for j in (1, 2, 4, 6): s.hit('tek', q + j, .15, .25)
            s.hit('tam', q + 3, .16, -.3); s.hit('tam', q + 5, .16, -.3)
        tot += 28; i += 1
    return s.out()
# ═══════════ 8 bản gói 173 ═══════════
KAFI = [0, 2, 3, 5, 7, 9, 10]; BHAI = [0, 1, 4, 5, 7, 8, 11]; HANQ = [0, 2, 5, 7, 9]; TNG = [0, 4, 5, 7, 11]; MONG = [0, 2, 4, 7, 9]; PHI = [0, 2, 4, 5, 7, 9, 10]
def sitar(m, d, s=0): y = ks(m, max(d, 1.2), s, .95, .9974, .06, (330, 900, 2300), .6); t = np.arange(len(y)) / SR; return y + .22 * filt(np.tanh(3 * y), [1800, 6000], 'band', 1) * np.exp(-t * 1.4)
def kalimba(m, d, s=0): return bell(m, d, s, ((1, 1, 3.2), (5.4, .16, 14), (2.0, .1, 6))) * 1.0
def bala(m, d, s=0): return bell(m, d, s, ((1, 1, 4.5), (3.0, .3, 9), (6.2, .07, 20)))
def khoomei(m, d, s=0):
    n = int((d + .4) * SR); t = np.arange(n) / SR; ph = np.cumsum(hz(m + .1 * np.sin(2 * PI * 5 * t))) / SR; y = sum(np.sin(2 * PI * k * ph) / k ** .8 for k in range(1, 22)); return (.5 * filt(y, 700) + .9 * filt(y, [900, 1500], 'band', 1)) * adsr(n, .15, .35) * .3
def nhacando():
    s = Song(92, 128, 21, 2.0, .24); R = 60; A = "1_ 2_ 3 5_ 4_ 3 | 4_ 5_ 6 5_ 4_ 3_ 2_ | 3_ 5_ 1'_ 7_ 6_ 5_ 4 | 3_ 2_ 7,_ 2_ 1:2"; B = "5 1' 7_ 6_ 5 | 6 2' 1'_ 7_ 6 | 5_ 6_ 7_ 1'_ 2'_ 1'_ 7_ 6_ | 5_ 4_ 3_ 4_ 5:2"; C = "1':3 7_ 6_ | 5:4 | 4:2 3 2 | 1:4"
    for i in range(8):
        b = i * 16; m = [A, A, B, C, A, B, C, A][i]; w = m is C; line(s, dizi if w else sitar, m, KAFI, R + (12 if w else 0), b, .16 if w else .5, -.15, .92, grace=2 if w else 0)
        if i in (2, 5): line(s, dizi, m, KAFI, R + 12, b, .1, .3)
        arp(s, sitar, [[36, 43, 48]], b, 16, [0, 1, 2, 2], 1, .15, .4, 1.6)
        for k in range(4): chd(s, pad, [[48, 55]], b + k * 4, 4, .11)
        if i: s.pat('dum', 'X..x..X...x.X...', b, 4, .25, .5); s.pat('tek', '..x..x..x.x..x.x', b, 4, .25, .26, .2); s.pat('ka', 'o.oo.o.oo.o.o.o.', b, 4, .25, .12, .3)
        if i >= 4: s.pat('tam', '....x.......x...', b, 4, .25, .2, -.4)
    return s.out()
def nhacnga():
    s = Song(120, 128, 22, 1.7, .22); R = 57; A = "1 5_ 5_ 4_ 3_ 2 | 3 5_ 5_ 4_ 3_ 2 | 1_ 2_ 3_ 4_ 5 5 | 4_ 3_ 2_ 7,_ 1:2"; B = "1' 1'_ 7_ 1' 5 | 6 6_ 5_ 4:2 | 5 5_ 4_ 3 1 | 2_ 3_ 4_ 2_ 1:2"
    H = {A: [[45, 57, 60, 64], [45, 57, 60, 64], [38, 57, 62, 65], [40, 56, 59, 64]], B: [[45, 57, 60, 64], [38, 57, 62, 65], [45, 57, 60, 64], [40, 56, 59, 64]]}
    for i in range(8):
        b = i * 16; m = [A, A, B, B, A, B, B, A][i]
        N, _ = mel(m, HAR, R + 12)
        for x, bb, d in N:   # balalaika: rung dây ở nốt dài
            if d >= 1: [s.note(lute, x, b + bb + j * .125, .13, .3 - .012 * j, -.2) for j in range(int(d / .125))]
            else: s.note(lute, x, b + bb, d, .42, -.2)
        if i in (2, 3, 5, 6): line(s, accord, m, HAR, R, b, .5, .3)
        for k, c in enumerate(H[m]):
            for q in range(4): s.note(bass, c[0] - (5 if q == 2 else 0), b + k * 4 + q, .5, .42) if q % 2 == 0 else [s.note(accord, y, b + k * 4 + q, .35, .26, .25) for y in c[1:]]
        if i >= 1: s.pat('tam', '.x.x.x.x', b, 2, 1, .2, -.35)
        if i >= 4: s.pat('dum', 'X.x.X.xx', b, 2, 1, .3)
    return s.out()
def nhachan():
    s = Song(78, 96, 23, 2.6, .3); R = 60; A = "5:2 6 | 5 3 2 | 1:2 2_ 3_ | 2:3"; A2 = "3:2 5 | 6 5 3 | 2_ 3_ 2 6, | 1:3"; B = "1':2 2' | 1' 6 5 | 6_ 1'_ 6 5 | 3:3"; B2 = "5 6 1' | 6 5 3 | 2:2 3_ 2_ | 1:3"
    for i in range(8):
        b = i * 12; m = [A, A2, B, B2, A, A2, B, B2][i]; g = i in (2, 3, 6); line(s, shaku if g else tranh, m, HANQ, R + (12 if g else 0), b, .24 if g else .42, -.2, .98, grace=2 if g else 0)
        if i >= 4: line(s, nhi, m, HANQ, R, b, .15, .3, .98, slide=1)
        arp(s, tranh, [[48, 55, 60], [45, 52, 57], [41, 53, 57], [43, 50, 55]], b, 3, [0, 1, 2, None, 1, None], .5, .16, .4, 1.4); chd(s, pad, [[48, 55, 60], [45, 52, 57], [41, 53, 57], [43, 50, 55]], b, 3, .1)
        s.pat('com', 'X..x.o', b, 4, .5, .42, -.1); s.pat('mo', '....x.', b, 4, .5, .1, .4)
        if i % 2: s.hit('dai', b, .3)
    return s.out()
def nhacmongco():
    s = Song(116, 128, 24, 1.9, .25); R = 57; A = "1':2 6 5 | 6:2 5 3 | 5_ 6_ 5_ 3_ 2 1 | 2:2 1:2"; B = "3'_ 2'_ 1' 6 1' | 2'_ 1'_ 6 5:2 | 6_ 1'_ 2'_ 1'_ 6 5 | 3_ 5_ 6_ 5_ 6:2"
    for i in range(8):
        b = i * 16; m = [A, A, B, A, B, B, A, A][i]
        if i: line(s, nhi, m, MONG, R, b, .32, -.15, .98, slide=1); line(s, nhi, m, MONG, R - 12, b, .2, .2, .98)
        if i in (0, 3, 7): [s.note(khoomei, 45, b + k * 8, 7.6, .34, 0) for k in range(2)]
        for k in range(16):   # nhịp ngựa phi
            for q, g in ((0, .34), (.5, .16), (.75, .22)): s.note(lute, [45, 52, 45, 55][k % 4], b + k + q, .3, g, .25)
        s.pat('chau', 'X.ox', b, 16, .25, .4); s.pat('com', '..x.', b, 16, .25, .18, .2)
        if i in (2, 5): s.hit('chum', b, .16)
        chd(s, pad, [[45, 52]], b, 16, .1)
    return s.out()
def nhacchauphi():
    s = Song(112, 128, 25, 1.4, .18); R = 60; A = "1_ 3_ 5_ 3_ 6_ 5_ 3 | 1_ 3_ 5_ 6_ 5:2 | 4_ 6_ 1'_ 6_ 5_ 3_ 2 | 3_ 2_ 1_ 2_ 1:2"; B = "5_ 1'_ -_ 6_ 5 3 | 5_ 1'_ -_ 2'_ 1':2 | 6_ 6_ 5_ 4_ 3 5 | 2_ 3_ 2_ 6,_ 1:2".replace('-_', '-_')
    H = [[48, 60, 64, 67], [48, 60, 64, 67], [41, 60, 65, 69], [43, 59, 62, 67]]
    for i in range(8):
        b = i * 16; m = [A, A, B, B, A, B, A, B][i]; line(s, kalimba if i in (0, 4) else bala, m, MAJ, R + 12, b, .42, -.15); 
        if i in (3, 5, 7): line(s, sao, m, MAJ, R + 12, b, .15, .3, grace=2)
        arp(s, kalimba, [c[1:] for c in H], b, 4, [0, 2, 1, None, 2, 1, 0, 2], .5, .16, .4, 1)
        for k, c in enumerate(H): [s.note(bass, c[0] + a, b + k * 4 + q, .7, .45) for q, a in ((0, 0), (1.5, 0), (2.5, 7), (3, 0))]
        if i: s.pat('com', 'X..x..x.X.x.x.xo', b, 4, .25, .44, -.25); s.pat('comcao', '..x.oX....x.oXo.', b, 4, .25, .3, .25); s.pat('senh', 'x.oox.oox.oox.oo', b, 4, .25, .1, .5); s.pat('mocao', 'x..x..x...x.x...', b, 4, .25, .14, .4)
        if i >= 2: s.pat('dai', 'X.......x..x....', b, 4, .25, .36)
    return s.out()
def congchieng():
    s = Song(96, 128, 26, 2.8, .3); R = 57; A = "1_ 2_ 4 4_ 5_ 4 | 2_ 4_ 5 4:2 | 5_ 4_ 2_ 1_ 2 4 | 2_ 1_ 5,_ 1_ 1:2"; B = "5 1'_ 5_ 4 5 | 4_ 5_ 4_ 2_ 1:2 | 1_ 2_ 4_ 5_ 1' 5 | 4_ 2_ 5,_ 2_ 1:2"
    def ch(m, d, s_=0): return bell(m, d, s_, ((1, 1, 1.9), (1.52, .5, 2.6), (2.03, .4, 3.4), (2.9, .22, 5), (4.2, .1, 9)))
    for i in range(8):
        b = i * 16; m = [A, B, A, B, B, A, B, A][i]
        if i: line(s, trung, m, TNG, R + 12, b, .5, -.2); 
        if i in (3, 4, 6): line(s, sao, m, TNG, R + 12, b, .17, .3, grace=2)
        for k in range(16): s.note(ch, [45, 52, 57, 52, 50, 57, 61, 57][k % 8], b + k, 2, .24 if k % 4 else .36, .3 - .08 * (k % 8))
        for k in range(4): s.note(ch, 33, b + k * 4, 3.5, .42)
        s.hit('cong', b, .3); s.pat('dai', 'X...x.x.', b, 4, .5, .5); s.pat('com', '..x...xo', b, 4, .5, .26, -.2)
        if i >= 4: arp(s, trung, [[57, 61, 64, 69]], b, 16, [0, 1, 2, 3, 2, 1], .5, .18, .35)
    return s.out()
def nhacnoel():
    s = Song(104, 128, 27, 2.4, .28); R = 65; A = "5 3_ 4_ 5 1' | 6 4_ 5_ 6:2 | 5 3 1_ 2_ 3 | 2:3 -"; A2 = "5 3_ 4_ 5 1' | 2'_ 1'_ 6 1':2 | 6_ 5_ 4_ 3_ 2 5 | 1:3 -"; B = "3' 2'_ 1'_ 2' 5 | 1' 7_ 6_ 5:2 | 6 1'_ 6_ 5 3 | 4_ 3_ 2_ 1_ 2:2"
    H1 = [[41, 60, 65, 69], [46, 62, 65, 70], [41, 60, 65, 69], [48, 60, 64, 67]]; H2 = [[41, 60, 65, 69], [46, 62, 65, 70], [43, 58, 62, 67], [41, 60, 65, 69]]; H3 = [[43, 59, 62, 67], [41, 60, 65, 69], [46, 62, 65, 70], [48, 60, 64, 67]]
    for i in range(8):
        b = i * 16; m, H = [(A, H1), (A2, H2), (B, H3), (A2, H2)][i % 4]; H = fit(m, MAJ, R, H, [[45, 60, 64, 69], [38, 57, 62, 65]], 4); line(s, celesta, m, MAJ, R + 12, b, .34, -.1)
        if i >= 2: line(s, viol, m, MAJ, R, b, .14, .25)
        if i in (4, 5, 7): line(s, choir, m, MAJ, R, b, .12, 0)
        for k, c in enumerate(H):
            s.note(bass, c[0], b + k * 4, 1, .4); s.note(bass, c[0] + 7, b + k * 4 + 2, 1, .28); [s.note(pizz, x, b + k * 4 + q, .4, .16, .2) for q in (1, 3) for x in c[1:]]
        arp(s, harp, [c[1:] for c in H], b, 4, [0, 1, 2, 3, 2, 1, 0, 1], .5, .13, .4, 1.6); s.pat('senh', 'x.o.x.o.x.o.x.o.', b, 4, .25, .11, .4); s.pat('tam', 'x...o...x...o...', b, 4, .25, .16, -.4)
        if i % 4 == 0: s.note(chuong, 77, b, 4, .1, .4)
    return s.out()
def amti():
    s = Song(54, 64, 28, 4.2, .42); R = 50; A = "1:3 2_ 1_ | 5,:4 | 1:2 3 2 | 1:4"; B = "5:3 4_ 3_ | 2:4 | 3:2 2 7, | 1:4"
    for i in range(4):
        b = i * 16; m = [A, B, A, B][i]; line(s, nhi if i % 2 == 0 else shaku, m, PHR, R + (0 if i % 2 == 0 else 12), b, .3 if i % 2 == 0 else .2, -.2, .99, slide=1 if i % 2 == 0 else 0)
        chd(s, choir, [[38, 45, 50], [38, 45, 51], [36, 43, 51], [38, 45, 50]], b, 4, .16); chd(s, pad, [[26, 38]], b, 16, .3); s.hit('cong', b, .5); s.hit('cong', b + 8, .3); s.note(chuong, 50, b + 4, 6, .2, .3); s.note(chuong, 51, b + 12, 6, .14, -.3)
        for k in range(8): s.hit('dai', b + k * 2, .42 if k % 4 == 0 else .24); s.hit('dai', b + k * 2 + .35, .16)
        for k, q in enumerate((3, 3.5, 11, 11.33, 11.66)): s.hit('mo', b + q, .13, .4)
        if i >= 2: arp(s, tranh, [[62, 63, 69, 70]], b, 16, [0, None, None, 2, None, 1, None, None], .5, .12, .4, 1.6)
    return s.out()
# ——— gói cờ tướng: một chủ đề, hai bản. kydai = nhẹ, hóm, tiếng quân gỗ gõ nhịp; kydaihung = cao trào bàn cờ hoá chiến trường
KD_A = "5,_ 1_ 2 4 | 5:2 4_ 5_ 2 | 1_ 2_ 4 5_ 4_ 2 | 1:3 5,"; KD_B = "1' 5_ 4_ 5:2 | 4_ 5_ 1' 2'_ 1'_ 5 | 4 2_ 4_ 5 4_ 2_ | 1:4"
def kydai():
    s = Song(84, 128, 47, 2.0, .26); R = 62; ro = [38, 43, 40, 38]; rb = [38, 43, 45, 38]
    for i in range(8):
        b = i * 16; hai = i % 4 == 2; m = KD_B if hai or i == 7 else KD_A; r4 = rb if hai or i == 7 else ro
        N, _ = mel(m, BAC, R)
        if i in (0, 4): pv = None; [(s.note(tranh, p + 12, b + bb, d, .3, -.1, 1.1)) for p, bb, d in N]
        elif i in (1, 3, 7): line(s, dizi, m, BAC, R + 12, b, .17, -.18, .95, grace=2); [s.note(nguyet, p, b + bb, d, .2, .25) for p, bb, d in N]
        elif i == 5:
            pv = None
            for p, bb, d in N: s.note(bau, p + 12, b + bb, d * .97, .34, -.05, 1.1, frm=pv if pv and abs(pv - p - 12) < 6 else None); pv = p + 12
        else: line(s, nhi, m, BAC, R + 12, b, .2, .2, .97, slide=1); [s.note(tranh, p, b + bb, d, .16, -.3) for p, bb, d in N]
        for k, c in enumerate(r4):
            s.note(bass, c, b + k * 4, 2.4, .34); i and s.note(bass, c + 7, b + k * 4 + 2.5, 1, .2); chd(s, pad, [[c + 12, c + 19, c + 24]], b + k * 4, 4, .1); i not in (0,) and arp(s, tranh, [[c + 24, c + 31, c + 36]], b + k * 4, 4, [None, 0, 1, 2], .5, .09, .45)
        # quân gỗ đặt xuống bàn: nhịp hỏi – đáp giữa hai bên
        s.pat('mo', 'x.......x.....x.' if i % 2 else 'x.....x.........', b, 2, .5, .24, -.42); s.pat('senh', '....x.....x.x...' if i % 2 else '..x.......x...x.', b, 2, .5, .15, .42)
        if i >= 2: s.pat('chau', 'x..x..x.', b, 4, .5, .16, -.15)
        i % 4 == 0 and s.hit('cong', b, .2); s.hit('chum', b + 15, .1, -.4)
    return s.out()
def kydaihung():
    s = Song(126, 160, 48, 1.8, .22); R = 62; ro = [38, 43, 40, 38]; rb = [38, 43, 45, 38]
    for i in range(10):
        b = i * 16; nghi = i == 5; m = KD_B if i % 4 in (2, 3) else KD_A; r4 = rb if i % 4 in (2, 3) else ro
        for k, c in enumerate(r4):
            if not nghi: [s.note(stac, [c + 12, c + 24, c + 19, c + 24, c + 12, c + 24, c + 19, c + 26][j % 8], b + k * 4 + j * .5, .3, .24 if j % 2 == 0 else .15, -.2) for j in range(8)]
            s.note(bass, c - (12 if c > 40 else 0), b + k * 4, 1.7, .5); nghi or s.note(bass, c, b + k * 4 + 2.5, 1, .36); i >= 6 and chd(s, choir, [[c + 24, c + 31, c + 36]], b + k * 4, 4, .16)
        if i and not nghi: line(s, horn, m, BAC, R, b, .28, .1, .97); line(s, nhi if i % 2 else dizi, m, BAC, R + 12, b, .2, -.22, .96, **({'slide': 1} if i % 2 else {'grace': 2}))
        if nghi: line(s, nhi, "5:4 | 4:3 5_ 4_ | 2:4 | 1:2 5,:2", BAC, R + 12, b, .26, 0, .99, slide=1); s.hit('mo', b, .34, -.4); s.hit('mo', b + 4, .34, .4); s.hit('mo', b + 8, .34, -.4); s.hit('mo', b + 12, .4, .4)
        else: s.pat('dai', 'X..x..X.X..x.xX.' if i % 2 else 'X...X.x.X...X.xx', b, 4, .25, .62); s.pat('chau', '..x...x...x..xxx', b, 4, .25, .36, -.3); s.pat('senh', 'x...x...x.x.x...', b, 4, .25, .16, .42); i and s.pat('mo', '....x.......x...', b, 4, .25, .2, .3)
        s.hit('chum', b, .34); s.hit('cong', b, .3)
    return s.out()
ALL = [quevui, queem, hainghich, danbau, tranmac, cungdinh, huyenbi, thantien, auvui, aubuon, nhacbatu, nhacnhat, trunghoa, nhachylap, nhacando, nhacnga, nhachan, nhacmongco, nhacchauphi, congchieng, nhacnoel, amti, kydai, kydaihung]
if __name__ == '__main__':
    a = sys.argv[1:]; O = a[a.index('-o') + 1] if '-o' in a else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'nhac4'); names = [x for x in a if x != '-o' and x != O]; os.makedirs(O, exist_ok=True); import time
    for f in ALL:
        if names and f.__name__ not in names: continue
        t0 = time.time(); y = f(); assert np.isfinite(y).all(); subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', f'{O}/{f.__name__}.ogg'], input=y.tobytes(), check=True); print(f'{f.__name__:10s} {len(y) / SR:5.1f} s · {os.path.getsize(f"{O}/{f.__name__}.ogg") // 1024} KB · {time.time() - t0:.1f} s', flush=True)
