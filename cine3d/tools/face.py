#!/usr/bin/env python3
"""Cine3D face pass: Vietnamese VieNeu-TTS stems -> voice track + measured lip-sync for the renderer.

  python3 tools/face.py films/<id>/film.json VIENEU_OUT_DIR

film.json lines[i] is spoken by VieNeu stem s{i+1:03d}.wav (or lines[i].stem = "s004"). Writes, next to film.json:
  build/vo/lXX.wav + build/vo.json   (same contract as `audio.py vo`, so `audio.py mix` and mouth flaps work unchanged)
  build/face/<id>.json               (face-curves/1 from 3d-animator lipsync.py: visemes, PP closures, blinks, QA)
  build/mouth.json                   ({who: {fps, open[], wide[], blink[]}} read by engine/main.js; delete it to fall back
                                      to the old talk flap)
Word timing: faster-whisper (the vieneu-tts venv) -> lipsync.py words files; G2P: espeak-ng `vi`. CPU only, no network.
Env: VIENEU_PY (default /root/.vieneu-tts/venv/bin/python), QA_PY (default /root/studio/qa-venv/bin/python).
"""
import json, os, shutil, subprocess, sys, re

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIPSYNC = os.path.join(HERE, '..', 'studio', 'skills-ondemand', '3d-animator', 'scripts', 'lipsync.py')
VIENEU_PY = os.environ.get('VIENEU_PY', '/root/.vieneu-tts/venv/bin/python')
QA_PY = os.environ.get('QA_PY', '/root/studio/qa-venv/bin/python')
FPS = 60
WORDS = r'''
import sys, json, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8", local_files_only=True)
for wav, out in zip(sys.argv[1::2], sys.argv[2::2]):
    a, sr = sf.read(wav, dtype="float32", always_2d=True); a = a.mean(1)
    x = np.linspace(0, len(a) - 1, int(len(a) * 16000 / sr)); a = np.interp(x, np.arange(len(a)), a).astype(np.float32)
    segs, _ = m.transcribe(a, language="vi", word_timestamps=True)
    json.dump([{"w": w.word.strip(), "t0": round(w.start, 3), "t1": round(w.end, 3)} for s in segs for w in s.words],
              open(out, "w"), ensure_ascii=False)
'''


def main(fp, vdir):
    F = json.load(open(fp)); d = os.path.dirname(os.path.abspath(fp)); b = os.path.join(d, 'build')
    vo_d, face_d = os.path.join(b, 'vo'), os.path.join(b, 'face'); os.makedirs(vo_d, exist_ok=True); os.makedirs(face_d, exist_ok=True)
    stems = os.path.join(vdir, 'stems')
    import soundfile as sf
    rows, pairs, vo = [], [], []
    for i, L in enumerate(F['lines']):
        stem = L.get('stem') or f's{i + 1:03d}'
        if not re.fullmatch(r'[A-Za-z0-9_-]{1,64}', stem): raise ValueError('invalid stem name')
        src = os.path.join(stems, stem + '.wav'); dst = os.path.join(vo_d, f'l{i:02d}.wav')
        shutil.copyfile(src, dst); info = sf.info(dst)
        vo.append({'i': i, 'who': L['who'], 'start': L['t'], 'end': round(L['t'] + info.duration, 3)})
        if L['who'] == 'narrator': continue
        w = os.path.join(face_d, f'l{i:02d}.words.json'); pairs += [dst, w]
        tag = f"[{L['emotion']}] " if L.get('emotion') else ''
        rows.append({'id': f'l{i:02d}', 'audio': os.path.relpath(dst, face_d), 'text': tag + L['text'], 'lang': 'vi',
                     'words': os.path.basename(w), 'speaker': L['who'], 'direction': L.get('direction', '')})
    json.dump(vo, open(os.path.join(b, 'vo.json'), 'w'), indent=1)
    for a, c in zip(vo, vo[1:]):
        if a['end'] > c['start'] - .1: sys.stderr.write(f"warning: line {a['i']} ends {a['end']} overlapping line {c['i']} at {c['start']}\n")
    if not rows:
        json.dump({}, open(os.path.join(b, 'mouth.json'), 'w')); return
    if not shutil.which('espeak-ng'): raise RuntimeError('espeak-ng required for Vietnamese phonemes')
    if pairs: subprocess.run([VIENEU_PY, '-c', WORDS] + pairs, check=True)
    man = os.path.join(face_d, 'lines.json'); json.dump(rows, open(man, 'w'), ensure_ascii=False, indent=1)
    r = subprocess.run([QA_PY, LIPSYNC, '--manifest', man, '--out-dir', face_d], capture_output=True, text=True)
    print(r.stdout.strip()[-800:]); qa_fail = r.returncode != 0
    if qa_fail: raise RuntimeError('lip-sync QA failed: '+r.stderr[-1000:])
    n = int(F['dur'] * FPS) + 1
    M = {}
    for row in rows:
        i = int(row['id'][1:]); L = F['lines'][i]; c = json.load(open(os.path.join(face_d, row['id'] + '.json')))
        m = M.setdefault(L['who'], {'fps': FPS, 'open': [0.0] * n, 'wide': [0.0] * n, 'blink': [0.0] * n})
        k0 = round((L['t'] - c['lead_in']) * FPS); C = c['curves']; g = lambda k, j: C[k][j] if k in C else 0.0
        for j in range(c['frames']):
            k = k0 + j
            if 0 <= k < n:
                m['open'][k] = round(min(1.,max(0.0, g('jawOpen', j) - .5 * g('mouthClose', j))), 3)
                m['wide'][k] = round(max(-1.,min(1.,(g('mouthStretchLeft', j) + g('mouthStretchRight', j)) / 2 - (g('mouthFunnel', j) + g('mouthPucker', j)) / 2)), 3)
                m['blink'][k] = round(max(0.,min(1.,(g('eyeBlinkLeft', j) + g('eyeBlinkRight', j)) / 2)), 3)
    json.dump(M, open(os.path.join(b, 'mouth.json'), 'w'))
    print(f"face.py: {len(vo)} lines, {len(rows)} lip-synced, mouth.json for {sorted(M)}; QA {'FAIL' if qa_fail else 'PASS'}")
    sys.exit(1 if qa_fail else 0)


if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
