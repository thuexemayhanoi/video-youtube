#!/bin/sh
# Hoàn thiện một phong cách: ghép shot → mux nhạc/giọng (−14 LUFS, grain theo preset) → poster → QA tự động.
#   sh tools/finish.sh <film> <style> [poster_t]
# Cần: LIB (thư viện Lemo-Opuscar), ffmpeg 7+ trên PATH, out/mix_<style>.wav đã có (python mix.py <style>).
set -e
KIT=$(cd "$(dirname "$0")/.." && pwd)
FILM=$(cd "$1" && pwd); ST=$2; PT=${3:-12.0}
LIB=${LIB:-${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}}; export LIB
NAME=$(basename "$FILM")
GRAIN=$(sed -n "s/.*grain: \([0-9.]*\).*/\1/p" "$KIT/engine/presets/$ST.js" | head -1); GRAIN=${GRAIN:-0}
FPS=$(python3 -c "import json;print(json.load(open('$FILM/timeline.json'))['fps'])")
DUR=$(python3 -c "import json;print(json.load(open('$FILM/timeline.json'))['dur'])")
D=$FILM/deliver/$ST; mkdir -p "$D"
node "$KIT/tools/render_queue.mjs" concat "$FILM" --style "$ST"
[ -f "$FILM/out/mix_$ST.wav" ] || { echo "thiếu $FILM/out/mix_$ST.wav — chạy: python mix.py $ST"; exit 1; }
sh "$LIB/core/render/mux.sh" "$FILM/renders/$ST/video.mp4" "$FILM/out/mix_$ST.wav" "$D/${NAME}_$ST.mp4" "$FPS" "$GRAIN"
( cd "$LIB" && LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/still.mjs "$FILM" "$PT" --q "style=$ST" --out "$D" --prefix poster_ >/dev/null 2>&1 ) && mv "$D/poster_$PT.jpg" "$D/poster.jpg" || true
cp "$FILM/subtitles_vi.srt" "$D/subtitles_vi.srt" 2>/dev/null || true
# —— QA ——
F="$D/${NAME}_$ST.mp4"
frames=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$F")
lufs=$(ffmpeg -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | sed -n 's/^ *I: *\(-*[0-9.]*\) LUFS/\1/p' | tail -1)
tp=$(ffmpeg -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | sed -n 's/^ *Peak: *\(-*[0-9.]*\) dBFS/\1/p' | tail -1)
black=$(ffmpeg -nostats -i "$F" -vf blackdetect=d=0.25:pic_th=0.97 -an -f null - 2>&1 | grep -c "black_start" || true)
size=$(du -m "$F" | cut -f1)
exp=$(python3 -c "print(round($DUR*$FPS))")
ok=PASS; [ "$frames" = "$exp" ] || ok=FAIL
python3 - "$D/qa.json" <<EOF
import json, sys
json.dump({"style": "$ST", "file": "$F", "frames": int("$frames"), "expected_frames": int("$exp"), "integrated_lufs": float("${lufs:-0}"), "true_peak_dbfs": float("${tp:-0}"),
  "black_segments_over_0_25s": int("$black"), "size_mb": int("$size"), "grain": float("$GRAIN"), "result": "$ok"}, open(sys.argv[1], "w"), indent=1)
EOF
echo "QA $ST: $ok · $frames/$exp khung · ${lufs} LUFS · peak ${tp} dBFS · đoạn đen>0.25s: $black · ${size} MB → $F"
