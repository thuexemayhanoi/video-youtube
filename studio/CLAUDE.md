# Studio — rules for Claude Code sessions

Scope: the film-production studio in this repo (`toon/`, `cine3d/`, `studio/`). Read this file, then
`studio/CHECKPOINT.md`. Do **not** re-research tools: decisions live in `studio/SKILLS_REGISTRY.md`.

## Non-negotiables
- No paid API, no new paid service, no new account/secret without owner approval.
- Never commit keys, tokens, `.pem`, rclone config, or private scripts (`cine3d/films/` is gitignored).
- Never overwrite an installed skill; `studio/install_skills.sh` only adds missing ones.
- Never publish to YouTube. Keep the 6 Toon styles, finished scripts, music and the Matrix as they are.
- Test any new tool on a 30–60 s sample before a long film; one pilot film before batch use.

## Routing — load only the skill the step needs
| Step | Use | Do not load |
|---|---|---|
| Shot planning / blocking / repair of a scene | `cinematic-director` → its routing table, one reference section | the whole references tree |
| Series continuity (faces, colours, voices) | `studio/tools/director_lint.py --registry studio/continuity/<series>.json` | character-designer unless designing a new character |
| New character design | `creator-character-designer` | – |
| Whole-project orchestration audit | `creator-pipeline-supervisor` | – |
| 3D film (5 OPUSCAR looks; Shorts: `--w 1080 --h 1920`, `"lang": "vi"`) | `cine3d/` (README) | Blender (69–187 s/frame: too slow) |
| 2D toon films (6 styles) | `toon/` pipeline | – |
| Science / maths / diagrams / whiteboard-science | manim venv `/root/studio/manim-venv` | – |
| Comic-history panels, captions, data-driven titles | Remotion (`remotion-best-practices`) — licence CHỜ DUYỆT, until then Lemo/Cine3D titles | – |
| English VO | Kokoro (Lemo venv) · Vietnamese VO: `vieneu-tts` | paid TTS |
| Music | ACE-Step (local) | – |
| QA before delivery | `python3 studio/qa/film_qa.py FILM.mp4` (exit 0/2/1) | LLM frame-by-frame review |
| Acting notes per beat (verbs, restraint, held reactions) | `studio/skills-ondemand/performance-direction/SKILL.md` (1.2 k tok) | – |
| Vietnamese lip-sync, blinks, emotion | `cine3d/tools/face.py film.json VIENEU_OUT` (summary only) | `3d-animator` SKILL unless rigging/mocap |
| Foley / SFX | `film.json` `es:<words>` / `es:sound=<id>` + `sfx_map` (earshot CLI) | `earshot/SKILL.md` (48 KB) |
| Shorts hook / drop-off check | `retention-oracle` script `retention.py analyze FILM.mp4 OUT --platform shorts` | – |
| Edit rhythm check / shot-length plan | `rhythm-architect` script `rhythm.py analyze|map` | – |
| Anything else in `studio/skills-ondemand/` | `CATALOG.md` → one file | installing all packs |

## Token & quota rules
- Scripts over reasoning: lint, QA, Matrix and checkpoint are scripts — run them, read the summary only.
- Reuse characters (`studio/continuity/`), sets (`cine3d/engine/sets.js`), music libraries and templates.
- One reference section per question; never `cat` a whole skill tree.
- Multi-agent only for independent long jobs; otherwise sequential.
- After each batch: update `studio/CHECKPOINT.md` (+ `python3 studio/tools/build_matrix.py`).
