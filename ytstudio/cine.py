"""Short hoạt hình thủy mặc: nhân vật có khớp chuyển động, máy quay trôi, tuyết/sương, nhạc tự tổng hợp.

Luồng: kịch bản cũ -> Opus viết storyboard (cảnh, hành động nhân vật, máy quay, lời kể ngắn)
-> dựng từng khung hình (phong cảnh thủy mặc + nhân vật rig + hiệu ứng) -> lồng tiếng, nhạc, gió -> MP4.
Chỉ dùng Claude API; nhạc và tiếng gió tổng hợp bằng numpy, không gọi dịch vụ ngoài.
"""
from __future__ import annotations

import json
import math
import os
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from .config import fonts_for
from .inkwash import paint
from .render import split_caption, write_srt
from .rig import Rig, pose, wave_amp
from .tts import synth
from .writer import DEFAULT_MODEL, prepare_credentials

W, H, FPS = 1080, 1920, 24
CW, CH = 1350, 2400  # khung thế giới lớn hơn để máy quay trôi
XF = 0.6  # giây chuyển cảnh

ACTIONS = ["idle", "walk", "enter_walk", "run_off", "tails_fan", "look_back", "sit", "appear",
           "fly", "slither", "swim", "leap", "crawl"]
KIND_ACTIONS = {
    "quadruped": "idle, walk, enter_walk, run_off, look_back, sit, appear, leap (tails_fan only if it has many tails)",
    "serpent": "idle, slither, fly (dragons glide through cloud), appear, look_back, leap (bursts up out of water)",
    "bird": "idle, walk (hops), fly, appear, look_back",
    "fish": "swim, leap (jumps up in an arc), appear, idle",
}
CAMERAS = ["push_in", "pull_out", "pan_left", "pan_right", "rise", "sink", "static"]
FX = ["snowfall", "footprints", "mist", "dusk"]

SB_SCHEMA = {
    "type": "object", "additionalProperties": False,
    "required": ["shots", "end_title", "end_line"],
    "properties": {
        "end_title": {"type": "string"},
        "end_line": {"type": "string"},
        "shots": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": ["seconds", "narration", "landscape", "camera", "actors", "fx", "caption"],
            "properties": {
                "seconds": {"type": "number"},
                "narration": {"type": "string"},
                "caption": {"type": "string"},
                "landscape": {"type": "string"},
                "camera": {"type": "string", "enum": CAMERAS},
                "fx": {"type": "array", "items": {"type": "string", "enum": FX}},
                "actors": {"type": "array", "items": {
                    "type": "object", "additionalProperties": False,
                    "required": ["who", "action", "from_x", "from_y", "to_x", "to_y", "size", "facing"],
                    "properties": {
                        "who": {"type": "string", "enum": ["creature", "traveler"]},
                        "action": {"type": "string", "enum": ACTIONS},
                        "from_x": {"type": "number"}, "from_y": {"type": "number"},
                        "to_x": {"type": "number"}, "to_y": {"type": "number"},
                        "size": {"type": "number"},
                        "facing": {"type": "string", "enum": ["left", "right"]},
                    }}},
            }}},
    },
}

SB_SYSTEM = """You are the director of a Vietnamese YouTube Shorts channel of animated Chinese ink-wash (水墨) myth films.
Turn the given trailer script into a STORYBOARD for a 45-55 second vertical animated short that SHOWS the story.

Principles:
- Show, don't tell. Characters MOVE in every shot (walk, run, turn, fan tails, appear from mist). Narration only
  where it adds mystery; several shots have empty narration and let picture, music and wind carry it.
- 7 to 8 shots, 4-7 seconds each, total 44-50 s. Total narration at most 75 Vietnamese words, each line short and
  spoken (max 16 words). Keep the script's facts: what classical texts record vs. what the channel invents.
- Shot 1 is a hook in the first 2 seconds (striking motion + a 3-6 word caption). The last shot ends on a question.
  Other captions are empty.
- Actors: "creature" (the myth creature) and "traveler" (a lone human traveler). Coordinates are fractions of the
  frame: x 0 (left) .. 1 (right), y = where the feet touch the ground, 0.55..0.95. size = puppet height as a fraction
  of frame height (0.15 far away .. 0.7 close-up). For walk/run actions from and to differ; for others they are equal.
  run_off ends outside the frame (x < -0.2 or > 1.2). enter_walk starts outside the frame.
- Actions: idle, walk, enter_walk, run_off, tails_fan (tails spread one by one), look_back, sit, appear (fades in
  from mist). Cameras: push_in, pull_out, pan_left, pan_right, rise, sink, static. fx: snowfall, footprints, mist, dusk.
- landscape: English keywords for the painted background (e.g. "snow mountain moon pine", "cliff mist", "night moon").
- end_title: the long film title (Vietnamese). end_line: one short line, e.g. "Phim dài sắp ra mắt"."""


def storyboard(script: dict, kind: str = "quadruped", model: str | None = None) -> tuple[dict, dict]:
    import anthropic
    prepare_credentials()
    client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    body = json.dumps({k: script.get(k) for k in ("title", "description", "scenes")}, ensure_ascii=False)
    body += (f"\n\nThe creature puppet is a {kind}. Allowed actions for the creature: {KIND_ACTIONS[kind]}. "
             "The traveler (a human witness: traveler, scholar, fisherman, villager) can idle, walk, enter_walk, "
             "run_off, look_back. Flying actors may use y as low as 0.2 (sky).")
    with client.messages.stream(model=model, max_tokens=16000, system=SB_SYSTEM,
                                output_config={"effort": "high", "format": {"type": "json_schema",
                                                                            "schema": SB_SCHEMA}},
                                messages=[{"role": "user", "content": body}]) as st:
        msg = st.get_final_message()
    text = next(b.text for b in msg.content if b.type == "text")
    return json.loads(text), {"input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens}


# ---------------- hình ----------------
def _ease(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def camera_box(cam: str, u: float):
    """Cửa sổ (x, y, w, h) trên khung thế giới CW×CH."""
    e = _ease(u)
    base_w, base_h = CW * 0.82, CH * 0.82
    if cam == "push_in":
        z = 1 + 0.16 * e
    elif cam == "pull_out":
        z = 1.16 - 0.16 * e
    else:
        z = 1.0
    w, h = base_w / z, base_h / z
    cx, cy = CW / 2, CH / 2
    dx, dy = (CW - w) / 2, (CH - h) / 2
    if cam == "pan_left":
        cx += dx * (1 - 2 * e)
    elif cam == "pan_right":
        cx -= dx * (1 - 2 * e)
    elif cam == "rise":
        cy += dy * (1 - 2 * e)
    elif cam == "sink":
        cy -= dy * (1 - 2 * e)
    return cx - w / 2, cy - h / 2, w, h


def _snow(n=220, seed=1):
    r = np.random.default_rng(seed)
    return r.random((n, 4))  # x, y, size, speed


def draw_fx(frame: Image.Image, fx: list, t: float, snow):
    d = ImageDraw.Draw(frame, "RGBA")
    if "snowfall" in fx:
        for x, y, s, v in snow:
            yy = (y * H + t * (40 + 90 * v)) % (H + 20) - 10
            xx = (x * W + math.sin(t * 0.7 + y * 9) * 25) % W
            r = 1.5 + 4 * s
            d.ellipse([xx - r, yy - r, xx + r, yy + r], fill=(245, 242, 236, int(120 + 100 * s)))


def mist_layer(seed=3):
    r = np.random.default_rng(seed)
    n = np.zeros((H // 8, (W * 2) // 8), np.float32)
    for sc in (2, 4, 8, 16):
        g = r.random((sc, sc * 2)).astype(np.float32)
        n += np.array(Image.fromarray((g * 255).astype(np.uint8)).resize(n.shape[::-1], Image.BICUBIC)) / 255 / sc
    n = (n - n.min()) / (n.max() - n.min() + 1e-6)
    yy = np.linspace(0, 1, n.shape[0])[:, None]
    a = np.clip((n - 0.45) * 2.2, 0, 1) * (0.35 + 0.65 * np.exp(-((yy - 0.62) / 0.25) ** 2)) * 150
    rgba = np.dstack([np.full_like(a, 236), np.full_like(a, 232), np.full_like(a, 224), a]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA").resize((W * 2, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))


class Fonts:
    def __init__(self, channel):
        f = fonts_for("vi", channel)
        self.bold = lambda s: ImageFont.truetype(f["bold"][0], s, index=f["bold"][1])  # noqa: E731
        self.reg = lambda s: ImageFont.truetype(f["regular"][0], s, index=f["regular"][1])  # noqa: E731


def text_center(d, y, txt, font, fill=(255, 255, 255, 255), max_w=W - 160):
    words, lines, cur = txt.split(), [], ""
    for w_ in words:
        nx = f"{cur} {w_}".strip()
        if cur and d.textlength(nx, font=font) > max_w:
            lines.append(cur)
            cur = w_
        else:
            cur = nx
    if cur:
        lines.append(cur)
    lh = font.size * 1.25
    for i, ln in enumerate(lines):
        x = (W - d.textlength(ln, font=font)) / 2
        d.text((x, y + i * lh), ln, font=font, fill=fill, stroke_width=max(2, font.size // 14),
               stroke_fill=(15, 12, 10, 200))
    return y + len(lines) * lh


def seal(d):
    x0, y0 = W - 120, H - 300
    d.rounded_rectangle([x0, y0, x0 + 62, y0 + 62], 6, outline=(178, 58, 43, 230), width=5)
    d.rectangle([x0 + 16, y0 + 16, x0 + 46, y0 + 46], fill=(178, 58, 43, 170))


# ---------------- âm thanh ----------------
SR = 44100


def _pluck(freq, dur, rng):
    n = int(SR * dur)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p).astype(np.float32)
    out = np.empty(n, np.float32)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.4985 * (buf[i % p] + buf[(i + 1) % p])
    return out * np.exp(-np.linspace(0, 3.5, n)).astype(np.float32)


def music(total: float, seed=7) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(SR * (total + 2))
    out = np.zeros(n, np.float32)
    scale = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0]  # D minor pentatonic
    t = 1.0
    cache = {}
    while t < total - 1:
        f = scale[int(rng.integers(len(scale)))]
        if f not in cache:
            cache[f] = _pluck(f, 3.0, rng)
        s = cache[f] * float(rng.uniform(0.35, 0.7))
        i = int(t * SR)
        out[i:i + len(s)] += s[:n - i]
        if rng.random() < 0.3:  # nốt luyến đôi
            j = i + int(SR * 0.18)
            out[j:j + len(s)] += 0.5 * s[:n - j]
        t += float(rng.uniform(1.1, 2.6))
    tt = np.arange(n) / SR
    drone = (0.05 * np.sin(2 * np.pi * 73.42 * tt) + 0.03 * np.sin(2 * np.pi * 110.0 * tt)) * (
        0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt))
    out += drone.astype(np.float32)
    ir = (rng.standard_normal(int(SR * 1.6)) * np.exp(-np.linspace(0, 6, int(SR * 1.6)))).astype(np.float32)
    wet = np.fft.irfft(np.fft.rfft(out, 2 * n) * np.fft.rfft(ir, 2 * n))[:n].astype(np.float32)
    out = out + 0.04 * wet
    return out / (np.abs(out).max() + 1e-6)


def wind(total: float, seed=11) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(SR * (total + 2))
    w = np.cumsum(rng.standard_normal(n)).astype(np.float32)
    w -= np.convolve(w, np.ones(4001) / 4001, "same").astype(np.float32)
    tt = np.arange(n) / SR
    w *= (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * tt + 1) * np.sin(2 * np.pi * 0.047 * tt)).astype(np.float32)
    return w / (np.abs(w).max() + 1e-6)


def load_audio(p: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


# ---------------- dựng ----------------
def plan(sb: dict, channel: dict) -> list[dict]:
    shots = []
    for i, s in enumerate(sb["shots"]):
        s = dict(s)
        s["_audio"] = synth({"narration": s["narration"]}, channel.get("tts", {}), "vi") if s["narration"].strip() \
            else None
        nd = 0.0
        if s["_audio"]:
            nd = len(load_audio(s["_audio"])) / SR
        if not s["_audio"] and s["narration"].strip():  # không có giọng (máy thử): ước lượng nhịp đọc
            nd = 0.42 * len(s["narration"].split())
        s["_narr"] = nd
        s["_dur"] = max(float(s["seconds"]), nd + 1.2) + XF
        shots.append(s)
    # giữ tổng <= 54 s: rút bớt phần lặng (không cắt lời)
    target = 54 - 3.5 + XF * (len(shots) - 1)
    total = sum(s["_dur"] for s in shots)
    if total > target:
        slack = [max(0.0, s["_dur"] - (s["_narr"] + 1.0 + XF) - 2.0 * (not s["_audio"])) for s in shots]
        k = min(1.0, (total - target) / (sum(slack) or 1))
        for s, sl in zip(shots, slack):
            s["_dur"] -= sl * k
    return shots


def render_cine(script: dict, sb: dict, channel: dict, rigs: dict, out_dir: Path, preset="medium") -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    fonts = Fonts(channel)
    shots = plan(sb, channel)
    end_dur = 3.5
    total = sum(s["_dur"] for s in shots) - XF * (len(shots) - 1) + end_dur
    snow, mist = _snow(), mist_layer()
    tmp = Path(tempfile.mkdtemp())
    video = tmp / "v.mp4"
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", preset, "-crf", "20",
                           "-pix_fmt", "yuv420p", str(video)], stdin=subprocess.PIPE)
    cues, t0, prev_tail = [], 0.0, []
    xf_n = int(XF * FPS)
    thumb = None
    for si, s in enumerate(shots):
        world = paint(s["landscape"], (CW, CH), seed=si).convert("RGB")
        if "dusk" in s["fx"]:
            world = Image.blend(world, Image.new("RGB", world.size, (60, 52, 50)), 0.25)
        nfr = int(s["_dur"] * FPS)
        frames_out = []
        for fi in range(nfr):
            t, u = fi / FPS, fi / max(1, nfr - 1)
            canvas = world.copy().convert("RGBA")
            if "footprints" in s["fx"]:
                cd = ImageDraw.Draw(canvas, "RGBA")
                steps = int(18 * min(1.0, u * 1.4))
                for k in range(steps):
                    px = CW * (0.2 + 0.035 * k)
                    py = CH * (0.86 - 0.012 * k) + (14 if k % 2 else -14)
                    cd.ellipse([px - 11, py - 7, px + 11, py + 7], fill=(40, 36, 34, 150))
                    if k % 3 == 1:  # dấu chân nhỏ lạ bên cạnh
                        cd.ellipse([px - 4, py + 40, px + 4, py + 46], fill=(120, 30, 25, 140))
            for a in s["actors"]:
                rig = rigs.get(a["who"])
                if not rig:
                    continue
                act = a["action"]
                uu = _ease(u) if act in ("walk", "enter_walk", "run_off", "slither", "swim", "crawl", "fly") else u
                x = a["from_x"] + (a["to_x"] - a["from_x"]) * uu
                y = a["from_y"] + (a["to_y"] - a["from_y"]) * uu
                px = int(min(1400, max(160, a["size"] * CH * 0.82)))
                ang, dy = pose(rig, act, t, u)
                if act == "leap":
                    y -= 0.28 * math.sin(math.pi * min(1.0, u * 1.1))
                elif act == "fly":
                    y += 0.012 * math.sin(t * 2.2)
                im = rig.render(ang, px, dy, flip=a["facing"] == "left", t=t, wave=wave_amp(rig, act))
                if act == "appear":
                    k = _ease(u * 1.6)
                    im = im.filter(ImageFilter.GaussianBlur(10 * (1 - k)))
                    im.putalpha(im.getchannel("A").point(lambda v, k=k: int(v * k)))
                wx = CW * 0.09 + x * CW * 0.82 - px / 2
                wy = CH * 0.09 + y * CH * 0.82 - px * 0.9
                canvas.alpha_composite(im, (int(wx), int(wy)))
            bx, by, bw, bh = camera_box(s["camera"], u)
            fr = canvas.crop((int(bx), int(by), int(bx + bw), int(by + bh))).resize((W, H), Image.BICUBIC)
            if "mist" in s["fx"] or "snowfall" in s["fx"]:
                off = int((t * 30 + si * 200) % W)
                fr.alpha_composite(mist.crop((off, 0, off + W, H)))
            # tối nhẹ phía dưới cho phụ đề
            draw_fx(fr, s["fx"], t + si * 3, snow)
            d = ImageDraw.Draw(fr, "RGBA")
            if s["caption"] and t < s["_dur"] - XF:
                text_center(d, 300, s["caption"], fonts.bold(78))
            pass  # ấn son đã có trong tranh nền
            frames_out.append(fr)
        # phụ đề
        if s["_audio"]:
            parts = split_caption(s["narration"], False, 34)
            tot = sum(len(p) for p in parts) or 1
            st = t0 + 0.4
            for p in parts:
                dur = s["_narr"] * len(p) / tot
                cues.append((st, st + dur, p))
                st += dur
        # chuyển cảnh: hòa trộn đuôi cảnh trước với đầu cảnh này
        for k, fr in enumerate(frames_out):
            if k < len(prev_tail):
                a = (k + 1) / (len(prev_tail) + 1)
                fr = Image.blend(prev_tail[k], fr, a)
            if si == len(shots) - 1 or k < nfr - xf_n:
                ff.stdin.write(_with_subs(fr, cues, t0 + k / FPS, fonts).convert("RGB").tobytes())
        prev_tail = frames_out[-xf_n:] if si < len(shots) - 1 else []
        if thumb is None and any(a["action"] == "tails_fan" for a in s["actors"]):
            thumb = frames_out[-1].copy()
        t0 += s["_dur"] - XF
    t0 += XF
    # khung kết: tên phim dài
    last = frames_out[-1]
    for k in range(int(end_dur * FPS)):
        a = _ease(k / (FPS * 0.8))
        fr = Image.blend(last, Image.new("RGBA", (W, H), (18, 15, 13, 255)), 0.55 * a)
        d = ImageDraw.Draw(fr, "RGBA")
        y = text_center(d, 760, sb["end_title"], fonts.bold(72), fill=(255, 255, 255, int(255 * a)))
        text_center(d, y + 40, sb["end_line"], fonts.reg(48), fill=(214, 95, 75, int(255 * a)))
        seal(d)
        ff.stdin.write(fr.convert("RGB").tobytes())
    ff.stdin.close()
    ff.wait()
    total = t0 + end_dur

    # âm thanh: lời kể + nhạc (nhỏ lại khi có lời) + gió
    n = int(SR * total)
    voice = np.zeros(n, np.float32)
    tt = 0.0
    for s in shots:
        if s["_audio"]:
            a = load_audio(s["_audio"])
            i = int((tt + 0.4) * SR)
            voice[i:i + len(a)] += a[:max(0, n - i)]
        tt += s["_dur"] - XF
    env = np.convolve((np.abs(voice) > 0.01).astype(np.float32), np.ones(int(SR * 0.4)) / (SR * 0.4), "same")
    duck = 1 - 0.6 * np.clip(env * 3, 0, 1)
    mix = voice + 0.22 * music(total)[:n] * duck + 0.07 * wind(total)[:n]
    fade = np.ones(n, np.float32)
    fade[-int(SR * 2):] = np.linspace(1, 0, int(SR * 2))
    mix = (mix * fade).astype(np.float32)
    wav = tmp / "a.f32"
    wav.write_bytes(mix.tobytes())
    out = out_dir / "video.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-f", "f32le", "-ar", str(SR), "-ac", "1",
                    "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    "-shortest", "-movflags", "+faststart", str(out)], check=True)
    if cues:
        write_srt(cues, out_dir / "subtitles.vi.srt")
    th = (thumb or frames_out[len(frames_out) // 2]).copy()
    d = ImageDraw.Draw(th, "RGBA")
    text_center(d, 260, script["title"], fonts.bold(84))
    th.convert("RGB").save(out_dir / "thumbnail.jpg", quality=88)
    (out_dir / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"duration_sec": round(total, 2), "shots": len(shots)}


def _with_subs(fr: Image.Image, cues, t: float, fonts: Fonts) -> Image.Image:
    for a, b, txt in cues:
        if a <= t < b:
            fr = fr.copy()
            d = ImageDraw.Draw(fr, "RGBA")
            text_center(d, H - 470, txt, fonts.bold(54))
            break
    return fr
