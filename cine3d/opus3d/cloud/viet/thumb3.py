# thumb3.py <phim> <giây> <ty> <phóng> <y đầu> <dòng|cỡ> … — bìa chữ bên trái, nhân vật bên phải (dùng khi chữ giữa che đầu/mũ)
import sys,subprocess
from PIL import Image,ImageDraw,ImageFont
f,t,ty,z,y,*L=sys.argv[1:]; z=float(z); y=int(y); subprocess.run(['bash','/home/claude/w30/thumb2.sh',f,t,'0',ty],check=True)
p=f'/home/claude/w30/res/{f}/thumb.jpg'; im=Image.open(p).convert('RGB').resize((int(1280*z),int(720*z)),Image.LANCZOS).crop((0,0,1280,720)); d=ImageDraw.Draw(im)
for l in L:
    s,c=l.split('|'); c=int(c); F=ImageFont.truetype('/home/claude/w30/kit/assets/fonts/Baloo2.ttf',c); F.set_variation_by_axes([800]); d.text((36,y),s,font=F,fill='#ffe04a',stroke_width=11,stroke_fill='#4a1408'); y+=int(c*1.12)
im.save(p,quality=92)
