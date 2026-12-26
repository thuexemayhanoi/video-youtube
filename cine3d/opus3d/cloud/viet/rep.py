# rep.py <phim>  — đọc cặp '<<<' cũ '===' mới từ stdin, thay đúng 1 chỗ
import sys,re
p=f'/home/claude/w30/kit/films/{sys.argv[1]}/film.txt'; s=open(p).read()
for blk in sys.stdin.read().split('<<<\n')[1:]:
    a,b=blk.split('\n===\n',1); b=b.rstrip('\n')
    if s.count(a)!=1: print('NEO',s.count(a),a[:60]); continue
    s=s.replace(a,b)
open(p,'w').write(s)
