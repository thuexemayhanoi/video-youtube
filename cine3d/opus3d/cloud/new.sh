#!/bin/sh
# new.sh <thư mục phim> — tạo khung phim dùng bộ máy _lib
D=/home/claude/w30/kit/films/$1; mkdir -p $D; [ -e $D/_kit ] || ln -s ../.. $D/_kit; [ -e $D/index.html ] || cp /home/claude/w30/kit/films/thach-sung/index.html $D/
