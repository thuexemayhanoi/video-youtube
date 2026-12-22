#!/usr/bin/env python3
"""Điều phối dựng 30 phim: 4 suất CPU chia cho giọng đọc → cảnh 3D → ráp phim. Chạy lại được sau khi gián đoạn:  nohup python3 run.py &
Thứ tự ưu tiên: ráp phim đã đủ nguyên liệu > giọng (tối đa 2 suất khi còn cảnh cần render) > cảnh 3D."""
import json, subprocess, time, os, pathlib, collections, signal
H = pathlib.Path(__file__).resolve().parent; LIB = H / 'lib'; CINE = H.parents[2] / 'cine3d'; KB = H / 'kichban'
CAM = {'A': dict(dolly=[1.12, .9], orbit=[-5, 4], rise=[.12, 0]), 'B': dict(dolly=[.8, .7], orbit=[12, 3], rise=[0, .06]), 'C': dict(dolly=[.92, 1.15], orbit=[-10, -3], rise=[.05, .2])}
VAR = dict(BC='ABC', HC='AB', PT='AB', DC='AB', NV='A', FX='A'); T0 = dict(A=0, B=3, C=6); SLOTS = int(os.environ.get('SLOTS', '4'))
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def clips(S):
    n = collections.Counter(i for c in S['chuong'] for b in c['beats'] for i in b['v'].get('a', [])); n[S['thumb']['asset']] += 1; n['BC001'] += 1
    return [f'{i}_{v}' for i, q in n.items() for v in VAR[i[:2]][:q]]
# cảnh render dở của lần chạy trước: bỏ
for f in LIB.glob("_*.mp4"): f.unlink()
run, fails, t0s = {}, collections.Counter(), {}   # key -> (proc, suất)
def start(key, cmd, w, cwd=H, env=None, lg=None):
    p = subprocess.Popen(cmd, cwd=cwd, env={**os.environ, **(env or {})}, stdout=open(H / 'lib' / f'{lg or key.replace(":", "_")}.log', 'w'), stderr=subprocess.STDOUT, start_new_session=True); run[key] = (p, w); t0s[key] = time.time()
while True:
    for k, (p, w) in list(run.items()):
        rc = p.poll(); el = time.time() - t0s[k]
        if rc is None and el > (500 if k.startswith('c:') else 5400): os.killpg(p.pid, signal.SIGKILL); rc = p.wait()
        if rc is None: continue
        del run[k]; ty, x = k.split(':')
        if ty == 'c' and rc == 0: os.replace(LIB / f'_{x}.mp4', LIB / f'{x}.mp4')
        if rc: fails[k] += 1; log('HỎNG', k, 'lần', fails[k], (H / 'lib' / f'{k.replace(":", "_")}.log').read_text()[-300:])
        elif ty != 'c': log('xong', k, f'{el:.0f}s')
        if ty == 'v' and rc == 0: (H / 'voice' / x / 'ok').touch()
        if ty == 'c' and rc == 0: log('cảnh', x, f'{el:.0f}s', len(list(LIB.glob('??[0-9][0-9][0-9]_[ABC].mp4'))))
    ks = sorted(f.stem for f in KB.glob('KA??.ok')); free = SLOTS - sum(w for _, w in run.values()); V, C, F = [], [], []
    for K in ks:
        if (H / f'out/{K}.mp4').exists(): continue
        S = json.load(open(KB / f'{K}.json')); miss = [c for c in clips(S) if not (LIB / f'{c}.mp4').exists() and fails[f'c:{c}'] < 4]
        vo = (H / f'voice/{K}/ok').exists()
        if not vo and fails[f'v:{K}'] < 3: V.append(K)
        C += [c for c in miss if c not in C]
        if vo and not miss and fails[f'f:{K}'] < 2: F.append(K)
    for K in F:
        if free >= 2 and f'f:{K}' not in run: start(f'f:{K}', ['python3', 'film.py', K, '--stage', 'video'], 2, env={'FJ': '2'}); free -= 2
    nv = sum(k.startswith('v:') for k in run); capv = 2 if C and not (H / 'NOCLIP').exists() else 4
    for K in V:
        if free and nv < capv and f'v:{K}' not in run: start(f'v:{K}', ['python3', 'film.py', K, '--stage', 'voice'], 1, env={'TTS_THREADS': '1', 'OMP_NUM_THREADS': '1'}); free -= 1; nv += 1
    for c in ([] if (H / 'NOCLIP').exists() else C):
        if free and f'c:{c}' not in run:
            i, v = c.split('_'); cam = json.dumps({'rel': CAM[v], 'shake': .008, 'dur': 8})
            start(f'c:{c}', ['node', 'kinhdi/tools/shot.mjs', '--asset', i, '--dur', '8', '--fps', '24', '--w', '1280', '--h', '720', '--t0', str(T0[v]), '--cam', cam, '--out', str(LIB / f'_{c}.mp4')], 1, cwd=CINE); free -= 1
    if not run and len(ks) == 30 and not (V or C or F): log('HẾT VIỆC', 'phim:', len(list((H / 'out').glob('KA??.mp4')))); break
    time.sleep(2)
