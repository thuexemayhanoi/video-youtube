#!/bin/sh
# look.sh <phim> [số ảnh] — bảng ảnh rải đều cả phim (giữa từng khung hình)
. /home/claude/w30/env.sh; cd $KIT; N=${2:-24}; O=/home/claude/w30/stills/$1; rm -rf $O
T=$(python3 -c "
import json;F=json.load(open('films/$1/film.json'));S=F['shots'];n=$N;print(' '.join(f\"{(S[i]['t0']+S[i]['t1'])/2:.2f}\" for i in sorted({round(k*(len(S)-1)/(n-1)) for k in range(n)})))")
node $LIB/core/render/still.mjs films/$1 $T --size 960x540 --q q=fast --out $O 2>&1 | grep -iE "error" | grep -v 404 | head -3; cd ../stills; ./sheet.sh $O $1.jpg 4
