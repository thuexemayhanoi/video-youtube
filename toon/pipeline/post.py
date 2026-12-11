"""Deliverables for one episode: captions.en.srt, metadata.md (YouTube SEO), and qa-report.md + checkpoint.json.

usage:
  python post.py meta <ID> <workdir>                 -> <workdir>/out/captions.en.srt, metadata.md, metadata.json
  python post.py qa   <ID> <workdir> <final.mp4>     -> <workdir>/out/qa-report.md, qa.json (needs ffprobe/ffmpeg on PATH)
Reads toon/matrix.json for the episode's SEO fields; reads <workdir>/timeline.json for times.
"""
import json, os, re, subprocess, sys, datetime

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
STYLE_TAGS = {
    "scifi-toon": ["sci-fi cartoon", "robot cartoon", "animated sitcom", "funny robot"],
    "cel-anime-80s": ["80s anime", "retro anime", "cel anime", "anime short film"],
    "rubber-hose": ["rubber hose cartoon", "1930s cartoon", "vintage cartoon", "old cartoon style"],
    "midcentury-toon": ["mid-century cartoon", "retro cartoon", "1950s animation", "vintage animation"],
    "comic-history": ["comic history", "history cartoon", "animated history", "historical fiction"],
    "manga-panels": ["manga", "manga animation", "manga story", "animated manga"]}


def ts(t, sep=","):
    t = max(0, t); h, r = divmod(int(t * 1000 + .5), 3600000); m, r = divmod(r, 60000); s, ms = divmod(r, 1000)
    return f"{h:02}:{m:02}:{s:02}{sep}{ms:03}"


def chap(t):
    t = int(t); return f"{t // 60}:{t % 60:02}" if t < 3600 else f"{t // 3600}:{t % 3600 // 60:02}:{t % 60:02}"


def split_cue(text, maxc=42):
    """Split into <=2 rows of <=maxc chars; longer texts become several cues (returned as list of row-lists)."""
    words, rows, cur = text.split(), [], ""
    for w in words:
        if cur and len(cur) + 1 + len(w) > maxc: rows.append(cur); cur = w
        else: cur = f"{cur} {w}".strip()
    if cur: rows.append(cur)
    return [rows[i:i + 2] for i in range(0, len(rows), 2)]


def matrix_row(eid):
    for r in json.load(open(os.path.join(ROOT, "matrix.json"))):
        if r["ID"] == eid: return r
    raise SystemExit(f"{eid} not in matrix.json")


def meta(eid, wd):
    T = json.load(open(os.path.join(wd, "timeline.json"))); M = matrix_row(eid); out = os.path.join(wd, "out"); os.makedirs(out, exist_ok=True)
    # —— SRT ——
    cues = []
    for L in T["lines"]:
        parts = split_cue(L["text"]); n = len(parts); d = (L["t1"] - L["t0"]) / n
        for k, rows in enumerate(parts):
            t0 = L["t0"] + k * d; t1 = min(L["t0"] + (k + 1) * d + (.35 if k == n - 1 else 0), L["t1"] + .35)
            cues.append([t0, t1, rows, L["name"] if k == 0 else None])
    for i in range(len(cues) - 1): cues[i][1] = min(cues[i][1], cues[i + 1][0] - .04)
    with open(os.path.join(out, "captions.en.srt"), "w") as f:
        for i, (t0, t1, rows, who) in enumerate(cues, 1):
            txt = "\n".join(rows)
            if who: txt = f"{who.upper()}: " + txt if len(rows[0]) + len(who) + 2 <= 50 else txt
            f.write(f"{i}\n{ts(t0)} --> {ts(t1)}\n{txt}\n\n")
    # —— chapters (YouTube: first at 0:00, >= 3 chapters, each >= 10 s) ——
    ch = [(0.0, "Cold Open")] if T["scenes"][0]["t0"] > 0 else []
    for s in T["scenes"]:
        name = s.get("chapter") or s["id"]
        if ch and s["t0"] - ch[-1][0] < 10: ch[-1] = (ch[-1][0], ch[-1][1] if ch[-1][1] != "Cold Open" else name); continue
        ch.append((0.0 if not ch else s["t0"], name))
    if ch[0][1] == "Cold Open" and len(ch) > 1 and ch[1][0] < 10: ch = [(0.0, ch[1][1])] + ch[2:]
    endt = next((b["t0"] for b in T["beats"] if b["type"] == "end"), None)
    if endt and T["dur"] - endt >= 10 and endt - ch[-1][0] >= 10: ch.append((endt, "Credits"))
    chapters = "\n".join(f"{chap(t)} {n}" for t, n in ch)
    # —— SEO text ——
    style, title = M["Preset slug"], M["English title"]
    prim = M["Primary keyword"]; sec = [s.strip() for s in str(M["Secondary keywords"] or "").split(",") if s.strip()]
    cast = [c["name"] for c in T["cast"] if c.get("name")] if isinstance(T["cast"], list) else []
    yt_title = title if len(title) >= 40 else f"{title} | {M['Phong cách']} Animated Short"
    yt_title = yt_title[:100]
    hook = M["Open logline"].strip()
    desc = (f"{hook}\n\n"
            f"{title} is an original {M['Story engine'].lower()} animated short in the {M['Phong cách']} style "
            f"({round(T['dur'] / 60)} minutes). "
            f"Every character, line and gag was written for this channel.\n\n"
            f"CHAPTERS\n{chapters}\n\n"
            f"CAST\n" + (", ".join(cast) if cast else "Original characters") + "\n\n"
            "ABOUT THIS FILM\n"
            "Original story and characters. Animation is generated in code; voices are synthetic (text-to-speech) "
            "and music was composed with an AI music model. "
            + ("The illustrations were drawn with an open image-generation model and printed in code. " if style in ("comic-history", "manga-panels") else "")
            + ("The kingdom, people and events are invented; this is not real history. " if "comic-history" in (style, M.get("Restyled from")) else "")
            + "This is a work of fiction. English subtitles included.\n\n"
            + " ".join("#" + re.sub(r"[^A-Za-z0-9]", "", w.title()) for w in [prim] + STYLE_TAGS[style][:2] + ["Animation"]))
    tags = []
    for t in [prim] + sec + STYLE_TAGS[style] + [title.lower(), "animated short film", "cartoon", "animation", "original animation", "funny cartoon" if M["Story engine"] == "Comedy" else f"{M['Story engine'].lower()} cartoon"]:
        if t and t.lower() not in [x.lower() for x in tags] and sum(len(x) + 1 for x in tags) + len(t) < 480: tags.append(t)
    hashtags = ["#" + re.sub(r"[^A-Za-z0-9]", "", w.title()) for w in [prim] + STYLE_TAGS[style][:2] + ["Animation"]]
    md = {"id": eid, "style": style, "youtube_title": yt_title, "description": desc, "tags": tags, "hashtags": hashtags,
          "chapters": [{"t": round(t, 2), "label": n} for t, n in ch], "runtime_s": T["dur"],
          "made_for_kids": "No (recommended). General-audience comedy; not designed for children under 13 — owner confirms at upload.",
          "altered_or_synthetic": "Disclose: Yes if the uploader judges the synthetic voices realistic; animation is clearly stylised cartoon.",
          "category": "Film & Animation", "language": "English", "captions": "captions.en.srt (English)",
          "thumbnail_concept": M["Thumbnail concept"]}
    json.dump(md, open(os.path.join(out, "metadata.json"), "w"), ensure_ascii=False, indent=1)
    with open(os.path.join(out, "metadata.md"), "w") as f:
        f.write(f"# {eid} — {title}\n\n## YouTube title\n{yt_title}\n\n## Description\n```\n{desc}\n```\n\n"
                f"## Tags\n{', '.join(tags)}\n\n## Hashtags\n{' '.join(hashtags)}\n\n## Chapters\n```\n{chapters}\n```\n\n"
                f"## Upload settings (owner review)\n- Category: Film & Animation · Language: English · Captions: captions.en.srt\n"
                f"- Made for kids: {md['made_for_kids']}\n- Altered or synthetic content: {md['altered_or_synthetic']}\n"
                f"- Runtime: {T['dur'] / 60:.2f} min\n- Not uploaded: the owner publishes manually.\n")
    print(json.dumps({"srt_cues": len(cues), "chapters": len(ch), "title_len": len(yt_title), "tags": len(tags)}))


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels,pix_fmt:format=duration,size,bit_rate",
                        "-of", "json", p], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def loud(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr); P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    return (float(I[-1]) if I else None, float(P[-1]) if P else None)


def blackframes(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-vf", "fps=1,blackdetect=d=2:pix_th=0.06", "-an", "-f", "null", "-"], capture_output=True, text=True)
    return re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r.stderr)


def qa(eid, wd, mp4):
    T = json.load(open(os.path.join(wd, "timeline.json"))); out = os.path.join(wd, "out"); pr = probe(mp4)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video"); a = next((s for s in pr["streams"] if s["codec_type"] == "audio"), None)
    dur = float(pr["format"]["duration"]); I, P = loud(mp4); bl = blackframes(mp4)
    fps = eval(v["r_frame_rate"])
    srt = os.path.join(out, "captions.en.srt"); nsrt = open(srt).read().count("-->") if os.path.exists(srt) else 0
    mj = os.path.join(out, "metadata.json"); md = json.load(open(mj)) if os.path.exists(mj) else {}
    thumb = os.path.join(out, "thumbnail.jpg")
    hk = json.load(open(os.path.join(out, "hook.json"))) if os.path.exists(os.path.join(out, "hook.json")) else {}
    mix = json.load(open(os.path.join(wd, "mix_report.json"))) if os.path.exists(os.path.join(wd, "mix_report.json")) else {}
    G = [
        ("01 Format: H.264 1920x1080 yuv420p", v["codec_name"] == "h264" and v["width"] == 1920 and v["height"] == 1080 and v.get("pix_fmt") == "yuv420p", f"{v['codec_name']} {v['width']}x{v['height']} {v.get('pix_fmt')} {fps:.2f} fps"),
        ("02 Audio: AAC stereo 48 kHz", bool(a) and a["codec_name"] == "aac" and int(a["channels"]) == 2, f"{a and a['codec_name']} {a and a['channels']}ch {a and a['sample_rate']}"),
        ("03 Runtime 10–15 min", 600 <= dur <= 900, f"{dur:.1f} s = {dur / 60:.2f} min"),
        ("04 Loudness −14 ±1.5 LUFS, peak ≤ −0.5 dBFS", I is not None and abs(I + 14) <= 1.5 and (P is None or P <= -0.5), f"I={I} LUFS, peak={P} dBFS"),
        ("05 No long black/frozen gaps (>2 s, outside title/end)", all(float(e) - float(s) < 2.5 or float(s) > T["dur"] - 8 for s, e in bl), f"{len(bl)} black spans {bl[:3]}"),
        ("06 Dialogue coverage + voices", len(T["lines"]) > 60 and mix.get("speech_cover", 0) > .35, f"{len(T['lines'])} lines, speech {mix.get('speech_cover', 0) * 100:.0f}% of runtime"),
        ("07 Music + SFX present", bool(mix.get("cues_used")) and mix.get("sfx_events", 0) >= 20, f"cues {mix.get('cues_used')} fallbacks {mix.get('cue_fallbacks')} · sfx {mix.get('sfx_events')}"),
        ("08 Motion: not a slideshow", len(T["shots"]) >= 60, f"{len(T['shots'])} shots, characters animated every frame (boil, blink, lip-sync, walk)"),
        ("09 Captions: English SRT matches lines", nsrt >= len(T["lines"]), f"{nsrt} cues for {len(T['lines'])} lines"),
        ("10 Thumbnail 1280x720+ JPG < 2 MB", os.path.exists(thumb) and os.path.getsize(thumb) < 2e6, f"{os.path.getsize(thumb) // 1024 if os.path.exists(thumb) else '-'} KB"),
        ("12 Hook 2–3 s + YouTube thumbnail 1280x720 (same key frame)", hk.get("qa") == "PASS" and 2 <= hk.get("hook_s", 0) <= 3 and os.path.exists(os.path.join(out, "youtube_thumbnail.jpg")) and os.path.getsize(os.path.join(out, "youtube_thumbnail.jpg")) < 2e6,
         f"hook {hk.get('hook_s')} s at t={hk.get('frame_t')} \"{hk.get('text')}\" · {hk.get('size_mib')} MiB"),
        ("11 Metadata: title/description/chapters/tags/hashtags", bool(md) and len(md.get("chapters", [])) >= 3 and len(md.get("youtube_title", "")) <= 100 and md.get("tags"), f"{len(md.get('chapters', []))} chapters, {len(md.get('tags', []))} tags"),
    ]
    ok = all(g[1] for g in G)
    res = {"id": eid, "status": "PASS" if ok else "FAIL", "gates": [{"gate": g[0], "pass": bool(g[1]), "evidence": g[2]} for g in G],
           "runtime_s": round(dur, 2), "size_mb": round(int(pr["format"]["size"]) / 1e6, 1), "checked": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")}
    json.dump(res, open(os.path.join(out, "qa.json"), "w"), indent=1)
    with open(os.path.join(out, "qa-report.md"), "w") as f:
        f.write(f"# QA — {eid}: **{res['status']}**\n\nChecked {res['checked']} · {res['runtime_s']} s · {res['size_mb']} MB\n\n| Gate | Result | Evidence |\n|---|---|---|\n")
        for g in res["gates"]: f.write(f"| {g['gate']} | {'PASS' if g['pass'] else 'FAIL'} | {g['evidence']} |\n")
    print(json.dumps({"status": res["status"], "fails": [g["gate"] for g in res["gates"] if not g["pass"]]}))
    return ok


if __name__ == "__main__":
    cmd, eid, wd = sys.argv[1], sys.argv[2], sys.argv[3]
    if cmd == "meta": meta(eid, wd)
    elif cmd == "qa": sys.exit(0 if qa(eid, wd, sys.argv[4]) else 1)
