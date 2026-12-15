# Changelog

## 2026-12-15 — Ocean Documentary V3 (isolated branch)
- Original generated GLB shark and embedded PBR maps, deterministic swimming morphs, cinematic wreck and sediment, soft light shafts and Full HD comparison pipeline. Technical and visual validation pending.


## 2026-12-15 — Ocean Documentary V2 (isolated branch)
- Audited 8 pinned upstream references; original deterministic steering, water optics/weather and expanded procedural rig catalog, ROV.
- Fixed ocean-specific concat input paths; added validation fixtures. Runtime and visual acceptance pending.
- Details: `cine3d/docs/OCEAN_V2.md`.


## 2026-12-15 — Ocean Documentary V1 (isolated branch)

- Added seven underwater sets, six articulated marine rigs, deterministic motion, camera presets and synthetic audio cues.
- Added demo and benchmark manifests and a dedicated QA runner. Runtime/visual acceptance pending; no merge or publication.
- Details: `cine3d/docs/OCEAN_UPGRADE.md`.


## 2026-12-13 (later) — FAST default, 8 render runners, one encode for long films (owner decisions)

- `cine3d-v2.yml`: film render `max-parallel` 4 → 8; plan, render, then assemble + bench (≤ 4) never overlap, so a run
  holds ≤ 8 jobs at once. Queue fallbacks: profile FAST (was BALANCED), runners 8.
- `plan_v2.mjs`, `render_v2.mjs`: default profile FAST; `plan_v2.mjs` default 8 runners. Docs (`V2.md`) follow.
- Measuring run 49077337711 (`v2-queue/film-fast8.json`: same seed-7 10-min film, FAST, 8 runners, 1 process, `part` 144 so
  every frame was rendered again): first render start → film **75.0 min** (estimate ≈ 60–78 min), render makespan 64.7 min
  (estimate 45.5 typical / 60.5 slowest CPU; three EPYC 7763 runners at ~2 s/frame), assemble 10.8 min, 338 render
  runner-minutes. film_qa PASS, visual_qa PASS (no warnings). The 30–90 min target is met for the first time.
  Film kept locally as `C3D-V2-TEST10-FAST8.mp4` (not in the repo).
- `toon/pipeline/patches/lemo-x264-args.patch` is now applied (was proposed): Lemo `video.mjs` takes its x264 arguments from
  `LEMO_X264_ARGS`; unset, the output is byte-identical to unpatched Lemo. The private long-film builder (not in the repo)
  renders straight to the delivery encode and only muxes the audio at the mix (`LF_ONE_ENCODE=0` = old path). TQ-L01
  (7:31), scratch re-render on the same machine: render + mix 943 s vs 1313 s (−28 %), SSIM 0.9949 against the delivered
  file, film QA PASS. Details: `toon/README.md` § Encodes.
- Branch `lf-queue`: `longfilms.yml` applies the patch after cloning Lemo; the updated builder is in the encrypted bundle
  `longfilms-queue/lf-02.bundle.enc` (same packing and key as `lf-01`), commit `26d80fe`. Pushed without a queue file: no
  run started. The next long-film batch uses `"bundle": "lf-02.bundle.enc"` after a fast-forward pull of `lf-queue`.

## 2026-12-13 — V2 after the first Actions runs (branch `v2-upgrade`)

- Bench job fix (`cine3d-v2.yml`): `git archive … cine3d` ran inside `cine3d/`, matched nothing and failed every bench job
  in 0 s; it now archives from the repository root and checks that the v1 renderer is there. Re-run 49059385541: 5/5 PASS.
- `tools/audio.py`: music cues shorter than the film are cut where the music ends and joined with a 1.5 s equal-power
  crossfade (`loop_bed`) instead of tiled with their trailing silence (10-minute beds: 10 gaps ≥ 1 s → 0). Clips shorter
  than one cue are unchanged.
- `tools/make_longbench.mjs`: cameras whose line of sight passes the lantern post swing around the subject (28 of 117
  orbit shots occluded → 0; timing and blocking unchanged).
- `tools/plan_v2.mjs`: cost model from the Actions measurements — a second process on a 4-vCPU runner counts as 1×
  (`--speed` to override), per-look profile factors from bench run 49059385541, 6 chunks per runner by default,
  `--calibration` 1.15 (typical runner, from the 8 runners of the two 10-minute runs) and `est_makespan_slow_min`
  (× `--slow-factor` 1.33, slowest CPU seen); `--target-min` suggests runners on the slow figure.
- Workflow: bench max-parallel 4 (never alongside render), runner CPU printed per bench job; assemble runs `film_qa` and
  `visual_qa` in parallel.
- Measured on Actions (`cine3d/docs/V2.md` § Measured on GitHub Actions, raw lines `cine3d/docs/bench_v2_actions/`):
  10-minute film, 4 runners: BALANCED 191.6 min (staggered starts; ≈ 139 min together), FAST 128.1 min — the 30–90 min
  target is not met on 4 runners; both films visual_qa PASS, the FAST one film_qa PASS.

## 2026-12-12 — V2 upgrade (branch `v2-upgrade`; in main since 2026-12-13, fast-forward to `c3cf911` after owner approval)

Cine3D (full 3D):
- Distributed per-scene render on free runners: `cine3d/tools/plan_v2.mjs` (chunks at shot cuts, cost model, longest-first
  packing, runner suggestion), `render_v2.mjs` (checkpointed 150-frame parts, resume, bounded retry, per-frame scene
  fingerprints, head boxes, cost probe), `assemble_v2.mjs` (verified stream-copy join), `make_longbench.mjs` (original
  wordless long test film), `ci_v2.sh` + `.github/workflows/cine3d-v2.yml` (trigger: queue file on `v2-upgrade` or by hand;
  own concurrency group; ≤ 4 jobs; content-addressed chunk cache on release `cine3d-v2-cache`, encrypted for private films;
  results sealed to the owner key).
- Render profiles FAST / BALANCED / HIGH (= v1) / CINEMATIC (`engine/profiles.js`), hold pass for stepped looks (claymation
  −40 % at 24 fps, bit-exact), 24/30 fps per film, colour fixed in the single encode (BT.601 full → BT.709 limited, tagged).
- `tools/bench_v2.sh`: paired old/new benchmark (wall, whole-machine CPU, peak RAM, size, SSIM, encodes).
- BALANCED bit-rate cap 16 Mbit/s, doubled for claymation (heavy grain: SSIM 0.971 → 0.978 against v1, still −54 % wall).
- Head boxes measure only the visible head meshes (antenna and halo excluded); previews below 1080p scale the title stage.
- `make_longbench.mjs` framing: characters face each other and the lens, singles from the outside, aims at face height,
  the lantern post is avoided (subject head crops on a 24 s test 42 % → 0 %).
- Docs: `cine3d/docs/V2.md`.

Toon:
- `toon/pipeline/hook.py`: the hook is encoded with the film's own x264 settings and the film picture is stream-copied
  (`toon/pipeline/streamjoin.py`); the old full re-encode stays as automatic fallback and with `HOOK_REENCODE=1`.
- `toon/pipeline/patches/lemo-x264-args.patch`: optional Lemo-Opuscar patch (env `LEMO_X264_ARGS`) so a long film's render
  encode can be its final encode — proposed, not applied (owner decision).

QA:
- `studio/qa/visual_qa.py` (new, `film_qa.py` unchanged): black, frozen, judder, glitch, seams inside a shot, head crop,
  voice-onset sync. Judder from the frame-difference spectrum (2-3 pulldown vs steady twos), head crop judged on the shot's
  focus character only (partners reported separately), seams checked only where a shot is split across chunks.

Rollback: everything above lives on `v2-upgrade` only; `tools/render.mjs`, `film_qa.py` and the live workflows are unchanged,
and `HOOK_REENCODE=1` restores the old hook encode. Details: `cine3d/docs/V2.md` § Rollback.
