#!/usr/bin/env python3
"""Kiểm tra thành phẩm: python3 verify.py KA01 … → thời lượng, luồng, loudness, đoạn đen/đứng hình, phụ đề; xuất tờ khung hình out/qa_KAxx.jpg"""
import json, subprocess, sys, pathlib, re
H = pathlib.Path(__file__).resolve().parent; O = H / 'out'; sh = lambda *c: subprocess.run([str(x) for x in c], capture_output=True, text=True)
for K in sys.argv[1:]:
    f = O / f'{K}.mp4'; p = json.loads(sh('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', f).stdout); d = float(p['format']['duration']); st = {s['codec_type']: s for s in p['streams']}; E = []
    if not 470 <= d <= 720: E.append(f'thời lượng {d:.0f}s')
    if (st['video']['width'], st['video']['height'], st['video'].get('color_space')) != (1920, 1080, 'bt709'): E.append('hình sai chuẩn')
    if abs(float(st['video']['duration']) - float(st['audio']['duration'])) > .3: E.append('lệch hình/tiếng')
    a = sh('ffmpeg', '-hide_banner', '-nostats', '-i', f, '-map', '0:a', '-af', 'ebur128=peak=true,silencedetect=n=-45dB:d=3', '-f', 'null', '-').stderr; I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', a)[-1]); pk = float(re.findall(r'Peak:\s+(-?[\d.]+)', a)[-1])
    if abs(I + 14) > 1: E.append(f'loudness {I}')
    if pk > -.9: E.append(f'đỉnh {pk}')
    # một lượt giải mã: vừa dò đoạn đen vừa xuất tờ khung hình
    v = sh('ffmpeg', '-hide_banner', '-nostats', '-y', '-skip_frame', 'noref', '-i', f, '-an', '-filter_complex', f"[0:v]fps=2,scale=320:-1:flags=fast_bilinear,blackdetect=d=1:pix_th=0.04,select='not(mod(n,{max(1, int(d * 2 / 48))}))',tile=8x6[o]", '-map', '[o]', '-frames:v', 1, '-q:v', 4, O / f'qa_{K}.jpg').stderr; bl = [x for x in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', v) if float(x[0]) < d - 10]
    if bl: E.append(f'đoạn đen {bl[:4]}')
    srt = (O / f'{K}.srt').read_text(); T = [int(h) * 3600 + int(m) * 60 + int(s) + int(z) / 1000 for h, m, s, z in re.findall(r'(\d\d):(\d\d):(\d\d),(\d{3})', srt)]
    if any(b < a for a, b in zip(T, T[1:])): E.append('phụ đề chồng nhau')
    if T[-1] > d: E.append('phụ đề dài hơn phim')
    print(f"{K}: {int(d)//60}:{int(d)%60:02d} · {int(p['format']['size'])/1e6:.0f} MB · {I} LUFS · đỉnh {pk} · {len(T)//2} phụ đề · {'ĐẠT' if not E else 'LỖI: ' + '; '.join(E)}", flush=True)
