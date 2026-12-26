# portrait.py — vẽ chân dung (không chữ, không phụ đề) cho bìa tuyển tập → qa4/por/<phim>_<k>.jpg
import json,subprocess,sys,os,re,glob,shutil
O='/home/claude/w30/qa4/por'; os.makedirs(O,exist_ok=True); pk=json.load(open('/home/claude/w30/h08_pick.json'))
OV={'nang-tien-oc':'tien|oc','nang-tien-ca':'san','cong-chua-nhay-mua':'ut','hat-dau':'cong','tu-uyen':'kieu','quynh-di-su':'vua|bac','quynh-diem':'diem','my-chau':'chau','thi-kinh':'kinh','lay-vo-coc':'nang','ho-ba-be':'an','ca-vang':'ong','hoang-tu-ech':'ech'}
only=sys.argv[1:]
for f,p in pk.items():
    if only and f not in only: continue
    F=json.load(open(f'/home/claude/w30/kit/films/{f}/film.json')); ids=OV.get(f,p[0]).split('|'); m=next((i for i in ids if i in F['cast']),p[0])
    def ex(s):
        t=(s['t0']+s['t1'])/2; e=''
        for l in F['lines']:
            if l['who']==m and l['at']-.2<=t<=l['at']+l['dur']+.8: e=l.get('expr') or e
        for x in (F['tracks'].get(m) or []):
            if x.get('t0',0)<=t<x.get('t1',1e9): e=e or x.get('expr','')
        return e
    S=[s for s in F['shots'] if not s.get('intro') and not s.get('outro') and s['type'] in('mcu','ms') and s['subj']==[m]]
    S.sort(key=lambda s:(ex(s) in('vui','cuoi'),F['scenes'][s['scene']].get('tod','') in('day','dawn'),ex(s)=='hien',s['type']=='mcu'),reverse=True); T=[]
    for s in S:
        t=round(s['t0']+(s['t1']-s['t0'])*.62,2)
        if all(abs(t-x)>14 for x in T): T.append(t)
        if len(T)==3: break
    d=f'/tmp/por_{f}'; shutil.rmtree(d,ignore_errors=True)
    subprocess.run(f'. /home/claude/w30/gpu.env; cd /home/claude/w30/kit; timeout 300 node $LIB/core/render/still.mjs films/{f} {" ".join(map(str,T))} --size 1280x720 --q "q=final&thumb=1&tk=0" --out {d}',shell=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    G=sorted(glob.glob(d+'/t_*'),key=lambda x: float(re.findall(r't_([\d.]+?)(?:s)?\.(?:jpg|png)',x)[0]))
    for k,g in enumerate(G): shutil.copy(g,f'{O}/{f}_{k}.jpg')
    print(f,m,T,len(G),flush=True)
