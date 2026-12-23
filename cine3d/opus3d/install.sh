#!/bin/sh
# Cine3D / Opus3D — cài môi trường sản xuất phim 3D điện ảnh bằng code (idempotent, chạy lại an toàn).
#   sh cine3d/opus3d/install.sh            # tất cả: lemo ffmpeg voice assets blender
#   sh cine3d/opus3d/install.sh lemo ffmpeg assets   # chỉ một phần
# Không đụng toon/ hay production-kit/. Dùng chung ~/lemo-opuscar (pin 439b98af) với production-kit nếu đã có.
set -e
KIT=$(cd "$(dirname "$0")" && pwd)
LIB=${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}; LEMO_REF=${LEMO_REF:-439b98af08b04400f8fd8a8dd19cd773c0c96532}
OPT=${CINE3D_OPT:-$HOME/.cine3d}; mkdir -p "$OPT/bin"
PARTS=${*:-lemo ffmpeg voice assets blender}
has() { case " $PARTS " in *" $1 "*) return 0;; esac; return 1; }

if has lemo; then   # thư viện Lemo-Opuscar (MIT code) — bản đầy đủ: cần styleboard/opuscar98_styles.json cho danh mục OPUSCAR 98
  if [ ! -d "$LIB/.git" ]; then git clone -q --filter=blob:none https://github.com/lemomo-ai/lemo-opuscar.git "$LIB"; git -C "$LIB" checkout -q "$LEMO_REF"; fi
  git -C "$LIB" sparse-checkout list >/dev/null 2>&1 && git -C "$LIB" sparse-checkout add /styleboard/ 2>/dev/null || true
  git -C "$LIB" config lemo.managed false
  (cd "$LIB" && sh plugin/skills/lemo-opuscar/scripts/setup.sh deps music)
  # setup.sh đặt lại sparse-checkout → thêm lại styleboard (OPUSCAR 98) và giữ bản sao cố định ở $OPT
  git -C "$LIB" sparse-checkout add /styleboard/ 2>/dev/null || true
  [ -f "$LIB/styleboard/opuscar98_styles.json" ] && cp "$LIB/styleboard/opuscar98_styles.json" "$OPT/opuscar98_styles.json" && echo "✓ OPUSCAR 98 ($(python3 -c "import json;print(len(json.load(open('$OPT/opuscar98_styles.json'))['films']))") phong cách) → $OPT/opuscar98_styles.json"
  echo "✓ lemo $(git -C "$LIB" rev-parse --short HEAD)"
fi
if has ffmpeg; then   # Lemo mux.sh cần ffmpeg 7+ tên "ffmpeg" trên PATH; hệ thống 6.x giữ nguyên
  if [ -n "$FFMPEG9" ] && [ -x "$FFMPEG9" ]; then ln -sf "$FFMPEG9" "$OPT/bin/ffmpeg"; ln -sf "$(dirname "$FFMPEG9")/ffprobe9" "$OPT/bin/ffprobe" 2>/dev/null || true
  elif ! "$OPT/bin/ffmpeg" -version >/dev/null 2>&1; then
    curl -fsSL -o "$OPT/ff.tar.xz" https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
    tar -xJf "$OPT/ff.tar.xz" -C "$OPT" && d=$(ls -d "$OPT"/ffmpeg-*-amd64-static | head -1)
    ln -sf "$d/ffmpeg" "$OPT/bin/ffmpeg"; ln -sf "$d/ffprobe" "$OPT/bin/ffprobe"; rm -f "$OPT/ff.tar.xz"
  fi
  echo "✓ $("$OPT/bin/ffmpeg" -version | head -1 | cut -c1-40)"
fi
if has voice; then   # giọng Việt offline: skill vieneu-tts (VieNeu-TTS v3 Turbo, Apache-2.0)
  S=$(ls -d "$HOME"/.claude/skills/*vieneu-tts* "$HOME"/.claude/skills/synced/*/vieneu-tts 2>/dev/null | head -1)
  if command -v vtts >/dev/null 2>&1 || [ -x "$HOME/.vieneu-tts/bin/vtts" ]; then echo "✓ vtts có sẵn"
  elif [ -n "$S" ]; then sh "$S/scripts/setup.sh"; else echo "! thiếu skill vieneu-tts: bash production-kit/install.sh vieneu"; fi
fi
if has assets; then sh "$KIT/tools/fetch_assets.sh"; fi   # HDRI + texture CC0 (Poly Haven), font OFL (tiếng Việt)
if has blender; then   # Blender 5.3 dưới dạng module Python (bpy) — cầu nối Cycles cho poster/thumbnail/insert chân thực
  if [ ! -x "$OPT/blender-venv/bin/python" ] || ! "$OPT/blender-venv/bin/python" -c "import bpy" 2>/dev/null; then
    if command -v uv >/dev/null; then uv venv -q --python 3.13 "$OPT/blender-venv" && uv pip install -q --python "$OPT/blender-venv/bin/python" "bpy==5.3.1" numpy
    else python3.13 -m venv "$OPT/blender-venv" && "$OPT/blender-venv/bin/pip" install -q "bpy==5.3.1" numpy; fi
  fi
  echo "✓ $("$OPT/blender-venv/bin/python" -c 'import bpy;print("Blender", bpy.app.version_string)' 2>/dev/null | tail -1)"
fi
echo "Xong. Mỗi shell: . $KIT/env.sh"
