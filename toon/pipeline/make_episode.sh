#!/bin/sh
# Build one Toon Universe episode end to end from toon/episodes/<ID>/screenplay.json.
# usage: sh toon/pipeline/make_episode.sh <ID> [--preview FROM LEN]
# exit 4 = timeline runtime outside RT_MIN..RT_MAX (fix with write_screenplay --fit)
# env: TOON_EPISODES (screenplay root, default toon/episodes), LEMO (Lemo-Opuscar checkout), TOON_WORK (work root, default /root/toon/work), TOON_MUSIC (cue library root,
#      default toon/music), WORKERS (render workers, default 2), FPS (default 30), PY (python with numpy/scipy/soundfile/kokoro deps)
# Steps are cached: voices only re-synthesise changed lines; a finished final.mp4 is never rebuilt unless FORCE=1.
set -eu
ID="$1"; shift
HERE=$(cd "$(dirname "$0")" && pwd); TOON=$(dirname "$HERE")
LEMO="${LEMO:-$HOME/lemo-opuscar}"; PY="${PY:-$LEMO/.venv/bin/python}"
WD="${TOON_WORK:-/root/toon/work}/$ID"; SP="${TOON_EPISODES:-$TOON/episodes}/$ID/screenplay.json"
RT_MIN="${RT_MIN:-615}"; RT_MAX="${RT_MAX:-885}"   # QA gate is 600-900 s; keep a margin for credits/rounding
FPS="${FPS:-30}"; WORKERS="${WORKERS:-2}"
[ -f "$SP" ] || { echo "no screenplay: $SP" >&2; exit 2; }
STYLE=$($PY -c "import json,sys;print(json.load(open(sys.argv[1]))['style'])" "$SP")
case "$STYLE" in
  scifi-toon) ENGINE="$TOON/engine/scifi"; GRAIN=1 ;;
  rubber-hose|midcentury-toon|cel-anime-80s) ENGINE="$TOON/engine/scifi"; GRAIN=0 ;;
  *) ENGINE="$TOON/engine/$STYLE"; GRAIN=1 ;;
esac
[ -d "$ENGINE" ] || { echo "no engine for style $STYLE ($ENGINE)" >&2; exit 3; }
MUSIC="${TOON_MUSIC:-$TOON/music}/$STYLE"
mkdir -p "$WD/out" "$WD/page"
log() { echo "[$(date -u +%H:%M:%S)] $ID $*"; }

if [ -s "$WD/out/final.mp4" ] && [ "${FORCE:-0}" != 1 ] && [ "${1:-}" != --preview ]; then log "final.mp4 exists, skip (FORCE=1 to rebuild)"; exit 0; fi

log "voices"; $PY "$HERE/voices.py" "$SP" "$WD"
log "timeline"; $PY "$HERE/timeline.py" "$SP" "$WD"
DUR=$($PY -c "import json,sys;print(round(json.load(open(sys.argv[1]))['dur']))" "$WD/timeline.json"); echo "$DUR" > "$WD/timeline_dur"
if [ "$DUR" -lt "$RT_MIN" ] || [ "$DUR" -gt "$RT_MAX" ]; then
  log "runtime ${DUR}s outside ${RT_MIN}-${RT_MAX}s: screenplay needs a length fit"; [ "${1:-}" = --preview ] || exit 4; fi
for f in index.html film.js rig.js sets.js sets2.js objects.js props.js toon.js look.js fonts; do ln -sfn "$ENGINE/$f" "$WD/page/$f"; done
ln -sfn ../timeline.json "$WD/page/timeline.json"; ln -sfn ../voices/lips.json "$WD/page/lips.json"
log "mix"; $PY "$HERE/mix.py" "$WD" "$MUSIC"

if [ "${1:-}" = --preview ]; then
  FROM="$2"; LEN="$3"; log "preview $FROM+$LEN s"
  (cd "$LEMO" && node core/render/video.mjs "$WD/page" --fps "$FPS" --workers "$WORKERS" --q "from=$FROM&len=$LEN" --out "$WD/out/preview_video.mp4")
  ffmpeg -v error -y -ss "$FROM" -t "$LEN" -i "$WD/mix.wav" "$WD/out/preview_mix.wav"
  (cd "$LEMO" && sh core/render/mux.sh "$WD/out/preview_video.mp4" "$WD/out/preview_mix.wav" "$WD/out/preview.mp4" "$FPS" "$GRAIN")
  exit 0
fi

T0=$(date +%s)
log "render video ($WORKERS workers, $FPS fps)"
(cd "$LEMO" && node core/render/video.mjs "$WD/page" --fps "$FPS" --workers "$WORKERS" --out "$WD/out/video.mp4")
T1=$(date +%s)
log "mux"; (cd "$LEMO" && LEMO_COLOR=bt709 sh core/render/mux.sh "$WD/out/video.mp4" "$WD/mix.wav" "$WD/out/final.mp4" "$FPS" "$GRAIN")
log "metadata + captions"; $PY "$HERE/post.py" meta "$ID" "$WD"
THUMB=$($PY -c "
import json,sys; S=json.load(open(sys.argv[1])); T=json.load(open(sys.argv[2])); th=S.get('thumb',{})
key=th.get('line',''); t=next((l['t0']+0.6 for l in T['lines'] if key and key.lower() in l['text'].lower()), T['dur']*0.3)
print(f\"{t:.2f}\t{th.get('text', S['title'])}\")" "$SP" "$WD/timeline.json")
TT=$(printf '%s' "$THUMB" | cut -f1); TX=$(printf '%s' "$THUMB" | cut -f2)
log "thumbnail t=$TT"
(cd "$LEMO" && node core/render/still.mjs "$WD/page" "$TT" --q "thumb=$TX" --prefix thumb_ --out "$WD/out/thumbs")
ffmpeg -v error -y -i "$(ls "$WD"/out/thumbs/thumb_* | head -1)" -vf scale=1280:720:flags=lanczos -q:v 3 "$WD/out/thumbnail.jpg"
log "qa"; $PY "$HERE/post.py" qa "$ID" "$WD" "$WD/out/final.mp4" || true
echo "{\"render_s\": $((T1 - T0)), \"workers\": $WORKERS, \"fps\": $FPS}" > "$WD/out/bench.json"
log "done render=$((T1 - T0))s"
