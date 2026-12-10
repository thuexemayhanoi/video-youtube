"""Screenplay + measured voice durations → timeline.json (the single source of truth for picture, subtitles, music and foley).
usage: python timeline.py <screenplay.json> <workdir>     (needs <workdir>/voices/dur.json and lines.json from voices.py)"""
import json, os, sys
sp_path, work = sys.argv[1], os.path.abspath(sys.argv[2])
SP = json.load(open(sp_path)); DUR = json.load(open(f"{work}/voices/dur.json"))
LINES = {l["id"]: l for l in json.load(open(f"{work}/lines.json"))}
cast = {c["id"]: c for c in SP["cast"]}; sets = {s["id"]: s for s in SP["sets"]}
GAP_SAME, GAP_SWITCH, GAP_AFTER_ACT = .26, .5, .15
DEFAULT_DUR = {"action": 1.4, "insert": 2.2, "pause": 1.0, "tag": 2.2, "title": 3.5, "device": 2.4, "end": 5.0}

t = 0.6; n = 0
scenes, beats, lines, shots, music, sfx, tags = [], [], [], [], [], [], []
prev_shot = None

def add_shot(t0, t1, typ, on, sc, extra=None):
    global prev_shot
    s = {"t0": round(t0, 3), "t1": round(t1, 3), "type": typ, "on": on, "scene": sc}
    if extra: s.update(extra)
    if shots and shots[-1]["type"] == typ and shots[-1]["on"] == on and shots[-1]["scene"] == sc and not extra and abs(shots[-1]["t1"] - t0) < .6:
        shots[-1]["t1"] = round(t1, 3)          # same framing continues
    else:
        if shots and shots[-1]["t1"] < t0: shots[-1]["t1"] = round(t0, 3)   # no gaps: hold the previous shot
        shots.append(s)

for si, sc in enumerate(SP["scenes"]):
    st0 = t; ids = [c for c in sc["cast"]]
    # blocking: spread the scene's cast across the floor (creatures at the edge)
    people = [c for c in ids if cast[c]["kind"] != "creature"]; crea = [c for c in ids if cast[c]["kind"] == "creature"]
    span = {1: [960], 2: [700, 1220], 3: [520, 960, 1400], 4: [420, 780, 1140, 1500]}[max(1, min(4, len(people)))]
    block = {c: span[i] for i, c in enumerate(people)}
    for i, c in enumerate(crea): block[c] = 260 + i * 140
    if sets[sc["set"]].get("device"): block = {c: x - 140 for c, x in block.items()}
    present = {c: True for c in ids}
    for b in sc["beats"]:
        if b.get("type") == "action" and b.get("act") in ("enter_l", "enter_r"): present[b["who"]] = False
    scene = {"id": sc["id"], "set": sc["set"], "t0": round(st0, 3), "cast": ids, "block": block, "start_present": present, "chapter": sc.get("chapter", "")}
    music.append({"cue": sc.get("music", "none"), "t0": round(st0, 3), "scene": sc["id"]})
    last_speaker, other = None, None
    line_count = 0
    for bi, b in enumerate(sc["beats"]):
        typ = b["type"]; bb = dict(b); bb["scene"] = sc["id"]
        if typ == "line":
            lid = b["lid"] if "lid" in b else None
            n += 1; lid = f"L{n:03d}"; d = DUR[lid]
            gap = 0 if last_speaker is None else (GAP_SAME if last_speaker == b["who"] else GAP_SWITCH)
            t += gap; t0, t1 = t, t + d
            bb.update({"lid": lid, "t0": round(t0, 3), "t1": round(t1, 3)})
            lines.append({"lid": lid, "who": b["who"], "name": cast[b["who"]]["name"], "text": b["text"], "t0": round(t0, 3), "t1": round(t1, 3), "off": b.get("off", False), "emo": b.get("emo", "neutral")})
            # shot choice
            spk = b["who"]
            if b.get("off"): spk_vis = [c for c in ids if c != b["who"]][:1] or [spk]
            else: spk_vis = [spk]
            if last_speaker and last_speaker != spk and not b.get("off"): other = last_speaker
            if other is None: other = next((c for c in people if c != spk), None)
            shot = b.get("shot")
            if not shot:
                words = len(b["text"].split())
                if line_count == 0: shot = "two" if other else "cu"
                elif b.get("off"): shot = "cu"
                elif words > 16 or line_count % 5 == 4: shot = "two" if other else "wide"
                elif b.get("emo") in ("panic", "surprised", "sad", "tender") or words <= 6: shot = "cu"
                else: shot = "two" if (line_count % 2 == 0 and other) else "cu"
            on = b.get("on")
            if shot == "cu": on = [on] if isinstance(on, str) else (on or spk_vis)
            elif shot == "two": on = sorted({spk_vis[0], other or spk_vis[0]}, key=lambda c: block.get(c, 960))
            else: on = None
            add_shot(t0 - (gap if shots and shots[-1]["t1"] >= t0 - gap - .01 else 0), t1, shot, on, sc["id"])
            last_speaker = b["who"] if not b.get("off") else last_speaker
            line_count += 1; t = t1 + (.35 if b.get("emo") in ("panic", "surprised") else 0) + (.5 if b["text"].rstrip().endswith("?") and b.get("emo") != "panic" else 0)
        else:
            d = b.get("dur", DEFAULT_DUR.get(typ, 1.2)); t += .1 if beats else 0
            t0, t1 = t, t + d
            bb.update({"t0": round(t0, 3), "t1": round(t1, 3)})
            if typ in ("insert",): add_shot(t0, t1, "insert", None, sc["id"], {"prop": b.get("prop"), "label": b.get("label", "")})
            elif typ in ("title", "end"): add_shot(t0, t1, typ, None, sc["id"], {"text": b.get("text", "")})
            elif typ == "device": add_shot(t0, t1, "device", None, sc["id"])
            else:
                shot = b.get("shot") or ("cu" if b.get("who") and typ == "action" and b.get("act") not in ("enter_l", "enter_r", "exit_l", "exit_r") else "wide")
                on = b.get("on") or b.get("who")
                add_shot(t0, t1, shot, [on] if shot == "cu" and on else (sorted(ids, key=lambda c: block.get(c, 960)) if shot == "two" else None), sc["id"])
            if typ == "tag": tags.append({"t0": round(t0, 3), "t1": round(t1 + 1.2, 3), "text": b["text"]})
            if b.get("music"): music.append({"cue": b["music"], "t0": round(t0, 3), "scene": sc["id"]})
            if typ in ("insert",): last_speaker = None
            t = t1 + GAP_AFTER_ACT
        if b.get("sfx"): sfx.append({"t": round(bb["t0"] + (.05 if typ != "line" else 0), 3), "name": b["sfx"], "dur": round(bb["t1"] - bb["t0"], 3)})
        if typ == "device": sfx.append({"t": round(bb["t0"] + bb["t1"] - bb["t0"] - .55, 3), "name": "pop", "dur": .3})
        beats.append(bb)
    t += .55
    scene["t1"] = round(t, 3); scenes.append(scene)

dur = round(t + .4, 3)
if shots: shots[-1]["t1"] = dur
for i in range(len(music)): music[i]["t1"] = music[i + 1]["t0"] if i + 1 < len(music) else dur
# silent beats → music holes
holes = [[b["t0"], b["t1"]] for b in beats if b.get("silent")]
TL = {"id": SP["id"], "title": SP["title"], "style": SP["style"], "dur": dur, "cast": SP["cast"], "sets": SP["sets"], "scenes": scenes,
      "beats": beats, "lines": lines, "shots": shots, "music": music, "sfx": sfx, "tags": tags, "holes": holes}
json.dump(TL, open(f"{work}/timeline.json", "w"), indent=0)
spoken = sum(l["t1"] - l["t0"] for l in lines)
print(f"timeline: {dur:.1f} s ({dur/60:.2f} min), {len(scenes)} scenes, {len(lines)} lines ({spoken:.0f} s speech), {len(shots)} shots")
