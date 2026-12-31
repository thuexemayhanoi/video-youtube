# Studio — instructions for coding agents (Codex, Claude Code, others)

Same rules as `studio/CLAUDE.md`; this file restates them tool-neutrally.

1. Start: read `studio/CHECKPOINT.md`, then the registry row of the tool you will use (`studio/SKILLS_REGISTRY.md`).
   For each step load only the files its row in `studio/CATALOG.md` names (vendored notes/scripts in `studio/vendor/`).
2. Install skills only with `sh studio/install_skills.sh [TARGET_DIR]` (Codex: `~/.codex/skills`;
   Claude Code: `~/.claude/skills`). It is pinned and never overwrites.
3. Pipelines (all CPU, 0 đ):
   - **2D toon** (`toon/`): script → VO → music → render → hook + thumbnail → QA → Drive/Matrix.
   - **3D** (`cine3d/`): `film.json` → `director_lint.py` → `tools/render.mjs` → `tools/audio.py vo|mix` → `film_qa.py`.
   - **3D realistic (upgrade path)** (`cine3d/blender/README.md`): MPFB2 character → Poly Haven set → VieNeu VO →
     `lipsync.py` face curves → `render_film.py --q preview` review → final Cycles CPU → `film_qa.py`. Slow (~20–35 s/frame):
     split by shot across machines.
   - **Science / whiteboard maths**: manim scene → `film_qa.py` (add VO with Kokoro/VieNeu + ffmpeg mux).
   - **Comic History / Manga panels**: Toon CH/MG styles (sd.cpp images) or Remotion panels after licence OK.
   - **Long films 8–30 min / series**: split into scenes of 30–90 s, render scenes in parallel jobs, concat,
     one continuity registry per series (`studio/continuity/<series>.json`).
4. Gates: `director_lint.py` exit ≠ 1 before render; `film_qa.py` exit ≠ 1 before delivery (exit 2 = eyeball).
5. Never commit secrets or private scripts; never call paid APIs; never publish to YouTube.
6. Report with: PASS / FAIL / BLOCKED and ĐÃ THỰC HIỆN / ĐÃ XÁC MINH / MỚI ĐỀ XUẤT / CHỜ DUYỆT.
7. American horror films (photoreal AI pictures, 1080p30, English dialogue) live in `horror_studio/` with their own rules:
   read `horror_studio/AGENTS.md`. That folder reuses `studio/skills/emotional-voice-acting`; do not move or rename it.
