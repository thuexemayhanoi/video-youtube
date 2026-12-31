"""The whole sound of a film, made on this machine: words, room, foley, score. No samples, no downloads.

SFX: audio/hsfx.py, score: audio/hmusic.py (both from the owner's horror skills, unchanged). New here:
cues tied to shots, a lamp buzz that follows the very curve the picture flickers with, ducking and master."""

import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, resample_poly, sosfilt

from engine.cfg import FPS
from . import hmusic, hsfx

SR = 48000
db = lambda g: 10 ** (g / 20)
LEVEL = dict(voice=-19.0, music=-31.0, sfx=-26.0, bed=-38.0)  # rms of each layer before the master, dBFS


def _rms(x):
    e = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    on = e > 0.05 * (e.max() + 1e-9)
    return float(np.sqrt((x[on] ** 2).mean()) + 1e-9)


def _put(bus, x, at, gain=1.0):
    i = int(round(at * SR))
    if i < 0:
        x, i = x[-i:], 0
    x = x[: max(0, len(bus) - i)]
    bus[i:i + len(x)] += x * gain


def _fade(x, a, b):
    n = len(x)
    e = np.ones(n)
    a, b = min(n // 2, int(a * SR)), min(n // 2, int(b * SR))
    if a:
        e[:a] = np.linspace(0, 1, a) ** 1.5
    if b:
        e[-b:] = np.linspace(1, 0, b) ** 1.5
    return x * e[:, None]


def lamp_buzz(n, kind, seed, r):
    """Mains hum at 60 Hz (America) that dips and crackles exactly when the lamp does."""
    from fx.room import flicker

    f = np.interp(np.arange(int(n / FPS * SR)) / SR, np.arange(n) / FPS, flicker(kind, n, seed))
    t = np.arange(len(f)) / SR
    hum = sum(np.sin(2 * np.pi * 120 * k * t + k) / k ** 1.3 for k in range(1, 9))
    jump = np.abs(np.gradient(f)) * SR
    tick = sosfilt(butter(2, [1800, 9000], "band", fs=SR, output="sos"), r.normal(0, 1, len(f))) * np.clip(jump / 12, 0, 1)
    x = hum * 0.05 * f ** 2 + tick * 0.04
    return np.stack([x, np.roll(x, 211)], 1)


def build(film, shots, voices):
    """voices: [(dict from Voice.say, start second, pan)] -> float stems, stereo 48 kHz."""
    total = sum(s["frames"] for s in shots) / FPS
    n = int(round(total * SR))
    bus = {k: np.zeros((n, 2)) for k in ("voice", "music", "sfx", "bed")}
    import soundfile as sf

    for v, at, pan in voices:
        x, sr = sf.read(v["wav"], always_2d=True)
        x = resample_poly(x, SR, sr, axis=0) if sr != SR else x
        x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
        x = x / _rms(x) * db(LEVEL["voice"] + v.get("gain", 0))
        a = (pan + 1) * np.pi / 4
        _put(bus["voice"], x * np.array([np.cos(a), np.sin(a)]) * 1.414, at)
    start = {s["id"]: s["start"] / FPS for s in shots}
    end = {s["id"]: (s["start"] + s["frames"]) / FPS for s in shots}
    for j, s in enumerate(shots):
        for i, q in enumerate(s.get("sfx", [])):
            q = dict(q)
            at, layer = q.pop("at", 0), "bed" if q.pop("bed", False) else "sfx"
            gain, seed = q.pop("gain", 0), q.get("seed", 100 * j + i)
            if q["type"] == "lamp":
                x = lamp_buzz(s["frames"], q.get("kind", "bulb"), seed, np.random.default_rng(seed))
            elif q["type"] == "room":
                x = hsfx.room_tone(q.get("space", "room"), s["frames"] / FPS + 0.4, seed)
            else:
                x = hsfx.render(dict(dict(space=film.get("space", "room"), dur=2.0), **q, seed=seed))
            _put(bus[layer], x / _rms(x) * db(LEVEL[layer] + gain), start[s["id"]] + at)
    for i, q in enumerate(film.get("music", [])):
        a = start[q["from"]] + q.get("at", 0)
        b = end[q["to"]] if "to" in q else a + q.get("dur", 6)
        spec = {k: v for k, v in q.items() if k in ("type", "key", "intensity", "scale", "bpm")}
        x = np.asarray(hmusic.render(dict(spec, dur=max(1.0, b - a), seed=q.get("seed", 40 + i))), np.float64)
        x = _fade(x, q.get("fade_in", 0.02 if q["type"] in ("stinger", "riser") else 1.5), q.get("fade_out", 1.5))
        _put(bus["music"], x / _rms(x) * db(LEVEL["music"] + q.get("gain", 0)), a)
    # Everything else steps back while somebody speaks: 60 ms down, half a second up.
    e = np.abs(bus["voice"]).max(1)
    e = maximum_filter1d(e[::48], 180) > db(-46)
    g = np.zeros(len(e))
    y = 0.0
    for i, on in enumerate(e):
        y += (float(on) - y) * (0.030 if on else 0.0035)
        g[i] = y
    g = np.interp(np.arange(n), np.arange(len(g)) * 48, g)
    for k, d in (("music", 9.0), ("bed", 7.0), ("sfx", 3.0)):
        bus[k] *= (10 ** (-d * g / 20))[:, None]
    return bus


def master(bus, out, lufs=-14.0, peak=-1.5):
    """Straight gain and a true-peak limiter: quiet stays quiet. Returns what was measured."""
    import soundfile as sf

    x = sum(bus.values())
    x = sosfilt(butter(2, 28, "high", fs=SR, output="sos"), x, axis=0)
    k = min(len(x) // 2, int(0.02 * SR))
    x[:k] *= np.linspace(0, 1, k)[:, None]
    x[-k:] *= np.linspace(1, 0, k)[:, None]
    raw = Path(out).with_suffix(".pre.wav")
    sf.write(raw, x, SR, subtype="FLOAT")
    g = lufs - loud(raw)["lufs"]
    for _ in range(4):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", f"volume={g:.3f}dB,aresample=192000,alimiter=limit={db(peak - 0.2):.4f}:level=false:attack=4:release=80,aresample=48000",
                        "-c:a", "pcm_s24le", str(out)], check=True)
        m = loud(out)
        if abs(m["lufs"] - lufs) < 0.25:
            break
        g += lufs - m["lufs"]
    raw.unlink()
    return dict(m, gain_db=round(g, 2))


def loud(path):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(e[e.rindex("{"):e.rindex("}") + 1])
    return dict(lufs=float(j["input_i"]), true_peak=float(j["input_tp"]), range=float(j["input_lra"]))


def clarity(bus, voices):
    """How far each line stands above everything else, in dB."""
    rest, out = bus["music"] + bus["sfx"] + bus["bed"], []
    for v, at, _ in voices:
        a, b = int(at * SR), int((at + v["seconds"]) * SR)
        r = lambda x: 20 * np.log10(np.sqrt((x[a:b] ** 2).mean()) + 1e-9)
        out.append(dict(text=v["text"][:48], at=round(at, 2), over_db=round(r(bus["voice"]) - r(rest), 1)))
    return out
