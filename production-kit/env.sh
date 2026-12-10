# . production-kit/env.sh  — put the kit's tools on PATH for this shell only (system ffmpeg 6 stays untouched)
VK="${VIDEO_KIT:-$HOME/video-kit}"
export PATH="$HOME/.vieneu-tts/bin:$VK/bin:$PATH"
export FFMPEG9="$VK/bin/ffmpeg9"
export LEMO="$HOME/lemo-opuscar" LEMO_PY="$HOME/lemo-opuscar/.venv/bin/python"
export CHATTERBOX_PY="$VK/chatterbox/.venv/bin/python" ACESTEP_PY="$VK/acestep-venv/bin/python" ACESTEP_DIR="$VK/src/ACE-Step-1.5"
export WB_DIR="$HOME/.claude/skills/srt-whiteboard-animation" WB_PY="$HOME/.claude/skills/srt-whiteboard-animation/.venv/bin/python"
export SDCPP_HOME="$VK/sdcpp" LEMO_GEN_IMAGE="$VK/bin/gen_image_local.py"   # ✦ styles: GEN=$LEMO_GEN_IMAGE replaces core/image/gen_image.py
export HF_HUB_OFFLINE=1   # models are cached; unset to download
