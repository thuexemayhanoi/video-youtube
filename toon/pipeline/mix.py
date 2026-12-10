"""Mix an episode soundtrack from timeline.json: dialogue + music cues (looped, ducked) + procedural SFX.

usage: python mix.py <workdir> <music_dir> [out.wav]
  workdir   holds timeline.json and voices/<lid>.wav (from voices.py / timeline.py)
  music_dir holds <cue>.wav files (48 kHz stereo, e.g. ACE-Step cues for the style)
Writes <workdir>/mix.wav (48 kHz stereo float32, length = timeline dur) and mix_report.json.
SFX use Lemo-Opuscar core/audio/sfx.py (MIT) plus local recipes below.
"""
import json, os, sys, numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d

LEMO = os.environ.get("LEMO", os.path.expanduser("~/lemo-opuscar"))
sys.path.insert(0, f"{LEMO}/core/audio")
import sfx as X  # noqa: E402
SR = X.SR
rng = np.random.default_rng(11)

# cue fallbacks when a cue file is missing from the library
FALLBACK = {"tension": ["weird", "theme"], "weird": ["tension", "comedy"], "chase": ["tension", "theme"],
            "sad": ["calm"], "calm": ["sad", "comedy"], "finale": ["theme"], "comedy": ["theme"], "theme": ["comedy"]}
MUSIC_BED, MUSIC_DUCK = 0.30, 0.11       # linear gains (≈ -10.5 dB / -19 dB under speech)
ROOM_TONE = 0.012


def tone(d, f0, f1=None, kind="sin"):
    f1 = f0 if f1 is None else f1; tt = X.t_(d); f = np.linspace(f0, f1, len(tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sq": return np.sign(np.sin(ph)) * .5
    if kind == "tri": return 2 / np.pi * np.arcsin(np.sin(ph))
    return np.sin(ph)


def fade(x, a=.005, b=.02):
    n, m = int(a * SR), int(b * SR); x = x.copy()
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m)
    return x


def cat(*xs, gap=0.0):
    g = np.zeros(int(gap * SR)); out = []
    for x in xs: out += [x, g]
    return np.concatenate(out[:-1]) if out else np.zeros(1)


# —— local recipes (procedural, original) ——
def s_blip(): return fade(cat(tone(.07, 1320) * .6, tone(.07, 1760) * .6, gap=.04))
def s_boot(): return fade(cat(tone(.12, 523, kind="tri"), tone(.12, 659, kind="tri"), tone(.12, 784, kind="tri"), tone(.3, 1047, kind="tri") * X.env_exp(.3, .15)) * .6, .005, .08)
def s_squeak(): return fade(tone(.22, 1400, 2600) * np.sin(np.pi * X.t_(.22) / .22) * .6)
def _steps(n, gap):
    out = np.zeros(int((n * gap + .4) * SR))
    for k in range(n):
        s = X.thump(.45, 90 + rng.random() * 20)[:int(.3 * SR)] * .6 + np.pad(X.step(.35), (0, int(.25 * SR)))[:int(.3 * SR)]
        i = int(k * gap * SR); out[i:i + len(s)] += s
    return out
def s_sting(): return fade(cat(tone(.18, 392, kind="tri"), tone(.18, 370, kind="tri"), tone(.7, 349, kind="tri") * (1 + .3 * np.sin(2 * np.pi * 6 * X.t_(.7)))) * .5, .005, .2)
def s_device(d=2.0):
    tt = X.t_(d); hum = (tone(d, 110) + .5 * tone(d, 220.7) + .25 * tone(d, 331)) * (.6 + .4 * np.sin(2 * np.pi * 7 * tt))
    rise = tone(d, 300, 1400) * np.minimum(1, tt / d) ** 2 * .35
    return fade((hum * .4 + rise) * np.minimum(1, tt / .15), .01, .25)
def s_slurp():
    d = .7; tt = X.t_(d); n = X.bp(X.noise(d), 600, 2200) * (.5 + .5 * np.sin(2 * np.pi * 14 * tt)) ** 2
    return fade(n * np.sin(np.pi * tt / d) * .8, .01, .05)
def s_buzz(): d = .6; return fade(np.tanh(tone(d, 98, kind="sq") * 3) * .35 * (np.sin(2 * np.pi * 30 * X.t_(d)) > -.2), .005, .04)
def s_brush():
    d = 1.4; tt = X.t_(d); n = X.bp(X.noise(d), 2500, 7000) * np.abs(np.sin(2 * np.pi * 3.2 * tt)) ** 1.5
    return fade(n * .5, .02, .1)
def s_horn(): d = .55; return fade(np.tanh((tone(d, 349, kind="sq") + tone(d, 440, kind="sq")) * 2) * .3, .01, .06)
def s_stamp(): return X.thump(1, 60) * .9 + np.pad(X.clack(.7, .6), (0, int(.3 * SR)))[:len(X.thump(1, 60))]
def s_boing():
    d = .55; tt = X.t_(d); f = 180 + 260 * np.exp(-tt / .12) * np.cos(2 * np.pi * 9 * tt)
    return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * X.env_exp(d, .25) * .8)
def s_snore(d=2.0):
    tt = X.t_(d); inhale = X.lp(X.noise(d), 500) * np.sin(np.pi * np.clip(tt / (d * .55), 0, 1)) ** 2
    saw = X.lp(2 * ((tt * 62) % 1) - 1, 700) * np.sin(np.pi * np.clip((tt - d * .5) / (d * .5), 0, 1)) ** 2
    return fade(inhale * .35 + saw * .5, .02, .1)
def s_pop(): return X.pop(.8)
def s_whoosh(): return X.whoosh(.45, .5)
def s_ding(): return X.ding(.5)
def s_tick(): return X.click(1.3, .25)


RECIPES = {"blip": s_blip, "boot": s_boot, "squeak": s_squeak, "steps": lambda d=1.6: _steps(max(2, int(d / .3)), .3),
           "sting": s_sting, "device": s_device, "slurp": s_slurp, "buzz": s_buzz, "brush": s_brush, "horn": s_horn,
           "stamp": s_stamp, "boing": s_boing, "snore": s_snore, "pop": s_pop, "whoosh": s_whoosh, "ding": s_ding,
           "tick": s_tick, "thump": lambda: X.thump(.8), "crash": lambda: X.crash(.7), "creak": lambda: X.creak(.6),
           "rumble": lambda d=1.5: X.rumble(d, .6), "heartbeat": lambda: X.heartbeat(.8), "click": lambda: X.click(1, .6)}
SFX_GAIN = {"snore": .5, "steps": .45, "device": .55, "brush": .4, "tick": .5, "whoosh": .5, "rumble": .5}


def render_sfx(name, dur):
    fn = RECIPES.get(name)
    if fn is None: return None
    try: x = fn(dur)
    except TypeError: x = fn()
    return np.asarray(x, dtype=np.float64) * SFX_GAIN.get(name, .7)


def tighten(a, thr_db=-45.0, keep=0.25):
    """Generated cues end with several seconds of silence (and can hold a long gap): cut every silent run longer than
    2*keep down to 2*keep, so loops and crossfades never drop into a hole. Cuts happen inside silence, so no clicks."""
    f = int(0.05 * SR); n = len(a) // f
    if n < 4: return a
    rms = np.sqrt(np.mean(a[: n * f].reshape(n, f, -1) ** 2, axis=(1, 2)))
    loud = 20 * np.log10(rms + 1e-12) > thr_db; kf = max(1, int(keep / 0.05)); out = []; i = 0
    while i < n:
        j = i
        while j < n and loud[j] == loud[i]: j += 1
        if loud[i] or j - i <= 2 * kf: out.append(a[i * f: j * f])
        else:
            head = 0 if i == 0 else kf; tail = 0 if j == n else kf   # trim leading/trailing silence completely
            out.append(a[i * f: (i + head) * f]); out.append(a[(j - tail) * f: j * f])
        i = j
    return np.concatenate(out) if out else a


def load_cue(music_dir, cue, cache, missing):
    if cue in cache: return cache[cue]
    for c in [cue] + FALLBACK.get(cue, []):
        p = next((os.path.join(music_dir, c + e) for e in (".wav", ".flac", ".ogg") if os.path.exists(os.path.join(music_dir, c + e))), None)
        if p:
            a, sr = sf.read(p, dtype="float64", always_2d=True)
            assert sr == SR, f"{p}: {sr} Hz"
            if a.shape[1] == 1: a = np.repeat(a, 2, 1)
            a = tighten(a)
            a = a / max(1e-9, np.sqrt(np.mean(a ** 2)) / .12)   # RMS-normalise every cue to the same bed level
            if c != cue: missing.append(f"{cue}->{c}")
            cache[cue] = a; return a
    missing.append(f"{cue}->none"); cache[cue] = None; return None


def looped(a, n, xf=2.0):
    """Return n samples of cue a, looping with an equal-power crossfade."""
    if len(a) >= n: return a[:n]
    k = int(xf * SR); body = len(a) - k; out = np.zeros((n, 2)); pos = 0; w = np.linspace(0, np.pi / 2, k)[:, None]
    while pos < n:
        seg = a.copy()
        if pos > 0: seg[:k] *= np.sin(w)
        if pos + len(seg) < n: seg[-k:] *= np.cos(w)
        e = min(n, pos + len(seg)); out[pos:e] += seg[:e - pos]; pos += body
    return out


def main():
    wd, music_dir = sys.argv[1], sys.argv[2]
    out_path = sys.argv[3] if len(sys.argv) > 3 else os.path.join(wd, "mix.wav")
    T = json.load(open(os.path.join(wd, "timeline.json")))
    N = int(round(T["dur"] * SR)); vox = np.zeros((N, 2)); mus = np.zeros((N, 2)); fx = np.zeros((N, 2))
    scenes = {s["id"]: s for s in T["scenes"]}

    # —— dialogue ——
    speech = np.zeros(N)
    for L in T["lines"]:
        a, sr = sf.read(os.path.join(wd, "voices", L["lid"] + ".wav"), dtype="float64")
        sc = next((s for s in T["scenes"] if s["t0"] <= L["t0"] < s["t1"]), None)
        x = (sc or {}).get("block", {}).get(L["who"], 960) if sc else 960
        pan = 0.0 if L.get("off") else float(np.clip((x - 960) / 960 * .35, -.35, .35))
        X.add(vox, a, L["t0"], 1.0, pan)
        s = int(L["t0"] * SR); speech[s:s + len(a)] = 1

    # —— music: merge consecutive same-cue segments, crossfade between different cues ——
    segs = []
    for m in T["music"]:
        if segs and segs[-1]["cue"] == m["cue"] and abs(segs[-1]["t1"] - m["t0"]) < .05: segs[-1]["t1"] = m["t1"]
        else: segs.append(dict(m))
    cache, missing, used = {}, [], []
    XF = 1.0
    for i, m in enumerate(segs):
        t0 = max(0.0, m["t0"] - (XF / 2 if i else 0)); t1 = min(T["dur"], m["t1"] + (XF / 2 if i < len(segs) - 1 else 0))
        n = int((t1 - t0) * SR); s = int(t0 * SR); n = min(n, N - s)
        if n <= 0: continue
        if m["cue"] == "none":
            bed = np.repeat(X.lp(X.brown(n / SR), 300)[:n, None], 2, 1) * ROOM_TONE / .12 * .12; gain_end = .25
        else:
            a = load_cue(music_dir, m["cue"], cache, missing)
            if a is None: continue
            bed = looped(a, n); used.append(m["cue"])
        fi = int((XF if i else .8) * SR); fo = int((XF if i < len(segs) - 1 else 3.0) * SR)
        env = np.ones(n); env[:min(fi, n)] = np.sin(np.linspace(0, np.pi / 2, min(fi, n)))
        env[-min(fo, n):] = np.minimum(env[-min(fo, n):], np.cos(np.linspace(0, np.pi / 2, min(fo, n))))
        mus[s:s + n] += bed * env[:, None]

    # ducking envelope from speech activity (attack 80 ms, release 450 ms), silent holes cut the music
    look = maximum_filter1d(speech, size=int(.25 * SR))
    duck = uniform_filter1d(look, size=int(.18 * SR))
    gain = MUSIC_BED - (MUSIC_BED - MUSIC_DUCK) * np.clip(duck, 0, 1)
    for h0, h1 in T.get("holes", []):
        a, b = int(h0 * SR), int(h1 * SR); r = int(.12 * SR)
        gain[a:b] *= 0.05
        if a - r > 0: gain[a - r:a] *= np.linspace(1, .05, r)
        if b + r < N: gain[b:b + r] *= np.linspace(.05, 1, r)
    mus *= gain[:, None]

    # —— SFX: explicit + automatic ——
    events = [dict(e) for e in T["sfx"]]
    named = {(round(e["t"], 1)) for e in events}
    for b in T["beats"]:
        if b["type"] == "action" and not b.get("sfx"):
            if b.get("act") in ("enter_l", "enter_r", "exit_l", "exit_r"): events.append({"t": b["t0"], "name": "steps", "dur": b["dur"], "auto": 1})
            elif b.get("act") in ("jump", "hop"): events.append({"t": b["t0"], "name": "boing", "dur": .5, "auto": 1})
            elif b.get("act") in ("armsup", "shake"): events.append({"t": b["t0"], "name": "whoosh", "dur": .4, "auto": 1})
        if b["type"] == "title": events.append({"t": b["t0"], "name": "whoosh", "dur": .5, "auto": 1}); events.append({"t": b["t0"] + .9, "name": "ding", "dur": 1.5, "auto": 1})
        if b["type"] == "end": events.append({"t": b["t0"], "name": "ding", "dur": 1.5, "auto": 1})
    for tg in T["tags"]:   # typed caption box: soft ticks while the text types on
        n = min(len(tg["text"]), 28); step = min(.045, (tg["t1"] - tg["t0"]) * .35 / max(1, n))
        for k in range(0, n, 2): events.append({"t": tg["t0"] + .15 + k * step, "name": "tick", "dur": .05, "auto": 1})
    missing_sfx = []
    for e in sorted(events, key=lambda e: e["t"]):
        x = render_sfx(e["name"], e.get("dur", 1.0))
        if x is None: missing_sfx.append(e["name"]); continue
        X.add(fx, x, e["t"], 1.0, float(rng.uniform(-.25, .25)))

    mix = vox * 1.0 + mus + fx * .8
    for c in range(2): mix[:, c] = X.limit(mix[:, c], .89)
    sf.write(out_path, mix.astype(np.float32), SR, subtype="FLOAT")
    rep = {"dur": T["dur"], "samples": N, "cues_used": sorted(set(used)), "cue_fallbacks": sorted(set(missing)),
           "sfx_events": len(events), "sfx_auto": sum(1 for e in events if e.get("auto")), "sfx_missing": sorted(set(missing_sfx)),
           "peak": float(np.abs(mix).max()), "speech_cover": float(speech.mean())}
    json.dump(rep, open(os.path.join(wd, "mix_report.json"), "w"), indent=1)
    print(json.dumps(rep))


if __name__ == "__main__":
    main()
