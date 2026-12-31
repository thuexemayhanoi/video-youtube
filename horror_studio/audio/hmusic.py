#!/usr/bin/env python3
"""hmusic.py - original procedural horror score engine (CPU only, numpy + scipy).

Every sound is synthesized from math (oscillators, filtered noise, modal
resonators, synthetic reverb). No samples, no models, no third-party audio:
the output is 100% original and safe for commercial YouTube use.

Usage:
  python hmusic.py render --type drone --dur 30 --key D --intensity 0.6 --seed 7 -o drone.wav
  python hmusic.py render --spec cue.json -o cue.wav
  python hmusic.py types                      # list cue types and their parameters

Output: 48 kHz stereo float32 WAV, peak normalised to -1 dBFS (mix level is set later).
"""
import argparse, json, math, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
NOTE = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6,
        "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}
# Scales (semitones). viet_bac / viet_oan approximate Vietnamese pentatonic modes.
SCALES = {
    "minor": [0, 2, 3, 5, 7, 8, 10], "phrygian": [0, 1, 3, 5, 7, 8, 10],
    "locrian": [0, 1, 3, 5, 6, 8, 10], "chromatic": list(range(12)),
    "whole": [0, 2, 4, 6, 8, 10], "viet_bac": [0, 2, 5, 7, 9], "viet_oan": [0, 3, 5, 7, 10],
}


# ---------------------------------------------------------------- helpers
def n_samples(d):
    return max(1, int(round(d * SR)))


def tvec(d):
    return np.arange(n_samples(d), dtype=np.float64) / SR


def midi_to_hz(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def key_root(key, octave=2):
    return 12 * (octave + 1) + NOTE[key]


def sos_filter(x, kind, fc, order=2):
    fc = np.clip(np.asarray(fc, dtype=float), 20, SR / 2 * 0.95)
    sos = signal.butter(order, fc / (SR / 2), btype=kind, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def sweep_lowpass(x, f_start, f_end, blocks=64):
    """Time-varying one-pole lowpass done in blocks (cheap and smooth enough)."""
    out = np.empty_like(x)
    n = len(x)
    edges = np.linspace(0, n, blocks + 1).astype(int)
    zi = 0.0
    for i in range(blocks):
        f = f_start * (f_end / f_start) ** (i / max(1, blocks - 1))
        a = math.exp(-2 * math.pi * f / SR)
        seg = x[edges[i]:edges[i + 1]]
        y, zf = signal.lfilter([1 - a], [1, -a], seg, zi=[zi * a] if np.isscalar(zi) else zi)
        out[edges[i]:edges[i + 1]] = y
        zi = zf
    return out


def env_ar(n, attack, release, curve=2.0):
    e = np.ones(n)
    a = min(n, int(attack * SR))
    r = min(n - a, int(release * SR))
    if a > 0:
        e[:a] = np.linspace(0, 1, a) ** curve
    if r > 0:
        e[n - r:] *= np.linspace(1, 0, r) ** curve
    return e


def env_exp(n, decay):
    return np.exp(-np.arange(n) / (decay * SR))


def saw(freq, d, partials=48, phase=0.0):
    """Band-limited sawtooth by additive synthesis (freq may be an array)."""
    t = tvec(d)
    f = np.broadcast_to(np.asarray(freq, dtype=float), t.shape)
    ph = 2 * np.pi * np.cumsum(f) / SR + phase
    k_max = int(min(partials, (SR / 2) / max(20.0, float(np.max(f)))))
    out = np.zeros_like(t)
    for k in range(1, max(2, k_max) + 1):
        out += np.sin(k * ph) / k
    return out * (2 / np.pi)


def sine(freq, d, phase=0.0):
    t = tvec(d)
    f = np.broadcast_to(np.asarray(freq, dtype=float), t.shape)
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)


def pink(n, rng):
    w = rng.standard_normal(n)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    p = signal.lfilter(b, a, w)
    return p / (np.max(np.abs(p)) + 1e-9)


def lfo(d, rate, depth=1.0, phase=0.0):
    return depth * np.sin(2 * np.pi * rate * tvec(d) + phase)


def stereo(mono, width=0.3, rng=None, delay_ms=11.0):
    """Haas-style widening with decorrelation."""
    dl = int(delay_ms * SR / 1000)
    L = mono.copy()
    R = np.concatenate([np.zeros(dl), mono[:-dl]]) if dl > 0 else mono.copy()
    mid = (L + R) / 2
    side = (L - R) / 2 * width * 2
    return np.stack([mid + side, mid - side], axis=1)


def pan(mono, p):
    """p in [-1, 1]; constant-power."""
    a = (p + 1) * math.pi / 4
    return np.stack([mono * math.cos(a), mono * math.sin(a)], axis=1)


def reverb_ir(rt60=3.0, predelay=0.02, damp=4000.0, seed=1):
    rng = np.random.default_rng(seed)
    n = n_samples(rt60 * 1.2)
    t = np.arange(n) / SR
    decay = np.exp(-6.9078 * t / rt60)
    irs = []
    for ch in range(2):
        noise = rng.standard_normal(n) * decay
        noise = sos_filter(noise, "lowpass", damp, 1)
        # early reflections
        for _ in range(12):
            i = int(rng.uniform(0.003, 0.08) * SR)
            if i < n:
                noise[i] += rng.uniform(-0.8, 0.8)
        irs.append(np.concatenate([np.zeros(int(predelay * SR)), noise]))
    ir = np.stack(irs, axis=1)
    return ir / np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True) + 1e-9)


def reverb(x, rt60=3.0, wet=0.35, predelay=0.02, damp=4000.0, seed=1):
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    ir = reverb_ir(rt60, predelay, damp, seed)
    tail = ir.shape[0]
    y = np.zeros((x.shape[0] + tail - 1, 2))
    for c in range(2):
        y[:, c] = signal.fftconvolve(x[:, c], ir[:, c])
    dry = np.vstack([x, np.zeros((tail - 1, 2))])
    return dry * (1 - wet) + y * wet * 0.5


def fit(x, d):
    n = n_samples(d)
    if x.shape[0] >= n:
        return x[:n]
    pad = np.zeros((n - x.shape[0],) + x.shape[1:])
    return np.concatenate([x, pad])


def normalize(x, peak_db=-1.0):
    m = np.max(np.abs(x)) + 1e-12
    return x * (10 ** (peak_db / 20) / m)


def soft_clip(x, drive=1.5):
    return np.tanh(x * drive) / np.tanh(drive)


# ---------------------------------------------------------------- voices
def string_voice(midi, d, rng, voices=5, detune=12.0, vib=0.18, bright=1800.0):
    out = np.zeros(n_samples(d))
    f0 = midi_to_hz(midi)
    for v in range(voices):
        cents = rng.uniform(-detune, detune)
        f = f0 * 2 ** (cents / 1200) * (1 + 0.003 * lfo(d, rng.uniform(4.5, 6.0), vib, rng.uniform(0, 6)))
        out += saw(f, d, partials=40, phase=rng.uniform(0, 6.28))
    out = sos_filter(out / voices, "lowpass", bright, 2)
    bow = sos_filter(pink(len(out), rng), "bandpass", [f0 * 2, min(f0 * 8, 9000)], 1) * 0.08
    return out + bow


def bell(midi, d, rng, decay=3.0, inharm=(1.0, 2.76, 5.40, 8.93, 13.34), detune=0.4):
    """Inharmonic modal bell / music-box tine (also used as temple bell)."""
    t = tvec(d)
    f0 = midi_to_hz(midi)
    out = np.zeros_like(t)
    for i, r in enumerate(inharm):
        amp = 1.0 / (1 + i * 0.9)
        beat = 1 + detune * 1e-3 * (i + 1)
        dec = decay / (1 + i * 0.6)
        out += amp * np.exp(-t / dec) * (np.sin(2 * np.pi * f0 * r * t) + 0.3 * np.sin(2 * np.pi * f0 * r * beat * t))
    strike = sos_filter(rng.standard_normal(len(t)) * np.exp(-t / 0.004), "highpass", 2000, 1) * 0.2
    return out + strike


def modal_hit(freqs, d, decays, rng, amp=None):
    t = tvec(d)
    out = np.zeros_like(t)
    amp = amp or [1.0] * len(freqs)
    for f, dc, a in zip(freqs, decays, amp):
        out += a * np.exp(-t / dc) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))
    return out


def sub_boom(d, f_start=70, f_end=28, decay=1.6):
    t = tvec(d)
    f = f_end + (f_start - f_end) * np.exp(-t / 0.25)
    return sine(f, d) * np.exp(-t / decay)


# ---------------------------------------------------------------- cue types
def cue_drone(dur, key="D", intensity=0.5, seed=1, scale="minor", **_):
    rng = np.random.default_rng(seed)
    root = key_root(key, 1)
    d = dur
    sub = sine(midi_to_hz(root) * (1 + 0.002 * lfo(d, 0.07)), d) * 0.32  # felt, not heard: keep phone-safe
    fifth = sine(midi_to_hz(root + 7), d) * 0.25 * (0.6 + 0.4 * lfo(d, 0.05, 1, 1))
    beat = sine(midi_to_hz(root + 12) * 1.004, d) * 0.15 + sine(midi_to_hz(root + 12), d) * 0.15
    strings = string_voice(root + 12, d, rng, voices=4, detune=18, bright=600 + 900 * intensity) * 0.35
    air = sweep_lowpass(pink(n_samples(d), rng), 300, 300 + 2500 * intensity) * 0.25
    air *= 0.5 + 0.5 * (0.5 + 0.5 * lfo(d, 0.03, 1, rng.uniform(0, 6)))
    tritone = sine(midi_to_hz(root + 6 + 24), d) * 0.04 * intensity * (0.5 + 0.5 * lfo(d, 0.11))
    mono = (sub + fifth + beat + strings + air + tritone) * env_ar(n_samples(d), min(4, d / 4), min(4, d / 4), 1.5)
    mono = sos_filter(mono, "highpass", 30, 2)
    return reverb(stereo(mono, 0.6), rt60=5.0, wet=0.45, seed=seed)


def cue_tension_bed(dur, key="D", intensity=0.6, seed=1, scale="phrygian", **_):
    rng = np.random.default_rng(seed)
    root = key_root(key, 2)
    sc = SCALES.get(scale, SCALES["phrygian"])
    mono = np.zeros(n_samples(dur))
    for semi in [0, sc[1], 6, 12]:
        v = string_voice(root + semi, dur, rng, voices=4, detune=22, bright=900 + 1500 * intensity)
        mono += v * (0.25 if semi else 0.4)
    # slow crescendo with tremolo that speeds up (anxiety)
    t = tvec(dur)
    rate = 2 + 6 * intensity * (t / dur)
    trem = 0.75 + 0.25 * np.sin(2 * np.pi * np.cumsum(rate) / SR)
    mono *= trem * (0.4 + 0.6 * (t / dur) ** 1.5)
    ticks = np.zeros_like(mono)
    for s in np.arange(rng.uniform(0.5, 2), dur - 0.5, rng.uniform(1.6, 3.2)):
        i = int(s * SR)
        hit = modal_hit([midi_to_hz(root + 36 + rng.choice(sc))], 1.2, [0.35], rng)
        ticks[i:i + len(hit)] += hit[:len(ticks) - i] * 0.12
    mono = (mono + ticks) * env_ar(len(mono), min(3, dur / 4), min(2, dur / 5))
    return reverb(stereo(mono, 0.5), rt60=3.5, wet=0.35, seed=seed)


def cue_pulse(dur, key="D", intensity=0.5, seed=1, bpm=56, **_):
    """Heartbeat-like low pulse that accelerates with intensity."""
    rng = np.random.default_rng(seed)
    mono = np.zeros(n_samples(dur) + SR)
    t = 0.3
    while t < dur:
        prog = t / dur
        cur_bpm = bpm * (1 + intensity * prog)
        for off, amp in [(0, 1.0), (0.18, 0.6)]:
            i = int((t + off) * SR)
            hit = sub_boom(0.5, 90, 38, 0.12) * amp
            mono[i:i + len(hit)] += hit
        t += 60 / cur_bpm
    mono = mono[:n_samples(dur)]
    mono = sos_filter(mono, "lowpass", 180, 2) * 1.4
    pad = fit(cue_drone(dur, key, intensity * 0.6, seed), dur)[:, 0] * 0.25
    return reverb(stereo(mono + pad, 0.2), rt60=1.8, wet=0.2, seed=seed)


def cue_musicbox(dur, key="A", intensity=0.3, seed=1, scale="minor", bpm=72, **_):
    """Detuned, slowing music-box lullaby (original melody generated from seed)."""
    rng = np.random.default_rng(seed)
    sc = SCALES.get(scale, SCALES["minor"])
    root = key_root(key, 5)
    mono = np.zeros(n_samples(dur) + 4 * SR)
    t, step, deg = 0.4, 60 / bpm, 0
    phrase = [int(x) for x in rng.integers(-2, 3, 8)]
    k = 0
    while t < dur - 0.5:
        deg = max(-3, min(9, deg + phrase[k % 8]))
        k += 1
        o, idx = divmod(deg, len(sc))
        midi = root + 12 * o + sc[idx]
        warp = 1 + rng.normal(0, 0.006) - 0.02 * intensity * (t / dur)  # running-down spring
        note = bell(midi + 12 * math.log2(warp), 2.5, rng, decay=1.2, inharm=(1, 3.01, 5.3, 8.6))
        i = int(t * SR)
        mono[i:i + len(note)] += note * 0.4
        t += step * (1 + 0.6 * intensity * (t / dur) ** 2) * rng.choice([1, 1, 1, 2])
    mono = mono[:n_samples(dur)]
    mono = sos_filter(mono, "highpass", 250, 1)
    return reverb(stereo(mono, 0.4), rt60=2.8, wet=0.4, damp=6000, seed=seed)


def cue_stinger(dur=4.0, key="D", intensity=0.9, seed=1, **_):
    """Jump-scare hit: dissonant cluster stab + noise burst + sub drop + long tail."""
    rng = np.random.default_rng(seed)
    d = max(dur, 2.5)
    root = key_root(key, 3)
    n = n_samples(d)
    hit = np.zeros(n)
    for semi in [0, 1, 6, 11, 13, 18]:
        v = string_voice(root + semi, d, rng, voices=3, detune=30, bright=4000)
        hit += v
    e = np.exp(-tvec(d) / (0.35 + 0.4 * (1 - intensity)))
    e[:int(0.004 * SR)] = np.linspace(0, 1, int(0.004 * SR))
    hit = hit / 6 * e
    burst = sos_filter(rng.standard_normal(n), "bandpass", [500, 7000], 1) * np.exp(-tvec(d) / 0.12) * 0.6
    boom = sub_boom(d, 80, 30, 1.2) * 0.9
    mono = soft_clip((hit + burst + boom) * (0.8 + intensity), 2.0)
    return reverb(stereo(mono, 0.5), rt60=4.0, wet=0.4, predelay=0.0, seed=seed)


def cue_riser(dur=6.0, key="D", intensity=0.8, seed=1, **_):
    """Rising noise + glissando cluster that ends abruptly (cut on the scare)."""
    rng = np.random.default_rng(seed)
    t = tvec(dur)
    prog = t / dur
    noise = sweep_lowpass(rng.standard_normal(len(t)), 200, 9000) * prog ** 2 * 0.5
    root = key_root(key, 3)
    gl = np.zeros(len(t))
    for semi in [0, 1, 7]:
        f = midi_to_hz(root + semi) * 2 ** (prog * (1 + intensity))
        gl += saw(f, dur, partials=30)
    gl = sos_filter(gl / 3, "lowpass", 3000, 1) * prog ** 1.6
    trem = 0.7 + 0.3 * np.sin(2 * np.pi * np.cumsum(3 + 15 * prog) / SR)
    mono = (noise + gl * 0.6) * trem
    mono[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
    return stereo(mono, 0.7) + 0.0


def cue_reverse_swell(dur=3.0, key="D", intensity=0.6, seed=1, **_):
    rng = np.random.default_rng(seed)
    hit = bell(key_root(key, 4), dur, rng, decay=dur / 2) + modal_hit([midi_to_hz(key_root(key, 2))], dur, [dur / 2], rng)
    wet = reverb(stereo(hit, 0.6), rt60=dur, wet=0.8, seed=seed)[:n_samples(dur)]
    return wet[::-1] * np.linspace(0.2, 1, n_samples(dur))[:, None] ** 2


def cue_granular(dur, key="D", intensity=0.5, seed=1, **_):
    """Scattered metallic/glass grains - 'something is moving in the dark'."""
    rng = np.random.default_rng(seed)
    out = np.zeros((n_samples(dur) + SR, 2))
    count = int(dur * (3 + 20 * intensity))
    for _ in range(count):
        s = rng.uniform(0, dur)
        g = bell(rng.uniform(70, 100), rng.uniform(0.05, 0.4), rng, decay=rng.uniform(0.03, 0.2))
        g *= np.hanning(len(g))
        i = int(s * SR)
        out[i:i + len(g)] += pan(g * rng.uniform(0.05, 0.3), rng.uniform(-1, 1))
    out = out[:n_samples(dur)]
    out += fit(cue_drone(dur, key, intensity * 0.4, seed), dur) * 0.4
    return reverb(out, rt60=4.5, wet=0.5, seed=seed)


def cue_folk_lament(dur, key="D", intensity=0.5, seed=1, scale="viet_oan", **_):
    """Monochord (dan bau-like) glides over a temple-bell + drone bed. Original, synthesized."""
    rng = np.random.default_rng(seed)
    sc = SCALES.get(scale, SCALES["viet_oan"])
    root = key_root(key, 4)
    n = n_samples(dur)
    mono = np.zeros(n + 4 * SR)
    t = 1.0
    while t < dur - 2:
        midi = root + sc[int(rng.integers(0, len(sc)))] + 12 * int(rng.integers(-1, 1))
        nd = rng.uniform(1.4, 3.0)
        tt = tvec(nd)
        bend = np.where(tt < 0.35, -1.0 + tt / 0.35, 0) + 0.25 * np.sin(2 * np.pi * 5.2 * tt) * (tt > 0.6)
        f = midi_to_hz(midi + bend * rng.choice([1.0, 2.0]))
        ph = 2 * np.pi * np.cumsum(f) / SR
        tone = np.sin(ph) * 0.2 + np.sin(2 * ph) * 0.7 + np.sin(3 * ph) * 0.15  # 2nd-harmonic 'flageolet'
        tone *= np.exp(-tt / (nd * 0.6)) * env_ar(len(tt), 0.01, 0.2)
        i = int(t * SR)
        mono[i:i + len(tone)] += tone * 0.35
        t += nd * rng.uniform(0.8, 1.3)
    mono = mono[:n]
    bells = np.zeros(n + 8 * SR)
    for s in np.arange(0.2, dur, rng.uniform(7, 11)):
        b = bell(key_root(key, 3), 8, rng, decay=4.0, inharm=(1.0, 2.0, 2.98, 4.16, 5.43, 6.8))
        i = int(s * SR)
        bells[i:i + len(b)] += b * 0.18
    mono = mono + bells[:n]
    bed = fit(cue_drone(dur, key, intensity * 0.5, seed), dur)
    return fit(reverb(stereo(mono, 0.5), rt60=4.0, wet=0.4, seed=seed), dur) + bed * 0.5


def cue_silence_room(dur, key="D", intensity=0.2, seed=1, **_):
    """'Room tone' that is almost silence: used for the quiet beat before a scare."""
    rng = np.random.default_rng(seed)
    n = n_samples(dur)
    tone = sos_filter(pink(n, rng), "lowpass", 400, 2) * 0.08
    hum = sine(50, dur) * 0.01 + sine(100, dur) * 0.006
    return stereo(tone + hum, 0.8)


CUES = {
    "drone": cue_drone, "tension_bed": cue_tension_bed, "pulse": cue_pulse,
    "musicbox": cue_musicbox, "stinger": cue_stinger, "riser": cue_riser,
    "reverse_swell": cue_reverse_swell, "granular": cue_granular,
    "folk_lament": cue_folk_lament, "silence_room": cue_silence_room,
}


def render(spec):
    typ = spec.get("type", "drone")
    if typ not in CUES:
        raise SystemExit(f"unknown cue type {typ}; choose from {sorted(CUES)}")
    dur = float(spec.get("dur", 20))
    args = {k: v for k, v in spec.items() if k not in ("type", "dur", "id", "name", "category", "use", "out")}
    y = CUES[typ](dur, **args)
    y = fit(np.asarray(y, dtype=np.float64), dur)
    fade = min(n_samples(0.02), len(y) // 4)
    if typ not in ("riser", "stinger"):
        y[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return normalize(y, float(spec.get("peak_db", -1.0))).astype(np.float32)


def write_wav(path, y):
    wavfile.write(path, SR, y.astype(np.float32))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("render")
    r.add_argument("--spec")
    r.add_argument("--type", default="drone")
    r.add_argument("--dur", type=float, default=20)
    r.add_argument("--key", default="D")
    r.add_argument("--intensity", type=float, default=0.5)
    r.add_argument("--seed", type=int, default=1)
    r.add_argument("--scale")
    r.add_argument("--bpm", type=float)
    r.add_argument("-o", "--out", required=True)
    sub.add_parser("types")
    a = ap.parse_args(argv)
    if a.cmd == "types":
        print(json.dumps({k: (v.__doc__ or "").strip().split("\n")[0] for k, v in CUES.items()}, ensure_ascii=False, indent=1))
        return
    if a.spec:
        spec = json.load(open(a.spec, encoding="utf-8"))
    else:
        spec = {"type": a.type, "dur": a.dur, "key": a.key, "intensity": a.intensity, "seed": a.seed}
        if a.scale:
            spec["scale"] = a.scale
        if a.bpm:
            spec["bpm"] = a.bpm
    y = render(spec)
    write_wav(a.out, y)
    print(json.dumps({"ok": True, "out": a.out, "seconds": round(len(y) / SR, 2), "type": spec["type"]}))


if __name__ == "__main__":
    main()
