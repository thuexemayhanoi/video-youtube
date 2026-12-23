"""Tải nhạc O01–O40 từ GitHub Release linh-thu-nhac-v1 rồi cắt đoạn hẫng ghi ở cues.json › bo (O09, O12).
python3 lay_nhac.py <thư mục ra> [O01 O09 …]     (cần numpy, ffmpeg; repo riêng tư thì đặt GH_TOKEN)"""
import json, os, subprocess, sys, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); R, W = sys.argv[1], sys.argv[2:]; os.makedirs(R, exist_ok=True)
for c in json.load(open(f'{H}/cues.json')):
    n = c['name']
    if W and n not in W: continue
    q = urllib.request.Request(f"https://github.com/thuexemayhanoi/video-youtube/releases/download/{c['release']}/{n}.ogg"); t = os.environ.get('GH_TOKEN'); t and q.add_header('Authorization', f'Bearer {t}')
    p = f'{R}/{n}.ogg'; g = p + '.goc.ogg' if c.get('bo') else p; open(g, 'wb').write(urllib.request.urlopen(q, timeout=120).read())
    if c.get('bo'): subprocess.run([sys.executable, f'{H}/post_cue.py', g, p, '--bo', *map(str, c['bo'])], check=True); os.remove(g)
    print(n, os.path.getsize(p) // 1024, 'KB')
