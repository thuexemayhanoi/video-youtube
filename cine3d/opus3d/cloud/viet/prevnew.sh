#!/bin/sh
# prevnew.sh <phim…> — ảnh các cảnh mới, mỗi phim một hàng tệp qa4/nw-<phim>.jpg
cd /home/claude/w30; for f in "$@"; do T=$(python3 newsc.py $f | cut -d' ' -f2-); sh fs.sh $f nw-$f 480x270 5 $T | tail -1; done
