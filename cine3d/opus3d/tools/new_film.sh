#!/bin/sh
# Tạo phim mới từ khung "cay-khe": sh tools/new_film.sh <ten-phim>  → films/<ten-phim>/ (giữ engine + kit, thay kịch bản/cảnh)
set -e
KIT=$(cd "$(dirname "$0")/.." && pwd); N=$1; [ -n "$N" ] || { echo "usage: new_film.sh <ten-phim>"; exit 2; }
D=$KIT/films/$N; [ -e "$D" ] && { echo "$D đã có"; exit 1; }
[ -f "$KIT/films/cay-khe/scene.js" ] || { echo "cần khung films/cay-khe (giữ riêng, không có trong repo): tải cay-khe_source.zip từ Drive Cine3D, unzip -d $KIT/films/ rồi ln -s ../.. $KIT/films/cay-khe/_kit"; exit 1; }
mkdir -p "$D/voice" && cd "$D" && ln -s ../.. _kit
for f in index.html scene.js timeline.json script.md cast.json prep.py mix.py; do cp "$KIT/films/cay-khe/$f" "$D/"; done
echo "→ $D: sửa script.md/cast.json → vtts synth → timeline.json (shots + voice.at) → prep.py → scene.js (dựng cảnh bằng kit) → tools/render_queue.mjs"
