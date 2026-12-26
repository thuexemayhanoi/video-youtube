#!/bin/bash
# runner.sh <phim> — làm trọn một phim trên máy GitHub: lồng tiếng → dàn cảnh → mix → render 1080p → ghép + chuẩn âm → QA. Chỉ in trạng thái, không in lời thoại.
set -u; W=$(cd "$(dirname "$0")" && pwd); ID=$1; K=$W/kit; F=$K/films/$ID; O=$W/out; mkdir -p "$O"; L=$O/build.log; T0=$(date +%s)
export KIT=$K LIB MUSIC; VPY=$HOME/.vieneu-tts/venv/bin/python; VT=$W/vieneu-tts/scripts/vieneu_tts.py; SIZE=${SIZE:-1920x1080}; NA=${NA:-4}
say() { echo "[$(( $(date +%s) - T0 )) s] $*"; echo "[$(( $(date +%s) - T0 )) s] $*" >> "$O/status.txt"; }
die() { say "LỖI ở bước $1"; exit 1; }
ICD=$(ls /usr/share/vulkan/icd.d/lvp_icd*.json 2>/dev/null | head -1); RD=sw
swr() { RD=sw; SIZE=1600x900; NA=4; unset VK_ICD_FILENAMES GALLIVM_PERF LP_PERF LP_NUM_THREADS LEMO_ANGLE; say "trình vẽ: SwiftShader, 900p"; }
[ -n "$ICD" ] && { export LEMO_ANGLE=vulkan VK_ICD_FILENAMES=$ICD GALLIVM_PERF=no_aos_sampling LP_PERF=no_rast_linear; RD=lvp; } || swr
cd "$F" || die "thư mục phim"
export SPEED=.90 GAPMAX=1.2   # đọc chậm hơn một chút cho trẻ nhỏ; thiếu 12 phút thì nới nhịp nghỉ thêm
if grep -q '^lang: *en' film.txt; then   # phim tiếng Anh: giọng Kokoro; chưa đủ 12 phút thì đọc chậm lại thay vì kéo dài khoảng lặng
python3 ../_lib/compile.py . --fake >> "$L" 2>&1 && python3 ../_lib/direct.py >> "$L" 2>&1 || die "kịch bản"
for SPEED in .95 .90 .86; do export SPEED GAPMAX=1.1
python3 -W ignore ../_lib/say_en.py > say.out 2>> "$L" || { cat say.out >> "$L"; die "giọng"; }
python3 ../_lib/compile.py . >> "$L" 2>&1 || die "ghép giọng"
D=$(python3 -c "import json;print(round(json.load(open('film.json'))['dur']))"); say "nhịp đọc $SPEED: $D giây"; [ "$D" -ge 721 ] && break; done
python3 -c "import json;r=json.load(open('voice/takes.json'));json.dump({'cer':round(sum(x[4] for x in r)/len(r),3),'bad':[[x[0],x[4],x[1],x[5]] for x in r if x[4]>.12]},open('$O/asr.json','w'))"
elif grep -q '^thoai: *2' film.txt; then   # thoại v2: đạo diễn từng câu, đọc nhiều lần rồi chọn (docs/DIALOGUE.md)
$VPY -W ignore -c "import pyworld" 2>/dev/null || python3 -m pip --python "$VPY" install -q "setuptools<80" pyworld >> "$L" 2>&1 || die "cài pyworld"
{ python3 ../_lib/compile.py . --fake && python3 ../_lib/direct.py; } >> "$L" 2>&1 || die "kịch bản"
VTTS=$W/vieneu-tts/scripts $VPY -I -W ignore ../_lib/say.py > say.out 2>> "$L" || { cat say.out >> "$L"; die "giọng"; }
python3 -c "import json;r=json.load(open('voice/takes.json'));json.dump({'cer':round(sum(x[4] for x in r)/len(r),3),'bad':[x[0] for x in r if x[4]>.3]},open('$O/asr.json','w'))"
python3 ../_lib/compile.py . >> "$L" 2>&1 || die "ghép giọng"
else
{ python3 ../_lib/compile.py . --fake && python3 "$W/parts.py" split; } >> "$L" 2>&1 || die "kịch bản"
$VPY -I "$VT" lines lines.json voice --speed 0.88 > tts.out 2> tts.log; [ $? = 1 ] && { cat tts.log >> "$L"; die "giọng"; }
$VPY "$W/asrqa.py" > "$O/asr.json" 2>> "$L" || die "nghe lại"
if [ "$(cat voice/bad.json)" != "[]" ]; then
  python3 -c "import json;b=set(json.load(open('voice/bad.json')));json.dump([l for l in json.load(open('lines.json')) if l['id'] in b],open('lines_bad.json','w'),ensure_ascii=False)"
  $VPY -I "$VT" lines lines_bad.json voice --speed 0.88 --asr --asr-model small --seed 777 >> tts.out 2>> tts.log; fi
{ python3 "$W/parts.py" join && python3 ../_lib/compile.py .; } >> "$L" 2>&1 || die "ghép giọng"
fi
say "giọng xong ($(python3 -c "import json;d=json.load(open('$O/asr.json'));print('sai số nghe lại',d['cer'],'· câu đọc lại',len(d['bad']))"))"
python3 ../_lib/mix.py >> "$L" 2>&1 || die "mix"; say "mix xong"
cd "$K"; node films/_lib/check.mjs "films/$ID" > "$O/check.txt" 2>&1; say "kiểm khung: $(grep -o '[0-9]* khung hình.*' "$O/check.txt" | head -1)"
# Trình vẽ: lavapipe (Mesa) nhanh hơn SwiftShader khoảng 4 lần trên cùng cảnh; đo vài cách chia luồng ngay trên máy này rồi chọn cách nhanh nhất
bench() { rm -f /tmp/b*.mp4; [ "$2" = - ] && unset LP_NUM_THREADS || export LP_NUM_THREADS=$2; b=$(date +%s%N)
  for i in $(seq "$1"); do node "$LIB/core/render/video.mjs" "$F" --fps 24 --workers 1 --size "$SIZE" --q "style=cel&q=fast&from=$((60 + i * 40))&to=$((62 + i * 40))" --out "/tmp/b$i.mp4" > "/tmp/b$i.log" 2>&1 & done; wait
  MS=$(( ($(date +%s%N) - b) / 1000000 / (48 * $1) )); say "đo: $1 tác nhân, luồng $2: $MS ms/khung · $(grep -o 'llvmpipe\|SwiftShader' /tmp/b1.log | head -1)"; }
if [ "$RD" = lvp ]; then BEST=999999; for c in "4 0" "4 1" "2 2"; do set -- $c; bench $c; for i in $(seq "$1"); do [ -s "/tmp/b$i.mp4" ] || MS=999999; done; [ "$MS" -lt "$BEST" ] && { BEST=$MS; NA=$1; LPN=$2; }; done
  if [ "$BEST" = 999999 ]; then swr; else export LP_NUM_THREADS=$LPN; say "chọn $NA tác nhân, luồng $LPN"; fi; fi
rm -f /tmp/b*.mp4
python3 - "$F" "$SIZE" <<'P' || die "chia khúc"
import json, sys, os
F, size = sys.argv[1:3]; J = json.load(open(F + '/film.json')); n = round(J['dur'] * 24); R = F + '/renders'; os.makedirs(R + '/jobs', exist_ok=True); m = max(1, round(n / 600)); c = [round(i * n / m) for i in range(m + 1)]
json.dump({'film': os.path.basename(F), 'fps': 24, 'size': size, 'frames': n, 'jobs': [{'id': f'cel__c{i:03d}', 'style': 'cel', 'shot': f'c{i:03d}', 'from': a / 24, 'to': b / 24, 'frames': b - a, 'out': f'renders/cel/shots/c{i:03d}.mp4', 'q': f'style=cel&q=fast&from={a/24:.6f}&to={b/24:.6f}'} for i, (a, b) in enumerate(zip(c, c[1:]))]}, open(R + '/queue.json', 'w'))
P
miss() { python3 -c "import json,os;Q=json.load(open('$F/renders/queue.json'));print(sum(not os.path.exists('$F/'+j['out']) for j in Q['jobs']))"; }
for r in 1 2 3; do for i in $(seq "$NA"); do node tools/render_queue.mjs work "films/$ID" --agent "A$i" >> "$O/render$i.log" 2>&1 & done; wait; [ "$(miss)" = 0 ] && break; say "còn thiếu $(miss) khúc, chạy lại"; done
[ "$(miss)" = 0 ] || die "render"; say "render xong"
cd "$F"; python3 -c "
import json;Q=json.load(open('renders/queue.json'));open('concat.txt','w').write(''.join(f\"file '$F/{j['out']}'\n\" for j in sorted(Q['jobs'],key=lambda j:j['id'])))"
ffmpeg -v error -y -f concat -safe 0 -i concat.txt -c copy video.mp4 >> "$L" 2>&1 || die "ghép hình"
M=$(ffmpeg -hide_banner -nostats -i out/mix.wav -af loudnorm=I=-14:TP=-3:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p'); g() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
AF="loudnorm=I=-14:TP=-3:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset),aresample=48000"
VF="scale=1920:1080:flags=lanczos+accurate_rnd,unsharp=5:5:0.45:5:5:0"; [ "$SIZE" = 1920x1080 ] && VF=null
V=$O/$ID.mp4; ffmpeg -v error -y -i video.mp4 -i out/mix.wav -map 0:v -map 1:a -vf "$VF,format=yuv420p" -c:v libx264 -preset medium -tune animation -crf 21 -g 48 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "$AF" -c:a aac -b:a 192k -aac_pns 0 -movflags +faststart "$V" >> "$L" 2>&1 || die "ghép tiếng"
cp film.json subtitles_*.srt "$O/"; cp voice/parts.json "$O/"
TI=$(python3 -c "import json;F=json.load(open('$F/film.json'));print(round(next((s['t0'] for s in F['scenes'] if s.get('intro')),0)+1.6,2))"); node "$LIB/core/render/still.mjs" "$F" $TI --size 1280x720 --q 'q=final&thumb=1' --prefix th_ --out "$O" >> "$L" 2>&1; mv "$O"/th_*.jpg "$O/th_1.6.jpg" 2>/dev/null; [ -f "$O/th_1.6.jpg" ] && ffmpeg -v error -y -i "$O/th_1.6.jpg" -vf "eq=saturation=1.1:contrast=1.04,unsharp=5:5:0.4" -q:v 2 "$O/thumb.jpg" && rm -f "$O/th_1.6.jpg"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); ffmpeg -v error -y -i "$V" -vf "fps=1/$(python3 -c "print($D/30)"),scale=426:240,tile=6x5" -frames:v 1 -q:v 3 "$O/sheet.jpg" >> "$L" 2>&1
N=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$V"); E=$(python3 -c "import json;print(json.load(open('renders/queue.json'))['frames'])")
A=$(ffmpeg -hide_banner -nostats -i "$V" -map 0:a -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E '^\s+I:|Peak:' | tail -2 | tr -s ' \n' ' '); B=$(ffmpeg -hide_banner -nostats -i "$V" -vf scale=160:-1,blackdetect=d=1.2:pix_th=0.06,freezedetect=n=0.0003:d=4 -an -f null - 2>&1 | grep -cE "black_start|freeze_start")
say "PHIM: $(python3 -c "print(round($D/60,2))") phút · $N/$E khung · $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$V") · $(du -m "$V" | cut -f1) MB ·$A· đen/đứng hình: $B"
