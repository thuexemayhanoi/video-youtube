#!/usr/bin/env bash
# Rebuild the 60 s QA film "Vì sao bầu trời xanh" (v2) from its parts. Run after install.sh + . env.sh
#   W=work dir with: voice_aligned.wav (VieNeu, aligned), music/acestep_score.wav, script.txt
#   PIC169/PIC916 = whiteboard picture locks, SFX = dir with paper/bell/stamp.wav (audio-lab/make_assets.py)
set -euo pipefail
W=${W:-$HOME/video-kit/test60}; KIT=$(cd "$(dirname "$0")/.." && pwd); F=${FFMPEG9:-$HOME/video-kit/bin/ffmpeg9}
FD=/usr/share/fonts/truetype/dejavu; PAPER=0xF3EEE0
cd "$W"; mkdir -p subs
# 1) auto subtitles (Whisper medium timing + script text), caption band per aspect
"$LEMO_PY" "$KIT/tools/autosub.py" voice_aligned.wav subs/vi-169 --lang vi --model medium --script script.txt --w 1920 --h 1080 --band 178 --max-chars 42
"$LEMO_PY" "$KIT/tools/autosub.py" voice_aligned.wav subs/vi-916 --lang vi --model medium --script script.txt --w 1080 --h 1920 --band 250 --max-chars 30
# 2) mix: voice + ACE-Step bed (-9 dB, ducked by the voice) + foley at scene changes -> -14 LUFS / -1.5 dBTP
$F -hide_banner -y -i voice_aligned.wav -i music/acestep_score.wav -i "$SFX/paper.wav" -i "$SFX/bell.wav" -i "$SFX/bell.wav" -i "$SFX/stamp.wav" -filter_complex "\
[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[v][sc];\
[1:a]atrim=0:59.5,asetpts=PTS-STARTPTS,volume=-9dB,afade=t=in:d=0.5,afade=t=out:st=57.3:d=2.2[m];\
[m][sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=350[md];\
[2:a]adelay=200|200,volume=-6dB[s1];[3:a]adelay=15160|15160,volume=-8dB[s2];[4:a]adelay=36390|36390,volume=-8dB[s3];[5:a]adelay=57900|57900,volume=-6dB[s4];\
[v][md][s1][s2][s3][s4]amix=inputs=6:duration=first:normalize=0,atrim=0:59.5,loudnorm=I=-14:TP=-1.5:LRA=11:linear=true[out]" \
  -map "[out]" -ar 48000 -c:a pcm_s24le mix_final.wav
# 3) picture above a fixed caption band (same paper colour), burn ASS, mux
enc() { $F -hide_banner -y -i "$1" -i mix_final.wav -filter_complex "[0:v]$2,ass=$3:fontsdir=$FD,format=yuv420p[v]" \
  -map "[v]" -map 1:a -c:v libx264 -preset medium -crf 20 -r 30 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest "$4"; }
enc "$PIC169" "scale=1574:886:flags=lanczos,pad=1920:1080:173:16:color=$PAPER" subs/vi-169.ass TEST60-vi-sao-bau-troi-xanh-v2-169.mp4
enc "$PIC916" "scale=930:1652:flags=lanczos,pad=1080:1920:75:18:color=$PAPER" subs/vi-916.ass TEST60-vi-sao-bau-troi-xanh-v2-916.mp4
