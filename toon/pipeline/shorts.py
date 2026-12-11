#!/usr/bin/env python3
"""Toon Universe Shorts: pick the best 40-55 s moment of a finished episode and write its Shorts metadata.

usage:
  shorts.py pick <timeline.json> <hook.json> [--min 40] [--max 55]   -> JSON {from, len, score, ...} on stdout
  shorts.py meta <ID> <deliver dir> <pick.json> <out dir>             -> short.json + short.md (title, description, tags)

Timing: a delivered final.mp4 starts with a hook of hook.json["hook_s"] seconds, so film time t = timeline time t + hook_s.
The pick favours: a hook first line (question / exclamation / scene start), a punchline or scene end as the last line,
2-3 speakers, strong emotions, steady dialogue, and the moment used for the episode thumbnail (so the on-screen hook
text matches what the viewer sees). Title, end cards and long insert runs are avoided.
"""
import json, sys, re, os

STRONG = {'panic', 'surprised', 'angry', 'happy', 'confused', 'smug'}


def pick(tl_path, hook_path, lo=40.0, hi=55.0, until=None):
    T = json.load(open(tl_path)); H = json.load(open(hook_path)) if hook_path and os.path.exists(hook_path) else {}
    L, shots, scenes = T['lines'], T['shots'], T['scenes']
    hook_t = H.get('frame_t', -1) - H.get('hook_s', 2.5) if H.get('frame_t') else -1
    bad = [(s['t0'], s['t1']) for s in shots if s['type'] in ('title', 'end')]
    scene_at = lambda t: next((s for s in scenes if s['t0'] <= t < s['t1']), scenes[-1])
    best = None
    for i, a in enumerate(L):
        sc = scene_at(a['t0'])
        gap_before = a['t0'] - (L[i - 1]['t1'] if i else 0)
        start = max(sc['t0'], a['t0'] - .35) if a['t0'] - sc['t0'] < 2.5 else a['t0'] - .25
        for j in range(i + 1, len(L)):
            b = L[j]; end = b['t1'] + .6
            nxt = L[j + 1]['t0'] if j + 1 < len(L) else T['dur']
            end = min(end, nxt - .05, T['dur'] - .1)
            d = end - start
            if d < lo: continue
            if d > hi: break
            if until is not None and end > until: break   # timeline only matches the delivered mix up to here (drift_check.py)
            if any(not (end <= x0 or start >= x1) for x0, x1 in bad): continue
            w = L[i:j + 1]
            sp = {l['who'] for l in w}
            cover = sum(l['t1'] - l['t0'] for l in w) / d
            ins = sum(max(0, min(end, s['t1']) - max(start, s['t0'])) for s in shots if s['type'] == 'insert')
            sc_end = scene_at(b['t0'])['t1']
            s = 0.0
            s += 3 if re.search(r'[?!]', a['text']) else 0
            s += 2 if a['t0'] - sc['t0'] < 2.5 else (1 if gap_before > .6 else -1)
            s += 1 if len(a['text']) < 70 else 0
            s += 2.5 if re.search(r'[!?]', b['text']) else 0
            s += 2.5 if sc_end - end < 1.5 else (1 if nxt - b['t1'] > .7 else 0)
            s += {1: -4, 2: 2, 3: 2.5}.get(len(sp), 1)
            s += min(6, sum(1 for l in w if l.get('emo') in STRONG) * .5)
            s += min(3, sum(.3 for l in w if '!' in l['text']))
            s += 2 if .55 <= cover <= .9 else (-2 if cover < .45 else 0)
            s -= max(0, ins - 6) * .4
            s += 6 if start + 1 < hook_t < end - 1 else 0
            s += .02 * (55 - abs(48 - d))  # tie-break toward ~48 s
            if not best or s > best['score']:
                best = dict(score=round(s, 2), **{'from': round(start, 3), 'len': round(d, 3)}, first=a['text'], last=b['text'],
                            speakers=sorted(sp), lines=len(w), cover=round(cover, 2), insert_s=round(ins, 1),
                            has_hook_moment=start + 1 < hook_t < end - 1, film_from=round(start + H.get('audio_s', H.get('hook_s', 2.5)), 3))   # audio_s: film start inside the audio source (0 = pre-hook render)
    return best


def meta(ID, ddir, pk, out):
    M = json.load(open(os.path.join(ddir, 'metadata.json'))); H = json.load(open(os.path.join(ddir, 'hook.json')))
    P = json.load(open(pk)); title = M['youtube_title'].split(' | ')[0]
    hook = ' '.join(H.get('text', '').replace('|', ' ').split())
    hook_s = hook[:1] + hook[1:].lower() if hook.isupper() else hook
    yt = f"{hook_s} {title} #shorts"
    if len(yt) > 100: yt = f"{title} #shorts"
    logline = M['description'].split('\n')[0].strip()
    style_tag = {'scifi-toon': '#scifi', 'cel-anime-80s': '#retroanime', 'rubber-hose': '#rubberhose', 'midcentury-toon': '#retrocartoon'}.get(M['style'], '#cartoon')
    tags = ['shorts', 'cartoon', 'animation', 'funny cartoon', 'animated short'] + [t for t in (M['tags'] if isinstance(M['tags'], list) else eval(M['tags']))][:8]
    desc = (f"{logline}\n\n"
            f"▶ Full episode: \"{title}\" — on the channel (Related video below).\n\n"
            f"Original animated series. Animation generated in code; voices are synthetic (text-to-speech).\n\n"
            f"#shorts #cartoon #animation {style_tag}")
    J = dict(id=f"{ID}-S1", film=ID, film_title=title, youtube_title=yt, description=desc, tags=tags,
             clip_from_film_s=P['film_from'], clip_len_s=P['len'], first_line=P['first'], last_line=P['last'],
             hook_text=H.get('text', ''), made_for_kids='No (same as the full episode)', related_video=f"full episode {ID} \"{title}\"",
             altered_or_synthetic=M.get('altered_or_synthetic', ''))
    os.makedirs(out, exist_ok=True)
    json.dump(J, open(os.path.join(out, 'short.json'), 'w'), indent=1, ensure_ascii=False)
    md = (f"# {ID} Short — {title}\n\n## YouTube title\n{yt}\n\n## Description\n```\n{desc}\n```\n\n## Tags\n{', '.join(tags)}\n\n"
          f"## Settings\n- Related video: the full episode \"{title}\"\n- Made for kids: No · Category: Film & Animation · Language: English\n"
          f"- Altered or synthetic content: {M.get('altered_or_synthetic', '')}\n\n"
          f"## Source\n{ID} final.mp4 from {P['film_from']:.2f} s, {P['len']:.1f} s · first line: \"{P['first']}\" · last line: \"{P['last']}\"\n")
    open(os.path.join(out, 'short.md'), 'w').write(md)
    print(json.dumps({'title': yt, 'len': P['len']}, ensure_ascii=False))


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'pick':
        lo = float(a[a.index('--min') + 1]) if '--min' in a else 40.0; hi = float(a[a.index('--max') + 1]) if '--max' in a else 55.0
        until = float(a[a.index('--until') + 1]) if '--until' in a else None
        print(json.dumps(pick(a[1], a[2], lo, hi, until), ensure_ascii=False))
    elif a and a[0] == 'meta':
        meta(*a[1:5])
    else:
        print(__doc__); sys.exit(2)
