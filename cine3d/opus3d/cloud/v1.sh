#!/bin/sh
# v1.sh <phim thử> <ra> <cỡ> <cột> [chỉ số cảnh…] — chụp giữa cú máy đầu của từng cảnh
. /home/claude/w30/env.sh; cd /home/claude/w30/kit; python3 films/_lib/compile.py films/$1 --fake > /tmp/v1.log || { tail -3 /tmp/v1.log; exit 1; }
f=$1; o=$2; z=$3; c=$4; shift 4
T=$(python3 -c "
import json,sys;F=json.load(open('films/$f/film.json'));k=[int(x) for x in sys.argv[1:]] or range(1,len(F['scenes']))
S=F['shots'];print(*[round(next(s for s in S if s['scene']==i)['t0']+1.1,2) for i in k])" "$@"); cd ..; sh fs.sh $f $o $z $c $T
