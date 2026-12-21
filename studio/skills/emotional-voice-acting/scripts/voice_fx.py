#!/usr/bin/env python3
"""voice_fx.py - emotional / supernatural voice processing for TTS lines (CPU, numpy + FFmpeg).

Turns a clean TTS line into an acted line: fear tremble, whisper, sobbing, ghost, possessed,
distant call, phone/radio, inner voice, cave echo. Works on any WAV (VieNeu, Kokoro, a
recorded actor who consented). Pitch shifts use FFmpeg rubberband (formant-preserving).

Usage:
  python voice_fx.py list
  python voice_fx.py apply line.wav -o line_fear.wav --preset fear [--amount 0.7]
  python voice_fx.py chain line.wav -o out.wav --presets whisper,distant
  python voice_fx.py plan --emotion "sợ hãi"          # TTS settings to request before FX

Output: 48 kHz stereo float32 WAV, peak -1 dBFS (mix levels are set by the editor).
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000

# What to ask the TTS for *before* processing (speed for VieNeu --speed; pauses in seconds).
EMOTION_PLAN = {
    "bình tĩnh": {"preset": "inner_voice", "speed": 0.95, "pause_sentence": 0.6, "pause_comma": 0.25},
    "kể chuyện": {"preset": "storyteller", "speed": 0.9, "pause_sentence": 0.8, "pause_comma": 0.3},
    "bí ẩn": {"preset": "storyteller", "speed": 0.85, "pause_sentence": 1.1, "pause_comma": 0.4},
    "sợ hãi": {"preset": "fear", "speed": 1.08, "pause_sentence": 0.35, "pause_comma": 0.15},
    "hoảng loạn": {"preset": "panic", "speed": 1.18, "pause_sentence": 0.2, "pause_comma": 0.1},
    "thì thầm": {"preset": "whisper", "speed": 0.9, "pause_sentence": 0.9, "pause_comma": 0.35},
    "nức nở": {"preset": "sob", "speed": 0.88, "pause_sentence": 1.0, "pause_comma": 0.45},
    "ma gọi": {"preset": "ghost", "speed": 0.8, "pause_sentence": 1.4, "pause_comma": 0.6},
    "bị nhập": {"preset": "possessed", "speed": 0.85, "pause_sentence": 1.0, "pause_comma": 0.4},
    "gọi từ xa": {"preset": "distant", "speed": 0.9, "pause_sentence": 1.2, "pause_comma": 0.4},
    "điện thoại": {"preset": "phone", "speed": 1.0, "pause_sentence": 0.6, "pause_comma": 0.25},
}


def load(path):
    sr, x = wavfile.read(path)
    kind, bits = x.dtype.kind, x.dtype.itemsize * 8
    x = x.astype(np.float64)
    if kind == "i":
        x /= float(2 ** (bits - 1))
    elif kind == "u":
        x = (x - 128.0) / 128.0
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr != SR:
        x = signal.resample_poly(x, SR, sr)
    return x


def filt(x, kind, fc, order=2):
    fc = np.clip(np.asarray(fc, dtype=float), 20, SR / 2 * 0.95)
    return signal.sosfilt(signal.butter(order, fc / (SR / 2), btype=kind, output="sos"), x, axis=0)


def ffmpeg_pitch(x, semitones, tempo=1.0):
    """Formant-preserving pitch shift via FFmpeg rubberband."""
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, "a.wav"), os.path.join(d, "b.wav")
        wavfile.write(a, SR, x.astype(np.float32))
        ratio = 2 ** (semitones / 12)
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", a, "-af",
               f"rubberband=pitch={ratio:.5f}:tempo={tempo:.4f}:formant=preserved", b]
        if subprocess.run(cmd).returncode != 0:  # fallback without rubberband
            cmd[-2] = f"asetrate={int(SR * ratio)},aresample={SR},atempo={1 / ratio:.4f}"
            subprocess.run(cmd, check=True)
        return load(b)


def env_follow(x, ms=20):
    k = max(1, int(SR * ms / 1000))
    return np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same"))


def whisperize(x, smooth_bins=15, seed=1):
    """Noise-excited version: keeps the spectral envelope (words) and removes pitch (voice)."""
    rng = np.random.default_rng(seed)
    f, t, Z = signal.stft(x, SR, nperseg=1024, noverlap=768)
    mag = np.abs(Z)
    ker = np.ones(smooth_bins) / smooth_bins
    env = np.apply_along_axis(lambda c: np.convolve(c, ker, "same"), 0, mag)
    ph = np.exp(1j * rng.uniform(0, 2 * np.pi, Z.shape))
    _, y = signal.istft(env * ph, SR, nperseg=1024, noverlap=768)
    y = y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
    return filt(y, "highpass", 350)


def reverb(x, rt60=2.0, wet=0.3, predelay=0.02, damp=5000, seed=2):
    rng = np.random.default_rng(seed)
    n = int(rt60 * 1.2 * SR)
    tt = np.arange(n) / SR
    out = []
    for c in range(2):
        ir = filt(rng.standard_normal(n) * np.exp(-6.9 * tt / rt60), "lowpass", damp, 1)
        ir = np.concatenate([np.zeros(int(predelay * SR)), ir / (np.sqrt(np.sum(ir ** 2)) + 1e-9)])
        y = signal.fftconvolve(x, ir)
        dry = np.pad(x, (0, len(y) - len(x)))
        out.append(dry * (1 - wet) + y * wet * 0.5)
    return np.stack(out, axis=1)


def to_stereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def tremble(x, rate=7.0, depth=0.25, pitch_cents=18, seed=1):
    rng = np.random.default_rng(seed)
    t = np.arange(len(x)) / SR
    wob = np.sin(2 * np.pi * (rate + rng.uniform(-1, 1)) * t)
    amp = 1 - depth * (0.5 + 0.5 * wob)
    # pitch wobble by tiny variable delay (vibrato)
    d = (pitch_cents / 1200) * SR / (2 * np.pi * rate) * (1 + wob)
    idx = np.clip(np.arange(len(x)) - d, 0, len(x) - 1)
    return np.interp(idx, np.arange(len(x)), x) * amp


# ---------------------------------------------------------------- presets
def p_storyteller(x, a, rng):
    warm = x + filt(x, "lowpass", 250) * 0.25 * a
    return reverb(warm, 0.9, 0.12 * a + 0.05)


def p_inner_voice(x, a, rng):
    return reverb(filt(x, "highpass", 90), 0.4, 0.08)


def p_fear(x, a, rng):
    y = tremble(x, 7.5, 0.18 * a, 22 * a)
    breath = whisperize(x) * 0.25 * a
    return reverb(y + breath, 0.6, 0.12)


def p_panic(x, a, rng):
    y = tremble(ffmpeg_pitch(x, 1.0 * a), 9, 0.25 * a, 35 * a)
    return reverb(np.tanh(y * (1 + a)) / np.tanh(1 + a), 0.5, 0.1)


def p_whisper(x, a, rng):
    w = whisperize(x)
    w *= np.max(np.abs(x)) / (np.max(np.abs(w)) + 1e-9)
    y = w * a + x * 0.12 * (1 - a)
    return reverb(y, 0.5, 0.1)


def p_sob(x, a, rng):
    y = tremble(x, 4.5, 0.35 * a, 45 * a)
    hitch = np.ones(len(y))
    for s in rng.uniform(0, len(y) / SR, int(len(y) / SR * 0.8)):
        i = int(s * SR)
        hitch[i:i + int(0.06 * SR)] *= 0.25
    return reverb(filt(y * filt(hitch, "lowpass", 40), "lowpass", 6000), 0.7, 0.12)


def p_ghost(x, a, rng):
    low = ffmpeg_pitch(x, -3 * a)
    high = ffmpeg_pitch(x, 12) * 0.12 * a
    w = whisperize(x) * 0.35 * a
    n = min(len(low), len(high), len(w))
    core = low[:n] + high[:n] + w[:n]
    core = filt(core, "lowpass", 5500)
    # reverse-reverb pre-echo: the voice 'arrives' before it speaks
    rev = reverb(core[::-1], 2.5, 0.9)[:, 0][::-1]
    pre = int(0.6 * SR)
    out = np.zeros(len(rev) + pre)
    out[:len(rev)] += rev * 0.35 * a
    out[pre:pre + len(core)] += core
    return reverb(out, 3.5, 0.45)


def p_possessed(x, a, rng):
    l1 = ffmpeg_pitch(x, -5 * a)
    l2 = ffmpeg_pitch(x, -12 * a) * 0.6
    n = min(len(l1), len(l2), len(x))
    y = l1[:n] + l2[:n] + x[:n] * 0.25
    y = np.tanh(y * (1.5 + 2 * a)) * 0.7
    st = np.stack([y, np.roll(y, int(0.013 * SR))], axis=1)
    return reverb(st[:, 0], 1.8, 0.35) + reverb(st[:, 1], 1.8, 0.35)[:, ::-1] * 0.2


def p_distant(x, a, rng):
    y = filt(x, "bandpass", [250, 3000 - 1500 * a]) * (1 - 0.5 * a)
    return reverb(y, 2.8, 0.55 + 0.3 * a, 0.06)


def p_phone(x, a, rng):
    y = filt(x, "bandpass", [320, 3300], 4)
    y = np.tanh(y * (2 + 3 * a)) * 0.6
    hiss = filt(rng.standard_normal(len(y)), "bandpass", [1000, 4000]) * 0.01 * a
    return to_stereo(y + hiss)


def p_cave(x, a, rng):
    out = x.copy()
    for k, g in [(0.28, 0.5), (0.61, 0.3), (1.05, 0.18)]:
        d = int(k * SR)
        out = np.pad(out, (0, d))
        out[d:] += np.pad(x, (0, len(out) - d - len(x))) * g * a
    return reverb(out, 4.5, 0.45)


PRESETS = {"storyteller": p_storyteller, "inner_voice": p_inner_voice, "fear": p_fear, "panic": p_panic,
           "whisper": p_whisper, "sob": p_sob, "ghost": p_ghost, "possessed": p_possessed,
           "distant": p_distant, "phone": p_phone, "cave": p_cave}


def apply(x, preset, amount=0.7, seed=1):
    rng = np.random.default_rng(seed)
    y = PRESETS[preset](x if x.ndim == 1 else x.mean(axis=1), float(amount), rng)
    y = to_stereo(y)
    return y / (np.max(np.abs(y)) + 1e-12) * 10 ** (-1 / 20)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("list")
    p = sp.add_parser("plan")
    p.add_argument("--emotion", required=True)
    for name in ("apply", "chain"):
        q = sp.add_parser(name)
        q.add_argument("inp")
        q.add_argument("-o", "--out", required=True)
        q.add_argument("--amount", type=float, default=0.7)
        q.add_argument("--seed", type=int, default=1)
        if name == "apply":
            q.add_argument("--preset", required=True, choices=sorted(PRESETS))
        else:
            q.add_argument("--presets", required=True)
    a = ap.parse_args()
    if a.cmd == "list":
        print(json.dumps({"presets": sorted(PRESETS), "emotions": EMOTION_PLAN}, ensure_ascii=False, indent=1))
        return
    if a.cmd == "plan":
        plan = EMOTION_PLAN.get(a.emotion.lower())
        if not plan:
            sys.exit(f"unknown emotion; choose from {list(EMOTION_PLAN)}")
        print(json.dumps(plan, ensure_ascii=False))
        return
    x = load(a.inp)
    names = [a.preset] if a.cmd == "apply" else a.presets.split(",")
    for i, n in enumerate(names):
        x = apply(x if i == 0 else x.mean(axis=1), n.strip(), a.amount, a.seed)
    wavfile.write(a.out, SR, x.astype(np.float32))
    print(json.dumps({"ok": True, "out": a.out, "presets": names, "seconds": round(len(x) / SR, 2)}))


if __name__ == "__main__":
    main()
