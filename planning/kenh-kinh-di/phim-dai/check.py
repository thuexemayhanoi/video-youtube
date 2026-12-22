#!/usr/bin/env python3
"""Kiểm tra kịch bản: python3 check.py KA01 [KA02…]  → liệt kê lỗi; mã thoát 1 nếu có LỖI."""
import json, sys, re, pathlib, collections
HERE = pathlib.Path(__file__).resolve().parent; MAP = json.load(open(HERE.parent / 'asset-bible-320/ASSET_VIDEO_MAPPING.json')); bad = 0
for K in sys.argv[1:]:
    E, Wn = [], []; S = json.load(open(HERE / f'kichban/{K}.json')); ok = {i for v in MAP[K]['theo_hang_muc'].values() for i in v}
    B = [b for c in S['chuong'] for b in c['beats']]; n = sum(len(b['t'].split()) for b in B); use = collections.Counter(); prev = None; run = 0; cards = collections.Counter()
    if not 1500 <= n <= 2000: E.append(f'tổng {n} từ (cần 1.500–2.000)')
    for c in S['chuong']:
        if c.get('nhac') not in ok: E.append(f"nhạc {c.get('nhac')} không thuộc phim")
        for m in c.get('am', []):
            if m not in ok: E.append(f'âm {m} không thuộc phim')
    for x, b in enumerate(B):
        w = len(b['t'].split()); v = b['v']; tag = f"nhịp {x+1} «{b['t'][:40]}»"
        if w > 42: E.append(f'{tag}: {w} từ, quá dài')
        if re.search(r'[()\[\]{}*#_/@–—]|\d{1,2}:\d', b['t']): E.append(f'{tag}: có ký hiệu khó đọc')
        if 'card' in v:
            run += 1; k = v['card']; cards[k] += 1
            L = {'fact': ('big', 'small'), 'name': ('big', 'small'), 'quote': ('text', 'by'), 'timeline': ('items',), 'list': ('title', 'items'), 'map': ('title', 'points')}.get(k)
            if not L or any(not v.get(q) for q in L): E.append(f'{tag}: thẻ {k} thiếu trường')
            elif k == 'fact' and len(v['big']) > 16: E.append(f'{tag}: fact.big quá dài')
            elif k == 'quote' and len(v['text']) > 200: E.append(f'{tag}: quote quá dài')
            elif k in ('timeline', 'list') and not 2 <= len(v['items']) <= 5: E.append(f'{tag}: cần 2–5 mục')
            if run > 2: Wn.append(f'{tag}: 3 thẻ liền nhau')
            prev = None
        else:
            run = 0; ids = v.get('a') or []
            if not ids: E.append(f'{tag}: thiếu hình')
            for i in ids:
                if i not in ok or i[:2] not in ('BC', 'HC', 'PT', 'DC', 'NV', 'FX') or i in ('FX003', 'FX017'): E.append(f'{tag}: mã hình {i} không dùng được')
                use[i] += 1
            if w > 24 and len(ids) < 2: Wn.append(f'{tag}: {w} từ mà chỉ 1 hình')
            if prev and ids and ids[0] == prev: Wn.append(f'{tag}: lặp {prev} liền nhau')
            prev = ids[-1] if ids else None
    for i, q in use.items():
        if q > 5: Wn.append(f'{i} dùng {q} lần')
    t = S['thumb']; s = S['seo']
    if t['asset'] not in ok or t['asset'][:2] not in ('BC', 'DC', 'PT', 'HC'): E.append('thumb.asset sai')
    if len(t['chu_lon']) > 24: E.append('thumb.chu_lon dài')
    if len(s['tieu_de']) > 80: E.append(f"tiêu đề {len(s['tieu_de'])} ký tự")
    if not 600 <= len(s['mo_ta']) <= 2500: E.append(f"mô tả {len(s['mo_ta'])} ký tự")
    if len(s['tu_khoa']) < 10 or len(s['hashtag']) < 5: E.append('thiếu từ khóa/hashtag')
    if len(S['nguon']) < 3: E.append('ít nguồn')
    print(f"{K}: {n} từ · {len(B)} nhịp · thẻ {dict(cards)} · {len(use)} tài sản · LỖI {len(E)} · cảnh báo {len(Wn)}"); [print('  LỖI', e) for e in E]; [print('  chú ý', e) for e in Wn]; bad += len(E)
sys.exit(bool(bad))
