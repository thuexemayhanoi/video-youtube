#!/usr/bin/env python3
"""QA giọng MC Thu Hà (N01): kiem_mc.py [lời.wav …] → ĐẠT/TRƯỢT từng câu, mã thoát 1 nếu có câu trượt.
Kiểm: khoá N01 còn nguyên; cao độ giữa trong khoảng giọng nữ; vân giọng gần mẫu N01 hơn các giọng nam. File phải là lời sạch, chưa trộn nhạc."""
import json, sys, subprocess, numpy as np
import dung_giong as G
KHOA = {'nen': 'Quỳnh Anh', 'toc': .93}; F0 = (185, 265); XA = 8.5   # đo 2026-12-25: 18 câu N01 lệch 3,8–7,5; giọng nữ khác từ 9,5
def doc(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(G.SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4')
def main():
    J = json.load(open(G.B)); m = J['giong']['N01']; loi = [f'{k}: {m.get(k)} ≠ {v}' for k, v in KHOA.items() if m.get(k) != v]
    if J.get('khoa', {}).get('mc') != 'N01' or J['khoa'].get('gioi') != 'nữ': loi.append('mất mục khoa')
    print('Khoá N01 Thu Hà:', 'TRƯỢT ' + '; '.join(loi) if loi else 'ĐẠT'); hong = len(loi)
    for f in sys.argv[1:]:
        x = doc(f); d = G.dac(x * (.1 / (np.sqrt(np.mean(x * x)) + 1e-9))); k = G.khac(d, m['do']) if d['f0'] else 99; ok = F0[0] <= d['f0'] <= F0[1] and k <= XA; hong += not ok; print('ĐẠT  ' if ok else 'TRƯỢT', f, f"cao độ {d['f0']} Hz (nữ {F0[0]}–{F0[1]}), lệch mẫu {k:.1f} (tối đa {XA})")
    sys.exit(1 if hong else 0)
if __name__ == '__main__': main()
