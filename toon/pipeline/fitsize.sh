#!/bin/sh
# Keep the delivered film under the app/connector upload ceiling (default 480 MiB): if larger, re-encode the picture with
# x264 capped at the bitrate that fits (audio copied). Grain/scanline styles otherwise reach 560-1100 MiB; app delivery limit is 400 MiB.
# usage: sh fitsize.sh <film.mp4> [max_mib]
set -eu
F="$1"; MAX=${2:-380}; T="${F%.mp4}.fit.mp4"
S=$(stat -c %s "$F"); [ "$S" -le $((MAX * 1048576)) ] && { echo "fitsize: $((S / 1048576)) MiB, ok"; exit 0; }
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
AB=$(ffprobe -v error -select_streams a:0 -show_entries stream=bit_rate -of csv=p=0 "$F")
VK=$(python3 -c "print(int(($MAX*1048576*8*0.97/$D - $AB)/1000))")
ffmpeg -nostdin -loglevel error -y -i "$F" -map 0 -c:v libx264 -preset "${PRESET:-medium}" -crf 19 -maxrate ${VK}k -bufsize $((VK*2))k \
  -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a copy -movflags +faststart "$T"
mv "$T" "$F"; echo "fitsize: $((S / 1048576)) -> $(( $(stat -c %s "$F") / 1048576 )) MiB (video capped at ${VK}k)"
