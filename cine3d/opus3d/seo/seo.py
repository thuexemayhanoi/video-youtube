# seo.py <phim> <thư mục kết quả đã mở> — đóng gói SRT, JPG, JSON theo mẫu của kênh → pack/<mã>_…
import sys, json, os, shutil, subprocess
sys.path.insert(0,'/home/claude/w30/seo'); from data import D
def ms(t): t=int(t); return f'{t//60:02d}:{t%60:02d}'
def build(fid, film, dur, meta=None):
    code,name,title,alts,op,plot,les,src,tags,ht=D[fid]; slug=film['slug']; ch=[]
    for s in film['scenes']:
        nm='Mở đầu' if s.get('intro') else s['name'].strip()
        if ch and s['t0']-ch[-1][0]<10: 
            if ch[-1][1]=='Mở đầu': ch[-1]=(0,nm)
            continue
        ch.append((s['t0'],nm))
    ch[0]=(0,ch[0][1]); ch=[(ms(a),b) for a,b in ch]
    hs=ht+[{'H01':'#CoTichVietNam','H02':'#TruyenThuyetVietNam','H03':'#CoTichVietNam','H04':'#TruyenCuoi','H05':'#CoTichTheGioi','H06':'#CoTichTheGioi','H07':'#BaiHocCuocSong'}[code[:3]],'#PhimHoatHinh3D','#MayNguSac']; hs=list(dict.fromkeys(hs))
    tg=list(dict.fromkeys(tags+['phim hoạt hình 3D','phim hoạt hình tiếng Việt','Mây Ngũ Sắc'])); assert len(', '.join(tg))<480
    for x in [title]+alts: assert 28<=len(x)<=75,(fid,len(x),x)
    desc=f"{op}\n\n{plot}\n\nPhim kể cho mọi lứa tuổi, cả nhà cùng xem. Thông điệp: {les}\n\nChương:\n"+'\n'.join(f'{a} {b}' for a,b in ch)+f"\n\n🎬 Phim hoạt hình 3D dựng hoàn toàn bằng code, nhân vật và bối cảnh thiết kế riêng của kênh, phỏng theo {src}. Lồng tiếng Việt bằng giọng tổng hợp offline VieNeu-TTS (Apache-2.0). Nhạc nền do kênh tự tạo.\n\n"+' '.join(hs)
    assert len(desc)<4900
    b=slug+'-phim-hoat-hinh-3d'
    return code,slug,{'code':code,'film':name,'channel':'Phim Hoạt Hình 3D - Mây Ngũ Sắc','title':title,'title_options':[title]+alts,'description':desc,'chapters':[{'time':a,'title':t} for a,t in ch],'tags':tg,'hashtags':hs,
     'metadata':{'duration_seconds':round(dur,2),'duration':ms(dur),'resolution':'1920x1080','fps':24,'color':'BT.709','loudness':'-14 LUFS','language':'vi','caption_language':'vi','category':'Giáo dục (hoặc Phim và hoạt hình)','made_for_kids':False,'privacy':'private','privacy_note':'Để Riêng tư cho đến khi chủ kênh duyệt','video_file':b+'.mp4','thumbnail_file':'thumbnail-'+slug+'.jpg','subtitle_file':b+'.srt'}}
if __name__=='__main__':
    if len(sys.argv)<2:
        for f in D:
            film=json.load(open(f'/home/claude/w30/kit/films/{f}/film.json')); c,s,j=build(f,film,film['dur']); print(c,s,len(j['title']),len(j['description']),len(j['chapters']))
    else:
        f,R=sys.argv[1:3]; film=json.load(open(f'{R}/film.json')); dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{R}/{f}.mp4'])); c,s,j=build(f,film,dur); P='/home/claude/w30/pack'; os.makedirs(P,exist_ok=True); b=s+'-phim-hoat-hinh-3d'
        json.dump(j,open(f'{P}/{c}_{b}-seo.json','w'),ensure_ascii=False,indent=1); shutil.copy(f'{R}/subtitles_vi.srt',f'{P}/{c}_{b}.srt'); shutil.copy(f'{R}/thumb.jpg',f'{P}/{c}_thumbnail-{s}.jpg'); shutil.move(f'{R}/{f}.mp4',f'{P}/{c}_{b}.mp4')
        for x in sorted(os.listdir(P)):
            if x.startswith(c+'_') and not x.endswith('.mp4'): print(subprocess.check_output(['sha256sum',f'{P}/{x}']).decode().strip(), os.path.getsize(f'{P}/{x}'))
        print(f'{P}/{c}_{b}.mp4', os.path.getsize(f'{P}/{c}_{b}.mp4')//1048576,'MB', ms(dur))
