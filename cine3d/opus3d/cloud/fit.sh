#!/bin/bash
# fit.sh <mp4> [crf] — nén lại cho ≤ 390 MB (giới hạn gửi tệp 400 MiB), giữ 1080p, giữ nguyên tiếng
f=$1; c=${2:-21.5}; o=${f%.mp4}.fit.mp4; ffmpeg -v error -y -i "$f" -map 0 -c:a copy -c:v libx264 -preset fast -tune animation -crf $c -g 48 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -maxrate 9M -bufsize 18M -movflags +faststart "$o"
s=$(du -m "$o" | cut -f1); echo "$(basename $f): $(du -m "$f" | cut -f1) → $s MB"; [ $s -le 390 ] && mv "$o" "$f"
