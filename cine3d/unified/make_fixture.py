#!/usr/bin/env python3
"""Synthetic mouth curves for engine integration only. No claim of actual speech alignment."""
import json, math, pathlib
p=pathlib.Path(__file__).resolve().parent/'unified-court-test'
f=json.loads((p/'film.json').read_text())
b=p/'build';b.mkdir(exist_ok=True)
fps=60
n=int(f['dur']*fps)+1
out={}
for who,start,end in [('quynh',4,7),('coDiem',8,11)]:
    o=[];w=[];bl=[]
    for i in range(n):
        t=i/fps
        o.append(round(.65*abs(math.sin((t-start)*10))*min(1,max(0,(t-start)*5),max(0,(end-t)*5)),4) if start<=t<=end else 0)
        w.append(round(.28*math.sin(t*5),4) if start<=t<=end else 0)
        bl.append(round(max(0,1-abs(t-5.5)*12),4))
    out[who]={'fps':fps,'open':o,'wide':w,'blink':bl}
(b/'mouth.json').write_text(json.dumps(out))
print('Synthetic fixture: no real VO or phoneme QA.')
