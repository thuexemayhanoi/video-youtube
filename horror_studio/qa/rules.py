"""What can be checked before a single frame is rendered: missing pictures, shots that cannot be made,
continuity, pacing, safety. Errors stop the film; warnings are for the director."""

import json
from pathlib import Path

from audio import hmusic, hsfx
from engine import beats
from engine.cfg import FPS
from engine.stage import SIZES
from fx import haunt, look, room, vfx
from fx.weather import safe_bolts

MOVES, KINDS = room.MOVES, ("room", "actor", "card")


def check(film, base, assets=True):
    from engine import act

    E, N, seen = [], [], set()
    err = lambda s, m: E.append(f"{s}: {m}")
    base = Path(base)
    need = {}
    for s in film["shots"]:
        i = s["id"]
        if i in seen:
            err(i, "used twice")
        seen.add(i)
        if s["kind"] not in KINDS:
            err(i, f"unknown kind {s['kind']}")
            continue
        if not 0.8 <= s["secs"] <= 14:
            err(i, f"{s['secs']}s: a shot lasts 0.8 to 14 seconds")
        if s["kind"] == "card":
            continue
        if s.get("set") not in film["sets"]:
            err(i, f"unknown set {s.get('set')}")
            continue
        st = film["sets"][s["set"]]
        cam = s.get("cam", "slow_push")
        cam = dict(move=cam) if isinstance(cam, str) else cam
        try:
            room.camera(4, cam.get("move", "slow_push"), cam.get("amount", 1.0))
        except ValueError as x:
            err(i, str(x))
        if s.get("look", st.get("look", "night")) not in look.LOOKS and not isinstance(s.get("look"), dict):
            err(i, "unknown look")
        try:
            safe_bolts(s.get("weather", {}).get("bolts", []))
        except ValueError as x:
            err(i, str(x))
        for q in s.get("haunts", []):
            if "ref" in q and q["ref"] not in st.get("things", {}):
                err(i, f"{q['ref']} is not in set {s['set']}")
                continue
            q = dict(st.get("things", {}).get(q.get("ref"), {}), **q)
            if q.get("type") not in haunt.KINDS:
                err(i, f"unknown haunt {q.get('type')}")
        for f in s.get("fx", []):
            if f["type"] not in vfx.FRAME_FX:
                err(i, f"unknown effect {f['type']}")
        for f in s.get("sfx", []):
            if f["type"] not in hsfx.EFFECTS and f["type"] not in ("lamp", "room"):
                err(i, f"unknown sound {f['type']}")
            if f.get("at", 0) >= s["secs"]:
                err(i, f"sound {f['type']} starts after the shot")
        if s["kind"] == "actor":
            a = s["actor"]
            if a["who"] not in film["cast"]:
                err(i, f"unknown actor {a['who']}")
                continue
            if not film["cast"][a["who"]].get("plates"):
                err(i, f"{a['who']} has no picture to act with")
            if a.get("mood", "calm") not in act.MOODS:
                err(i, f"unknown mood {a.get('mood')}")
            if a.get("beat", "hold") not in beats.BEATS:
                err(i, f"unknown beat {a.get('beat')}")
            if s.get("size", "MCU") not in SIZES:
                err(i, f"unknown size {s.get('size')}")
        q = s.get("say", [])
        for l in q if isinstance(q, list) else [q]:
            if l["who"] not in film["cast"]:
                err(i, f"unknown speaker {l['who']}")
            words = len(l["text"].split())
            if l.get("at", 0.4) + words / 3.6 > s["secs"]:
                err(i, f"{words} words do not fit in {s['secs']}s")
            if any(c.isdigit() for c in l["text"]):
                N.append(f"{i}: write numbers as words, the voice reads digits badly")
        from horror import files

        for f in files(film, s):
            need.setdefault(f, []).append(i)
    miss = {f: v for f, v in need.items() if not (Path(f) if Path(f).is_absolute() else base / f).exists()}
    if assets:
        for f, v in sorted(miss.items()):
            E.append(f"missing picture {f} ({len(v)} shots, first {v[0]})")
    for k, st in film["sets"].items():
        for n, q in st.get("things", {}).items():
            if q.get("measure") and st["plate"] not in miss and st["plate"] in need:
                E.append(f"{k}.{n}: outline was planned before the picture existed, measure it and remove \"measure\"")
    cuts = {s["id"] for s in film["shots"]}
    for m in film.get("music", []):
        if m["type"] not in hmusic.CUES:
            E.append(f"music: unknown cue {m['type']}")
        for k in ("from", "to"):
            if k in m and m[k] not in cuts:
                E.append(f"music: no shot {m[k]}")
    # Continuity and pacing.
    for a, b in zip(film["shots"], film["shots"][1:]):
        if a["kind"] == b["kind"] == "actor" and a["actor"]["who"] == b["actor"]["who"] and a.get("size") == b.get("size") and a.get("set") == b.get("set"):
            N.append(f"{a['id']}/{b['id']}: same actor, same size, jump cut")
        if a["kind"] == b["kind"] == "room" and a["set"] == b["set"] and a.get("cam") == b.get("cam") and not a.get("zoom_ok"):
            N.append(f"{a['id']}/{b['id']}: same room, same camera")
        if a.get("scene") == b.get("scene") and a["kind"] == b["kind"] == "actor" and a["actor"]["who"] != b["actor"]["who"] and a["actor"].get("facing", 1) == b["actor"].get("facing", 1):
            N.append(f"{a['id']}/{b['id']}: both look the same way, the axis is crossed")
    secs = sum(s["frames"] for s in film["shots"]) / FPS
    lo, hi = film.get("target", [0, 1e9])
    if not lo <= secs <= hi:
        E.append(f"film is {secs:.0f}s, target {lo} to {hi}s")
    data = dict(shots=len(film["shots"]), seconds=round(secs, 1), pictures=len(need), missing=len(miss), kinds={k: sum(s["kind"] == k for s in film["shots"]) for k in KINDS}, mean_shot=round(secs / len(film["shots"]), 2))
    return dict(errors=E, warnings=N, data=data, need=need, missing=miss)


def report(r):
    for m in r["errors"]:
        print("  ERROR  " + m)
    for m in r["warnings"]:
        print("  note   " + m)
    print(json.dumps(dict(ok=not r["errors"], errors=len(r["errors"]), warnings=len(r["warnings"]), **r["data"])))
    return 1 if r["errors"] else 0
