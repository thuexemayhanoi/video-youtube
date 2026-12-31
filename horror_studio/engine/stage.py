"""Renders one shot, picture only, straight to the delivery encode (H.264, one encode in the whole film).

kind "room": a place, its light, weather and hauntings. kind "actor": a face that acts, in that place.
kind "card": words on black. Every fault a machine can see is measured and written next to the shot."""

import json
import subprocess
import time
from pathlib import Path

import cv2
import numpy as np

from fx import haunt, look, room, vfx
from fx.weather import Weather
from qa import measure
from . import act, beats, shot as S
from .air import Air
from .cfg import FPS, H, K, QUALITY, W

ROOT = Path(__file__).resolve().parents[1]
SIZES = {"ECU": 0.74, "CU": 0.50, "MCU": 0.36, "MS": 0.25}  # face height over picture height
BLUR = {"ECU": 16, "CU": 12, "MCU": 8, "MS": 5}


class Out:
    def __init__(self, path):
        self.path, self.tmp = Path(path), Path(str(path) + ".part.mp4")
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                   "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
                                   "-maxrate", "20M", "-bufsize", "40M", "-g", str(FPS * 2), "-bf", "2", "-video_track_timescale", "15360",
                                   "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", str(self.tmp)], stdin=subprocess.PIPE)
        self.small, self.mid = [], []

    def add(self, f, keep_mid=False):
        self.p.stdin.write(f.tobytes())
        self.small.append(cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA))
        if keep_mid:
            self.mid.append(cv2.resize(f, (960, 540), interpolation=cv2.INTER_AREA) if W > 960 else f)

    def done(self):
        self.p.stdin.close()
        if self.p.wait():
            raise RuntimeError("ffmpeg could not write the shot")
        self.tmp.replace(self.path)


class Place:
    """The set behind any shot, ready to be asked for frame i."""

    def __init__(self, film, sh, n, models, cache):
        s = dict(film["sets"][sh["set"]])
        self.spec = s
        self.plate = room.load(ROOT / film_dir(film) / s["plate"] if not Path(s["plate"]).is_absolute() else s["plate"])
        m = Path(models) / "depth" / "onnx" / "model.onnx"
        self.depth = room.depth_of(self.plate, m, cache) if m.exists() else room.slope(H, W, s.get("horizon", 0.5))
        light = dict(s.get("light", {}), **sh.get("light", {}))
        self.light = room.Light(light, n, (H, W), self.depth)
        doors = s.get("things", {})
        specs = [dict(doors.get(q.get("ref"), {}), **{k: v for k, v in q.items() if k != "ref"}) for q in sh.get("haunts", [])]
        for q in specs:  # pictures are named relative to the film
            for k in ("file", "plate", "clean"):
                if q.get(k) and not Path(q[k]).is_absolute():
                    q[k] = str(Path(film_dir(film)) / q[k])
        self.haunts = haunt.build(specs, self.plate)
        cam = sh.get("cam", {})
        cam = dict(move=cam) if isinstance(cam, str) else cam
        self.path = room.camera(n, cam.get("move", "slow_push"), cam.get("amount", 1.0), sh["seed"], cam.get("hand"))
        self.cam = room.Cam(self.depth, cam.get("anchor", s.get("anchor", (0.5, 0.5))))
        self.over = 1.05 * cam.get("zoom", 1.0)
        w = dict(s.get("weather", {}), **sh.get("weather", {}))
        self.weather = Weather(w, sh["seed"]) if any(w.get(k) for k in ("rain", "fog", "bolts")) else None
        self.outside = haunt.poly(s["window"], 2) if s.get("window") else None

    def frame(self, i):
        t, im = i / FPS, self.plate * self.light.map(i)
        lv = self.light.level(i)
        for h in self.haunts:
            im = h.draw(im, t, light=lv)
        extra = [self.depth] + ([self.outside] if self.outside is not None else [])
        im, ex = self.cam.view(im.astype(np.float32), *self.path[i], over=self.over, extra=extra if self.weather else ())
        if self.weather:
            im = self.weather.apply(im, i, ex[0], ex[1] if self.outside is not None else None)
        return im.astype(np.float32)


def film_dir(film):
    return film.get("_dir", ".")


def _finish(sh, frames, look_name, out, keep_mid=False):
    """Grade, then the lens and tape effects the shot asks for."""
    w = Out(out)
    fx = sh.get("fx", [])
    graded = (look.grade(im, sh["start"] + i, look_name)[..., ::-1].copy() for i, im in enumerate(frames))
    for f in (vfx.process(graded, fx, FPS, sh["seed"]) if fx else graded):
        w.add(np.ascontiguousarray(f[..., ::-1]), keep_mid)
    w.done()
    return w


def _room(film, sh, n, out, models, cache):
    p = Place(film, sh, n, models, cache)
    air = Air(n, sh["seed"] + 7)
    a = sh.get("air", p.spec.get("air", {}))
    gen = (air.motes(air.haze(p.frame(i), i, a.get("haze", 0.06), 1.6), i, a.get("dust", 0.3)) for i in range(n))
    w = _finish(sh, gen, sh.get("look", p.spec.get("look", "night")), out)
    return w, dict(lamp=[round(p.light.level(i), 2) for i in range(0, n, 3)], layers=2 if p.cam.two else 1)


def _plate(film, who, size, facing):
    c = film["cast"][who]
    want = "close" if size in ("ECU", "CU") else "medium"
    p = c["plates"].get(want) or next(iter(c["plates"].values()))
    d = ROOT / film_dir(film)
    f = Path(p["file"]) if Path(p["file"]).is_absolute() else d / p["file"]
    rgba = cv2.cvtColor(cv2.imread(str(f), cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)
    parts = cv2.imread(str(f)[: -len(f.suffix)] + ".parts" + f.suffix, cv2.IMREAD_GRAYSCALE)
    x, y, r = p["box"]
    if facing != p.get("faces", 1):
        rgba, parts, x = rgba[:, ::-1].copy(), parts[:, ::-1].copy(), rgba.shape[1] - 1 - x
    return dict(rgba=rgba, torso=parts, box=(x, y, r), pale_brows=c.get("pale_brows"))


def _actor(film, sh, n, out, models, cache, voice):
    import soundfile as sf

    from . import face

    q, secs = sh["actor"], n / FPS
    c = film["cast"][q["who"]]
    facing = q.get("facing", 1)
    size = sh.get("size", "MCU")
    v = None
    if voice:
        x, sr = sf.read(voice["dry"])
        v = dict(wav=x, sr=sr, start=voice["at"], phones=[tuple(p) for p in voice["phones"]])
    nets = face.Networks(models)
    joy = act.Joy(models) if v else None
    b = beats.keys(q.get("beat", "hold"), secs)
    b.update({k: [(a * secs, z) for a, z in w] for k, w in q.get("keys", {}).items()})
    a = act.perform(dict(mood=q.get("mood", "calm"), beats=b, facing=facing, mouth=c.get("mouth", 1.0)), n, v, joy, sh["seed"])
    if q.get("walk"):  # legs are out of frame: the gait of a real person lifts and rolls the body
        g = act.stillness(n, sh["seed"], "walk")["sway"]
        u = np.linspace(-1, 1, n)
        g[:, 0] -= np.polyval(np.polyfit(u, g[:, 0], 1), u)
        a["sway"] = np.stack([g[:, 0] * 0.8, g[:, 1] * 1.3, g[:, 2] * 0], 1)
    actor = S.Actor(nets, _plate(film, q["who"], size, facing))
    x = q.get("x", 0.46 if facing > 0 else 0.54)
    fr = S.Framing(actor, face=q.get("face", SIZES[size]), x=x, y=q.get("y", 0.41))
    if q.get("walk"):
        sh = dict(sh, cam=dict(dict(move=sh["cam"]) if isinstance(sh.get("cam"), str) else sh.get("cam", {}), move="push", amount=1.6))
    p = Place(film, sh, n, models, cache)
    air = Air(n, sh["seed"] + 7)
    d = dict(film["sets"][sh["set"]].get("portrait", {}), **q.get("light", {}))
    lk = dict(blur=q.get("blur", BLUR[size]), seed=sh["seed"], wrap=0.30, set_gain=0.92, smoke=0.10, motes=0.25, hand=0.6,
              light=p.light.on_face(d.get("side", facing), d.get("key", (0.96, 0.85, 0.72)), d.get("fill", (0.17, 0.23, 0.34)), d.get("hardness", 0.72)))
    gen = S.close(actor, a, p.frame, fr, dict(push=q.get("push", 0.035), slide=q.get("slide", 0)), air, lk)
    w = _finish(sh, gen, sh.get("look", p.spec.get("look", "night")), out, True)
    k = w.mid[0].shape[0] / H
    eye, fh = (actor.eyes * fr.s + fr.o) * k, actor.face_h * fr.s * k
    loud = act.loudness(v["wav"], v["sr"], n, v["start"]) if v else None
    m = measure.face(nets, w.mid, (eye[0], eye[1] + 0.15 * fh, 0.85 * fh), actor.p, models, loud, 1 if v else 2)[0]
    return w, dict(face=m, acting=a["log"], device=nets.device)


def _card(film, sh, n, out):
    from PIL import Image, ImageDraw, ImageFont

    f = ImageFont.truetype(str(ROOT / "assets" / "Inter.ttf"), int(sh.get("text_size", 0.075) * H))
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    for j, line in enumerate(sh["text"].split("\n")):
        w = d.textlength(line, font=f)
        d.text(((W - w) / 2, H * 0.46 + j * H * 0.10), line, 255, font=f)
    t = np.asarray(im, np.float32)[..., None] / 255
    fade = lambda i: min(1, i / (FPS * 0.8), (n - 1 - i) / (FPS * 0.6))
    return _finish(sh, (t * np.float32([0.80, 0.80, 0.76]) * max(0, fade(i)) for i in range(n)), dict(vignette=0.0, lift=0.006), out), {}


def render(film, sh, out, models, cache, voice=None):
    t0, n = time.time(), sh["frames"]
    if sh["kind"] == "card":
        w, m = _card(film, sh, n, out)
    elif sh["kind"] == "actor":
        w, m = _actor(film, sh, n, out, models, cache, voice)
    else:
        w, m = _room(film, sh, n, out, models, cache)
    m.update(picture=measure.picture(w.small), flash=measure.flashes(w.small, FPS), seconds=round(n / FPS, 3), frames=n, quality=QUALITY,
             render_s=round(time.time() - t0, 1), s_per_frame=round((time.time() - t0) / n, 2))
    m["faults"] = measure.verdict(sh, m)
    Path(out).with_suffix(".json").write_text(json.dumps(m, indent=1, default=float))
    return m
