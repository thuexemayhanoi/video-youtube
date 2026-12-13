"""API film: Claude (API) writes the film, the runner renders it.

usage: python cine3d/apifilm/make.py <order.json> [--out output]

The order file gives id, title, seconds, brief (and optional fps/width/height). Claude writes:
  - meta JSON: dialogue lines (Vietnamese), sound cues, poster time
  - scene.html: a self-contained three.js r170 scene with window.setup() and window.renderFrame(t)
The runner then renders every frame headless (Chromium + SwiftShader), voices the lines with edge-tts,
builds sound effects procedurally, ducks the music under the voices, burns subtitles and writes
<out>/<id>/film.mp4 + poster.jpg + film.srt + writer.json (model, tokens, estimated cost).

Credentials: ANTHROPIC_API_KEY or Workload Identity Federation (see ytstudio/writer.py).
Model: APIFILM_MODEL (default claude-opus-5-5). Nothing printed contains the film's dialogue.
"""
import asyncio, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT))
from ytstudio.writer import prepare_credentials  # noqa: E402

import anthropic  # noqa: E402

SR = 48000
PRICES = {"claude-opus-5-5": (4.0, 20.0), "claude-sonnet-5-5": (2.0, 10.0), "claude-fable-5-2": (8.0, 40.0)}
VOICES = {  # edge-tts voice, rate, pitch
    "narrator": ("vi-VN-NamMinhNeural", "-6%", "-4Hz"),
    "fisherman": ("vi-VN-NamMinhNeural", "-14%", "-12Hz"),
    "wife": ("vi-VN-HoaiMyNeural", "-4%", "-6Hz"),
    "fish": ("vi-VN-HoaiMyNeural", "-8%", "+2Hz"),
}
SFX_TYPES = ["waves_bed", "wind_bed", "rain_bed", "splash", "shimmer", "thunder", "creak", "rope", "whoosh"]

SYSTEM = """You are an award-winning animation director and a senior three.js graphics engineer.
You write short films for an adult (18-40) Vietnamese YouTube audience: cinematic, moody, mature in tone,
never childish, never cute-cartoon. You also write the complete, working three.js code that renders the film."""

PROMPT = """Make a {seconds}-second cinematic 3D short.

TITLE: {title}
BRIEF: {brief}

Return exactly two fenced blocks, in this order, and nothing else of importance:

```json
{{
  "title": "...",
  "logline": "one sentence, Vietnamese",
  "lines": [{{"at": 0.4, "speaker": "narrator|fisherman|wife|fish", "text": "Vietnamese line"}}],
  "sfx": [{{"type": "{sfx_types}", "at": 0.0, "dur": {seconds}, "gain": 0.6}}],
  "poster_t": 6.5
}}
```

```html
<!doctype html> ... the full scene ...
```

DIALOGUE rules
- Natural, literary, adult Vietnamese (old Russian fairy tale retold for grown-ups: weariness, greed, fate).
- Speech must fit: at most about 2.2 Vietnamese words per second of free time; leave >= 0.3 s between lines;
  the last line must end by {seconds} - 0.4 s. 2 to 4 lines total. Lines are spoken over the picture.
- "_bed" sounds span the whole film (at 0, dur {seconds}); one-shot sounds are placed on the action.

SCENE rules (scene.html) - it runs headless on a CPU (Chromium + SwiftShader WebGL2), so it must be correct AND light:
- Import map exactly: {{"imports": {{"three": "./three.module.js", "three/addons/": "./addons/"}}}}. three.js r170.
  No other network access, no external textures/models/fonts: build everything procedurally
  (geometry, CanvasTexture, ShaderMaterial).
- <body style="margin:0;background:#000">, one canvas of exactly {width}x{height} CSS px;
  renderer = new THREE.WebGLRenderer({{antialias: true, preserveDrawingBuffer: true}}); setPixelRatio(1);
  setSize({width}, {height}); outputColorSpace SRGB; toneMapping ACESFilmic.
- Define `window.setup = async () => {{...}}` (build everything, resolve when ready) and
  `window.renderFrame = (t) => {{...}}` that sets the whole world state for time t (seconds) and renders ONE frame
  synchronously. Fully deterministic: no requestAnimationFrame, no clocks, no Math.random (use a seeded PRNG).
- Budget: under 200k triangles, at most one shadow-casting light (shadow map <= 2048), no SSAO/SSR.
  Post-processing allowed only: EffectComposer + RenderPass + UnrealBloomPass (threshold >= 0.8) + OutputPass.
  If you use the composer, render with it inside renderFrame and size it {width}x{height}.
- Look: a real animated feature, not a tech demo. Stormy dusk sea with animated waves (vertex shader), wet rocks,
  a small wooden boat, an OLD FISHERMAN built from primitives with real proportions (weathered face, grey beard,
  patched clothes, hands, posture), a net with ropes, the GOLDEN FISH glowing with iridescent scales and
  flowing fins. Volumetric-feeling light (god rays faked with additive cones/sprites), fog, rain or spray particles
  (deterministic), rim light, strong colour grade (teal-orange or cold-blue with gold accent), letterbox optional.
- Direction: at least 3 distinct shots with cuts or motivated camera moves (establishing, close-up on the old man,
  reveal of the golden fish). Animate the characters (breathing, arm/net motion, fish swimming/leaping).
- No text, letters or UI inside the scene (subtitles are added later).
- The code must run without errors on first try: double-check every three.js API name for r170.
"""

REPAIR = """The scene failed the render check on the CPU renderer. Problems:
{problems}
Return the corrected full ```html``` block (and the ```json``` block again, unchanged unless timing must change).
Keep the film's intent; fix the cause. Prefer simpler, robust code over ambitious code that breaks."""


def log(*a):
    print(*a, flush=True)


def blocks(text):
    j = re.search(r"```json\s*\n(.*?)```", text, re.S)
    h = re.search(r"```html\s*\n(.*?)```", text, re.S)
    return (json.loads(j.group(1)) if j else None), (h.group(1).strip() if h else None)


def ask(client, model, messages, usage):
    t0 = time.time()
    with client.messages.stream(model=model, max_tokens=64000, system=SYSTEM, messages=messages,
                                thinking={"type": "adaptive"}, output_config={"effort": "high"}) as st:
        msg = st.get_final_message()
    if msg.stop_reason == "refusal":
        raise RuntimeError("model refused")
    u = msg.usage
    usage.append({"input_tokens": u.input_tokens, "output_tokens": u.output_tokens, "seconds": round(time.time() - t0, 1),
                  "stop_reason": msg.stop_reason})
    log(f"  claude {model}: {u.input_tokens} in / {u.output_tokens} out, {time.time()-t0:.0f}s, stop={msg.stop_reason}")
    return msg, "".join(b.text for b in msg.content if b.type == "text")


def prepare_scene_dir(sdir, html):
    nm = HERE / "node_modules" / "three"
    sdir.mkdir(parents=True, exist_ok=True)
    for f in (nm / "build").glob("*.js"):
        shutil.copy(f, sdir / f.name)
    if not (sdir / "addons").exists():
        shutil.copytree(nm / "examples" / "jsm", sdir / "addons")
    (sdir / "index.html").write_text(html, encoding="utf-8")


def render(sdir, frames, o, times=None, workers=1):
    """Render frames with render.mjs; returns list of error strings."""
    frames.mkdir(parents=True, exist_ok=True)
    base = ["node", str(HERE / "render.mjs"), str(sdir), str(frames), str(o["width"]), str(o["height"]), str(o["fps"]),
            str(o["seconds"])]
    if times is not None:
        r = subprocess.run(base + ["--times", ",".join(f"{t:.3f}" for t in times)], capture_output=True, text=True,
                           timeout=900)
        procs = [r]
    else:
        ps = [subprocess.Popen(base + ["--worker", str(i), str(workers)], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                               text=True) for i in range(workers)]
        procs = []
        for p in ps:
            out, err = p.communicate(timeout=5400)
            procs.append(subprocess.CompletedProcess(p.args, p.returncode, out, err))
    errs = []
    for r in procs:
        for line in (r.stdout or "").splitlines():
            if line.startswith("ERR "):
                errs.append(line[4:][:600])
            elif line.startswith("INFO "):
                log("  " + line[5:])
        if r.returncode:
            errs.append(f"renderer exit {r.returncode}: {(r.stderr or '')[-800:]}")
    return list(dict.fromkeys(errs))[:12]


def check_frames(frames):
    from PIL import Image, ImageStat
    probs = []
    files = sorted(frames.glob("*.jpg"))
    if not files:
        return ["no frames were produced"]
    for f in files:
        st = ImageStat.Stat(Image.open(f).convert("L"))
        if st.mean[0] < 10 or st.stddev[0] < 6:
            probs.append(f"{f.name}: frame is nearly black or flat (mean {st.mean[0]:.1f}, std {st.stddev[0]:.1f})")
    return probs


# ---------- audio ----------
def bfilt(x, kind, f):
    from scipy.signal import butter, lfilter
    b, a = butter(2, np.array(f) / (SR / 2), btype=kind)
    return lfilter(b, a, x)


def synth(kind, dur, seed):
    rng = np.random.default_rng(seed)
    n = max(1, int(dur * SR))
    t = np.arange(n) / SR
    env_in = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.8 + 1e-9).clip(0, 1)
    if kind == "waves_bed":
        x = bfilt(np.cumsum(rng.standard_normal(n)) * 0.02, "lowpass", 700)
        x = x - bfilt(x, "lowpass", 40)
        swell = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * t + 1.3) * np.sin(2 * np.pi * 0.27 * t)
        x = x * swell + 0.35 * bfilt(rng.standard_normal(n), "bandpass", [1500, 5000]) * (swell ** 3)
        return x * env_in
    if kind == "wind_bed":
        x = bfilt(rng.standard_normal(n), "bandpass", [250, 1400])
        return x * (0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * t) ** 2) * env_in
    if kind == "rain_bed":
        x = bfilt(rng.standard_normal(n), "highpass", 2500) * 0.6
        drops = (rng.random(n) < 0.0009) * rng.random(n)
        return (x + bfilt(drops, "bandpass", [2000, 7000]) * 8) * env_in
    if kind == "splash":
        e = np.exp(-t / 0.18) * np.minimum(1, t / 0.01)
        return bfilt(rng.standard_normal(n), "bandpass", [300, 6000]) * e + 0.5 * bfilt(rng.standard_normal(n), "lowpass", 300) * e
    if kind == "shimmer":
        x = np.zeros(n)
        for i, fr in enumerate([1318.5, 1567.98, 1975.53, 2349.32, 2637.0, 3135.96]):
            st = i * 0.09
            tt = np.clip(t - st, 0, None)
            x += (t >= st) * np.sin(2 * np.pi * fr * tt + i) * np.exp(-tt / 0.9) * 0.18
        return x
    if kind == "thunder":
        e = np.minimum(1, t / 0.25) * np.exp(-t / 1.4)
        return bfilt(np.cumsum(rng.standard_normal(n)) * 0.03, "lowpass", 160) * e * (1 + 0.6 * rng.standard_normal(n).cumsum().clip(-1, 1) * 0)
    if kind == "creak":
        f0 = 95 + 25 * np.sin(2 * np.pi * 1.7 * t)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
        return bfilt(saw, "bandpass", [200, 1800]) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    if kind == "rope":
        return bfilt(rng.standard_normal(n), "bandpass", [800, 3000]) * (np.sin(2 * np.pi * 7 * t) ** 8) * np.sin(np.pi * np.clip(t / dur, 0, 1))
    if kind == "whoosh":
        return bfilt(rng.standard_normal(n), "bandpass", [400, 2500]) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 3
    return np.zeros(n)


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


async def tts(text, voice, rate, pitch, path):
    import edge_tts
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(path))


def build_audio(meta, o, work):
    secs = o["seconds"]
    n = int(secs * SR)
    voice = np.zeros(n)
    srt = []
    lines = sorted(meta.get("lines", []), key=lambda l: float(l["at"]))
    for i, ln in enumerate(lines):
        v, rate, pitch = VOICES.get(ln.get("speaker"), VOICES["narrator"])
        mp3 = work / f"line{i}.mp3"
        asyncio.run(tts(ln["text"], v, rate, pitch, mp3))
        x = decode(mp3)
        nz = np.nonzero(np.abs(x) > 0.01)[0]
        if len(nz):
            x = x[max(0, nz[0] - 600): nz[-1] + 2400]
        at = float(ln["at"])
        end_lim = (float(lines[i + 1]["at"]) - 0.15) if i + 1 < len(lines) else secs - 0.25
        room = max(0.5, end_lim - at)
        dur = len(x) / SR
        if dur > room:  # speed up a little, never more than 1.3x
            tempo = min(1.3, dur / room)
            tmp = work / f"line{i}_fast.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-filter:a", f"atempo={tempo:.3f}", str(tmp)], check=True)
            x = decode(tmp)
            log(f"  line {i}: {dur:.2f}s > {room:.2f}s, atempo {tempo:.2f}")
        s = int(at * SR)
        x = x[: max(0, n - s)]
        voice[s:s + len(x)] += x
        srt.append((at, at + len(x) / SR, ln["text"]))
    voice = norm(voice, 0.9) if np.any(voice) else voice

    sfx = np.zeros(n)
    for j, c in enumerate(meta.get("sfx", [])):
        if c.get("type") not in SFX_TYPES:
            continue
        at, dur = float(c.get("at", 0)), float(c.get("dur", 1.0))
        dur = max(0.05, min(dur, secs - at))
        x = norm(synth(c["type"], dur, 1000 + j), float(c.get("gain", 0.6)))
        s = int(at * SR)
        sfx[s:s + len(x)] += x[: n - s]
    sfx = norm(sfx, 0.55) if np.any(sfx) else sfx

    music_src = ROOT / "cine3d" / "music" / "cine3d" / o.get("music", "photoreal.ogg")
    music = decode(music_src)[: n] if music_src.exists() else np.zeros(n)
    music = np.pad(music, (0, n - len(music)))
    t = np.arange(n) / SR
    music *= np.minimum(1, t / 0.8) * np.clip((secs - t) / 1.5, 0, 1)
    # duck music under the voice
    env = np.convolve(np.abs(voice), np.ones(int(0.05 * SR)) / int(0.05 * SR), mode="same")
    env = np.convolve((env > 0.02).astype(float), np.ones(int(0.25 * SR)) / int(0.25 * SR), mode="same")
    music = norm(music, 1.0) * (0.42 - 0.27 * np.clip(env, 0, 1))

    mix = voice + 0.8 * sfx + music
    st = np.stack([mix + 0.08 * np.roll(sfx, 240), mix + 0.08 * np.roll(sfx, -240)], axis=1)
    st = norm(st, 0.95).astype(np.float32)
    raw = work / "mix_raw.f32"
    st.tofile(raw)
    wav = work / "mix.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw),
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), str(wav)], check=True)
    return wav, srt


def write_srt(srt, path):
    def ts(x):
        ms = int(round(x * 1000))
        return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
    path.write_text("".join(f"{i+1}\n{ts(a)} --> {ts(b)}\n{txt}\n\n" for i, (a, b, txt) in enumerate(srt)), encoding="utf-8")


def main():
    args = sys.argv[1:]
    out = Path(args[args.index("--out") + 1]) if "--out" in args else ROOT / "output"
    order_path = Path(args[0])
    o = {"fps": 24, "width": 1920, "height": 1080, **json.loads(order_path.read_text(encoding="utf-8"))}
    fid = o["id"]
    work = out / fid / "_work"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    model = os.environ.get("APIFILM_MODEL") or "claude-opus-5-5"
    prepare_credentials()
    client = anthropic.Anthropic()
    usage = []

    log(f"[{fid}] 1/4 Claude writes the film")
    messages = [{"role": "user", "content": PROMPT.format(seconds=o["seconds"], title=o["title"], brief=o["brief"],
                                                          width=o["width"], height=o["height"], sfx_types="|".join(SFX_TYPES))}]
    msg, text = ask(client, model, messages, usage)
    meta, html = blocks(text)
    sdir, frames = work / "scene", work / "frames"
    for attempt in range(3):
        problems = []
        if not meta or not html:
            problems.append("the reply did not contain both a ```json``` block and an ```html``` block")
        else:
            prepare_scene_dir(sdir, html)
            shutil.rmtree(frames, ignore_errors=True)
            s = o["seconds"]
            problems = render(sdir, frames, o, times=[0.5, s * 0.35, s * 0.62, s - 0.5])
            problems += check_frames(frames)
        log(f"  check {attempt}: {'PASS' if not problems else str(len(problems)) + ' problem(s)'}")
        for p in problems:
            log("   - " + p[:300])
        if not problems:
            break
        if attempt == 2:
            raise SystemExit("scene still failing after 2 repairs")
        messages += [{"role": "assistant", "content": msg.content},
                     {"role": "user", "content": REPAIR.format(problems="\n".join("- " + p for p in problems))}]
        msg, text = ask(client, model, messages, usage)
        m2, h2 = blocks(text)
        meta, html = (m2 or meta), (h2 or html)

    log(f"[{fid}] 2/4 render {o['seconds']}s @ {o['fps']}fps {o['width']}x{o['height']}")
    shutil.rmtree(frames, ignore_errors=True)
    t0 = time.time()
    errs = render(sdir, frames, o, workers=int(os.environ.get("WORKERS", "3")))
    nfr = len(list(frames.glob("*.jpg")))
    log(f"  {nfr} frames in {time.time()-t0:.0f}s; errors: {len(errs)}")
    if nfr < int(o["seconds"] * o["fps"]) - 1:
        raise SystemExit(f"render incomplete: {nfr} frames; {errs[:3]}")

    log(f"[{fid}] 3/4 voices, sound, music")
    wav, srt = build_audio(meta, o, work)
    dest = out / fid
    write_srt(srt, dest / "film.srt")

    log(f"[{fid}] 4/4 encode")
    sub = str(dest / "film.srt").replace("\\", "/").replace(":", "\\:")
    vf = (f"noise=alls=3:allf=t,vignette=PI/5,"
          f"subtitles='{sub}':force_style='FontName=DejaVu Sans,FontSize=15,PrimaryColour=&H00F0F0F0,"
          f"OutlineColour=&H80000000,BorderStyle=1,Outline=1.2,Shadow=0,MarginV=42'")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(o["fps"]), "-i", str(frames / "f_%05d.jpg"),
                    "-i", str(wav), "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(dest / "film.mp4")], check=True)
    pt = float(meta.get("poster_t", o["seconds"] / 2))
    pf = frames / f"f_{min(nfr - 1, int(pt * o['fps'])):05d}.jpg"
    shutil.copy(pf, dest / "poster.jpg")
    pin, pout = PRICES.get(model, (4.0, 20.0))
    cost = sum(u["input_tokens"] * pin + u["output_tokens"] * pout for u in usage) / 1e6
    (dest / "writer.json").write_text(json.dumps({"id": fid, "model": model, "calls": usage,
                                                  "est_cost_usd": round(cost, 4), "title": meta.get("title"),
                                                  "lines": len(meta.get("lines", [])), "frames": nfr},
                                                 ensure_ascii=False, indent=2), encoding="utf-8")
    shutil.copy(sdir / "index.html", dest / "scene.html")
    shutil.rmtree(work, ignore_errors=True)
    log(f"[{fid}] DONE  est. API cost ${cost:.3f}")


if __name__ == "__main__":
    main()
