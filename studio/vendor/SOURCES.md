# Vendored third-party material: sources, licences and changes

Copied on 2026-12-11 after reading each repository's LICENSE, README, SKILL.md and code, and scanning that code for
network calls, paid APIs, install hooks and GPU needs. Nothing here is installed as a Claude skill: these files are
loaded on demand through `studio/CATALOG.md`, so they cost no context until a task needs them.
Every folder keeps the upstream `LICENSE` file. MIT and Apache-2.0 both allow commercial use, copying and modification.

| Folder | Upstream @ commit | Licence | Taken | Changed |
|---|---|---|---|---|
| `3d-animator/` | studioigor/3d-animator-skill @ 16919e10 | MIT | `scripts/lipsync.py`, `scripts/mesh_gate.py`, `references/facial-animation.md`, `performance.md`, `qa.md` | none. Not taken: `fetch_library.py` (writes into Blender config, downloads mocap sets that include CC BY-NC data) |
| `el4cteo-blender/` | EL4CTEO/blender-skills @ 6a3a46fe | MIT | skills `blender-asset-qa`, `blender-facial-shapekeys`, `blender-rendering`, `blender-time-of-day`, `blender-animation`, `blender-core/references/api-changes-5x.md` | none. Not taken: `install/install.sh` and the npx installer (they write into `~/.claude/skills`), game-export skills |
| `animation-principles/` | DisturbedMediaGroup/claude-animation-skill @ f7db48fb | MIT | `motion-principles.md`, `blender-fcurves.md`, `camera-moves.md` | none. Not taken: `anim_lib.py` (uses `action.fcurves`, removed in Blender 5) |
| `lighting-presets/` | MartinRapcan/blender-claude-skill @ ae55304c | MIT | `lighting_presets.py`, `gotchas.md` | none |
| `edit-qa/` | qiyascc/ai-skills @ 828c376 | MIT | `retention.py` (retention-oracle), `rhythm.py` (rhythm-architect) + their SKILL.md | `retention.py`: added `--max-shot` (upstream fixed 2.5 s is an ad norm; story/comedy use 6). Not taken: `trading-desk` (live broker API) and the ad skills |
| `sound-design/` | Leonxlnx/earshot @ 7a7f7c5c | MIT (sounds made are free for commercial use; source recordings CC0) | `sound-design.md` | none. The tool itself is pip-installed, pinned, in `~/.cine3d/earshot-venv` |
| `film-craft/` | MRCalderon3D/everything-ai-filmmaking @ b1901fb | MIT | `performance-direction.md`, `render-budgeting.md`, `sound-effects-rules.md`, `checks.py` (foot-slide check) | none. Not taken: its `.claude/settings.json` hooks, paid-provider adapters |
| `screenwriting/` | 62656456/ai-film-skills @ 5fda574 | Apache-2.0 (`COMMERCIAL_USE.md` upstream confirms) | `screenplay-writing-core.md`, `control-contracts.md` | none. Not taken: `semantic_review.py` (posts to a paid API), `install_skill.py` |

Repos read and **not** copied (full reasons in `studio/SKILLS_REGISTRY.md`): RobLe3/cc-blender-skill, mromidev/claude-blender-skills,
Griff2325/cartoon-motion, JCaraballo113/agent-skills (no licence), arjun988/blender-skills, Evan1108-Coder/blender-cinematic-modeling-skill,
calesthio/generative-media-skills, UnderleveledBuilder/awesome-short-drama-skills.
