#!/bin/sh
# try.sh <phim> — biên dịch thử + kiểm khung hình (độ dài ước theo số đo giọng thật)
. /home/claude/w30/env.sh; export LIB SPEED=.90; cd $KIT; python3 films/_lib/compile.py films/$1 --fake > /tmp/try_$1.log || { cat /tmp/try_$1.log; exit 1; }
grep -q '^thoai: *2' films/$1/film.txt && (cd films/$1 && python3 ../_lib/direct.py > /dev/null) && python3 films/_lib/compile.py films/$1 || cat /tmp/try_$1.log
[ "$2" = len ] || node films/_lib/check.mjs films/$1 2>&1 | grep -v "404\|note\|optional" | cut -c1-230
