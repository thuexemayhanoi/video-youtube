from pathlib import Path
import json, sys, hashlib, subprocess, re
import numpy as np
p=Path(__file__).resolve().parent
o=Path(sys.argv[1]); src=Path(sys.argv[2]); sr=48000
def cmd(*args):return subprocess.run([str(s) for s in args],check=True,capture_output=True)
def wav(s):
    return np.frombuffer(cmd("ffmpeg","-v","error","-i",o/(s+".wav"),"-ac","1","-ar",sr,"-f","f32le","-").stdout,dtype="<f4")
def vid_hash(q):
    return cmd("ffmpeg","-v","error","-i",q,"-map","0:v:0","-c","copy","-f","hash","-hash","sha256","-").stdout.decode().strip()
def db(x):return float(20*np.log10(np.sqrt(np.mean(x*x))+1e-12))
v,a,b,f=map(wav,("voice","music","music-ducked","sfx"))
assert all(len(x)==60*sr for x in [v,a,b,f])
n=sr//10; blocks=lambda x:x.reshape(-1,n)
va,aa,bb=map(blocks,(v,a,b))
mask=(np.mean(va**2,axis=1)>.075**2)&(np.mean(aa**2,axis=1)>.005**2)
red=20*np.log10(np.sqrt(np.mean(bb[mask]**2,axis=1))/np.sqrt(np.mean(aa[mask]**2,axis=1)))
assert len(red)>40 and np.median(red)<-3, "Music is not reducing under speech"
assert np.max(np.abs(a[:sr]-b[:sr]))<.00001, "Music changes when speech is silent"
events=json.loads((p/"events.json").read_text())
cues=json.loads((o/"cues.json").read_text())
assert events["dur"]==cues["duration"]==60
fx=[e for e in cues["events"] if e["role"]=="sfx"]
assert [(x["t"],x["type"]) for x in events["ev"]]==[(x["t"],x["asset"]) for x in fx]
limits=[]
for x in fx:
    start=round(x["t"]*sr); win=f[start:start+round(.12*sr)]
    nz=np.where(np.abs(win)>.001)[0]
    assert len(nz) and not np.any(f[max(0,start-sr//24):start]) and nz[0]/sr<.0417
    limits.append({"t":x["t"],"label":x["asset"],"audio_onset_ms_after_event":round(float(nz[0])/48,2)})
assert len(cues["dialogue"])==8 and len({x["voice"] for x in cues["dialogue"]})==3
assert len(re.findall(" --> ",(o/"captions.srt").read_text()))==8
r=cmd("ffmpeg","-hide_banner","-nostats","-i",o/"video.mp4","-vn","-af","loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json","-f","null","-")
j=json.loads(re.search(r'\{[^{}]+\}',r.stderr.decode()).group())
assert -15<=float(j["input_i"])<=-13 and float(j["input_tp"])<=-1
assert vid_hash(src)==vid_hash(o/"video.mp4")
assert f.min()>-1 and f.max()<1
z={"duration_s":60,"dialogue_lines":8,"voices":3,"cues":limits,"music_duck_median_db":round(float(np.median(red)),2),"quiet_music_difference_db":round(db(a[:sr])-db(b[:sr]),3),"mix_lufs":float(j["input_i"]),"mix_dbtp":float(j["input_tp"]),"picture_sha256":vid_hash(src),"checks_passed":True}
(o/"qa.json").write_text(json.dumps(z,indent=2)); print(json.dumps(z,indent=2))
