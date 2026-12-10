#!/usr/bin/env bash
# Restore the video production kit in a fresh session. Idempotent; never overwrites an existing install.
# Free/open-source only. Does NOT download models, call paid APIs or modify originals.
set -euo pipefail
WB_REPO=https://github.com/geeklee/srt-whiteboard-animation
WB_COMMIT=696a7243c0e6ffb6827676e539c2ca5ebae2bf6b
LEMO_REPO=https://github.com/lemomo-ai/lemo-opuscar.git
LEMO_COMMIT=439b98af08b04400f8fd8a8dd19cd773c0c96532
WB_DIR="$HOME/.claude/skills/srt-whiteboard-animation"
KIT="$(cd "$(dirname "$0")" && pwd)"

if [ ! -d "$WB_DIR/.git" ]; then
  git clone "$WB_REPO" "$WB_DIR"
  git -C "$WB_DIR" checkout -q "$WB_COMMIT"
else
  echo "skip: $WB_DIR exists ($(git -C "$WB_DIR" rev-parse --short HEAD))"
fi
[ -x "$WB_DIR/.venv/bin/python" ] || python3 "$WB_DIR/scripts/prepare_env.py"
"$WB_DIR/.venv/bin/python" -c "import cv2, numpy, av, PIL; print('whiteboard venv OK')"

if [ -n "${WITH_LEMO:-}" ] && [ ! -d "$HOME/lemo-opuscar/.git" ]; then
  git clone "$LEMO_REPO" "$HOME/lemo-opuscar" && git -C "$HOME/lemo-opuscar" checkout -q "$LEMO_COMMIT"
fi
command -v ffmpeg >/dev/null && ffmpeg -hide_banner -version | head -1 || echo "WARN: ffmpeg missing (apt-get install -y ffmpeg)"
echo "Kit tools: $KIT/whiteboard/tools  | clean hand: $KIT/whiteboard/assets/hand-clean.png"
