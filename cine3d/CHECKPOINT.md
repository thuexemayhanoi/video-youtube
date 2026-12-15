# Cine3D checkpoint

Updated 2026-12-13 UTC (V2 rows at the end of the table; work on branch `v2-upgrade`; main is fast-forwarded to it after owner approval, last to `9cabea2`).

| Item | Status | Evidence |
|---|---|---|
| Lemo-Opuscar version | DONE: v2.0.0, commit `439b98af`, pinned in `setup.sh` and `cine3d-render.yml` | `git -C /root/lemo-opuscar rev-parse HEAD` |
| OPUSCAR 98 | DONE (research): 98 style entries, 17 rendered in 3D, all three.js; they are prompts + shot lists only, no code presets to install | `styleboard/opuscar98_styles.json` upstream |
| Toolchain | DONE: three r170 + Chromium (SwiftShader), Node 22, Python 3 + Kokoro TTS (Lemo .venv), FFmpeg; Blender bpy 5.3.1 in `/root/cine3d/venv` (tested, not used for films) | `setup.sh` |
| 5 looks | DONE: stylized, lowpoly, celshaded, claymation, photoreal | `engine/looks.js`, `presets/*.json` |
| Reusable kit | DONE: 2 rigs, 20+ actions, 7 expressions, 5 sets, 4 camera types, post stack, automatic footsteps | `engine/` |
| Audio | DONE: Kokoro VO + lip-sync timing, 30 procedural SFX, music ducking, −14 LUFS | `tools/audio.py` |
| Test clips (5 × 40–46 s) | DONE: all five rendered 1080p30 locally, `studio/qa/film_qa.py` PASS, contact sheets checked, MP4s sent to owner | `films/*/build/*_final.mp4` (private) |
| Actions benchmark | DONE: run 48596601433, 10/10 jobs success; 2 pages give no gain, parallelise by scene | `docs/REPORT.md` §2 |
| Report | DONE: speeds, quality, CPU/RAM, 0 đ, 10–15 min feasibility (scene-parallel Actions) | `docs/REPORT.md` |
| Director pass | DONE: claymation 36 s framing repaired; photoreal 31.7 s head crop noted (fix: wider fov), not re-rendered | `studio/tools/director_lint.py` |
| V2 profiles + hold pass | DONE (branch `v2-upgrade`): FAST/BALANCED/HIGH/CINEMATIC; HIGH = v1 picture (claymation stills byte-identical); BALANCED −2…−33 % wall, claymation −54 % | `docs/V2.md` § Measured |
| V2 2 processes per machine | DONE: locally −41…−68 % wall vs v1; on Actions runners only 0–7 % (one process already keeps 3.6 of 4 vCPUs busy), so the planner counts it as 1× | `tools/bench_v2.sh`, `docs/V2.md` § Measured on GitHub Actions |
| V2 distributed render | DONE locally: plan → chunk cache → stream-copy join → mix → film_qa + visual_qa PASS (12 s e2e) | `tools/plan_v2.mjs`, `render_v2.mjs`, `assemble_v2.mjs` |
| V2 5-look old/new bench on Actions | DONE: run 49059385541, 5/5 jobs (first run 49023708265 failed in 0 s: `git archive` pathspec, fixed); BALANCED −1…−52 %, FAST −18…−60 %, BALANCED 24 fps −20…−54 % vs v1 on the same runner; visual_qa PASS | `docs/bench_v2_actions/*.jsonl`, `docs/V2.md` |
| V2 10-min original film on Actions, BALANCED 24 fps | DONE: run 49023708265, 14,400 frames, 21 chunks, 4 runners; render jobs 81–127 min (staggered starts), first render → film 191.6 min, ≈ 139 min if all 4 start together. Target 30–90 min **not met**. film_qa WARN (music silence, fixed in `audio.py`), visual_qa PASS | release `cine3d-v2-49023708265` (sealed), `docs/V2.md` |
| V2 10-min film on Actions, FAST 24 fps | DONE: run 49062446118, same film with the new cameras and music loop, 4 runners × 1 process started together; render jobs 86–113 min, first render → film **128.1 min**. Target 30–90 min **not met**. film_qa PASS (all checks), visual_qa PASS (head crop 0.6 %) | release `cine3d-v2-49062446118` (sealed) |
| V2 fixes from the Actions runs | DONE: bench archive path, music loop crossfade, lantern-post occlusion in `make_longbench.mjs`, planner cost model from Actions (calibration 1.15 + slowest-CPU bound), QA in parallel | `CHANGELOG.md` 2026-12-13 |
| V2 defaults FAST, 8 runners | DONE (owner decision 2026-12-13): `cine3d-v2.yml` render max-parallel 8 (≤ 8 jobs at once), queue fallback FAST / 8 runners; `plan_v2.mjs` and `render_v2.mjs` default FAST | commit `9853327`, `docs/V2.md` |
| V2 10-min film on Actions, FAST, 8 runners | DONE: run 49077337711, all 14,400 frames rendered again (45 chunks, 0 cached), 8 jobs started together; render jobs 27–65 min (three EPYC 7763 at ~2 s/frame), first render → film **75.0 min** (estimate 60–78). film_qa PASS, visual_qa PASS (no warnings) | release `cine3d-v2-49077337711` (sealed); local `/home/user/longfilms/C3D-V2-TEST10-FAST8.mp4` |
| V2 10-min film in 30–90 min | DONE at FAST on 8 runners (75.0 min, measured once); not met on 4 runners; BALANCED on 8 runners not measured (est. 73–95 min) | `docs/V2.md` § Against the target |
| V2 merge into main | DONE 2026-12-13: owner approved, main fast-forwarded to `c3cf911` (v2-upgrade head); later commits on `v2-upgrade` reach main the same way | `git log main` |

## Not done, and why

- Rendering the real film scripts on Actions: the runner needs the script privately. The sealed inbox (`sealed.py send`) needs
  release uploads from the owner session, which the session proxy refuses (403). Not worked around. The repository-secret
  option (TOON_RUN_KEY) is still awaiting the owner's decision. Until then: film renders run locally; Actions renders only the
  public benchmark scenes.
- Toon Universe was not touched (separate folder, separate workflows, Toon worker keeps CPU priority).

## Ocean Documentary V1 (2026-12-15)
- Isolated branch: ocean-documentary-v1. Seven sets, six rigs, seven camera presets, eight synthetic audio cues, three 30-second demo manifests, three 10-second paired benchmark fixtures.
- Status: code and fixtures committed; runtime render, visual review, CPU/RAM metrics and legacy regression HOLD until evidence is available. See docs/OCEAN_UPGRADE.md.
- No merge, no production workflow or Toon Universe changes, no paid API.

## Ocean V2 – source review / V1 regression (2026-12-15)
- V1 run 49580426722: unit PASS; reef and wreck FAST/BALANCED rendered frames, then concat failed. Relative chunk paths were written into a concat list in a different directory. V2 passes absolute chunk directory and preserves timing/chunk metrics before assembly. Runtime fix still needs retest.
- Reviewed 8 pinned upstream READMEs and license files, documented in docs/OCEAN_SOURCES.md; no vendor code or assets copied.

## Ocean V2 — 2026-12-15
- Implemented source audit, concat fix, flocking/avoidance, water optics/weather, three new sets, four animal rig types plus ROV, 32 illustrative presets, 9 camera presets total. See docs/OCEAN_V2.md.
- V1 run 49580426722: unit PASS; 9/9 render jobs failed at concat. Three demos had 720/720 frames each; no finished QA. V2 validation pending; do not publish or merge.

## Ocean V3 — 2026-12-15
- V2 validation run 49589365954: all 11 render jobs success; demo 002 visual review found simplified shark and wreck. V3 isolated branch; original GLB generation, PBR textures, swimming morphs, detailed wreck and cinematic lighting committed.
- Validation: full-HD 30 fps, six CPU render shards, 900 frames, original soundtrack; preflight and visual review required. No generated final film, runtime result or external licensed model claimed until verified. See docs/OCEAN_V3.md.
