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
| Photorealistic CGI | Night Shift | 40 s | 1200 | 1.995 | 39.9 min | 240.2 MiB | PASS · −15.3 · TP −0.9 |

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
"Night Shift", 40 s, 1200 frames, 1.995 s/frame (39.9 min) on an idle box after a container restart; the first attempt,
shared with the Toon worker, ran at ~2.8 s/frame and was lost at 660/1200 frames when the container restarted (no
resume: the render restarted from frame 0). QA PASS: −15.3 LUFS, TP −0.9, LRA 10.9 (wide music dynamics, acceptable).

Contact-sheet notes: reflections, depth of field and bokeh read as intended. One framing flaw: at ≈ 31.7 s the
celebrating robot's head is cropped by the top edge (medium close-up with arms raised). Fix for a re-render: widen that
shot's fov or raise its aim point; not re-rendered for this test (39 min for a 1 s defect).

## 6. Summary
| Look | Local s/frame | Actions s/frame (best–worst) | Relative cost | Best use |
|---|---|---|---|---|
| Cel-shaded 3D | 0.94 | 1.83–2.40 | 1.0× | Action, comedy, long series |
| Low-poly 3D | 1.13 | 2.20–3.84 | 1.2× | Calm stories, landscapes |
| Stylized 3D Cinematic | 1.26 | 1.67 | 1.3× | Fairy tales, hero series |
| Claymation 3D | 1.71 | 1.69–1.93 | 1.8× | Kids, cosy stories (cap bitrate) |
| Photorealistic CGI | 2.00 | 3.84–4.85 | 2.1× | Short specials, product-like scenes |

All five looks: PASS on QA, 0 đ, CPU only, ≈ 0.55 GB RAM per render job.
