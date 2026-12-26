#!/bin/bash
# peakfix.sh <mp4> — đỉnh > -1 dBFS: hạ đỉnh bằng limiter, giữ nguyên hình
f=$1; B=${2:-192k}; p=$(ffmpeg -nostdin -v info -i "$f" -map 0:a -af volumedetect -f null - 2>&1 | grep -o "max_volume: [-0-9.]*" | cut -d' ' -f2); awk "BEGIN{exit !($p>-1)}" || { echo "$(basename $f) đỉnh $p ok"; exit; }
ffmpeg -nostdin -v error -y -i "$f" -map 0:v -map 0:a -c:v copy -af "alimiter=limit=0.7:attack=3:release=60:level=0" -c:a aac -b:a $B -aac_pns 0 -movflags +faststart "$f.tmp.mp4" && mv "$f.tmp.mp4" "$f"; echo "$(basename $f) đỉnh $p → $(ffmpeg -nostdin -v info -i "$f" -map 0:a -af volumedetect -f null - 2>&1 | grep -o "max_volume: [-0-9.]*")"
