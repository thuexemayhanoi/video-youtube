#!/usr/bin/env python3
"""YouTube thumbnail (1280x720) + matching 2.5 s hook intro for a finished Toon Universe film.

One key frame drives both, so the thumbnail and the first seconds of the video show the same picture, colours, title.
  1. pick the frame: subtitle-free moments (burned-in captions would show), away from chapter-start place tags, stable
     (not mid-cut), sharp, colourful, well exposed, close to the writer's thumbnail line (screenplay thumb.line);
  2. compose: zoomed crop that pushes the subject away from the title, style grade, vignette, 3–6 word title in the
     series' lettering (auto-fit, readable on a phone);
  3. hook (H = 2.5 s): reveal (white flash / iris-in for rubber-hose), slow push-in, title pop with overshoot, then the
     picture dissolves into the film's own first frame; audio = whoosh + hit + a slice of the series theme;
  4. join: the hook is encoded with the film's own x264 settings and the film's picture is stream-copied (V2, no second
     generation); if that cannot be done, one x264 pass of hook + film, capped so the file stays under MAX_MIB (380: the
     app delivery limit is 400 MiB);
  5. captions and chapters shifted by H; a light QA (format, duration, loudness, size, thumbnail) written to hook.json.
Idempotent: a film that already has hook.json is skipped unless FORCE=1 (the hook is never stacked twice).

usage: hook.py <dir with final.mp4, captions.en.srt, metadata.json, metadata.md> [--sp screenplay.json] [--text "A|B C"]
       [--t SECONDS] [--style slug] [--music-dir toon/music] [--preset fast] [--max-mib 380] [--no-video]
"""
import argparse, ast, json, os, re, shutil, subprocess, sys, tempfile, math
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__)); TOON = os.path.dirname(HERE)
W, H, FPS, HOOK = 1920, 1080, 30, 2.5
F_SCIFI, F_PANEL = os.path.join(TOON, "engine/scifi/fonts"), os.path.join(TOON, "engine/panels/fonts")
# lettering per series (fonts already shipped with the engines; SIL OFL)
STYLE = {
    "scifi-toon":      dict(font=(F_SCIFI, "titanone.woff2"), fill=["#ffffff", "#ffcf4a"], stroke="#1b1422", sat=1.28, con=1.10, tilt=-3, reveal="flash"),
    "rubber-hose":     dict(font=(F_SCIFI, "titanone.woff2"), fill=["#f6eed6", "#ffd23f"], stroke="#0b0b0b", sat=0.0, con=1.22, tilt=-4, reveal="iris"),
    "midcentury-toon": dict(font=(F_SCIFI, "Baloo2.ttf"), wght=800, fill=["#fff6e0", "#f2b134"], stroke="#2a1d14", plate="#2f8f8a", sat=1.22, con=1.08, tilt=-2, reveal="flash"),
    "cel-anime-80s":   dict(font=(F_PANEL, "p0.woff2"), fill=["#ffffff", "#5ef2ff"], stroke="#2a0b3d", plate="#ff2e88", sat=1.30, con=1.12, tilt=-5, reveal="flash"),
    "comic-history":   dict(font=(F_PANEL, "p28.woff2"), fill=["#fff4dc", "#e8b23a"], stroke="#1d1712", sat=1.15, con=1.12, tilt=-2, reveal="flash"),
    "manga-panels":    dict(font=(F_PANEL, "p29.woff2"), fill=["#ffffff", "#ff3b30"], stroke="#000000", sat=1.05, con=1.18, tilt=0, reveal="flash"),
}


def sh(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


def duration(p):
    return float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], text=True).stdout)


def ts(s):
    h, m, r = s.replace(",", ".").split(":"); return int(h) * 3600 + int(m) * 60 + float(r)


def fmt_ts(t):
    ms = int(round(t * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def read_srt(p):
    cues = []
    for blk in re.split(r"\n\s*\n", open(p, encoding="utf-8").read().strip()):
        m = re.search(r"(\d+:\d+:\d+[,.]\d+)\s*-->\s*(\d+:\d+:\d+[,.]\d+)", blk)
        if m: cues.append((ts(m.group(1)), ts(m.group(2)), " ".join(blk.split("\n")[2:])))
    return cues


def chapters_of(md):
    ch = md.get("chapters", [])
    if isinstance(ch, str): ch = ast.literal_eval(ch)
    return [float(c["t"]) for c in ch]


def grab(mp4, t, size=None, n=1, fps=4):
    vf = "scale=in_color_matrix=bt709:in_range=tv" + (f":w={size[0]}:h={size[1]}" if size else "") + (f",fps={fps}" if n > 1 else "") + ",format=rgb24"
    w, h = size or (W, H)
    raw = sh(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", mp4, "-vf", vf, "-frames:v", str(n), "-f", "rawvideo", "-"]).stdout
    a = np.frombuffer(raw, np.uint8)
    return [a[i * w * h * 3:(i + 1) * w * h * 3].reshape(h, w, 3) for i in range(len(a) // (w * h * 3))]


def score_frame(a, b, mono):
    f = a.astype(np.float32) / 255; g = f @ np.array([.299, .587, .114], np.float32)
    rg, yb = f[..., 0] - f[..., 1], .5 * (f[..., 0] + f[..., 1]) - f[..., 2]
    colour = math.hypot(rg.std(), yb.std()) + .3 * math.hypot(rg.mean(), yb.mean())
    lap = (np.abs(4 * g[1:-1, 1:-1] - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:])).mean()
    diff = np.abs(a.astype(np.int16) - b.astype(np.int16)).mean() / 255 if b is not None else .2
    return dict(colour=0 if mono else colour, contrast=float(g.std()), sharp=float(lap), mean=float(g.mean()), diff=float(diff))


def steady(mp4, t, half=.5, fps=10):
    """Blinks and in-between mouth shapes are brief: take the frame closest to the median of the surrounding second."""
    fr = grab(mp4, max(0, t - half), (320, 180), n=int(2 * half * fps) + 1, fps=fps)
    if len(fr) < 3: return t
    st = np.stack([f[:140].astype(np.float32) for f in fr]); med = np.median(st, 0)
    d = np.abs(st - med).mean((1, 2, 3)); i = int(np.argmin(d))
    return round(max(0, t - half) + i / fps, 2)


STRONG = {"surprised": 1.2, "panic": 1.2, "scared": 1.0, "angry": 1.0, "happy": .8, "excited": 1.0, "proud": .6, "sad": .5}


def shot_plan(S):
    """Replays timeline.py's camera rule (it depends on the screenplay only) → per spoken line: who, emo, shot, on."""
    cast = {c["id"]: c for c in S["cast"]}; plan = []
    for sc in S["scenes"]:
        ids = list(sc["cast"]); people = [c for c in ids if cast.get(c, {}).get("kind") != "creature"]
        last, other, n = None, None, 0
        for b in sc.get("beats", []):
            if b.get("type") != "line": continue
            spk = b["who"]; vis = ([c for c in ids if c != spk][:1] or [spk]) if b.get("off") else [spk]
            if last and last != spk and not b.get("off"): other = last
            if other is None: other = next((c for c in people if c != spk), None)
            shot = b.get("shot"); words = len(b["text"].split())
            if not shot:
                if n == 0: shot = "two" if other else "cu"
                elif b.get("off"): shot = "cu"
                elif words > 16 or n % 5 == 4: shot = "two" if other else "wide"
                elif b.get("emo") in ("panic", "surprised", "sad", "tender") or words <= 6: shot = "cu"
                else: shot = "two" if (n % 2 == 0 and other) else "cu"
            on = b.get("on") if isinstance(b.get("on"), str) else vis[0]
            plan.append({"who": spk, "emo": b.get("emo", "neutral"), "shot": shot, "on": on if shot == "cu" else None, "words": words, "text": b["text"]})
            last = spk if not b.get("off") else last; n += 1
    return plan


def align(plan, cues):
    """Line → (start, end) over its caption cues (long lines are split into several cues)."""
    norm = lambda x: re.sub(r"[^a-z0-9]+", " ", x.lower()).strip()
    spans, j = [], 0
    for p in plan:
        lt = norm(p["text"]); s = e = None; pos = 0
        while j < len(cues):
            ct = norm(re.sub(r"^[A-Z][A-Z0-9 .'()\-]*:\s", "", cues[j][2]))     # drop the "SPEAKER: " prefix only
            k = lt.find(ct, pos) if ct else -1
            if k >= 0 and k - pos <= 2:        # contiguous continuation of this line (a split long line)
                s = cues[j][0] if s is None else s; e = cues[j][1]; j += 1; pos = k + len(ct)
            else: break
        if s is None: return None
        spans.append((s, e))
    return spans


def pick_time(mp4, cues, chap, dur, thumb_line, mono, forced=None, S=None):
    """Prefer a close-up of the lead mid-line (expressive face, lip-sync); burned captions are cropped away below."""
    if forced is not None:   # owner's pick: keep the caption-safe close-up crop when a caption is on screen then
        return forced, {"mode": "closeup" if any(s - .2 <= forced <= e + 1.0 for s, e, _ in cues) else "gap", "forced": True}
    plan = shot_plan(S) if S and S.get("scenes") and S["scenes"][0].get("beats") else []
    spans = align(plan, cues) if plan else None
    if spans:
        cnt = {}
        for p in plan: cnt[p["who"]] = cnt.get(p["who"], 0) + 1
        lead = max(cnt, key=cnt.get); anchor = None
        if thumb_line:
            key = re.sub(r"\W+", " ", thumb_line.lower()).strip()
            anchor = next((s for s, e, tx in cues if key and key in re.sub(r"\W+", " ", tx.lower())), None)
        rows = []
        for (s, e), p in zip(spans, plan):
            if p["shot"] != "cu" or e - s < 1.0 or not (8 < s < dur - 40) or any(c <= s < c + 5.5 for c in chap): continue
            prior = (2.0 if p["on"] == lead else .6) + STRONG.get(p["emo"], 0)
            if anchor is not None: prior += 1.2 * math.exp(-((s - anchor) / 25) ** 2)
            prior += .4 * math.exp(-((s / dur - .6) / .25) ** 2)
            rows.append({"t": round(s + .5 * (e - s), 2), "prior": prior, "who": p["on"], "emo": p["emo"]})
        rows.sort(key=lambda r: -r["prior"]); rows = rows[:40]
        for r in rows:
            fr = grab(mp4, r["t"], (320, 180), n=2); r.update(score_frame(fr[0][:140], fr[1][:140] if len(fr) > 1 else None, mono))
        def z(k):
            v = np.array([r[k] for r in rows]); return (v - v.mean()) / (v.std() + 1e-6)
        sc = .6 * z("colour") + .5 * z("sharp") + .4 * z("contrast") - .8 * z("diff")
        for i, r in enumerate(rows):
            r["score"] = float(r["prior"] + sc[i] - 6 * max(0, abs(r["mean"] - .48) - .2) - (8 if r["diff"] > .06 or r["mean"] < .12 else 0))
        best = max(rows, key=lambda r: r["score"])
        best["t"] = steady(mp4, best["t"])
        alts = [r["t"] for r in sorted(rows, key=lambda r: -r["score"])[1:12]]
        return best["t"], {"alts": alts, "mode": "closeup", "lead": lead, "who": best["who"], "emo": best["emo"], "candidates": len(rows), "score": round(best["score"], 2)}
    # no shot plan (panel styles / mismatch): caption-free moments, scored on the picture alone
    anchor = None
    if thumb_line:
        key = re.sub(r"\W+", " ", thumb_line.lower()).strip()
        for s, e, tx in cues:
            if key and key in re.sub(r"\W+", " ", tx.lower()): anchor = s; break
    cand = []
    edges = [(0, 0)] + [(s, e) for s, e, _ in cues] + [(dur, dur)]
    for (s0, e0), (s1, e1) in zip(edges, edges[1:]):
        g0, g1 = e0 + .35, s1 - .25
        t = g0
        while t <= g1:
            if 10 < t < dur - 45 and not any(c <= t < c + 5.5 for c in chap): cand.append(round(t, 2))
            t += 1.6
    if anchor is not None: cand.sort(key=lambda t: abs(t - anchor))
    cand = cand[:150] if anchor is not None else cand[::max(1, len(cand) // 150)]
    rows = []
    for t in cand:
        fr = grab(mp4, t, (320, 180), n=2)
        if not fr: continue
        r = score_frame(fr[0], fr[1] if len(fr) > 1 else None, mono); r["t"] = t; rows.append(r)
    def z(k):
        v = np.array([r[k] for r in rows]); return (v - v.mean()) / (v.std() + 1e-6)
    sc = 1.0 * z("colour") + .8 * z("sharp") + .6 * z("contrast") - 1.2 * z("diff")
    for i, r in enumerate(rows):
        s = sc[i] - 6 * max(0, abs(r["mean"] - .48) - .18) - (8 if r["diff"] > .06 or r["mean"] < .12 else 0)
        if anchor is not None: s += 1.6 * math.exp(-((r["t"] - anchor) / 30) ** 2)
        s += .4 * math.exp(-((r["t"] / dur - .62) / .25) ** 2)        # second act / climax tends to carry the strongest picture
        r["score"] = float(s)
    best = max(rows, key=lambda r: r["score"])
    # refine: the sharpest, steadiest frame within ±0.4 s
    fine = []
    for dt in (-.4, -.2, 0, .2, .4):
        fr = grab(mp4, best["t"] + dt, (640, 360), n=2)
        if fr: r = score_frame(fr[0], fr[1] if len(fr) > 1 else None, mono); fine.append((r["sharp"] - 40 * r["diff"], best["t"] + dt))
    t = max(fine)[1] if fine else best["t"]
    return round(t, 2), {"anchor": anchor, "candidates": len(rows), "score": round(best["score"], 2)}


def load_font(st, px):
    d, f = st["font"]; fn = ImageFont.truetype(os.path.join(d, f), px)
    if st.get("wght"):
        try: fn.set_variation_by_axes([st["wght"]])
        except Exception: pass
    return fn


def split_lines(text):
    if "|" in text: return [l.strip().upper() for l in text.split("|") if l.strip()]
    w = text.upper().split(); n = 1 if len(w) <= 2 else 2 if len(w) <= 4 else 3
    best = None
    for cuts in __import__("itertools").combinations(range(1, len(w)), n - 1):
        parts = [" ".join(w[a:b]) for a, b in zip((0,) + cuts, cuts + (len(w),))]
        cost = max(len(p) for p in parts)
        if best is None or cost < best[0]: best = (cost, parts)
    return best[1]


def title_layer(lines, st, side):
    """RGBA 1920x1080 with the title block (shadow, plate, stroke, fill), anchored on `side`."""
    px = 260
    while px > 60:
        fn = load_font(st, px); sw = max(6, px // 9)
        boxes = [fn.getbbox(l, stroke_width=sw) for l in lines]
        bw = max(b[2] - b[0] for b in boxes); lh = int(px * 1.02); bh = lh * len(lines)
        if bw <= W * .47 and bh <= H * .68: break
        px -= 6
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); x0 = 90 if side == "left" else W - 90 - bw
    y0 = (H - bh) // 2 - 20
    sh_ = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dsh = ImageDraw.Draw(sh_); d = ImageDraw.Draw(lay)
    off = max(6, px // 14)
    for i, (l, b) in enumerate(zip(lines, boxes)):
        x = x0 + (0 if side == "left" else bw - (b[2] - b[0])) - b[0]; y = y0 + i * lh
        dsh.text((x + off, y + off), l, font=fn, fill=(0, 0, 0, 170), stroke_width=sw, stroke_fill=(0, 0, 0, 170))
        if st.get("plate"): d.text((x + off // 2 + 3, y + off // 2 + 3), l, font=fn, fill=st["plate"], stroke_width=sw, stroke_fill=st["stroke"])
        d.text((x, y), l, font=fn, fill=st["fill"][1] if (i == len(lines) - 1 and len(lines) > 1) else st["fill"][0], stroke_width=sw, stroke_fill=st["stroke"])
    sh_ = sh_.filter(ImageFilter.GaussianBlur(px // 18))
    out = Image.alpha_composite(sh_, lay)
    if st.get("tilt"): out = out.rotate(-st["tilt"], resample=Image.BICUBIC, center=(x0 + bw / 2, H / 2))
    return out, dict(px=px, lines=lines, box=[x0, y0, bw, bh])


def grade(img, st, side):
    if st["sat"] == 0: img = img.convert("L").convert("RGB")
    else: img = ImageEnhance.Color(img).enhance(st["sat"])
    img = ImageEnhance.Contrast(img).enhance(st["con"]).filter(ImageFilter.UnsharpMask(2, 70, 2))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    k = 1 - .38 * np.clip(r - .55, 0, 1) ** 1.4
    side_x = xx / W if side == "left" else 1 - xx / W
    k *= 1 - .42 * np.clip(1 - side_x / .62, 0, 1) ** 1.6          # darker behind the title for legibility
    return Image.fromarray(np.clip(np.asarray(img, np.float32) * k[..., None], 0, 255).astype(np.uint8))


def choose_side(a):
    g = a.astype(np.float32).mean(2); e = np.abs(np.diff(g, axis=1)).mean(0)
    third = len(e) // 3
    return "left" if e[:third].sum() <= e[-third:].sum() else "right"


def crop_box(side, z, top=False):
    cw, chh = W / z, H / z; x0 = 0 if side == "left" else W - cw          # window toward the title side → subject moves away
    y0 = 0 if top else (H - chh) * .35                                        # top: keep clear of burned-in captions (y > 840)
    return (x0, y0, x0 + cw, y0 + chh)


def ease_out(x): return 1 - (1 - x) ** 3


def ease_back(x, s=1.9): x -= 1; return 1 + (s + 1) * x ** 3 + s * x ** 2


def hook_audio(path, style, music_dir, sr=48000):
    n = int(HOOK * sr); t = np.arange(n) / sr; rng = np.random.default_rng(7)
    out = np.zeros((n, 2), np.float32)
    theme = next((os.path.join(music_dir, style, f) for f in ("theme.ogg", "finale.ogg", "chase.ogg") if os.path.exists(os.path.join(music_dir, style, f))), None)
    if theme:
        raw = sh(["ffmpeg", "-v", "error", "-i", theme, "-ac", "2", "-ar", str(sr), "-f", "f32le", "-"]).stdout
        m = np.frombuffer(raw, np.float32).reshape(-1, 2)
        if len(m) > n:
            hop = sr // 4; e = [float((m[i:i + n] ** 2).mean()) for i in range(0, len(m) - n, hop)]
            i0 = int(np.argmax(e)) * hop; seg = m[i0:i0 + n].copy()
            seg /= (np.sqrt((seg ** 2).mean()) + 1e-6); seg *= 10 ** (-17 / 20)
            env = np.minimum(1, t / .08) * np.clip((HOOK - t) / .7, 0, 1)
            out += seg * env[:, None]
    # whoosh: band-limited noise rising into the title hit
    nz = rng.standard_normal(n).astype(np.float32); spec = np.fft.rfft(nz); f = np.fft.rfftfreq(n, 1 / sr)
    spec *= np.exp(-((np.log(f + 1) - np.log(1800)) / .9) ** 2); wh = np.fft.irfft(spec, n).astype(np.float32)
    wh /= np.abs(wh).max() + 1e-6
    wenv = np.clip(t / .32, 0, 1) ** 2 * (t < .34) + (t >= .34) * np.exp(-(t - .34) / .08)
    out += (wh * wenv * .35)[:, None]
    th = .34; k = t >= th; tt = t[k] - th
    hit = np.zeros(n, np.float32)
    if style == "rubber-hose":   # cartoon "boing"
        hit[k] = .55 * np.sin(2 * np.pi * (320 * tt + 40 * np.sin(2 * np.pi * 9 * tt) / (2 * np.pi * 9) * 2 * np.pi)) * np.exp(-tt / .35)
    else:
        hit[k] = .8 * np.sin(2 * np.pi * 52 * tt) * np.exp(-tt / .32) + .25 * rng.standard_normal(k.sum()) * np.exp(-tt / .025)
    out += hit[:, None]
    out *= np.clip((HOOK - t) / .5, 0, 1)[:, None] ** .7
    out *= 10 ** (-1 / 20) / (np.abs(out).max() + 1e-6)
    import wave
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(out, -1, 1) * 32767).astype("<i2").tobytes())


def fast_join(hv, ha, mp4, tmp, outp, afc, ak, max_mib):
    """Hook encoded like the film + film picture stream-copied; audio rebuilt (hook + film, limiter) as in the full path."""
    try:
        sys.path.insert(0, HERE); import streamjoin as sj
        hm = os.path.join(tmp, "hook_v.mp4")
        ok, diff = sj.encode_like(["-i", hv], mp4, hm, f"scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,fps={FPS}")
        if not ok: return {"mode": "re-encode", "why": "headers differ: " + ",".join(diff)}
        sj.concat_copy([hm, mp4], outp, extra_inputs=["-i", ha, "-i", mp4],
                       extra_args=["-filter_complex", "[1:a]anull[ha];[2:a]anull[fa];" + afc, "-map", "[a]", "-c:a", "aac", "-b:a", f"{ak}k", "-ar", "48000"])
        n_h, n_f, n_o = sj.frames(hm), sj.frames(mp4), sj.frames(outp)
        if n_o != n_h + n_f: return {"mode": "re-encode", "why": f"frame count {n_o} != {n_h}+{n_f}"}
        if os.path.getsize(outp) > max_mib * 1048576: return {"mode": "re-encode", "why": "over the size cap: the full path caps the bitrate"}
        return {"mode": "stream-copy", "hook_frames": n_h, "film_frames": n_f, "film_reencoded": False}
    except Exception as e:   # any surprise: the proven full re-encode
        return {"mode": "re-encode", "why": f"fast path error: {e}"[:300]}


def shift_meta(d, dt):
    mj, mm = os.path.join(d, "metadata.json"), os.path.join(d, "metadata.md")
    md = json.load(open(mj)); ch = md.get("chapters", []); was_str = isinstance(ch, str)
    if was_str: ch = ast.literal_eval(ch)
    for i, c in enumerate(ch):
        if i: c["t"] = round(float(c["t"]) + dt, 2)
    md["chapters"] = str(ch) if was_str else ch
    if "runtime_s" in md: md["runtime_s"] = round(float(md["runtime_s"]) + dt, 2)
    old = {}
    def mmss(s): s = int(s); return f"{s // 3600}:{s // 60 % 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"
    for i, c in enumerate(ch): old[c["label"]] = "0:00" if i == 0 else mmss(c["t"])
    def fix(text):
        def rep(m):
            lab = m.group(2).strip(); return f"{old[lab]} {m.group(2)}" if lab in old else m.group(0)
        return re.sub(r"(?m)^(\d+:\d{2}(?::\d{2})?) (.+)$", rep, text)
    md["description"] = fix(md.get("description", ""))
    json.dump(md, open(mj, "w"), ensure_ascii=False, indent=1)
    if os.path.exists(mm):
        txt = fix(open(mm, encoding="utf-8").read())
        txt = re.sub(r"- Runtime: ([\d.]+) min", lambda m: f"- Runtime: {float(m.group(1)) + dt / 60:.2f} min", txt)
        if "## Intro hook" not in txt:
            txt += f"\n## Intro hook\nThe video opens with a {dt:g} s hook matching the YouTube thumbnail (youtube_thumbnail.jpg); captions and chapters are shifted to match.\n"
        open(mm, "w", encoding="utf-8").write(txt)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("dir"); ap.add_argument("--sp"); ap.add_argument("--text"); ap.add_argument("--t", type=float)
    ap.add_argument("--style"); ap.add_argument("--music-dir", default=os.path.join(TOON, "music"))
    ap.add_argument("--preset", default=os.environ.get("PRESET", "fast")); ap.add_argument("--max-mib", type=float, default=380)
    ap.add_argument("--no-video", action="store_true", help="thumbnail + preview frames only")
    a = ap.parse_args(); d = a.dir; mp4 = os.path.join(d, "final.mp4"); rep_p = os.path.join(d, "hook.json")
    if os.path.exists(rep_p) and os.environ.get("FORCE") != "1" and not a.no_video:
        print(json.dumps({"hook": "exists, skip"})); return
    S = json.load(open(a.sp or os.path.join(d, "screenplay.json")))
    style = a.style or S["style"]; st = STYLE.get(style, STYLE["scifi-toon"])
    md = json.load(open(os.path.join(d, "metadata.json"))); cues = read_srt(os.path.join(d, "captions.en.srt"))
    dur = duration(mp4); chap = chapters_of(md)
    th = S.get("thumb", {}) or {}
    text = a.text or th.get("text", "")
    nw = len(text.replace("|", " ").split())
    if not (3 <= nw <= 6): text = S["title"] if len(S["title"].split()) <= 6 else text
    t, info = pick_time(mp4, cues, chap, dur, th.get("line", ""), st["sat"] == 0, a.t, S)
    src = Image.fromarray(grab(mp4, t)[0])
    top = info.get("mode") == "closeup"; z = 1.30 if top else 1.14
    side = choose_side(np.asarray(src)[:840]); cb = crop_box(side, z, top)
    bg = grade(src.crop(tuple(int(v) for v in cb)).resize((W, H), Image.LANCZOS), st, side)
    lines = split_lines(text); title, tinfo = title_layer(lines, st, side)
    comp = Image.alpha_composite(bg.convert("RGBA"), title).convert("RGB")
    thumb = os.path.join(d, "youtube_thumbnail.jpg"); q = 92
    while True:
        comp.resize((1280, 720), Image.LANCZOS).save(thumb, quality=q, optimize=True, progressive=True)
        if os.path.getsize(thumb) < 1.9e6 or q < 70: break
        q -= 6
    comp.save(os.path.join(d, "hook_keyframe.png"))
    rep = {"hook_s": HOOK, "frame_t": t, "text": " | ".join(lines), "side": side, "style": style, "pick": info, "title": tinfo,
           "thumbnail": {"file": "youtube_thumbnail.jpg", "size": [1280, 720], "bytes": os.path.getsize(thumb)}}
    if a.no_video:
        print(json.dumps(rep)); return

    tmp = tempfile.mkdtemp(prefix="hook_", dir=d)
    try:
        first = Image.fromarray(grab(mp4, 0.0)[0]).convert("RGB")
        full = grade(src, st, side)                       # graded uncropped frame; the push-in starts from the crop window
        x0, y0, x1, y1 = cb; rng = np.random.default_rng(3)
        nfr = int(HOOK * FPS); hv = os.path.join(tmp, "hook.mkv")
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                "-c:v", "ffv1", "-pix_fmt", "rgb24", hv], stdin=subprocess.PIPE)
        mono = st["sat"] == 0
        for i in range(nfr):
            u = i / FPS; p = ease_out(min(1, u / HOOK)); zz = 1 + .075 * p
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; hw, hh = (x1 - x0) / 2 / zz, (y1 - y0) / 2 / zz
            fr = full.transform((W, H), Image.EXTENT, (cx - hw, cy - hh, cx + hw, cy + hh), Image.BICUBIC)
            ft = np.asarray(fr, np.float32)
            # title pop: overshoot scale-in from 0.18 s, gentle lift-off at the end
            if u >= .18:
                k = min(1, (u - .18) / .38); s = .72 + .28 * ease_back(k) if k < 1 else 1.0
                s *= 1 + .07 * max(0, (u - 1.95) / .55); alpha = min(1, (u - .18) / .12) * (1 - max(0, (u - 2.0) / .45))
                if alpha > 0:
                    bx, by, bw, bh = tinfo["box"]; ccx, ccy = bx + bw / 2, by + bh / 2
                    tl = title.transform((W, H), Image.AFFINE, (1 / s, 0, ccx - ccx / s, 0, 1 / s, ccy - ccy / s), Image.BICUBIC)
                    ta = np.asarray(tl, np.float32); al = ta[..., 3:] / 255 * min(1, alpha)
                    ft = ft * (1 - al) + ta[..., :3] * al
            # dissolve into the film's first frame
            if u > 1.95:
                m = ease_out(min(1, (u - 1.95) / .5)); ft = ft * (1 - m) + np.asarray(first, np.float32) * m
            # reveal
            if st["reveal"] == "iris" and u < .4:
                yy, xx = np.ogrid[0:H, 0:W]; r = ease_out(u / .4) * 1.15 * math.hypot(W, H) / 2
                ft *= ((xx - W / 2) ** 2 + (yy - H / 2) ** 2 <= r * r)[..., None]
            elif st["reveal"] == "flash" and u < .22:
                m = 1 - ease_out(u / .22); ft = ft * (1 - m) + 255 * m
            if u < 1.95: ft += rng.normal(0, 3.2, (H, W, 1) if mono else (H, W, 3)).astype(np.float32)   # live grain, not a frozen still
            enc.stdin.write(np.clip(ft, 0, 255).astype(np.uint8).tobytes())
        enc.stdin.close(); enc.wait()
        if enc.returncode: raise SystemExit("hook encode failed")
        ha = os.path.join(tmp, "hook.wav"); hook_audio(ha, style, a.music_dir)
        total = dur + HOOK; ak = 256; vk = None
        outp = os.path.join(tmp, "final.mp4")
        afc = ("[ha]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[ha2];"
               "[fa]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[fa2];[ha2][fa2]concat=n=2:v=0:a=1,"
               # true-peak guard: the AAC re-encode can push a -14 LUFS mix over -1 dBTP; a 4x-oversampled limiter at -2 dBFS only touches those peaks
               "aresample=192000,alimiter=limit=0.79:level=disabled:attack=0.5:release=40:asc=1,aresample=48000[a]")
        # V2 fast path: encode only the 2.5 s hook, with the film's own x264 settings, and join it to the film's untouched picture
        # (stream copy). No second generation of the film, ~1/40 of the encode time. Falls back to the full re-encode below when
        # the headers cannot be matched, the join miscounts frames or the file would exceed the size cap. HOOK_REENCODE=1 forces it.
        join = fast_join(hv, ha, mp4, tmp, outp, afc, ak, a.max_mib) if os.environ.get("HOOK_REENCODE") != "1" else {"mode": "re-encode", "why": "HOOK_REENCODE=1"}
        if join["mode"] != "stream-copy":
            vk = int(min(14000, (a.max_mib * 1048576 * 8 * .97 / total) / 1000 - ak))
            fc = (f"[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1,fps={FPS}[hv];[2:v]setsar=1,fps={FPS},format=yuv420p[fv];"
                  "[hv][fv]concat=n=2:v=1:a=0[v];[1:a]anull[ha];[2:a]anull[fa];" + afc)
            sh(["ffmpeg", "-v", "error", "-y", "-i", hv, "-i", ha, "-i", mp4, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
                "-c:v", "libx264", "-preset", a.preset, "-crf", "18", "-maxrate", f"{vk}k", "-bufsize", f"{2 * vk}k", "-profile:v", "high",
                "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                "-c:a", "aac", "-b:a", f"{ak}k", "-ar", "48000", "-movflags", "+faststart", outp])
        # QA before replacing anything
        def meter(f):
            r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
            return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)[-1])
        I, P = meter(outp)
        for lim in (.63, .5):   # resampling + AAC can overshoot the limiter: re-encode the audio only (picture copied) until TP <= -1
            if P <= -1: break
            fx = os.path.join(tmp, "peak.mp4")
            sh(["ffmpeg", "-v", "error", "-y", "-i", outp, "-map", "0", "-c:v", "copy", "-af",
                f"aresample=192000,alimiter=limit={lim}:level=disabled:attack=0.5:release=40:asc=1,aresample=48000,alimiter=limit={lim + .1}:level=disabled",
                "-c:a", "aac", "-b:a", f"{ak}k", "-ar", "48000", "-movflags", "+faststart", fx])
            os.replace(fx, outp); I, P = meter(outp)
        nd = duration(outp); size = os.path.getsize(outp)
        v = json.loads(sh(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate",
                           "-of", "json", outp], text=True).stdout)["streams"][0]
        gates = {"format": v["codec_name"] == "h264" and v["width"] == W and v["height"] == H and v["pix_fmt"] == "yuv420p",
                 "duration": abs(nd - total) < .25, "size_under_400MiB": size < 400 * 1048576,
                 "loudness": abs(I + 14) <= 1.5 and P <= -.5, "thumbnail": os.path.getsize(thumb) < 2e6}
        rep.update(runtime_s=round(nd, 2), size_mib=round(size / 1048576, 1), video_kbps_cap=vk, join=join, loudness_I=I, peak=P, gates=gates,
                   qa="PASS" if all(gates.values()) else "FAIL")
        if rep["qa"] != "PASS":
            json.dump(rep, open(os.path.join(d, "hook_failed.json"), "w"), indent=1); print(json.dumps(rep)); sys.exit(1)
        os.replace(outp, mp4)
        sp = os.path.join(d, "captions.en.srt"); body = open(sp, encoding="utf-8").read()
        open(sp, "w", encoding="utf-8").write(re.sub(r"(\d+:\d+:\d+[,.]\d+)", lambda m: fmt_ts(ts(m.group(1)) + HOOK), body))
        shift_meta(d, HOOK)
        json.dump(rep, open(rep_p, "w"), indent=1, ensure_ascii=False); print(json.dumps(rep))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
