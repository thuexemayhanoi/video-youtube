#!/usr/bin/env bash
# Restore the whole video production stack in a fresh cloud session (CPU-only, free/open-source).
#   bash production-kit/install.sh            # everything
#   bash production-kit/install.sh voice      # only some parts: whiteboard lemo vieneu ffmpeg chatterbox acestep whisper voice music imagegen
# Idempotent: every step skips what is already installed. Never stores or asks for secrets. Pins are in versions.lock.
# Needs these hosts in the environment's network allowlist (besides package registries + github.com):
#   huggingface.co cdn-lfs.huggingface.co cdn-lfs.hf.co cdn-lfs-us-1.hf.co us.aws.cdn.hf.co
#   cas-bridge.xethub.hf.co cas-server.xethub.hf.co transfer.xethub.hf.co download.pytorch.org download-r2.pytorch.org
#   speech.platform.bing.com   (optional: edge-tts online voices, owner-approved)
set -euo pipefail
KIT="$(cd "$(dirname "$0")" && pwd)"
. "$KIT/versions.lock"
VK="${VIDEO_KIT:-$HOME/video-kit}"; mkdir -p "$VK/bin" "$VK/src" "$VK/logs"
PARTS="${*:-whiteboard lemo vieneu ffmpeg whisper chatterbox acestep imagegen}"
has() { case " $PARTS " in *" $1 "*) return 0;; *) return 1;; esac; }
# The VieNeu installer has its own pip fallback.
if [ "$PARTS" != "vieneu" ] && ! command -v uv >/dev/null; then
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi
hf() {  # hf <venv-python> <repo> [allow-pattern ...] -> snapshot into the HF cache (or --local-dir via HF_LOCAL_DIR)
  local py=$1 repo=$2; shift 2
  "$py" - "$repo" "$@" <<'PY'
import os, sys
from huggingface_hub import snapshot_download
repo, pats = sys.argv[1], sys.argv[2:] or None
print(snapshot_download(repo, allow_patterns=pats, local_dir=os.environ.get("HF_LOCAL_DIR") or None))
PY
}

if has whiteboard; then  # SRT whiteboard animation skill (MIT), original kept untouched
  D="$HOME/.claude/skills/srt-whiteboard-animation"
  [ -d "$D/.git" ] || { git clone -q "$WB_REPO" "$D"; git -C "$D" checkout -q "$WB_COMMIT"; }
  [ -x "$D/.venv/bin/python" ] || python3 "$D/scripts/prepare_env.py"
  "$D/.venv/bin/python" -c "import cv2, numpy, av, PIL" && echo "✓ whiteboard $(git -C "$D" rev-parse --short HEAD)"
fi

if has lemo || has voice || has music; then  # Lemo-Opuscar pinned (99 styles) + voice + music tiers + instruments
  L="$HOME/lemo-opuscar"
  if [ ! -d "$L/.git" ]; then
    git clone -q --filter=blob:none "$LEMO_REPO" "$L"; git -C "$L" checkout -q "$LEMO_COMMIT"
  fi
  git -C "$L" config lemo.managed false   # stop setup.sh from resetting the pinned revision to upstream main
  (cd "$L" && sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice music)
  (cd "$L" && sh tools/fetch.sh instruments all)
  echo "✓ lemo $(git -C "$L" rev-parse --short HEAD) ($(ls "$L/styles" | grep -vc '^_') style dirs)"
fi

if has vieneu; then  # VieNeu v3 Turbo, pinned dependencies and models
  # Prefer the matching copy shipped with this repo. Standalone kits may
  # still have a synced skill, including older releases with setup.sh.
  vieneu_dirs=(
    "$KIT/../vendor/vieneu-tts"
    "$HOME/.claude/skills/vieneu-tts"
    "$HOME"/.claude/skills/*/vieneu-tts
    "$HOME"/.claude/skills/synced/*/vieneu-tts
  )
  installer=
  for entry in install.sh setup.sh; do
    for dir in "${vieneu_dirs[@]}"; do
      if [ -f "$dir/scripts/$entry" ]; then
        installer="$dir/scripts/$entry"
        break 2
      fi
    done
  done
  if [ -z "$installer" ]; then
    echo "VieNeu installer missing. Restore vendor/vieneu-tts or install the vieneu-tts skill." >&2
    exit 1
  fi
  sh "$installer"
fi

if has ffmpeg; then  # FFmpeg 7+ (static, from PyPI imageio-ffmpeg) beside the system 6.x — never replaces it
  [ -x "$VK/ffmpeg7/.venv/bin/python" ] || uv venv -q --python 3.12 "$VK/ffmpeg7/.venv"
  uv pip install -q --python "$VK/ffmpeg7/.venv/bin/python" "imageio-ffmpeg==$IMAGEIO_FFMPEG"
  ln -sf "$(env -u IMAGEIO_FFMPEG_EXE "$VK/ffmpeg7/.venv/bin/python" -c 'import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())')" "$VK/bin/ffmpeg9"
  "$VK/bin/ffmpeg9" -hide_banner -version | head -1
fi

if has whisper; then  # faster-whisper medium (MIT) for Vietnamese auto-subtitles; small comes with vieneu/lemo
  PY="$HOME/lemo-opuscar/.venv/bin/python"; [ -x "$PY" ] || PY="$HOME/.vieneu-tts/venv/bin/python"
  hf "$PY" Systran/faster-whisper-medium >/dev/null && echo "✓ whisper medium"
fi

if has chatterbox; then  # Chatterbox TTS (MIT), CPU torch 2.6, Python 3.11 venv
  V="$VK/chatterbox/.venv"; [ -x "$V/bin/python" ] || uv venv -q --python 3.11 "$V"
  uv pip install -q --python "$V/bin/python" --index-url https://download.pytorch.org/whl/cpu "torch==$CB_TORCH" "torchaudio==$CB_TORCH"
  uv pip install -q --python "$V/bin/python" "chatterbox-tts==$CHATTERBOX" --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match
  uv pip install -q --python "$V/bin/python" "setuptools<81"   # resemble-perth watermarker needs pkg_resources
  hf "$V/bin/python" ResembleAI/chatterbox ve.safetensors t3_cfg.safetensors s3gen.safetensors tokenizer.json conds.pt >/dev/null
  echo "✓ chatterbox $CHATTERBOX"
fi

if has acestep; then  # ACE-Step 1.5 (MIT) CPU build: GPU-only packages filtered out
  A="$VK/src/ACE-Step-1.5"
  [ -d "$A/.git" ] || { git clone -q "$ACESTEP_REPO" "$A"; git -C "$A" checkout -q "$ACESTEP_COMMIT"; }
  V="$VK/acestep-venv"; [ -x "$V/bin/python" ] || uv venv -q --python 3.11 "$V"
  grep -vE "^(--extra-index-url|torch|torchvision|torchaudio|flash-attn|triton|mlx)" "$A/requirements.txt" > "$VK/src/acestep-cpu-req.txt"
  uv pip install -q --python "$V/bin/python" --index-url https://download.pytorch.org/whl/cpu "torch==$AS_TORCH" "torchvision==$AS_TORCHVISION" "torchaudio==$AS_TORCH"
  uv pip install -q --python "$V/bin/python" -r "$VK/src/acestep-cpu-req.txt" --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match
  uv pip install -q --python "$V/bin/python" --no-deps -e "$A"
  # the whole main bundle (~10 GB) is required by ACE-Step's own model check, even with the LM switched off
  HF_LOCAL_DIR="$A/checkpoints" hf "$V/bin/python" ACE-Music/Ace-Step1.5 >/dev/null
  echo "✓ acestep $(git -C "$A" rev-parse --short HEAD)"
fi
if has imagegen; then  # free CPU image generator for the ✦ styles: stable-diffusion.cpp (MIT) + FLUX.2 [klein] 4B (Apache-2.0)
  # build ~15 min on 4 vCPU, ~40 min on 2 vCPU; 5.3 GB of models; peak RAM ~3 GB while generating (toon/imggen/README.md)
  export SDCPP_HOME="$VK/sdcpp" SDCPP_REF="$SDCPP_COMMIT"
  sh "$KIT/../toon/imggen/setup_sdcpp.sh" >/dev/null
  (cd "$SDCPP_HOME/models" && printf '%s  %s\n' "$IMGGEN_SHA256_DIT" flux-2-klein-4b-Q4_0.gguf "$IMGGEN_SHA256_LLM" Qwen3-4B-Q4_K_M.gguf \
     "$IMGGEN_SHA256_VAE" flux2-vae.safetensors | sha256sum -c --quiet) || { echo "✗ imagegen: model checksum mismatch in $SDCPP_HOME/models"; exit 1; }
  ln -sf "$(cd "$KIT/.." && pwd)/toon/imggen/sdgen.py" "$VK/bin/gen_image_local.py"   # $LEMO_GEN_IMAGE (env.sh)
  python3 "$VK/bin/gen_image_local.py" --check
fi
echo "Done. Activate tools with:  . $KIT/env.sh"
