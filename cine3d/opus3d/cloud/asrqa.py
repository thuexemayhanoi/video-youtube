# asrqa.py — nghe lại toàn bộ câu theo gói ~27 s (nhanh ~5 lần so với từng câu); in id câu nghi sai
import json, sys, re, unicodedata, numpy as np, soundfile as sf, os, glob
from faster_whisper import WhisperModel
L = json.load(open('lines.json')); H = os.path.expanduser('~/.vieneu-tts/models/whisper-small')
if not os.path.exists(H + '/model.bin'): H = os.path.dirname(glob.glob(H + '/**/model.bin', recursive=True)[0])
M = WhisperModel(H, device='cpu', compute_type='int8', cpu_threads=2)
strip = lambda s: re.sub(r'[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn').replace('đ', 'd'))
def cer(a, b):
    if not a: return 1.
    p = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        q = np.empty_like(p); q[0] = i; sub = p[:-1] + np.array([x != y for y in b], int) if b else p[:0]
        for j in range(1, len(b) + 1): q[j] = min(sub[j - 1], p[j] + 1, q[j - 1] + 1)
        p = q
    return p[-1] / len(a)
def rd(i):
    w, sr = sf.read(f'voice/{i}.wav'); n = len(w) // 3; return w[:n * 3].reshape(-1, 3).mean(1).astype(np.float32) if sr == 48000 else w.astype(np.float32)
def hear(w): s, _ = M.transcribe(w, language='vi', beam_size=1, condition_on_previous_text=False, temperature=0, vad_filter=False); return ' '.join(x.text for x in s)
G = [[]]; T = 0
for l in L:
    w = rd(l['id']); d = len(w) / 16000 + .35
    if T + d > 27: G.append([]); T = 0
    G[-1].append((l, w)); T += d
bad = []; tot = []
for g in G:
    c = cer(strip(' '.join(l['text'] for l, _ in g)), strip(hear(np.concatenate([np.r_[w, np.zeros(5600, np.float32)] for _, w in g])))); tot.append(c)
    if c > .2:
        for l, w in g:
            c1 = cer(strip(l['text']), strip(hear(w)))
            if c1 > .34 and len(l['text']) > 12: bad.append((l['id'], round(c1, 2), l['text'][:50]))
print(json.dumps({'cer': round(float(np.mean(tot)), 3), 'bad': bad}, ensure_ascii=False)); json.dump([b[0] for b in bad], open('voice/bad.json', 'w'))
