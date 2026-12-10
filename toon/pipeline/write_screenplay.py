"""Write an episode screenplay with the Claude API from the Master Matrix row + SCREENPLAY_SPEC.md.

usage: python -m toon.pipeline.write_screenplay <ID> [<ID> ...]   (run from the repo root)
env:   ANTHROPIC_API_KEY or Workload Identity Federation (see ytstudio/writer.py), TOON_MODEL (default claude-sonnet-5-5)
Writes toon/episodes/<ID>/screenplay.json and toon/episodes/<ID>/writer.json (model, usage, validation report).
Skips IDs that already have a screenplay. One call per episode; at most one repair call when validation fails.
"""
import json, os, re, sys, time

HERE = os.path.dirname(os.path.abspath(__file__)); TOON = os.path.dirname(HERE); ROOT = os.path.dirname(TOON)
sys.path.insert(0, ROOT)

EMO = "neutral happy sad angry deadpan panic surprised smug confused tender".split()
ACTS = "point armsup shrug facepalm wave think cross hold wear sip brush stamp jitter sleep wake nod turn shake jump hop enter_l enter_r exit_l exit_r".split()
PROPS = "mug coffee soup horse box paper letter stamp toothbrush tie mint phone book plant toaster lamp burger cake gift key bag ball bottle laptop clock sign star heart rocket gadget camera umbrella flower pizza".split()
SFX = "blip boot squeak steps sting device slurp buzz brush horn stamp boing snore pop whoosh ding tick thump crash creak rumble heartbeat click".split()
SETS = ("livingroom bedroom kitchen bathroom street rooftop bus office lab spaceship park cafe store alien classroom space diner moon mars desert "
        "ocean beach underwater sky arcade library museum train platform neoncity suburb stage countryside garage saturn").split()
BODIES = "donut umbrella shoe sandwich hat cloud clock ghost cat dog mouse moon fridge tv radio teapot star blob".split()
CUES = "theme comedy tension calm chase sad weird finale none".split()
VOICES = ("af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir "
          "am_liam am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis").split()
STYLE_NOTES = {
    "scifi-toon": "Sci-Fi Sitcom Toon: pastel retro-future sitcom; robots, gadgets, aliens, deadpan timing, domestic chaos with sci-fi stakes.",
    "rubber-hose": "1930s Rubber Hose Cartoon: monochrome film print, everything is alive and bouncy; heroes are living objects or animals "
                   "(kind object) with pie-cut eyes and white gloves; vaudeville gags, chases, musical rhythm, simple big emotions. "
                   "Give most characters fx 'vintage' for a 1930s recording feel. Humans, if any, are side characters.",
    "midcentury-toon": "1950s Mid-century Cartoon: flat graphic design, optimistic 'world of tomorrow' tone; often framed as a cheerful "
                       "instructional or newsreel film with a NARRATOR character (human, offscreen lines use \"off\": true) whose confident "
                       "instructions are contradicted by what happens. Warm, witty, satirical but kind.",
    "cel-anime-80s": "80s Cel Anime: cinematic, atmospheric, sincere; neon cities, trains, deserts, skies, machines; mystery or adventure "
                     "with wonder and melancholy rather than gags; quieter pacing with meaningful pauses, tags for place/time; every human "
                     "uses build 'tall' and an eye colour (pal.eye). Humour is light; emotion and mystery lead.",
}


def matrix_row(eid):
    return next(r for r in json.load(open(os.path.join(TOON, "matrix.json"))) if r["ID"] == eid)


def validate(S, row):
    err, warn = [], []
    cast = {c.get("id"): c for c in S.get("cast", [])}; sets = {s.get("id"): s for s in S.get("sets", [])}
    if S.get("style") != row["Preset slug"]: err.append(f"style must be {row['Preset slug']}")
    if not 3 <= len(cast) <= 7: err.append(f"cast size {len(cast)} (3-7)")
    voices = [c.get("voice") for c in cast.values() if c.get("kind") != "creature"]
    for cid, c in cast.items():
        if c.get("kind") not in ("human", "robot", "object", "creature"): err.append(f"{cid}: bad kind {c.get('kind')}")
        if c.get("kind") != "creature" and c.get("voice") not in VOICES: err.append(f"{cid}: bad voice {c.get('voice')}")
        if c.get("kind") == "object" and c.get("body") not in BODIES: err.append(f"{cid}: bad body {c.get('body')}")
        if not isinstance(c.get("pal"), dict): err.append(f"{cid}: pal must be an object")
    if len(set(voices)) < len(voices): warn.append("duplicate voices")
    for s in sets.values():
        if s.get("type") not in SETS: err.append(f"set {s.get('id')}: bad type {s.get('type')}")
        if not (isinstance(s.get("pal"), list) and len(s["pal"]) == 4): err.append(f"set {s.get('id')}: pal must be 4 hex colours")
    words = lines = other = titles = ends = 0
    for sc in S.get("scenes", []):
        if sc.get("set") not in sets: err.append(f"{sc.get('id')}: unknown set {sc.get('set')}")
        if sc.get("music", "none") not in CUES: err.append(f"{sc.get('id')}: bad music {sc.get('music')}")
        on_stage = [c for c in sc.get("cast", []) if c in cast and cast[c]["kind"] != "creature"]
        if len(on_stage) > 4: err.append(f"{sc.get('id')}: more than 4 characters on stage")
        for c in sc.get("cast", []):
            if c not in cast: err.append(f"{sc.get('id')}: cast id {c} unknown")
        for b in sc.get("beats", []):
            ty = b.get("type")
            for k in ("who", "on"):
                if b.get(k) and b[k] not in sc.get("cast", []) and not (k == "who" and b.get("off") and b[k] in cast):
                    err.append(f"{sc.get('id')}: {k} {b[k]} not in scene cast (use \"off\": true for an offstage voice)")
            if ty == "line":
                lines += 1; words += len(str(b.get("text", "")).split())
                if b.get("emo", "neutral") not in EMO: b["emo"] = "neutral"
                if b.get("act") and b["act"] not in ACTS: b.pop("act")
                if b.get("who") in cast and cast[b["who"]]["kind"] == "creature": err.append(f"{sc.get('id')}: creature {b['who']} cannot speak")
            elif ty in ("action", "insert", "pause", "tag", "device"):
                other += 1
                if ty == "action" and b.get("act") not in ACTS: err.append(f"{sc.get('id')}: bad act {b.get('act')}")
                if b.get("prop") and b["prop"] not in PROPS: b.pop("prop")
                if ty == "device" and b.get("out") not in PROPS: err.append(f"{sc.get('id')}: device out must be a prop")
                if ty == "device" and not sets.get(sc.get("set"), {}).get("device"): err.append(f"{sc.get('id')}: device beat in a set without device")
            elif ty == "title": titles += 1
            elif ty == "end": ends += 1
            else: err.append(f"{sc.get('id')}: unknown beat type {ty}")
            if b.get("sfx") and b["sfx"] not in SFX: b.pop("sfx")
            if b.get("music") and b["music"] not in CUES: b.pop("music")
    if titles != 1: err.append(f"need exactly one title beat (found {titles})")
    if ends != 1: err.append(f"need exactly one end beat (found {ends})")
    if words < 1400: err.append(f"dialogue too short: {words} words (need 1550-1750)")
    if words > 1900: err.append(f"dialogue too long: {words} words (need 1550-1750; the film must stay under 15 minutes)")
    if other < 15: warn.append(f"only {other} non-dialogue beats")
    return err, warn, {"words": words, "lines": lines, "other_beats": other, "scenes": len(S.get("scenes", []))}


def extract_json(text):
    m = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.S)
    s = m.group(1) if m else text[text.find("{"): text.rfind("}") + 1]
    return json.loads(s)


def call(client, model, system, messages):
    with client.messages.stream(model=model, max_tokens=48000, system=system, messages=messages,
                                thinking={"type": "adaptive"}, output_config={"effort": "medium"}) as st:
        msg = st.get_final_message()
    if msg.stop_reason == "refusal": raise RuntimeError("model refused")
    text = "".join(b.text for b in msg.content if b.type == "text")
    return text, msg


def write(eid, client, model):
    out_dir = os.path.join(TOON, "episodes", eid); path = os.path.join(out_dir, "screenplay.json")
    if os.path.exists(path): print(f"{eid}: screenplay exists, skip"); return True
    row = matrix_row(eid); spec = open(os.path.join(HERE, "SCREENPLAY_SPEC.md")).read()
    example = open(os.path.join(TOON, "episodes", "SF-01", "screenplay.json")).read()
    # spec + example are identical for every episode: cache them (episodes are written back to back in one job)
    system = [{"type": "text", "text": "You are the head writer of an original animated anthology channel. You write complete, funny, heartfelt, "
               "production-ready screenplays in a strict JSON format that a code-driven animation engine renders directly. "
               "Everything you write is original. Output only the JSON object inside one ```json block."},
              {"type": "text", "text": f"# Format specification\n{spec}\n\n# Example of a finished screenplay in this format "
               f"(style scifi-toon, 1,470 words = 11.4 min; yours should be slightly longer)\n```json\n{example}\n```",
               "cache_control": {"type": "ephemeral"}}]
    brief = {k: row[k] for k in ("ID", "Phong cách", "Preset slug", "English title", "Primary keyword", "Secondary keywords", "Audience",
                                 "Story engine", "Open logline", "Thumbnail concept")}
    user = (f"# Your episode\n{json.dumps(brief, ensure_ascii=False, indent=1)}\n\nStyle direction: {STYLE_NOTES[row['Preset slug']]}\n\n"
            f"Write the complete screenplay for {eid} now: id \"{eid}\", style \"{row['Preset slug']}\", title exactly \"{row['English title']}\". "
            "Invent new characters, locations and jokes (do not reuse the example's characters). Hit 1,550–1,750 words of dialogue.")
    usage = []
    messages = [{"role": "user", "content": user}]
    text, msg = call(client, model, system, messages); usage.append(msg.usage.model_dump() if hasattr(msg.usage, "model_dump") else str(msg.usage))
    try: S = extract_json(text); err, warn, stats = validate(S, row)
    except Exception as e: S, err, warn, stats = None, [f"JSON parse error: {e}"], [], {}
    if err:
        print(f"{eid}: repair round ({len(err)} problems): {err[:6]}")
        messages += [{"role": "assistant", "content": msg.content},
                     {"role": "user", "content": "Fix these problems and return the complete corrected screenplay JSON (all scenes, in one ```json block):\n- " + "\n- ".join(err[:40])}]
        text, msg = call(client, model, system, messages); usage.append(msg.usage.model_dump() if hasattr(msg.usage, "model_dump") else str(msg.usage))
        try: S = extract_json(text); err, warn, stats = validate(S, row)
        except Exception as e: S, err = None, [f"JSON parse error after repair: {e}"]
    os.makedirs(out_dir, exist_ok=True)
    rep = {"id": eid, "model": model, "usage": usage, "errors": err, "warnings": warn, "stats": stats, "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    json.dump(rep, open(os.path.join(out_dir, "writer.json"), "w"), indent=1)
    if err or S is None:
        if S is not None: json.dump(S, open(os.path.join(out_dir, "screenplay.rejected.json"), "w"), ensure_ascii=False, indent=1)
        print(f"{eid}: FAILED validation: {err[:8]}"); return False
    S["id"], S["style"], S["title"] = eid, row["Preset slug"], row["English title"]
    json.dump(S, open(path, "w"), ensure_ascii=False, indent=1)
    print(f"{eid}: ok {stats}"); return True


def main():
    import anthropic
    from ytstudio.writer import prepare_credentials
    prepare_credentials(); client = anthropic.Anthropic()
    model = os.environ.get("TOON_MODEL") or "claude-sonnet-5-5"
    def one(e):
        try: return write(e, client, model)
        except Exception as ex:  # keep going with the other episodes; leave a trace the session can read from git
            d = os.path.join(TOON, "episodes", e); os.makedirs(d, exist_ok=True)
            json.dump({"id": e, "model": model, "errors": [f"{type(ex).__name__}: {str(ex)[:400]}"],
                       "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}, open(os.path.join(d, "writer.json"), "w"), indent=1)
            print(f"{e}: ERROR {type(ex).__name__}: {str(ex)[:400]}"); return False
    ids = sys.argv[1:]
    if not ids: sys.exit(0)
    first = one(ids[0])  # first call writes the prompt cache; the rest read it
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(int(os.environ.get("TOON_WRITE_PAR", "4"))) as ex: rest = list(ex.map(one, ids[1:]))
    sys.exit(0 if first and all(rest) else 1)


if __name__ == "__main__":
    main()
