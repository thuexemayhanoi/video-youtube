#!/usr/bin/env python3
"""Render pilot KA01 từ shots.json: shot 3D qua cine3d/kinhdi/tools/shot.mjs, shot 2D (đồ họa DH) bằng FFmpeg zoompan + chú thích nguồn.
   python3 render_pilot.py [--w 1920 --h 1080] [--only S01,S04] [--outdir clips]
Offline, không gọi API. Mỗi shot ghi clips/<id>.mp4 (không âm thanh); ghép + âm thanh do assemble.py."""
import json, subprocess, sys, argparse, pathlib, shlex
HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parents[2]; CINE = REPO / 'cine3d'; GFX = CINE / 'kinhdi/graphics'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
ap = argparse.ArgumentParser(); ap.add_argument('--w', type=int); ap.add_argument('--h', type=int); ap.add_argument('--only'); ap.add_argument('--outdir', default='clips')
a = ap.parse_args(); S = json.load(open(HERE / 'shots.json'))
W, H, FPS = a.w or S['w'], a.h or S['h'], S['fps']; out = HERE / a.outdir; out.mkdir(exist_ok=True)
only = set(a.only.split(',')) if a.only else None

def esc(t): return t.replace('\\', '\\\\').replace(':', '\\:').replace("'", "\u2019").replace(',', '\\,')

for sh in S['shots']:
    if only and sh['id'] not in only: continue
    dur = round(sh['t'][1] - sh['t'][0], 3); dst = out / f"{sh['id']}.mp4"
    if sh['type'] == '3d':
        cam = dict(sh['cam']); cam['dur'] = dur
        cmd = ['node', 'kinhdi/tools/shot.mjs', '--asset', sh['asset'], '--dur', str(dur), '--fps', str(FPS), '--w', str(W), '--h', str(H),
               '--t0', str(sh.get('t0', 0)), '--cam', json.dumps(cam), '--out', str(dst)]
        if sh.get('fx'): cmd += ['--fx', sh['fx']]
        r = subprocess.run(cmd, cwd=CINE, capture_output=True, text=True); print(r.stdout.strip() or r.stderr[-400:])
        if r.returncode: sys.exit(f"render lỗi {sh['id']}")
    else:  # 2D: ảnh đồ họa → Ken Burns mượt (zoompan trên ảnh phóng 4× để không rung) + chú thích nguồn
        img = GFX / f"{sh['image']}.png"; N = round(dur * FPS); z0, z1 = sh['zoom']; fx, fy = sh['focus']
        zexpr = f"{z0}+({z1}-{z0})*(3*pow(on/{N},2)-2*pow(on/{N},3))"
        vf = (f"scale={W*4}:{H*4}:force_original_aspect_ratio=increase,crop={W*4}:{H*4},"
              f"zoompan=z='{zexpr}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)*{fy}':d={N}:s={W}x{H}:fps={FPS},"
              f"drawbox=x=0:y=ih-{int(H*.062)}:w=iw:h={int(H*.062)}:color=black@0.55:t=fill,"
              f"drawtext=fontfile={FONT}:text='{esc('Nguồn · ' + sh['source'])}':fontcolor=white@0.85:fontsize={int(H*.024)}:x={int(W*.025)}:y=h-{int(H*.044)},"
              f"format=yuv420p")
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-i', str(img), '-vf', vf, '-frames:v', str(N), '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
               '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', str(dst)]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode: sys.exit(f"ffmpeg lỗi {sh['id']}: {r.stderr[-500:]}")
        print(f"OK   {sh['id']} 2D {img.name} → {dst.name}")
