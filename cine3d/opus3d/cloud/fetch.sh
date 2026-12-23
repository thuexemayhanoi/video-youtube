#!/bin/bash
# fetch.sh <phim> [tag] — tải + mở gói kết quả c3-<phim> → res/<phim>
set -eu; F=$1; W=/home/claude/w30; RP=thuexemayhanoi/video-youtube; R=$W/res/$F; T=${2:-c3-$F}; rm -rf "$R"; mkdir -p "$R"
A=$(gh api "repos/$RP/releases/tags/$T" --jq '.assets[]|select(.name|endswith(".out.enc"))|.id')
gh api "repos/$RP/releases/assets/$A" -H "Accept: application/octet-stream" > "$R/p.enc" 2>/dev/null
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:$W/keys/run.key -in "$R/p.enc" | tar -xf - -C "$R"; rm -f "$R/p.enc"; touch "$W/res/.got_$T.$(gh api "repos/$RP/releases/tags/$T" --jq .id)"; cat "$R/status.txt"
