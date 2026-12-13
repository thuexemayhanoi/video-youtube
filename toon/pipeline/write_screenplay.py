"""Write an episode screenplay with the Claude API from the Master Matrix row + SCREENPLAY_SPEC.md.

usage: python -m toon.pipeline.write_screenplay <ID> [<ID> ...]          write new screenplays (run from the repo root)
       python -m toon.pipeline.write_screenplay --fit <ID> <seconds>     lengthen/shorten an existing screenplay to ~12.5 min
env:   ANTHROPIC_API_KEY or Workload Identity Federation (see ytstudio/writer.py), TOON_MODEL (default claude-opus-5-5, effort high),
       TOON_EPISODES (screenplay root, default toon/episodes; CI points it outside the public repo tree)
Writes <root>/<ID>/screenplay.json and <root>/<ID>/writer.json (model, token usage per call, validation report).
Skips IDs that already have a screenplay. One call per episode; at most one repair call when validation fails.
Nothing printed contains screenplay text (CI logs of the public repo are public).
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
    "comic-history": "Comic History Cartoon: a FICTIONAL kingdom/era told like a comic-page history explainer; the people are cut-paper puppets "
                     "on printed storybook backgrounds. Slapstick squabbles over absurd laws, rulers and inventions, with one serious, quieter "
                     "scene before the ending. Use tags as pasted year/place slips (\"YEAR 1312 · THE KINGDOM OF ...\"); never present it as real "
                     "history and never use real people, real countries or real events.",
    "manga-panels": "Manga Panels: a black-and-white manga told panel by panel; mystery/drama with sharp reveals, inner-voice lines "
                    "(\"off\": true for narration or thoughts of the lead), cliffhanger scene buttons, quiet held beats after big hits. "
                    "Exactly one cast member has a `spot` item printed in the one red spot colour (e.g. \"her scarf\").",
}
PANEL = ("comic-history", "manga-panels")
PANEL_RULES = (
    "\n\nPANEL-STYLE RULES (this episode is drawn by an image generator, not the vector engine, so the format differs):\n"
    "- Every cast member needs \"look\": one sentence the illustrator will draw from, 25-45 words: age, build, face, hair, clothes and ONE signature "
    "item, e.g. \"a plump middle-aged king with a curly red beard, an oversized wobbly gold crown, a purple robe with white fur trim, always "
    "holding a small coin jar\". Keep looks visually distinct (different silhouettes, hair, clothes). kind: human|object|creature (animals are creature or object). "
    "\"pal\" may be omitted; \"body\", \"head\", \"hair\", \"extra\" are not used.\n"
    "- Every set needs \"look\": one sentence describing the place to draw as an empty background (no people), 20-40 words. \"type\" is free text, \"pal\" may be omitted. "
    "Use 4-6 sets.\n- No device beats. Insert beats name any prop and add \"look\": what the close-up shows (an object, a document, a map), "
    "and a short \"label\". Keep the number of different insert props to 8 or fewer.\n"
    "- Max 5 cast members (fewer drawings, stronger identities).")


def matrix_row(eid):
    return next(r for r in json.load(open(os.path.join(TOON, "matrix.json"))) if r["ID"] == eid)


def validate(S, row):
    err, warn = [], []
    cast = {c.get("id"): c for c in S.get("cast", [])}; sets = {s.get("id"): s for s in S.get("sets", [])}
    panel = row["Preset slug"] in PANEL
    if S.get("style") != row["Preset slug"]: err.append(f"style must be {row['Preset slug']}")
    if not 3 <= len(cast) <= (5 if panel else 7): err.append(f"cast size {len(cast)} (3-{5 if panel else 7})")
    voices = [c.get("voice") for c in cast.values() if c.get("kind") != "creature"]
    for cid, c in cast.items():
        if c.get("kind") not in ("human", "robot", "object", "creature"): err.append(f"{cid}: bad kind {c.get('kind')}")
        if c.get("kind") != "creature" and c.get("voice") not in VOICES: err.append(f"{cid}: bad voice {c.get('voice')}")
        if panel:
            if len(str(c.get("look", "")).split()) < 12: err.append(f"{cid}: needs a 25-45 word \"look\" description")
            c.setdefault("pal", {}); continue
        if c.get("kind") == "object" and c.get("body") not in BODIES: err.append(f"{cid}: bad body {c.get('body')}")
        if not isinstance(c.get("pal"), dict): err.append(f"{cid}: pal must be an object")
    if len(set(voices)) < len(voices): warn.append("duplicate voices")
    for s in sets.values():
        if panel:
            if len(str(s.get("look", "")).split()) < 10: err.append(f"set {s.get('id')}: needs a 20-40 word \"look\" description")
            s.setdefault("pal", ["#F1E8D2", "#BFAF8F", "#C8463A", "#2B2219"]); s.setdefault("type", "street"); continue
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
                if b.get("prop") and b["prop"] not in PROPS and not panel: b.pop("prop")
                if panel and ty == "device": err.append(f"{sc.get('id')}: no device beats in this style")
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
                                thinking={"type": "adaptive"}, output_config={"effort": "high"}) as st:
        msg = st.get_final_message()
    if msg.stop_reason == "refusal": raise RuntimeError("model refused")
    text = "".join(b.text for b in msg.content if b.type == "text")
    return text, msg


EPI = os.environ.get("TOON_EPISODES") or os.path.join(TOON, "episodes")
SYSTEM_INTRO = ("You are the head writer of an original animated anthology channel. You write complete, funny, heartfelt, "
                "production-ready screenplays in a strict JSON format that a code-driven animation engine renders directly. "
                "Everything you write is original. Output only the JSON object inside one ```json block.")


def system_blocks():
    # spec + example are identical for every episode and every job: cache them for an hour (parallel CI jobs share it)
    spec = open(os.path.join(HERE, "SCREENPLAY_SPEC.md")).read()
    example = open(os.path.join(HERE, "example_screenplay.json")).read()
    return [{"type": "text", "text": SYSTEM_INTRO},
            {"type": "text", "text": f"# Format specification\n{spec}\n\n# Example of a finished screenplay in this format "
             f"(an EXCERPT: 3 of the 11 scenes of a scifi-toon episode whose full 11 scenes ran 1,470 words = 11.4 min; yours is a complete episode, slightly longer)\n```json\n{example}\n```",
             "cache_control": {"type": "ephemeral", "ttl": "1h"}}]


def usage_of(msg):
    u = msg.usage
    return u.model_dump() if hasattr(u, "model_dump") else dict(u)


def finish(eid, row, S, err, warn, stats, usage, model, kind):
    out_dir = os.path.join(EPI, eid); os.makedirs(out_dir, exist_ok=True)
    rp = os.path.join(out_dir, "writer.json")
    prev = json.load(open(rp)) if os.path.exists(rp) else {}
    rep = {"id": eid, "model": model, "calls": prev.get("calls", []) + [{"kind": kind, "usage": u} for u in usage],
           "errors": err, "warnings": warn, "stats": stats, "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    json.dump(rep, open(rp, "w"), indent=1)
    if err or S is None:
        if S is not None: json.dump(S, open(os.path.join(out_dir, "screenplay.rejected.json"), "w"), ensure_ascii=False, indent=1)
        print(f"{eid}: {kind} FAILED validation: {[e[:80] for e in err[:8]]}"); return False
    S["id"], S["style"], S["title"] = eid, row["Preset slug"], row["English title"]
    json.dump(S, open(os.path.join(out_dir, "screenplay.json"), "w"), ensure_ascii=False, indent=1)
    print(f"{eid}: {kind} ok {stats}"); return True


def converse(eid, row, client, model, user, kind):
    system = system_blocks(); usage = []
    messages = [{"role": "user", "content": user}]
    text, msg = call(client, model, system, messages); usage.append(usage_of(msg))
    try: S = extract_json(text); err, warn, stats = validate(S, row)
    except Exception as e: S, err, warn, stats = None, [f"JSON parse error: {e}"], [], {}
    if err:
        print(f"{eid}: repair round ({len(err)} problems)")
        messages += [{"role": "assistant", "content": msg.content},
                     {"role": "user", "content": "Fix these problems and return the complete corrected screenplay JSON (all scenes, in one ```json block):\n- " + "\n- ".join(err[:40])}]
        text, msg = call(client, model, system, messages); usage.append(usage_of(msg))
        try: S = extract_json(text); err, warn, stats = validate(S, row)
        except Exception as e: S, err = None, [f"JSON parse error after repair: {e}"]
    return finish(eid, row, S, err, warn, stats, usage, model, kind)


def write(eid, client, model):
    if os.path.exists(os.path.join(EPI, eid, "screenplay.json")): print(f"{eid}: screenplay exists, skip"); return True
    row = matrix_row(eid)
    brief = {k: row[k] for k in ("ID", "Phong cách", "Preset slug", "English title", "Primary keyword", "Secondary keywords", "Audience",
                                 "Story engine", "Open logline", "Thumbnail concept")}
    user = (f"# Your episode\n{json.dumps(brief, ensure_ascii=False, indent=1)}\n\nStyle direction: {STYLE_NOTES[row['Preset slug']]}\n\n"
            f"Write the complete screenplay for {eid} now: id \"{eid}\", style \"{row['Preset slug']}\", title exactly \"{row['English title']}\". "
            "Invent new characters, locations and jokes (do not reuse the example's characters). Hit 1,550–1,750 words of dialogue."
            + (PANEL_RULES if row["Preset slug"] in PANEL else ""))
    return converse(eid, row, client, model, user, "write")


def fit(eid, seconds, client, model, target=750.0):
    """The rendered timeline is outside 10-15 min (or far from 12.5): ask for a revision with a word budget scaled by the measured rate."""
    row = matrix_row(eid); S = json.load(open(os.path.join(EPI, eid, "screenplay.json")))
    _, _, st = validate(json.loads(json.dumps(S)), row); words = st["words"]
    want = int(round(words * target / seconds / 10) * 10)
    how = "Lengthen it: deepen existing scenes and add at most one short new scene" if want > words else "Tighten it: trim weaker lines and jokes"
    user = (f"Here is screenplay {eid}. Rendered with our voices it runs {seconds:.0f} s ({words} words of dialogue); the film must run "
            f"{target:.0f} s (12.5 min, never under 10 or over 15 min). Revise it to about {want} words of dialogue. {how}; keep the story, "
            f"characters, title beat, ending and every format rule. Return the complete revised screenplay JSON.\n```json\n{json.dumps(S, ensure_ascii=False)}\n```")
    return converse(eid, row, client, model, user, f"fit {seconds:.0f}s->{want}w")


def client_and_model():
    import anthropic
    from ytstudio.writer import prepare_credentials
    prepare_credentials()
    return anthropic.Anthropic(), os.environ.get("TOON_MODEL") or "claude-opus-5-5"


def guarded(fn, eid, *a):
    try: return fn(eid, *a)
    except Exception as ex:  # keep going with the other episodes; leave a trace in writer.json
        d = os.path.join(EPI, eid); os.makedirs(d, exist_ok=True); rp = os.path.join(d, "writer.json")
        prev = json.load(open(rp)) if os.path.exists(rp) else {}
        prev.update({"id": eid, "errors": [f"{type(ex).__name__}: {str(ex)[:300]}"], "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())})
        json.dump(prev, open(rp, "w"), indent=1)
        print(f"{eid}: ERROR {type(ex).__name__}: {str(ex)[:300]}"); return False


def main():
    a = sys.argv[1:]
    if not a: sys.exit(0)
    client, model = client_and_model()
    if a[0] == "--fit":
        sys.exit(0 if guarded(fit, a[1], float(a[2]), client, model) else 1)
    first = guarded(write, a[0], client, model)  # first call writes the prompt cache; the rest read it
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(int(os.environ.get("TOON_WRITE_PAR", "4"))) as ex: rest = list(ex.map(lambda e: guarded(write, e, client, model), a[1:]))
    sys.exit(0 if first and all(rest) else 1)


if __name__ == "__main__":
    main()
