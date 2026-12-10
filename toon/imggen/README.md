# Image generator for Toon Universe (Manga Panels, Comic History Cartoon, Lemo-Opuscar ✦ styles)

Free, offline after setup, no API key, commercial use allowed: **stable-diffusion.cpp (MIT) on CPU + FLUX.2 [klein] 4B (Apache-2.0)**.

| File | What it does |
|---|---|
| `setup_sdcpp.sh` | Builds `sd-cli` at a pinned commit (portable AVX2 build) and downloads the three model files. Re-runs are no-ops. |
| `sdgen.py` | Generator CLI. Same arguments as Lemo-Opuscar `core/image/gen_image.py` (prompt, `--aspect`, `--ref`, `--edit`, `--out`, `--name`, `--timeout`, `--retries`, `--check`, exit codes 0/2/3/4) plus `--job` for a batch with references between tasks and a timing/RAM report. |
| `examples/manga-pilot/` | A 46 s Lemo-Opuscar Manga Panels pilot made only from this generator (prompts, film code, mix, build; no images in git). |
| `jobs/*.json` | Batch jobs. Pushing one runs `.github/workflows/imggen.yml` and publishes the images as an encrypted prerelease `imggen-<name>`. |
| `../pipeline/art.py` | Plans a film's drawings from its screenplay (character body references, five expression busts per character made from that reference, one background per set, insert close-ups, a cover) and prints them for the engine. |
| `../engine/panels/prep.py` | The print step: manga screentone (lines kept, flat greys turned into 45° dots, one spot colour) or cut-paper (keyed figure, card edge, print colours). |

## Models (all downloaded from Hugging Face without login)

| Part | File | Size | Licence |
|---|---|---|---|
| Diffusion model | `leejet/FLUX.2-klein-4B-GGUF` · `flux-2-klein-4b-Q4_0.gguf` | 2.46 GB | Apache-2.0 |
| Text encoder | `unsloth/Qwen3-4B-GGUF` · `Qwen3-4B-Q4_K_M.gguf` | 2.5 GB | Apache-2.0 |
| VAE | `Comfy-Org/Flux-2-Klein-4B` · `split_files/vae/flux2-vae.safetensors` | 0.3 GB | Apache-2.0 |

Settings: 4 steps, CFG 1.0, Euler. Reference images (`-r`, `--ref`) keep characters consistent across drawings.

## Why this choice (research, December 2026)

| Candidate | Licence | What it needs | Verdict |
|---|---|---|---|
| ethanplusai/generate-image-skill | MIT | Codex CLI logged in with a paid ChatGPT plan; fallback mflux runs only on Apple Silicon | Not usable here: paid login, not on Linux CPU. Its prompt/reference workflow is mirrored by `sdgen.py`. |
| leejet/stable-diffusion.cpp | MIT | C++ build, CPU (AVX2), quantized GGUF models | **Chosen.** Runs on a free 4-vCPU GitHub runner and in this container, supports FLUX.2 klein and reference images. |
| black-forest-labs/flux | code Apache-2.0; weights vary | FLUX.1 schnell is 12B (too slow/large on CPU); FLUX.1 dev and FLUX.2 klein 9B are non-commercial/gated | Use only the FLUX.2 [klein] **4B** weights (Apache-2.0), through stable-diffusion.cpp instead of the PyTorch reference code (needs a GPU). |
| Comfy-Org/comfy-skills | MIT | Comfy Cloud account (OAuth, paid credits) or a local ComfyUI with a GPU | Not used: new paid service / GPU. |
| Codex CLI (Lemo default) | — | Authenticated ChatGPT/OpenAI account | Not installed or authenticated in this environment; `sdgen.py` is the drop-in alternative. |
| Z-Image-Turbo 6B (alternative) | Apache-2.0 | same sd.cpp, ~1.6× slower | Kept as a fallback if klein 4B quality is not enough. |

Nothing above duplicates an installed tool: there was no image generator in the environment before.

## RAM and speed

Measured on a GitHub `ubuntu-24.04` runner (4 vCPU, 16 GB): see the bench section below (filled from `imggen-bench-01/report.json`).
Never run it in the same machine at the same time as ACE-Step music generation (ACE-Step peaks near 14 GB).

## Bench 01 results (GitHub ubuntu-24.04, 4 vCPU / 16 GB, run 48522196085, 2026-12-10)

| Image | Size | References | Seconds |
|---|---|---|---|
| mg_ref (manga character sheet) | 768×1024 | 0 | 1162 |
| mg_run (same girl, rain street) | 1024×576 | 1 | 1650 |
| mg_shock (same girl, close-up) | 1024×576 | 1 | 1690 |
| mg_station (background, no people) | 1024×576 | 0 | 879 |
| ch_ref (comic king character sheet) | 768×1024 | 0 | 1145 |
| ch_throne (same king + guard) | 1024×576 | 1 | 1648 |
| ch_sneeze (same king, crowd scene) | 1024×576 | 1 | 1680 |

- All 7 OK, peak RAM 5.4 GB, 395 % CPU, 2 h 44 min wall time in total.
- Without a reference: about 15–19 min per image. With one reference image: about 27–28 min.
- Character consistency with `--ref`: face, hair, glasses, star clip (manga) and crown, beard, robe (comic) stay the same across scenes. Style is clean; no text artefacts.
- Consequence: one film's ~40 drawings take about 16 h on one runner. They must be spread over parallel jobs
  (references and backgrounds first, then everything that uses a reference): about 1.5 h per film with 20 parallel jobs.

## Bench 02 results (speed variants in parallel, run 48577908633, 2026-12-10)

Same 3 images as bench 01 (mg_ref 768×1024 no ref, mg_shock 1024×576 one ref, mg_station 1024×576 no ref), 4 steps, seconds per image.
GitHub gives each job a different CPU, so the variant and the CPU are listed together.

| Variant | Runner CPU | mg_ref | mg_shock (1 ref) | mg_station | Wall |
|---|---|---|---|---|---|
| base (generic AVX2 build) | Intel Xeon 6975P-C | 1163 | 1659 | 855 | 61 min |
| native (-march=native, AVX-512) + ref area 512² | Intel Xeon 6975P-C | 999 | 1496 | 788 | 55 min |
| native + Q8_0 diffusion weights | AMD EPYC 9V74 | 1077 | 1592 | 815 | 58 min |
| native | AMD EPYC 9V45 | 730 | 1083 | 561 | 40 min |
| native + flash / int8 attention | — | failed (workflow quoting), re-run as bench 03 | | | |

- On the same CPU (Xeon 6975P-C) the native build is 8–14 % faster than the AVX2 build. Q8 weights are not faster.
- The runner CPU matters more than any flag: an EPYC 9V45 runner is ~35 % faster than a Xeon 6975P-C runner.
- Quality is unchanged (same model, same steps); the images are in the encrypted prereleases `imgbench-bench-02-<variant>`.
- Planning figure for the 789 CH/MG images with the native build: ~9–17 min per image → ~150–190 runner-hours,
  about 8–10 h wall time with 20 parallel jobs. 0 đ (free public-repo runners). Still blocked by the hand-off decision above.

## Bench 03 results (attention variants, run 48581675216, 2026-12-10)

| Variant | Runner CPU | mg_ref | mg_shock (1 ref) | mg_station | Wall |
|---|---|---|---|---|---|
| native + `--attn-type flash` | Intel Xeon 6975P-C | 1039 | 1500 | 786 | 55 min |
| native + `--attn-type int8` | AMD EPYC 7763 | failed at start (0.1 s, sd-cli rejects the option in the pinned build) | | | |

- Flash attention gives no speed-up on CPU: on the same Xeon 6975P-C it matches native (999 / 1496 / 788 s). ~90 % of
  the time is the 4 sampling steps, VAE decode is 75–100 s. Peak RAM 5.4 GB.
- Decision: keep the plain native build, no attention flag. The remaining lever is the runner CPU (EPYC 9V45 ~35 % faster),
  which cannot be chosen on free runners. Bench series closed.

### Status of the parallel art path (2026-12-10)

`toon-art.yml` + `toon/pipeline/sealed.py` + `art_drive.py` are in place, but the owner's cloud session may not create or
write GitHub releases (proxy answers 403), so it cannot hand tasks to the workers. Not worked around.
Owner decision needed (CHỜ DUYỆT): a repository secret (e.g. `TOON_RUN_KEY`, random, never in the repo) would let the
screenplay job, the image workers and the render job encrypt to each other entirely on Actions, with no session step.
Until then CH/MG runs stop after the runtime-fitted screenplay (`toon-<ID>-script` bundle).

## Using it from Lemo-Opuscar (✦ styles such as text-flash-cuts, manga-panels, comic-history)

Lemo-Opuscar's style scripts call `core/image/gen_image.py`. Without changing the upstream repository, call this file instead with the
same arguments:

```
python3 toon/imggen/sdgen.py "<prompt>" --aspect 16:9 --ref char_ref.png --out gen --name panel_03
```

It prints the saved path and uses the same exit codes, so a style's `gen_all.sh` works when `GEN=toon/imggen/sdgen.py` replaces the
`core/image/gen_image.py` path. `--edit` is accepted (the first `--ref` is the image to change).

## Security

No key or login is used. Generated images of unreleased films are published only inside AES-256 bundles whose key is wrapped with
`toon/keys/toon-pub.pem`; the private key is never in the repository.

## Lemo-Opuscar drop-in: what is verified (parallel session, 2026-12-10)

`sdgen.py` takes every argument Lemo's `core/image/gen_image.py` takes, so a style's own generation script runs unchanged once
`GEN` points at it (`production-kit/install.sh imagegen` links it as `$VK/bin/gen_image_local.py`, `env.sh` exports `$LEMO_GEN_IMAGE`):

```
GEN=$LEMO_GEN_IMAGE            # instead of GEN="$LIB/core/image/gen_image.py" in tools/gen_all.sh
python3 "$GEN" --check         # exit 0 when sd-cli + the three model files are there
python3 "$GEN" "<prompt> $(cat tools/style_suffix.txt)" --aspect 16:9 --out gen --name run --ref gen/char_ref_*.png --timeout 360
```

| Lemo contract | sdgen.py |
|---|---|
| `--timeout` / `--retries` / `--reasoning` (the demos pass `--timeout 360`) | accepted; `--timeout` is raised to at least 1800 s on CPU; `--reasoning` is ignored |
| exit 0 / 2 / 3 / 4 | same: 2 no image, 3 wrong aspect, 4 setup (missing binary, model or reference, bad argument, `--edit` without `--ref`) |
| `--edit` (first `--ref` is the image to change) | FLUX.2 reference editing: "Edit image 1 … keep everything else"; output keeps the image's aspect when `--aspect` is not given |
| output `<out>/<name>_<date-time>.png`, path printed | same, plus `<name>_<date-time>.json` (prompt, seed, refs, model files, licences, seconds, peak RAM) for the film's `CREDITS` |
| re-running a script redraws the same picture | the seed comes from `--name` unless `--seed` is given; a retry uses the next seed |

Lemo's own `gen_image.py --check` still answers "codex not found" (exit 4): in the film brief, answer its "which image tool?"
question with this generator (Lemo's "another image tool" path, `core/README.md`, "Image generation"). Do not edit Lemo's `core/`.

CPU knobs: `SD_AREA` (pixels per image, default 1024×576), `SD_REF_AREA` (shrink references first; each reference costs as many
tokens as its pixels), `SD_THREADS`, `SD_NICE` (default 10, so a render running beside it keeps priority).

## Measured on a 2-vCPU container (Xeon 2.1 GHz, AVX-512, 7.8 GB RAM, no GPU)

Same pins as above (sd.cpp `1f84309`, klein 4B Q4_0, Qwen3-4B Q4_K_M, FLUX.2 VAE), 4 steps, Euler, `-t 2`.

| Job | Size | References | Time | Peak RAM |
|---|---|---|---|---|
| text-to-image, short prompt | 512×512 | — | 11.4 min (text 9 s · sampling 617 s ≈ 150 s/step · VAE decode 56 s) | ~2.9 GB |
| character reference, Lemo manga prompt (~250 words with the style suffix) | 416×560 | — | 11.0 min | 2.95 GB |
| background, no reference (Lemo prompt + suffix) | 640×368 | — | 13.2 min | 2.95 GB |
| new pose from the reference | 640×368 | 1 (shrunk to 288×384) | 17.4 min | 3.23 GB |
| eye close-up from the reference (ESRGAN ran beside it) | 736×320 | 1 | 18.9 min | 3.24 GB |
| back view from the reference (ESRGAN ran beside it) | 416×560 | 1 | 21.7 min | 3.23 GB |
| Real-ESRGAN anime 6B ×4, 1 thread beside a generation | 416×560 → 1664×2240 | — | 4.6–5.2 min | < 1 GB |
| Lemo render of the 46 s pilot, 1080p30, 2 workers | — | — | 2.5 min | — |

- Weights are loaded per phase (text encoder 1.8 GB → freed → DiT 2.35 GB → VAE 0.1 GB), so peak RAM stays near 3 GB: a 4 GB
  machine is enough. Speed is the limit: plan ~11 min per plain image and ~17 min per image with one reference on 2 vCPUs;
  a free 4-vCPU runner is about twice as fast, an 8-core desktop about four times.
- Text tokens join the image tokens in the DiT, and a reference adds its own tokens: a 250-word prompt adds ~300 tokens to the
  ~900 of a 640×368 image, a 288×384 reference another ~430. Keep prompts tight and shrink references (`SD_REF_AREA`).
- Building `sd-cli` from source took ~40 min on 2 vCPUs (PCH on). With `-DSD_BUILD_PCH=OFF` this commit fails
  (`name_conversion.cpp` misses `#include <set>`); `setup_sdcpp.sh` already force-includes it.
- Small, CPU-sized drawings print well once upscaled ×4 with Real-ESRGAN x4plus anime 6B (BSD-3-Clause,
  `sd-cli -M upscale --upscale-model RealESRGAN_x4plus_anime_6B.pth`) before the screentone step.

## Character consistency test (Manga Panels prompts, one reference, CPU sizes)

Pilot "2:17" (`examples/manga-pilot/`, 46 s, Lemo-Opuscar Manga Panels): one character reference (`mio_ref`, no reference
itself), then three drawings each given that same reference (`--ref`, never a later output), plus two backgrounds. All six
were usable on the first try; nothing was redrawn.

| Drawing | Kept from the reference | Drift |
|---|---|---|
| `mio_run` full-body leap, 16:9 | face, blunt bangs, duffle coat with toggles, checked scarf, backpack, the red ticket in her hand | the single high ponytail became twin tails |
| `mio_eye` eye close-up, 21:9 | bangs, eye shape and liner, sweat drop, lamp in the iris | the mole is out of frame |
| `mio_back` back view, 3:4 | single high ponytail with the white ribbon, scarf, coat, backpack, red ticket in the right hand | framed to the knees instead of full body |

- Flat pure green (#00FF00) backgrounds and the flat pure red spot colour came out clean enough for Lemo's keyer and
  `prep.py` without any fix-up; no lettering appeared when the prompt ended with the style suffix ("no text…").
- Hairstyle is the weakest trait at CPU sizes: name it as a count in every prompt ("ONE single high ponytail, not twin tails")
  and redraw a drifted drawing with `--seed <n>` rather than editing it.
- Same reference for every shot, one reference per character, the character's 3–4 silhouette features repeated verbatim in
  every prompt (Comfy-Org's consistent-characters technique, applied without their cloud service).

## Other models checked (licence read from the Hugging Face model card metadata, 2026-12-10)

| Model | Licence | Fit |
|---|---|---|
| FLUX.2 [klein] 4B (+ leejet GGUF) | Apache-2.0 | **used** |
| FLUX.2 [klein] 9B · FLUX.1 [dev] family | non-commercial | excluded |
| FLUX.3 Image Klein / Klein Base | "flux-kommunity-license", gated | excluded (gated, terms not verified) |
| Anima / Anima2 (anime, light) | CircleStone Labs non-commercial | excluded |
| SDXL-Turbo | Stability non-commercial community | excluded |
| Z-Image-Turbo 6B | Apache-2.0 | fallback, slower |
| Animagine XL 4.0 (SDXL anime) | OpenRAIL++ (commercial, with use restrictions) | possible fallback; no reference editing |
| Segmind Vega / SSD-1B (distilled SDXL) | Apache-2.0 | fast fallback for backgrounds; no reference editing |
| Stable Diffusion 1.5 + LCM-LoRA + IP-Adapter | CreativeML OpenRAIL-M / OpenRAIL++ / Apache-2.0 | fastest; IP-Adapter only through sd.cpp DGL scripts |
| Real-ESRGAN x4plus anime 6B (upscaler) | BSD-3-Clause | used for the ×4 print upscale |
