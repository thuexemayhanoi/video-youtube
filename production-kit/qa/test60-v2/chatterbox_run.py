import time, torch, torchaudio as ta, json
from chatterbox.tts import ChatterboxTTS
torch.set_num_threads(4)
t=time.time(); m=ChatterboxTTS.from_pretrained(device="cpu"); load=time.time()-t
lines=[("cb01","Whoa! The sky is blue because tiny air molecules bounce the blue light everywhere!",0.8,0.4),
       ("cb02","Hmm... but at sunset, the light travels so far that only orange and red survive.",0.35,0.5)]
res={"load_s":round(load,1)}
for id_,txt,exag,cfg in lines:
    t=time.time(); wav=m.generate(txt, exaggeration=exag, cfg_weight=cfg); dt=time.time()-t
    ta.save(f"{id_}.wav", wav, m.sr); d=wav.shape[-1]/m.sr
    res[id_]={"dur":round(d,2),"gen_s":round(dt,1),"rtf":round(dt/d,2),"exaggeration":exag}
    print(id_, res[id_], flush=True)
json.dump(res,open("result.json","w"),indent=1)
