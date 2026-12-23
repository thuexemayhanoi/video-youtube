"""Hậu kỳ một đoạn nhạc: cắt lặng đầu/đuôi → nối vòng (đuôi hòa vào đầu 4 s) → −14 LUFS, đỉnh ≤ −1,5 dBTP → ogg + số đo.
python3 post_cue.py in.wav out.ogg [--bo A B]   (cần numpy, ffmpeg; --bo: cắt bỏ đoạn hẫng A–B giây, nối chồng 1,5 s)"""
import json, os, re, subprocess as sp, sys, wave
import numpy as np
src, dst = sys.argv[1:3]; SR = 48000; F = 'ffmpeg -nostdin -hide_banner -loglevel error -y'.split()
x = np.frombuffer(sp.run(F + ['-i', src, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
if '--bo' in sys.argv:
    A, B = [int(float(v) * SR) for v in sys.argv[sys.argv.index('--bo') + 1:][:2]]; h = SR * 3 // 2; v = np.linspace(0, np.pi / 2, h)[:, None]; p, q = x[:A], x[B:]
    x = np.concatenate([p[:-h], p[-h:] * np.cos(v) + q[:h] * np.sin(v), q[h:]]) if len(q) > h else p
e = np.abs(x).max(1); w = SR // 20; k = np.array([e[i:i + w].max() for i in range(0, len(e) - w, w)]); on = np.where(k > .012)[0]
x = x[on[0] * w:(on[-1] + 1) * w]; n = 4 * SR; u = np.linspace(0, np.pi / 2, n)[:, None]
y = x[:-n].copy(); y[:n] = x[:n] * np.sin(u) + x[-n:] * np.cos(u)   # đầu mới = đuôi cũ tắt dần + đầu cũ lớn dần → phát lặp không hẫng
tmp = dst + '.wav'
def save(a):
    with wave.open(tmp, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())
def lufs(p):
    r = sp.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[-1]
    return float(re.search(r'I:\s+(-?[\d.]+)', r)[1]), float(re.search(r'Peak:\s+(-?[\d.]+)', r)[1])
save(y); I, P = lufs(tmp); g = 10 ** ((-14 - I) / 20); c = .8
y = y * g; a = np.abs(y); y = np.where(a > c * .75, np.sign(y) * (c * .75 + c * .25 * np.tanh((a - c * .75) / (c * .25))), y)   # nén mềm phần vượt đỉnh
save(y); I2, _ = lufs(tmp)
if abs(I2 + 14) > .3: y *= min(10 ** ((-14 - I2) / 20), .84 / np.abs(y).max()); save(y)
sp.run(F + ['-i', tmp, '-c:a', 'libvorbis', '-q:a', '6', dst], check=True); os.remove(tmp); I, P = lufs(dst)
j = np.abs(y[0] - y[-1]).max(); h = SR // 2; r = np.array([np.sqrt(np.mean(y[i:i + h] ** 2)) for i in range(0, len(y) - h, h)]); hang = run = 0   # hẫng: quãng dài nhất dưới −30 dB so với chỗ to nhất
for v in r < r.max() * 10 ** -1.5: run = run + 1 if v else 0; hang = max(hang, run)
m = dict(name=os.path.basename(dst)[:-4], dur=round(len(y) / SR, 1), lufs=I, peak=P, seam=round(float(j), 3), silent=round(float((k[on[0]:on[-1]] < .004).mean()), 3), hang=hang / 2)
m['ok'] = bool(60 <= m['dur'] <= 180 and -15.2 <= I <= -13 and P <= -.5 and m['hang'] <= 8); print(json.dumps(m)); json.dump(m, open(dst[:-4] + '.json', 'w'))
