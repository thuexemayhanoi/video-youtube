# Cine3D checkpoint

Updated 2026-12-12 UTC (V2 rows at the end of the table; branch `v2-upgrade`, not merged).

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
| V2 2 processes per machine | DONE: −41…−68 % wall vs v1 (lowpoly, celshaded, claymation, photoreal; stylized not measured) | `tools/bench_v2.sh` |
| V2 distributed render | DONE locally: plan → chunk cache → stream-copy join → mix → film_qa + visual_qa PASS (12 s e2e) | `tools/plan_v2.mjs`, `render_v2.mjs`, `assemble_v2.mjs` |
| V2 on Actions (10-min original film + 5-look bench) | QUEUED: `v2-queue/run.json` on `v2-upgrade`, waits for free runner slots | `.github/workflows/cine3d-v2.yml`, run list of branch `v2-upgrade` |
| V2 merge into main | WAITING for owner (CHỜ DUYỆT) | `CHANGELOG.md` |

## Not done, and why

- Rendering the real film scripts on Actions: the runner needs the script privately. The sealed inbox (`sealed.py send`) needs
  release uploads from the owner session, which the session proxy refuses (403). Not worked around. The repository-secret
  option (TOON_RUN_KEY) is still awaiting the owner's decision. Until then: film renders run locally; Actions renders only the
  public benchmark scenes.
- Toon Universe was not touched (separate folder, separate workflows, Toon worker keeps CPU priority).
