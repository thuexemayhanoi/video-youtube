# Changelog

## 2026-12-12 — V2 upgrade (branch `v2-upgrade`, not merged)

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
