#!/usr/bin/env python3
# parts.py split|join — tách lời thành câu để đọc rồi ghép lại có nghỉ; ghi voice/parts.json (mốc thật của từng câu)
import json, re, sys, wave, os
def split(t):
    p = re.split(r'(?<=[.!?…])\s+', t.strip()); out = []
    for x in p:
        if out and (len(out[-1].split()) < 4 or len(x.split()) < 3): out[-1] += ' ' + x
        else: out.append(x)
    return out
S = json.load(open('segs.json'))['segments']
if __name__ == '__main__' and sys.argv[1] == 'split':
    L = []; seen = {}
    for i, s in enumerate(S):
        for j, x in enumerate(split(s['text'])): L.append({'id': f'l{i:03d}_{j}', 'text': x, 'voice': s['voice']})
    json.dump(L, open('lines.json', 'w'), ensure_ascii=False)
elif sys.argv[1] == 'join':
    P = {}; nar = S[0]['voice']
    for i, s in enumerate(S):
        ps = split(s['text']); buf = b''; R = 0; marks = []; gap = .42 if s['voice'] == nar else .3
        for j, x in enumerate(ps):
            w = wave.open(f'voice/l{i:03d}_{j}.wav'); R = w.getframerate(); d = w.readframes(w.getnframes()); w.close()
            if j: buf += b'\0\0' * int(gap * R)
            a = len(buf) / 2 / R; buf += d; marks.append([round(a, 3), round(len(buf) / 2 / R, 3), x])
        o = wave.open(f'voice/l{i:03d}.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(buf); o.close(); P[f'l{i:03d}'] = marks
    json.dump(P, open('voice/parts.json', 'w'), ensure_ascii=False); json.dump([[s['text'], s['voice']] for s in S], open('voice/done.json', 'w'), ensure_ascii=False)
