#!/usr/bin/env python3
# lint.py <phim…> — soi và tự sửa lỗi vặt của film.txt: từ vựng, đạo cụ, người nói mà chưa lên sân khấu; in mọi lỗi còn lại một lần
import re,sys,os
K='/home/claude/w30/kit/films/'; c=open(K+'_lib/compile.py').read(); L=K+'_lib/'
S=lambda n: set(re.search(r"^%s = (?:NHAC4 \| )?set\('([^']+)'"%n,c,re.M)[1].split())
EX=set('vui cuoi buon khoc gian so ngac hien ranh to nghi lo ngu doc nghiem thuong gam dau'.split())
POSE=S('POSE'); PROPS=S('PROPS')|set(re.search(r"PROPS4 = '([^']+)'",open(L+'props4.js').read())[1].split())
ALP={'gio':'basket','choi':'broom','riu':'axe','dao':'knife','cung':'bow','ten':'arrow','thung':'bucket','giay':'shoe','ca':'fish','bat':'bowl','tui':'bag','cho':'chung'}; ALE={'ngo':'ngac','ngacnhien':'ngac','lang':'hien','met':'dau','tucgian':'gian','xauho':'lo','quyet':'nghiem','kieu':'ranh','sung':'vui','mung':'vui','hot':'so','dien':'gian','tu':'nghiem','khinh':'ranh','ngai':'lo'}
ALT={'betrai':'be','thuong':'nam'}
_r=open(L+'roles4.js').read(); ACTS=set(re.findall(r'\b([a-z0-9]+): \{ role:',open(L+'actors3.js').read()))|set(re.findall(r'\b([a-z0-9]+): \{ (?:fem: 1, )?do: ',_r))|set(re.findall(r'^  ([a-z0-9]+): \{ ',_r,re.M))
SL='L1 R1 L2 R2 L3 R3 L4 R4'.split()
def one(f):
    p=K+f+'/film.txt'; T=open(p,encoding='utf-8').read().split('\n'); err=[]; out=[]; mode='m'; cast={}; on={}; first=None; free=None
    for i,l in enumerate(T):
        s=l.strip()
        if s=='cast:': mode='c'
        elif s.startswith('=='): mode='b'; on={}; first=None
        elif mode=='c' and '|' in s:
            q=[x.strip() for x in s.split('|')]; cast[q[0]]=q[1]
            if not q[1].startswith('thu:') and q[1] not in ALT and q[1] not in ACTS: err.append((i+1,'loại vai lạ '+q[1]))
            if q[1] in ALT: l=l.replace(f'| {q[1]} |',f'| {ALT[q[1]]} |')
        elif mode=='b' and s.startswith('p '):
            l=re.sub(r'; *(p )?',' ',s); w=[]
            for x in l[2:].split():
                if x.startswith('-'): w.append(x); continue
                m=re.match(r'([A-Za-z0-9]+)(.*)',x); n=ALP.get(m[1],m[1]) if m[1] not in PROPS else m[1]
                if n not in PROPS: err.append((i+1,'đạo cụ lạ '+m[1]))
                w.append(n+m[2])
            l='p '+' '.join(w)
        elif mode=='b' and s.startswith('@'):
            parts=[]
            for a in s[1:].split(';'):
                a=a.strip()
                if not a: continue
                w=a.split(); d=w[0]
                if d.startswith('-'): on.pop(d[1:],None); parts.append(a); continue
                if d not in cast: err.append((i+1,'vai lạ '+d))
                for j,x in enumerate(w[1:],1):
                    if x=="hold=0": w[j]="hold=-"
                    elif x.startswith("hold=") and x!='hold=-' and x!='hold=none':
                        w[j]='hold='+'+'.join(ALP.get(y,y) if y not in PROPS else y for y in x[5:].split('+'))
                        for y in w[j][5:].split('+'):
                            if y not in PROPS: err.append((i+1,'hold lạ '+y))
                    elif re.fullmatch(r'[a-zA-Z]+',x) and x not in EX and x not in POSE and x not in ('IL','IR','OL','OR','BC','FC','C','XC','XL','XR','WC','WL','WR'):
                        if x in ALE: w[j]=ALE[x]
                        else: err.append((i+1,'từ lạ '+x))
                g=next((x for x in reversed(w[1:]) if re.fullmatch(r'(->)?([LR][1-4]|C|IL|IR|OL|OR|BC|BL\d|BR\d|FC|FL\d|FR\d|X[CLR]|W[CLR]|-?[\d.]+,-?[\d.]+)',x)),None)
                if d not in on and not g: err.append((i+1,f'{d} lên sân khấu mà chưa có chỗ đứng'))
                if g: on[d]=g.replace('->','')
                parts.append(' '.join(w))
            l='@ '+'; '.join(parts); 
            if first is None: first=len(out)
        elif mode=='b' and s and s[0] not in '~!/' and not s.startswith(('fx','dam ')):
            m=re.match(r'^([A-Z][A-Z0-9]*)((?: +[\w+.]+)*) *: *(.+)$',s)
            if not m: err.append((i+1,'dòng lạ '+s[:50]))
            else:
                w=[ALE.get(x,x) if x not in EX and x not in POSE else x for x in m[2].split()]
                for x in w:
                    if x not in EX and x not in POSE and x!='be': err.append((i+1,'nét lạ '+x))
                l=f"{m[1]}{''.join(' '+x for x in w)}: {m[3]}"; d=m[1].lower()
                if m[1]!='N':
                    if d not in cast: err.append((i+1,'vai nói lạ '+d))
                    elif (d not in on or on[d] in('OL','OR')) and not next((y for y in reversed(out) if not y.startswith(('fx','p '))),'').startswith('!'):
                        z=next((x for x in SL[::1] if x not in on.values()),'L4'); on[d]=z; ln=f'@ {d} {z} {next((x for x in w if x in EX),"hien")}'; out.append(ln); err.append((i+1,f'tự thêm: {ln}'))
        out.append(l)
    open(p,'w',encoding='utf-8').write('\n'.join(out)); return err
if __name__=='__main__':
    for f in sys.argv[1:]:
        e=one(f); print(f,'sạch' if not e else ''); [print('  ',n,m) for n,m in e]
