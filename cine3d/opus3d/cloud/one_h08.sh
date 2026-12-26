#!/bin/bash
# one_h08.sh <h08-xx> — tải + đóng gói + ảnh soi /tmp/v-<h08-xx>.jpg + băm
cd /home/claude/w30; k=$1; bash cloud/take_h08.sh $k 2>&1 | grep -v "ghép:\|đủ 5\|lượt 1"; bash cloud/chk_h08.sh $k; bash up.sh ${k^^}
ffmpeg -nostdin -v error -y -i res/$k/sheet.jpg -i /tmp/chk.jpg -filter_complex "[0]scale=1760:-2[a];[1]scale=1760:-2[b];[a][b]vstack" /tmp/v-$k.jpg
