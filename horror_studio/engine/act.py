"""Acting: turns a line of dialogue and a mood into face, eye and head tracks.

Adapted for the American horror studio from motion_v5/engine/act.py (repo youtube-phimtruong, branch
upgrade-motion-v6-natural-body, commit 3f6e7a6). What changed: American English sounds and lips instead of
Vietnamese, 30 frames a second, eight horror moods, recorded human sway read from data/human_sway.npz.

Sources of movement, in order of weight:
  * JoyVASA (MIT), a network trained on real speakers, hears the voice and gives the whole face and head
    a performance for it;
  * English visemes timed to the voice put the lips where the consonants need them;
  * a recording of a person standing still gives the head and body their restlessness (100STYLE, CC BY 4.0);
  * directed beats: look down, listen, flinch. Eyes move first, the head follows.
"""

from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation as Rot

from audio import speech_en
from .cfg import FPS

ROOT = Path(__file__).resolve().parents[1]
LIPS = [6, 12, 14, 17, 19, 20]  # implicit points that belong to the mouth


def gf(x, frames, **k):
    """Smoothing written for 24 frames a second, carried over to this rate."""
    return gaussian_filter1d(x, frames * FPS / 24, **k)


# ---------------------------------------------------------------- voice timing
def _mfcc(x, sr, hop=0.01, bands=26, keep=13):
    n, h = int(0.025 * sr), int(hop * sr)
    x = np.append(x[0], x[1:] - 0.97 * x[:-1])
    x = np.pad(x, (n // 2, n))
    k = (len(x) - n) // h
    f = np.lib.stride_tricks.sliding_window_view(x, n)[::h][:k] * np.hanning(n)
    p = np.abs(np.fft.rfft(f, 1024)) ** 2
    mel = lambda q: 2595 * np.log10(1 + q / 700)
    e = 700 * (10 ** (np.linspace(mel(80), mel(min(7600, sr / 2)), bands + 2) / 2595) - 1)
    b = np.arange(513) * sr / 1024
    fb = np.maximum(0, np.minimum((b - e[:-2, None]) / (e[1:-1] - e[:-2])[:, None], (e[2:, None] - b) / (e[2:] - e[1:-1])[:, None]))
    m = np.log(p @ fb.T + 1e-8)
    d = np.cos(np.pi * np.arange(keep)[:, None] * (np.arange(bands) + 0.5) / bands)
    c = m @ d.T
    c = c[:, 1:]
    return (c - c.mean(0)) / (c.std(0) + 1e-6)


def phones(wav, sr, text):
    """When each English sound happens in `wav`. eSpeak NG says the same text
    with known timing; dynamic time warping carries that timing over."""
    import tempfile

    import soundfile as sf

    tmp = Path(tempfile.mkdtemp()) / "ref"
    events = speech_en.synth(text, tmp)
    ref, rs = sf.read(str(tmp) + ".wav")
    a, b = _mfcc(ref.astype(float), rs), _mfcc(wav.astype(float), sr)
    d = np.linalg.norm(a[:, None] - b[None], axis=2)
    n, m = d.shape
    cost = np.full((n + 1, m + 1), np.inf)
    cost[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            cost[i, j] = d[i - 1, j - 1] + min(cost[i - 1, j - 1], cost[i - 1, j] + 0.3, cost[i, j - 1] + 0.3)
    i, j, path = n, m, []
    while i > 0 and j > 0:
        path.append((i - 1, j - 1))
        k = int(np.argmin([cost[i - 1, j - 1], cost[i - 1, j], cost[i, j - 1]]))
        i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
    path = np.array(path[::-1], float)
    u, idx = np.unique(path[:, 0], return_inverse=True)
    v = np.bincount(idx, path[:, 1]) / np.bincount(idx)
    out = [[float(np.interp(t / 0.01, u, v) * 0.01), p] for t, p in events]
    return snap(out, wav.astype(float), sr), float(d[path[:, 0].astype(int), path[:, 1].astype(int)].mean())


vowel = speech_en.vowel


def snap(events, wav, sr, reach=0.09):
    """Warping is right to a tenth of a second; lips need better. A vowel begins
    where the mouth opens, and there the band from 500 to 4000 Hz jumps up; it
    ends where that band falls. Move each such boundary to the nearest jump."""
    from scipy.signal import butter, sosfiltfilt

    x = sosfiltfilt(butter(4, [500, min(4000, sr * 0.45)], "band", fs=sr, output="sos"), wav)
    h = sr // 200  # 5 ms
    e = np.convolve(x ** 2, np.ones(3 * h) / (3 * h), "same")[::h]
    e = np.log10(e + 1e-7 * e.max() + 1e-12)
    jump = np.gradient(gaussian_filter1d(e, 2.2)) * 200  # tenfolds per second
    out = [list(q) for q in events]
    for i in range(1, len(out)):
        a, b = vowel(out[i - 1][1]), vowel(out[i][1])
        if a == b:
            continue
        t = out[i][0]
        lo = max(out[i - 1][0] + 0.02, t - reach)
        hi = min(events[i + 1][0] - 0.03 if i + 1 < len(events) else t, t + reach)
        k = np.arange(int(lo * 200), max(int(lo * 200) + 1, int(hi * 200)))
        k = k[(k >= 0) & (k < len(jump))]
        if len(k) == 0:
            continue
        score = (jump[k] if b else -jump[k]) - 60 * np.abs(k / 200 - t)
        if score.max() > 1.5:
            out[i][0] = float(k[score.argmax()] / 200)
    for i in range(1, len(out)):
        out[i][0] = max(out[i][0], out[i - 1][0] + 0.005)
    return out


lips_for = speech_en.lips


def mouth(events, n, start, end):
    """Sounds -> lip tracks on the film clock, with co-articulation. The lips
    get ready a moment before the sound, as real ones do."""
    fine, early = 8, 0.022
    t = np.arange(n * fine) / (FPS * fine) - start + early
    tr = np.zeros((len(t), 4))
    ts = [e[0] for e in events] + [end - start]
    names = [e[1] for e in events]
    for i, ((a, p), b) in enumerate(zip(events, ts[1:])):
        shape = lips_for(p, names[i - 1] if i else "")
        if shape[1] and shape[2]:  # "công": the lips stay round and open for most of the ending and meet only at its close
            tr[(t >= a) & (t < b)] = 0.22, 0.72, 0, 0
            a = max(a + 0.4 * (b - a), b - 0.10)
        tr[(t >= a) & (t < b)] = shape
    jaw, rnd, press, wide = tr.T
    g = lambda x, ms: gaussian_filter1d(x, ms / 1000 * FPS * fine)
    closed = np.clip(g((press > 0.5).astype(float), 33) * 1.40, 0, 1)  # lips take three pictures to meet and part
    teeth = np.clip(g(((press > 0.1) & (press < 0.5)).astype(float), 24), 0, 1)
    s = slice(fine // 2, None, fine)
    return dict(open=g(jaw, 46)[s], round=g(rnd, 42)[s], wide=g(wide, 42)[s], closed=closed[s], teeth=teeth[s])


def loudness(wav, sr, n, start):
    h = sr // 200
    e = np.sqrt(np.convolve(wav ** 2, np.ones(h * 6) / (h * 6), "same"))[::h]
    t = np.arange(n) / FPS - start
    x = np.interp(t, np.arange(len(e)) / 200, e, left=0, right=0)
    return gf(x / (np.percentile(e, 95) + 1e-6), 0.8).clip(0, 1.2)


# ------------------------------------------------------- learned performance
class Joy:
    """JoyVASA through ONNX Runtime: 16 kHz voice -> expression and head pose."""

    def __init__(self, models):
        import onnxruntime as ort

        root = Path(models) / "joy"
        o = ort.SessionOptions()
        o.log_severity_level = 3
        self.a = ort.InferenceSession(str(root / "joyvasa_audio_feat.onnx"), o, providers=["CPUExecutionProvider"])
        self.d = ort.InferenceSession(str(root / "joyvasa_denoise_step.onnx"), o, providers=["CPUExecutionProvider"])
        self.k = {k: v.astype(np.float32) for k, v in np.load(root / "joyvasa_runtime.npz").items()}

    def __call__(self, wav16, seed=0, guide=1.2):
        k = self.k
        x = (wav16 - wav16.mean()) / (wav16.std() + 1e-5)
        blocks = int(np.ceil(len(x) / 64000))
        x = np.pad(x, (0, blocks * 64000 - len(x))).astype(np.float32)
        pm, pa = k["start_motion_feat"], k["start_audio_feat"]
        rng = np.random.default_rng(seed)
        out = []
        for b in range(blocks):
            af = self.a.run(None, {"audio": x[None, b * 64000:(b + 1) * 64000]})[0]
            null = np.broadcast_to(k["null_audio_feat"], af.shape).astype(np.float32)
            z = rng.standard_normal((1, 100, 73)).astype(np.float32)
            for t in range(50, 0, -1):
                f = lambda a: self.d.run(None, dict(motion_feat=z, audio_feat=a, prev_motion_feat=pm, prev_audio_feat=pa, step=np.array([t])))[0][:, -100:]
                u, c = f(null), f(af)
                y = u + guide * (c - u)
                ab, abp, al = k["alpha_bars"][t], k["alpha_bars"][t - 1], k["alphas"][t]
                c0 = (1 - abp) * np.sqrt(al) / (1 - ab)
                c1 = (1 - al) * np.sqrt(abp) / (1 - ab)
                z = (c0 * z + c1 * y + (k["sigmas_inflex"][t] * rng.standard_normal(z.shape) if t > 1 else 0)).astype(np.float32)
            out.append(z[0])
            pm, pa = z[:, -10:], af[:, -10:]
        m = np.concatenate(out)
        exp = m[:, :63] * k["tpl_std_exp"] + k["tpl_mean_exp"]
        lin = lambda s, q: m[:, s] * (k[f"tpl_max_{q}"] - k[f"tpl_min_{q}"]) + k[f"tpl_min_{q}"]
        return dict(exp=exp.reshape(-1, 21, 3), pitch=lin(slice(67, 68), "pitch")[:, 0], yaw=lin(slice(68, 69), "yaw")[:, 0],
                    roll=lin(slice(69, 70), "roll")[:, 0])


# ---------------------------------------------------------- recorded stillness
def stillness(n, seed=0, clip="stand"):
    """Head angles (degrees) and body sway (metres) of a real person."""
    d = np.load(ROOT / "data" / "human_sway.npz")
    e, chest0, fps = d[clip + "_head"], d[clip + "_chest"], float(d[clip + "_fps"])
    rng = np.random.default_rng(seed)
    long, span = (len(e) - 1) / fps, n / FPS
    a = rng.uniform(0.5, max(0.6, long - span - 0.5))
    # A shot longer than the recording turns round at its end instead of jumping back.
    t = (a + np.arange(n) / FPS) % (2 * long)
    t = np.where(t > long, 2 * long - t, t)
    src = np.arange(len(e)) / fps
    head = np.stack([np.interp(t, src, e[:, i]) for i in range(3)], 1)
    chest = np.stack([np.interp(t, src, chest0[:, i]) for i in range(3)], 1)
    head -= head.mean(0)
    chest -= chest.mean(0)
    return dict(yaw=head[:, 0], pitch=head[:, 1], roll=head[:, 2], sway=chest)


def breath(n, speech=(), seed=0):
    """Chest rise 0..1. Uneven cycles; a quick draw of air just before speaking."""
    rng = np.random.default_rng(seed)
    t = np.arange(n) / FPS
    y = np.zeros(n)
    clock = -rng.uniform(0.3, 2.0)
    while clock < n / FPS:
        rise, fall, rest, amp = rng.uniform(1.0, 1.5), rng.uniform(1.5, 2.3), rng.uniform(0.15, 0.6), rng.uniform(0.7, 1.0)
        for a, b in speech:
            if clock < a - 0.1 and clock + rise + fall > a - 0.45:
                clock, rise, fall, amp = a - 0.5, 0.42, max(1.2, b - a), 1.25
        u, v = (t - clock) / rise, (t - clock - rise) / fall
        ease = lambda x: x * x * (3 - 2 * x)
        y += amp * np.where((u >= 0) & (u < 1), ease(u.clip(0, 1)), 0) + amp * np.where((v >= 0) & (v < 1), 1 - ease(v.clip(0, 1)), 0)
        clock += rise + fall + rest
    return gf(y, 1.5)


# --------------------------------------------------------------------- direction
# How much the body joins in, and how much it shakes (0..1).
BODY = {"calm": 0.6, "uneasy": 0.8, "dread": 0.55, "fear": 1.0, "terror": 1.15, "grief": 0.7, "denial": 0.9, "hollow": 0.15}
SHAKE = {"uneasy": 0.10, "dread": 0.25, "fear": 0.55, "terror": 1.0, "grief": 0.35}
# Measured on test stills (docs/TEST_REPORT.md): fear is in the eyes and the mouth. Brows lifted by more than about
# 16 turn soft and make the face look sleepy, so moods lift them little and `BROW_LIFT` caps the sum of everything.
BROW_LIFT = 16.0
MOODS = {  # resting face, head energy, blinks per minute; what the brow does through a line (start, stress, end):
    # `lid` below zero opens the eyes (-0.4 = staring), `gape` parts the lips when not speaking,
    # `arc` raises the brow or draws it together, `stern` presses it down or, below zero, lets its inner ends rise
    "calm": dict(brow=2, lid=0.0, smile=0.03, gape=0, pitch=0.0, energy=0.6, blink=13, arc=(3, 6, 2), stern=(0, 0, 0)),
    "uneasy": dict(brow=3, lid=-0.10, smile=-0.18, gape=3, pitch=0.5, energy=0.8, blink=17, arc=(2, 4, 1), stern=(2, 7, 4)),
    "dread": dict(brow=3, lid=-0.18, smile=-0.25, gape=0, pitch=0.0, energy=0.45, blink=5, arc=(2, 3, 0), stern=(8, 13, 9)),
    "fear": dict(brow=6, lid=-0.29, smile=-0.42, gape=13, pitch=0.6, energy=1.10, blink=8, arc=(2, 4, 2), stern=(-4, 5, -2)),
    "terror": dict(brow=8, lid=-0.40, smile=-0.52, gape=38, pitch=-1.0, energy=1.35, blink=3, arc=(3, 5, 3), stern=(-3, 6, -2)),
    "grief": dict(brow=-1, lid=0.14, smile=-0.42, gape=4, pitch=3.0, energy=0.55, blink=15, arc=(-1, -4, -2), stern=(-10, -14, -12)),
    "denial": dict(brow=-3, lid=-0.04, smile=-0.12, gape=0, pitch=0.0, energy=1.0, blink=16, arc=(3, -6, -2), stern=(3, 14, 6)),
    "hollow": dict(brow=0, lid=-0.12, smile=0.06, gape=0, pitch=0.0, energy=0.12, blink=0.5, arc=(0, 0, 0), stern=(0, 0, 0)),  # the thing that wears a face
}


def ease(keys, n):
    """Minimum-jerk path through (second, value) keys."""
    t, y = np.arange(n) / FPS, np.zeros(n)
    k = sorted(keys)
    y[:] = k[0][1]
    for (a, u), (b, v) in zip(k, k[1:]):
        s = ((t - a) / max(b - a, 1e-6)).clip(0, 1)
        y = np.where(t >= a, u + (v - u) * s ** 3 * (10 - 15 * s + 6 * s * s), y)
    return y


def knee(x, lo, hi, soft=0.7):
    a, b = lo * soft, hi * soft
    x = np.where(x > b, b + (hi - b) * np.tanh((x - b) / (hi - b)), x)
    return np.where(x < a, a + (lo - a) * np.tanh((x - a) / (lo - a)), x)


def spring(x, hz=1.6, damp=0.35):
    """Something loose that hangs from x: overshoots, then settles."""
    y, v, out, w, h = float(x[0]), 0.0, [], 2 * np.pi * hz, 1 / FPS / 6
    for a in x:
        for _ in range(6):
            v += (w * w * (a - y) - 2 * damp * w * v) * h
            y += v * h
        out.append(y)
    return np.array(out)


def blinks(n, per_minute, shifts=(), quiet=(), seed=0):
    rng = np.random.default_rng(seed)
    at, t = [], rng.uniform(0.6, 2.2)
    while per_minute > 1 and t < n / FPS - 0.2:
        at.append(t)
        t += rng.uniform(0.55, 1.6) * 60 / per_minute
    for s in shifts:  # people blink as the eyes jump
        at = [a for a in at if abs(a - s) > 1.3] + [s + 0.02]
    at = sorted(a for a in at if not any(p <= a <= q for p, q in quiet))
    f, y = np.arange(n) / FPS, np.zeros(n)
    for a in at:
        d = f - a
        y = np.maximum(y, np.where(d < 0, 1 + d / 0.075, np.where(d < 0.045, 1.0, 1 - (d - 0.045) / 0.19)).clip(0, 1))
    return y, at


def perform(shot, n, voice=None, joy=None, seed=0):
    """shot: dict(mood, beats, energy, facing). voice: dict(wav, sr, start, phones).
    Yaw and gaze_x count towards the camera, so they work on either side of the set.
    Returns the control tracks `face.Portrait.render` plays, and a log."""
    from .face import shape

    facing = shot.get("facing", 1)

    mood = MOODS[shot.get("mood", "calm")]
    still = stillness(n, seed)
    t = np.arange(n) / FPS
    beats = shot.get("beats", {})
    key = lambda k, z=0.0: ease(beats[k], n) if k in beats else np.full(n, z)
    pitch, yaw, roll = key("pitch"), key("yaw"), key("roll")
    gx, gy = key("gaze_x"), key("gaze_y")
    # The eyes lead: they are where the head will be 160 ms from now, then settle.
    lead = 0.16
    ahead = lambda x: np.interp(t + lead, t, x) - x
    gx = gx + 1.1 * ahead(yaw) / max(lead, 1e-3) * 0.16 * 1.2
    gy = gy - 1.0 * ahead(pitch) / max(lead, 1e-3) * 0.16 * 1.2
    rng = np.random.default_rng(seed + 11)  # small jumps of a living eye
    sac, c = np.zeros((n, 2)), 0.0
    while c < n / FPS:
        i = int(c * FPS)
        sac[i:] = rng.normal(0, [1.5, 0.9])
        c += rng.uniform(0.3, 1.5)
    gx, gy = gx + gf(sac[:, 0], 0.45), gy + gf(sac[:, 1], 0.45)
    ctl = dict(brow=mood["brow"] + key("brow"), stern=mood["stern"][0] + key("stern"), smile=mood["smile"] * 0.5 + key("smile"), gaze_x=gx, gaze_y=gy)
    speech, log, gate = (), {}, np.zeros(n)
    exp = np.zeros((n, 21, 3), np.float32)
    e = shot.get("energy", mood["energy"])
    if voice is not None:
        a, dur = voice["start"], len(voice["wav"]) / voice["sr"]
        speech = ((a, a + dur),)
        m = mouth(voice["phones"], n, a, a + dur)
        loud = loudness(voice["wav"], voice["sr"], n, a)
        gate = gf(((t > a - 0.08) & (t < a + dur + 0.06)).astype(float), 1.0)
        shut = 1 - m["closed"]
        drive = (0.55 + 0.45 * loud) * gate
        jaw = 150 * m["open"] * shut * drive * shot.get("mouth", 1.0)  # a heavy beard needs a wider mouth
        ctl["open"] = 74 * np.tanh(jaw / 74)  # 45 is clear speech, 80 would be shouting
        ctl["wide"] = 15 * m["wide"] * shut * gate
        ctl["round"] = 13 * m["round"] * shut * gate
        ctl["pout"] = 26 * m["round"] * shut * gate
        # Brows and head answer the stressed syllables; the brow also has a line of its own.
        beat = gf(loud, 2.2) * gate
        top = a + dur * float(np.clip((loud * (t - a)).sum() / max(1e-6, loud.sum() * dur), 0.35, 0.75))
        line = lambda first, hard, last: ease([(max(0, a - 0.5), first * 0.4), (a + 0.12, first), (top, hard), (a + dur - 0.05, hard * 0.7), (a + dur + 0.7, last)], n)
        ctl["brow"] = ctl["brow"] + line(*mood["arc"]) - 8 * e * (beat - beat.mean()) * gate
        ctl["stern"] = ctl["stern"] - mood["stern"][0] + line(*mood["stern"])
        if joy is not None:
            import scipy.signal as ss

            pad = np.zeros(int(16000 * 0.6))
            w16 = ss.resample_poly(voice["wav"], 16000, voice["sr"])
            j = joy(np.concatenate([pad, w16, pad]).astype(np.float32), seed)
            tj = np.arange(len(j["pitch"])) / 25 - 0.6
            at = lambda q: np.interp(t - a, tj, q)
            rest = j["exp"][:8].mean(0)
            je = np.stack([np.stack([at(j["exp"][:, p, x] - rest[p, x]) for x in range(3)], 1) for p in range(21)], 1)
            wgt = np.zeros(21)
            wgt[LIPS] = 0.35
            for p in (3, 7, 13, 16, 18):
                wgt[p] = 0.5  # cheeks and jaw line
            exp += (je * wgt[None, :, None] * (gate * (0.25 + 0.75 * shut))[:, None, None]).astype(np.float32)
            for q, tgt, amp in (("pitch", "p", 0.80), ("yaw", "y", 0.60), ("roll", "r", 0.65)):
                x = gf(at(j[q]), 1.2)
                x = (x - np.median(x)) * amp * e * gf(gate, 5)
                pitch, yaw, roll = (pitch + x, yaw, roll) if tgt == "p" else (pitch, yaw + x, roll) if tgt == "y" else (pitch, yaw, roll + x)
        # Swallow a moment after the last word.
        s = a + dur + 0.55
        if s < n / FPS - 0.2:
            g = np.exp(-0.5 * ((t - s) / 0.11) ** 2)
            ctl["open"] = ctl["open"] - 14 * g
            pitch = pitch - 0.9 * np.exp(-0.5 * ((t - s - 0.05) / 0.16) ** 2)
        log["speech"] = [round(a, 3), round(a + dur, 3)]
    elif shot.get("listen"):  # a listener reacts to the stresses of the other voice
        lw = shot["listen"]
        loud = loudness(lw["wav"], lw["sr"], n, lw["start"])
        r = gf(np.roll(loud, 5), 3.0)
        ctl["brow"] = ctl["brow"] - 5 * r
        pitch = pitch + 1.2 * r
    pitch = pitch + mood["pitch"] + 1.3 * e * still["pitch"]
    yaw, roll = yaw + 1.3 * e * still["yaw"], roll + 1.2 * e * still["roll"]
    fright = key("shake", SHAKE.get(shot.get("mood"), 0.0))
    if fright.max() > 0:  # muscles tremble at 7 to 10 times a second, never evenly
        r2 = np.random.default_rng(seed + 77)
        env = 0.55 + 0.45 * np.abs(gaussian_filter1d(r2.normal(0, 1, n), FPS * 0.35)) * 3
        q = lambda hz: gaussian_filter1d(r2.normal(0, 1, n), FPS / hz / 4.2)
        for x, amp in ((pitch, 0.26), (yaw, 0.30), (roll, 0.16)):
            z = q(8.5)
            x += (amp * fright * env * z / (z.std() + 1e-6)).astype(x.dtype)
    # A beat, the voice and the sway add up. One still carries about 7 degrees towards the camera and 20 away;
    # past that the far cheek doubles, so the last degrees are pressed together instead of cut.
    yaw, pitch = knee(yaw, -20, 7), knee(pitch, -14, 22)
    # Lips part with fear while nobody speaks; the breath moves them a little.
    ctl["open"] = ctl.get("open", 0.0) + np.maximum(0, mood["gape"] + key("open")) * (1 - gate) * (0.82 + 0.25 * breath(n, speech, seed + 3))
    lift = np.maximum(ctl["brow"], 0) + np.maximum(-ctl["stern"], 0)
    less = BROW_LIFT * np.tanh(lift / BROW_LIFT) / np.maximum(lift, 1e-6)
    ctl["brow"] = np.where(ctl["brow"] > 0, ctl["brow"] * less, ctl["brow"])
    ctl["stern"] = np.where(ctl["stern"] < 0, ctl["stern"] * less, ctl["stern"])
    dy, dp = np.gradient(yaw) * FPS, np.gradient(pitch) * FPS
    sp = np.hypot(dy, dp)
    shifts = [float(t[i]) for i in range(2, n - 2) if sp[i] > 26 and sp[i] == sp[max(0, i - 8):i + 9].max()]
    if speech:  # people blink as a phrase ends
        shifts.append(min(speech[0][1] + 0.22, n / FPS - 0.35))
    if speech and speech[0][0] > 0.35:  # and never on the first strong word
        shot = dict(shot, no_blink=[*shot.get("no_blink", ()), (speech[0][0] - 0.1, speech[0][0] + 0.6)])
    cut = [(-1, 0.45), (n / FPS - 0.2, n / FPS + 1)]  # a shot never opens or ends on closed eyes
    b, at_b = blinks(n, mood["blink"], shifts, [*shot.get("no_blink", ()), *cut], seed + 5)
    lid = mood["lid"] + key("lid")
    exp += shape(dict(ctl, gaze_x=-ctl["gaze_x"] * facing))  # the network counts to the right of the picture
    br = breath(n, speech, seed + 3)
    if "sigh" in beats:  # one deep breath that everybody can see
        br = 0.45 * br + key("sigh")
    # The whole body speaks. It follows the head late and less, leans into a line, and
    # nods with the stressed words the way a heavy thing does: late, and past the mark.
    # Measured against a filmed actor: his shoulders travel some 50 pixels a second.
    lean = 0.33 * gf(np.interp(t - 0.14, t, pitch), 4.0) + key("lean")
    if speech:
        by = e * BODY.get(shot.get("mood"), 0.6)
        lean = lean + 2.4 * by * gf(((t > a - 0.25) & (t < a + dur)).astype(float), 6.0)
        lean = lean + spring(3.0 * by * (beat - beat.mean()) * gate, 1.4, 0.45)
    log.update(blinks=[round(x, 2) for x in at_b], shifts=[round(x, 2) for x in shifts])
    perf = dict(exp=exp, pitch=pitch.astype(np.float32), yaw=(yaw * facing).astype(np.float32), roll=(roll * facing).astype(np.float32),
                lid=(lid * (1 - b) + b).clip(-0.55, 1).astype(np.float32))
    return dict(perf=perf, breath=br, lean=lean, facing=facing, sway=still["sway"] * (1.3 + 0.7 * e), ctl={k: np.asarray(v) for k, v in ctl.items()}, log=log)
