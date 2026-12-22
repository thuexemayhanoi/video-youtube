#!/usr/bin/env python3
"""render_shard.py <queue.json> <shard> <tổng shard> <thư mục ra>: render các clip <ID>_<A|B|C> (8 s, 720p24), 4 tiến trình song song, thử lại 3 lần."""
import json, subprocess, sys, os, pathlib, time
from concurrent.futures import ThreadPoolExecutor
C = pathlib.Path(__file__).resolve().parents[2]; q, i, n, out = json.load(open(sys.argv[1])), int(sys.argv[2]), int(sys.argv[3]), pathlib.Path(sys.argv[4]).resolve(); out.mkdir(parents=True, exist_ok=True)
CAM = {'A': dict(dolly=[1.12, .9], orbit=[-5, 4], rise=[.12, 0]), 'B': dict(dolly=[.8, .7], orbit=[12, 3], rise=[0, .06]), 'C': dict(dolly=[.92, 1.15], orbit=[-10, -3], rise=[.05, .2])}; T0 = dict(A=0, B=3, C=6)
def one(c):
    a, v = c.split('_'); t = time.time(); tmp = out / f'{c}.part.mp4'
    for k in range(2):
        try: r = subprocess.run(['node', 'kinhdi/tools/shot.mjs', '--asset', a, '--dur', '8', '--fps', '24', '--w', '1280', '--h', '720', '--t0', str(T0[v]), '--cam', json.dumps({'rel': CAM[v], 'shake': .008, 'dur': 8}), '--out', str(tmp)], cwd=C, capture_output=True, text=True, timeout=2400)
        except subprocess.TimeoutExpired: continue
        if r.returncode == 0: os.replace(tmp, out / f'{c}.mp4'); print('OK', c, f'{time.time()-t:.0f}s', flush=True); return True
        print('thử lại', c, (r.stdout + r.stderr)[-200:], flush=True)
    tmp.unlink(missing_ok=True); print('HỎNG', c, flush=True); return False
# nửa 1/2 của danh sách (xếp theo thứ tự phim cần trước)
h = os.environ.get('HALF'); m = (len(q['clips']) + 1) // 2; CL = q['clips'][:m] if h == '1' else q['clips'][m:] if h == '2' else q['clips']
with ThreadPoolExecutor(int(os.environ.get('JOBS', '4'))) as ex: ok = list(ex.map(one, CL[i::n]))
print(sum(ok), '/', len(ok)); sys.exit(0 if all(ok) else 1)
