#!/usr/bin/env python3
"""direct.json + segs.json → voice/lNNN.wav bằng giọng Anh Kokoro. Cùng đầu ra với say.py nên compile.py, mix.py và bước render dùng như cũ.
Trong film.txt, cột giọng ghi tên ở voices_en.json (vd `EN Boy`). Máy nghe lại từng câu, câu nào sai chữ thì đọc lại ở nhịp khác."""
import sys, os, json, re, hashlib, subprocess, numpy as np, soundfile as sf, pyworld as pw, scipy.signal as sg
H = os.path.dirname(os.path.abspath(__file__)); SR = 48000; C = json.load(open(H + '/voices_en.json'))['voices']; K = A = None
def tts(text, voice, lang, speed):
    global K; os.makedirs('voice/takes', exist_ok=True); f = 'voice/takes/' + hashlib.sha1(f'{text}|{voice}|{lang}|{speed:.3f}|en1'.encode()).hexdigest()[:16] + '.wav'
    if os.path.exists(f): return sf.read(f, dtype='float32')[0]
    if K is None:
        from kokoro_onnx import Kokoro
        d = os.environ.get('KOKORO_HOME') or os.path.expanduser('~/.cache/kokoro'); import onnxruntime as rt; so = rt.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('WTH', 0)); K = Kokoro.from_session(rt.InferenceSession(d + '/kokoro-v1.0.onnx', so, providers=['CPUExecutionProvider']), d + '/voices-v1.0.bin')
    x, sr = K.create(text, voice=voice, lang=lang, speed=speed); x = sg.resample_poly(x, SR // 1000, sr // 1000).astype(np.float32); a = np.where(np.abs(x) > .01)[0]; x = x[max(0, a[0] - 960):a[-1] + 2400] if len(a) else x; sf.write(f, x, SR); return sf.read(f, dtype='float32')[0]
def f0(w):
    x = np.convolve(w, np.ones(6) / 6, 'same')[::6].astype(np.float64); f, _ = pw.harvest(x, SR // 6, f0_floor=55, f0_ceil=600, frame_period=10); v = f[f > 0]
    if len(v) < 8: return 0, 0
    st = 12 * np.log2(v / np.median(v)); return float(np.median(v)), float(np.percentile(st, 90) - np.percentile(st, 10))
NUM = dict(zip('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(), range(21))) | {'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90, 'hundred': 100, 'thousand': 1000}
ws = lambda s: [str(NUM.get(x, x)).rstrip('0') or '0' if x in NUM or x.isdigit() else x for x in re.findall(r"[a-z]+|\d+", re.sub(r"[’']", '', re.sub(r'(?<=\d),(?=\d)', '', s.lower())))]   # số viết chữ hay chữ số đều coi như nhau
META = {}; NAMES = ''; SAY = []   # SAY: cách đọc tên riêng khai ở đầu film.txt, vd `say: Wukong=Woo-kong; Ne Zha=Nuh Jah` (phụ đề vẫn giữ tên gốc)
def wrong(w, text):
    global A; hf = 'voice/takes/' + hashlib.sha1(w.astype(np.float32).tobytes()).hexdigest()[:16] + '.txt'
    if A is None and not os.path.exists(hf):
        from faster_whisper import WhisperModel
        m = os.path.expanduser('~/.vieneu-tts/models/whisper-small'); A = WhisperModel(m if os.path.isdir(m) else 'small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('WTH', 0)))
    if os.path.exists(hf): h = open(hf).read()
    else:
     x = np.pad(sg.resample_poly(w, 1, 3).astype(np.float32), (1600, 4800)); h = ' '.join(s.text for s in A.transcribe(x, language='en', beam_size=1, temperature=0, condition_on_previous_text=False, initial_prompt=NAMES or None)[0]); open(hf, 'w').write(h)
    a, b = ''.join(ws(text)), ''.join(ws(h)); d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, cb in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (ca != cb))
    return d[-1] / max(1, len(a)), h.strip()
def shape(w, tempo, pitch, tone):
    fl = []
    if abs(tempo - 1) > .01 or abs(pitch) > .05: fl.append(f'rubberband=tempo={tempo:.4f}:pitch={2 ** (pitch / 12):.5f}:formant=preserved:transients=smooth:window=short')
    if abs(tone) > .05: fl.append(f'rubberband=tempo=1:pitch={2 ** (tone / 12):.5f}:formant=shifted')
    if not fl: return w
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', ','.join(fl), '-f', 'f32le', '-'], input=np.pad(w, (4800, 4800)).astype(np.float32).tobytes(), capture_output=True, check=True).stdout; y = np.frombuffer(r, np.float32).copy(); a = np.where(np.abs(y) > .01)[0]; return y[max(0, a[0] - 960):a[-1] + 2400]
def split(t):
    out = []
    for x in re.split(r'(?<=[.!?…])\s+', re.sub(r'^[….\s]+', '', t.strip())):
        if not re.search(r'\w', x): continue
        if out and not out[-1].endswith('…') and (min(len(out[-1].split()), len(x.split())) < 3 or len((out[-1] + ' ' + x).split()) <= 9): out[-1] += ' ' + x
        else: out.append(x)
    return out
def read(x, v, d):
    say = re.sub(r'\s*[—–]\s*$', ',', x).lstrip('… ').replace('…', '...'); spk = say; sp = v['speed'] * float(os.environ.get('SPEED', .95)) * d.get('speed', 1); T = []
    for a_, b_ in SAY: spk = re.sub(r'\b' + re.escape(a_) + r'\b', b_, spk)
    for k, q in enumerate((1, .96, 1.05, .91, 1.1)):                 # Kokoro đọc giống hệt khi cùng nhịp: đổi nhịp là có bản đọc khác
        w = tts(spk, v['voice'], v['lang'], round(sp * q, 3)); e, h = wrong(w, say); T.append((e, -f0(w)[1] if d.get('want') == 'hi' else 0, k, w, h))
        if sum(t[0] <= .12 for t in T) >= (2 if d.get('want') == 'hi' else 1): break
    ok = [t for t in T if t[0] <= .12]; b = min(ok, key=lambda t: t[1]) if ok else min(T, key=lambda t: t[0]); return shape(b[3], 1, d.get('pitch', 0) + v.get('pitch', 0), v.get('tone', 0) + d.get('tone', 0)), b
def main():
    global NAMES
    hd = open('film.txt', encoding='utf-8').read().split('\n=='); M = dict(l.split(':', 1) for l in hd[0].split('\ncast:')[0].split('\n') if ':' in l); SAY.clear(); SAY.extend([x.strip() for x in q.split('=')] for q in M.get('say', '').split(';') if '=' in q); NAMES = 'A fairy tale. Names: ' + ', '.join(dict.fromkeys([a for a, _ in SAY] + re.findall(r'(?<=[a-z,] )[A-Z][a-z]{3,}', ' '.join(s_['text'] for s_ in json.load(open('segs.json'))['segments']))))[:380] + '.'
    D = json.load(open('direct.json')); S = json.load(open('segs.json'))['segments']; NP = int(os.environ.get('NP', max(1, (os.cpu_count() or 2) // 2)))
    if '--part' in sys.argv:
        k, n = map(int, sys.argv[sys.argv.index('--part') + 1].split('/'))
        for i, s in enumerate(S):
            if i % n == k: [read(x, C[s['voice']], D[f'l{i:03d}']) for x in split(s['text'])]
        return
    if NP > 1: [q.wait() for q in [subprocess.Popen([sys.executable, __file__, '--part', f'{k}/{NP}'], env={**os.environ, 'WTH': '2', 'OMP_NUM_THREADS': '2'}) for k in range(NP)]]
    P = {}; R = []; os.makedirs('voice', exist_ok=True)
    for i, s in enumerate(S):
        lid = f'l{i:03d}'; v = C[s['voice']]; buf = []; mk = []; pos = 0; parts = split(s['text'])
        for j, x in enumerate(parts):
            w, b = read(x, v, D[lid]); w = w / (np.percentile(np.abs(w), 99.5) + 1e-6) * .5; R.append([lid, x, D[lid]['want'], b[2], round(b[0], 2), b[4]])
            if j: g = {'…': .5, '?': .34, '!': .22}.get(parts[j - 1].rstrip()[-1], .32); buf.append(np.zeros(int(g * SR), np.float32)); pos += g
            buf.append(w.astype(np.float32)); mk.append([round(pos, 3), round(pos + len(w) / SR, 3), x]); pos += len(w) / SR
        sf.write(f'voice/{lid}.wav', np.clip(np.concatenate(buf), -.99, .99), SR, subtype='PCM_16'); P[lid] = mk
    json.dump(P, open('voice/parts.json', 'w')); json.dump([[s['text'], s['voice']] for s in S], open('voice/done.json', 'w')); json.dump(R, open('voice/takes.json', 'w')); bad = [r for r in R if r[4] > .12]
    print(f'{len(S)} câu, {len(R)} đoạn · nghe lại sai: {len(bad)}'); [print('  ', r[0], r[4], r[1], '→', r[5]) for r in bad]
if __name__ == '__main__': main()
