# newsc.py <phim…> — in các mốc giữa khung của các cảnh mới (so với bak_films_0450)
import sys,json,re
for f in sys.argv[1:]:
    o=set(re.findall(r'^== (.*?) \|',open(f'/home/claude/w30/bak_films_0450/{f}/film.txt').read(),flags=re.M))
    F=json.load(open(f'/home/claude/w30/kit/films/{f}/film.json')); T=[]
    for i,s in enumerate(F['scenes']):
        if s.get('intro') or s['name'] in o: continue
        sh=[x for x in F['shots'] if x['scene']==i]; k=[x for x in sh if x['type']!='est'] or sh; k=k[::max(1,len(k)//4)][:4]; T+=[round((x['t0']+x['t1'])/2,2) for x in k]+[round((sh[0]['t0']+sh[0]['t1'])/2,2)]
    print(f,*T)
