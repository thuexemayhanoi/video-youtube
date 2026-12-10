"""Screenplay → per-line voice WAVs (Kokoro, offline) + durations + lip-sync envelopes.
usage: python voices.py <screenplay.json> <workdir>
writes <workdir>/voices/<lid>.wav (48 kHz mono, processed per character), voices/dur.json, voices/lips.json, lines.json
Kokoro runs through Lemo-Opuscar core/tts/tts.py (LEMO env var). Lines already rendered with the same text/voice are reused (cache)."""
import json, os, sys, subprocess, hashlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, resample_poly
sp_path, work = sys.argv[1], os.path.abspath(sys.argv[2])
SP = json.load(open(sp_path)); LEMO = os.environ.get("LEMO", os.path.expanduser("~/lemo-opuscar"))
PY = os.environ.get("LEMO_PY", f"{LEMO}/.venv/bin/python"); SR = 48000
cast = {c["id"]: c for c in SP["cast"]}
os.makedirs(f"{work}/voices", exist_ok=True); os.makedirs(f"{work}/raw", exist_ok=True)

def tts_text(t):  # what Kokoro reads (subtitle keeps the screenplay text)
    r = t.replace("...", ", ").replace("—", ", ").replace(" - ", ", ")
    for a, b in [("Sev-7", "Sev seven"), ("Ne... ga...", "Neh, gah"), ("Ne...", "Neh"), ("o'clock", "o clock")]:
        r = r.replace(a, b)
    return r

lines = []; n = 0
for sc in SP["scenes"]:
    for b in sc["beats"]:
        if b["type"] != "line": continue
        n += 1; c = cast[b["who"]]; lid = f"L{n:03d}"
        b["lid"] = lid
        txt = b.get("say") or tts_text(b["text"])
        key = hashlib.sha1(f'{txt}|{c["voice"]}|{c.get("speed", 1)}|{c.get("fx", "")}|{b.get("off", False)}'.encode()).hexdigest()[:12]
        lines.append({"id": lid, "who": b["who"], "text": txt, "sub": b["text"], "voice": c["voice"], "speed": c.get("speed", 1.0), "key": key, "off": b.get("off", False)})
json.dump(lines, open(f"{work}/lines.json", "w"), indent=1)

# cache: only synthesize lines whose key changed
keys_path = f"{work}/raw/keys.json"; old = json.load(open(keys_path)) if os.path.exists(keys_path) else {}
todo = [l for l in lines if old.get(l["id"]) != l["key"] or not os.path.exists(f"{work}/raw/{l['id']}.wav")]
if todo:
    req = [{"id": l["id"], "text": l["text"], "voice": l["voice"], "speed": l["speed"], "lang": "en-us"} for l in todo]
    json.dump(req, open(f"{work}/raw/req.json", "w"))
    subprocess.run([PY, f"{LEMO}/core/tts/tts.py", f"{work}/raw/req.json", f"{work}/raw"], check=True, cwd=LEMO)
    for l in todo: old[l["id"]] = l["key"]
    json.dump(old, open(keys_path, "w"))

def peq(x, f, g, q=1.0):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)

dur, lips = {}, {}
for l in lines:
    y, sr = sf.read(f"{work}/raw/{l['id']}.wav")
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr)
    fx = cast[l["who"]].get("fx")
    if fx == "robot":   # light ring-mod + comb: metallic but intelligible
        t = np.arange(len(y)) / SR; rm = y * np.sin(2 * np.pi * 55 * t)
        d = int(.006 * SR); comb = y.copy(); comb[d:] += .45 * y[:-d]
        y = .78 * comb + .22 * rm; y = peq(y, 1800, 3, 1.2)
    if fx == "small":   # tiny creature: +3 semitones (shorter, higher)
        y = resample_poly(y, 84, 100)
    if fx == "big":     # giant / deep: -2 semitones
        y = resample_poly(y, 112, 100)
    if fx == "ghost":   # airy echo
        y = bp(y, 150, 7000); out = y.copy()
        for k, a in ((.09, .45), (.19, .25), (.31, .12)):
            d = int(k * SR); out = np.concatenate([out, np.zeros(d)]) if len(out) < len(y) + d else out; out[d:d + len(y)] += a * y
        y = out
    if fx == "radio" or fx == "vintage":   # old radio / 1930s recording band
        y = bp(y, 300, 3800) * 1.5; y = np.tanh(y * 1.3)
    if l["off"]:        # earpiece voice: telephone band
        y = bp(y, 380, 3400) * 1.6; y = np.tanh(y * 1.5)
    y = np.concatenate([np.zeros(int(.04 * SR)), y, np.zeros(int(.06 * SR))])
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(f"{work}/voices/{l['id']}.wav", y.astype(np.float32), SR)
    dur[l["id"]] = round(len(y) / SR, 3)
    hop = SR // 24; win = int(.05 * SR); o = []
    pad = np.concatenate([np.zeros(win), y, np.zeros(win)])
    for i in range(int(len(y) / hop) + 1):
        seg = pad[i * hop + win // 2: i * hop + win // 2 + win]; o.append(float(np.sqrt((seg ** 2).mean())) if len(seg) else 0.)
    o = np.array(o); p = np.percentile(o, 95) + 1e-9
    lips[l["id"]] = [round(float(v), 2) for v in np.clip((o / p - .1) / .8, 0, 1)]
json.dump(dur, open(f"{work}/voices/dur.json", "w"), indent=0)
json.dump(lips, open(f"{work}/voices/lips.json", "w"))
print(f"voices: {len(lines)} lines, {sum(dur.values()):.1f} s of speech, synthesized {len(todo)}")
