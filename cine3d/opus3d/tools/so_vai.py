#!/usr/bin/env python3
"""A07 · Sổ đăng ký vai (cast_registry) chống trùng tạo hình giữa các phim.
  so_vai.py them E05 --vai nangtien1 --net '{"dang":"vua","mat":"traixoan","toc":"thientien","mu":"tramhoa","do":"daotien","ao":0.8,"rau":""}'
  so_vai.py kiem [--net …]      vai nào quá giống nhau (độ khác < 0.34)
  so_vai.py xem [phim]
Sổ: channels/linh-thu-thuy-mac/cast_registry.json. Chỉ lưu mã phim, mã vai, nét tạo hình; không lưu kịch bản."""
import sys, json, os, argparse
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../channels/linh-thu-thuy-mac/cast_registry.json')
W = {'mat': .16, 'toc': .2, 'do': .22, 'mu': .16, 'dang': .1, 'rau': .08, 'ao': .08}   # trọng số nét nhận ra ở phim đen trắng: bóng dáng trước, độ sáng sau
def khac(a, b):
    d = 0
    for k, w in W.items(): x, y = a.get(k), b.get(k); d += w * (min(1, abs(float(x or 0) - float(y or 0)) * 2.5) if k == 'ao' else (x or '') != (y or ''))
    return d
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('lenh'); ap.add_argument('phim', nargs='?'); ap.add_argument('--vai'); ap.add_argument('--net'); ap.add_argument('--so', default=P); ap.add_argument('--nguong', type=float, default=.34); a = ap.parse_args()
    R = json.load(open(a.so)) if os.path.exists(a.so) else []; net = json.loads(a.net) if a.net else None; ma = 0
    if a.lenh in ('them', 'kiem') and net:
        for r in R:
            if (r['phim'], r['vai']) != (a.phim, a.vai) and khac(r['net'], net) < a.nguong: print(f"TRÙNG {r['phim']}/{r['vai']}: khác {khac(r['net'], net):.2f}"); ma = 1
        if a.lenh == 'them' and not ma: R = [r for r in R if (r['phim'], r['vai']) != (a.phim, a.vai)] + [{'phim': a.phim, 'vai': a.vai, 'net': net}]; json.dump(R, open(a.so, 'w'), ensure_ascii=False, indent=0); print('đã ghi', len(R))
    elif a.lenh == 'kiem':
        for i, x in enumerate(R):
            for y in R[:i]:
                d = khac(x['net'], y['net'])
                if d < a.nguong: print(f"TRÙNG {x['phim']}/{x['vai']} ~ {y['phim']}/{y['vai']}: {d:.2f}"); ma = 1
        print(f'{len(R)} vai, ' + ('có trùng' if ma else 'không trùng'))
    else: [print(r['phim'], r['vai'], r['net']) for r in R if not a.phim or r['phim'] == a.phim]
    sys.exit(ma)
main()
