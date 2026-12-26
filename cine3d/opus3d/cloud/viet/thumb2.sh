#!/bin/bash
# thumb2.sh <phim> <giây> <tk cỡ chữ> <ty mép trên khung> — vẽ lại thumbnail → res/<phim>/thumb.jpg (bản cũ giữ thumb_old.jpg)
. /home/claude/w30/gpu.env; cd /home/claude/w30/kit; f=$1; O=/home/claude/w30/res/$f; [ -f $O/thumb_old.jpg ] || cp $O/thumb.jpg $O/thumb_old.jpg
timeout 300 node "$LIB/core/render/still.mjs" films/$f $2 --size 1280x720 --q "q=final&thumb=1&tk=$3&ty=$4" --prefix th_ --out $O >/dev/null 2>&1; ffmpeg -nostdin -v error -y -i $O/th_$2.jpg -vf "eq=saturation=1.1:contrast=1.04,unsharp=5:5:0.4" -q:v 2 $O/thumb.jpg && rm -f $O/th_$2.jpg; ls -la $O/thumb.jpg | awk '{print $5,$9}'
