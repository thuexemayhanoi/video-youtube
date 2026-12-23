#!/bin/bash
# take.sh <phim…> — tải, mở gói, đóng gói tên chuẩn, ghép ảnh duyệt (sheet + thumbnail)
cd /home/claude/w30; for f in "$@"; do echo "=== $f"; bash cloud/fetch.sh $f | grep -v "đo:\|mix xong" ; [ -s res/$f/$f.mp4 ] || { echo "THIẾU MP4"; continue; }
 ffmpeg -v error -y -i res/$f/sheet.jpg -i res/$f/thumb.jpg -filter_complex "[0]scale=1704:800[a];[1]scale=711:400,pad=711:800:0:0[b];[a][b]hstack" -q:v 3 res/$f/view.jpg; python3 seo/seo.py $f res/$f; done
