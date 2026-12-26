#!/usr/bin/env python3
"""film.txt (kịch bản) → film.json (dàn cảnh + góc máy + thời gian) + segs.json (lời cho VieNeu) + subtitles_vi.srt
python3 compile.py <thư mục phim> [--fake]   (--fake: ước độ dài lời khi chưa có voice/)
Cú pháp: xem films/_lib/DSL.md"""
import json, os, re, sys, math, hashlib, unicodedata
D = sys.argv[1]; FAKE = '--fake' in sys.argv; FPS = 24; GX = float(os.environ.get('GAPX', 0))   # GX: nới nhịp nghỉ để phim đủ 12 phút
fr = lambda s: round(s * FPS) / FPS
EXPR = {'vui','cuoi','buon','khoc','gian','so','ngac','hien','ranh','to','nghi','lo','ngu','doc','nghiem','thuong','gam','dau'}
POSE = set('stand clasp offer point bowl basket carry sweep scoop pour look bow kneel sit scatter sort climb pound chop weave cook write brush sew staff staffUp ride pointUp push grab rope play aim fight strike axeUp axeRest carryWood teach stretch rest scared chaptay voi omnguc chongnanh giotay haitay gai omdau quyviet cui vac dua be nghi danh cay cuoc giat quat bat docsach mua cheo trongdanh ghe chi chitroi cuoi khoc run chay nam ngoi bay an gam cuon nhay vot'.split())
SHOT = {'est','full','ms','mcu','cu','two','group','ots','low','track','ins','mo','ban'}
MAYMO = 'baxuong luotngang tudat quavai vatlen xoay tumay tienvao'.split(); KIEUMO = 'caotrao hoithoai cauhoi vatbiak baytroi tieng ongke dauvet hanhdong bongden'.split(); THE = 'sach go cuonthu giaydo cauvong muc saodem ruybang'.split()
SLOT = {'C': (0, 0), 'L1': (-.62, .1), 'R1': (.62, .1), 'L2': (-1.45, .05), 'R2': (1.45, .05), 'L3': (-2.4, -.05), 'R3': (2.4, -.05), 'L4': (-3.4, -.1), 'R4': (3.4, -.1), 'OL': (-8.5, .1), 'OR': (8.5, .1), 'IL': (-5.6, .1), 'IR': (5.6, .1),
        'BC': (0, -1.25), 'BL1': (-.8, -1.25), 'BR1': (.8, -1.25), 'BL2': (-1.8, -1.35), 'BR2': (1.8, -1.35), 'BL3': (-3, -1.5), 'BR3': (3, -1.5), 'FC': (0, 1.05), 'FL1': (-.75, 1.0), 'FR1': (.75, 1.0), 'FL2': (-1.7, .95), 'FR2': (1.7, .95), 'XC': (0, -2.6), 'XL': (-2.2, -2.7), 'XR': (2.2, -2.7), 'WC': (0, -5.4), 'WL': (-3, -5.6), 'WR': (3, -5.6)}
PROPS = set('bowl basket broom bucket shoe knife tray bag thi chung day mam melon melonHalf boat cloth fish brush ruler staff ba bo axe bow arrow dan pot wood snakeHead giao kiem gay gaytien duaphep trong chieng mamco hom homvang ruou sach sachmo cuon den nen guong chum nieu noi baogao caicay goto goto2 gotivun ghe ban bancom chieu bia quasaurieng quatao quabi hoabo ngoc nhan tuivang thoivang mo kieu cui quat chu da daden luoi cancau banhbao raucu nam trung nhagach nharom nhagohe hanhly long cung coi bongsen aohao thuyen chau thucan bonglau khomlau duoc tranh tranhtrang tranhcam'.split())
ACT = set(re.findall(r'\b([a-z0-9]+): \{ role:', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'actors3.js'), encoding='utf-8').read()))
LIB4 = os.path.dirname(os.path.abspath(__file__)); _r4 = open(os.path.join(LIB4, 'roles4.js'), encoding='utf-8').read()   # gói 138: vai, thú, đạo cụ, nhạc, tông màu mới
DOI4 = set(re.findall(r'\b([a-z0-9]+): \{ (?:fem: 1, )?do: ', _r4.split('export const DOI')[1].split('export const TYPES4')[0])); VAI4 = set(re.findall(r'^  ([a-z0-9]+): \{ ', _r4.split('export const VAI')[1].split('\n};')[0], re.M)); VAI4 |= set(re.findall(r'^  ([a-z0-9]+): \{ ', open(os.path.join(LIB4, 'roles7.js'), encoding='utf-8').read(), re.M)); ACT |= DOI4 | VAI4 | {k + '4' for k in DOI4}
PROPS |= set(re.search(r"PROPS4 = '([^']+)'", open(os.path.join(LIB4, 'props4.js'), encoding='utf-8').read())[1].split()); NHAC4 = set('quevui queem hainghich danbau tranmac cungdinh huyenbi thantien auvui aubuon nhacbatu nhacnhat trunghoa nhachylap nhacando nhacnga nhachan nhacmongco nhacchauphi congchieng nhacnoel amti kydai kydaihung'.split()); TONG4 = set(re.findall(r'^  ([a-z0-9]+): \{ \.\.\.B0', open(os.path.join(LIB4, 'looks4.js'), encoding='utf-8').read(), re.M))
MOODS = NHAC4 | set('vui hai diu buon bian cang sang hung'.split()); TIMES = set('day dawn dusk night storm'.split())
H = lambda s: int(hashlib.md5(s.encode()).hexdigest()[:8], 16)
die = lambda n, m: (_ for _ in ()).throw(SystemExit(f'{D}/film.txt:{n}: {m}'))
src = open(f'{D}/film.txt', encoding='utf-8').read().split('\n')
meta, cast, scenes, items = {}, {}, [], []; mode = 'meta'
def posxz(tok, n):
    if tok in SLOT: k = float(meta.get('spread', 1.2 if meta.get('nguoi') == '2' else 1)); x, z = SLOT[tok]; return (x * (k if abs(x) < 4 else 1), z * (1 + (k - 1) * .7))
    m = re.fullmatch(r'(-?[\d.]+),(-?[\d.]+)', tok)
    return (float(m[1]), float(m[2])) if m else None
for n, raw in enumerate(src, 1):
    s = raw.strip()
    if not s or s.startswith('//'): continue
    if s == 'cast:': mode = 'cast'; continue
    if s.startswith('=='):
        mode = 'body'; p = [x.strip() for x in s.strip('= ').split('|')]
        cat_ = p[0].startswith('>'); p[0] = p[0].lstrip('> ')   # '== > Tên' : cắt thẳng từ cảnh trước, không tối màn
        sc = {'name': p[0], **({'cat': True} if cat_ else {}), 'set': p[1] if len(p) > 1 and p[1] else 'lang hut cay', 'time': p[2] if len(p) > 2 and p[2] else 'day', 'mood': p[3] if len(p) > 3 and p[3] else 'diu', 'seed': int(p[4]) if len(p) > 4 and p[4] else 0, 'intro': p[0].startswith('@intro')}
        (len(p) > 5 and p[5]) and sc.update(tone=p[5] if p[5] in TONG4 else die(n, 'tông màu lạ ' + p[5])); (lambda b: meta.get('vung') and 'v:' not in sc['set'] and b in ('nha','bep','lang','rung','song','ruong','ho','nui','cho','chua','dinh','bien','thanh','hut','cong','gieng','tre','nhago','nhangoi','laudai','tuyet') and sc.update(set=sc['set'] + ' v:' + meta['vung'] + (' bay:' + str((int(meta.get('bay', 0)) + sc['seed'] + ['lang','rung','song','ruong','ho','nui','cho','chua'].index(b)) % 6) if b in ('lang','rung','song','ruong','ho','nui','cho','chua') else '')))(sc['set'].split()[0]); sc['time'] in TIMES or die(n, 'giờ lạ ' + sc['time']); sc['mood'] in MOODS or die(n, 'nhạc lạ ' + sc['mood']); scenes.append(sc); items.append(('scene', n, len(scenes) - 1)); continue
    if mode == 'meta': k, v = s.split(':', 1); meta[k.strip()] = v.strip(); continue
    if mode == 'cast':
        p = [x.strip() for x in s.split('|')]; cid = p[0]; c = {'type': p[1], 'voice': p[2] or None, 'names': [x.strip() for x in p[3].split(',')] if len(p) > 3 and p[3] else [], 'over': {'c': {}, 'o': {}}}
        if c['type'].startswith('thu:'): c['type'] = c['type'][4:]; c['animal'] = True
        elif c['type'] not in ACT: die(n, f"loại nhân vật lạ: {c['type']}")
        for kv in (p[4].split() if len(p) > 4 else []):
            k, v = kv.split('=', 1); tgt = 'c'
            if k.startswith('o.'): k = k[2:]; tgt = 'o'
            if k.startswith('v.'): c['over'].setdefault('v', {})[k[2:]] = float(v); continue   # v.speed / v.tone / v.tag: chất giọng riêng của vai (thoại v2)
            v = None if v == 'none' and k in ('beard', 'mustache') else float(v) if re.fullmatch(r'-?[\d.]+', v) else v
            if c.get('animal') and tgt == 'c': c['over']['o'].setdefault('c', {})[k] = v
            else: c['over'][tgt][k] = v
        cast[cid] = c; continue
    if s[0] == '@': items.append(('stage', n, s[1:].strip())); continue
    if s[0] == '!': items.append(('shot', n, s[1:].split())); continue
    if s.startswith('~+'): items.append(('hold', n, float(s[2:]))); continue   # giữ nguyên khung máy vừa rồi thêm x giây
    if s[0] == '~': items.append(('pause', n, float(s[1:]))); continue
    if s.startswith('chu '): items.append(('card', n, s[4:].strip())); continue   # thẻ chữ giấy dó phủ kín khung ở dòng ~ kế tiếp
    if s.startswith('fx den'): scenes[-1]['den'] = float((s.split() + ['3'])[2]); continue
    if s.startswith('fx'): items.append(('fx', n, s[2:])); continue
    if s.startswith('p '): items.append(('prop', n, s[2:].split())); continue
    if s.startswith('dam '): items.append(('crowd', n, s[4:].split())); continue
    if s.startswith('co ') and mode == 'body': items.append(('co', n, s[3:].split())); continue
    m = re.match(r'([A-Z][A-Z0-9]*)((?: +[\w+.]+)*) *: *(.+)$', s)
    if not m: die(n, f'không hiểu dòng: {s[:60]}')
    who = m[1]; idl = who if who == 'N' else who.lower()
    if idl != 'N' and idl not in cast: die(n, f'vai lạ: {who}')
    items.append(('line', n, idl, m[2].split(), m[3].strip()))
# ————— lời + thời lượng —————
L = [x for x in items if x[0] == 'line']; segs = []; dur = {}
for i, (_, n, who, mods, text) in enumerate(L):
    v = meta.get('narrator', 'Thiện Minh') if who == 'N' else cast[who]['voice']
    if not v: die(n, f'vai {who} chưa có giọng')
    # luật kênh: giọng đọc không bao giờ đọc tên MC, tên giọng dẫn hay nhãn vai (tên chỉ nằm ở đầu file, không nằm trong câu)
    if re.search(r'(?<!\w)(MC|Mc|em[ -]?xi)(?!\w)', text) or re.match(r'(người dẫn( chuyện)?|lời dẫn|dẫn chuyện|mc) *[:–—-]', text, re.I) or who == 'N' and re.search(r'(?<!\w)(?<!núi )' + re.escape(v) + r'(?!\w)', text): die(n, f'câu đọc có tên MC/người dẫn, bỏ đi: {text[:60]}')
    segs.append({'text': re.sub(r'\s+', ' ', text), 'voice': v})
    f = f'{D}/voice/l{i:03d}.wav'
    if not FAKE and os.path.exists(f):
        import wave; w_ = wave.open(f); dur[i] = w_.getnframes() / w_.getframerate(); w_.close()
    elif not FAKE and meta.get('lang') != 'en' and meta.get('thoai') == '2' and (dj_ := globals().setdefault('_DJ', json.load(open(f'{D}/direct.json')) if os.path.exists(f'{D}/direct.json') else {})).get(f'l{i:03d}'):   # ước theo số đo giọng thật (24/12/2026): từ, dấu phẩy, dấu ngắt câu, ba chấm, tiếng cười/thở
        d_ = dj_[f'l{i:03d}']; k_ = .95 / float(os.environ.get('SPEED', .95)) / d_['speed']; dur[i] = max(.5, (.036 + .222 * len(re.findall(r'\w+', text))) * k_ + .074 * len(re.findall(r'[,;:]', text)) + .332 * len(re.findall(r'[.!?…]+\s', text)) + .377 * text.count('…') + (.793 if d_.get('tag') else 0))
    elif meta.get('lang') == 'en':   # ước giọng Anh Kokoro theo số đo 25/12/2026
        VE_ = globals().setdefault('_VE', json.load(open(os.path.join(LIB4, 'voices_en.json')))['voices']); sp_ = VE_[v]['speed'] * float(os.environ.get('SPEED', .93)) * (.92 if who == 'N' else .97)
        ps_ = [x_ for x_ in re.split(r'(?<=[.!?…])\s+', text) if x_]; dur[i] = max(.5, sum((.45 + .0545 * len(re.sub(r'\W', '', x_))) / sp_ + .187 * len(re.findall(r'[,;:]', x_)) for x_ in ps_) + .2 * (len(ps_) - 1))
    else: dur[i] = max(.9, .75 * (len(text.split()) / 3.35 + .25 + .22 * len(re.findall(r'[,.!?…]', text)))) + (.42 if who == 'N' else .3) * max(0, len(re.findall(r'[.!?…]\s', text)))
json.dump({'segments': segs}, open(f'{D}/segs.json', 'w'), ensure_ascii=False, indent=0)
DIR = json.load(open(f'{D}/direct.json')) if meta.get('thoai') == '2' and not FAKE and os.path.exists(f'{D}/direct.json') else {}   # thoại v2: khoảng chờ riêng từng câu
PARTS = json.load(open(f'{D}/voice/parts.json')) if not FAKE and os.path.exists(f'{D}/voice/parts.json') else {}
# ————— dòng thời gian —————
t = 0.0; cur = {}; tracks = {k: [] for k in cast}; lines, props, fxs, crowds, shots, beats = [], [], [], [], [], []; si = -1; li = 0; openfx, oncefx, openprop, opencrowd = [], [], [], None; cos = []; cards = []; nextshot = None; sc_start = 0
def close_seg(cid, tt):
    k = cur.get(cid)
    if k and k.get('open'): k['t1'] = fr(tt); k['open'] = False; tracks[cid].append({a: b for a, b in k.items() if a != 'open'})
def new_seg(cid, tt, **kw):
    old = cur.get(cid) or {}; close_seg(cid, tt); k = {a: b for a, b in old.items() if a in ('x', 'z', 'y', 'pose', 'expr', 'look', 'hold', 'on', 'yaw', 'seat', 'scene', 'id', 'vis')}
    k.update(kw); k.update(t0=fr(tt), open=True, id=cid); cur[cid] = k; return k
def end_scene(tt):
    global openfx, opencrowd, openprop
    for cid in list(cur): close_seg(cid, tt)
    cur.clear()
    for f in openfx: f['t1'] = fr(tt); fxs.append(f)
    for p in openprop: p['t1'] = fr(tt); props.append(p)
    if opencrowd: opencrowd['t1'] = fr(tt); crowds.append(opencrowd)
    openfx, openprop, opencrowd = [], [], None
def apply_mods(toks, n):
    kw = {}; poses = []
    for tk in toks:
        if tk in EXPR and not (tk in ('khoc', 'cuoi', 'gam') and tk + '!' in toks): kw['expr'] = tk
        if tk in ('khoc', 'cuoi'): poses.append(tk)
        elif tk == 'doc' : pass
        elif all(x in POSE for x in tk.split('+')) and tk not in EXPR: poses += tk.split('+')
        elif tk in EXPR: pass
        elif tk == 'dung': poses = []; kw['pose'] = ''
        else: die(n, f'từ lạ: {tk}')
    if poses: kw['pose'] = '+'.join('doc' if p == 'docsach' else p for p in poses)
    return kw
WALK = 1.25
pend_end = 0.0   # việc đi lại phải xong trước khi hết cảnh
for it in items:
    k, n = it[0], it[1]
    if k == 'scene':
        if si >= 0: t = max(t + (0 if scenes[si]['intro'] else .3 if scenes[it[2]].get('cat') else 1.2 + GX), pend_end + (.05 if scenes[it[2]].get('cat') else .3)); t = fr(t); end_scene(t); scenes[si]['t1'] = t
        si = it[2]; scenes[si]['t0'] = fr(t); pend_end = t; t += 0 if scenes[si]['intro'] else .3 if scenes[si].get('cat') else 1.0 + GX; nextshot = None; prevwho = None; fresh = True   # fresh: chưa có câu nào trong cảnh → đạo cụ, đám đông, hiệu ứng có mặt ngay từ khung đầu
        if scenes[si]['intro']: t0i = scenes[si]['t0']; t = t0i + float(meta.get('introdur', 2.8))
    elif k == 'stage':
        t0 = scenes[si]['t0'] if not any(l['scene'] == si for l in lines) and not any(b['scene'] == si for b in beats) else t
        for part in [x.strip() for x in it[2].split(';') if x.strip()]:
            tk = part.split(); cid = tk[0]
            if cid.startswith('-'): close_seg(cid[1:], t0 if t0 != scenes[si]['t0'] else t0); cur.pop(cid[1:], None); continue
            if cid not in cast: die(n, f'vai lạ: {cid}')
            c0 = cur.get(cid) or {}; kw = {'scene': si}; mods = []; mv = None; fast = False
            for x in tk[1:]:
                p = posxz(x, n)
                if p: kw['x'], kw['z'] = p
                elif x.startswith('->'): mv = posxz(x[2:], n) or die(n, x)
                elif x.startswith('>'): kw['look'] = x[1:]
                elif x.startswith('hold='):
                    kw['hold'] = '' if x[5:] == '-' else x[5:]
                    for h_ in filter(None, kw['hold'].split('+')): h_ in PROPS or die(n, 'đạo cụ lạ ' + h_)
                elif x.startswith('on='): kw['on'] = '' if x[3:] == '-' else x[3:]
                elif x.startswith('y='): kw['y'] = float(x[2:])
                elif x.startswith('yaw='): kw['yaw'] = None if x[4:] == '-' else float(x[4:]) * math.pi / 180
                else: mods.append(x)
            if 'x' not in kw and 'x' not in c0: kw['x'], kw['z'] = posxz(['C', 'L1', 'R1', 'L2', 'R2', 'BC'][len(cur) % 6], n)
            kw.update(apply_mods(mods, n)); ps = (kw.get('pose', c0.get('pose', '')) or '').split('+')
            if 'pose' in kw: kw['seat'] = 1 if 'ngoi' in ps and not cast[cid].get('animal') else 0
            if mv:
                x0, z0 = kw.get('x', c0.get('x')), kw.get('z', c0.get('z')); d = math.hypot(mv[0] - x0, mv[1] - z0); fast = 'chay' in ps or cast[cid].get('animal') and 'chay' in ps
                T = max(.6, d / (WALK * (2.3 if fast else 1) * (.8 if cast[cid]['type'] in ('be', 'begai', 'tbe', 'tbegai', 'ba', 'ong') else 1))); T = min(T, 7.5); kw.update(x0=x0, z0=z0, x=mv[0], z=mv[1], mv=fr(T)); 
                if 'pose' not in kw and c0.get('seat'): kw.update(pose='', seat=0)
                pend_end = max(pend_end, t0 + T)
            sx, sz = kw.get('x', c0.get('x')), kw.get('z', c0.get('z'))
            if scenes[si]['set'].split()[0] == 'cung' and abs(sx) < 1.2 and -2.1 < sz < -.4 and not kw.get('y', c0.get('y')) and not cast[cid].get('animal') and not {'nam', 'kneel', 'quyviet'} & set(ps): kw['z'] = -.92; kw['seat'] = 0 if mv else 1   # trong lòng sập của cung = ngồi trên sập
            new_seg(cid, t0, **kw)
    elif k == 'shot': nextshot = it[2]
    elif k == 'fx':
        toks = it[2].split(); once = it[2].startswith('!'); toks = it[2].lstrip('!').split(); t0 = scenes[si]['t0'] if t - scenes[si]['t0'] < .75 or meta.get('nguoi') == '2' and fresh else t
        if not once:
            for f in openfx: f['t1'] = fr(t0); fxs.append(f)
            openfx = []
        for x in toks:
            if x == '-': continue
            a = x.split('@'); f = {'scene': si, 'k': a[0], 'at': a[1] if len(a) > 1 else None, 't0': fr(t0)}
            if f['at'] and '*' in f['at']: f['at'], ss = f['at'].split('*'); f['s'] = float(ss)
            if once: oncefx.append(f)
            else: openfx.append(f)
    elif k == 'co':   # bàn cờ chạy: co <thế> <nước đã đi>[-<đi tới nước>] [@bàn] [nhip=1.8] [dom] [do=#áo] [den=#áo]
        t0 = scenes[si]['t0'] if t - scenes[si]['t0'] < .75 else t; a = it[2]; th = a[0]; 'theco.' + th in meta or th == 'KC' or die(n, 'chưa khai theco.' + th); r = re.fullmatch(r'(\d+)(?:-(\d+))?', a[1] if len(a) > 1 else '0') or die(n, 'co: số nước sai'); o = {'scene': si, 't0': fr(t0), 'the': th, 'k0': int(r[1]), 'k1': int(r[2] or r[1]), 'nhip': 1.8, 'ban': None}
        for x in a[2:]:
            if x[0] == '@': o['ban'] = x[1:]
            elif x == 'dom': o['dom'] = 1
            elif '=' in x: q, v = x.split('=', 1); o[q] = float(v) if q == 'nhip' else v
            else: die(n, 'co: không hiểu ' + x)
        cos.append(o)
    elif k == 'prop':
        t0 = scenes[si]['t0'] if t - scenes[si]['t0'] < .75 or meta.get('nguoi') == '2' and fresh else t
        for x in it[2]:
            if x.startswith('-'):
                for p in [p for p in openprop if p['name'] == x[1:]]: p['t1'] = fr(t0); props.append(p); openprop.remove(p)
                continue
            m = re.fullmatch(r'(\w+)@([\w.,-]+?)(?:\*([\d.]+))?(?:\^(-?[\d.]+))?(?:/(-?\d+))?', x)
            if not m: die(n, f'đạo cụ: {x}')
            m[1] in PROPS or die(n, 'đạo cụ lạ ' + m[1]); p = posxz(m[2], n) or die(n, x); openprop.append({'scene': si, 'name': m[1], 'x': p[0], 'z': p[1], 's': float(m[3] or 1), 'y': float(m[4] or 0), 'ry': float(m[5] or 0) * math.pi / 180, 't0': fr(t0)})
    elif k == 'crowd':
        t0 = scenes[si]['t0'] if t - scenes[si]['t0'] < .75 or meta.get('nguoi') == '2' and fresh else t
        if opencrowd: opencrowd['t1'] = fr(t0); crowds.append(opencrowd); opencrowd = None
        if it[2][0] != '0' or len(it[2]) > 1:
            c = {'scene': si, 't0': fr(t0), 'n': int(it[2][0]), 'troop': 0, **({'kieu': meta['dan']} if meta.get('dan') else {})}
            for x in it[2][1:]:
                if x.startswith('linh='): c['troop'] = int(x[5:])
                elif x.startswith('kieu='): c['kieu'] = x[5:]
                elif x == 'hang': c['mode'] = 'hang'
                elif x in EXPR: c['expr'] = x
                elif x in POSE: c['pose'] = x
                else: die(n, f'dam: {x}')
            opencrowd = c
    elif k == 'card': cards.append({'text': it[2]})
    elif k == 'hold':
        t = fr(t + it[2]); beats[-1]['t1'] = t
    elif k == 'pause':
        fresh = False
        a = fr(t); t = fr(t + it[2]); cards and 't0' not in cards[-1] and cards[-1].update(t0=a, t1=t); beats.append({'scene': si, 't0': a, 't1': t, 'who': None, 'shot': nextshot, 'text': '', 'dur': it[2]}); nextshot = None
    elif k == 'line':
        _, n, who, mods, text = it; d = dur[li]; fresh = False
        kw = apply_mods(mods, n) if mods else {}
        off = who != 'N' and who not in cur and nextshot and next((x for x in nextshot[1:] if x in cur), None)   # tiếng nói ngoài khung (sau cửa, trong tủ): viết `! cỡ người-đang-có-mặt` ngay trước câu
        if who != 'N' and not off:
            if who not in cur: die(n, f'{who} nói nhưng không có mặt trên sân khấu (thêm @ {who} …)')
            old = dict(cur[who]); keep = old.get('pose', '')
            if kw:
                if 'pose' in kw and not kw.get('pose') : pass
                if kw.get('pose'): kw['seat'] = 1 if ('ngoi' in kw['pose'] or old.get('seat')) else 0
                mvrem = old.get('mv') and old['t0'] + old['mv'] - t
                if mvrem and mvrem > 0: cur[who].update({a: b for a, b in kw.items() if a in ('expr',)})   # đang đi thì không cắt đường đi
                else: new_seg(who, t, **{**{'x0': None}, **kw})
        gap = (.3 if prevwho == who else .45) + GX
        if DIR: gap = DIR[f'l{li:03d}']['gap'] + (GX if who == 'N' else GX * .25)   # nới giờ ở lời dẫn, không nới giữa hai câu đối đáp
        at = fr(t + gap); li_id = f'l{li:03d}'; ck = None
        wd = text.split()
        pm = PARTS.get(li_id) or [[0, d, text]]; ck = []   # phụ đề: mỗi câu một mốc thật, câu dài thì chia cụm
        for pa, pb, px_ in pm:
            out = [px_]
            if len(px_) > 84:
                parts = re.split(r'(?<=[,;:]) +', px_); ch, bb = [], ''
                for p in parts:
                    if bb and len(bb) + len(p) > 80: ch.append(bb); bb = p
                    else: bb = (bb + ' ' + p).strip()
                ch.append(bb); out = []
                for x_ in ch:
                    if len(x_) > 92: w = x_.split(); h = len(w) // 2; out += [' '.join(w[:h]), ' '.join(w[h:])]
                    else: out.append(x_)
            tot = sum(len(x_) for x_ in out); q_ = 0
            for x_ in out: ck.append([round((pa + (pb - pa) * q_ / tot) / d, 4), x_]); q_ += len(x_)
        if len(ck) == 1: ck = None
        prtn = None
        if who != 'N':
            for q in reversed(lines):
                if q['scene'] != si: break
                if q['who'] not in ('N', who) and q['who'] in cur: prtn = q['who']; break
            if not prtn:
                nx = next((x for x in items[items.index(it) + 1:] if x[0] in ('line', 'scene') and (x[0] == 'scene' or x[2] not in ('N', who))), None)
                if nx and nx[0] == 'line' and nx[2] in cur: prtn = nx[2]
        lines.append({**({'expr': kw.get('expr') or (cur.get(who) or {}).get('expr'), 'mods': mods, **({'gain': DIR[li_id]['gain']} if DIR else {})} if meta.get('thoai') == '2' else {}), 'to': prtn, 'id': li_id, 'who': who, 'text': text, 'at': at, 'dur': round(d, 3), 'scene': si, **({'chunks': ck} if ck else {})})
        tend = fr(at + d + .12); beats.append({'scene': si, 't0': fr(t), 't1': tend, 'who': off or who, 'shot': nextshot, 'text': text, 'dur': d, 'expr': kw.get('expr') or (cur.get(who) or {}).get('expr')}); nextshot = None
        for f in oncefx: f['t0'] = fr(max(scenes[si]['t0'], f['t0'])); f['t1'] = tend; fxs.append(f)
        oncefx = []
        t = tend; li += 1; prevwho = who
        if who != 'N' and not off and kw.get('pose') and keep != kw.get('pose'): new_seg(who, t, pose=keep, seat=old.get('seat', 0))
end = fr(max(t, pend_end) + .9); end_scene(end); scenes[si]['t1'] = end; outd = 6.0
for sc in scenes: sc['t1'] = fr(sc['t1'])
# ra khỏi sân khấu thì thôi có mặt
for cid, tr in tracks.items():
    out = []; gone = None
    for k in tr:
        if gone is not None and k['scene'] == gone[0] and abs(k.get('x', 0) - gone[1]) < .01 and k.get('x0') is None and not k.get('on'): continue
        gone = None
        if k.get('mv') and abs(k['x']) > 5.2 and not k.get('on'): k['t1'] = fr(min(k['t1'], k['t0'] + k['mv'] + .05)); gone = (k['scene'], k['x'])
        out.append(k)
    tracks[cid] = out
# ————— đạo diễn tự động: cắt cảnh —————
strip = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn').replace('đ', 'd')
def on(scn, a, b): return [cid for cid, tr in tracks.items() if any(k['scene'] == scn and k['t0'] < b - .05 and k['t1'] > a + .05 and k.get('vis', 1) for k in tr)]
def xs(cid, scn, tt):
    for k in tracks[cid]:
        if k['scene'] == scn and k['t0'] - .01 <= tt < k['t1'] + .01: return k
def moving(scn, a, b): return [cid for cid, tr in tracks.items() for k in tr if k['scene'] == scn and k.get('mv') and k['t0'] < b and k['t0'] + k['mv'] > a]
def leaving(scn, cid, tt): return any(k['scene'] == scn and k.get('mv') and k['t0'] <= tt + .1 and abs(k['x']) > 5.2 for k in tracks[cid])
AZ1 = [16, -14, 24, -22, 10, -9, 30, -28]; AZ2 = [0, 10, -10, 18, -17]; cz = 0; lasttype = ''; lastsub = None
def add(scn, a, b, typ, subj=(), **kw):
    global lasttype, lastsub
    if typ in ('group', 'two') and len(subj) > 1:
        zz = [k['z'] for k in (xs(q, scn, (a + b) / 2) for q in subj) if k]
        if zz and max(zz) - min(zz) > 2.6: typ, subj = 'est', ()
    if typ == 'ots' and cast.get(kw.get('over'), {}).get('animal'): typ = 'mcu'; kw.pop('over')
    if b - a < .3: 
        if shots and shots[-1]['scene'] == scn: shots[-1]['t1'] = fr(b)
        return
    shots.append({'scene': scn, 't0': fr(a), 't1': fr(b), 'type': typ, 'subj': list(subj), **kw}); lasttype, lastsub = typ, tuple(subj)
for i, sc in enumerate(scenes):
    bs = [b for b in beats if b['scene'] == i]; T0, T1 = sc['t0'], sc['t1']; est_n = 0
    if sc['intro']: add(i, T0, T1, *(('group', on(i, T0, T1)) if on(i, T0, T1) else ('est', [])), move='push', intro=True, az=0); continue
    if not bs: add(i, T0, T1, 'est', move='push'); continue
    spoke = 0; listeners = None
    for j, b in enumerate(bs):
        a = T0 if j == 0 else b['t0']; e = T1 if j == len(bs) - 1 else b['t1']; D_ = e - a; pres = on(i, a, e); mv = [m for m in dict.fromkeys(moving(i, a, e)) if m in pres]; w = b['who']; cz += 1; az = AZ1[(cz + H(sc['name'])) % 8]; move = ['push', '', 'push', 'pan', '', 'orbit', 'pull'][(cz * 3 + H(b['text'] or 'x')) % 7]; dr = 1 if cz % 2 else -1
        if b['shot']:
            sh = b['shot']; typ, *mv_ = sh[0].split(':'); mv_ and (mv_[0] in MAYMO or die(0, 'cú máy mở lạ ' + mv_[0])); sb = [x for x in sh[1:] if '=' not in x and x not in ('push', 'push2', 'pull', 'pan', 'orbit', 'crane', 'up')]; kv = {x.split('=')[0]: float(x.split('=')[1]) for x in sh[1:] if '=' in x}; mvv = [x for x in sh[1:] if x in ('push', 'push2', 'pull', 'pan', 'orbit', 'crane', 'up')]
            if typ not in SHOT: die(0, f'khung lạ {typ}')
            if typ == 'ots' and len(sb) > 1: kv['over'] = sb[1]; sb = sb[:1]
            add(i, a, e, typ, sb, move=mvv[0] if mvv else 'push', dir=dr, **({'mv': mv_[0]} if mv_ else {}), **kv); continue
        first = j == 0; people = pres
        named = [c for c in pres if any(re.search(r'(?<!\w)' + re.escape(strip(nm)) + r'(?!\w)', strip(b['text'])) for nm in cast[c]['names'])] if b['text'] else []
        if not pres: add(i, a, e, 'est', move=['push', 'pan', 'crane'][est_n % 3], az=[0, 9, -9][est_n % 3], dir=dr); est_n += 1; continue
        if first:
            le = min(max(2.6, D_ * .42), 4.6) if D_ > 5.4 else D_
            if meta.get('mo') and scenes[i]['set'].split()[0] not in ('nha', 'nhagiau', 'cung', 'chuatrong', 'hang', 'phongtay', 'lop', 'bep') and i % 3: add(i, a, a + le, 'mo', pres[:1], mv=['luotngang', 'tumay', 'quavai', 'xoay', 'tienvao', 'tudat', 'baxuong'][(i + H(meta.get('slug', 'x'))) % 7], move='', dir=dr)
            else: add(i, a, a + le, 'est', move=['push', 'crane', 'pan'][i % 3], az=[0, 8, -8][(i + est_n) % 3], dir=dr); est_n += 1; a += le; D_ = e - a
            if D_ < .35: continue
        if w == 'N' or w is None:
            foc = named or mv or ([lastsub[0]] if lastsub and lastsub[0] in pres else pres[:1]); parts = 1 if D_ < 6.2 else 2 if D_ < 11.5 else 3; step = D_ / parts
            for q in range(parts):
                aa, bb = a + q * step, a + (q + 1) * step; mva = moving(i, aa, bb); stay = [c for c in pres if not leaving(i, c, aa)]; mvq = [m for m in mva if m in foc] or mva; mvq = [m for m in mvq if not leaving(i, m, aa) or not stay or (q == 0 and m in named and not [x for x in named if x in stay])]; foc = [x for x in foc if x in stay] or stay or foc; r = (cz + q) % 4; f1 = foc[q % len(foc)]
                if mvq: add(i, aa, bb, 'full' if lasttype != 'full' or q else 'track', mvq[:2], az=AZ2[(cz + q) % 5], move='', dir=dr)
                elif len(stay or pres) == 1: typ = [x for x in ['ms', 'full', 'mcu', 'est'] if x != lasttype][(r) % 3]; add(i, aa, bb, typ, [f1] if typ != 'est' else [], az=AZ1[(cz + q) % 8] if typ != 'est' else dr * 9, move=['push', 'orbit', 'pull'][q % 3] if typ != 'est' else 'push', dir=dr)
                elif len(foc) >= 2 and lasttype != 'two' and r % 2 == 0: add(i, aa, bb, 'two', foc[:3], az=AZ2[(cz + q) % 5], move='push', dir=dr)
                else:
                    typ = [x for x in ['ms', 'group', 'mcu', 'full', 'est'] if x != lasttype][r]; sb = (stay or pres)[:5] if typ == 'group' else [] if typ == 'est' else [f1]; add(i, aa, bb, typ, sb, az=(AZ1 if typ in ('ms', 'mcu') else AZ2)[(cz + q) % 5], move=['push', 'pan', '', 'orbit'][(q + cz) % 4], dir=dr)
            continue
        spoke += 1; me = xs(w, i, a + .1) or {'x': 0, 'z': 0}; oth = [c for c in pres if c != w and not (cast[c].get('animal') and cast[c]['type'] in ('muoi',))]; prevb = bs[j - 1]['who'] if j else None
        lis = prevb if prevb in oth else None
        lk = me.get('look')
        if lk in oth: lis = lk
        if not lis and oth: lis = min(oth, key=lambda c: abs((xs(c, i, a + .1) or {'x': 9}).get('x', 9) - me['x']))
        near = lis and abs((xs(lis, i, a + .1) or {'x': 9})['x'] - me['x']) < 4.2; hot = b.get('expr') in ('gian', 'so', 'khoc', 'ngac', 'dau', 'cuoi')
        if w in mv: add(i, a, e, 'full' if D_ < 4 else 'track', [w], az=az * .6, move='', dir=dr); continue
        if D_ > 7.2:
            c1 = a + D_ * .42; c2 = min(c1 + 2.4, e - 1.8)
            add(i, a, c1, 'ots' if near and lasttype != 'ots' else 'mcu', [w], az=az, move='push', dir=dr, **({'over': lis} if near else {}))
            if lis: add(i, c1, c2, 'mcu' if lasttype != 'mcu' or True else 'cu', [lis], az=-az, move='', dir=dr); add(i, c2, e, 'cu' if hot else 'ms', [w], az=az * .7, move='push', dir=dr)
            else: add(i, c1, e, 'ms' if not hot else 'cu', [w], az=-az, move='push', dir=dr)
        elif not lis: add(i, a, e, 'cu' if hot and lasttype != 'cu' else 'mcu' if lasttype != 'mcu' else 'ms', [w], az=az, move=move, dir=dr)
        else:
            m = spoke % 5
            if spoke == 1 and near and not first: add(i, a, e, 'two', [w, lis], az=AZ2[cz % 5], move='push', dir=dr)
            elif hot and lasttype != 'cu': add(i, a, e, 'cu', [w], az=az, move='push', dir=dr)
            elif m == 0 and near and lasttype != 'two': add(i, a, e, 'two', [w, lis], az=AZ2[cz % 5], move=move, dir=dr)
            elif m in (2, 4) and near and lasttype != 'ots': add(i, a, e, 'ots', [w], over=lis, az=8, move='push', dir=dr)
            else: add(i, a, e, 'mcu' if m != 3 else 'ms', [w], az=az, move=move, dir=dr)
# khung nào chủ thể đi mất giữa chừng thì cắt sang người còn lại hoặc toàn cảnh
def left_at(cid, scn, a, b):
    e = [k for k in tracks[cid] if k['scene'] == scn and k['t0'] < b and k['t1'] > a + .02]; return max((k['t1'] for k in e), default=a)
new = []
for s in shots:
    if s.get('intro') or not s['subj'] or s['type'] in ('ins', 'mo', 'ban'): new.append(s); continue
    a, b, i = s['t0'], s['t1'], s['scene']; van = max(left_at(c, i, a, b) for c in s['subj'] if c in tracks)
    if scenes[i]['set'].split()[0] in ('nha', 'nhagiau', 'cung', 'chuatrong', 'phongtay', 'lop', 'bep') and any(k['scene'] == i and k.get('mv') and k['t0'] < b and k['t1'] > a and abs(k['x']) > 5.2 for c in s['subj'] for k in tracks[c]): s.update(type='est', subj=[], move='push', az=(-1 if (tracks[s['subj'][0]] or [{}])[-1].get('x', 0) > 0 else 1) * 8); new.append(s); continue
    if van >= b - .35: new.append(s); continue
    stay = [c for c in on(i, max(a, van), b) if c not in s['subj'] and left_at(c, i, a, b) >= b - .1 and not leaving(i, c, van)]
    rest = {'scene': i, 't0': fr(van), 't1': b, 'type': 'ms' if len(stay) == 1 else 'group' if stay else 'est', 'subj': stay[:4], 'move': 'push', 'dir': 1, 'az': 10 if stay else 8}
    if van - a < 1.0: rest['t0'] = a; new.append(rest)
    elif b - van < 1.0 and not stay: s['type'] = 'est'; s['subj'] = []; new.append(s)
    else: s['t1'] = fr(van); new += [s, rest]
shots = new
# đuôi: chữ "Hết phim"
last = shots[-1]; endt = fr(last['t1'] + outd); ls = len(scenes) - 1
for tr in tracks.values():
    if tr and tr[-1]['scene'] == ls and abs(tr[-1]['t1'] - last['t1']) < .05: tr[-1]['t1'] = endt
for lst in (fxs, props, crowds):
    for x in lst:
        if x['scene'] == ls and abs(x['t1'] - last['t1']) < .05: x['t1'] = endt
scenes[ls]['t1'] = endt; shots.append({'scene': ls, 't0': last['t1'], 't1': endt, 'type': 'est', 'subj': [], 'move': 'pull', 'outro': True, 'az': 0, 'd': 1.25, 'dir': 1})
for i, s in enumerate(shots): s['idx'] = i; s['first'] = i == 0 or shots[i - 1]['scene'] != s['scene']; s['last'] = i == len(shots) - 1 or shots[i + 1]['scene'] != s['scene']
for a, b in zip(shots, shots[1:]): b['t0'] = a['t1']
for tr in tracks.values():
    for k in tr:
        for x in ('x0', 'z0'):
            if k.get(x) is None: k.pop(x, None)
        if 'x0' not in k: k.pop('mv', None)
        k.setdefault('x', 0); k.setdefault('z', 0)
NEED = float(meta.get('mindur', 12.05)) * 60 - endt
GMAX = float(os.environ.get('GAPMAX', .86))   # máy dựng đặt 1.2: giọng thật ngắn hơn ước tính thì nới thêm
if NEED > 0 and GX < GMAX - .15:
    nN_ = sum(l['who'] == 'N' for l in lines) if DIR else len(lines); g2 = min(GMAX, GX + NEED / (nN_ + (.25 * (len(lines) - nN_) if DIR else 0) + 2 * len(scenes)) + .004); os.environ['GAPX'] = f'{g2:.4f}'; os.execv(sys.executable, [sys.executable, *sys.argv])
F = {'title': meta['title'], 'kicker': meta.get('kicker', 'Cổ tích Việt Nam · Hoạt hình 3D'), 'slug': meta['slug'], 'seed': int(meta.get('seed', 1)), 'west': meta.get('west') == '1', 'troopCol': meta.get('troop'), 'end': meta.get('end'), 'the': meta.get('the'), 'mo': meta.get('mo'), 'vung': meta.get('vung'), 'dur': endt, 'fps': FPS,
     'cast': {k: {'type': c['type'], 'animal': c.get('animal', False), 'over': c['over'], 'voice': c['voice']} for k, c in cast.items()}, 'scenes': scenes, 'shots': shots, 'tracks': {k: v for k, v in tracks.items() if v}, 'lines': lines, 'fx': fxs, 'props': props, 'crowd': crowds}
if meta.get('lang'): F['lang'] = meta['lang']
if cards: F['chu'] = cards
if meta.get('moi'): F['moi'] = meta['moi']   # dòng nhỏ dưới chữ kết
TC = {k[6:]: v for k, v in meta.items() if k.startswith('theco.')}   # theco.C1: FEN | nước ; nước ; …
if cos or TC: F['theco'] = {k: {'fen': v.split('|')[0].strip(), 'mv': [x.strip() for x in v.split('|')[1].split(';') if x.strip()] if '|' in v else []} for k, v in TC.items()}; F['co'] = cos
if meta.get('nguoi') == '2': F['nguoi'] = 2   # mọi vai cũ dùng dáng người mới (gói 138)
json.dump(F, open(f'{D}/film.json', 'w'), ensure_ascii=False, separators=(',', ':'))
ts = lambda s: f"{int(s//3600):02d}:{int(s%3600//60):02d}:{int(s%60):02d},{int(round((s%1)*1000))%1000:03d}"
cues = []
for l in lines:
    ck = l.get('chunks') or [[0, l['text']]]
    for q, (a, x) in enumerate(ck): b = ck[q + 1][0] if q + 1 < len(ck) else None; cues.append([l['at'] + a * l['dur'], l['at'] + (b * l['dur'] if b is not None else l['dur'] + .25), x])
for a, b in zip(cues, cues[1:]): a[1] = min(a[1], b[0] - .02)
open(f"{D}/subtitles_{meta.get('lang', 'vi')}.srt", 'w', encoding='utf-8').write(''.join(f'{i}\n{ts(a)} --> {ts(b)}\n{x}\n\n' for i, (a, b, x) in enumerate(cues, 1)))
words = sum(len(l['text'].split()) for l in lines); sl = sorted(s['t1'] - s['t0'] for s in shots)
print(f"{meta['slug']}: {endt/60:.2f} phút · {len(scenes)} cảnh · {len(shots)} khung hình (giữa {sl[len(sl)//2]:.1f}s, dài nhất {sl[-1]:.1f}s) · {len(lines)} câu · {words} từ · nới {GX:.2f}s")
