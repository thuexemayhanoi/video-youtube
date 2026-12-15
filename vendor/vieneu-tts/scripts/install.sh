#!/bin/sh
# Cài vieneu-tts: venv riêng + phụ thuộc khóa phiên bản (có hash) + model khóa commit + kiểm tra.
#   sh install.sh [--precision both|int8|fp32] [--with-asr] [--home DIR]
# Mặc định: ~/.vieneu-tts (đổi bằng VIENEU_TTS_HOME). Chạy lại an toàn (idempotent).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
HOME_DIR=${VIENEU_TTS_HOME:-$HOME/.vieneu-tts}
PRECISION=both
ASR=0
ASR_MODEL=turbo
while [ $# -gt 0 ]; do
  case "$1" in
    --precision) PRECISION=$2; shift 2 ;;
    --with-asr) ASR=1; shift ;;
    --asr-model) ASR_MODEL=$2; shift 2 ;;   # turbo (chính xác, ~1,6 GB) | small (nhanh, thô, ~0,5 GB)
    --home) HOME_DIR=$2; shift 2 ;;
    *) echo "tham số lạ: $1"; exit 2 ;;
  esac
done
export VIENEU_TTS_HOME=$HOME_DIR
mkdir -p "$HOME_DIR"
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { echo "✗ Cần FFmpeg + ffprobe trong PATH (không tự cài phần mềm hệ thống)."; exit 1; }

VENV=$HOME_DIR/venv
PY=$VENV/bin/python
[ -x "$PY" ] || PY=$VENV/Scripts/python.exe
if [ ! -x "$PY" ]; then
  if command -v uv >/dev/null; then uv venv --python 3.12 "$VENV" >/dev/null
  else
    for c in python3.12 python3.11 python3.13 python3.10 python3; do
      "$c" -c 'import sys; sys.exit(not (3,10) <= sys.version_info[:2] <= (3,13))' 2>/dev/null && { "$c" -m venv "$VENV"; break; }
    done
  fi
  PY=$VENV/bin/python; [ -x "$PY" ] || PY=$VENV/Scripts/python.exe
fi
[ -x "$PY" ] || { echo "✗ Không tạo được venv (cần Python 3.10–3.13)."; exit 1; }

echo "↓ phụ thuộc (khóa phiên bản + hash) → $VENV"
if command -v uv >/dev/null; then
  uv pip install --python "$PY" --require-hashes -r "$HERE/requirements.lock" -q
  [ $ASR = 1 ] && uv pip install --python "$PY" -q "faster-whisper==1.2.1"
else
  "$PY" -m pip install -q --require-hashes -r "$HERE/requirements.lock"
  [ $ASR = 1 ] && "$PY" -m pip install -q "faster-whisper==1.2.1"
fi

echo "↓ model VieNeu-TTS v3 Turbo + codec MOSS (khóa commit, kiểm sha256)"
"$PY" -I "$HERE/fetch_models.py" --home "$HOME_DIR" --precision "$PRECISION"

if [ $ASR = 1 ]; then
  if [ "$ASR_MODEL" = small ]; then REPO=Systran/faster-whisper-small; REV=536b0662742c02347bc0e980a01041f333bce120; DIR=whisper-small
  else REPO=deepdml/faster-whisper-large-v3-turbo-ct2; REV=4df90f75321148c3a29a9e2351b7ddf8f5b115a8; DIR=whisper-large-v3-turbo; fi
  echo "↓ model ASR $REPO (MIT, khóa commit) cho QA"
  "$PY" -I -c "
from huggingface_hub import snapshot_download
snapshot_download('$REPO', revision='$REV', local_dir='$HOME_DIR/models/$DIR')
print('  ✓ $DIR')"
fi

echo "… kiểm tra"
"$PY" -I "$HERE/vieneu_tts.py" doctor --smoke >/dev/null && echo "✓ vieneu-tts sẵn sàng (offline). Python: $PY"
