# Cine3D — test report (5 OPUSCAR 3D looks)

Date: 2026-12-10. Engine: three.js r170 (from Lemo-Opuscar `439b98af`) in headless Chromium with SwiftShader
(software WebGL, CPU only). Audio: Kokoro VO (local), procedural SFX, music bed, loudness −14 LUFS.
Cost of everything below: **0 đ** — no paid API, no GPU, no new service.

## 1. Test clips (local, 1920×1080, 30 fps)

| Look | Clip | Length | Frames | Render s/frame | Render time | File | QA (`studio/qa/film_qa.py`) |
|---|---|---|---|---|---|---|---|
| Stylized 3D Cinematic | The Lantern Keeper | 46 s | 1380 | 1.258 | 28.9 min | 147.8 MiB | PASS · −14.2 LUFS · TP −1.4 |
| Cinematic Low-poly 3D | Gull Island Light | 44 s | 1320 | 1.127 | 24.8 min | 46.8 MiB | PASS · −14.1 · TP −1.4 |
| Cel-shaded 3D | Rooftop Kite Chase | 42 s | 1260 | 0.942 | 19.8 min | 72.9 MiB | PASS · −14.1 · TP −1.0 |
| Claymation 3D | Tea for Two | 44 s | 1320 | 1.708 | 37.6 min | 376.1 MiB | PASS · −14.2 · TP −0.8 |
| Photorealistic CGI | (see §5) | | | | | | |

Local machine: 4 vCPU, shared with the Toon delivery worker (load 7–9), Cine3D at `nice 15`. Speeds are therefore
pessimistic for this box. Peak RSS of a render ≈ 0.55 GB (Chromium + encoder); CPU use ~0.9 of one job's share.

Quality: every clip passed the automatic QA (no black gaps, no frozen picture, no long silence, loudness in range) and
its contact sheet was checked by eye. Director pass (`studio/tools/director_lint.py`) on claymation and lowpoly: the
one real framing error (claymation 36 s, Pip cropped at frame edge) was repaired (fov 34 → 40) and confirmed on the
rendered frame; the other flags were intentional inserts (`offscreen_ok`).

Known issue: claymation's surface grain makes the encoder spend ~68 Mbit/s (376 MiB for 44 s). For long films set a
bitrate cap / higher CRF for this look (target ≤ 12 Mbit/s for YouTube 1080p).

## 2. GitHub Actions benchmark (run 48596601433, 10/10 jobs success)

Public benchmark scenes only (the real film scripts stay private). `w1` = 1 browser page, `w2` = 2 pages in parallel.

| Look | w1 s/frame (CPU) | w2 s/frame (CPU) |
|---|---|---|
| stylized | 1.673 (Xeon 6975P-C) | 1.666 (Xeon 6975P-C) |
| lowpoly | 3.837 (EPYC 7763) | 2.196 (Xeon 6975P-C) |
| celshaded | 1.826 (EPYC 9V74) | 2.396 (EPYC 7763) |
| claymation | 1.931 (Xeon 6975P-C) | 1.690 (EPYC 9V45) |
| photoreal | 4.848 (EPYC 9V74) | 3.839 (Xeon 6975P-C) |

Findings:
- 2 pages give no reliable gain on a 4-core runner: SwiftShader is already multi-threaded. The spread between runs is
  explained by the CPU model GitHub assigns (EPYC 7763 slowest), not by the page count.
- RAM ≈ 0.55 GB per job; no GPU needed.
- Parallelise **by scene across jobs**, not by pages inside one job.

## 3. Feasibility of 10–15 min films

A 12 min film at 30 fps = 21,600 frames.

| Where | s/frame | Wall time for 12 min | Cost |
|---|---|---|---|
| This box, one job (shared with Toon) | 0.94–1.71 | ≈ 5.6–10.3 h | 0 đ |
| One Actions runner | 1.7–4.8 | 10–29 h → exceeds the 6 h job limit | 0 đ |
| Actions, 20 scene jobs in parallel (≈ 1,080 frames each) | 1.7–4.8 | ≈ 30–90 min + ~5 min concat/mix | 0 đ (public repo, standard runners) |

Verdict: **feasible at 0 đ**. Recommended path is scene-parallel Actions jobs (each scene ≤ 3,000 frames to stay well under
6 h even on the slowest CPU), then concat + audio mix locally. Photoreal is the slowest look (≈ 2–3× cel-shaded); use it
for short series or split into more scenes.

Blocker for running real films on Actions: the runner needs the private script. Release uploads are refused by the
session proxy (403) and the repository-secret route (TOON_RUN_KEY) awaits the owner's decision. Until then real films
render locally (≈ 6–10 h per 12 min film on this box).

## 4. Not used, and why
- Blender (bpy 5.3.1 installed in `/root/cine3d/venv`): 69–187 s/frame on CPU — 50–150× slower than three.js. Kept for
  reference only.
- OPUSCAR 98: the upstream entries are prompts and shot lists, not installable presets; the 5 looks were built as code
  presets in `engine/looks.js` + `presets/*.json`.

## 5. Photoreal local result
Pending (render started 18:42 UTC); filled in when it finishes.
