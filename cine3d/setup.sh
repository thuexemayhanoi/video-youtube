#!/bin/sh
# Cine3D toolchain, installed next to (not inside) Toon Universe. Idempotent. No paid API, no keys.
#   sh cine3d/setup.sh            three.js + Chromium + Kokoro voice (via pinned Lemo-Opuscar) + FFmpeg check
#   sh cine3d/setup.sh blender    + Blender bpy 5.x in its own venv (optional: Cycles/EEVEE CPU, measured too slow for films)
set -e
LEMO_ROOT=${LEMO_ROOT:-/root/lemo-opuscar}
LEMO_SHA=439b98af08b04400f8fd8a8dd19cd773c0c96532        # Lemo-Opuscar v2.0.0 (three 0.170, playwright-core 1.63)
CINE3D_HOME=${CINE3D_HOME:-/root/cine3d}

if [ ! -d "$LEMO_ROOT/.git" ]; then
  git clone --filter=blob:none https://github.com/lemomo-ai/lemo-opuscar.git "$LEMO_ROOT"
fi
git -C "$LEMO_ROOT" fetch -q origin "$LEMO_SHA" 2>/dev/null || true
git -C "$LEMO_ROOT" checkout -q "$LEMO_SHA"
( cd "$LEMO_ROOT" && npm ci --no-audit --no-fund --silent )
# Chromium for headless rendering (skip when a matching browser is already installed, e.g. /opt/pw-browsers)
[ -n "$PLAYWRIGHT_BROWSERS_PATH" ] && [ -d "$PLAYWRIGHT_BROWSERS_PATH" ] || ( cd "$LEMO_ROOT" && npx playwright-core install chromium )
# Kokoro TTS + SFX tier of Lemo-Opuscar (its own .venv; downloads ~350 MB of voice weights once)
[ -x "$LEMO_ROOT/.venv/bin/python" ] || sh "$LEMO_ROOT/plugin/skills/lemo-opuscar/scripts/setup.sh" deps voice
command -v ffmpeg >/dev/null || { echo "FFmpeg missing: apt-get install -y ffmpeg"; exit 1; }

if [ "$1" = blender ]; then
  python3 -m venv "$CINE3D_HOME/venv"
  "$CINE3D_HOME/venv/bin/pip" install -q bpy
  "$CINE3D_HOME/venv/bin/python" -c "import bpy; print('bpy', bpy.app.version_string)"
fi
echo "Cine3D ready: node cine3d/tools/render.mjs cine3d/bench/stylized.json --stills 5"
