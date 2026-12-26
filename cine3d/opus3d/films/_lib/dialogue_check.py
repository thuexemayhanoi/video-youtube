#!/usr/bin/env python3
"""Soi lời thoại trước khi lồng tiếng: python3 _lib/dialogue_check.py <phim> [<phim>…]   (đọc film.txt). Không sửa gì, chỉ chỉ ra câu nên viết lại.
Mốc là mốc làm việc của xưởng (đo từ 30 phim lô 23/12), không phải luật."""
import re, sys, os, math
from collections import Counter
EX = set('vui cuoi buon khoc gian so ngac hien ranh to nghi lo ngu doc nghiem thuong gam dau'.split())
TIEU = set('ạ nhé nhỉ hả hở à ư đấy đây chứ cơ mà nhá thôi đâu vậy thế kia này nào'.split()); XUNG = set('tôi ta tao tớ mình con cháu em anh chị thầy cụ ông bà bố mẹ cô chú bác ngươi mày trẫm thần'.split())
FEEL = r'(buồn|vui|giận|sợ|lo|hạnh phúc|tức|xấu hổ|hối hận|ân hận|thương|nhớ|cô đơn|đau lòng)'
def load(f):
    mode = ''; R = []; sc = -1; name = ''
    for n, l in enumerate(open(f, encoding='utf-8'), 1):
        s = l.strip()
        if s == 'cast:': mode = 'c'; cast = set(); continue
        if s.startswith('=='): mode = 'b'; sc += 1; name = s.strip('= ').split('|')[0].strip(); continue
        if mode == 'c' and '|' in s: cast.add(s.split('|')[0].strip().upper()); continue
        if mode != 'b': continue
        if s.startswith('~'): R.append((n, sc, name, '~', None, '')); continue
        m = re.match(r'^([A-Z][A-Z0-9]*)((?: +[\w+.]+)*) *: *(.+)$', s)
        if m and (m[1] == 'N' or m[1] in cast): R.append((n, sc, name, m[1], next((x for x in m[2].split() if x in EX), None), m[3]))
    return R
def style(ls):          # dấu vân tay lời nói: độ dài câu, tiểu từ cuối câu, cách xưng hô, câu hỏi, câu cảm
    w = [x.lower() for l in ls for x in re.findall(r'\w+', l)]; k = max(1, len(w)); c = Counter(w); v = [c[x] / k * 12 for x in sorted(TIEU)] + [c[x] / k * 6 for x in sorted(XUNG)]
    return v + [sum(len(l.split()) for l in ls) / len(ls) / 14, sum('?' in l for l in ls) / len(ls), sum('!' in l for l in ls) / len(ls), sum('…' in l or '—' in l for l in ls) / len(ls)]
cos = lambda a, b: sum(x * y for x, y in zip(a, b)) / (math.sqrt(sum(x * x for x in a) * sum(y * y for y in b)) + 1e-9)
def check(f, show=True):
    R = load(f); D = [r for r in R if r[3] not in 'N~']; ln = [len(r[5].split()) for r in D]; out = []; P = lambda n, w, t='': out.append((n, w, t))
    short = sum(x <= 4 for x in ln) / len(ln); cut = sum(bool(re.search(r'[—–]$', r[5])) for r in D); sil = sum(r[3] == '~' for r in R)
    flat = [i for i in range(2, len(D)) if D[i][1] == D[i - 2][1] and len({D[i - 2][3], D[i - 1][3], D[i][3]}) > 1 and max(ln[i - 2:i + 1]) - min(ln[i - 2:i + 1]) <= 2 and min(ln[i - 2:i + 1]) > 6]
    for i in flat: P(D[i][0], 'ba câu liền dài bằng nhau, nghe đều đều', D[i][5])
    for r, x in zip(D, ln):
        if x > 24: P(r[0], f'câu {x} từ, một hơi không nói hết', r[5])
        if re.search(rf'\b(tôi|ta|con|em|anh|chị|mẹ|bố|cháu|thiếp|chàng|nàng)\b[^,.!?]{{0,12}}\b(rất|quá|đang|thật|vô cùng)\b[^,.!?]{{0,8}}\b{FEEL}\b', r[5].lower()): P(r[0], 'nói thẳng cảm xúc, nên để hành động hoặc câu nói lệch đi', r[5])
        if re.search(r'như (anh|chị|em|con|mọi người|các ngươi|ông|bà|mình) (đã|cũng) biết', r[5].lower()): P(r[0], 'kể lại điều người nghe đã biết', r[5])
    first = Counter(re.findall(r'\w+', r[5])[0] for r in D if re.findall(r'\w+', r[5]))
    for w, c in first.items():
        if c > max(8, .1 * len(D)): P(0, f'{c} câu mở đầu bằng "{w}"')
    who = Counter(r[3] for r in D); S = {k: style([r[5] for r in D if r[3] == k]) for k, c in who.items() if c >= 6}; K = sorted(S)
    twin = sorted(((round(cos(S[a], S[b]), 2), a, b) for i, a in enumerate(K) for b in K[i + 1:]), reverse=True); tw = [t for t in twin if t[0] >= .93]
    for c, a, b in tw[:4]: P(0, f'{a} và {b} nói giống nhau ({c}); che tên đi khó biết ai nói')
    yes = sum(bool(re.match(r'(vâng|dạ|đúng|phải|ừ)\b', r[5].lower())) for r in D) / len(D)
    if show:
        print(f'\n{os.path.basename(os.path.dirname(os.path.abspath(f)))}: {len(D)} câu thoại · trung bình {sum(ln)/len(ln):.1f} từ · câu cụt {short:.0%} (nên ≥ 15%) · cướp lời {cut} (nên ≥ 3) · khoảng lặng {sil} (nên ≥ 4) · gật theo {yes:.0%}')
        for n, w, t in sorted(out): print(f'  {"dòng " + str(n) if n else "cả phim"}: {w}' + (f'  «{t[:70]}»' if t else ''))
    return dict(short=short, cut=cut, sil=sil, avg=sum(ln) / len(ln), flat=len(flat), long=sum(x > 24 for x in ln), twin=len(tw), n=len(D), issues=len(out))
if __name__ == '__main__':
    A = [a if a.endswith('.txt') else a.rstrip('/') + '/film.txt' for a in sys.argv[1:]]; T = [check(a, len(A) <= 3) for a in A]
    if len(A) > 3: m = lambda k: sum(t[k] for t in T) / len(T); print(f"{len(A)} phim: trung bình {m('avg'):.1f} từ/câu · câu cụt {m('short'):.1%} · cướp lời {m('cut'):.1f}/phim · khoảng lặng {m('sil'):.1f}/phim · đoạn đều đều {m('flat'):.1f}/phim · câu quá dài {m('long'):.1f}/phim · cặp vai nói giống nhau {m('twin'):.1f}/phim")
