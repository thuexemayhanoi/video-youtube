# drift_check.py <workdir> <final.mp4> <hook.json> : lag (ms) of the rebuilt voice track vs the delivered mix, per 30 s window.
# A total-length mismatch in shorts.sh timing check is safe when every window stays within ~±40 ms (the excess is tail padding).
import json,sys,subprocess,numpy as np,wave
W,F,HJ=sys.argv[1:4]; T=json.load(open(W+'/timeline.json')); H=json.load(open(HJ)); off=H.get('audio_s',H['hook_s'])
SR=16000
def rd(p):
    a=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
    return np.frombuffer(a,np.int16).astype(np.float32)/32768
fin=rd(F); v=np.zeros(len(fin)+SR*5,np.float32)
for L in T['lines']:
    p=f"{W}/voices/{L['lid']}.wav"
    try: x=rd(p)
    except Exception: continue
    i=int((L['t0']+off)*SR); n=min(len(x),len(v)-i)
    if n>0: v[i:i+n]+=x[:n]
def env(a):  # 1 kHz envelope
    a=np.abs(a[:len(a)//16*16]).reshape(-1,16).mean(1); return a-np.convolve(a,np.ones(200)/200,'same')
E1,E2=env(fin),env(v[:len(fin)]); K=1000; M=300
for s in range(0,len(E1)-30*K,30*K):
    a=E1[s:s+30*K]; best=None
    for lag in range(-M,M+1,2):
        b=E2[s+lag:s+lag+30*K] if s+lag>=0 else None
        if b is None or len(b)<len(a): continue
        c=float(np.dot(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)+1e-9))
        if best is None or c>best[1]: best=(lag,c)
    if best and np.abs(E2[s:s+30*K]).sum()>1: print(f"{s/K:6.0f}s lag {best[0]:+4d} ms corr {best[1]:.2f}")
