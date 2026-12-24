# ins2.py — stdin: '## phim' rồi các khối '<<< Tên cảnh' + nội dung cảnh mới, chèn TRƯỚC cảnh đó ('<<< HẾT' = chèn trước câu dẫn kết không làm; dùng tên cảnh)
import sys,re
cur=None; T=sys.stdin.read()
for film in re.split(r'^## ',T,flags=re.M)[1:]:
    f,body=film.split('\n',1); f=f.strip(); p=f'/home/claude/w30/kit/films/{f}/film.txt'; s=open(p).read()
    for blk in re.split(r'^<<< ',body,flags=re.M)[1:]:
        nm,txt=blk.split('\n',1); a=f'== {nm.strip()} |'
        if s.count(a)!=1: print(f,'NEO',s.count(a),nm); continue
        s=s.replace(a,txt.strip('\n')+'\n'+a)
    open(p,'w').write(s)
