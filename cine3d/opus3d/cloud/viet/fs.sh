#!/bin/sh
# fs.sh <film> <out> <WxH> <cột> <t…> → lưới ảnh qa4/<out>.jpg
. /home/claude/w30/gpu.env; cd /home/claude/w30/kit; f=$1; o=$2; sz=$3; c=$4; shift 4; rm -rf /home/claude/w30/qa4/_$o
timeout 500 node $LIB/core/render/still.mjs films/$f "$@" --size $sz --q "q=fast$QX" --out /home/claude/w30/qa4/_$o 2>&1 | grep -v "^/home.*ms$\|note\|lips.json" | head
python3 - "$o" "$c" <<'P'
import sys,glob,re; from PIL import Image
L=sorted(glob.glob(f'/home/claude/w30/qa4/_{sys.argv[1]}/t_*'),key=lambda x: float(re.findall(r't_([\d.]+?)(?:s)?\.(?:jpg|png)',x)[0])); I=[Image.open(x).convert('RGB') for x in L]; w,h=I[0].size; c=int(sys.argv[2]); W=Image.new('RGB',(c*(w+6),-(-len(I)//c)*(h+6)))
[W.paste(i,((k%c)*(w+6),(k//c)*(h+6))) for k,i in enumerate(I)]; W.save(f'/home/claude/w30/qa4/{sys.argv[1]}.jpg',quality=86); print(len(I),W.size)
P
