#!/usr/bin/env python3
"""Restyle a Toon Universe screenplay onto the code-animated engine (engine/scifi) without touching its story.

usage: restyle.py SRC_SCREENPLAY OUT_SCREENPLAY --style midcentury-toon|cel-anime-80s [--overrides FILE] [--show]

Keeps id, title, logline, thumb, scene order, every line of dialogue, emotions, acts, sfx and music cues unchanged.
Only the visual vocabulary is translated:
  * cast: free-text "look" descriptions → rig parameters (kind/body, palette, head, hair, hat, extras, height, width)
  * sets: free-text "type" (e.g. "castle battlements at night") → an engine set type + options + time of day
  * props: names outside the engine library → the nearest drawable prop
  * beat keys the engine does not use (e.g. "look" for generated art) are dropped
An optional overrides JSON ({"cast": {ID: {...}}, "sets": {ID: {...}}}) is merged last, for hand fixes.
Screenplays and overrides are private (not in the public repo); this script contains no story content.
"""
import argparse, copy, hashlib, json, re, sys

COL = {  # garment / object colours
    'crimson': '#a8243a', 'scarlet': '#c8263a', 'maroon': '#7a2a2a', 'red': '#c8463a', 'rose': '#d86a7a', 'pink': '#e88aa8',
    'plum': '#7a3a6a', 'purple': '#7a4a9a', 'violet': '#7a5ab8', 'lavender': '#b0a0d8', 'lilac': '#b8a0d0',
    'navy': '#2a3a6a', 'blue': '#3e7cb1', 'teal': '#2a9a9a', 'turquoise': '#3ab0a8', 'cyan': '#3ab8c8',
    'green': '#4a8a4a', 'moss': '#6a7a3a', 'mossy': '#6a7a3a', 'olive': '#7a7a3a', 'emerald': '#2a8a5a', 'sage': '#8aa080',
    'mustard': '#d0a030', 'yellow': '#e8c040', 'gold': '#e0b040', 'golden': '#e0b040', 'orange': '#e8823a', 'amber': '#d8902a',
    'brown': '#7d4a2a', 'tan': '#c8a070', 'khaki': '#b0a070', 'tweed': '#8a7050', 'leather': '#8a5a3a', 'beige': '#d8c8a8',
    'cream': '#f0e6c8', 'white': '#f4f1ea', 'ivory': '#f4eed8', 'grey': '#8a8a90', 'gray': '#8a8a90', 'silver': '#c0c6cf',
    'charcoal': '#3a3a42', 'black': '#2b2b33', 'dark': '#33303a', 'pinstripe': '#3a3a48', 'patchwork': '#a08aa8',
}
HAIRCOL = {'red': '#c8462a', 'auburn': '#9a3a22', 'orange': '#e0702a', 'ginger': '#d0702a', 'sandy': '#d8b070', 'blond': '#f0d070',
           'blonde': '#f0d070', 'yellow': '#f0d040', 'brown': '#6b3e26', 'chestnut': '#7a3e1e', 'dark': '#2b2222', 'black': '#1f1a1f',
           'grey': '#9a9aa0', 'gray': '#9a9aa0', 'silver': '#c8ccd4', 'white': '#f0f0f0', 'snowy': '#f0f0f0'}
SKINS = ['#f2c9a0', '#e8b48a', '#d8a070', '#c08860', '#f5d5b5', '#a87050']
IRIS = ['#3a6fd6', '#3a8a5a', '#7a4a2a', '#6a3a9a', '#2a5a7a', '#8a3a3a']
GARMENTS = r'(robe|tunic|gown|dress|armou?r|blazer|cardigan|coat|jacket|hoodie|vest|waistcoat|shirt|uniform|overalls|cloak|cape|costume|kimono|haori|sweater|jumper|suit|raincoat|shawl|doublet|smock|apron)'
SETCHK = set('livingroom bedroom kitchen bathroom street rooftop bus office lab spaceship park cafe store alien classroom space diner moon mars '
             'desert ocean beach underwater sky arcade library museum train platform neoncity suburb stage countryside garage saturn station theater '
             'throne market study bridge battlements mountain cave meadow bakery shop farmyard castlekitchen banquet workshop bedchamber attic gate '
             'garden belfry schoolyard oldtown riverbank blank'.split())
PROPS = set('mug coffee soup horse box paper stamp toothbrush tie mint phone book plant toaster lamp burger cake gift key bag ball bottle laptop '
            'clock sign star heart rocket gadget letter camera umbrella flower pizza peg scarf cap crown scroll bread pie ticket map jar bell '
            'lantern pillow portrait calendar shadow stone coin quill nose'.split())
PROPMAP = {'card': 'ticket', 'postcard': 'letter', 'ballot': 'paper', 'charter': 'scroll', 'law': 'scroll', 'decree': 'scroll', 'treaty': 'scroll',
           'recipe': 'scroll', 'chronicle': 'book', 'form': 'paper', 'registry': 'book', 'ledger': 'book', 'notebook': 'book', 'sketchbook': 'book',
           'watch': 'clock', 'slot': 'box', 'bun': 'bread', 'flowerpot': 'plant', 'teacup': 'mug', 'cradle pillows': 'pillow', 'chart': 'map',
           'hat': 'cap', 'goblet': 'bottle', 'potion': 'bottle', 'coins': 'coin', 'purse': 'bag', 'envelope': 'letter', 'newspaper': 'paper'}
ACTS = set('point armsup shrug facepalm wave think cross hold wear sip brush stamp jitter sleep wake nod turn shake jump hop enter_l enter_r exit_l exit_r'.split())
EMOS = set('neutral happy sad angry deadpan panic surprised smug confused tender'.split())
SFX = set('blip boot squeak steps sting device slurp buzz brush horn stamp boing snore pop whoosh ding tick thump crash creak rumble heartbeat click'.split())
BEAT_KEYS = {'type', 'who', 'emo', 'text', 'act', 'shot', 'on', 'off', 'dur', 'sfx', 'prop', 'label', 'silent', 'music', 'out'}


def h8(s): return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)
def mix(a, b, k): A = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; B = [int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#' + ''.join(f'{round(x + (y - x) * k):02x}' for x, y in zip(A, B))


def colour_before(text, noun_re, table=COL, window=5):
    """Colour word within `window` words before the first match of noun_re (handles 'mustard-yellow', 'pale blue')."""
    m = re.search(noun_re, text)
    if not m: return None
    words = re.split(r'[\s,]+', text[:m.start()])[-window:]
    for w in reversed(words):
        for part in reversed(w.split('-')):
            if part in table: return table[part]
            if part in ('and', 'with', 'a', 'an') and words.index(w) < len(words) - 2: pass
    return None


def human(c, style, ident):
    L = c.get('look', '').lower(); fem = str(c.get('voice', '')).startswith(('af_', 'bf_'))
    pal, extras = {}, []
    # —— skin ——
    skin = SKINS[h8(ident) % 4]
    if re.search(r'\bpale\b|pallid|gaunt', L): skin = '#f5dcc8'
    if re.search(r'sunburnt|ruddy', L): skin = '#eea888'
    pal['skin'] = skin; pal['shade'] = mix(skin, '#6a3a3a', .22)
    # —— hair ——
    hc = colour_before(L, r'\b(hair|beard|braids?|bun|bob|ponytail|curls|crew cut|cowlick|bangs|mane|haircut|eyebrows|mustache|moustache|halo)\b', HAIRCOL, 4)
    pal['hair'] = hc or ['#3a2a22', '#6b3e26', '#1f1a1f', '#9a5a2a'][h8(ident + 'h') % 4]
    bc = colour_before(L, r'\bbeard\b', HAIRCOL, 3)
    if bc: pal['beard'] = bc
    if re.search(r'\bbald\b|shiny bald|bald head', L): hair = 'none'
    elif 'ponytail' in L or re.search(r'\ba (long )?(dark |black |brown )?braid\b', L): hair = 'ponytail'
    elif re.search(r'braids', L): hair = 'braids'
    elif re.search(r'\bbun\b', L): hair = 'bun'
    elif re.search(r'\bbob\b', L): hair = 'bob'
    elif re.search(r'spiky|spiked|cowlick', L): hair = 'spiky'
    elif re.search(r'curl', L): hair = 'curly'
    elif re.search(r'halo|cloud of|wild .*white hair', L): hair = 'cloud'
    elif re.search(r'swept-back|slicked|comb-over|receding', L): hair = 'slick'
    elif re.search(r'bowl', L): hair = 'bowl'
    elif re.search(r'crew cut', L): hair = 'tuft'
    elif re.search(r'\bmane\b|long (straight |wavy |messy |dark |black |silver |white )*hair|shoulder-length', L): hair = 'long'
    elif re.search(r'shaggy|messy|untidy|floppy|tousled', L): hair = 'bob' if fem else 'spiky'
    else: hair = 'bob' if fem else 'slick'
    # —— hats ——
    hat, hk = None, {}
    def hc_(noun): return colour_before(L, noun, COL, 4)
    if re.search(r'paper crown|\bcrown\b', L) and not re.search(r'crown (painted|drawn)', L):
        hat = 'crown'; hk = {'hatWobble': bool(re.search(r'wobbl|lopsided|crooked', L))}
        if re.search(r'oversized|huge|giant|enormous|tall', L.split('crown')[0][-40:]): hk['hatScale'] = 1.35
        if re.search(r'tiny|small', L.split('crown')[0][-30:]): hk['hatScale'] = .75
    elif 'tiara' in L: hat = 'tiara'
    elif re.search(r'pointed (black )?hat|wizard', L): hat = 'wizard'; pal['hat'] = hc_(r'pointed') or hc_(r'hat') or '#2b2233'
    elif 'straw hat' in L: hat = 'straw'
    elif re.search(r"chef'?s hat", L): hat = 'chef'; hk = {'hatScale': 1.2}
    elif re.search(r'jester|two-tailed|belled cap', L) or (re.search(r'striped cap', L)): hat = 'jester'; pal['hat'] = hc_(r'cap') or '#c8463a'
    elif re.search(r'nightcap', L): hat = 'nightcap'; pal['hat'] = hc_(r'nightcap') or '#7fa0d8'
    elif re.search(r'helmet', L) and not re.search(r'helmet (tucked|under|held)', L): hat = 'helmet'; pal['hat'] = hc_(r'helmet') or '#a8b0bc'
    elif re.search(r'top hat|tall (black |grey |gray )?hat', L): hat = 'tophat'; pal['hat'] = hc_(r'hat') or '#2b2b33'
    elif re.search(r'(felt|travell?ing|wide|floppy|brimmed|feathered) hat|\bhat\b', L): hat = 'brim'; pal['hat'] = hc_(r'\bhat\b') or '#5a4a3a'
    elif 'kerchief' in L or 'headscarf' in L: hat = 'kerchief'; pal['hat'] = hc_(r'kerchief|headscarf') or '#c8463a'
    elif re.search(r"conductor'?s cap|peaked cap|\bcap\b", L): hat = 'peaked'; pal['hat'] = hc_(r'\bcap\b') or '#2a3a6a'
    elif 'goggles' in L: hat = 'goggles'
    elif 'earmuffs' in L: hat = 'earmuffs'
    elif re.search(r'chopsticks|pencils|quill pens|knitting needles|hairpin', L): hat = 'hairpins'
    if hat in ('tophat', 'brim') and 'feather' in L: hk['feather'] = colour_before(L, r'feather', COL, 3) or '#e8823a'
    if hat == 'helmet' and 'plume' in L: hk['plume'] = colour_before(L, r'plume', COL, 3) or '#c8463a'
    # —— clothes ——
    gm = re.findall(GARMENTS, L)
    main = next((g for g in gm if g not in ('apron',)), gm[0] if gm else None)
    top = None
    if main:
        top = colour_before(L, r'\b' + main, COL, 5)
        if main.startswith('armo'): extras.append('armor'); top = top or '#a8b0bc'
        if main in ('robe', 'gown', 'dress', 'kimono', 'cloak') or re.search(r'long (\w+ )?(robe|gown|dress|coat|cloak)', L): extras.append('robe')
        if main in ('cloak', 'cape') or re.search(r'\bcape\b|\bcloak\b', L): extras.append('cape'); pal['cape'] = colour_before(L, r'\b(cape|cloak)\b', COL, 4) or '#a8243a'
        if main in ('blazer', 'uniform'): extras.append('blazer'); top = top or '#2a3a6a'
    if 'apron' in gm: extras.append('pinafore'); pal['apron'] = colour_before(L, r'\bapron\b', COL, 4) or '#f4f1ea'
    pal['top'] = top or ['#3e7cb1', '#4a8a4a', '#c8463a', '#7a4a9a', '#d0a030'][h8(ident + 't') % 5]
    if re.search(r'fur trim|white fur|ermine', L): extras.append('fur')
    if re.search(r'school|uniform|blazer', L) and fem and 'robe' not in extras: extras.append('skirt'); pal['bottom'] = '#2a3a6a'
    pal['bottom'] = pal.get('bottom') or colour_before(L, r'\b(trousers|pants|breeches|skirt|leggings|hose|tights|shorts)\b', COL, 4) or mix(pal['top'], '#1b1422', .45)
    pal['accent'] = colour_before(L, r'\b(belt|sash|ribbon|tie|trim|band|badge|bow|scarf|collar)\b', COL, 4) or mix(pal['top'], '#ffcf4a', .5)
    if re.search(r'\bscarf\b', L): extras.append('scarf'); pal['scarf'] = '#c8263a' if c.get('spot') else (colour_before(L, r'\bscarf\b', COL, 4) or '#c8263a')
    # —— face ——
    if re.search(r'pointed (\w+ )?beard|goatee', L): extras.append('pointbeard')
    elif re.search(r'\bbeard', L): extras.append('beard')
    elif re.search(r'mustache|moustache', L): extras.append('mustache')
    if re.search(r'spectacles|glasses', L): extras.append('glasses')
    if re.search(r'red nose|runny nose|red, runny nose', L): extras.append('rednose')
    head = 'long' if re.search(r'long (pale |thin |narrow )?face|long chin|horse face|narrow face', L) else 'square' if re.search(r'square[- ]jaw', L) else 'round'
    # —— build ——
    h, w = 255, 130
    if re.search(r'very tall|towering', L): h += 55
    elif re.search(r'\btall\b', L): h += 35
    if re.search(r'\bshort\b(?![ ,]+(\w+ )?(hair|bob|crew|black|brown|grey|gray|white|wispy|spiky|sleeves|braids?|beard|cape|stubby))|\bsmall\b(?! (\w+ )?(jar|bag|cat|keychain|suitcase|charm|badge|crown|bell))|petite', L): h -= 30
    if re.search(r'\btiny\b', L): h -= 45
    if re.search(r'\b(twelve|eleven|ten|nine|1[0-2])[- ]year[- ]old|child|\bkid\b', L): h -= 40
    if re.search(r'\b(plump|stout|broad|fat|heavyset|burly|stocky|chubby|portly|barrel)|\bround\b(?![- ](spectacles|glasses|eyes|wire|thick|face|faced|lenses|window))|round-bellied', L): w += 28
    if re.search(r'huge|massive|colossal', L): w += 20; h += 25
    if re.search(r'\b(thin|skinny|lanky|gangly|stick-thin|gaunt|razor-thin|wiry|slim|bony)\b|\bnarrow\b(?! (\w+ )?(eyes|spectacles|glasses))', L): w -= 22
    if re.search(r'stooped|hunched', L): h -= 15
    out = {'kind': 'human', 'pal': pal, 'head': head, 'hair': hair, 'h': max(170, min(330, h)), 'w': max(96, min(175, w))}
    if hat: out['hat'] = hat; out.update(hk)
    if extras: out['extras'] = list(dict.fromkeys(extras))
    if style == 'cel-anime-80s':
        out['build'] = 'tall'; out['h'] = max(272, min(340, 300 + (h - 255) * .7)); out['h'] = round(out['h'])
        pal['eye'] = colour_before(L, r'\beyes\b', COL, 2) or IRIS[h8(ident + 'e') % len(IRIS)]
        if pal['eye'] in ('#2b2b33', '#33303a', '#f4f1ea'): pal['eye'] = IRIS[h8(ident + 'e') % len(IRIS)]
    return out


def creature(c, ident):
    L = c.get('look', '').lower()
    for sp, body in (('goose', 'goose'), ('goat', 'goat'), ('cat', 'cat'), ('magpie', 'bird'), ('crow', 'bird'), ('bird', 'bird'), ('toad', 'toad'), ('frog', 'toad')):
        if re.search(r'\b' + sp, L): break
    else: return None
    size = {'goose': (150, 150), 'goat': (150, 185), 'cat': (115, 150), 'bird': (115, 120), 'toad': (95, 120)}[body]
    if re.search(r'\b(fat|large|big|very fat)\b', L): size = (size[0] + 20, size[1] + 25)
    if re.search(r'\bsmall\b|tiny', L): size = (size[0] - 15, size[1] - 15)
    pal = {'goose': {'body': '#f8f8f4', 'accent': '#f08a24'}, 'goat': {'body': '#f0e8d4', 'accent': '#3e7cb1'}, 'cat': {'body': '#3a3a42'},
           'bird': {'body': '#2b2b38', 'accent': '#2a9a9a'}, 'toad': {'body': '#7a9a4a', 'accent': '#e8e0a0'}}[body]
    if body == 'cat':
        pal['body'] = '#2b2b33' if 'black' in L else '#e8a050' if re.search(r'ginger|orange', L) else '#c8c0b0' if re.search(r'grey|gray', L) else '#e8dcc8' if 'white' in L else '#8a7a6a'
        if re.search(r'one white ear', L): pal['ear'] = '#f4f1ea'
    if body == 'goat': pal['body'] = '#efe6cc' if re.search(r'cream', L) else '#f8f6f0'
    if body == 'bird' and 'teal' in L: pal['accent'] = '#2a9a9a'
    pal['shade'] = mix(pal['body'], '#1b1422', .25)
    wear = next((w for w in ('crown', 'helmet', 'medal', 'bell', 'cap') if re.search(r'\b' + w, L)), None)
    out = {'kind': 'creature', 'body': body, 'pal': pal, 'h': size[0], 'w': size[1]}
    if wear: out['wear'] = wear
    if body == 'cat' and re.search(r'sleepy|half-closed|half-lidded', L): out['sleepy'] = True
    return out


def obj(c, ident):
    L = c.get('look', '').lower()
    for sp, body, h, w, pal in (('dragon', 'dragon', 330, 300, {'body': '#e8823a', 'accent': '#ffd890'}),
                                ('pen', 'pen', 240, 120, {'body': '#2b2b48', 'accent': '#e0b040'}),
                                ('lock', 'lock', 320, 300, {'body': '#5a5f6a', 'accent': '#b08a3a'}),
                                ('crow', 'crow', 210, 180, {'body': '#2b2b38', 'beak': '#e0b040'}),
                                ('magpie', 'crow', 200, 170, {'body': '#2b2b38', 'accent': '#f4f1ea', 'tail': '#2a9a9a'}),
                                ('toad', 'toad', 190, 220, {'body': '#7a9a4a', 'accent': '#e8e0a0'}),
                                ('frog', 'toad', 190, 220, {'body': '#5aaa4a', 'accent': '#e8e0a0'})):
        if re.search(r'\b' + sp, L): break
    else: return None
    if body == 'dragon': pal['body'] = colour_before(L, r'\bdragon\b', COL, 4) or pal['body']
    pal['shade'] = mix(pal['body'], '#1b1422', .25)
    return {'kind': 'object', 'body': body, 'pal': pal, 'h': h, 'w': w}


def map_set(s, style, sid):
    ty = s.get('type', '').lower(); manga = style == 'cel-anime-80s'
    tm = s.get('time') or ('night' if re.search(r'night|moonlit|midnight', ty) else 'dusk' if re.search(r'dusk|sunset|evening', ty) else 'dawn' if 'dawn' in ty else 'day')
    o = {}
    rules = [
        (r'throne', 'throne', {}), (r'council hall|trial hall', 'throne', {'throne': False}), (r'banquet', 'banquet', {}),
        (r'kitchen', 'castlekitchen', {}), (r'bakery', 'bakery', {}), (r'lantern shop|\bshop\b(?!ping)', 'shop', {}),
        (r'bookshop|reading hall|lower floor|archive room|school archive', 'library', {}),
        (r'clock tower square', 'oldtown', {'tower': True}), (r'tower|belfry|inside the lock', 'belfry', {}),
        (r'half-drawn town', 'oldtown', {'sketch': True}), (r'unfinished plains', 'meadow', {'sketch': True}),
        (r'gutter|margin|blank', 'blank', {}), (r'citadel', 'battlements', {}),
        (r'battlement|castle wall|terrace|balcony', 'battlements', {}), (r'drawbridge|bridge', 'bridge', {}),
        (r'mountain', 'mountain', {}), (r'cave', 'cave', {}), (r'farm', 'farmyard', {}), (r'workshop', 'workshop', {}),
        (r'royal bedroom|bedchamber', 'bedchamber', {}), (r'bedroom', 'bedroom' if manga else 'bedchamber', {}), (r'attic', 'attic', {}),
        (r'gate', 'gate', {}), (r'garden', 'garden', {}), (r'riverbank|river', 'riverbank', {}),
        (r'tournament|festival', 'meadow', {'tents': True}), (r'village green', 'meadow', {'well': True}),
        (r'castle hilltop|hilltop|meadow|field|parade ground|green', 'meadow', {'castle': not manga}),
        (r'courtyard', 'schoolyard' if manga else 'garden', {}), (r'rooftop|roof', 'rooftop', {}),
        (r'platform|station', 'platform', {'sign': 'PLATFORM'}), (r'carriage|train', 'train', {}),
        (r'canteen|cafeteria', 'cafe', {}), (r'classroom|club ?room|game ?hall', 'classroom', {'board': ' '}),
        (r'market|town square|cheese town', 'oldtown' if manga else 'market', {}), (r'main street|shopping street', 'oldtown', {}),
        (r'street', 'street', {}), (r'registry|counting|study|office|archive|vault|back room|mayor', 'study', {}),
    ]
    for pat, et, opt in rules:
        if re.search(pat, ty): o = dict(opt); break
    else: et = 'classroom' if manga else 'study'; o = {'board': ' '} if manga else {}
    out = {'id': s['id'], 'type': et, 'pal': s.get('pal') or ['#f1e8d2', '#bfaf8f', '#c8463a', '#2b2219'], 'time': tm, 'was': s.get('type')}
    out.update(o)
    return out


def restyle(S, style, ov):
    R = copy.deepcopy(S); old = S['style']
    R['style'] = style; R['restyled_from'] = old
    cast = []
    for c in S['cast']:
        ident = S['id'] + ':' + c['id']; k = c.get('kind', 'human')
        p = None
        if k == 'creature': p = creature(c, ident)
        elif k == 'object': p = obj(c, ident) or creature(c, ident)
        if p is None: p = human(c, style, ident)
        n = {'id': c['id'], 'name': c['name'], 'voice': c.get('voice'), 'speed': c.get('speed', 1.0)}
        if c.get('fx'): n['fx'] = c['fx']
        n.update(p); n.update(ov.get('cast', {}).get(c['id'], {}))
        if not n.get('voice'): n.pop('voice', None)
        cast.append(n)
    R['cast'] = cast
    R['sets'] = [{**map_set(s, style, s['id']), **ov.get('sets', {}).get(s['id'], {})} for s in S['sets']]
    bad = []
    for sc in R['scenes']:
        for b in sc['beats']:
            for k in list(b):
                if k not in BEAT_KEYS: b.pop(k)
            if 'prop' in b and b['prop'] is not None:
                pr = str(b['prop']).lower(); pr = PROPMAP.get(pr, pr)
                if pr not in PROPS: bad.append(('prop', b['prop'])); pr = 'box'
                b['prop'] = pr
            if b.get('act') and b['act'] not in ACTS: bad.append(('act', b['act'])); b.pop('act')
            if b.get('emo') and b['emo'] not in EMOS: bad.append(('emo', b['emo'])); b['emo'] = 'neutral'
            if b.get('sfx') and b['sfx'] not in SFX: bad.append(('sfx', b['sfx'])); b.pop('sfx')
    for s in R['sets']: assert s['type'] in SETCHK, s
    return R, bad


def text_of(S): return [(sc['id'], b.get('who'), b.get('text')) for sc in S['scenes'] for b in sc['beats'] if b['type'] in ('line', 'tag', 'title')]


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--style', required=True)
    ap.add_argument('--overrides'); ap.add_argument('--show', action='store_true'); a = ap.parse_args()
    S = json.load(open(a.src)); ov = json.load(open(a.overrides)) if a.overrides else {}
    R, bad = restyle(S, a.style, ov)
    assert text_of(R) == text_of(S), 'dialogue changed'
    json.dump(R, open(a.out, 'w'), ensure_ascii=False, indent=1)
    if a.show:
        for c in R['cast']: print(' ', c['id'], {k: v for k, v in c.items() if k not in ('id', 'name', 'voice', 'speed')})
        for s in R['sets']: print(' ', s['id'], s['was'], '→', s['type'], s['time'], {k: v for k, v in s.items() if k not in ('id', 'type', 'time', 'pal', 'was')})
    print(json.dumps({'id': R['id'], 'style': a.style, 'from': S['style'], 'unmapped': bad, 'lines': sum(1 for x in text_of(R))}))
