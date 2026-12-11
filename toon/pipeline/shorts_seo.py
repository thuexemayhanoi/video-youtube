#!/usr/bin/env python3
"""Shorts SEO pack + closed captions for one finished Short (does not touch short.json / short.md).

  shorts_seo.py <ID> [--channel NAME] [--handle @HANDLE] [--schedule TEXT]
     reads  $SHORTS/out/<ID>/{short.json,pick.json}, $SHORTS/work/<ID>/page/timeline.json, $DELIVER/<ID>/metadata.json
     writes $SHORTS/out/<ID>/{captions.en.srt, short_seo.json, short_seo.md}
  shorts_seo.py index            -> $SHORTS/SHORTS_SEO.md + SHORTS_SEO.csv (all Shorts that have short_seo.json)

Captions: dialogue lines inside the clip window, times = line time - pick.from (the Short starts at timeline time `from`),
clipped to the clip, max 2 lines x 42 chars per cue.
"""
import argparse, csv, glob, json, os, re, textwrap

SH = os.environ.get('SHORTS', '/root/toon/shorts'); DL = os.environ.get('DELIVER', '/root/toon/deliver')
STYLE_TAGS = {'scifi-toon': ['sci-fi cartoon', 'robot cartoon'], 'cozy-hand': ['cozy cartoon', 'storybook animation'],
              'midcentury-toon': ['retro cartoon', 'mid century animation'], 'cel-anime-80s': ['80s anime', 'retro anime'],
              'rubber-hose': ['rubber hose cartoon', '1930s cartoon'], 'motion-comic': ['motion comic', 'comic animation']}


def ts(s):
    s = max(0.0, s); h, r = divmod(int(round(s * 1000)), 3600000); m, r = divmod(r, 60000); x, ms = divmod(r, 1000)
    return f"{h:02}:{m:02}:{x:02},{ms:03}"


def cues(text, a, b, width=42):
    """Split a line into cues of <= 2 x width chars, time shared by character count."""
    text = ' '.join(text.split()); n = max(1, -(-len(text) // width))        # balanced wrap: no orphan words
    w = width
    for w in range(-(-len(text) // n), width + 1):
        if len(textwrap.wrap(text, w)) <= n: break
    lines = textwrap.wrap(text, w) or ['']
    groups = [lines[i:i + 2] for i in range(0, len(lines), 2)]
    tot = sum(len(' '.join(g)) for g in groups) or 1; out = []; t = a
    for g in groups:
        d = (b - a) * len(' '.join(g)) / tot; out.append((t, t + d, '\n'.join(g))); t += d
    return out


def srt(tl, pk):
    lo, ln = pk['from'], pk['len']; n = 0; out = []
    for L in tl['lines']:
        a, b = L['t0'] - lo, L['t1'] - lo
        if b <= 0.05 or a >= ln - 0.05: continue
        for x, y, tx in cues(L['text'], max(a, 0), min(b, ln)):
            n += 1; out.append(f"{n}\n{ts(x)} --> {ts(y)}\n{tx}\n")
    return '\n'.join(out), n


def seo(ID, channel, handle, schedule):
    o = os.path.join(SH, 'out', ID); S = json.load(open(os.path.join(o, 'short.json'))); pk = json.load(open(os.path.join(o, 'pick.json')))
    tl = json.load(open(os.path.join(SH, 'work', ID, 'page', 'timeline.json'))); M = json.load(open(os.path.join(DL, ID, 'metadata.json')))
    style = tl.get('style', ''); film = S['film_title']; hook = S['youtube_title'].split(film)[0].strip() if film in S['youtube_title'] else ''
    ftags = M['tags'] if isinstance(M['tags'], list) else []
    fhash = [h for h in (M.get('hashtags') or []) if isinstance(h, str)][:2]

    title = S['youtube_title']
    if 'Funny Cartoon' not in title and len(title) + len(' | Funny Cartoon') <= 100:
        title = title.replace(' #shorts', ' | Funny Cartoon #shorts')
    logline = M['description'].split('\n')[0].strip()
    hashtags = ['#shorts', '#cartoon', '#animation', '#funnycartoon'] + [h for h in fhash if h.lower() not in ('#animation', '#cartoon')]
    desc = (f"{hook + ' ' if hook else ''}{logline}\n\n"
            f"▶ Watch the full episode \"{film}\" — tap the related video above, or find it on the channel.\n"
            f"🔔 Subscribe to {channel} ({handle}) — {schedule}\n\n"
            f"{channel} makes original comedy cartoons: every character, line and gag is written for this channel. "
            f"Animation is generated in code; voices are synthetic (text-to-speech).\n\n" + ' '.join(hashtags))
    tags, seen = [], set()
    for t in (['shorts', 'cartoon', 'animation', 'funny cartoon', 'cartoon shorts', 'animated short', 'funny animation']
              + STYLE_TAGS.get(style, []) + ftags[:8] + [channel.split(' –')[0].split(' -')[0], handle.lstrip('@')]):
        k = t.lower().strip()
        if k and k not in seen and sum(len(x) + 1 for x in tags) + len(t) <= 480: seen.add(k); tags.append(t)
    pin = (f"😂 Which line got you? Full episode \"{film}\" is on the channel — "
           f"subscribe {handle} so you don't miss tomorrow's cartoon! 🔔")
    body, n = srt(tl, pk)
    open(os.path.join(o, 'captions.en.srt'), 'w').write(body)
    J = dict(id=S['id'], film=ID, film_title=film, style=style, youtube_title=title, description=desc, tags=tags,
             hashtags=hashtags, pinned_comment=pin, captions='captions.en.srt', caption_cues=n, clip_len_s=pk['len'],
             related_video=f'Full episode "{film}"', made_for_kids='No', category='Film & Animation', language='English',
             altered_or_synthetic=S.get('altered_or_synthetic', ''))
    json.dump(J, open(os.path.join(o, 'short_seo.json'), 'w'), indent=1, ensure_ascii=False)
    md = (f"# {S['id']} — {film}\n\n**Title** ({len(title)}/100)\n```\n{title}\n```\n**Description**\n```\n{desc}\n```\n"
          f"**Tags** ({sum(len(t) + 1 for t in tags)}/500)\n```\n{', '.join(tags)}\n```\n**Pinned comment**\n```\n{pin}\n```\n"
          f"**Upload settings**: Related video = full episode \"{film}\" · Made for kids = No · Category = Film & Animation · "
          f"Language = English · Subtitles = upload `captions.en.srt` (English, {n} cues) · "
          f"Altered/synthetic: {S.get('altered_or_synthetic', '')}\n")
    open(os.path.join(o, 'short_seo.md'), 'w').write(md)
    print(f"{ID}: title {len(title)} ch, {len(tags)} tags, {n} caption cues")


def index():
    rows = [json.load(open(p)) for p in sorted(glob.glob(os.path.join(SH, 'out', '*', 'short_seo.json')))]
    with open(os.path.join(SH, 'SHORTS_SEO.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['id', 'film', 'title', 'description', 'tags', 'pinned_comment', 'captions', 'len_s'])
        for r in rows: w.writerow([r['id'], r['film_title'], r['youtube_title'], r['description'], ', '.join(r['tags']), r['pinned_comment'], r['captions'], f"{r['clip_len_s']:.1f}"])
    md = '\n---\n\n'.join(open(os.path.join(SH, 'out', r['film'], 'short_seo.md')).read() for r in rows)
    open(os.path.join(SH, 'SHORTS_SEO.md'), 'w').write(md); print(f"index: {len(rows)} Shorts")


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('--channel', default='WonderToon – Animation Studio')
    ap.add_argument('--handle', default='@ToonStudioWonder'); ap.add_argument('--schedule', default='a new full cartoon episode every day.')
    a = ap.parse_args()
    index() if a.id == 'index' else seo(a.id, a.channel, a.handle, a.schedule)
