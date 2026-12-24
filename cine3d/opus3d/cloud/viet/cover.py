# cover.py — bìa tuyển tập 1280x720 (5 khung nhân vật + tên) → res/<h08-..>/thumb.jpg, card.png (1920x1080)
import sys,os; sys.path.insert(0,'/home/claude/w30'); from h08 import H; from PIL import Image,ImageDraw,ImageFont,ImageFilter
C={'tich-chu':(0,.58,1),'coc-kien-troi':(0,.58,1),'tu-thuc':(1,.5,1),'qua-bau-me':(2,.5,1),'mo-coi-xu-kien':(0,.52,1),'nang-tien-oc':(1,.58,1),'ba-luoi-riu':(0, 0.5, 1),'lay-vo-coc':(1, 0.56, 1),'ut-ong-tre':(1, 0.433, 2.2),'bon-anh-tai':(0, 0.44, 1),
'nang-tien-ca':(2,.44,1),'cong-chua-nhay-mua':(2,.44,1),'hat-dau':(2, 0.45, 1.35),'bay-thien-nga':(1,.53,1),'hoang-tu-ech':(2,.54,1.1),'quynh-quan-tham':(1,.42,1),'quynh-di-su':(1,.54,1),'quynh-cong-chua':(1,.57,1),'quynh-diem':(0,.55,1),'mam-da':(2, 0.435, 1),
'ngu-tinh':(0, 0.465, 1),'my-chau':(0,.55,1),'hai-ba-trung':(0,.59,1),'dinh-bo-linh':(1,.41,1),'yet-kieu':(2,.57,1),'ho-ba-be':(1,.4,1),'hon-vong-phu':(2,.44,1),'da-trang':(0, 0.486, 1),'cuc-trang':(0,.5,1),'con-muoi':(1,.46,1),
'rua-tho':(0,.47,1),'ech-day-gieng':(1,.475,1.25),'thay-boi':(0,.44,1),'cao-chum-nho':(0,.44,1),'chan-cuu':(0,.51,1),'vit-con':(2,.5,1.1),'ti-hon':(0,.46,1),'ca-vang':(1,.45,1),'meo-di-hia':(1,.44,1),'cuoi-hang':(0,.45,1),
'ngoc-kien':(0,.5,1),'chong-de':(1, 0.54, 1),'cuc-buou':(1, 0.51, 1),'tu-uyen':(1, 0.555, 1),'thi-kinh':(2,.5,1)}
N={'tich-chu':'Tích Chu','coc-kien-troi':'Cóc Kiện Trời','tu-thuc':'Từ Thức','qua-bau-me':'Quả Bầu Mẹ','mo-coi-xu-kien':'Mồ Côi Xử Kiện','nang-tien-oc':'Nàng Tiên Ốc','ba-luoi-riu':'Ba Lưỡi Rìu','lay-vo-coc':'Lấy Vợ Cóc','ut-ong-tre':'Nàng Út Ống Tre','bon-anh-tai':'Bốn Anh Tài','nang-tien-ca':'Nàng Tiên Cá','cong-chua-nhay-mua':'12 Nàng Công Chúa','hat-dau':'Công Chúa Hạt Đậu','bay-thien-nga':'Bầy Thiên Nga','hoang-tu-ech':'Hoàng Tử Ếch','quynh-quan-tham':'Trị Quan Tham','quynh-di-su':'Đi Sứ','quynh-cong-chua':'Đấu Trí Công Chúa','quynh-diem':'Đoàn Thị Điểm','mam-da':'Món Mầm Đá','ngu-tinh':'Lạc Long Quân','my-chau':'Mỵ Châu','hai-ba-trung':'Hai Bà Trưng','dinh-bo-linh':'Đinh Bộ Lĩnh','yet-kieu':'Yết Kiêu','ho-ba-be':'Hồ Ba Bể','hon-vong-phu':'Hòn Vọng Phu','da-trang':'Dã Tràng','cuc-trang':'Hoa Cúc Trắng','con-muoi':'Con Muỗi','rua-tho':'Rùa Và Thỏ','ech-day-gieng':'Ếch Đáy Giếng','thay-boi':'Thầy Bói Xem Voi','cao-chum-nho':'Cáo Và Nho','chan-cuu':'Bé Chăn Cừu','vit-con':'Vịt Con Xấu Xí','ti-hon':'Cô Bé Tí Hon','ca-vang':'Con Cá Vàng','meo-di-hia':'Mèo Đi Hia','cuoi-hang':'Chú Cuội','ngoc-kien':'Chàng Ngốc','chong-de':'Lấy Chồng Dê','cuc-buou':'Cục Bướu','tu-uyen':'Giáng Kiều','thi-kinh':'Thị Kính'}
BG={'h08-01':('#b3201c','#f08a24'),'h08-02':('#0f6b4f','#5bbf4a'),'h08-03':('#7a2a9a','#f07ab0'),'h08-04':('#1f4f9a','#3aa6d8'),'h08-05':('#6a2412','#d8862a'),'h08-06':('#0d5f7a','#46b8b0'),'h08-07':('#2f6d1e','#b8c83a'),'h08-08':('#141c52','#4a4aa8'),'h08-09':('#8a3a12','#e8a838')}
FB='/home/claude/w30/kit/assets/fonts/'; fn=[x for x in os.listdir(FB)]; pick=lambda *k: FB+next((x for q in k for x in fn if q.lower() in x.lower()),fn[0])
F1=pick('Baloo2','Baloo','Bold','ExtraBold')
def font(s,w=800):
    f=ImageFont.truetype(F1,s)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
hx=lambda h: tuple(int(h[i:i+2],16) for i in(1,3,5))
def make(k,scale=1.5):
    code,title,L=H[k]; s=scale*1; W,Ht=int(1280*s),int(720*s); S=lambda v:int(round(v*s)); a,b=map(hx,BG[k])
    g=Image.new('RGB',(1,256)); [g.putpixel((0,y),tuple(int(a[c]+(b[c]-a[c])*y/255) for c in range(3))) for y in range(256)]; im=g.resize((W,Ht))
    # tia sáng
    ray=Image.new('L',(W,Ht),0); d=ImageDraw.Draw(ray); import math
    for i in range(18): t=i/18*2*math.pi; d.polygon([(W/2,S(300)),(W/2+2000*s*math.cos(t),S(300)+2000*s*math.sin(t)),(W/2+2000*s*math.cos(t+.17),S(300)+2000*s*math.sin(t+.17))],fill=34)
    im.paste(Image.new('RGB',(W,Ht),(255,255,255)),(0,0),ray.filter(ImageFilter.GaussianBlur(S(2))))
    pw,ph,gap=238,424,12; x0=(1280-(5*pw+4*gap))/2
    for i,f in enumerate(L):
        j,cx,z=C[f]; src=Image.open(f'/home/claude/w30/qa4/por/{f}_{j}.jpg').convert('RGB'); h=680/z; w=h*pw/ph; X=min(max(cx*1280-w/2,0),1280-w); Y=min(max(720-h if z==1 else (720-h)*.45,0),720-h)
        p=src.crop((int(X),int(Y),int(X+w),int(Y+h))).resize((S(pw),S(ph)),Image.LANCZOS); m=Image.new('L',p.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,p.width-1,p.height-1),S(22),fill=255)
        x,y=S(x0+i*(pw+gap)),S(268+(0 if i%2 else 10)); sh=Image.new('L',(W,Ht),0); ImageDraw.Draw(sh).rounded_rectangle((x-S(5),y-S(1),x+p.width+S(5),y+p.height+S(11)),S(26),fill=120); im.paste((0,0,0),(0,0),sh.filter(ImageFilter.GaussianBlur(S(6))))
        ImageDraw.Draw(im).rounded_rectangle((x-S(5),y-S(5),x+p.width+S(5),y+p.height+S(5)),S(26),fill='#fff6e0'); im.paste(p,(x,y),m)
        d=ImageDraw.Draw(im); t=N[f]; fs=25
        while d.textlength(t,font=font(S(fs)))>S(pw-22): fs-=1
        d.rounded_rectangle((x+S(6),y+p.height-S(48),x+p.width-S(6),y+p.height-S(6)),S(16),fill=tuple(int(c*.55) for c in a)); d.text((x+p.width/2,y+p.height-S(27)),t,font=font(S(fs)),fill='#ffffff',anchor='mm')
    d=ImageDraw.Draw(im); ls=title.split('|'); fs=104
    while max(d.textlength(t,font=font(S(fs))) for t in ls)>S(1190): fs-=2
    lh=fs*1.0; y=128-lh/2*(len(ls)-1)
    for i,t in enumerate(ls):
        yy=S(y+i*lh); d.text((W/2,yy+S(5)),t,font=font(S(fs)),fill='#2a0f08',anchor='mm',stroke_width=S(9),stroke_fill='#2a0f08'); d.text((W/2,yy),t,font=font(S(fs)),fill='#ffe44a',anchor='mm',stroke_width=S(6),stroke_fill='#4a1508')
    return im
def badge(im,s=1.5):
    S=lambda v:int(round(v*s)); d=ImageDraw.Draw(im); t='5 PHIM · HƠN 1 GIỜ'; f=font(S(28)); w=d.textlength(t,font=f); x,y=im.width/2,S(251); d.rounded_rectangle((x-w/2-S(20),y-S(21),x+w/2+S(20),y+S(21)),S(21),fill='#e02828',outline='#ffffff',width=S(3)); d.text((x,y),t,font=f,fill='#fff',anchor='mm'); return im
if __name__=='__main__':
    print(F1); T=[]
    for k in (sys.argv[1:] or H):
        im=badge(make(k)); os.makedirs(f'/home/claude/w30/res/{k}',exist_ok=True); im.save(f'/home/claude/w30/res/{k}/card.png'); im.resize((1280,720),Image.LANCZOS).save(f'/home/claude/w30/res/{k}/thumb.jpg',quality=91); T.append(im.resize((800,450),Image.LANCZOS))
    W=Image.new('RGB',(3*806,-(-len(T)//3)*456)); [W.paste(t,((i%3)*806,(i//3)*456)) for i,t in enumerate(T)]; W.save('/home/claude/w30/qa4/cov.jpg',quality=88)
