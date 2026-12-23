"""Trang tổng 557 tài sản: python3 trang_tong.py <thư mục ra>. Tạo index.html, data.json, anh/*.jpg (tấm ghép), am/*.mp3, clip/*.mp4 và qa/contact_557.jpg."""
import json, os, re, shutil, subprocess, sys, openpyxl
from PIL import Image, ImageDraw
G = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); K = f'{G}/channels/linh-thu-thuy-mac'; O = sys.argv[1]
for d in ('anh', 'am', 'clip'): os.makedirs(f'{O}/{d}', exist_ok=True)
A = [r for r in openpyxl.load_workbook(f'{K}/DANH_MUC_TAI_SAN_557.xlsx')['Tài sản 557'].iter_rows(values_only=True) if r and re.fullmatch(r'[A-P]\d+', str(r[1] or ''))]
P = {t['id']: t['ten'] for t in json.load(open(f'{K}/sfx/recipes.json'))['tieng']}; C = {c['name']: c['title'] for c in json.load(open(f'{K}/music/cues.json'))}
W, H, N = 480, 270, 24; Z = []; L = None; T = Image.new('L', (28 * 160, 20 * 90), 16); q = ImageDraw.Draw(T)
KC = sum(os.path.exists(f'{G}/qa/assets/{r[1]}.jpg') for r in A)
for n, r in enumerate(A):
    i = r[1]; f = f'{G}/qa/assets/{i}.jpg'; g = str(r[15] or ''); m = re.search(r'Điểm QA (\d+)/100[.;]? ?', g); s = None
    if os.path.exists(f):
        im = Image.open(f).convert('L'); k = sum(z['a'] is not None for z in Z)
        if k % N == 0: L = Image.new('L', (W * 4, H * 6), 16)
        L.paste(im.resize((W, H), Image.LANCZOS), (k % N % 4 * W, k % N // 4 * H)); s = k; T.paste(im.resize((159, 89), Image.LANCZOS), (n % 28 * 160, n // 28 * 90))
        if k % N == N - 1 or k == KC - 1: L.save(f'{O}/anh/{k // N:02d}.jpg', quality=78)
    else: q.text((n % 28 * 160 + 60, n // 28 * 90 + 38), i, fill=200)
    if i[0] == 'M': shutil.copy(f'{G}/qa/clip/{i}.mp4', f'{O}/clip/')
    Z.append(dict(i=i, t=P.get(i) or C.get(i) or r[3], n=r[2], d=int(m[1]) if m else None, ok=r[12] == 'QA đạt', g=g.replace(m[0], '') if m else g, a=s))
# gộp tiếng: 15 món một gói MP3, mỗi món nhớ [gói, bắt đầu, dài] giây
SR = 44100; M = [z for z in Z if z['i'][0] in 'NP']
for k in range(0, len(M), 15):
    b = bytearray()
    for z in M[k:k + 15]:
        x = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{K}/{"voices" if z["i"][0] == "N" else "sfx"}/mau/{z["i"]}.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; z['p'] = [k // 15, round(len(b) / 2 / SR, 3), round(len(x) / 2 / SR, 3)]; b += x + bytes(SR)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-i', '-', '-b:a', '80k', f'{O}/am/{k // 15:02d}.mp3'], input=bytes(b), check=True)
T.save(f'{G}/qa/contact_557.jpg', quality=78); json.dump(Z, open(f'{O}/data.json', 'w'), ensure_ascii=False, indent=0)
Image.open(f'{G}/qa/assets/J04.jpg').convert('L').crop((2, 2, 638, 538)).save(f'{O}/anh/mo.jpg', quality=88)
D = sum(z['ok'] for z in Z); X = [z for z in Z if not z['ok']]; h = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'trang_tong.html')).read()
open(f'{O}/index.html', 'w').write(h.replace('__DAT__', str(D)).replace('__CON__', 'Còn chờ: ' + ', '.join(f"{z['i']} ({z['t']})" for z in X) + '.' if X else 'Không còn món nào treo.')); print(D, len(Z), [z['i'] for z in X])
