#!/bin/bash
# runner_h08.sh <h08-xx> — ghép tuyển tập trên máy GitHub: tải 5 phim đã dựng (gói mã hoá ở prerelease c3-<phim>), mở, bỏ thẻ "Hết phim" giữa chừng, thêm bìa mở đầu, mã hoá 2 lượt vừa 385 MiB. Chỉ in trạng thái.
set -u; W=$(cd "$(dirname "$0")" && pwd); ID=$1; O=$W/out; mkdir -p "$O" "$W/src"; L=$O/build.log; T0=$(date +%s); R=https://github.com/${GITHUB_REPOSITORY:-thuexemayhanoi/video-youtube}/releases/download
say() { echo "[$(( $(date +%s) - T0 )) s] $*"; echo "[$(( $(date +%s) - T0 )) s] $*" >> "$O/status.txt"; }; die() { say "LỖI ở bước $1"; exit 1; }
FS=$(python3 -c "import json;print(' '.join(json.load(open('$W/h08.json'))['$ID']))"); say "ghép: $FS"
for f in $FS; do for t in 1 2 3; do curl -sSfL --retry 3 -o "$W/src/$f.enc" "$R/c3-$f/$f.out.enc" >> "$L" 2>&1 && break; sleep 5; done; mkdir -p "$W/src/$f"
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass "file:$W/k" -in "$W/src/$f.enc" 2>> "$L" | tar -xf - -C "$W/src/$f" || die "mở $f"; rm -f "$W/src/$f.enc"; [ -s "$W/src/$f/$f.mp4" ] || die "thiếu $f"; done; rm -f "$W/k"; say "đủ 5 phim"
python3 "$W/h08_plan.py" "$W" "$ID" >> "$L" 2>&1 || die "dàn phim"; . "$W/plan.sh"; say "dài $DUR s · hình ${VK} kb/s"
FF="ffmpeg -nostdin -v error -y $IN -filter_complex_script $W/fc.txt"
$FF -map '[v]' -map '[a]' -c:v libx264 -preset slow -tune animation -b:v ${VK}k -maxrate $((VK*4))k -bufsize $((VK*8))k -g 96 -pass 1 -passlogfile "$W/p" -c:a pcm_s16le -f null /dev/null >> "$L" 2>&1 || die "lượt 1"; say "lượt 1 xong"
$FF -map '[v]' -map '[a]' -c:v libx264 -preset slow -tune animation -b:v ${VK}k -maxrate $((VK*4))k -bufsize $((VK*8))k -g 96 -pass 2 -passlogfile "$W/p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 128k -aac_pns 0 -movflags +faststart "$O/$ID.mp4" >> "$L" 2>&1 || die "lượt 2"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$O/$ID.mp4"); A=$(ffmpeg -hide_banner -nostats -i "$O/$ID.mp4" -map 0:a -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E '^\s+I:|Peak:' | tail -2 | tr -s ' \n' ' ')
B=$(ffmpeg -hide_banner -nostats -i "$O/$ID.mp4" -vf scale=160:-1,blackdetect=d=2:pix_th=0.06,freezedetect=n=-60dB:d=5 -an -f null - 2>&1 | grep -c "black_start\|freeze_start")
ffmpeg -v error -y -i "$O/$ID.mp4" -vf "fps=1/$(python3 -c "print($D/42)"),scale=320:180,tile=7x6" -frames:v 1 -q:v 3 "$O/sheet.jpg" >> "$L" 2>&1
say "TUYỂN TẬP: $(python3 -c "print(round($D/60,2))") phút · $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$O/$ID.mp4") · $(du -m "$O/$ID.mp4" | cut -f1) MB ·$A· đen/đứng hình: $B"
