#!/bin/sh
# try.sh <phim> — biên dịch thử + kiểm khung hình
. /home/claude/w30/env.sh; export LIB; cd $KIT; python3 films/_lib/compile.py films/$1 --fake && node films/_lib/check.mjs films/$1 2>&1 | grep -v "404\|note\|optional" | cut -c1-230
