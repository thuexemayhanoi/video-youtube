#!/usr/bin/env python3
"""Đạo diễn thoại: film.json (bản --fake) → direct.json — mỗi câu một chỉ đạo: nhịp, cao độ, độ to, khoảng chờ trước câu, tiếng cười/thở, số lần đọc.
python3 ../_lib/direct.py   (chạy trong thư mục phim có `thoai: 2` ở đầu film.txt). Quy tắc: docs/DIALOGUE.md"""
import json, re, hashlib
F = json.load(open('film.json')); L = F['lines']; H = lambda s: int(hashlib.md5(s.encode()).hexdigest()[:6], 16)
#        nhịp  cao   to    chờ   muốn bản đọc (hi: lên xuống mạnh, lo: trầm phẳng, mid)
E = {'vui': (1.02, .3, .5, -.08, 'hi'), 'cuoi': (1.03, .5, 1, -.12, 'hi'), 'hien': (.95, 0, -.8, .02, 'mid'), 'buon': (.86, -.6, -2.6, .4, 'lo'), 'khoc': (.88, .2, -1.4, .35, 'hi'),
     'gian': (1.07, .5, 3, -.2, 'hi'), 'so': (1.1, .9, -.6, -.15, 'hi'), 'ngac': (1.04, .8, 1.6, -.2, 'hi'), 'ranh': (.95, -.2, -.4, .16, 'hi'), 'to': (1.0, .3, 0, -.02, 'hi'),
     'nghi': (.88, -.3, -1.8, .4, 'mid'), 'lo': (1.03, .2, -1, 0, 'mid'), 'ngu': (.84, -.6, -3, .3, 'lo'), 'doc': (1.0, -.4, 1.5, .1, 'hi'), 'nghiem': (.92, -.5, 1.2, .15, 'lo'),
     'thuong': (.87, -.2, -2.6, .25, 'mid'), 'gam': (.95, -1, 3, 0, 'lo'), 'dau': (.95, .5, .5, 0, 'hi')}
NAR = {'cang': (1.0, .6), 'buon': (.88, -1.6), 'bian': (.9, -1), 'diu': (.92, -.6), 'vui': (.98, 0), 'hai': (.98, 0), 'sang': (.95, 0), 'hung': (.96, .8)}
for _a, _b in dict(quevui='vui', queem='diu', hainghich='hai', danbau='buon', tranmac='cang', cungdinh='hung', huyenbi='bian', thantien='sang', auvui='vui', aubuon='buon', nhacbatu='diu', nhacnhat='diu', trunghoa='diu', nhachylap='diu', nhacando='diu', nhacnga='hai', nhachan='diu', nhacmongco='hung', nhacchauphi='vui', congchieng='sang', nhacnoel='sang', amti='bian').items(): NAR[_a] = NAR[_b]   # nhạc gói 138
OLD = {'ong', 'ba', 'but', 'thay', 'su', 'vua', 'quan', 'quan2', 'chua', 'tba', 'tvua'}
out = {}; used = {}; anger = {}
for i, l in enumerate(L):
    who, t, x = l['who'], l['text'], l.get('expr') or 'hien'; p = L[i - 1] if i and L[i - 1]['scene'] == l['scene'] else None; n = len(t.split())
    if who == 'N':
        s, g = NAR.get(F['scenes'][l['scene']]['mood'], (.95, 0)); d = {'speed': s, 'pitch': 0, 'gain': g, 'gap': .5 if p and p['who'] != 'N' else .34, 'want': 'mid', 'takes': 1}
        if p and p.get('expr') in ('buon', 'khoc', 'thuong'): d['gap'] += .5            # để câu buồn kịp lắng
        out[l['id']] = d; continue
    c = F['cast'][who]; v = c['over'].get('v', {}); s, pi, g, gap, want = E.get(x, E['hien']); base = .2 if p and p['who'] == who else .3
    if p and p['who'] not in ('N', who):
        if p['text'].rstrip().endswith('?') and x not in ('buon', 'nghi', 'khoc'): gap -= .08     # trả lời câu hỏi thì vào nhanh
        if n <= 3 and x not in ('buon', 'nghi', 'khoc', 'thuong'): gap -= .1                       # câu cụt bật ra ngay
        if t.startswith('…'): gap += .45                                                          # ngập ngừng rồi mới nói
        if re.search(r'[—–]$', p['text']): gap = -.3 - base                                       # cướp lời: vào trước khi câu kia dứt
    if x == 'gian': anger[who] = anger.get(who, 0) + 1; g += min(2, .5 * (anger[who] - 1))          # giận tăng dần
    if 'be' in l.get('mods', []): g -= 3.5; s *= .97                                             # nói nhỏ, nói riêng
    if n <= 4: s *= .95                                                                       # câu ngắn đọc chậm hơn một chút cho rõ
    d = {'speed': round(s * float(v.get('speed', 1)), 3), 'pitch': round(pi, 2), 'tone': float(v.get('tone', 0)), 'gain': round(g, 1), 'gap': round(base + gap, 2), 'want': want, 'takes': 3 if want != 'mid' else 1}
    k = used.setdefault(who, {}); tag = None                                                  # tiếng ngoài lời: thưa thôi, không lặp ở câu kế
    if x == 'cuoi' and not re.search(r'\b(ha|hi|hê|hà)\b[ ,!]*(ha|hi|hê|hà)', t.lower()) and i - k.get('c', -99) > 8: tag = '[cười]'; k['c'] = i
    elif x in ('buon',) and i - k.get('t', -99) > 12: tag = '[thở dài]'; k['t'] = i
    elif x == 'nghi' and c['type'] in OLD and i - k.get('h', -99) > 20: tag = '[hắng giọng]'; k['h'] = i
    if tag and v.get('tag', 1): d['tag'] = tag
    out[l['id']] = d
json.dump(out, open('direct.json', 'w'), ensure_ascii=False, indent=0)
print(f"{len(out)} câu · {sum(d['takes'] for d in out.values())} lần đọc · {sum('tag' in d for d in out.values())} tiếng cười/thở · {sum(d['gap'] < 0 for d in out.values())} lần cướp lời")
