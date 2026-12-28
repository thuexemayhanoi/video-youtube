#!/usr/bin/env python3
"""direct.json + segs.json → voice/lNNN.wav: đọc mỗi câu vài lần, chọn bản hợp cảm xúc, chỉnh nhịp/cao độ rồi ghép. Chạy bằng python của vieneu-tts trong thư mục phim.
Bản nào Whisper nghe sai nhiều thì loại, dù diễn hay."""
import sys, os, glob, json, re, hashlib, subprocess, numpy as np, soundfile as sf
V = os.environ.get('VTTS') or sorted(glob.glob('/root/.claude/skills/synced/*/vieneu-tts/scripts'))[0]; sys.path.insert(0, V)
import vieneu_tts as vt, pyworld as pw, unicodedata
from faster_whisper import WhisperModel
D = json.load(open('direct.json')); S = json.load(open('segs.json'))['segments']; SR = vt.SR; os.makedirs('voice/takes', exist_ok=True); eng = None; asr = None; import time; T_ = dict(tts=0, asr=0, f0=0, shape=0)
def split(t):
    p = re.split(r'(?<=[.!?…])\s+', t.strip()); out = []
    for x in p:
        if out and not out[-1].endswith('…') and (min(len(out[-1].split()), len(x.split())) < 3 or len((out[-1] + ' ' + x).split()) <= 9): out[-1] += ' ' + x   # câu cụt đọc liền câu bên cạnh mới tự nhiên
        else: out.append(x)
    return out
def synth(text, voice, seed, T):
    global eng, T_
    k = hashlib.sha1(f'{text}|{voice}|{seed}|{T}|2'.encode()).hexdigest()[:16]; f = f'voice/takes/{k}.wav'
    if os.path.exists(f): return sf.read(f, dtype='float32')[0]
    if eng is None: eng = vt.Engine()
    v = eng.resolve(voice); v = v[0] if isinstance(v, tuple) else v; q0 = time.time(); tx = text
    for r in range(6):                               # thỉnh thoảng bộ đọc trả về tiếng rỗng với một hạt giống: đổi hạt giống, lần cuối bỏ thẻ và dấu lửng
        if r == 4: tx = re.sub(r'^\s*\[[^\]]*\]\s*|[…—–]', ' ', text).strip() or text
        w = np.asarray(eng.synth(eng.norm(tx), v, seed + 31 * r, T, {}), np.float32).reshape(-1)
        if len(w) > .15 * SR and np.abs(w).max() > 1e-4: break
    else: w = np.zeros(int(.4 * SR), np.float32); print('  tiếng rỗng:', text)
    T_['tts'] += time.time() - q0; a = np.where(np.abs(w) > .006 * max(1e-6, np.abs(w).max() / .5))[0]
    w = w[max(0, a[0] - 480):a[-1] + 1440] if len(a) else w; sf.write(f, w, SR); return w
def feat(w):
    x = np.convolve(w, np.ones(6) / 6, 'same')[::6].astype(np.float64); f, _ = pw.harvest(x, SR // 6, f0_floor=65, f0_ceil=520, frame_period=10); v = f[f > 0]   # 8 kHz là đủ đo cao độ
    if len(v) < 8: return 0, 0
    m = np.median(v); st = 12 * np.log2(v / m); return 12 * np.log2(m / 100), float(np.percentile(st, 90) - np.percentile(st, 10))
nk = lambda s: re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', s.lower().replace('đ', 'd')).encode('ascii', 'ignore').decode()).split()
def cer(w, text):
    global asr
    if asr is None: m = os.path.join(os.environ.get('VIENEU_TTS_HOME') or os.path.expanduser('~/.vieneu-tts'), 'models'); m = next((p for p in (m + '/whisper-small', m + '/whisper-large-v3-turbo') if os.path.isdir(p)), 'small'); asr = WhisperModel(m, device='cpu', compute_type='int8')   # mô hình do vieneu-tts/install.sh --with-asr tải về
    x = np.interp(np.arange(0, len(w) / SR, 1 / 16000), np.arange(len(w)) / SR, w).astype(np.float32); h = ' '.join(s.text for s in asr.transcribe(x, language='vi', beam_size=1, temperature=0, condition_on_previous_text=False)[0]); h = eng.norm(h) if eng and re.search(r'\d', h) else h; a, b = ''.join(nk(text)), ''.join(nk(h))
    d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, cb in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (ca != cb))
    return d[-1] / max(1, len(a))
def shape(w, speed, pitch, tone):      # pitch: giữ chất giọng; tone: đổi cả chất giọng (thêm vai khi thiếu giọng)
    fl = []
    if abs(speed - 1) > .01 or abs(pitch) > .05: fl.append(f'rubberband=tempo={speed:.4f}:pitch={2 ** (pitch / 12):.5f}:formant=preserved:transients=smooth:window=short')
    if abs(tone) > .05: fl.append(f'rubberband=tempo=1:pitch={2 ** (tone / 12):.5f}:formant=shifted')
    if not fl: return w
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', ','.join(fl), '-f', 'f32le', '-'], input=w.astype(np.float32).tobytes(), capture_output=True, check=True).stdout; return np.frombuffer(r, np.float32).copy()
BASE = float(os.environ.get('SPEED', .95)); P = {}; REP = []
for i, s in enumerate(S):
    lid = f'l{i:03d}'; d = D[lid]; buf = []; marks = []; pos = 0; parts = split(s['text'])
    for j, x in enumerate(parts):
        say = re.sub(r'[—–]\s*$', ',', x).lstrip('… '); tagged = (d['tag'] + ' ' + say) if d.get('tag') and j == 0 else say; C = []
        if not re.search(r'\w', say): w = np.zeros(int(.6 * SR), np.float32); REP.append([lid, x, d['want'], 0, 0, 0, 0]); buf.append(w); marks.append([round(pos, 3), round(pos + .6, 3), x]); pos += .6; continue   # câu chỉ có dấu lặng: im thật, không để máy đọc bừa
        for k in range(d['takes']):
            w = synth(tagged, s['voice'], 4100 + 977 * k + 13 * i + j, .8 if k == 0 else 1.05); q0 = time.time(); f0, rg = feat(w); T_['f0'] += time.time() - q0; C.append([None, f0, rg, w, k])
        mf = np.mean([c[1] for c in C]); q = {'hi': lambda c: c[2] + .8 * (c[1] - mf), 'lo': lambda c: -.7 * c[2] - (c[1] - mf), 'mid': lambda c: -abs(c[2] - np.median([z[2] for z in C]))}[d['want']]; lim = .15 if len(say.split()) > 4 else .3
        extra = 0; C.sort(key=q, reverse=True); b = None
        for c in C:                                  # nghe lại từ bản diễn hay nhất xuống, gặp bản rõ lời là lấy
            q0 = time.time(); c[0] = cer(c[3], say); T_['asr'] += time.time() - q0
            if c[0] <= lim: b = c; break
        while b is None and extra < 3:               # chưa bản nào rõ lời: đọc thêm
            extra += 1; w = synth(tagged if extra < 2 else say, s['voice'], 9100 + 977 * extra + 13 * i + j, .8); f0, rg = feat(w); c = [cer(w, say), f0, rg, w, 9 + extra]; C.append(c)
            if c[0] <= lim: b = c
        b = b or min(C, key=lambda c: c[0]); w = shape(b[3], BASE * d['speed'], d['pitch'], d.get('tone', 0)); REP.append([lid, x, d['want'], b[4], round(b[0], 2), round(b[2], 1), round(max(c[2] for c in C) - min(c[2] for c in C), 1)])
        w = w / (np.percentile(np.abs(w), 99.5) + 1e-6) * .5
        if j: g = {'…': .5, '?': .34, '!': .22}.get(parts[j - 1].rstrip()[-1], .32); buf.append(np.zeros(int(g * SR), np.float32)); pos += g
        buf.append(w.astype(np.float32)); marks.append([round(pos, 3), round(pos + len(w) / SR, 3), x]); pos += len(w) / SR
    o = np.concatenate(buf); sf.write(f'voice/{lid}.wav', np.clip(o, -.99, .99), SR, subtype='PCM_16'); P[lid] = marks
json.dump(P, open('voice/parts.json', 'w'), ensure_ascii=False); json.dump([[s['text'], s['voice']] for s in S], open('voice/done.json', 'w'), ensure_ascii=False); json.dump(REP, open('voice/takes.json', 'w'), ensure_ascii=False)
bad = [r for r in REP if r[4] > .3]; print({k: round(v) for k, v in T_.items()}); print(f'{len(S)} câu, {len(REP)} đoạn · chọn bản khác lần đọc đầu: {sum(r[3] > 0 for r in REP)} · cần nghe lại: {len(bad)}'); [print('  nghe lại', r[0], r[4], r[1]) for r in bad]
