# Studio skill catalogue — load by job, never all at once

Last verified: 2026-12-12. Skills in `studio/skills/` are installed by default (8, see `SKILLS_REGISTRY.md`).
Skills in this folder are **on-demand**: not installed, so they cost **0 tokens** until a step needs one. Two ways to use one:

1. **Read in place** (preferred for one step): open only `studio/skills-ondemand/<name>/SKILL.md`, or only the reference
   section the step needs. Run its script; read the summary, not the source.
2. **Install a pack** for a run of jobs: `PACK=shorts|acting|sound sh studio/install_skills.sh` (never overwrites).
   Tools behind them: `sh studio/tools/install_ondemand.sh` (earshot venv, QA venv, espeak-ng).

Token cost ≈ chars/4 of the file you open. Scripts print a short summary: that is all an agent should read.

## By job (owner priorities, Dec 2026)

| Priority | Job | Use | Cost to agent | Status |
|---|---|---|---|---|
| Direction & writing | Beats, comedy timing, shot list, blocking | `cinematic-director` (installed) → `references/genre-playbooks.md` (comedy / vertical only) | 8 k + 1 section | EXISTING |
| Direction & writing | Acting notes per beat: verbs not adjectives, restraint, held reactions | `performance-direction/SKILL.md` | 1.2 k | **PASS** |
| 3D look | 5 looks + OPUSCAR cine looks | `cine3d/` presets (`look`, `cine`) | 0 (JSON) | EXISTING |
| Character, set, acting | Character sheet / continuity | `creator-character-designer`, `director_lint.py` | – | EXISTING |
| Character, set, acting | Face: measured lip-sync (Vietnamese via espeak-ng), blinks, emotion layer, QA | `cine3d/tools/face.py` (wraps `3d-animator/scripts/lipsync.py`) | ~0.3 k (summary) | **PASS** |
| Character, set, acting | Body acting, mocap retarget, rigs (Blender path only) | `3d-animator/SKILL.md` → one reference (`performance.md`, `facial-animation.md`, `qa.md`) | 2.5 k + section | PASS (doc), mocap not used yet |
| Camera, light, material | Camera grammar, lighting | `cinematic-director` `references/cinematic-language.md` / `lighting-and-color.md` | 1 section | EXISTING |
| SFX & music | Real foley / film SFX (footsteps on any ground, cloth, animals, impacts, beds) | `film.json` `"es:<words>"` or `"es:sound=<id>"`, `sfx_map`; ids: `earshot sounds --json` | 0 (CLI) | **PASS** |
| SFX & music | Music | ACE-Step cues (`music/cine3d`), ducking in `audio.py` | 0 | EXISTING |
| Pacing, hook, retention | Shorts drop-off risk: hook < 1 s, first-frame motion, dead stretches, shot length, loudness | `retention-oracle` → `retention.py analyze FILM.mp4 OUT --platform shorts` | ~0.4 k report | **PASS** |
| Pacing, hook, retention | Edit rhythm (1/f), metronomic runs, shot-length plan for a new film | `rhythm-architect` → `rhythm.py analyze|map` | ~0.4 k report | **PASS** |
| CPU render | Speed per look, scene-parallel jobs | `cine3d/docs/REPORT.md`, `--workers 2`, `--from/--to` | 0 | EXISTING |
| Art & tech QA | Delivery QA (probe, loudness, black/freeze/silence, sheet) | `studio/qa/film_qa.py` | ~0.3 k | EXISTING |
| Art & tech QA | Lip-sync QA (PP closures, jaw chatter, range) | `build/face/qa.md` from `face.py` | ~0.2 k | **PASS** |

## Do not load (and why)

| Item | Why |
|---|---|
| `earshot/SKILL.md` whole (48 KB ≈ 12 k tok) | the CLI answers in one line; open the SKILL only to write a new `build` recipe |
| `3d-animator/scripts/fetch_library.py --accept-noncommercial` | LAFAN1 / Bandai sets are non-commercial: never for YouTube |
| earshot `GEMINI_API_KEY` / MCP listen extras | optional paid listener: never set; base install is offline |
| Any `providers/*` skill from generative-media-skills | paid APIs |
| Blender skill packs | three.js Cine3D is the production engine; Blender Cycles is 69–187 s/frame (see registry "Evaluated") |
