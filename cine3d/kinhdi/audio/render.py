#!/usr/bin/env python3
"""Kinh dị · render AT (SFX) / NH (music) assets → OGG + waveform/spectrum preview + measurements + registry.

  python cine3d/kinhdi/audio/render.py AT001 AT002      # selected IDs
  python cine3d/kinhdi/audio/render.py --all AT         # a whole category (AT | NH)
  python cine3d/kinhdi/audio/render.py --range AT001 AT020

Loudness: SFX −18 LUFS, music −20 LUFS integrated, true peak ≤ −1.5 dBTP (measured on the encoded OGG with
ffmpeg ebur128). Output: cine3d/kinhdi/audio/out/<ID>.ogg (libvorbis 48 kHz stereo), cine3d/kinhdi/previews/<ID>.png,
cine3d/kinhdi/audio/qa_audio.json, cine3d/kinhdi/registry/AT.json | NH.json.
"""
import sys, os, json, re, subprocess, tempfile, time, hashlib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, stft

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
KD = os.path.dirname(HERE); REPO = os.path.dirname(os.path.dirname(KD))
OUT = os.path.join(HERE, 'out'); PREV = os.path.join(KD, 'previews'); REG = os.path.join(KD, 'registry')
QA = os.path.join(HERE, 'qa_audio.json')
from dsp import SR, limiter, hp  # noqa: E402

TARGET = {'AT': -18.0, 'NH': -20.0}; QUAL = {'AT': 4, 'NH': 5}; TP_MAX = -1.5


def ebur(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', r); TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r); LRA = re.findall(r'LRA:\s+(-?[\d.]+) LU', r)
    return float(I[-1]), float(TP[-1]), float(LRA[-1]) if LRA else None

def true_peak(x):
    y = resample_poly(x, 4, 1, axis=0); return 20 * np.log10(np.abs(y).max() + 1e-12)

def master(x, cat, tmp):
    """Gain to target LUFS, look-ahead limit so the true peak stays under −2 dBTP (margin for Vorbis)."""
    x = np.asarray(x, float); x = x - x.mean(0)
    x /= np.abs(x).max() + 1e-12; x *= .5
    w = os.path.join(tmp, 'm.wav')
    for it in range(5):
        sf.write(w, x, SR, subtype='FLOAT'); I, _, _ = ebur(w)
        x = x * 10 ** ((TARGET[cat] - I) / 20)
        tp = true_peak(x)
        if tp <= -2.2 and abs(TARGET[cat] - I) < .15: break
        if tp > -2.2:
            ceil = 10 ** ((-2.6 - max(0, tp - np.max(np.abs(x)) * 0)) / 20)
            for _ in range(4):
                x = limiter(x, ceil=ceil); tp = true_peak(x)
                if tp <= -2.2: break
                ceil *= 10 ** ((-2.3 - tp) / 20)
    return x

def best_seam(x):
    """For a circular (loopable) buffer: rotate it so the file starts where the 50 ms level before and after the
    cut differ least (a steady spot, not on a transient). Rotation keeps the loop seamless."""
    m = np.abs(x).mean(1) ** 2 if x.ndim == 2 else x ** 2; n = len(m); w = int(SR * .05); hop = int(SR * .005)
    c = np.concatenate([m, m[:w]]); cs = np.concatenate([[0], np.cumsum(c)])
    starts = np.arange(0, n, hop); after = (cs[starts + w] - cs[starts]) / w
    before = np.roll(after, w // hop)
    la = 10 * np.log10(after + 1e-12); d = np.abs(la - 10 * np.log10(before + 1e-12))
    d = d + .15 * np.clip(la - np.median(la), 0, None)   # prefer a quiet, steady spot (not inside a tonal event)
    s = int(starts[int(np.argmin(d))]); return np.roll(x, -s, axis=0), s / SR

def encode(x, cat, path, tmp):
    w = os.path.join(tmp, 'e.wav'); g = 1.0
    for _ in range(4):
        sf.write(w, np.clip(x * g, -1, 1), SR, subtype='PCM_24')
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', w, '-c:a', 'libvorbis', '-q:a', str(QUAL[cat]), '-ar', str(SR), '-ac', '2', path], check=True)
        I, TP, LRA = ebur(path)
        if TP <= TP_MAX - .05: return I, TP, LRA
        g *= 10 ** ((TP_MAX - .25 - TP) / 20)
    return I, TP, LRA

def metrics(path, loop):
    y, sr = sf.read(path, always_2d=True); y = y.astype(float); mono = y.mean(1); n = len(mono)
    fr = int(sr * .05); nb = n // fr
    blk = 20 * np.log10(np.sqrt((mono[:nb * fr].reshape(nb, fr) ** 2).mean(1) + 1e-12))
    sil = float((blk < -60).mean())
    w = int(sr * .5); a = 20 * np.log10(np.sqrt(np.mean(mono[:w] ** 2)) + 1e-12); b = 20 * np.log10(np.sqrt(np.mean(mono[-w:] ** 2)) + 1e-12)
    d = np.diff(mono); jump = float(abs(mono[0] - mono[-1]) / (np.sqrt(np.mean(d ** 2)) + 1e-12))
    corr = float(np.corrcoef(y[:, 0], y[:, 1])[0, 1])
    return {'duration': round(n / sr, 2), 'silence_ratio': round(sil, 3), 'loop_gap_db_500ms': round(abs(a - b), 2), 'loop_gap_db_50ms': round(float(abs(blk[0] - blk[-1])), 2),
            'seam_jump_vs_rms_diff': round(jump, 2), 'clipping': bool(np.abs(y).max() >= .999), 'sample_peak': round(float(np.abs(y).max()), 3), 'lr_corr': round(corr, 3), 'loopable': loop}


# ------------------------------------------------------------------ preview image (numpy + PIL)
def cmap(v):
    """0..1 → RGB (black → indigo → magenta → orange → pale yellow)."""
    stops = np.array([[0, 0, 0], [30, 12, 70], [120, 25, 120], [210, 70, 60], [250, 170, 40], [255, 250, 200]], float)
    v = np.clip(v, 0, 1) * (len(stops) - 1); i = np.minimum(v.astype(int), len(stops) - 2); f = (v - i)[..., None]
    return (stops[i] * (1 - f) + stops[i + 1] * f).astype(np.uint8)

def preview(path, png, title, info):
    from PIL import Image, ImageDraw, ImageFont
    y, sr = sf.read(path, always_2d=True); n = len(y); W, H = 1200, 640; X0, X1 = 60, W - 20
    img = Image.new('RGB', (W, H), (14, 14, 18)); dr = ImageDraw.Draw(img)
    try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15); Fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    except Exception: F = Fs = ImageFont.load_default()
    dr.text((X0, 8), title, fill=(235, 235, 235), font=F); dr.text((X0, 30), info, fill=(170, 170, 180), font=Fs)
    cols = X1 - X0
    for ch, (top, h) in enumerate([(52, 80), (136, 80)]):
        mid = top + h // 2; dr.line([(X0, mid), (X1, mid)], fill=(50, 50, 60))
        for lvl in (.5, 1.0):
            for s in (-1, 1): dr.line([(X0, mid - s * lvl * h / 2), (X1, mid - s * lvl * h / 2)], fill=(35, 35, 45))
        seg = np.array_split(y[:, ch], cols)
        for i, s_ in enumerate(seg):
            lo, hi = float(s_.min()), float(s_.max()); r_ = float(np.sqrt(np.mean(s_ ** 2)))
            dr.line([(X0 + i, mid - hi * h / 2), (X0 + i, mid - lo * h / 2)], fill=(90, 160, 220) if ch == 0 else (120, 200, 150))
            dr.line([(X0 + i, mid - r_ * h / 2), (X0 + i, mid + r_ * h / 2)], fill=(200, 230, 255) if ch == 0 else (210, 255, 220))
        dr.text((8, mid - 6), 'L' if ch == 0 else 'R', fill=(200, 200, 200), font=Fs)
    # spectrogram, log frequency 30 Hz – 20 kHz
    mono = y.mean(1); f, t, Z = stft(mono, sr, nperseg=2048, noverlap=2048 - 512)
    S = 20 * np.log10(np.abs(Z) + 1e-9); top, h = 226, 370
    fl = np.geomspace(30, 20000, h)[::-1]; idx = np.clip(np.searchsorted(f, fl), 0, len(f) - 1)
    S = S[idx]; ti = np.linspace(0, S.shape[1] - 1, cols).astype(int); S = S[:, ti]
    vmax = np.percentile(S, 99.7); v = (S - (vmax - 80)) / 80
    img.paste(Image.fromarray(cmap(v)), (X0, top))
    for fr_ in (50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000):
        yy = top + int((np.log(20000) - np.log(fr_)) / (np.log(20000) - np.log(30)) * h)
        dr.line([(X0 - 5, yy), (X0, yy)], fill=(200, 200, 200)); dr.text((4, yy - 6), f'{fr_ // 1000}k' if fr_ >= 1000 else str(fr_), fill=(200, 200, 200), font=Fs)
    dur = n / sr; step = 1 if dur <= 12 else 2 if dur <= 25 else 10
    for s_ in np.arange(0, dur + 1e-6, step):
        xx = X0 + int(s_ / dur * (cols - 1)); dr.line([(xx, top + h), (xx, top + h + 5)], fill=(200, 200, 200)); dr.text((xx - 6, top + h + 7), f'{s_:g}s', fill=(200, 200, 200), font=Fs)
    dr.text((X0, H - 18), 'trên: dạng sóng L/R (đỉnh + RMS) · dưới: phổ STFT, trục tần số log 30 Hz–20 kHz, thang 80 dB', fill=(130, 130, 140), font=Fs)
    img.save(png, optimize=True)


# ------------------------------------------------------------------ registry
def upd_registry(cat, entries):
    p = os.path.join(REG, f'{cat}.json'); cur = json.load(open(p)) if os.path.exists(p) else []
    m = {e['id']: e for e in cur}; m.update({e['id']: e for e in entries})
    json.dump([m[k] for k in sorted(m)], open(p, 'w'), ensure_ascii=False, indent=1)

def main(ids):
    plan = {a['id']: a for a in json.load(open(os.path.join(REPO, 'planning/kenh-kinh-di/asset-bible-320/plan_320.json')))['assets']}
    qa = json.load(open(QA)) if os.path.exists(QA) else {}
    cp = os.path.join(HERE, 'selfcheck.json'); CHECK = json.load(open(cp)) if os.path.exists(cp) else {}
    os.makedirs(OUT, exist_ok=True); os.makedirs(PREV, exist_ok=True); regs = {'AT': [], 'NH': []}
    for i in ids:
        cat = i[:2]; mod = __import__('sfx' if cat == 'AT' else 'music'); spec = mod.ASSETS[i]; t0 = time.time()
        x = spec['build'](); seam = None
        x = hp(np.asarray(x, float), 25, 2, circ=spec.get('loop', True))   # trim inaudible sub-rumble
        if spec.get('loop', True) and not spec.get('fixed_seam'): x, seam = best_seam(x)
        with tempfile.TemporaryDirectory() as tmp:
            x = master(x, cat, tmp); path = os.path.join(OUT, f'{i}.ogg'); I, TP, LRA = encode(x, cat, path, tmp)
        m = metrics(path, spec.get('loop', True)); m.update({'lufs': I, 'true_peak_dbtp': TP, 'lra': LRA, 'target_lufs': TARGET[cat],
                 'kbytes': round(os.path.getsize(path) / 1024, 1), 'seam_rotation_s': seam, 'build_s': round(time.time() - t0, 1)})
        ok = abs(I - TARGET[cat]) <= 1.0 and TP <= TP_MAX and not m['clipping'] and m['silence_ratio'] < .4 and (not m['loopable'] or m['loop_gap_db_50ms'] <= 3) and (m['loopable'] or m['loop_gap_db_50ms'] <= 6)
        m['pass_metrics'] = bool(ok); qa[i] = m
        p = plan[i]; png = os.path.join(PREV, f'{i}.png')
        preview(path, png, f"{i} · {p['name']} — {spec.get('title', '')}",
                f"{m['duration']} s · {I:.1f} LUFS · TP {TP:.1f} dBTP · LRA {LRA} · L/R corr {m['lr_corr']} · {'vòng lặp, chênh đầu/cuối ' + str(m['loop_gap_db_50ms']) + ' dB' if m['loopable'] else 'one-shot'} · im lặng {m['silence_ratio']:.0%} · {m['kbytes']} KB")
        regs[cat].append({'id': i, 'name': p['name'], 'desc': spec['desc'], 'path': os.path.relpath(path, REPO), 'preview': os.path.relpath(png, REPO),
                          'source': f"procedural numpy (kinhdi/audio/{'sfx.py' if cat == 'AT' else 'music.py'}#{i}, dsp.py)", 'license': 'MIT (mã dự án), âm thanh thuộc dự án',
                          'origin': spec.get('origin', 'new'), 'reuse_of': spec.get('reuse_of'), 'videos': p['videos'], 'shared': p['shared'],
                          'status': 'built' if ok else 'needs_fix',
                          'self_check': f"đo: {I:.1f} LUFS, TP {TP:.1f} dBTP, {m['duration']} s, im lặng {m['silence_ratio']:.0%}, " + (f"chênh mức đầu/cuối {m['loop_gap_db_50ms']} dB (50 ms)" if m['loopable'] else 'one-shot') + "; " + CHECK.get(i, 'chưa xem ảnh phổ'),
                          'issues': [] if ok else ['chỉ số đo chưa đạt']})
        print(i, json.dumps({k: m[k] for k in ('duration', 'lufs', 'true_peak_dbtp', 'loop_gap_db_50ms', 'seam_jump_vs_rms_diff', 'silence_ratio', 'lr_corr', 'kbytes', 'build_s', 'pass_metrics')}), flush=True)
        json.dump(qa, open(QA, 'w'), indent=1, sort_keys=True)
    for c, e in regs.items():
        if e: upd_registry(c, e)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--all']:
        ids = sorted(__import__('sfx' if a[1] == 'AT' else 'music').ASSETS)
    elif a[:1] == ['--range']:
        p, s, e = a[1][:2], int(a[1][2:]), int(a[2][2:]); ids = [f'{p}{k:03d}' for k in range(s, e + 1)]
    else: ids = a
    main(ids)
