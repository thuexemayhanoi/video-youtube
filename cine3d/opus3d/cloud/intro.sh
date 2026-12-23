#!/bin/bash
# intro.sh <phim> [0 = chỉ ảnh bìa] — thay cảnh bìa (≈ 3 giây đầu) trong res/<phim>/<phim>.mp4 bằng dàn cảnh @intro mới trong film.txt, làm lại thumb.jpg
set -eu; . /home/claude/w30/env.sh; F=$1; W=/home/claude/w30; R=$W/res/$F; K=$KIT; T=$K/films/_fx_$F; rm -rf $T; mkdir -p $T/s; ln -s ../.. $T/_kit; cp $K/films/$F/index.html $T/
python3 $K/films/_lib/compile.py $K/films/$F --fake > /dev/null
python3 - $K/films/$F/film.json $R/film.json $T/film.json <<'P'
import json, sys
N, O = (json.load(open(p)) for p in sys.argv[1:3]); z = lambda L: [k for k in L if k.get('scene') == 0]; r = lambda L: [k for k in L if k.get('scene') != 0]
assert abs(N['scenes'][0]['t1'] - O['scenes'][0]['t1']) < .01
O['cast'].update({k: v for k, v in N['cast'].items() if k not in O['cast']})
for c in O['cast']: O['tracks'][c] = z(N['tracks'].get(c, [])) + r(O['tracks'].get(c, []))
for k in ('shots', 'props', 'fx', 'crowd'):
    if isinstance(O.get(k), list): O[k] = z(N[k]) + r(O[k])
for i, s in enumerate(O['shots']): assert s['idx'] == i
O['scenes'][0] = N['scenes'][0]; json.dump(O, open(sys.argv[3], 'w'), ensure_ascii=False)
P
cd $K; TT=${3:-1.3}; node "$LIB/core/render/still.mjs" films/_fx_$F $TT --size 1280x720 --q 'q=final&thumb=1' --prefix th_ --out $T/s > /dev/null 2>&1; ffmpeg -v error -y -i $T/s/th_$TT.jpg -vf "eq=saturation=1.1:contrast=1.04,unsharp=5:5:0.4" -q:v 2 $R/thumb.jpg
[ "${2:-1}" = 0 ] && { rm -rf $T; exit 0; }
N=$(ffprobe -v error -select_streams v:0 -read_intervals %+12 -show_entries packet=pts_time,flags -of csv=p=0 $R/$F.mp4 | awk -F, '$2 ~ /K/ {f=int($1*24+.5); if (f>=68) {print f; exit}}'); TO=$(python3 -c "print(f'{$N/24:.6f}')")
node "$LIB/core/render/video.mjs" films/_fx_$F --fps 24 --workers 2 --size 1920x1080 --q "style=cel&q=fast&from=0&to=$TO" --out $T/a.mp4 > $T/a.log 2>&1
X="-c:v libx264 -preset medium -tune animation -crf 19 -g 48 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -v error -y -i $T/a.mp4 -an $X -video_track_timescale 12288 $T/a2.mp4; ffmpeg -v error -y -ss $(python3 -c "print($N/24+1e-6)") -i $R/$F.mp4 -an -c copy -video_track_timescale 12288 $T/b2.mp4
printf "file '%s'\nfile '%s'\n" $T/a2.mp4 $T/b2.mp4 > $T/l.txt; ffmpeg -v error -y -f concat -safe 0 -i $T/l.txt -i $R/$F.mp4 -map 0:v -map 1:a -c copy -video_track_timescale 12288 -movflags +faststart $T/o.mp4
C() { ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets,duration -of csv=p=0 $1; }; echo "khung thay: $N · trước $(C $R/$F.mp4) · sau $(C $T/o.mp4)"
[ "$(C $R/$F.mp4)" = "$(C $T/o.mp4)" ] || { echo "LỆCH KHUNG, giữ bản cũ"; cp $T/o.mp4 /tmp/o.mp4; cp $T/a2.mp4 $T/b2.mp4 /tmp/; exit 1; }; ffmpeg -v error -xerror -t 12 -i $T/o.mp4 -f null - && cp $T/o.mp4 $R/$F.mp4; ffmpeg -v error -y -i $R/$F.mp4 -vf "select='eq(n,40)+eq(n,$((N-1)))+eq(n,$N)+eq(n,$((N+40)))',scale=640:360,tile=4x1" -fps_mode passthrough -frames:v 1 -q:v 3 $R/intro.jpg; rm -rf $T
