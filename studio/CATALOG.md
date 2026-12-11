# Studio catalog: load only what the current step needs

Rule: open **one** row's files for the step you are on, read the section you need, and close it. Do not load a whole
folder or a whole skill tree. Vendored material (`studio/vendor/`) is not installed as skills, so it costs nothing until a
row names it. Licences and upstream commits: `studio/vendor/SOURCES.md`.

| Step | Load | Run (0 tokens) |
|---|---|---|
| **Script / screenplay** | `vendor/screenwriting/screenplay-writing-core.md` (alternative test, scene chain, dialogue as behaviour) | – |
| **Comedy / folk joke / Short hook** | `notes/comedy-timing.md` | `vendor/edit-qa/retention.py analyze … --max-shot 6` |
| **Short-drama beats** (hook, information gap, cliffhanger) | `vendor/screenwriting/control-contracts.md` | – |
| **Shot plan, blocking, camera, light & colour** | skill `cinematic-director` → its routing table → one reference section | `studio/tools/director_lint.py` |
| **Acting direction** (body, intensity by shot size) | `vendor/film-craft/performance-direction.md` | – |
| **Face acting & lip sync (Blender)** | `notes/face-acting.md`; deep detail: `vendor/3d-animator/references/facial-animation.md` §9–14 | `vendor/3d-animator/scripts/lipsync.py --manifest …` |
| **Motion timing** (overshoot, settle, floaty fixes) | `vendor/animation-principles/motion-principles.md` §2–3, `blender-fcurves.md` §8 | – |
| **New character (MPFB2)** | `cine3d/blender/README.md`; design: skill `creator-character-designer` | `cine3d/blender/build_character.py` |
| **Shape-key / mesh checks** | `vendor/el4cteo-blender/skills/blender-facial-shapekeys/SKILL.md` | `vendor/3d-animator/scripts/mesh_gate.py`, `vendor/el4cteo-blender/skills/blender-facial-shapekeys/scripts/shapekeys.py --report` |
| **Set dressing & asset QA** | `vendor/el4cteo-blender/skills/blender-asset-qa/SKILL.md` | its `scripts/qa_check.py` |
| **Lighting a set** | `vendor/el4cteo-blender/skills/blender-time-of-day/references/light-values.md`; presets: `vendor/lighting-presets/lighting_presets.py` | – |
| **Cycles CPU render settings & budget** | `cine3d/blender/README.md` (measured), `vendor/film-craft/render-budgeting.md` | `render_film.py --bench cfgs.json --at t` |
| **bpy 5.x API breakage** | `vendor/el4cteo-blender/skills/blender-core/references/api-changes-5x.md`, `vendor/lighting-presets/gotchas.md` | – |
| **Sound effects** | `vendor/sound-design/sound-design.md` (sync windows, layering), `vendor/film-craft/sound-effects-rules.md` | `~/.cine3d/earshot-venv/bin/earshot make --sound <name>` |
| **Vietnamese / English voice** | skill `vieneu-tts`; Kokoro for English | `vtts synth …` |
| **Music** | ACE-Step (local) libraries in `cine3d/music/`, `toon/music/` | – |
| **Edit rhythm** | `vendor/edit-qa/rhythm-architect.SKILL.md` | `vendor/edit-qa/rhythm.py` |
| **Technical QA before delivery** | – | `studio/qa/film_qa.py FILM.mp4` (exit 0/2/1) |
| **Retention QA (Shorts)** | `vendor/edit-qa/retention-oracle.SKILL.md` | `vendor/edit-qa/retention.py analyze FILM.mp4 OUT --platform shorts` |

Python environments: `retention.py`/`rhythm.py` → `/root/studio/edit-venv` (numpy, pillow, opencv-headless);
`lipsync.py` → any Python with numpy + scipy (Lemo venv) and espeak-ng; Blender scripts → `~/.cine3d/blender-venv`.
