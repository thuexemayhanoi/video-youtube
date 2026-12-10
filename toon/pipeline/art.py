"""Generated art for the panel styles (manga-panels, comic-history): plan → generate → print.

  python art.py plan <screenplay.json> <workdir>     writes <workdir>/art/job.json for toon/imggen/sdgen.py (--job)
  python art.py prep <screenplay.json> <workdir>     prints <workdir>/art/gen/*.png into display-ready art + manifest.json

One film needs: per character a full-body reference (green screen) and five head-and-shoulder busts made FROM that
reference (neutral, happy, angry, surprised, sad) so the face stays the same; one background per set; one close-up per
insert prop; one cover (key art). About 6 × cast + sets + inserts + 1 ≈ 40 images.
Images already in art/gen are never regenerated (the job only lists missing ones), so a re-run resumes.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); TOON = os.path.dirname(HERE)
PY = sys.executable
GREEN = " Background: flat solid pure green (#00FF00) chroma-key colour filling the whole image, completely empty, no floor, no cast shadow."
STYLE = {
    "manga-panels": {
        "mode": "manga",
        "suffix": (" Art style: black-and-white Japanese manga drawing inked with a G-pen nib; crisp tapering lines, a heavy outer contour and thin"
                   " inner lines, solid black in hair and deep shadows, fine parallel hatching for form; mid-tones are flat light-grey areas"
                   " (no gradients, no airbrush, no painterly shading). No colour except where stated. No text, no letters, no sound effects,"
                   " no speech balloons, no panel borders, no signature, no watermark. An original character that does not resemble any"
                   " existing anime or manga character."),
        "set": " A wide manga background panel, no people, deep perspective, fills the frame edge to edge.",
    },
    "comic-history": {
        "mode": "comic",
        "suffix": (" Art style: a cut-paper puppet for a comic history cartoon; the figure looks cut from thick card, flat printed colours with"
                   " a faint paper texture and a slightly paler rim inside each colour area like an old printing plate, bold warm near-black"
                   " ink outlines, an oversized round head with a simple friendly cartoon face, brass split-pin joints visible at the shoulders"
                   " and elbows. Original character. No text, no letters, no numbers, no logos, no signature, no watermark."),
        "set": (" A storybook background printed on cream paper like a nineteenth-century engraved print: flat printed colours, engraved hatching"
                " lines, ink outlines, no people, no text or lettering anywhere, fills the frame edge to edge."),
    },
}
BUSTS = {"neutral": "a calm neutral expression", "happy": "a big happy grin, eyes bright", "angry": "an angry scowl, eyebrows down, teeth clenched",
         "surprised": "shocked and surprised, eyes wide, mouth open, a sweat drop", "sad": "a sad expression, eyes downcast, mouth turned down"}


def spot(c, mode):
    return f" {c['spot'][0].upper() + c['spot'][1:]} is painted FLAT PURE RED (#FF0000); everything else is black ink on white paper." if mode == "manga" and c.get("spot") else ""


def plan(S, wd):
    st = STYLE[S["style"]]; mode = st["mode"]; gen = os.path.join(wd, "art", "gen"); os.makedirs(gen, exist_ok=True)
    tasks = []
    have = lambda n: os.path.exists(os.path.join(gen, n + ".png"))
    for i, c in enumerate(S["cast"]):
        cid, look = c["id"], c["look"].rstrip(". ")
        seed = 100 + i * 17
        if not have(f"{cid}_body"):
            tasks.append({"name": f"{cid}_body", "w": 576, "h": 1024, "seed": seed,
                          "prompt": f"Character reference sheet, one figure only: {look}. Full body from head to shoes, standing in a relaxed three-quarter pose, arms at the sides, whole figure inside the frame with space around it.{spot(c, mode)}{GREEN}{st['suffix']}"})
        emos = ["neutral", "happy", "surprised"] if c.get("kind") == "creature" else list(BUSTS)
        for e in emos:
            if not have(f"{cid}_{e}"):
                tasks.append({"name": f"{cid}_{e}", "w": 768, "h": 768, "seed": seed + 1 + emos.index(e), "ref": [f"{cid}_body" if not have(f"{cid}_body") else os.path.join(gen, f"{cid}_body.png")],
                              "prompt": f"The same character as in the reference image (same face, same hair, same clothes and colours): {look}. Head and shoulders portrait, three-quarter view, {BUSTS[e]}, the figure cut off at mid-chest by the bottom edge of the image.{spot(c, mode)}{GREEN}{st['suffix']}"})
    for j, s in enumerate(S["sets"]):
        if not have(f"set_{s['id']}"):
            tasks.append({"name": f"set_{s['id']}", "w": 1024, "h": 576, "seed": 300 + j * 7, "prompt": f"{s['look'].rstrip('. ')}.{st['set']}{st['suffix'].split(' Original character')[0].split(' An original character')[0]}"})
    seen = set()
    for sc in S["scenes"]:
        for b in sc["beats"]:
            if b.get("type") == "insert":
                key = b.get("prop") or b.get("label", "")
                if key in seen: continue
                seen.add(key)
                if not have(f"ins_{len(seen)}"):
                    desc = b.get("look") or f"a {key}"
                    tasks.append({"name": f"ins_{len(seen)}", "w": 1024, "h": 576, "seed": 500 + len(seen), "key": key,
                                  "prompt": f"Close-up insert panel of {desc.rstrip('. ')}, centred, filling most of the frame, simple background.{st['suffix'].split(' Original character')[0].split(' An original character')[0]}"})
    if not have("cover"):
        lead = [c for c in S["cast"] if c.get("kind") != "creature"][:2]
        tasks.append({"name": "cover", "w": 1024, "h": 576, "seed": 777, "ref": [os.path.join(gen, f"{c['id']}_body.png") if have(f"{c['id']}_body") else f"{c['id']}_body" for c in lead],
                      "prompt": f"Key art for the story '{S['title']}': {' and '.join(c['look'].split(',')[0] for c in lead)} (the same characters as in the reference images) in {S['sets'][0]['look'].split(',')[0]}, dynamic composition, the characters in the lower two thirds, open space at the top.{st['suffix']}"})
    # order: every body first (busts and cover reference them), then busts, sets, inserts, cover
    tasks.sort(key=lambda t: (0 if t["name"].endswith("_body") else 2 if t["name"].startswith(("set_", "ins_")) else 3 if t["name"] == "cover" else 1))
    ins_map = {t["key"]: t["name"] for t in tasks if "key" in t}
    old = os.path.join(wd, "art", "ins_map.json")
    if os.path.exists(old): ins_map = {**json.load(open(old)), **ins_map}
    json.dump(ins_map, open(old, "w"))
    for t in tasks: t.pop("key", None)
    json.dump({"steps": 4, "tasks": tasks}, open(os.path.join(wd, "art", "job.json"), "w"), indent=1)
    print(f"art plan: {len(tasks)} images to generate ({S['style']})")
    return len(tasks)


def prep(S, wd):
    import numpy as np
    from PIL import Image
    st = STYLE[S["style"]]; mode = st["mode"]; art = os.path.join(wd, "art"); gen = os.path.join(art, "gen")
    jobs, man = [], {"style": S["style"], "sets": {}, "figs": {}, "ins": {}}
    def add(src, dst, w, key, cell=7):
        if os.path.exists(os.path.join(gen, src)): jobs.append({"mode": mode, "in": os.path.join(gen, src), "out": os.path.join(art, dst), "w": w, "key": key, "cell": cell}); return True
        return False
    for c in S["cast"]:
        cid = c["id"]; f = {"bust": {}}
        if add(f"{cid}_body.png", f"{cid}_body.png", 864, True, 6): f["body"] = {"file": f"{cid}_body.png"}
        for e in BUSTS:
            if add(f"{cid}_{e}.png", f"{cid}_{e}.png", 1080, True, 7): f["bust"][e] = {"file": f"{cid}_{e}.png"}
        man["figs"][cid] = f
    for s in S["sets"]:
        if add(f"set_{s['id']}.png", f"set_{s['id']}.png", 1920 if mode == "manga" else 1920, False, 8): man["sets"][s["id"]] = {"file": f"set_{s['id']}.png"}
    ins_map = json.load(open(os.path.join(art, "ins_map.json"))) if os.path.exists(os.path.join(art, "ins_map.json")) else {}
    for key, name in ins_map.items():
        if add(f"{name}.png", f"{name}.png", 1920, False, 8): man["ins"][key] = {"file": f"{name}.png"}
    if add("cover.png", "cover.png", 1920, False, 8): man["cover"] = {"file": "cover.png"}
    mf = os.path.join(art, "prep_jobs.json"); json.dump(jobs, open(mf, "w"))
    subprocess.run([PY, os.path.join(TOON, "engine", "panels", "prep.py"), "batch", mf], check=True)
    # measure figures: alpha bbox and head point (top-centre of the silhouette)
    for cid, f in man["figs"].items():
        for a in [f.get("body")] + list(f["bust"].values()):
            if not a: continue
            im = np.asarray(Image.open(os.path.join(art, a["file"])))
            al = im[..., 3] > 128 if im.shape[-1] == 4 else np.ones(im.shape[:2], bool)
            ys, xs = np.where(al)
            if not len(ys): continue
            x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
            hy = y0 + int((y1 - y0) * (.1 if a is f.get("body") else .3))
            row = np.where(al[min(hy, al.shape[0] - 1)])[0]
            a.update({"bbox": [x0, y0, x1, y1], "head": [int(row.mean()) if len(row) else (x0 + x1) // 2, hy]})
    missing = [c["id"] for c in S["cast"] if not man["figs"][c["id"]].get("body")] + [s["id"] for s in S["sets"] if s["id"] not in man["sets"]]
    json.dump(man, open(os.path.join(art, "manifest.json"), "w"), indent=1)
    print(f"art prep: {len(jobs)} images printed ({mode}); missing: {missing or 'none'}")
    return 0 if not missing else 2


if __name__ == "__main__":
    cmd, sp, wd = sys.argv[1:4]; S = json.load(open(sp))
    sys.exit(0 if cmd == "plan" and plan(S, wd) >= 0 else prep(S, wd) if cmd == "prep" else 1)
