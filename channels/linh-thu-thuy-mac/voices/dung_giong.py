#!/usr/bin/env python3
"""A12 · Bộ giọng Linh Thú: 30 giọng (N01–N30) từ 25 giọng nền VieNeu chạy offline + xử lý bằng FFmpeg/numpy.
  dung_giong.py mau [N05 …]            dựng mẫu 3 câu → mau/Nxx.mp3 và đo khoảng cách giữa các giọng (voice_bible.json › do)
  dung_giong.py doc N20 "câu thoại" ra.wav   đọc một câu bằng giọng trong sổ (dùng cho phim)
Cần venv của skill vieneu-tts: đặt VTTS=<đường dẫn scripts/vieneu_tts.py>, VPY=<python của venv>. Không gọi API nào."""
import json, os, subprocess, sys, tempfile, glob
import numpy as np, soundfile as sf
D = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(D, 'voice_bible.json'); SR = 48000
VTTS = os.environ.get('VTTS') or next(iter(glob.glob('/root/.claude/plugins/synced/*/vieneu-tts/skills/vieneu-tts/scripts/vieneu_tts.py')), ''); VPY = os.environ.get('VPY') or os.path.expanduser('~/.vieneu-tts/venv/bin/python')
def ff(x, af):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], input=x.astype('f4').tobytes(), capture_output=True); assert p.returncode == 0, p.stderr.decode(); return np.frombuffer(p.stdout, 'f4').copy()
def env(x, w=960): return np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same') + 1e-9)
def xuly(x, v):
    """chuỗi xử lý: cao (tỉ lệ cao độ), ong (cỡ ống thanh = formant), khan (rè), gam (gầm AM), chong (nhiều tầng), eq, vang"""
    r = np.random.default_rng(7); n0 = len(x); c, o = v.get('cao', 1), v.get('ong', 1)
    if o != 1: x = ff(x, f'rubberband=pitch={o}:formant=shifted')      # đổi cả ống thanh
    if c / o != 1: x = ff(x, f'rubberband=pitch={c / o:.4f}:formant=preserved')   # rồi đưa cao độ về chỗ muốn
    if v.get('chong'): y = np.zeros(len(x) + SR // 4, 'f4'); [y.__setitem__(slice(d_, d_ + len(z)), y[d_:d_ + len(z)] + z * g) for p, d, g in v['chong'] for z, d_ in [(ff(x, f'rubberband=pitch={p}'), int(d * SR))]]; x = y
    t = np.arange(len(x)) / SR; e = env(x)
    if v.get('khan'): k = v['khan']; nz = ff(r.standard_normal(len(x)).astype('f4'), 'highpass=f=900,lowpass=f=5200'); x = x * (1 - .35 * k) + nz * e * k * .55; x = x * (1 - k * .3 * (np.sin(2 * np.pi * (27 + 4 * np.sin(t * 9)) * t) > .55))
    if v.get('gam'): k = v['gam']; x = np.tanh(x * (1 + 6 * k)) / (1 + 3 * k) * (1 - k * .55 * (.5 + .5 * np.sin(2 * np.pi * 31 * t + 2 * np.sin(2 * np.pi * 7 * t)))); 
    if v.get('run'): x = x * (1 - v['run'] * .5 * (1 + np.sin(2 * np.pi * 6.2 * t)) * .5)
    if v.get('eq'): x = ff(x, v['eq'])
    if v.get('vang'): s, w = v['vang']; m = int(s * SR); ir = r.standard_normal(m) * np.exp(-6.9 * np.arange(m) / m); ir = ff(ir.astype('f4'), 'lowpass=f=4200,highpass=f=180'); from numpy.fft import rfft, irfft; N = len(x) + len(ir); y = irfft(rfft(x, N) * rfft(ir, N), N); y *= env(x).max() / (env(y).max() + 1e-9); x = np.concatenate([x, np.zeros(len(ir))]) * (1 - w * .4) + y * w
    x = np.nan_to_num(x); L = np.sqrt(np.mean(x[env(x) > env(x).max() * .1] ** 2)); x = x * (10 ** (-20 / 20) / L); p = np.abs(x).max(); return (np.tanh(x / p * 1.05) * .89 if p > .89 else x).astype('f4')
def hat(giay=9, goc=220., note=(0, 3, 7, 10, 12, 10, 7, 5, 3, 0), nu=True):
    """giọng hát không lời: nguồn thanh đới + 4 formant chuyển a → u → i, rung giọng"""
    n = int(giay * SR); t = np.arange(n) / SR; seg = giay / len(note); idx = np.minimum((t / seg).astype(int), len(note) - 1); st = np.array(note, float)[idx]; k = int(.09 * SR); st = np.convolve(np.pad(st, k, 'edge'), np.hanning(2 * k + 1) / np.hanning(2 * k + 1).sum(), 'valid')[:n]; f = goc * 2 ** (st / 12) * (1 + .011 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t % seg) * 2, 0, 1)); ph = 2 * np.pi * np.cumsum(f) / SR; V = {'a': (850, 1220, 2810, 3800), 'u': (370, 950, 2670, 3700), 'i': (320, 2700, 3300, 4100)}; w = .5 + .5 * np.sin(2 * np.pi * t / 6.1); u = .5 + .5 * np.sin(2 * np.pi * t / 9.7 + 1); F = [V['a'][q] * w + (V['u'][q] * u + V['i'][q] * (1 - u)) * (1 - w) for q in range(4)]; y = np.zeros(n)
    for h in range(1, 40): fh = f * h; a = sum(g / (1 + ((fh - F[q]) / bw) ** 2) for q, (g, bw) in enumerate([(1, 90), (.5, 110), (.16, 170), (.1, 200)])); y += np.sin(ph * h) * a / h ** .55 * (fh < 9000)
    y += ff(np.random.default_rng(3).standard_normal(n).astype('f4'), 'highpass=f=1500,lowpass=f=7000')[:n] * .03; y *= np.clip(t / .4, 0, 1) * np.clip((giay - t) / 1.2, 0, 1) * (.75 + .25 * np.sin(2 * np.pi * t / (seg * 2))); return y.astype('f4')
def nen(jobs):   # [(id, câu, giọng, tốc độ)] → {id: sóng}
    T = tempfile.mkdtemp(); json.dump([{'id': i, 'text': s, 'voice': v, 'speed': k} for i, s, v, k in jobs], open(f'{T}/l.json', 'w'), ensure_ascii=False); p = subprocess.run([VPY, VTTS, 'lines', f'{T}/l.json', f'{T}/o'], capture_output=True, text=True); out = {i: sf.read(f'{T}/o/{i}.wav', dtype='float32')[0] for i, *_ in jobs if os.path.exists(f'{T}/o/{i}.wav')}
    if len(out) < len(jobs): sys.exit(p.stderr[-800:])
    return out
def dac(x):   # vân giọng: F0 giữa, độ dao động, 13 MFCC trung bình
    h, w = 480, 2048; E = [x[i:i + w] for i in range(0, len(x) - w, h)]; E = [f for f in E if np.sqrt(np.mean(f * f)) > .02]; f0 = []; M = []; mel = lambda f: 2595 * np.log10(1 + f / 700); fb = np.linspace(mel(80), mel(8000), 28); fr = 700 * (10 ** (fb / 2595) - 1); q = np.fft.rfftfreq(w, 1 / SR); bank = np.array([np.clip(np.minimum((q - fr[i]) / (fr[i + 1] - fr[i]), (fr[i + 2] - q) / (fr[i + 2] - fr[i + 1])), 0, None) for i in range(26)]); dct = np.cos(np.pi / 26 * (np.arange(26) + .5)[None] * np.arange(1, 14)[:, None])
    for f in E: s = np.abs(np.fft.rfft(f * np.hanning(w))) ** 2; ac = np.fft.irfft(s); a, b = SR // 600, SR // 55; k = a + int(np.argmax(ac[a:b])); (ac[k] > .35 * ac[0]) and f0.append(SR / k); M.append(dct @ np.log(bank @ s + 1e-9))
    m = np.mean(M, 0); return {'f0': round(float(np.median(f0)) if f0 else 0, 1), 'mfcc': [round(float(z), 2) for z in m]}
def khac(a, b): return float(abs(np.log2(a['f0'] / b['f0'])) * 12 + np.linalg.norm(np.array(a['mfcc']) - np.array(b['mfcc'])) * .55)
def main():
    J = json.load(open(B)); V = J['giong']; c = sys.argv[1]
    if c == 'doc': v = V[sys.argv[2]]; x = hat() if v.get('hat') else nen([('a', sys.argv[3], v['nen'], v.get('toc', 1))])['a']; sf.write(sys.argv[4], xuly(x, v), SR, subtype='PCM_16'); return
    ids = sys.argv[2:] or list(V); X = nen([(f'{i}_{k}', s, V[i]['nen'], V[i].get('toc', 1)) for i in ids if not V[i].get('hat') for k, s in enumerate(V[i]['mau'])])
    for i in ids:
        v = V[i]; y = [xuly(hat(5, g), v) for g in (196., 262., 330.)] if v.get('hat') else [xuly(X[f'{i}_{k}'], v) for k in range(len(v['mau']))]; z = np.concatenate([q for s in y for q in (s, np.zeros(int(.45 * SR), 'f4'))]); v['do'] = dac(z); v['do']['giay'] = round(len(z) / SR, 1); sf.write('/tmp/_g.wav', z, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/_g.wav', '-ac', '1', '-ar', '32000', '-b:a', '56k', f'{D}/mau/{i}.mp3'], check=True)
    K = [i for i in V if 'do' in V[i]]
    for i in K: g, j = min((khac(V[i]['do'], V[j]['do']), j) for j in K if j != i) if len(K) > 1 else (99, ''); V[i]['gan_nhat'] = [j, round(g, 2)]; print(i, V[i]['ten'], 'f0', V[i]['do']['f0'], 'gần nhất', j, round(g, 2))
    json.dump(J, open(B, 'w'), ensure_ascii=False, indent=1)
if __name__ == '__main__': main()
