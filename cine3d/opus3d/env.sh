# . cine3d/opus3d/env.sh — đưa công cụ Cine3D vào PATH cho shell hiện tại
CINE3D=$(cd "$(dirname "${BASH_SOURCE:-$0}")" 2>/dev/null && pwd); [ -f "$CINE3D/engine/studio.js" ] || CINE3D=$PWD/cine3d/opus3d
export CINE3D OPT_CINE3D="${CINE3D_OPT:-$HOME/.cine3d}"
export LIB="${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}" LEMO_PY="${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}/.venv/bin/python"
export PATH="$OPT_CINE3D/bin:$HOME/.vieneu-tts/bin:$PATH"
export BLENDER_PY="$OPT_CINE3D/blender-venv/bin/python"
export LEMO_ANGLE="${LEMO_ANGLE:-swiftshader}"   # máy không GPU (cloud): WebGL phần mềm; máy có GPU: LEMO_ANGLE=default
