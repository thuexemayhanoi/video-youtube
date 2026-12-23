#!/bin/bash
# wait.sh — chờ tối đa 9,3 phút, thoát ngay khi có release c3-* mới (chưa có trong res/)
R=thuexemayhanoi/video-youtube; end=$(( $(date +%s) + 480 ))
while :; do n=$(gh api "repos/$R/releases?per_page=60" --jq '.[]|select((.draft|not) and (.tag_name|startswith("c3-")))|"\(.tag_name).\(.id)"' 2>/dev/null); new=""; for t in $n; do [ -e /home/claude/w30/res/.got_$t ] || new="$new $t"; done
 [ -n "$new" ] && { echo "MỚI:$new"; break; }; [ $(date +%s) -ge $end ] && break; sleep 45; done; date +%T
for r in $(cat /home/claude/w30/cloud/runs.txt); do echo -n "$r "; gh api repos/$R/actions/runs/$r/jobs --jq '[.jobs[]|.status+"/"+(.conclusion//"")]|group_by(.)|map({(.[0]):length})|add'; done
