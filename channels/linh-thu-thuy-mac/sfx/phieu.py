"""Phiếu QA hình cho tiếng động: sóng + phổ (log) → qa/assets/<mã>.jpg 960×540. Dùng: SFX_OUT=<thư mục wav> python3 phieu.py"""
import json, os, wave, numpy as np
from PIL import Image, ImageDraw, ImageFont
from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); Q = os.path.join(H, '../../../qa/assets'); W = os.environ['SFX_OUT']; J = json.load(open(f'{H}/recipes.json')); SR = 48000
fo = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', s)
def ve(R):
    i = R['id']; w = wave.open(f'{W}/{i}.wav'); x = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768; L = Image.new('L', (960, 540), 18); d = ImageDraw.Draw(L); k = J['do'][i]; c = J.get('clap', {}).get(i)
    d.text((20, 12), f"{i} · {R['ten']}", fill=245, font=fo(22)); d.text((20, 42), f"{R['nhom']} · {k['giay']:g} s · đỉnh {k['dinh']:g} dBFS · RMS {k['rms']:g} dB" + (' · lặp vòng được' if R.get('vong') else '') + (f' · máy nghe xếp hạng {c[0]}/150' if c else ''), fill=165, font=fo(14))
    n = 920; s = np.array_split(x, n); [d.line((20 + a, 125 - 52 * q.max(), 20 + a, 125 - 52 * q.min()), fill=215) for a, q in enumerate(s)]
    N = 2048; p = np.pad(x, (N // 2, N)); st = np.linspace(0, len(x), n).astype(int); S = np.abs(np.fft.rfft(np.array([p[a:a + N] for a in st]) * np.hanning(N))) ; f = np.geomspace(40, 18000, 321); b = np.clip((f * N / SR).astype(int), 1, N // 2); G = np.array([S[:, a:max(a + 1, e)].max(1) for a, e in zip(b, b[1:])]); G = 20 * np.log10(G + 1e-6); G = np.clip((G - G.max() + 72) / 72, 0, 1) ** 1.3 * 255; L.paste(Image.fromarray(G[::-1].astype('u1')), (20, 195))
    for h in (100, 1000, 10000): y = 515 - 320 * np.log(h / 40) / np.log(450); d.text((24, y - 8), f'{h // 1000}k' if h > 999 else str(h), fill=255, font=fo(11)); d.line((20, y, 940, y), fill=70)
    d.text((880, 518), f"{k['giay']:g} s", fill=140, font=fo(12)); L.save(f'{Q}/{i}.jpg', quality=80)
if __name__ == '__main__':
    with Pool(4) as p: p.map(ve, J['tieng'])
