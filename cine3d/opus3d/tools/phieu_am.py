"""Phiếu QA hình cho giọng (N) và nhạc (O): sóng + phổ + tham số → qa/assets/<mã>.jpg.
python3 phieu_am.py N            (đọc voices/mau)      |  NHAC=<thư mục ogg+json> python3 phieu_am.py O"""
import json, os, subprocess as sp, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from multiprocessing import Pool
G = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); K = f'{G}/channels/linh-thu-thuy-mac'; SR = 24000
fo = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', s)
def ve(a):
    i, ten, dong, f = a; x = np.frombuffer(sp.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, 'f4'); L = Image.new('L', (960, 540), 18); d = ImageDraw.Draw(L)
    d.text((20, 10), f'{i} · {ten}', fill=245, font=fo(22)); [d.text((20, 40 + 18 * k), s[:125], fill=165, font=fo(13)) for k, s in enumerate(dong)]
    n = 920; g = max(.05, np.abs(x).max()); [d.line((20 + k, 170 - 44 * q.max() / g, 20 + k, 170 - 44 * q.min() / g), fill=215) for k, q in enumerate(np.array_split(x, n))]
    N = 2048; p = np.pad(x, (N // 2, N)); M = 3 if len(x) > SR * 40 else 1; S = np.zeros((n, N // 2 + 1))
    for m in range(M): st = np.minimum(np.linspace(0, len(x), n + 1)[:-1] + m * len(x) / n / M, len(x)).astype(int); S = np.maximum(S, np.abs(np.fft.rfft(np.array([p[k:k + N] for k in st]) * np.hanning(N))))
    fr = np.geomspace(50, 11500, 291); b = np.clip((fr * N / SR).astype(int), 1, N // 2); Y = np.array([S[:, u:max(u + 1, v)].max(1) for u, v in zip(b, b[1:])]); Y = 20 * np.log10(Y + 1e-6); Y = np.clip((Y - Y.max() + 72) / 72, 0, 1) ** 1.3 * 255; L.paste(Image.fromarray(Y[::-1].astype('u1')), (20, 225))
    for h in (100, 1000, 10000): y = 515 - 290 * np.log(h / 50) / np.log(230); d.text((24, y - 8), f'{h // 1000}k' if h > 999 else str(h), fill=255, font=fo(11)); d.line((20, y, 940, y), fill=70)
    d.text((880, 518), f'{len(x) / SR:.0f} s', fill=140, font=fo(12)); L.save(f'{G}/qa/assets/{i}.jpg', quality=80)
if __name__ == '__main__':
    A = []
    if sys.argv[1] == 'N':
        for i, v in json.load(open(f'{K}/voices/voice_bible.json'))['giong'].items(): t = {a: b for a, b in v.items() if a not in ('ten', 'mau', 'do', 'gan_nhat')}; s = ' · '.join(f'{a} {b}' for a, b in t.items()); A.append((i, v['ten'], [s[:120], f"F0 {v['do']['f0']} Hz · {v['do']['giay']} s · gần giống nhất {v['gan_nhat'][0]} (cách {v['gan_nhat'][1]})" + (f" · máy nghe lại lời {v['asr']:.0%}" if v.get('asr') is not None else ''), ' / '.join(v['mau'])], f'{K}/voices/mau/{i}.mp3'))
    else:
        for c in json.load(open(f'{K}/music/cues.json')):
            f = f"{os.environ['NHAC']}/{c['name']}"; m = json.load(open(f + '.json'))
            A.append((c['name'], c['title'], [f"{c['mood_vi']} · {c['bpm']} BPM · {c['key']} · seed {c['seed']} · {m['dur']} s", f"{m['lufs']} LUFS · đỉnh {m['peak']} dBTP · mối nối vòng {m['seam']} · lặng {m['silent']:.0%}", c['caption']], f + '.ogg'))
    with Pool(4) as p: p.map(ve, A)
    print(len(A))
