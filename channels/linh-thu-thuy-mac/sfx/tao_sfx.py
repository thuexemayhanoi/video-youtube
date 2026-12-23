"""Tiếng động P001–P150: tổng hợp hoàn toàn bằng code (không bản ghi, không model, không cần giấy phép ngoài).
recipes.json là nguồn duy nhất: mỗi tiếng = nhiều lớp. Chạy:
  python3 tao_sfx.py tao [P001 P010-P020]   → sfx/mau/<mã>.mp3 (và .wav vào $SFX_OUT nếu đặt)
  python3 tao_sfx.py kiem                    → đo đỉnh, độ dài, mối nối vòng lặp, độ giống nhau
Lớp: on (nhiễu lọc) · am (âm có cao độ) · go (gõ, chuông, gỗ, đá) · hat (rải nhiều hạt nhỏ) · hong (cổ họng: người, thú) · day (dây gảy).
Khoá chung của lớp: t0 giây bắt đầu, d dài, m mức, env [[t,giá trị]…] theo tỉ lệ 0..1, lap [giây…] lặp lại, rung [Hz, sâu] điều biên."""
import json, os, sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); RJ = os.path.join(HERE, 'recipes.json')
T = lambda d: np.arange(int(d * SR)) / SR
def loc(x, lo=0, hi=0, b=2):
    if lo > 20: x = sosfilt(butter(b, lo, 'hp', fs=SR, output='sos'), x)
    if hi and hi < SR / 2.1: x = sosfilt(butter(b, hi, 'lp', fs=SR, output='sos'), x)
    return x
def nhieu(n, mau, r):
    x = r.standard_normal(n)
    if mau == 'trang': return x
    F = np.fft.rfft(x); f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 20); F *= f ** (-.5 if mau == 'hong' else -1.0); y = np.fft.irfft(F, n); return y / (np.std(y) + 1e-9)
def duong(P, n):   # điểm [[t,v]…] hoặc [v…] hoặc số
    if np.ndim(P) == 0: return np.full(n, float(P))
    P = np.asarray(P, float); u = np.linspace(0, 1, n)
    return np.interp(u, P[:, 0], P[:, 1]) if P.ndim == 2 else np.interp(u, np.linspace(0, 1, len(P)), P)
def cham(n, hz, r, lo=0., hi=1.):   # nhiễu chậm mượt lo..hi
    k = max(4, int(n / SR * hz) + 3); p = r.random(k); x = np.linspace(0, k - 1.001, n); i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return lo + (hi - lo) * (p[i] * (1 - f) + p[np.minimum(i + 1, k - 1)] * f)
def quet(x, F, q=1.2):   # lọc dải trượt theo F(t): hệ số đổi mỗi 128 mẫu, giữ trạng thái giữa các khối
    n = len(x); y = np.zeros(n); B = 128; z = np.zeros(2); F = np.clip(F, 30, SR / 2.2)
    for i in range(0, n, B):
        w = 2 * np.pi * F[i] / SR; a = np.sin(w) / (2 * q); y[i:i + B], z = lfilter([a / (1 + a), 0, -a / (1 + a)], [1, -2 * np.cos(w) / (1 + a), (1 - a) / (1 + a)], x[i:i + B], zi=z)
    return y * q ** .5
def lop(L, r, D):
    k = L['k']; d = L.get('d', D); n = int(d * SR); t = T(d)
    if k == 'on':
        x = nhieu(n, L.get('mau', 'hong'), r); lo, hi = L.get('loc', [0, 0])
        if 'quet' in L: x = quet(x, duong(L['quet'], n) * (cham(n, L['dong'][0], r, 1 - L['dong'][1], 1 + L['dong'][1]) if 'dong' in L else 1), L.get('q', 1.5))
        x = loc(x, lo, hi)
        if 'song' in L: x = x * cham(n, L['song'][0], r, 1 - L['song'][1], 1) ** L.get('mu', 1)
    elif k == 'am':
        f = duong(L['f'], n)
        if 'vib' in L: f = f * (1 + L['vib'][1] * np.sin(2 * np.pi * L['vib'][0] * t))
        if 'lech' in L: f = f * cham(n, 6, r, 1 - L['lech'], 1 + L['lech'])
        p = 2 * np.pi * np.cumsum(f) / SR; fm = L.get('fm'); m = fm[1] * np.sin(p * fm[0]) * duong(fm[2] if len(fm) > 2 else 1, n) if fm else 0
        x = sum(a * np.sin((i + 1) * p + m) for i, a in enumerate(L.get('ho', [1, .4, .2])))
        if L.get('dan'): x = sum(np.sin(p * (1 + c)) for c in np.linspace(-L['dan'], L['dan'], 5)) / 3
    elif k == 'go':
        x = np.zeros(n); tat = L.get('tat', .4)
        for i, a in enumerate(L['f']): x += np.sin(2 * np.pi * a * t * (1 + L.get('tut', 0) * np.exp(-t / .03)) + r.random() * 6) * np.exp(-t / (tat * (a / L['f'][0]) ** -L.get('nhanh', .6))) * (.9 ** i) / (1 + .15 * i)
        c = L.get('cham', .5); m = min(n, int(.03 * SR)); x[:m] += c * loc(r.standard_normal(m), L.get('cl', 800), L.get('ch', 7000)) * np.exp(-np.arange(m) / SR / .004); x *= 1 - np.exp(-t / .0006)
    elif k == 'day':   # dây gảy (Karplus–Strong)
        x = np.zeros(n); N = max(2, int(SR / L['f'])); b = loc(r.uniform(-1, 1, N), 0, L.get('sang', 6000)); g = L.get('giu', .996); y = np.zeros(n + 1); buf = b.copy()
        for i in range(0, n, N): m = min(N, n - i); x[i:i + m] = buf[:m]; buf = g * (.5 * buf + .5 * np.roll(buf, 1))
    elif k == 'hat':   # rải hạt: so/giây, mỗi hạt là một lớp con ngẫu nhiên hoá
        x = np.zeros(n); c = L['con']; ds = duong(L.get('day', 1), 200); N = int(L['so'] * d)
        for _ in range(N):
            u = r.random()
            if r.random() > ds[int(u * 199)]: continue
            q = json.loads(json.dumps(c)); s = r.uniform(*L.get('cao', [.8, 1.25])); q['f'] = (np.asarray(q['f'], float) * s).tolist() if 'f' in q else None
            if q['f'] is None: del q['f']
            if 'loc' in q: q['loc'] = [q['loc'][0] * s, q['loc'][1] * s]
            y = lop(q, r, q.get('d', .05)) * r.uniform(.15, 1) ** L.get('lech', 1.5); a = int(u * n); m = min(len(y), n - a); x[a:a + m] += y[:m]
            if L.get('vong') and m < len(y): x[:len(y) - m] += y[m:]
    elif k == 'hong':   # nguồn thanh môn (xung + hơi) qua cộng hưởng
        f = duong(L['f'], n) * cham(n, 9, r, 1 - L.get('lech', .02), 1 + L.get('lech', .02))
        if 'vib' in L: f = f * (1 + L['vib'][1] * np.sin(2 * np.pi * L['vib'][0] * t))
        ph = np.cumsum(f) / SR; s = (ph % 1); g = np.where(s < .6, np.sin(np.pi * s / .6) ** 2, 0); g = np.diff(g, prepend=0) * 6; g /= np.std(g) + 1e-9
        if L.get('gam'): g = g * (1 + L['gam'] * np.sign(np.sin(np.pi * ph))) * cham(n, 45, r, 1 - .7 * min(1, L['gam']), 1)
        e = (1 - L.get('hoi', .1)) * g + L.get('hoi', .1) * r.standard_normal(n) * 1.2; x = np.zeros(n)
        for i, F in enumerate(L.get('fm', [500, 1500, 2500])): x += quet(e, duong(F, n), L.get('q', 6)) * (.75 ** i)
    if 'rung' in L: x = x * (1 - L['rung'][1] + L['rung'][1] * (.5 + .5 * np.sin(2 * np.pi * L['rung'][0] * t)) ** L.get('nhon', 1))
    if 'bo' in L: x = np.tanh(x / (np.max(np.abs(x)) + 1e-9) * L['bo'])
    if k != 'hat' or 'env' in L: x = x * duong(L.get('env', [[0, 0], [.01, 1], [.97, 1], [1, 0]]), n)
    if k in ('on', 'hong', 'am', 'day'): x = x / (np.max(np.abs(x)) + 1e-9)
    return x
def vang(x, s, m, r, toi=4500):
    n = int(s * SR); h = r.standard_normal(n) * np.exp(-np.arange(n) / SR / (s / 5)); h = loc(h, 150, toi); h /= np.sqrt(np.sum(h ** 2)); y = np.concatenate([x, np.zeros(n)]); c = fftconvolve(x, h)[:len(y)]; y[:len(c)] += m * c; return y
def tao(R):
    r = np.random.default_rng(int(R['id'][1:]) * 7919 + R.get('hat', 0)); D = R['d']; loop = R.get('vong', 0); DD = D + loop; x = np.zeros(int(DD * SR) + SR * 4)
    for L in R['lop']:
        for t0 in L.get('lap', [L.get('t0', 0)]):
            y = lop(L, r, DD) * L.get('m', 1) * (r.uniform(.82, 1.08) if 'lap' in L else 1); a = int(t0 * SR); m = min(len(y), len(x) - a); x[a:a + m] += y[:m]
    x = x[:int(DD * SR)]
    if R.get('vang'): x = vang(x, R['vang'][0], R['vang'][1], r); x = x[:int((DD if loop else DD + R['vang'][0] * .8) * SR)]
    if loop: n = int(D * SR); f = int(loop * SR); w = np.linspace(0, np.pi / 2, f); y = x[:n].copy(); y[:f] = x[:f] * np.sin(w) + x[n:n + f] * np.cos(w); x = y
    x = loc(x - np.mean(x), 28)
    if loop: pass
    else: f = int(.004 * SR); x[:f] *= np.linspace(0, 1, f); f = int(min(.12, D * .15) * SR); x[-f:] *= np.linspace(1, 0, f) ** 1.5
    return x / (np.max(np.abs(x)) + 1e-9) * 10 ** (-1.6 / 20)
def chon(R, A):
    if not A: return R
    S = set()
    for a in A: p = a.split('-'); S |= {f'P{i:03d}' for i in range(int(p[0][1:]), int(p[-1].lstrip('P')) + 1)}
    return [x for x in R if x['id'] in S]
def dac(x):   # dấu vân: năng lượng theo 20 dải + hình bao 12 đoạn
    S = np.abs(np.fft.rfft(x, 1 << 17)) ** 2; f = np.fft.rfftfreq(1 << 17, 1 / SR); b = np.geomspace(40, 18000, 21); p = np.array([S[(f >= a) & (f < c)].sum() for a, c in zip(b, b[1:])]); p = np.log10(p / p.sum() + 1e-5); e = np.array([np.sqrt(np.mean(q ** 2)) for q in np.array_split(x, 12)]); return np.concatenate([p, 2.5 * e / (e.max() + 1e-9), [1.5 * np.log2(len(x) / SR)]])
def mot(R):
    import wave, tempfile
    x = tao(R); O = os.environ.get('SFX_OUT'); w = os.path.join(O, R['id'] + '.wav') if O else tempfile.mktemp('.wav'); f = wave.open(w, 'wb'); f.setparams((1, 2, SR, 0, 'NONE', '')); f.writeframes((x * 32767).astype('<i2').tobytes()); f.close(); m = os.path.join(HERE, 'mau'); os.makedirs(m, exist_ok=True)
    ha = 0
    for _ in range(3):   # MP3 có thể vọt đỉnh sau khi nén: đo lại, hạ đến khi ≤ −1 dBFS
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-af', f'volume={-ha}dB', '-c:a', 'libmp3lame', '-b:a', '80k', '-metadata', f'title={R["id"]} {R["ten"]}', os.path.join(m, R['id'] + '.mp3')], check=True)
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(m, R['id'] + '.mp3'), '-f', 'f32le', '-ac', '1', '-'], capture_output=True).stdout, 'f4'); p = 20 * np.log10(np.abs(y).max())
        if p <= -1.05: break
        ha += p + 1.25
    if not O: os.unlink(w)
    e = np.array([np.sqrt(np.mean(q ** 2)) for q in np.array_split(x, max(4, int(len(x) / SR * 10)))]); n = int(.01 * SR)
    return R['id'], {'dinh': round(20 * np.log10(np.max(np.abs(x))), 2), 'rms': round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1), 'giay': round(len(x) / SR, 2), 'im': round(float(np.mean(e < .001)), 2), 'noi': round(float(abs(x[0] - x[-1])), 3) if R.get('vong') else None}, dac(x)
if __name__ == '__main__':
    from multiprocessing import Pool
    J = json.load(open(RJ)); R = chon(J['tieng'], sys.argv[2:])
    with Pool(4) as p: K = p.map(mot, R, chunksize=1)
    M = {}; loi = 0
    for i, k, v in K: M[i] = v; J['do'] = {**J.get('do', {}), i: k}; bad = not (-1.9 < k['dinh'] <= -1.0) or k['im'] > .72 or k['giay'] < .15 or (k['noi'] or 0) > .25; loi += bad; print(i, 'LỖI' if bad else 'ok', k) if bad or len(K) < 12 else 0
    I = list(M); X = np.array([M[i] for i in I]); G = sorted((float(np.linalg.norm(X[a] - X[b])), I[a], I[b]) for a in range(len(I)) for b in range(a)); print(len(I), 'tiếng, lỗi', loi, '· gần giống nhất', [(round(d, 2), a, b) for d, a, b in G[:8]])
    if len(sys.argv) > 1 and sys.argv[1] == 'tao': json.dump(J, open(RJ, 'w'), ensure_ascii=False, indent=1)
