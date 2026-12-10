#!/bin/sh
# Safety net after mux: if the film's integrated loudness is off -14 LUFS by more than 1 LU, re-encode the audio only
# (two-pass linear loudnorm to -14 LUFS / TP -1, picture stream copied). usage: sh loudfix.sh <film.mp4>
set -eu
F="$1"; T="${F%.mp4}.loudfix.mp4"
I=$(ffmpeg -hide_banner -nostats -i "$F" -vn -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
python3 -c "import sys; sys.exit(0 if abs(float('$I') + 14) > 1 else 1)" || { echo "loudfix: I=$I LUFS, ok"; exit 0; }
M=$(ffmpeg -hide_banner -nostats -i "$F" -vn -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
AF="loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000"
ffmpeg -nostdin -loglevel error -y -i "$F" -map 0 -c:v copy -af "$AF" -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$T"
mv "$T" "$F"
I2=$(ffmpeg -hide_banner -nostats -i "$F" -vn -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
echo "loudfix: I=$I -> $I2 LUFS (audio re-encoded, picture copied)"
