"""Pilot "2:17": score + foley, synthesized with numpy (no samples). 150 BPM, D minor, a slow mystery cue under a clock.
Reads events.json (window.EV from film.js via core/render/events.mjs); writes out/mix.wav (mux.sh normalizes to -14 LUFS).
The quiet panel keeps a real silence (S7 start, 1.2 s) with only the platform's air."""
import os, sys, json
import numpy as np
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add, limit, rumble, heartbeat, thump, whoosh, ding, click, clack

EVJ = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EVJ['dur']; EV = EVJ['ev']
B = .4; S = {'s1': 0, 's2': 3.2, 's3': 8.0, 's4': 14.0, 's5': 19.2, 's6': 26.4, 's7': 33.0, 's8': 41.0}
N = int((DUR + .6) * SR)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2))
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


def tone_(f, d, a=.02, r=.4, kind='saw', det=.0):
    tt = t_(d); ph = 2 * np.pi * np.cumsum(np.full(len(tt), f)) / SR
    if kind == 'saw':
        x = sum(np.sin(ph * k * (1 + det * (k % 2))) / k for k in range(1, 12))
    elif kind == 'sq':
        x = sum(np.sin(ph * k) / k for k in range(1, 12, 2))
    else:
        x = np.sin(ph)
    env = np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r).clip(0)
    return x * env


def pad(chord, at, d, v=.12):
    for m in chord:
        for det in (-.004, .004):
            x = lp(tone_(mtof(m) * (1 + det), d, a=.6, r=.8), 1400)
            add(mus, x, at, v, pan=det * 120)


def bass(m, at, d, v=.25): add(mus, lp(tone_(mtof(m), d, a=.01, r=.15, kind='sq'), 500), at, v)


def bell(m, at, v=.12):
    d = 1.6; tt = t_(d); f = mtof(m)
    x = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / .3)) * np.exp(-tt / .7)
    add(mus, x, at, v, pan=.2)


# ── score: D minor; i - VI - iv - V; drops out on the quiet panel ──
prog = [(50, [62, 65, 69]), (46, [58, 62, 65]), (43, [55, 58, 62]), (45, [57, 61, 64])]
bar = 4 * B
t = S['s2']
i = 0
while t < S['s7'] - .01:
    root, ch = prog[i % 4]
    pad(ch, t, bar * 2 + .3, .09 if t < S['s4'] else .12)
    for k in range(8):
        if t + k * B < S['s7']: bass(root - (12 if k % 2 else 0), t + k * B, B * .9, .16 if t < S['s4'] else .24)
    t += bar * 2; i += 1
for k, m in enumerate([74, 72, 69, 77, 76, 74]):   # music-box motif over the platform and the ticket
    bell(m, S['s3'] + 1.2 + k * 2 * B, .1)
    bell(m, S['s5'] + 3.2 + k * B, .08)
# drums from the run to the train
for k in range(int((S['s7'] - S['s4']) / B)):
    at = S['s4'] + k * B
    kick = np.sin(2 * np.pi * np.cumsum(50 + 120 * np.exp(-t_(.3) / .03)) / SR) * env_exp(.3, .09)
    add(mus, np.tanh(kick * 2), at, .35 if k % 2 == 0 else .2)
    if k % 2: add(mus, bp(noise(.18), 1500, 8000) * env_exp(.18, .05), at, .12)
# the end: a held D minor chord with the bell
pad([50, 62, 65, 69], S['s8'], DUR - S['s8'] + .4, .11); bell(74, S['s8'] + .1, .14); bell(69, S['s8'] + 1.7, .1)
# real silence at the cut to the quiet panel: everything musical stops; only the platform air after 1.2 s
s0, s1 = int(S['s7'] * SR), int((S['s8']) * SR)
mus[s0:s1] = 0
air = lp(noise(S['s8'] - S['s7'] - 1.2), 600) * .02
add(fx, air * np.minimum(1, t_(len(air) / SR) / 1.5), S['s7'] + 1.2, 1.0)


# ── foley ──
def brush(v=1.): d = .22; return bp(noise(d), 900, 5000) * np.sin(np.pi * t_(d) / d) ** 2 * v
def tick(v=1.): return click(1.6, v)
def bong(v=1.):
    d = 3.0; tt = t_(d); f = 110
    return (np.sin(2 * np.pi * f * tt) + .6 * np.sin(2 * np.pi * f * 2.41 * tt) + .3 * np.sin(2 * np.pi * f * 3.9 * tt)) * np.exp(-tt / .9) * v
def impact(v=1.):
    th = thump(1, 55) * 2; nz = bp(noise(.25), 200, 3000) * env_exp(.25, .03)
    return np.tanh(th + np.pad(nz, (0, len(th) - len(nz)))) * v
def step(v=1.): return bp(noise(.08), 300, 3000) * env_exp(.08, .015) * v
def train(v=1.):
    d = S['s7'] - S['s6']; tt = t_(d)
    body = rumble(d, 1.0) * np.minimum(1, tt / 2.5)
    clat = np.zeros(len(tt))
    for k in np.arange(.5, d, .18 + .0):
        s = int(k * SR); c = bp(noise(.05), 800, 4000) * env_exp(.05, .01); clat[s:s + len(c)] += c[:len(clat) - s] * (k / d)
    return (body * .8 + clat * .6) * v
def horn(v=1.):
    d = 2.2; tt = t_(d)
    x = sum(lp(tone_(f, d, a=.08, r=.5, kind='saw'), 2500) for f in (311, 370))
    return x * v * .2
def buzz(v=1.): d = 2.0; return np.sign(np.sin(2 * np.pi * 120 * t_(d))) * env_exp(d, .5) * .05 * v
def page(v=1.): return bp(noise(.35), 2000, 9000) * np.sin(np.pi * t_(.35) / .35) * v * .6

FX = {'tick': tick, 'brush': brush, 'bong': bong, 'impact': impact, 'step': step, 'whoosh': lambda v: whoosh(.4, v),
      'heart': heartbeat, 'train': train, 'horn': horn, 'glint': ding, 'buzz': buzz, 'page': page}
for e in EV:
    f = FX.get(e['type'])
    if f: add(fx, f(e.get('v', 1)), e['t'], .5, e.get('pan', 0))

mix = mus * .8 + fx * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .9)
fade = int(.8 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix[:int(DUR * SR)].astype(np.float32), SR)
print('mix ok', round(DUR, 2), 's')
