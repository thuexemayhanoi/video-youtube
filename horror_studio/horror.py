#!/usr/bin/env python3
"""American horror studio: film.json in, film out. CPU only, no paid service.

    python horror.py check  films/HF01/film.json          rules, assets, continuity (no models needed)
    python horror.py voice  films/HF01/film.json          speak every line, check that it fits its shot
    python horror.py plan   films/HF01/film.json --runners 8     share the shots out over parallel machines
    python horror.py shot   films/HF01/film.json --ids S012,S013  render shots (finished ones are reused)
    python horror.py film   films/HF01/film.json          sound, joining without re-encoding, final QA

Models: python setup_models.py. Folder: HORROR_HOME (default ~/.cache/horror_studio)."""

import argparse
import hashlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))
HOME = Path(os.environ.get("HORROR_HOME", Path.home() / ".cache" / "horror_studio"))
CODE = {"actor": ["engine/act.py", "engine/face.py", "engine/shot.py", "engine/air.py", "engine/stage.py", "engine/beats.py", "audio/speech_en.py"], "room": ["engine/stage.py", "engine/air.py"], "card": ["engine/stage.py"]}
CODE = {k: v + ["engine/cfg.py", "fx/room.py", "fx/haunt.py", "fx/weather.py", "fx/look.py", "fx/vfx.py"] for k, v in CODE.items()}


def read(path):
    from engine.cfg import FPS

    p = Path(path).resolve()
    film = json.loads(p.read_text(encoding="utf-8"))
    film["_dir"] = str(p.parent.relative_to(HERE)) if HERE in p.parents else str(p.parent)
    at = 0
    for i, s in enumerate(film["shots"]):
        s["frames"], s["start"] = int(round(s["secs"] * FPS)), at
        s.setdefault("seed", 1000 + 7 * i)
        at += s["frames"]
    film["seconds"] = at / FPS
    return film


def lines(sh):
    q = sh.get("say", [])
    return q if isinstance(q, list) else [q]


def spoken(film, sh, models, work):
    """[(voice, second inside the shot, pan)] for one shot."""
    from audio.voice_en import Voice

    v, out = Voice(models, work), []
    for q in lines(sh):
        c = film["cast"][q["who"]]
        r = v.say(q["text"], c["voice"], q.get("mood", "calm"), q.get("way"), q.get("speed", 1.0) * c.get("speed", 1.0))
        out.append((dict(r, gain=q.get("gain", 0)), q.get("at", 0.4), q.get("pan", 0.0)))
    return out


def key(film, sh, voice):
    """Fingerprint of everything a shot depends on, so nothing is rendered twice."""
    from engine.cfg import QUALITY

    h = hashlib.sha256()
    skip = ("start", "sfx", "note", "why", "cut", "scene", "prompt")
    d = dict(sh={k: v for k, v in sh.items() if k not in skip}, set=film["sets"].get(sh.get("set")), q=QUALITY, cast=film["cast"].get(sh.get("actor", {}).get("who")),
             v=[voice["phones"], voice["at"]] if voice else None)
    h.update(json.dumps(d, sort_keys=True).encode())
    for f in CODE[sh["kind"]]:
        h.update((HERE / f).read_bytes())
    base = HERE / film["_dir"]
    for f in files(film, sh):
        p = Path(f) if Path(f).is_absolute() else base / f
        h.update(p.read_bytes() if p.exists() else b"missing")
    return h.hexdigest()[:16]


def files(film, sh):
    """Pictures a shot needs, relative to the film folder."""
    out = []
    if sh.get("set"):
        s = film["sets"][sh["set"]]
        out.append(s["plate"])
        for q in sh.get("haunts", []):
            q = dict(s.get("things", {}).get(q.get("ref"), {}), **q)
            out += [q[k] for k in ("file", "plate", "clean") if q.get(k)]
    if sh["kind"] == "actor":
        for p in film["cast"][sh["actor"]["who"]]["plates"].values():
            f = Path(p["file"])
            out += [str(f), str(f.with_suffix("")) + ".parts" + f.suffix]
    return out


REPAIRS = {  # fault -> what the next take changes
    "face_drift": lambda s: s["actor"].setdefault("keys", {}).update(yaw=[[0, 0], [1, -4]]),
    "flat_fear": lambda s: s["actor"].setdefault("keys", {}).update(lid=[[0, -0.15], [1, -0.15]]),
    "lips_off_voice": lambda s: s.update(seed=s["seed"] + 5000),
    "lip_lag": lambda s: s.update(seed=s["seed"] + 5000),
    "too_dark": lambda s: s.setdefault("light", {}).update(gain=round(s.get("light", {}).get("gain", 1.0) * 1.35, 3)),
    "unsafe_flash": lambda s: [s.setdefault("weather", {}).update(bolts=s.get("weather", {}).get("bolts", [])[:1]), s.setdefault("light", {}).update(lamps=[dict(q, kind="steady") for q in s.get("_lamps", [])]) if s.get("_lamps") else None],
    "flicker": lambda s: s.setdefault("light", {}).update(lamps=[dict(q, kind="candle") for q in s.get("_lamps", [])]) if s.get("_lamps") else None,
    "frozen": lambda s: s.update(cam=dict(move="creep", amount=0.8)),
}


def shoot(film, sh, models, work, takes=3):
    """Render, measure, repair what a machine can repair, try again. Keeps the best take and says what is left."""
    from engine import stage
    from engine.cfg import FPS

    sh = json.loads(json.dumps(sh))
    v = None
    if sh["kind"] == "actor":
        own = [(q, r) for q, r in zip(lines(sh), spoken(film, sh, models, work)) if q["who"] == sh["actor"]["who"] and not q.get("off")]
        if own:
            v = dict(own[0][1][0], at=own[0][1][1])
    k = key(film, sh, v)
    out = Path(work) / "shots" / f"{sh['id']}-{k}.mp4"
    if out.exists() and out.with_suffix(".json").exists():
        return out, dict(json.loads(out.with_suffix(".json").read_text()), reused=True)
    log, best = [], None
    for take in range(takes):
        sh["_lamps"] = sh.get("light", {}).get("lamps") or film["sets"].get(sh.get("set"), {}).get("light", {}).get("lamps", [])
        t = out if take == 0 else out.with_name(f"{out.stem}.take{take + 1}.mp4")
        m = stage.render(film, sh, t, models, Path(work) / "depth", v)
        log.append(m["faults"])
        if best is None or len(m["faults"]) < len(best[1]["faults"]):
            best = (t, m)
        if not m["faults"]:
            break
        for f in m["faults"]:
            REPAIRS[f](sh)
    t, m = best
    if t != out:
        t.replace(out)
    for f in out.parent.glob(f"{out.stem}.take*"):
        f.unlink()
    m.update(takes=log, id=sh["id"])
    out.with_suffix(".json").write_text(json.dumps(m, indent=1, default=float))
    return out, m


COST = {"actor": 1.0, "room": 0.75, "card": 0.12}


def plan(film, runners, speed=1.0, bench=None):
    """Longest work first, always to the least loaded machine."""
    # Start-up seconds and seconds a frame, measured on GitHub machines on 31 December 2026 (docs/TEST_REPORT.md).
    # Actor shots ran at 2.0 to 8.2 s a frame depending on the processor GitHub hands out; 4 is the mean.
    b = dict(actor=[20, 4.0], room=[10, 1.0], card=[2, 0.25]) if bench is None else bench
    job = [dict(ids=[], minutes=0.0) for _ in range(runners)]
    for s in sorted(film["shots"], key=lambda s: -(b[s["kind"]][0] + b[s["kind"]][1] * s["frames"])):
        j = min(job, key=lambda q: q["minutes"])
        j["ids"].append(s["id"])
        j["minutes"] += (b[s["kind"]][0] + b[s["kind"]][1] * s["frames"]) / speed / 60
    order = {s["id"]: i for i, s in enumerate(film["shots"])}
    return [dict(runner=i + 1, ids=",".join(sorted(j["ids"], key=order.get)), minutes=round(j["minutes"], 1)) for i, j in enumerate(job) if j["ids"]]


def join(film, clips, voices, out, work):
    from audio import mix
    from engine.cfg import FPS

    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    bus = mix.build(film, film["shots"], voices)
    wav = Path(work) / "mix.wav"
    snd = mix.master(bus, wav)
    lst = Path(work) / "cut.txt"
    lst.write_text("".join(f"file '{Path(c).resolve()}'\n" for c in clips))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
                    "-movflags", "+faststart", "-metadata", f"title={film['title']}", "-metadata", "comment=" + film.get("credit", "Pictures and voices made with AI."), str(out)], check=True)
    t, srt = lambda q: f"{int(q // 3600):02d}:{int(q // 60 % 60):02d}:{int(q % 60):02d},{int(round(q % 1 * 1000)) % 1000:03d}", []
    for v, at, _ in sorted(voices, key=lambda q: q[1]):
        srt.append(f"{len(srt) + 1}\n{t(at)} --> {t(at + v['seconds'] + 0.25)}\n{v['text']}\n")
    out.with_suffix(".srt").write_text("\n".join(srt), encoding="utf-8")
    return out, snd, mix.clarity(bus, voices)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("do", choices="check voice plan shot film".split())
    p.add_argument("film")
    p.add_argument("--ids", help="only these shots, comma separated")
    p.add_argument("--runners", type=int, default=8)
    p.add_argument("--models", default=str(HOME / "models"))
    p.add_argument("--work", default=str(HOME / "work"))
    p.add_argument("--clips", help="folder with shots rendered elsewhere (parallel machines)")
    p.add_argument("--out")
    p.add_argument("--json", action="store_true", help="plan: one line for a GitHub Actions matrix")
    a = p.parse_args()
    film = read(a.film)
    if a.ids:
        want = a.ids.split(",")
        miss = set(want) - {s["id"] for s in film["shots"]}
        if miss:
            sys.exit(f"No such shot: {', '.join(sorted(miss))}")
        pick = [s for s in film["shots"] if s["id"] in want]
    else:
        pick = film["shots"]
    if a.do in ("check", "plan"):
        from qa import rules

        if a.do == "plan":
            j = plan(film, a.runners)
            print(json.dumps(dict(include=j)) if a.json else "\n".join(f"{q['runner']:>2}  {q['minutes']:>6} min  {q['ids']}" for q in j))
            return 0
        return rules.report(rules.check(film, HERE / film["_dir"]))
    if a.do == "voice":
        from engine.cfg import FPS

        bad = 0
        for s in pick:
            for (v, at, _), q in zip(spoken(film, s, a.models, a.work), lines(s)):
                left = s["secs"] - at - v["seconds"]
                bad += left < 0.15
                print(f"{s['id']} {q['who']:<8} {v['seconds']:5.2f}s left {left:5.2f}s {'TOO LONG' if left < 0.15 else ''} {q['text'][:60]}")
        return 1 if bad else 0
    if a.do == "shot":
        hold = 0
        for s in pick:
            t = time.time()
            f, m = shoot(film, s, a.models, a.work)
            hold += bool(m["faults"])
            print(f"{s['id']} {s['kind']:<5} {m['seconds']:.1f}s {'reused' if m.get('reused') else f'{time.time() - t:.0f}s of work'} {'HOLD ' + ','.join(m['faults']) if m['faults'] else 'ok'} {f}", flush=True)
        return 1 if hold else 0
    clips, voices, report = [], [], []
    from engine.cfg import FPS

    for s in film["shots"]:
        for v, at, pan in spoken(film, s, a.models, a.work):
            voices.append((v, s["start"] / FPS + at, pan))
        if a.clips:
            f = next(iter(sorted(Path(a.clips).rglob(f"{s['id']}-*.mp4"))), None)
            if f is None:
                sys.exit(f"{s['id']} is missing in {a.clips}")
            m = json.loads(f.with_suffix(".json").read_text())
        else:
            f, m = shoot(film, s, a.models, a.work)
        clips.append(f), report.append(m)
    out = a.out or HERE / "out" / f"{Path(a.film).parent.name}.mp4"
    out, snd, clear = join(film, clips, voices, out, a.work)
    from qa import final

    r = final.check(film, out, snd, clear, report)
    out.with_suffix(".qa.json").write_text(json.dumps(r, indent=1, default=float))
    print(json.dumps({k: r[k] for k in ("status", "errors", "warnings", "film", "sound")}, indent=1, default=float))
    return 1 if r["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
