#!/usr/bin/env python3
"""hsfx.py - original procedural horror sound effects + spatial placement (CPU, numpy/scipy).

All effects are synthesized (physical-ish models: stick-slip friction, filtered noise,
modal resonators, formant filters). No recordings, no models: original and commercially safe.

Usage:
  python hsfx.py list
  python hsfx.py render --type door_creak --dur 3 --seed 4 --space hall --dist 0.4 --pan -0.3 -o creak.wav
  python hsfx.py render --spec sfx.json -o out.wav
  python hsfx.py room --space corridor --dur 30 -o roomtone.wav

--space: dry | room | corridor | hall | cave | outdoor | bathroom
--dist : 0 (close) .. 1 (far): lowpass + level drop + more reverb
--pan  : -1 left .. 1 right; --move "-1:1" pans across the clip duration
Output: 48 kHz stereo float32 WAV, peak -1 dBFS.
"""
import argparse, json, math
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
SPACES = {  # rt60, wet, predelay, damping Hz
    "dry": (0.0, 0.0, 0.0, 8000), "room": (0.6, 0.25, 0.008, 6000),
    "corridor": (1.6, 0.35, 0.015, 5000), "hall": (2.8, 0.4, 0.03, 4500),
    "cave": (4.5, 0.5, 0.05, 3000), "outdoor": (0.9, 0.12, 0.06, 7000),
    "bathroom": (1.1, 0.4, 0.004, 9000),
}


def N(d):
    return max(1, int(round(d * SR)))


def T(d):
    return np.arange(N(d)) / SR


def filt(x, kind, fc, order=2):
    fc = np.clip(np.asarray(fc, dtype=float), 20, SR / 2 * 0.95)
    return signal.sosfilt(signal.butter(order, fc / (SR / 2), btype=kind, output="sos"), x, axis=0)


def reson(x, f, q):
    b, a = signal.iirpeak(min(f, SR / 2 * 0.95), q, fs=SR)
    return signal.lfilter(b, a, x)


def pink(n, rng):
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    p = signal.lfilter(b, a, rng.standard_normal(n))
    return p / (np.max(np.abs(p)) + 1e-9)


def fit(x, d):
    n = N(d)
    if len(x) >= n:
        return x[:n]
    return np.concatenate([x, np.zeros((n - len(x),) + x.shape[1:])])


def place(sig, at, total):
    i = int(at * SR)
    if i >= len(total):
        return
    m = min(len(sig), len(total) - i)
    total[i:i + m] += sig[:m]


# ---------------------------------------------------------------- effects (mono)
def door_creak(d, rng, pitch=1.0, intensity=0.7):
    """Stick-slip friction: irregular impulse train exciting wood resonances."""
    t = 0.0
    x = np.zeros(N(d))
    base = rng.uniform(25, 45) * pitch
    while t < d:
        prog = t / d
        rate = base * (1 + 0.6 * math.sin(prog * math.pi * rng.uniform(1, 3))) * rng.uniform(0.85, 1.15)
        i = int(t * SR)
        if i < len(x):
            x[i] += rng.uniform(0.5, 1.0)
        t += 1 / max(5.0, rate)
    out = np.zeros_like(x)
    for f, q, g in [(420 * pitch, 18, 1.0), (980 * pitch, 22, 0.7), (1850 * pitch, 25, 0.45), (3100 * pitch, 30, 0.25)]:
        out += reson(x, f * rng.uniform(0.95, 1.05), q) * g
    env = np.sin(np.linspace(0, math.pi, len(out))) ** 0.6
    return out * env * intensity


def footsteps(d, rng, surface="wood", pace=1.6, intensity=0.6):
    """Footsteps; surface: wood | tile | gravel | water | leaves."""
    x = np.zeros(N(d) + SR)
    t = rng.uniform(0.1, 0.4)
    while t < d:
        n = N(rng.uniform(0.12, 0.22))
        tt = np.arange(n) / SR
        heel = rng.standard_normal(n) * np.exp(-tt / 0.012)
        toe = np.zeros(n)
        k = int(0.06 * SR)
        toe[k:] = rng.standard_normal(n - k) * np.exp(-tt[:n - k] / 0.02) * 0.6
        s = heel + toe
        if surface == "wood":
            s = reson(s, 180, 4) * 2 + filt(s, "bandpass", [300, 2500]) * 0.5
        elif surface == "tile":
            s = filt(s, "highpass", 800) + reson(s, 2400, 10) * 0.6
        elif surface == "gravel":
            s = filt(rng.standard_normal(n) * np.exp(-tt / 0.06), "bandpass", [1500, 8000]) * (rng.random(n) > 0.7)
        elif surface == "water":
            s = filt(rng.standard_normal(n) * np.exp(-tt / 0.08), "bandpass", [400, 3000]) + reson(s, 600, 3) * 0.3
        else:  # leaves
            s = filt(rng.standard_normal(n) * np.exp(-tt / 0.09), "highpass", 2500) * (rng.random(n) > 0.5)
        place(s * rng.uniform(0.7, 1.0) * intensity, t, x)
        t += 1 / pace * rng.uniform(0.9, 1.12)
    return x[:N(d)]


def knock(d, rng, count=3, interval=0.45, wood=True):
    x = np.zeros(N(d))
    t = 0.2
    for _ in range(count):
        n = N(0.25)
        tt = np.arange(n) / SR
        ex = rng.standard_normal(n) * np.exp(-tt / 0.003)
        s = sum(reson(ex, f, q) * g for f, q, g in ([(160, 6, 2.0), (420, 8, 1.0), (900, 10, 0.4)] if wood else [(310, 30, 1.0), (1240, 40, 0.6), (2600, 50, 0.4)]))
        place(s * rng.uniform(0.8, 1.0), t, x)
        t += interval * rng.uniform(0.92, 1.08)
    return x


def heartbeat(d, rng, bpm=70, accel=0.0):
    x = np.zeros(N(d) + SR)
    t = 0.1
    while t < d:
        for off, a in [(0, 1.0), (0.17, 0.7)]:
            tt = T(0.25)
            f = 40 + 30 * np.exp(-tt / 0.03)
            s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.07) * a
            place(s, t + off, x)
        t += 60 / (bpm * (1 + accel * t / d))
    return filt(x[:N(d)], "lowpass", 150) * 2


def wind(d, rng, intensity=0.5):
    n = N(d)
    gust = np.convolve(rng.standard_normal(n // 2000 + 3), np.ones(3) / 3, "same")
    gust = np.interp(np.arange(n), np.linspace(0, n, len(gust)), gust)
    gust = (gust - gust.min()) / (np.ptp(gust) + 1e-9)
    noise = pink(n, rng)
    howl = reson(noise, 300 + 500 * intensity, 25) * 0.6 + reson(noise, 720, 30) * 0.3
    out = filt(noise, "lowpass", 600 + 2500 * intensity) * 0.5 + howl * gust
    return out * (0.3 + 0.7 * gust)


def rain(d, rng, intensity=0.5):
    n = N(d)
    bed = filt(pink(n, rng), "bandpass", [600, 9000]) * 0.4
    drops = np.zeros(n)
    k = int(d * 400 * intensity)
    idx = rng.integers(0, n, k)
    drops[idx] = rng.uniform(0.2, 1.0, k)
    drops = reson(drops, 3500, 3) * 0.3 + filt(drops, "highpass", 4000) * 0.4
    return bed * intensity + drops


def thunder(d, rng, distance=0.5):
    n = N(d)
    tt = T(d)
    crack = filt(rng.standard_normal(n), "highpass", 1200) * np.exp(-tt / (0.05 + 0.2 * distance)) * (1 - distance)
    rumble = filt(pink(n, rng), "lowpass", 140) * (1 - np.exp(-tt / 0.15)) * np.exp(-tt / (1.5 + d / 3))
    rumble *= 1 + 0.6 * np.sin(2 * np.pi * 0.7 * tt) * rng.uniform(0.5, 1)
    return crack * 0.8 + rumble * 3.0


def whisper(d, rng, density=0.6):
    """Abstract, wordless whispers: noise through moving vowel formants (no real speech)."""
    n = N(d)
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    t = 0.0
    vowels = [(700, 1220, 2600), (390, 2300, 3000), (440, 1020, 2240), (300, 870, 2240), (640, 1190, 2390)]
    while t < d:
        seg = rng.uniform(0.08, 0.25)
        i, j = int(t * SR), min(n, int((t + seg) * SR))
        if j - i < 64:
            break
        f1, f2, f3 = vowels[rng.integers(0, len(vowels))]
        s = noise[i:j]
        y = reson(s, f1, 6) * 0.6 + reson(s, f2, 8) * 0.8 + reson(s, f3, 10) * 0.5 + filt(s, "highpass", 4000) * 0.4
        y *= np.hanning(len(y))
        if rng.random() < density:
            out[i:j] += y
        t += seg * rng.uniform(0.7, 1.4) + (rng.uniform(0.2, 0.8) if rng.random() < 0.15 else 0)
    return filt(out, "highpass", 250)


def breath(d, rng, rate=0.35, shaky=0.3):
    n = N(d)
    out = np.zeros(n)
    t = 0.1
    while t < d:
        for inhale in (True, False):
            ln = rng.uniform(0.6, 1.1)
            tt = T(ln)
            env = np.sin(np.pi * tt / ln) ** (1.5 if inhale else 0.8)
            env *= 1 + shaky * np.sin(2 * np.pi * rng.uniform(6, 11) * tt)
            s = filt(rng.standard_normal(len(tt)), "bandpass", [700, 3500] if inhale else [400, 2500]) * env
            place(s * (0.6 if inhale else 0.8), t, out)
            t += ln + rng.uniform(0.05, 0.3)
        t += 1 / rate - 1.5
    return out


def door_slam(d, rng):
    tt = T(d)
    n = len(tt)
    ex = rng.standard_normal(n) * np.exp(-tt / 0.01)
    body = sum(reson(ex, f, q) * g for f, q, g in [(85, 5, 3), (190, 6, 2), (450, 9, 1), (1100, 12, 0.4)])
    latch = np.zeros(n)
    k = int(0.06 * SR)
    latch[k:] = reson(rng.standard_normal(n - k) * np.exp(-tt[:n - k] / 0.004), 3200, 20) * 0.5
    return body + latch


def glass(d, rng):
    tt = T(d)
    out = np.zeros(len(tt))
    for _ in range(int(rng.integers(12, 30))):
        f = rng.uniform(2500, 9000)
        s0 = rng.uniform(0, 0.25)
        e = np.exp(-np.clip(tt - s0, 0, None) / rng.uniform(0.05, 0.4)) * (tt >= s0)
        out += np.sin(2 * np.pi * f * tt) * e * rng.uniform(0.1, 0.4)
    out += filt(rng.standard_normal(len(tt)), "highpass", 3000) * np.exp(-tt / 0.05)
    return out


def chains(d, rng, density=8):
    out = np.zeros(N(d))
    for _ in range(int(d * density)):
        s = rng.uniform(0, d)
        tt = T(0.15)
        link = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / dc) for f, dc in [(rng.uniform(1800, 2600), 0.03), (rng.uniform(4000, 6000), 0.02)])
        place(link * rng.uniform(0.2, 0.6), s, out)
    return out + filt(rng.standard_normal(len(out)), "highpass", 3000) * 0.03


def scratch(d, rng, intensity=0.7):
    """Nails / claws scratching wood: noisy stick-slip bursts."""
    n = N(d)
    out = np.zeros(n)
    t = 0.05
    while t < d:
        ln = rng.uniform(0.25, 0.7)
        tt = T(ln)
        f = rng.uniform(1500, 3000) * (1 + 0.3 * np.sin(2 * np.pi * rng.uniform(15, 40) * tt))
        sq = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.2
        s = (filt(rng.standard_normal(len(tt)), "bandpass", [1500, 7000]) + sq) * np.sin(np.pi * tt / ln)
        place(s * intensity, t, out)
        t += ln + rng.uniform(0.1, 0.5)
    return out


def metal_scrape(d, rng):
    tt = T(d)
    ex = rng.standard_normal(len(tt)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.8 * tt))
    return sum(reson(ex, f * (1 + 0.01 * np.sin(tt[0])), 60) * g for f, g in [(612, 1), (1490, 0.8), (2876, 0.6), (4410, 0.4)])


def drip(d, rng, rate=1.2):
    out = np.zeros(N(d))
    t = 0.2
    while t < d:
        tt = T(0.12)
        f = rng.uniform(900, 1600) * (1 + 1.5 * tt / 0.12)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.03)
        place(s * rng.uniform(0.3, 0.7), t, out)
        t += 1 / rate * rng.uniform(0.6, 1.6)
    return out


def radio_static(d, rng, tuning=True):
    n = N(d)
    tt = T(d)
    st = filt(rng.standard_normal(n), "bandpass", [300, 5000]) * 0.5
    crackle = (rng.random(n) > 0.9995) * rng.uniform(-1, 1, n)
    tone = np.sin(2 * np.pi * (700 + 600 * np.sin(2 * np.pi * 0.2 * tt)) * tt) * 0.15 if tuning else 0
    return st * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * tt) ** 2) + crackle + tone


def clock(d, rng, bpm=60):
    out = np.zeros(N(d))
    t, tock = 0.1, False
    while t < d:
        tt = T(0.05)
        s = reson(rng.standard_normal(len(tt)) * np.exp(-tt / 0.002), 2600 if tock else 3300, 25)
        place(s, t, out)
        tock = not tock
        t += 60 / bpm
    return out


def bulb_flicker(d, rng, mains=50):
    """Electrical buzz + crackle for flickering lights (mains 50 Hz in Vietnam)."""
    tt = T(d)
    hum = sum(np.sin(2 * np.pi * mains * k * tt) / k for k in range(1, 8)) * 0.15
    gate = (np.interp(tt, np.linspace(0, d, int(d * 12) + 2), rng.random(int(d * 12) + 2)) > 0.35).astype(float)
    gate = filt(gate, "lowpass", 60)
    crack = (rng.random(len(tt)) > 0.998) * rng.uniform(-1, 1, len(tt)) * (1 - gate)
    return hum * gate + filt(crack, "highpass", 2000)


def dog_howl(d, rng):
    """Distant canine howl approximation (glide through formants)."""
    tt = T(d)
    f0 = 420 + 160 * np.sin(np.pi * tt / d) + 8 * np.sin(2 * np.pi * 5 * tt)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    src = sum(np.sin(k * ph) / k for k in range(1, 6))
    y = reson(src, 800, 5) + reson(src, 1600, 6) * 0.5
    return y * np.sin(np.pi * tt / d) ** 0.7


def body_fall(d, rng):
    tt = T(d)
    ex = rng.standard_normal(len(tt)) * np.exp(-tt / 0.03)
    return reson(ex, 70, 3) * 3 + reson(ex, 160, 4) * 1.5 + filt(ex, "bandpass", [300, 2000]) * 0.4


def impact_whoosh(d, rng):
    """Fast whoosh (something passes the camera)."""
    tt = T(d)
    env = np.exp(-((tt - d * 0.5) / (d * 0.18)) ** 2)
    f = 400 + 3000 * env
    out = np.zeros(len(tt))
    noise = rng.standard_normal(len(tt))
    for i in range(0, len(tt), 1024):
        seg = noise[i:i + 1024]
        out[i:i + len(seg)] = filt(seg, "bandpass", [f[i] * 0.6, f[i] * 1.6], 1)
    return out * env


EFFECTS = {f.__name__: f for f in [door_creak, footsteps, knock, heartbeat, wind, rain, thunder, whisper, breath,
                                    door_slam, glass, chains, scratch, metal_scrape, drip, radio_static, clock,
                                    bulb_flicker, dog_howl, body_fall, impact_whoosh]}


# ---------------------------------------------------------------- spatial
def reverb(x, rt60, wet, predelay, damp, seed=1):
    if rt60 <= 0 or wet <= 0:
        return x
    rng = np.random.default_rng(seed)
    n = N(rt60 * 1.2)
    tt = np.arange(n) / SR
    out = np.zeros((len(x) + n + N(predelay), 2))
    for c in range(2):
        ir = filt(rng.standard_normal(n) * np.exp(-6.9 * tt / rt60), "lowpass", damp, 1)
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
        ir = np.concatenate([np.zeros(N(predelay)), ir])
        y = signal.fftconvolve(x[:, c], ir)
        out[:len(y), c] += y * wet * 0.5
        out[:len(x), c] += x[:, c] * (1 - wet)
    return out


def spatialize(mono, space="room", dist=0.2, pan_pos=0.0, move=None, seed=1):
    mono = filt(mono, "lowpass", 16000 - 13000 * dist, 1) * (1 - 0.7 * dist)
    n = len(mono)
    if move:
        a, b = move
        p = np.linspace(a, b, n)
    else:
        p = np.full(n, pan_pos)
    ang = (p + 1) * math.pi / 4
    st = np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)
    rt, wet, pre, damp = SPACES.get(space, SPACES["room"])
    return reverb(st, rt, min(0.9, wet + 0.4 * dist), pre, damp, seed)


def render(spec):
    typ = spec["type"]
    if typ not in EFFECTS:
        raise SystemExit(f"unknown effect {typ}; choose from {sorted(EFFECTS)}")
    d = float(spec.get("dur", 3))
    rng = np.random.default_rng(int(spec.get("seed", 1)))
    params = {k: v for k, v in spec.get("params", {}).items()}
    mono = EFFECTS[typ](d, rng, **params)
    mono = np.asarray(mono, dtype=np.float64)
    mv = spec.get("move")
    if isinstance(mv, str):
        mv = [float(v) for v in mv.split(":")]
    st = spatialize(mono, spec.get("space", "room"), float(spec.get("dist", 0.2)), float(spec.get("pan", 0.0)), mv, int(spec.get("seed", 1)))
    tail = float(spec.get("tail", 1.5))
    st = fit(st, d + tail)
    k = min(N(0.03), len(st) // 4)
    st[-k:] *= np.linspace(1, 0, k)[:, None]
    m = np.max(np.abs(st)) + 1e-12
    return (st * (10 ** (float(spec.get("peak_db", -1)) / 20) / m)).astype(np.float32)


def room_tone(space, d, seed=1):
    rng = np.random.default_rng(seed)
    base = filt(pink(N(d), rng), "lowpass", {"cave": 250, "outdoor": 1800}.get(space, 500)) * 0.2
    st = np.stack([base, np.roll(base, 997)], axis=1)
    return (st / (np.max(np.abs(st)) + 1e-9) * 0.3).astype(np.float32)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    r = sp.add_parser("render")
    r.add_argument("--spec")
    r.add_argument("--type")
    r.add_argument("--dur", type=float, default=3)
    r.add_argument("--seed", type=int, default=1)
    r.add_argument("--space", default="room")
    r.add_argument("--dist", type=float, default=0.2)
    r.add_argument("--pan", type=float, default=0.0)
    r.add_argument("--move")
    r.add_argument("--params", default="{}", help='JSON, e.g. {"surface":"tile"}')
    r.add_argument("-o", "--out", required=True)
    rt = sp.add_parser("room")
    rt.add_argument("--space", default="room")
    rt.add_argument("--dur", type=float, default=30)
    rt.add_argument("-o", "--out", required=True)
    sp.add_parser("list")
    a = ap.parse_args(argv)
    if a.cmd == "list":
        print(json.dumps({k: (v.__doc__ or "").strip().split("\n")[0] for k, v in EFFECTS.items()}, ensure_ascii=False, indent=1))
        return
    if a.cmd == "room":
        wavfile.write(a.out, SR, room_tone(a.space, a.dur))
        print(json.dumps({"ok": True, "out": a.out}))
        return
    spec = json.load(open(a.spec, encoding="utf-8")) if a.spec else {
        "type": a.type, "dur": a.dur, "seed": a.seed, "space": a.space, "dist": a.dist, "pan": a.pan,
        "move": a.move, "params": json.loads(a.params)}
    y = render(spec)
    wavfile.write(a.out, SR, y)
    print(json.dumps({"ok": True, "out": a.out, "seconds": round(len(y) / SR, 2), "type": spec["type"]}))


if __name__ == "__main__":
    main()
