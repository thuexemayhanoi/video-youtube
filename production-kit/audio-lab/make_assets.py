import json, hashlib, wave
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent
S=48000
rng=np.random.default_rng(20261210)
def save(name,x):
    a=np.column_stack((x,x)) if x.ndim==1 else x
    target=P/(name+".wav")
    with wave.open(str(target),"wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(S)
        w.writeframes(np.int16(np.clip(a,-.99,.99)*32767).astype("<i2").tobytes())
    return {"path":target.name,"source":"Original procedural MIDI-free score and foley; see make_assets.py","license":"original","commercial_ok":True,"credit":"Original pilot audio; no external samples","sha256":hashlib.sha256(target.read_bytes()).hexdigest()}
def pluck(hz,seconds, bright=.22):
    t=np.arange(round(seconds*S))/S
    return (np.sin(2*np.pi*hz*t)+bright*np.sin(4*np.pi*hz*t))*np.exp(-4.7*t)*np.minimum(1,t*200)
def hz(n):return 440*2**((n-69)/12)
beds=np.zeros((60*S,2))
chords=[[60,64,67,72],[55,58,62,65],[62,65,69,74],[60,64,67,74]]
for i,ch in enumerate(chords):
    p0=i*15*S
    for n in range(24):
        pt=p0+int((.18+n*.60)*S)
        base=ch[(n*3+n//4)%4]+(12 if n%8==6 else 0)
        a=pluck(hz(base),.64,.1+.1*i)
        pan=.1 if n%2==0 else -.1
        beds[pt:pt+len(a),0]+=a*.075*(1-pan)
        beds[pt:pt+len(a),1]+=a*.075*(1+pan)
        if n%4==0:
            b=pluck(hz(ch[0]-12),.95)
            beds[pt:pt+len(b),:]+=b[:,None]*.053
    j=np.arange(15*S)/S
    pad=np.sin(2*np.pi*hz(ch[2]-12)*j)*np.minimum(1,j*2)*np.minimum(1,(15-j)*2)
    beds[p0:p0+15*S]+=pad[:,None]*.011
beds[-S:]*=np.linspace(1,0,S)[:,None]
t=np.arange(int(.42*S))/S
noise=np.diff(rng.normal(0,1,len(t)+1))*.035
rustle=noise*np.sin(np.pi*t/.42)**2+np.sin(2*np.pi*(142*t+98*t*t))*np.sin(np.pi*t/.42)**4*.045
t2=np.arange(int(.30*S))/S
click=.28*np.sin(2*np.pi*93*t2)*np.exp(-26*t2)*np.minimum(1,t2*450)+.06*rng.normal(0,1,len(t2))*np.exp(-45*t2)
a={"score":save("score",beds),"paper":save("paper",rustle),"stamp":save("stamp",click),"bell":save("bell",pluck(659.255,.62,.19)*.20)}
dialogue=[
("n1",1.5,7.5,"Narrator","af_heart",1,"Imagine a town where every public notice has to be copied by hand."),
("c1",8,14.5,"Clerk","am_michael",.99,"One copy for the mayor. One for the baker. And one for the mayor's dog."),
("n2",16,22.5,"Narrator","af_heart",1,"Then a printer shows up with a press and a tray of reusable letters."),
("p1",23,29.5,"Printer","af_bella",1.02,"Set the letters once. Add ink. Pull the lever. Now we can make more copies."),
("c2",31,37.5,"Clerk","am_michael",.98,"So instead of copying the same notice, I check the spelling?"),
("p2",38,44.5,"Printer","af_bella",1.03,"Exactly. The press can repeat a typo just as fast as it can repeat the truth."),
("n3",46,52.4,"Narrator","af_heart",1,"Movable type existed in East Asia centuries before Gutenberg's press in Europe."),
("c3",53,58.8,"Clerk","am_michael",.98,"Great. The dog can finally have a correctly spelled title."),
]
events=[dict(t=t,asset=asset,gain_db=0) for t,asset in [(0.55,"paper"),(15,"stamp"),(23,"stamp"),(30,"paper"),(45,"bell"),(58.9,"bell")]]
m=dict(schema=1,duration=60,speech_engine="kokoro-en",assets=a,music=[dict(t=0,asset="score",gain_db=0)],sfx=events,
       lines=[dict(id=i,t=t,until=u,speaker=s,voice=v,speed=r,lang="en-us",text=l) for i,t,u,s,v,r,l in dialogue])
(P/"manifest.json").write_text(json.dumps(m,indent=2))
durations=json.loads((P/"pilot-voice-durations.json").read_text())
(P/"timing.js").write_text("window.PILOT="+json.dumps({"dialogue":[dict(x,t1=x["t"]+durations[x["id"]]) for x in m["lines"]],"sfx":events})+";\n")
