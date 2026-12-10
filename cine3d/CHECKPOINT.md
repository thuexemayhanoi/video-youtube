# Cine3D checkpoint

Updated 2026-12-10 20:05 UTC.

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

## Not done, and why

- Rendering the real film scripts on Actions: the runner needs the script privately. The sealed inbox (`sealed.py send`) needs
  release uploads from the owner session, which the session proxy refuses (403). Not worked around. The repository-secret
  option (TOON_RUN_KEY) is still awaiting the owner's decision. Until then: film renders run locally; Actions renders only the
  public benchmark scenes.
- Toon Universe was not touched (separate folder, separate workflows, Toon worker keeps CPU priority).
