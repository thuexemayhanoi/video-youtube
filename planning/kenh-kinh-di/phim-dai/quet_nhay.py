"""Quét cảnh 3D tìm khung nháy sáng/mất mảng:  python3 quet_nhay.py lib/*.mp4"""
import subprocess,glob,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
W,H=64,36
def f(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    a=np.frombuffer(b,np.uint8).reshape(-1,H,W).astype(float)[:,4:32]
    # khung đơn lẻ khác hẳn cả khung trước và sau, hoặc mất mảng thành đen
    r=[]
    for i in range(1,len(a)-1):
        d1=np.abs(a[i]-a[i-1]);d2=np.abs(a[i]-a[i+1]);blk=((a[i]<3)&(a[i-1]>12)).mean()
        if np.minimum(d1,d2).mean()>6 or blk>.08: r.append(i)
    return p,r
with ThreadPoolExecutor(3) as e:
    for p,r in e.map(f,sys.argv[1:]):
        if r: print(p,len(r),r[:14],flush=True)
