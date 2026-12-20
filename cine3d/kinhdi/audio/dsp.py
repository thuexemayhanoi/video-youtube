"""Kinh dị · DSP primitives for procedural SFX and music (numpy/scipy only, offline, seeded).

Conventions: SR = 48 kHz, mono signals are float64 1-D, stereo is (N, 2).
Loopable assets are built *circularly*: every noise is filtered with a warm-up taken from its own end,
modulation curves are periodic, events and reverb tails wrap around modulo the loop length, so the
file's last sample flows into its first one (no crossfade, no level dip at the seam).

Ideas ported from cine3d/tools/audio.py (bed/loop_env/bell) and the Lemo-Opuscar sfx primitives
(creak/thump/step/heartbeat formulas); re-implemented here so the kit does not depend on an external checkout.
"""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, iirpeak, tf2sos

SR = 48000


# ------------------------------------------------------------------ basics
def R(seed): return np.random.default_rng(seed)
def n_(d): return int(round(d * SR))
def t_(d): return np.arange(n_(d)) / SR
def db(x): return 10 ** (x / 20)
def norm(x, p=1.0):
    m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def rms(x): return float(np.sqrt(np.mean(np.square(x)) + 1e-20))

def sos_bp(lo, hi, o=2): return butter(o, [max(lo, 10), min(hi, SR / 2 - 100)], 'band', fs=SR, output='sos')
def sos_lp(f, o=2): return butter(o, min(f, SR / 2 - 100), 'low', fs=SR, output='sos')
def sos_hp(f, o=2): return butter(o, max(f, 5), 'high', fs=SR, output='sos')
def sos_peak(f, q):
    b, a = iirpeak(min(f, SR / 2 - 200), q, fs=SR); return tf2sos(b, a)

def filt(x, sos, circ=False, warm=1.5):
    """IIR filter along axis 0. circ=True: warm up on the signal's own tail so the result is periodic."""
    if not circ: return sosfilt(sos, x, axis=0)
    m = min(len(x), n_(warm)); y = sosfilt(sos, np.concatenate([x[-m:], x], axis=0), axis=0); return y[m:]

def bp(x, lo, hi, o=2, circ=False): return filt(x, sos_bp(lo, hi, o), circ)
def lp(x, f, o=2, circ=False): return filt(x, sos_lp(f, o), circ)
def hp(x, f, o=2, circ=False): return filt(x, sos_hp(f, o), circ)
def peak(x, f, q, circ=False): return filt(x, sos_peak(f, q), circ)

def resonate(x, modes, circ=False):
    """Parallel resonator bank: modes = [(freq, q, gain), ...]"""
    y = np.zeros_like(x)
    for f, q, g in modes: y += g * peak(x, f, q, circ)
    return y


# ------------------------------------------------------------------ noises (length n samples)
def white(n, r): return r.standard_normal(n)
def pink(n, r, circ=False):
    """1/f noise by spectral shaping (always periodic in n — fine for one-shots too)."""
    w = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1]
    y = np.fft.irfft(w / np.sqrt(f), n); return y / (y.std() + 1e-12)
def brown(n, r):
    w = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f = np.maximum(f, 15.0)
    y = np.fft.irfft(w / f, n); return y / (y.std() + 1e-12)
def shaped(n, r, lo, hi):
    """Band-limited noise via FFT brick-ish band (soft edges) — periodic."""
    w = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    y = np.fft.irfft(w * g, n); return y / (y.std() + 1e-12)


# ------------------------------------------------------------------ control curves
def curve(n, rate, r, lo=0.0, hi=1.0, periodic=True):
    """Smooth random curve with about `rate` control points per second, mapped to [lo, hi].
    periodic=True → trigonometric interpolation, so the curve's end meets its start."""
    k = max(4, int(n / SR * rate))
    v = r.standard_normal(k)
    if periodic:
        F = np.fft.rfft(v); full = np.zeros(n // 2 + 1, complex); m = min(len(F), len(full)); full[:m] = F[:m]
        y = np.fft.irfft(full, n)
    else:
        xs = np.linspace(0, n - 1, k); y = np.interp(np.arange(n), xs, v)
        y = sosfilt(sos_lp(max(rate, .5), 2), y);
    y = (y - y.min()) / (np.ptp(y) + 1e-12); return lo + (hi - lo) * y

def lfo(n, cycles, phase=0.0):
    """Periodic sine with an integer number of cycles over n samples (0..1)."""
    return .5 + .5 * np.sin(2 * np.pi * cycles * np.arange(n) / n + phase)


# ------------------------------------------------------------------ oscillators
def phase_of(freq, n=None):
    f = np.broadcast_to(freq, (n,)) if np.ndim(freq) == 0 else freq
    return 2 * np.pi * np.cumsum(f) / SR

def sine(freq, d, ph0=0.0):
    n = n_(d); return np.sin(phase_of(freq, n)[:n] + ph0) if np.ndim(freq) else np.sin(2 * np.pi * freq * np.arange(n) / SR + ph0)

def _blep(t, dt):
    y = np.zeros_like(t)
    a = t < dt; x = t[a] / dt[a] if np.ndim(dt) else t[a] / dt; y[a] = x + x - x * x - 1
    b = t > 1 - dt; x = (t[b] - 1) / (dt[b] if np.ndim(dt) else dt); y[b] = x * x + x + x + 1
    return y

def saw(freq, n):
    """Band-limited sawtooth (polyBLEP) with per-sample frequency array or scalar."""
    f = np.broadcast_to(np.asarray(freq, float), (n,)) if np.ndim(freq) == 0 else np.asarray(freq, float)[:n]
    dt = f / SR; ph = np.cumsum(dt) % 1.0
    return 2 * ph - 1 - _blep(ph, dt)

def square(freq, n, pw=.5):
    f = np.broadcast_to(np.asarray(freq, float), (n,)) if np.ndim(freq) == 0 else np.asarray(freq, float)[:n]
    dt = f / SR; ph = np.cumsum(dt) % 1.0
    s = np.where(ph < pw, 1.0, -1.0); s += _blep(ph, dt); s -= _blep((ph + 1 - pw) % 1.0, dt); return s

def vibrato(n, f0, depth=.006, rate=5.2, delay=.25, r=None):
    t = np.arange(n) / SR; ramp = np.clip((t - delay) / .4, 0, 1)
    jit = 0 if r is None else (curve(n, 3, r, -1, 1, periodic=False) * .002)
    return f0 * (1 + depth * ramp * np.sin(2 * np.pi * rate * t + (0 if r is None else r.random() * 6)) + jit)


# ------------------------------------------------------------------ envelopes
def adsr(n, a=.01, d=.1, s=.7, r=.2, hold=None):
    """hold = seconds before release starts (defaults to n - r)."""
    t = np.arange(n) / SR; T = n / SR; h = (T - r) if hold is None else hold
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    rel = np.clip(1 - (t - h) / max(r, 1e-4), 0, 1); e = e * np.where(t > h, rel, 1.0)
    return e

def env_exp(n, tau, a=.0005):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / tau)

def fade(x, fi=.01, fo=.01):
    x = x.copy(); a, b = n_(fi), n_(fo)
    if a: x[:a] *= np.linspace(0, 1, a)[:, None] if x.ndim == 2 else np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)[:, None] if x.ndim == 2 else np.linspace(1, 0, b)
    return x


# ------------------------------------------------------------------ stereo, placement, mixing
def pan(x, p=0.0):
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.4142

def st(l, r_): return np.stack([l, r_], 1)

def place(buf, x, at, gain=1.0, p=0.0, circ=False):
    """Add mono (pan p) or stereo x into stereo buf at time `at` s. circ: wrap past the end to the start."""
    y = (pan(x, p) if x.ndim == 1 else x) * gain
    s = n_(at); N = len(buf)
    if circ:
        s %= N; i = 0
        while i < len(y):
            k = min(len(y) - i, N - s); buf[s:s + k] += y[i:i + k]; i += k; s = 0
        return
    if s >= N: return
    if s < 0: y = y[-s:]; s = 0
    e = min(N, s + len(y)); buf[s:e] += y[:e - s]

def wrap(x, L):
    """Fold everything past L samples back onto the start (circular)."""
    y = x[:L].copy(); i = L
    while i < len(x):
        k = min(len(x) - i, L); y[:k] += x[i:i + k]; i += k
    return y

def width(x, amount=.5):
    """Mid/side width: amount 0 = mono, 1 = as is, >1 wider."""
    m = (x[:, 0] + x[:, 1]) / 2; s = (x[:, 0] - x[:, 1]) / 2 * amount; return st(m + s, m - s)

def haas(x, ms=12, p=0.0):
    d = n_(ms / 1000); y = np.zeros((len(x) + d, 2)); a = (p + 1) * np.pi / 4
    y[:len(x), 0] += x * np.cos(a) * 1.41; y[d:, 1] += x * np.sin(a) * 1.41
    return y if p <= 0 else y[:, ::-1]


# ------------------------------------------------------------------ reverb (convolution with generated IRs)
_IR = {}
def make_ir(rt60=1.2, pre=.012, damp=6000, early=8, size=1.0, bright=1.0, seed=11, length=None):
    """Stereo impulse response: sparse early reflections + exponentially decaying decorrelated noise
    whose high end darkens over time (frequency-dependent decay)."""
    key = (rt60, pre, damp, early, size, bright, seed, length)
    if key in _IR: return _IR[key]
    r = R(seed); L = n_(length or min(rt60 * 1.15 + pre, 7)); t = np.arange(L) / SR
    ir = np.zeros((L, 2))
    for ch in range(2):
        nz = r.standard_normal(L)
        lo = lp(nz, max(damp * .25, 300)); hi_ = nz - lo
        dec_lo = np.exp(-6.91 * t / rt60); dec_hi = np.exp(-6.91 * t / (rt60 * .45 / bright))
        tail = lo * dec_lo + hi_ * dec_hi * bright
        tail = lp(tail, damp, 1)
        onset = np.clip((t - pre) / .02, 0, 1) ** 2; ir[:, ch] = tail * onset * .35
        for k in range(early):
            dt_ = pre * .5 + r.random() * .06 * size; i = n_(dt_)
            if i < L: ir[i, ch] += (r.random() * .8 + .2) * (1 - dt_ / (.09 * size + pre)) * (1 if r.random() > .3 else -1)
    ir /= np.sqrt((ir ** 2).sum() / 2) + 1e-12
    _IR[key] = ir; return ir

def reverb(x, ir, wet=.3, dry=1.0, circ=False):
    """x mono or stereo → stereo. Linear mode returns a longer signal (tail included)."""
    xs = pan(x, 0) / 1.4142 if x.ndim == 1 else x
    y = np.stack([fftconvolve(xs[:, c], ir[:, c]) for c in range(2)], 1)
    out = np.zeros_like(y); out[:len(xs)] += xs * dry; out += y * wet
    return wrap(out, len(xs)) if circ else out

ROOMS = {
    'small':   dict(rt60=.45, pre=.004, damp=7000, early=10, size=.4),
    'room':    dict(rt60=.8, pre=.008, damp=6500, early=10, size=.7),
    'wood':    dict(rt60=.7, pre=.006, damp=3800, early=12, size=.6),
    'hall':    dict(rt60=2.6, pre=.028, damp=5200, early=12, size=1.8),
    'church':  dict(rt60=4.0, pre=.035, damp=4200, early=10, size=2.2),
    'alley':   dict(rt60=1.3, pre=.006, damp=6000, early=16, size=1.1, bright=1.2),
    'street':  dict(rt60=1.1, pre=.02, damp=5000, early=8, size=1.6),
    'outdoor': dict(rt60=1.6, pre=.03, damp=2800, early=4, size=3.0, bright=.6),
    'forest':  dict(rt60=1.2, pre=.02, damp=4000, early=6, size=2.0, bright=.8),
    'valley':  dict(rt60=3.2, pre=.06, damp=2400, early=5, size=4.0, bright=.5),
    'sea':     dict(rt60=2.4, pre=.05, damp=2200, early=3, size=4.0, bright=.5),
    'cabin':   dict(rt60=.35, pre=.003, damp=5000, early=10, size=.35),
    'plate':   dict(rt60=3.5, pre=.02, damp=7000, early=0, size=1.0, bright=1.1),
    'huge':    dict(rt60=6.5, pre=.05, damp=3500, early=6, size=3.0, bright=.7),
}
def room(name, seed=11): return make_ir(seed=seed, **ROOMS[name])

def distance(x, d, circ=False):
    """Air absorption + level for a source at d metres (1 m reference)."""
    f = max(1200, 16000 / (1 + d / 25)); y = lp(x, f, 1, circ=circ); return y / max(1, d) ** .8


# ------------------------------------------------------------------ dynamics
def softclip(x, drive=1.0): return np.tanh(x * drive) / np.tanh(drive)

def limiter(x, ceil=.84, look=.004, rel=.06):
    """Look-ahead peak limiter (stereo-linked). ceil is linear sample peak."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    pk = np.abs(x).max(1) if x.ndim == 2 else np.abs(x); n = n_(look)
    m = maximum_filter1d(pk, 2 * n + 1); g = np.minimum(1, ceil / np.maximum(m, 1e-9))
    g = np.minimum(g, uniform_filter1d(g, n * 2 + 1))
    g = np.minimum(g, uniform_filter1d(g, n_(rel)))   # smooth release
    return x * (g[:, None] if x.ndim == 2 else g)


# ------------------------------------------------------------------ building blocks for SFX
def impulses(n, rate, r, amp_pow=2.0, jitter=True):
    """Poisson impulse train (rate per second), amplitudes ~ U^amp_pow, random sign."""
    k = r.poisson(rate * n / SR); x = np.zeros(n)
    idx = r.integers(0, n, k); x[idx] += (r.random(k) ** amp_pow) * np.where(r.random(k) > .5, 1, -1)
    return x

def grains(n, rate, r, kernels, amp_pow=2.0, rate_curve=None):
    """Dense granular texture: impulses convolved with a random choice of short kernels (circular)."""
    out = np.zeros(n)
    for kern in kernels:
        imp = impulses(n, rate / len(kernels), r, amp_pow)
        if rate_curve is not None: imp *= rate_curve
        y = fftconvolve(imp, kern); out += wrap(y[:, None], n)[:, 0] if len(y) > n else y[:n]
    return out

def click_kernel(r, f_lo=1500, f_hi=7000, dur=.004):
    n = n_(dur); x = r.standard_normal(n) * np.exp(-np.arange(n) / (n / 4)); return bp(x, f_lo, f_hi)

def ping_kernel(f, tau=.01, dur=None, ph=0.0):
    d = dur or tau * 6; t = t_(d); return np.sin(2 * np.pi * f * t + ph) * np.exp(-t / tau)

def modal(freqs, amps, taus, d, r=None, strike=.0006):
    """Struck object: sum of exponentially decaying partials + a noise strike."""
    t = t_(d); y = np.zeros_like(t)
    for f, a, tau in zip(freqs, amps, taus):
        if f < SR / 2 - 500: y += a * np.sin(2 * np.pi * f * t + (r.random() * 6 if r is not None else 0)) * np.exp(-t / tau)
    if r is not None and strike:
        nn = n_(strike * 8); y[:nn] += r.standard_normal(nn) * np.exp(-np.arange(nn) / n_(strike)) * .5
    return y * np.minimum(1, t / .0004)

def bell(f, d=4.0, tau=1.6, r=None, partials=None, bright=1.0):
    P = partials or [(.5, .35, 1.4), (1, 1, 1), (1.19, .55, .7), (1.56, .45, .55), (2.0, .4, .45), (2.51, .3, .3), (2.66, .2, .28), (3.01, .18, .2), (4.1, .12 * bright, .12)]
    return modal([f * k for k, _, _ in P], [a for _, a, _ in P], [tau * tt for _, _, tt in P], d, r)

def thump(f=70, d=.35, tau=.07, r=None, noise=.5):
    t = t_(d); y = np.sin(2 * np.pi * f * t * (1 - .3 * t)) * np.exp(-t / tau)
    if r is not None: y += lp(r.standard_normal(len(t)), 300) * np.exp(-t / (tau * .3)) * noise
    return y

def stick_slip(d, f_curve, r, jitter=.25, body=((420, 6, 1.), (980, 8, .7), (1900, 10, .5), (3100, 12, .3)), sharp=1.0):
    """Creak: irregular pulse train (stick-slip friction) at an instantaneous rate f_curve(Hz), through a body resonator bank."""
    n = n_(d); f = np.broadcast_to(f_curve, (n,)) if np.ndim(f_curve) == 0 else f_curve[:n]
    f = f * (1 + jitter * (curve(n, 25, r, -1, 1, periodic=False)))
    ph = np.cumsum(f / SR); idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
    x = np.zeros(n); x[idx] = (.6 + .4 * r.random(len(idx))) * np.where(r.random(len(idx)) > .5, 1, -1)
    x = lp(x, 6000 * sharp, 1)
    return lp(resonate(x, body), 2500 + 4000 * sharp, 2)

def formant_voice(f0, n, vowel, r, breath=.06):
    """Glottal source at per-sample f0 through vowel formants (vowel = [(F, bw, gain)...])."""
    src = saw(f0, n); src = lp(src, 3500, 1) + breath * r.standard_normal(n)
    y = np.zeros(n)
    for F, bw, g in vowel: y += g * peak(src, F, F / bw)
    return y

VOWELS = {
    'a': [(800, 80, 1.0), (1150, 90, .5), (2900, 120, .25), (3900, 130, .1)],
    'o': [(450, 70, 1.0), (800, 80, .45), (2830, 100, .12)],
    'u': [(325, 50, 1.0), (700, 60, .25), (2530, 170, .05)],
    'e': [(400, 60, 1.0), (1700, 90, .4), (2600, 100, .25)],
    'i': [(290, 50, 1.0), (1870, 90, .25), (2800, 120, .2)],
    'ah_low': [(650, 80, 1.0), (1080, 90, .45), (2650, 120, .2)],
}

def walla(d, voices, r, circ=True, f0_range=(95, 240), syll=(.09, .28), level_curve=None):
    """Unintelligible crowd babble: each voice is a chain of syllables with random vowel formants,
    pitch contour and amplitude; voices spread across the stereo field."""
    n = n_(d); out = np.zeros((n, 2)); keys = list('aoueia')
    for v in range(voices):
        f0b = r.uniform(*f0_range); p = r.uniform(-.85, .85); g = r.uniform(.4, 1.0); y = np.zeros(n + SR)
        t = r.random() * .5
        while t < d:
            ln = r.uniform(*syll); m = n_(ln + .06)
            if r.random() < .16: t += ln + r.uniform(.2, 1.2); continue   # pause between phrases
            f0 = f0b * (1 + .12 * np.sin(np.linspace(0, np.pi, m) * r.uniform(-1, 1)) + r.uniform(-.06, .06))
            s = formant_voice(f0, m, VOWELS[keys[r.integers(len(keys))]], r, breath=.12)
            s *= np.sin(np.linspace(0, np.pi, m)) ** 1.5 * r.uniform(.5, 1)
            i = n_(t); y[i:i + m] += s[:len(y) - i]; t += ln * r.uniform(.75, .95)
        y = wrap(y[:, None], n)[:, 0] if circ else y[:n]
        out += pan(y / (rms(y) + 1e-9), p) * g * .1
    return out


# ------------------------------------------------------------------ musical helpers
A4 = 440.0
NOTE = {'C': -9, 'C#': -8, 'Db': -8, 'D': -7, 'D#': -6, 'Eb': -6, 'E': -5, 'F': -4, 'F#': -3, 'Gb': -3, 'G': -2, 'G#': -1, 'Ab': -1, 'A': 0, 'A#': 1, 'Bb': 1, 'B': 2}
def hz(note):
    """'A4', 'Bb2', 'F#5' or a MIDI number."""
    if isinstance(note, (int, float, np.integer, np.floating)): return A4 * 2 ** ((note - 69) / 12)
    nm, o = (note[:2], note[2:]) if len(note) > 2 and note[1] in '#b' else (note[0], note[1:])
    return A4 * 2 ** ((NOTE[nm] + 12 * (int(o) - 4)) / 12)
def midi(note):
    return int(round(69 + 12 * np.log2(hz(note) / A4)))

def additive(f, d, partials, env, detune_cents=0.0, r=None, vib=None):
    """partials: [(ratio, amp, decay_tau or None)], env: array len n or None."""
    n = n_(d); t = np.arange(n) / SR; y = np.zeros(n)
    fb = vib if vib is not None else f
    ph = phase_of(fb, n) if np.ndim(fb) else 2 * np.pi * f * t
    for k, a, tau in partials:
        if (f * k) >= SR / 2 - 1000: continue
        part = a * np.sin(ph * k + (r.random() * 6.28 if r is not None else 0))
        if tau: part *= np.exp(-t / tau)
        y += part
    if detune_cents and r is not None:
        y = y * .7
    return y * (env if env is not None else 1)

def pluck(f, d, r, bright=.6, pos=.18, tau1=1.2, inharm=.0001, partials=24, metal=0.0):
    """Additive plucked string (exact pitch): amplitude ~ sin(k·π·pos)/k, decay faster for high partials."""
    t = t_(d); y = np.zeros_like(t)
    for k in range(1, partials + 1):
        fk = f * k * np.sqrt(1 + inharm * k * k)
        if fk > SR / 2 - 1500: break
        a = abs(np.sin(k * np.pi * pos)) / k ** (1.4 - bright * .8)
        tau = tau1 / (1 + .35 * (k - 1) ** 1.3) * (1 + metal * .5)
        y += a * np.sin(2 * np.pi * fk * t + r.random() * 6.28) * np.exp(-t / tau)
    att = n_(.002); y[:att] *= np.linspace(0, 1, att)
    nz = n_(.008); y[:nz] += r.standard_normal(nz) * np.exp(-np.arange(nz) / n_(.0015)) * .25 * bright
    return y

def bowed(f, d, r, kind='cello', vel=.8, att=.25, rel=.4, vib_depth=.005, vib_rate=5.3):
    """Bowed string: band-limited saw with vibrato + bow noise, through a body formant bank."""
    n = n_(d); fv = vibrato(n, f, vib_depth, vib_rate, delay=min(.35, d * .3), r=r)
    x = saw(fv, n) * .8 + .2 * saw(fv * 1.003, n)
    x += r.standard_normal(n) * .04 * vel
    body = {'cello': [(220, 2.5, .8), (420, 3, 1.), (850, 4, .6), (1600, 5, .4), (3000, 6, .15)],
            'viola': [(350, 3, .8), (700, 3.5, 1.), (1400, 4, .6), (2600, 5, .3)],
            'violin': [(480, 3, .6), (1000, 3.5, 1.), (2400, 4, .8), (3600, 5, .5), (5500, 6, .2)],
            'bass': [(110, 2, 1.), (250, 3, .8), (600, 4, .4), (1200, 5, .2)]}[kind]
    y = resonate(x, body) + .15 * x
    y = lp(y, 2500 + 3500 * vel, 2)
    return y * adsr(n, att, .3, .85, rel)

def reed(f, d, r, att=.12, rel=.35, kind='harmonium'):
    n = n_(d); fv = f * (1 + .0015 * np.sin(2 * np.pi * 4.5 * np.arange(n) / SR))
    if kind == 'harmonium':
        x = square(fv, n, .32) * .6 + square(fv * 1.004, n, .45) * .4; x = lp(x, 2200, 2); x = resonate(x, [(700, 2, .6), (1500, 3, .4)]) + .5 * x
    else:   # clarinet: odd harmonics
        x = square(fv, n, .5); x = lp(x, 1800 + f, 2) + .03 * r.standard_normal(n)
    return x * adsr(n, att, .2, .9, rel)

def brass(f, d, r, att=.04, rel=.12, growl=.0):
    n = n_(d); t = np.arange(n) / SR
    fv = vibrato(n, f, .007, 5.8, delay=.18, r=r) * (1 - .02 * np.exp(-t / .03))
    x = saw(fv, n)
    bright = np.minimum(1, t / (att * 3)) * .8 + .2
    y = lp(x, 900 + 2600 * float(np.mean(bright)), 2) * .7 + resonate(x, [(1200, 3, .5), (2400, 4, .35)])
    if growl: y *= 1 + growl * np.sin(2 * np.pi * 32 * t)
    return y * adsr(n, att, .15, .8, rel)

def breathy(f, d, r, att=.4, rel=.8, air=.6):
    """Flute-like: sine + narrow noise band at the note pitch."""
    n = n_(d); fv = vibrato(n, f, .004, 4.8, delay=.4, r=r)
    tone_ = np.sin(phase_of(fv, n)) + .25 * np.sin(2 * phase_of(fv, n)) + .08 * np.sin(3 * phase_of(fv, n))
    nz = peak(r.standard_normal(n), min(f, 9000), 18) * air + hp(r.standard_normal(n), 3000) * air * .05
    return (tone_ * .8 + nz * 1.5) * adsr(n, att, .3, .85, rel)

def pad(fs, d, r, voices=3, detune=7, bright=.35, att=3.0, rel=3.0, kind='saw'):
    """Detuned chord pad, lowpassed — fs = list of frequencies."""
    n = n_(d); y = np.zeros(n)
    for f in fs:
        for v in range(voices):
            c = (v - (voices - 1) / 2) * detune; fv = f * 2 ** (c / 1200) * (1 + .0015 * np.sin(2 * np.pi * r.uniform(.1, .3) * np.arange(n) / SR + r.random() * 6))
            y += (saw(fv, n) if kind == 'saw' else np.sin(phase_of(fv, n)) + .3 * np.sin(2 * phase_of(fv, n)) + .1 * np.sin(3 * phase_of(fv, n)))
    y = lp(y, 300 + 3000 * bright, 2) if kind == 'saw' else y
    return y / (len(fs) * voices) * adsr(n, att, 1., 1., rel)
