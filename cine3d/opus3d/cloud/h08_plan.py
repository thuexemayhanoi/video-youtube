# h08_plan.py <W> <id> — mốc cắt từng phim, filter ffmpeg, phụ đề ghép, chương
import json,sys,re,subprocess
W,ID=sys.argv[1:3]; FS=json.load(open(W+'/h08.json'))[ID]; CARD=4.0; t=CARD; ins=f'-loop 1 -framerate 24 -t {CARD} -i {W}/cards/{ID}.png -i {W}/cards/mo.ogg '; fc=[]; srt=[]; ch=[]; n=0
fc.append(f"[0:v]scale=2112:1188,zoompan=z='1.0+0.045*on/96':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=24,format=yuv420p,setsar=1,trim=0:{CARD},setpts=PTS-STARTPTS,fade=t=in:d=0.35,fade=t=out:st={CARD-.4}:d=0.4[v0]")
fc.append(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{CARD},asetpts=PTS-STARTPTS,volume=1.0,afade=t=in:d=0.2,afade=t=out:st={CARD-1.1}:d=1.1,apad=whole_dur={CARD}[a0]")
def ts(x): x=max(0,x); h=int(x//3600); m=int(x%3600//60); s=x%60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000))%1000:03d}'
def ps(s): h,m,x=s.replace(',','.').split(':'); return int(h)*3600+int(m)*60+float(x)
for i,f in enumerate(FS):
    d=f'{W}/src/{f}'; F=json.load(open(d+'/film.json')); full=float(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',f'{d}/{f}.mp4'])); last=i==len(FS)-1
    o=next((s['t0'] for s in F['shots'] if s.get('outro')),full-6); le=max(l['at']+l['dur'] for l in F['lines']); end=full if last else min(full,round(max(o+.15,le+.5)*24)/24+.75); end=round(end*24)/24
    ins+=f'-i {d}/{f}.mp4 '; k=i+2
    fc.append(f"[{k}:v]trim=0:{end:.5f},setpts=PTS-STARTPTS,fps=24,format=yuv420p,setsar=1,fade=t=in:d=0.3"+('' if last else f",fade=t=out:st={end-.7:.3f}:d=0.7")+f"[v{i+1}]")
    fc.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{end:.5f},asetpts=PTS-STARTPTS,apad=whole_dur={end:.5f},alimiter=limit=0.72:attack=3:release=60:level=0"+('' if last else f",afade=t=out:st={end-.9:.3f}:d=0.9")+f"[a{i+1}]")
    ch.append([round(t,3),F['title'].replace('|',' '),f])
    for b in re.split(r'\n\s*\n',open(d+'/subtitles_vi.srt',encoding='utf-8-sig').read().strip()):
        L=b.strip().split('\n'); j=next(q for q,x in enumerate(L) if '-->' in x); a,z=[ps(x.strip()) for x in L[j].split('-->')]
        if a>=end-.1: continue
        n+=1; srt.append(f"{n}\n{ts(a+t)} --> {ts(min(z,end)+t)}\n"+'\n'.join(L[j+1:]))
    t+=end
m=len(FS)+1; fc.append(''.join(f'[v{i}][a{i}]' for i in range(m))+f'concat=n={m}:v=1:a=1[v][a]'); open(W+'/fc.txt','w').write(';\n'.join(fc)); open(W+'/out/subtitles_vi.srt','w').write('\n\n'.join(srt)+'\n'); json.dump({'dur':t,'chapters':ch},open(W+'/out/chapters.json','w'),ensure_ascii=False)
vk=int(383*1024*1024*8/t/1000-128-6); open(W+'/plan.sh','w').write(f'DUR={t:.1f}\nVK={vk}\nIN="{ins}"\n')
