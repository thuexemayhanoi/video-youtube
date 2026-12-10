#!/bin/sh
# Pilot "2:17" (Manga Panels): gen/ drawings → Real-ESRGAN anime ×4 (BSD-3) → screentone img/ → events → mix → picture → master → readcheck.
# Needs: Lemo-Opuscar pinned + deps (setup.sh deps music, setup.sh demo manga-panels), production-kit imagegen + ffmpeg (FFmpeg 7+ on PATH).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
PY=${PY:-"$LIB/.venv/bin/python"}; export PY
SD=${SDCPP_HOME:?". production-kit/env.sh first"}; WORKERS=${WORKERS:-2}
DEMO="$LIB/styles/manga-panels/demo"
[ -f "$DEMO/kit.js" ] || { echo "run: sh $LIB/plugin/skills/lemo-opuscar/scripts/setup.sh demo manga-panels"; exit 1; }
cp "$DEMO/kit.js" "$HERE/kit.js"; mkdir -p "$HERE/tools" "$HERE/out" "$HERE/img" "$HERE/up"; cp "$DEMO/tools/prep.py" "$HERE/tools/prep.py"   # MIT code, copied per build
UPM="$SD/models/RealESRGAN_x4plus_anime_6B.pth"
[ -s "$UPM" ] || curl -fsSL -o "$UPM" https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth
echo "f872d837d3c90ed2e05227bed711af5671a6fd1c9f7d7e91c911a61f155e99da  $UPM" | sha256sum -c --quiet
g() { ls "$HERE"/gen/$1_*.png 2>/dev/null | grep -v -e wrongaspect -e '\.ref' | tail -1; }
up() { [ -s "$HERE/up/$1.png" ] || "$SD/bin/sd-cli" -M upscale --upscale-model "$UPM" -i "$(g $1)" -o "$HERE/up/$1.png" >/dev/null 2>&1; }
p() { n=$1; shift; up $n; "$PY" "$HERE/tools/prep.py" "$HERE/up/$n.png" "$@"; }
if [ -z "$SKIP_PREP" ]; then
  p station_bg station --width 2300 --cell 7
  p train      train   --width 2300 --cell 7
  p mio_run    run     --key --width 1500 --cell 7 --lo .2
  p mio_ref    ready   --key --width 1100 --cell 7 --lo .2
  p mio_eye    eye     --width 2100 --cell 8
  p mio_back   back    --key --width 700 --cell 5 --lo .25
  "$PY" "$HERE/tools/prep.py" "$HERE/up/mio_ref.png" hand   --crop ${HAND_CROP:-200,820,1500,1360} --width 1500 --cell 7 --lo .2
  "$PY" "$HERE/tools/prep.py" "$HERE/up/mio_ref.png" ticket --crop ${TICKET_CROP:-430,820,860,1260} --width 600 --cell 6 --lo .2
fi
sh "$HERE/tools/fonts.sh" >/dev/null
cd "$LIB"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 30 --workers "$WORKERS" --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/pilot-2-17.mp4" 30 1
node core/render/readcheck.mjs "$HERE" > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
echo "done: $HERE/out/pilot-2-17.mp4"
