"""Original, synthetic underwater cues; these are illustrative, not hydrophone recordings."""
import zlib
import numpy as np
from scipy.signal import butter, sosfilt

NAMES = frozenset(("underwater_rumble", "bubble_drift", "distant_whale_call", "sonar_ping",
                   "metal_creak", "vent_ambience", "suspense_drone", "reveal_sting"))

def cue(name, duration, sr=48000):
    if name not in NAMES:
        raise ValueError("unknown ocean cue")
    d = float(duration)
    if not np.isfinite(d) or not 0 < d <= 900:
        raise ValueError("ocean duration out of range")
    n = max(1, round(d * sr))
    t = np.arange(n, dtype=np.float32) / sr
    r = np.random.default_rng(zlib.crc32(name.encode()))
    def noise(lo, hi):
        return sosfilt(butter(2, [lo, hi], btype="bandpass", fs=sr, output="sos"),
                       r.standard_normal(n, dtype=np.float32))
    def sweep(f):
        return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape), dtype=np.float64) / sr)
    if name == "underwater_rumble":
        y = noise(28, 160) * (0.65 + 0.35 * np.sin(t * 0.9)**2) + .015 * sweep(48)
    elif name == "bubble_drift":
        y = noise(170, 1700) * (0.15 + 0.85 * np.maximum(0, np.sin(t * 7.1))**5)
    elif name == "distant_whale_call":
        f = 105 + 55 * np.sin(t * .6) + 11 * np.sin(t * 3)
        y = (sweep(f) + .32 * sweep(f * 2)) * (.25 + .75 * np.sin(np.pi * t / d)**2)
    elif name == "sonar_ping":
        y = sweep(1100 - 280 * np.minimum(t/d, 1)) * np.exp(-t * 2.6)
    elif name == "metal_creak":
        y = noise(110, 1150) * (.2 + .8 * np.sin(t * 2.8)**6) + .05 * sweep(180 + 80 * np.sin(t * 2))
    elif name == "vent_ambience":
        y = noise(60, 650) + .25 * noise(500, 1800) * np.sin(t * 1.3)**2
    elif name == "suspense_drone":
        y = .45 * sweep(55) + .21 * sweep(82.4 + 1.3 * np.sin(t)) + .19 * noise(25, 190)
    else:
        y = (sweep(95 + 270 * t/d) + .65 * noise(100, 1800)) * np.exp(-t * 2.1)
    fade = min(.25, d / 3)
    env = np.clip(np.minimum(t/fade, (d-t)/fade), 0, 1)
    y = y * env
    return (y * (.72 / max(float(np.max(np.abs(y))), 1e-7))).astype(np.float32)
