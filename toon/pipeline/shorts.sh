#!/bin/sh
# shorts.sh <ID> : one vertical YouTube Short (1080x1920, 40-55 s) from a delivered Toon Universe episode.
#   1. timeline: reuse the episode work dir, else rebuild voices + timeline from the screenplay (must match the delivered
#      final.mp4 to within 0.1 s, so the episode's own mixed audio can be reused)
#   2. pick the moment (shorts.py pick), render it natively in 9:16 (engine vert=1: camera follows the speaker, word-by-word
#      captions, 3 s hook title from the episode thumbnail text, end card)
#   3. audio = the episode's final mix for the same span (fades, -14 LUFS), mux, QA, metadata (shorts.py meta)
# PICK_UNTIL (timeline s): keep the Short before a local voice/mix offset step found by drift_check.py
# TIMING_TOL (s, default .1): raise only after drift_check.py shows the voice track stays aligned inside the film
# env: LEMO (Lemo-Opuscar checkout), DELIVER (/root/toon/deliver), SHORTS (/root/toon/shorts), WORKERS (3)
set -eu
ID="$1"; HERE=$(cd "$(dirname "$0")" && pwd); TOON=$(dirname "$HERE")
LEMO="${LEMO:-/root/lemo-opuscar}"; PY="${PY:-$LEMO/.venv/bin/python}"; WORKERS="${WORKERS:-3}"
D="${DELIVER:-/root/toon/deliver}/$ID"; SH="${SHORTS:-/root/toon/shorts}"; SW="$SH/work/$ID"; OUT="$SH/out/$ID"
log() { echo "[$(date -u +%H:%M:%S)] $ID short: $*"; }
mkdir -p "$SW/page" "$OUT"
[ -s "$D/final.mp4" ] && [ -s "$D/hook.json" ] || { echo "no delivered episode in $D" >&2; exit 2; }
SP="$D/screenplay.json"; [ -f "/root/toon/restyled/$ID/screenplay.json" ] && SP="/root/toon/restyled/$ID/screenplay.json"
if [ -s "/root/toon/work/$ID/timeline.json" ] && [ -s "/root/toon/work/$ID/voices/lips.json" ]; then WD="/root/toon/work/$ID"
elif [ -s "$SW/timeline.json" ] && [ -s "$SW/voices/lips.json" ] && [ "${FORCE:-0}" != 1 ]; then WD="$SW"; log "timeline cached"
else WD="$SW"; log "voices"; $PY "$HERE/voices.py" "$SP" "$WD" >/dev/null; log "timeline"; $PY "$HERE/timeline.py" "$SP" "$WD" >/dev/null; fi
FIN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$D/final.mp4")
python3 - "$WD/timeline.json" "$D/hook.json" "$FIN" <<'EOF'
import json,sys,os; T=json.load(open(sys.argv[1])); H=json.load(open(sys.argv[2])); d=T['dur']+H.get('audio_s',H['hook_s'])-float(sys.argv[3])
print(f"timing check: timeline+hook - final = {d:+.3f} s"); sys.exit(0 if abs(d) < float(os.environ.get('TIMING_TOL', '.1')) else 7)
EOF
STYLE=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['style'])" "$WD/timeline.json")
for f in "$TOON/engine/scifi"/*; do ln -sfn "$f" "$SW/page/$(basename "$f")"; done
ln -sfn "$WD/timeline.json" "$SW/page/timeline.json"; ln -sfn "$WD/voices/lips.json" "$SW/page/lips.json"
python3 "$HERE/shorts.py" pick "$WD/timeline.json" "$D/hook.json" ${PICK_UNTIL:+--until "$PICK_UNTIL"} > "$OUT/pick.json"
eval "$(python3 - "$OUT/pick.json" "$D/hook.json" <<'EOF'
import json,sys,urllib.parse as U; P=json.load(open(sys.argv[1])); H=json.load(open(sys.argv[2]))
q=U.urlencode({'vert':1,'from':P['from'],'len':P['len'],'hook':H.get('text',''),'cta':'FULL EPISODE|ON THE CHANNEL'},quote_via=U.quote)
print(f"FROM={P['from']}; LEN={P['len']}; FFROM={P['film_from']}; Q='{q}'")
EOF
)"
log "render $LEN s from $FROM ($STYLE)"
if [ -s "$SW/video.mp4" ] && [ "$(cat "$SW/q.txt" 2>/dev/null)" = "$Q" ] && [ "${FORCE:-0}" != 1 ]; then log "render cached"
else (cd "$LEMO" && node core/render/video.mjs "$SW/page" --fps 30 --workers "$WORKERS" --size 1080x1920 --q "$Q" --out "$SW/video.mp4") >"$SW/render.log" 2>&1; printf '%s' "$Q" > "$SW/q.txt"; fi
log "audio + mux"
FO=$(python3 -c "print(round($LEN-.6,3))")
MR=$(python3 -c "print(min(9000, int(56e6*8/1000/$LEN - 200)))")   # video kbps cap: whole file < 60 MB at any length
FFROM=$(python3 -c "print(round($FFROM + ${AUDIO_SHIFT:-0}, 3))")   # AUDIO_SHIFT (s): constant voice/mix offset measured by drift_check.py (lag ms -> -lag/1000)
ffmpeg -v error -y -ss "$FFROM" -t "$LEN" -i "$D/final.mp4" -vn -af "afade=t=in:d=0.08,afade=t=out:st=$FO:d=0.6,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.79:attack=1:release=50:level=false" -ar 48000 -ac 2 "$SW/audio.wav"
SLUG=$(python3 -c "import json,re,sys;t=json.load(open(sys.argv[1]))['youtube_title'].split(' | ')[0];print(re.sub(r'[^A-Za-z0-9]+','-',t).strip('-'))" "$D/metadata.json")
MP4="$OUT/${ID}-S1_${SLUG}_Short_1080x1920.mp4"
ffmpeg -v error -y -i "$SW/video.mp4" -i "$SW/audio.wav" -map 0:v -map 1:a -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 19 -maxrate "${MR}k" -bufsize "$((MR*2))k" -r 30 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart "$MP4"
ffmpeg -v error -y -ss 1.2 -i "$MP4" -frames:v 1 -q:v 2 "$OUT/${ID}-S1_cover_1080x1920.jpg"
python3 "$HERE/shorts.py" meta "$ID" "$D" "$OUT/pick.json" "$OUT" >/dev/null
# —— QA ——
python3 - "$MP4" "$OUT" <<'EOF'
import json,subprocess as S,sys,re,os
f,out=sys.argv[1],sys.argv[2]
pr=json.loads(S.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f],capture_output=True,text=True).stdout)
v=[s for s in pr['streams'] if s['codec_type']=='video'][0]; a=[s for s in pr['streams'] if s['codec_type']=='audio'][0]; d=float(pr['format']['duration'])
e=S.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-filter_complex','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1]); P=float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',e)[-1])
bl=S.run(['ffmpeg','-hide_banner','-i',f,'-vf','blackdetect=d=1:pix_th=0.08','-an','-f','null','-'],capture_output=True,text=True).stderr.count('black_start')
G=[('1080x1920 H.264 yuv420p 30 fps',v['codec_name']=='h264' and v['width']==1080 and v['height']==1920 and v['pix_fmt']=='yuv420p' and v['r_frame_rate']=='30/1',f"{v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['r_frame_rate']}"),
   ('Duration 40-56 s (Shorts < 60 s)',40<=d<=56,f'{d:.2f} s'),('AAC stereo 48 kHz',a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000',f"{a['codec_name']} {a['channels']}ch {a['sample_rate']}"),
   ('Loudness -14 +-1.5 LUFS, peak <= -1 dBFS',abs(I+14)<=1.5 and P<=-1,f'I={I} LUFS peak={P} dBFS'),('No black spans > 1 s',bl==0,f'{bl} spans'),
   ('Size < 60 MB',os.path.getsize(f)<60e6,f'{os.path.getsize(f)/1e6:.1f} MB'),
   ('Metadata + cover',os.path.exists(os.path.join(out,'short.md')) and any(x.endswith('_cover_1080x1920.jpg') for x in os.listdir(out)),'short.md, cover')]
Q={'file':os.path.basename(f),'status':'PASS' if all(g[1] for g in G) else 'FAIL','gates':[{'gate':g[0],'pass':g[1],'evidence':g[2]} for g in G]}
json.dump(Q,open(os.path.join(out,'qa.json'),'w'),indent=1); print(Q['status'],'|',' · '.join(g[2] for g in G))
EOF
log "done $MP4"
