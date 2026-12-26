#!/bin/bash
# chk_h08.sh <h08-xx> — soi bìa, chỗ nối, khớp phụ đề cháy với SRT ở phim cuối → /tmp/chk.jpg
cd /home/claude/w30; k=$1; f=$(ls pack/${k^^}_*.mp4); python3 - $k > /tmp/chk.t <<'P'
import json,sys,re,glob
k=sys.argv[1]; c=json.load(open(f'res/{k}/chapters.json'))['chapters']; print(2); [print(round(x[0]-1.2,2),round(x[0]+1.5,2),sep='\n') for x in c[1:3]]
s=open(glob.glob(f'pack/{k.upper()}_*.srt')[0]).read().strip().split('\n\n')
def p(t): h,m,x=t.replace(',','.').split(':'); return int(h)*3600+int(m)*60+float(x)
for q in (len(s)*3//5,len(s)-6,len(s)-2):
    L=s[q].split('\n'); a,z=[p(t.strip()) for t in L[1].split('-->')]; print(round((a+z)/2,2)); sys.stderr.write(f'{(a+z)/2:.1f} '+' '.join(L[2:])+'\n')
P
i=0; rm -f /tmp/ck_*.jpg; for t in $(cat /tmp/chk.t); do i=$((i+1)); ffmpeg -nostdin -v error -y -ss $t -i $f -frames:v 1 -vf scale=640:-1 /tmp/ck_$i.jpg; done; ffmpeg -nostdin -v error -y -framerate 1 -i /tmp/ck_%d.jpg -vf tile=4x2 -frames:v 1 /tmp/chk.jpg
