# Face acting rules for the Blender (MPFB2) pipeline

In-house note, 2026-12-11. It combines our own tests with ideas from studioigor/3d-animator-skill (MIT, vendored in
`studio/vendor/3d-animator/`) and JCaraballo113/agent-skills (no licence: ideas only, written here in our own words, no
text copied).

## Lip sync: default is `lipsync.py`, Rhubarb is the fallback
- Run `studio/vendor/3d-animator/scripts/lipsync.py --manifest lines.json --out-dir face/` with `lang: vi`, a
  words file per line (faster-whisper word times, see `cine3d/blender/README.md`) and an English tag that sets the
  emotion (`[sadly]`, `[softly]`, `[sighs]`, `[gently]`, `[excited]`, `[whisper]`…; `--list-presets` shows them).
  Vietnamese G2P comes from espeak-ng (`apt install espeak-ng`).
- `render_film.py` adds only the `jaw*` and `mouth*` curves over the acting layer (line field `"face"`).
  Use `gain` 0.6 for quiet dialogue and 0.8–1.0 for shouting. Full gain on MPFB's jawOpen looks like a yell.
- QA gate: `qa.md` must report every p/b/m closure ok (≥ 0.9 for ≥ 40 ms) and 0 jaw chatter.
- Rhubarb (`lips` field) remains supported: use it when espeak-ng is missing or for a language espeak-ng lacks.

## Eyes
- Blinks: 120–180 ms in total. About 17 a minute while listening, 25 a minute while speaking, and one on every cut of thought.
- Saccades: small jumps of 2–6°, 2–4 frames each, with a slight overshoot. The head joins only for shifts over ~15°.
- Thinking: the eyes leave the partner about 1 s before a line and come back on its key word.

## Head and body
- Nods of 1–1.5° on stressed syllables; never a nod on every word.
- Breathing and idle cycles are offset between characters, so two people never breathe in unison.
- Acting intensity by shot size: wides act with posture, mediums with hands, close-ups with the eyes.
  Use "extreme" at most once per film (from everything-ai-filmmaking, MIT).
