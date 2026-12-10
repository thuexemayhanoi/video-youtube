#!/usr/bin/env python3
"""director_lint.py - continuity bible + director checks for a Cine3D film.json (offline, no API).

Usage:  python3 studio/tools/director_lint.py FILM.json [--registry studio/continuity/characters.json] [--update-registry]
Writes  <film dir>/build/continuity_bible.md and <film dir>/build/director_lint.json. Exit 0 PASS, 2 WARN, 1 FAIL.

Rules are a scripted subset of the cinematic-director skill (coverage, shot length, jump cuts,
180-degree axis, speaker on screen, dialogue overlap) plus cross-film character drift against a
shared registry, so a long series keeps the same faces, colours and voices without re-reading docs.
"""
import argparse, hashlib, json, math, os, sys

def interp(keys, t):
    """keys: [[t, v...], ...] -> list of values at time t (linear, clamped)."""
    if not keys: return None
    if t <= keys[0][0]: return keys[0][1:]
    for a, b in zip(keys, keys[1:]):
        if a[0] <= t <= b[0]:
            u = 0 if b[0] == a[0] else (t - a[0]) / (b[0] - a[0])
            return [x + (y - x) * u for x, y in zip(a[1:], b[1:])]
    return keys[-1][1:]

def fov_of(s):
    f = s.get("fov", 40)
    return sum(f) / len(f) if isinstance(f, list) else f

def cam_at(s, t):
    if s.get("type") == "move" and "from" in s:
        u = (t - s["t0"]) / max(1e-6, s["t1"] - s["t0"])
        return [a + (b - a) * u for a, b in zip(s["from"], s["to"])]
    if s.get("type") == "orbit":
        c = s.get("center") or s.get("aim") or [0, 0, 0]
        u = (t - s["t0"]) / max(1e-6, s["t1"] - s["t0"])
        lerp = lambda v, d: (v[0] + (v[1] - v[0]) * u) if isinstance(v, list) else (d if v is None else v)
        r = lerp(s.get("r"), 6.0); h = c[1] + lerp(s.get("h"), 2.0)
        a = math.radians(s.get("a0", 0) + (s.get("a1", 0) - s.get("a0", 0)) * u)
        return [c[0] + r * math.sin(a), h, c[2] + r * math.cos(a)]
    return s.get("pos") or s.get("from") or s.get("to")

def pos_of(film, who, t):
    b = film.get("blocking", {}).get(who, {})
    p = interp(b.get("path", []), t)
    return p[:3] if p else None

def aim_of(s, t):
    a = s.get("aim") or s.get("center")
    if isinstance(s.get("focus"), list): a = a or s["focus"]
    return a

def in_frame(cam, aim, pt, fov_v, aspect=16 / 9, margin=0.9):
    """True if point pt is inside the view cone of a camera at cam looking at aim."""
    if not (cam and aim and pt): return None
    f = [a - c for a, c in zip(aim, cam)]; v = [p - c for p, c in zip(pt, cam)]
    nf, nv = math.hypot(*f), math.hypot(*v)
    if nf == 0 or nv == 0: return None
    ang = math.degrees(math.acos(max(-1, min(1, sum(x * y for x, y in zip(f, v)) / (nf * nv)))))
    half_h = math.degrees(math.atan(math.tan(math.radians(fov_v / 2)) * aspect))
    return ang <= half_h * margin

def moving(film, who, t, dt=0.25):
    a, b = pos_of(film, who, t - dt), pos_of(film, who, t + dt)
    return a and b and math.dist(a, b) > 0.05

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("film"); ap.add_argument("--registry", help="per-series character registry, e.g. studio/continuity/<series>.json")
    ap.add_argument("--update-registry", action="store_true")
    ap.add_argument("--min-shot", type=float, default=1.5); ap.add_argument("--max-shot", type=float, default=12.0)
    a = ap.parse_args()
    film = json.load(open(a.film)); fdir = os.path.dirname(os.path.abspath(a.film)); bdir = os.path.join(fdir, "build")
    os.makedirs(bdir, exist_ok=True)
    dur = film.get("dur", 0); shots = sorted(film.get("shots", []), key=lambda s: s["t0"]); lines = film.get("lines", [])
    issues = []
    def add(level, rule, t, msg): issues.append({"level": level, "rule": rule, "t": round(t, 2), "msg": msg})

    # 1 coverage
    cur = 0.0
    for s in shots:
        if s["t0"] > cur + 0.05: add("FAIL", "coverage", cur, f"no shot between {cur:.2f}-{s['t0']:.2f} s")
        if s["t0"] < cur - 0.05: add("WARN", "coverage", s["t0"], f"shots overlap at {s['t0']:.2f} s")
        cur = max(cur, s["t1"])
    if dur and cur < dur - 0.05: add("FAIL", "coverage", cur, f"no shot after {cur:.2f} s (film ends {dur})")
    # 2 shot length
    for s in shots:
        L = s["t1"] - s["t0"]
        if L < a.min_shot: add("WARN", "shot-length", s["t0"], f"{L:.1f} s shot is shorter than {a.min_shot} s")
        if L > a.max_shot and s.get("type") != "orbit": add("WARN", "shot-length", s["t0"], f"{L:.1f} s static/move shot is longer than {a.max_shot} s")
    # 3 jump cut + 4 180-degree axis
    for p, n in zip(shots, shots[1:]):
        t = n["t0"]; c0, c1 = cam_at(p, p["t1"]), cam_at(n, t)
        if c0 and c1:
            d = math.dist(c0, c1); dfov = abs(fov_of(p) - fov_of(n)) / max(1, fov_of(p))
            if d < 0.35 and dfov < 0.2 and p.get("focus") == n.get("focus"):
                add("WARN", "jump-cut", t, f"cut moves camera only {d:.2f} m and fov {dfov:.0%}: change size or angle (>30 deg) or merge shots")
        cast = [k for k in film.get("cast", {}) if pos_of(film, k, t)]
        orbit = "orbit" in (p.get("type"), n.get("type"))  # an orbit re-establishes geography on screen
        if c0 and c1 and not orbit and not n.get("cross_axis"):
            mover = next((k for k in cast if moving(film, k, t)), None)
            if mover:   # axis = direction of travel (screen direction)
                A, B = pos_of(film, mover, t - 0.25), pos_of(film, mover, t + 0.25); label = f"{mover} travel line"
            elif len(cast) >= 2:
                A, B = pos_of(film, cast[0], t), pos_of(film, cast[1], t); label = f"{cast[0]}-{cast[1]} line"
            else:
                A = None
            if A:
                ax = (B[0] - A[0], B[2] - A[2])
                side = lambda c: ax[0] * (c[2] - A[2]) - ax[1] * (c[0] - A[0])
                if side(c0) * side(c1) < 0:
                    add("WARN", "180-axis", t, f"camera crosses the {label}; add a neutral shot or set cross_axis:true if intended")
    # 5 speaker on screen
    for ln in lines:
        who = ln.get("who")
        if who in (None, "narrator"): continue
        s = next((s for s in shots if s["t0"] <= ln["t"] < s["t1"]), None)
        P = pos_of(film, who, ln["t"]); cam, aim = (cam_at(s, ln["t"]), aim_of(s, ln["t"])) if s else (None, None)
        hits = [in_frame(cam, aim, [P[0], P[1] + dy, P[2]], fov_of(s), margin=1.0) for dy in (0.3, 0.6, 0.9)] if (s and P) else [None]
        vis = None if None in hits else any(hits)
        if s and vis is False and not s.get("offscreen_ok"):
            add("WARN", "speaker-on-screen", ln["t"], f"{who} speaks off-screen (shot focus {s.get('focus')}); fine as a reaction shot, else re-aim")
    # 6 dialogue overlap (needs build/vo.json from cine3d/tools/audio.py vo)
    vo_p = os.path.join(bdir, "vo.json")
    if os.path.exists(vo_p):
        vo = sorted(json.load(open(vo_p)), key=lambda v: v["start"])
        for x, y in zip(vo, vo[1:]):
            if y["start"] < x["end"] - 0.02: add("FAIL", "dialogue-overlap", y["start"], f"line {y['i']} starts before line {x['i']} ends")
        if vo and dur and vo[-1]["end"] > dur - 0.5: add("WARN", "dialogue-tail", vo[-1]["end"], "last line ends < 0.5 s before film end")
    # 7 character drift vs registry
    reg = json.load(open(a.registry)) if a.registry and os.path.exists(a.registry) else {}
    voices = {}
    for ln in lines: voices.setdefault(ln.get("who"), set()).add(ln.get("voice"))
    for who, spec in film.get("cast", {}).items():
        vs = sorted(v for v in voices.get(who, []) if v)
        if len(vs) > 1: add("FAIL", "voice-consistency", 0, f"{who} uses several voices {vs}")
        look = {k: spec[k] for k in sorted(spec) if k not in ("scale",)}
        h = hashlib.sha1(json.dumps([look, vs], sort_keys=True).encode()).hexdigest()[:10]
        if who in reg and reg[who]["hash"] != h:
            add("WARN", "character-drift", 0, f"{who} differs from registry ({reg[who]['film']}); keep design/voice or rename the character")
        if a.update_registry and who not in reg: reg[who] = {"hash": h, "film": film.get("id"), "spec": look, "voices": vs}
    if a.update_registry and a.registry:
        os.makedirs(os.path.dirname(os.path.abspath(a.registry)), exist_ok=True)
        json.dump(reg, open(a.registry, "w"), indent=1, sort_keys=True)

    verdict = "FAIL" if any(i["level"] == "FAIL" for i in issues) else "WARN" if issues else "PASS"
    json.dump({"film": film.get("id"), "verdict": verdict, "issues": issues}, open(os.path.join(bdir, "director_lint.json"), "w"), indent=1)
    # continuity bible
    md = [f"# Continuity bible: {film.get('title', film.get('id'))}", "",
          f"look **{film.get('look')}** · set **{film.get('set')}** · {dur} s @ {film.get('fps')} fps · music {film.get('music')} · grade {json.dumps(film.get('grade'))}", "",
          "## Cast", "| id | design | voice |", "|---|---|---|"]
    for who, spec in film.get("cast", {}).items():
        md.append(f"| {who} | {json.dumps(spec)} | {', '.join(sorted(v for v in voices.get(who, []) if v)) or '-'} |")
    md += ["", "## Shots", "| # | t | type | fov | focus |", "|---|---|---|---|---|"]
    for i, s in enumerate(shots):
        md.append(f"| {i+1} | {s['t0']:.1f}-{s['t1']:.1f} | {s.get('type')} | {s.get('fov', '')} | {s.get('focus', '')} |")
    md += ["", "## Dialogue", "| t | who | text |", "|---|---|---|"] + [f"| {l['t']} | {l.get('who')} | {l.get('text')} |" for l in lines]
    md += ["", f"## Director lint: **{verdict}**"] + [f"- {i['level']} {i['rule']} @ {i['t']} s: {i['msg']}" for i in issues]
    open(os.path.join(bdir, "continuity_bible.md"), "w").write("\n".join(md) + "\n")
    print(f"{film.get('id')}: {verdict} ({len(issues)} issues)")
    for i in issues: print(f"  {i['level']:4} {i['rule']:18} {i['t']:6.2f}s  {i['msg']}")
    sys.exit({"PASS": 0, "WARN": 2, "FAIL": 1}[verdict])

if __name__ == "__main__":
    main()
