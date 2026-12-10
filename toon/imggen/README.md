# Image generator for Toon Universe (Manga Panels, Comic History Cartoon, Lemo-Opuscar ✦ styles)

Free, offline after setup, no API key, commercial use allowed: **stable-diffusion.cpp (MIT) on CPU + FLUX.2 [klein] 4B (Apache-2.0)**.

| File | What it does |
|---|---|
| `setup_sdcpp.sh` | Builds `sd-cli` at a pinned commit (portable AVX2 build) and downloads the three model files. Re-runs are no-ops. |
| `sdgen.py` | Generator CLI. Same arguments as Lemo-Opuscar `core/image/gen_image.py` (prompt, `--aspect`, `--ref`, `--out`, `--name`, `--check`, exit codes 0/2/4) plus `--job` for a batch with references between tasks and a timing/RAM report. |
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
