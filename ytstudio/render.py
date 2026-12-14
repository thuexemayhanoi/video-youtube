"""Kịch bản -> từng clip cảnh (song song) -> ghép MP4 + phụ đề SRT + thumbnail + metadata YouTube."""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

from .config import FORMATS, ROOT, fonts_for
from .inkwash import make_ink_bg
from .layout import Typo, fetch_image, make_bg, make_fg
from .tts import duration, synth

FPS = 30
LEAD, TAIL, FADE = 0.35, 0.6, 0.25
SHORT_MAX = 180  # YouTube Shorts tối đa 3 phút


# ---------- phụ đề ----------
def split_caption(text: str, nospace: bool, maxlen: int) -> list[str]:
    """Chia lời đọc thành dòng phụ đề cân đối (<= maxlen); ưu tiên ngắt ở cuối câu và dấu phẩy/、."""
    sep, out = ("" if nospace else " "), []
    for sent in [x.strip() for x in re.split(r"(?<=[.!?。！？])\s*", text) if x.strip()]:
        if len(sent) <= maxlen:
            out.append(sent)
            continue
        n = -(-len(sent) // maxlen)
        target = len(sent) / n
        limit = min(maxlen, target * 1.3)
        cur = ""
        for tok in (list(sent) if nospace else sent.split()):
            nxt = f"{cur}{sep}{tok}" if cur else tok
            if cur and len(nxt) > limit:
                out.append(cur)
                cur = tok
            else:
                cur = nxt
            if len(cur) >= target * 0.75 and cur[-1] in ",、，;；":
                out.append(cur)
                cur = ""
        if cur:
            if out and len(cur) <= 3 and len(out[-1]) + len(sep) + len(cur) <= maxlen:
                out[-1] += sep + cur
            else:
                out.append(cur)
    return out


def cues_for(text: str, start: float, span: float, nospace: bool, maxlen: int):
    parts = split_caption(text, nospace, maxlen)
    total = sum(len(p) for p in parts) or 1
    t, cues = start, []
    for p in parts:
        d = span * len(p) / total
        cues.append((t, t + d, p))
        t += d
    return cues


def ts(t: float, sep=",") -> str:
    h, rem = divmod(max(t, 0), 3600)
    m, s = divmod(rem, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d}{sep}{int(round((s - int(s)) * 1000)):03d}"


def write_srt(cues, path: Path):
    path.write_text("".join(f"{i}\n{ts(a)} --> {ts(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(cues, 1)),
                    encoding="utf-8")


def write_ass(cues, path: Path, size, font_name, portrait):
    W, H = size
    fs, mv, ml, mr = (62, 380, 80, 150) if portrait else (54, 60, 200, 200)
    head = (f"[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 0\n"
            "ScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, "
            "SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, "
            "Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
            f"Style: Default,{font_name},{fs},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,"
            f"4,1,2,{ml},{mr},{mv},1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, "
            "MarginV, Effect, Text\n")
    lines = [f"Dialogue: 0,{ts(a, '.')[:-1]},{ts(b, '.')[:-1]},Default,,0,0,0,,"
             f"{t.replace('{', '(').replace('}', ')')}" for a, b, t in cues]
    path.write_text(head + "\n".join(lines) + "\n", encoding="utf-8")


# ---------- clip từng cảnh ----------
def _ff(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def place_art(bg, art, i, kind):
    """Đặt tranh linh thú lên nền: cảnh mở to, các cảnh sau đổi cỡ/vị trí/lật để không lặp."""
    W, H = bg.size
    scale = 1.0 if kind == "title" else (0.92, 0.80, 1.10, 0.86)[i % 4]
    side = int(W * scale)
    im = art.resize((side, side))
    if i % 2:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if kind != "title":  # cảnh sau: mờ vào sương một chút
        im.putalpha(im.getchannel("A").point(lambda a: int(a * 0.82)))
    x = (W - side) // 2 + int(W * (-0.06, 0.05, 0.0, 0.07)[i % 4])
    y = int(H * (0.30 if kind == "title" else (0.38, 0.44, 0.34, 0.42)[i % 4]))
    bg.alpha_composite(im, (x, min(y, H - side)))
    return bg


def render_clip(i, sc, ctx):
    size, tmp = ctx["size"], ctx["tmp"]
    W, H = size
    bg, fg = tmp / f"bg{i}.jpg", tmp / f"fg{i}.png"
    img = fetch_image(sc.get("image"), ctx["script_dir"])
    if img is None and ctx["channel"].get("visual") == "inkwash":
        query = sc.get("image_query") or sc.get("heading") or ctx["channel"]["name"]
        im = make_ink_bg(query, size, i).convert("RGBA")
        if ctx.get("art") is not None and sc["_kind"] != "outro":
            im = place_art(im, ctx["art"], i, sc["_kind"])
        im.convert("RGB").save(bg, quality=92)
    else:
        make_bg(img, size, ctx["channel"]["theme"], i).save(bg, quality=92)
    make_fg(sc, sc["_kind"], size, ctx["channel"], ctx["typo"]).save(fg)
    D, frames = sc["_dur"], int(round(sc["_dur"] * FPS))
    inc = 0.08 / frames
    z = f"min(zoom+{inc:.6f},1.08)" if i % 2 == 0 else f"if(eq(on,0),1.08,max(zoom-{inc:.6f},1.0))"
    args = ["-i", str(bg), "-loop", "1", "-framerate", str(FPS), "-t", f"{D:.3f}", "-i", str(fg)]
    if sc.get("_audio"):
        args += ["-i", str(sc["_audio"])]
    else:
        args += ["-f", "lavfi", "-t", f"{D:.3f}", "-i", "anullsrc=r=44100:cl=stereo"]
    v = (f"[0:v]scale={W * 2}:{H * 2},zoompan=z='{z}':d={frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
         f":s={W}x{H}:fps={FPS},setsar=1[b];[1:v]format=rgba,fade=t=in:st=0.15:d=0.45:alpha=1[f];"
         f"[b][f]overlay=shortest=1,format=yuv420p,fade=t=in:st=0:d={FADE},fade=t=out:st={D - FADE:.3f}:d={FADE}")
    if ctx["burn"] and sc.get("_cues"):
        ass = tmp / f"c{i}.ass"
        write_ass(sc["_cues"], ass, size, ctx["fonts"]["subtitle"], H > W)
        fontsdir = ROOT / "assets" / "fonts"
        v += f",ass=filename='{ass}':fontsdir='{fontsdir}'"
    a = (f"[2:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(LEAD * 1000)}:all=1,apad,"
         f"afade=t=out:st={D - 0.15:.3f}:d=0.15[a]")
    out = tmp / f"clip{i:03d}.mp4"
    _ff(args + ["-filter_complex", f"{v}[v];{a}", "-map", "[v]", "-map", "[a]", "-t", f"{D:.3f}",
                "-c:v", "libx264", "-preset", ctx["preset"], "-crf", "20", "-r", str(FPS), "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2", str(out)])
    return out


# ---------- kịch bản -> video ----------
def plan_scenes(script: dict, channel: dict, lang: str, nospace: bool, portrait: bool):
    scenes = [dict(s) for s in script.get("scenes", [])]
    if channel.get("outro") and script.get("outro", True):
        scenes.append({**channel["outro"], "_kind": "outro", "image": channel["outro"].get("image")})
    tts = {**channel.get("tts", {}), **script.get("tts", {})}
    if os.environ.get("YTSTUDIO_TTS"):  # ghi đè provider, vd. "none" khi test
        tts["provider"] = os.environ["YTSTUDIO_TTS"]
    maxlen = (13 if portrait else 24) if nospace else (26 if portrait else 46)
    for i, sc in enumerate(scenes):
        sc.setdefault("_kind", "title" if i == 0 else "content")
        sc["_audio"] = synth(sc, tts, lang)
        if sc["_audio"]:
            adur = duration(sc["_audio"])
            sc["_dur"] = float(sc.get("duration") or (LEAD + adur + TAIL))
            if sc.get("narration"):
                sc["_cues"] = cues_for(sc["narration"], LEAD, adur, nospace, maxlen)
        else:
            sc["_dur"] = float(sc.get("duration") or (3.5 if sc["_kind"] == "title" else 4.5))
        sc["_dur"] = max(sc["_dur"], 2.0)
    return scenes


def chapters(scenes) -> str:
    t, marks = 0.0, []
    for sc in scenes:
        if sc["_kind"] == "title" or sc.get("chapter"):
            if not marks or t - marks[-1][0] >= 10:
                marks.append((t, sc.get("heading", "")))
        t += sc["_dur"]
    if len(marks) < 3:
        return ""
    marks[0] = (0.0, marks[0][1])

    def fmt(s):
        m, s = divmod(int(s), 60)
        h, m = divmod(m, 60)
        return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"
    return "\n".join(f"{fmt(a)} {h}" for a, h in marks)


def pick_music(channel: dict, script: dict) -> Path | None:
    if script.get("music") is False:
        return None
    if script.get("music"):
        p = Path(script["music"])
        return p if p.is_absolute() else ROOT / p
    files = sorted((Path(channel["dir"]) / "music").glob("*.mp3")) + sorted((ROOT / "assets/music").glob("*.mp3"))
    if not files:
        return None
    return files[int(hashlib.sha1(script["id"].encode()).hexdigest(), 16) % len(files)]


def render_script(script: dict, channel: dict, fmt: str, out_dir: Path, script_dir: Path | None = None,
                  preset: str = "medium") -> dict:
    if not shutil.which("ffmpeg"):
        raise SystemExit("Cần cài ffmpeg")
    lang = script.get("language") or channel["language"]
    size = FORMATS[fmt]
    portrait = size[1] > size[0]
    fonts = fonts_for(lang, channel)
    typo = Typo(fonts, lang)
    scenes = plan_scenes(script, channel, lang, typo.nospace, portrait)
    total = sum(s["_dur"] for s in scenes)
    if fmt == "short" and total > SHORT_MAX:
        print(f"    ! Short dài {total:.0f}s > {SHORT_MAX}s — YouTube sẽ không xếp vào Shorts")
    burn = channel["subtitles"].get(f"burn_{fmt}", False)
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        ctx = {"size": size, "tmp": tmp, "channel": channel, "typo": typo, "fonts": fonts, "burn": burn,
               "preset": preset, "script_dir": script_dir, "art": None}
        art_svg = Path(channel["dir"]) / "art" / f"{script['id']}.svg"
        if channel.get("visual") == "inkwash" and art_svg.is_file():
            from .art import raster
            ctx["art"] = raster(art_svg, size[0])
        workers = max(1, min(len(scenes), (os.cpu_count() or 2) // 2))
        with ThreadPoolExecutor(workers) as ex:
            clips = list(ex.map(lambda p: render_clip(p[0], p[1], ctx), enumerate(scenes)))
        lst = tmp / "list.txt"
        lst.write_text("".join(f"file '{c}'\n" for c in clips))
        video = out_dir / "video.mp4"
        music = pick_music(channel, script)
        if music and music.is_file():
            vol = channel.get("music_volume", 0.12) if any(s.get("_audio") for s in scenes) else 0.5
            _ff(["-f", "concat", "-safe", "0", "-i", str(lst), "-stream_loop", "-1", "-i", str(music),
                 "-filter_complex", f"[1:a]atrim=0:{total:.3f},volume={vol},afade=t=in:d=1,"
                 f"afade=t=out:st={max(total - 2, 0):.3f}:d=2[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]",
                 "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
                 "-movflags", "+faststart", str(video)])
        else:
            _ff(["-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(video)])
        thumb = Image.alpha_composite(Image.open(tmp / "bg0.jpg").convert("RGBA"), Image.open(tmp / "fg0.png"))
        thumb.convert("RGB").save(out_dir / "thumbnail.jpg", quality=88)

    t, cues = 0.0, []
    for sc in scenes:
        cues += [(t + a, t + b, txt) for a, b, txt in sc.get("_cues", [])]
        t += sc["_dur"]
    if cues:
        write_srt(cues, out_dir / f"subtitles.{lang}.srt")
    desc = [script.get("description", "").strip()]
    if fmt == "long":
        desc.append(chapters(scenes))
    if script.get("source"):
        desc.append(f"Nguồn / Source: {script['source']}")
    desc += [channel.get("description_footer", "").strip(), " ".join(channel.get("hashtags", []))]
    title = script["title"]
    if fmt == "short" and "#shorts" not in title.lower() and len(title) <= 90:
        title += " #shorts"
    meta = {
        "channel": channel["id"], "format": fmt, "language": lang, "title": title[:100],
        "description": "\n\n".join(x for x in desc if x)[:5000],
        "tags": list(dict.fromkeys([*script.get("tags", []), *channel.get("default_tags", [])]))[:30],
        "duration_sec": round(total, 2), "subtitles_burned": burn, "has_voiceover": any(s.get("_audio") for s in scenes),
        "privacy": "private",
    }
    (out_dir / "metadata.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return meta
