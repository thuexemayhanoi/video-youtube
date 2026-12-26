#!/bin/bash
# take_h08.sh <h08-xx> — tải tuyển tập, trả lại bìa, hạ đỉnh nếu cần, đóng gói SEO
cd /home/claude/w30; for k in "$@"; do bash cloud/fetch.sh $k; cp h08cov/$k.jpg res/$k/thumb.jpg; cp h08cov/card-${k#h08-}.png res/$k/card.png; [ -s res/$k/$k.mp4 ] || { echo THIẾU; continue; }; bash cloud/peakfix.sh res/$k/$k.mp4 128k; python3 seo/h08.py $k; ls -la pack/${k^^}_* | awk '{print $5,$9}'; done
