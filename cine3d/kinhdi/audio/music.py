"""Kinh dị · NH001–NH010 background music, composed in code (additive / subtractive / formant / modal synthesis).

Every cue is built circularly (events and reverb tails wrap modulo the loop length), so the end of the file flows
into its start. Melodies are generated from seeded rules (scale, chord tones, contour, rhythm cells) — no existing
tune is quoted. NH002 adapts the project's own ACE-Step cue `cine3d/music/cine3d/photoreal.ogg` (MIT model output).
"""
import os
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from dsp import SR, R, n_, db, norm, rms, bp, lp, hp, peak, resonate, white, pink, brown, curve, lfo, saw, square, \
    adsr, env_exp, pan, st, place, wrap, reverb, room, make_ir, impulses, grains, click_kernel, modal, bell, thump, \
    phase_of, softclip, formant_voice, VOWELS, hz, pluck, bowed, reed, brass, breathy, pad, additive, vibrato

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
ASSETS = {}
def asset(i, desc, origin='new', reuse_of=None, title='', fixed_seam=False):
    def deco(fn):
        ASSETS[i] = {'build': fn, 'desc': desc, 'loop': True, 'origin': origin, 'reuse_of': reuse_of, 'title': title, 'fixed_seam': fixed_seam}; return fn
    return deco

class Bus:
    """Stereo circular buffer of L seconds."""
    def __init__(self, L): self.L = L; self.n = n_(L); self.x = np.zeros((self.n, 2))
    def add(self, sig, t, g=1.0, p=0.0): place(self.x, sig, t, g, p, circ=True)
    def verb(self, name, wet, dry=1.0): return reverb(self.x, room(name), wet, dry, circ=True)

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def M(note): return int(round(69 + 12 * np.log2(hz(note) / 440)))

def chord_tones(root, quality):
    iv = {'m': [0, 3, 7], 'M': [0, 4, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'sus4': [0, 5, 7],
          'm9': [0, 3, 7, 10, 14], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14], 'dim': [0, 3, 6], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9]}[quality]
    return [root + i for i in iv]

def voice(tones, lo, hi):
    """Spread chord tones into [lo, hi] (MIDI) — one copy each, closest to the middle."""
    mid = (lo + hi) / 2; out = []
    for t in tones:
        c = [t + 12 * k for k in range(-4, 5) if lo <= t + 12 * k <= hi]
        if c: out.append(min(c, key=lambda v: abs(v - mid)))
    return sorted(set(out))

def gen_melody(r, bars, chords, scale, beats, rhythm_cells, lo, hi, start=None, leap=.25, rest_p=.08, phrase=4):
    """Rule-based melody: per bar pick a rhythm cell (list of durations in beats), first note of the bar on a chord tone,
    others stepwise in the scale (occasional leap), soft range bounds, longer note at phrase ends. Returns [(beat, dur, midi)]."""
    pool = sorted({p + 12 * k for p in scale for k in range(-2, 9) if lo <= p + 12 * k <= hi})
    cur = start if start is not None else pool[len(pool) // 2]; out = []; b0 = 0.0
    for bar in range(bars):
        ct = chords[bar % len(chords)]; end = (bar % phrase) == phrase - 1
        cell = [beats] if (end and r.random() < .6) else rhythm_cells[r.integers(len(rhythm_cells))]
        b = b0
        for k, d in enumerate(cell):
            if k == 0:
                cands = [p for p in pool if (p % 12) in [c % 12 for c in ct]]
                cur = min(cands, key=lambda p: abs(p - cur) + (r.random() * 3))
            else:
                i = pool.index(min(pool, key=lambda p: abs(p - cur)))
                step = int(r.choice([-1, 1])) * (int(r.integers(2, 4)) if r.random() < leap else 1)
                if cur > hi - 3: step = -abs(step)
                if cur < lo + 3: step = abs(step)
                cur = pool[int(np.clip(i + step, 0, len(pool) - 1))]
            if not (k > 0 and r.random() < rest_p): out.append((b, d, cur))
            b += d
        b0 += beats
    return out


# ================================================================== NH001
@asset('NH001', 'Drone chủ đề kênh 96 s vòng lặp, Rê thứ: drone trầm D1/D2/A2 tổng hợp cộng tính với bội âm chuyển động chậm, pad dây tối (Dm – B♭ – Gm – Asus4 – Dm – B♭maj7, 16 s mỗi hợp âm), chuông xa thưa vang dài, nhịp trống trầm rất chậm 8 s/lần.', title='drone chủ đề')
def NH001():
    r = R(201); L = 96.0; n = n_(L); t = np.arange(n) / SR; q = lambda f: round(f * L) / L
    drone = np.zeros((n, 2))
    for f0, g in [(hz('D1'), 1.0), (hz('D2'), .7), (hz('A2'), .45)]:
        for k in range(1, 9):
            a = g / k ** 1.2 * (.5 + .5 * lfo(n, int(r.integers(1, 4)), r.random() * 6))
            ph = 2 * np.pi * q(f0 * k * (1 + .0008 * (k - 1))) * t
            drone[:, 0] += a * np.sin(ph + r.random() * 6); drone[:, 1] += a * np.sin(ph + r.random() * 6)
    drone = lp(drone, 900, 2, circ=True)
    chords = [('D3', 'm'), ('Bb2', 'M'), ('G2', 'm'), ('A2', 'sus4'), ('D3', 'm'), ('Bb2', 'maj7')]
    P = Bus(L)
    for k, (root, qu) in enumerate(chords):
        fs = [mtof(m) for m in voice(chord_tones(M(root), qu), 50, 69)]
        P.add(pad(fs, 22, r, voices=3, detune=9, bright=.22, att=6, rel=6), k * 16 - 3, .9, 0)
    B = Bus(L); tb = 3.0
    while tb < L:
        k = int(tb // 16) % 6; tones = voice(chord_tones(M(chords[k][0]), chords[k][1]), 74, 88)
        f = mtof(int(r.choice(tones))); B.add(bell(f, 7, 2.6, r) * .25, tb, 1, r.uniform(-.7, .7)); tb += r.uniform(5, 11)
    D = Bus(L)
    for k in range(12): D.add(thump(44, 2.5, .5, r, .3) * .5, 1.0 + k * 8, 1, 0)
    out = drone / rms(drone) * .35 + P.verb('hall', .45) / (rms(P.x) + 1e-9) * .3 + B.verb('huge', .8, .4) / (rms(B.x) + 1e-9) * .08 + D.verb('hall', .3) / (rms(D.x) + 1e-9) * .06
    return out


# ================================================================== NH002 (adapted ACE-Step cue)
@asset('NH002', 'Piano thưa u buồn ~61 s vòng lặp: điều chỉnh từ bản ACE-Step “photoreal” có sẵn của dự án (felt piano + cello, La thứ) — hạ 4 cung (chậm 26 %, sang Fa thứ), cắt đuôi fade, lọc tối, reverb hội trường dài, thêm pad trầm Fa rất nhẹ, nối vòng bằng crossfade đẳng công suất rồi reverb vòng tròn.',
       origin='adapted', reuse_of='cine3d/music/cine3d/photoreal.ogg (ACE-Step 1.5, MIT; cue 305 của cues_cine3d.json)', title='piano thưa (từ cue photoreal)')
def NH002():
    r = R(202)
    x, sr = sf.read(os.path.join(REPO, 'cine3d/music/cine3d/photoreal.ogg'), always_2d=True)
    x = x[: int(50.5 * sr)]
    if sr != SR: x = resample_poly(x, SR, sr, axis=0)
    y = resample_poly(x, 63, 50, axis=0)            # play 26 % slower → 4 semitones lower
    y = lp(y, 4200, 2); y = hp(y, 45, 2)
    X = n_(3.0); Lr = len(y) - X; L = Lr / SR
    k = np.linspace(0, np.pi / 2, X)[:, None]
    out = y[:Lr].copy(); out[:X] = y[:X] * np.sin(k) + y[Lr:Lr + X] * np.cos(k)
    out = reverb(out, room('hall'), .45, .85, circ=True)
    # gentle slow levelling (2 s RMS, ratio ~1.7) so a background bed keeps a steady level under narration
    from scipy.ndimage import uniform_filter1d
    e = np.sqrt(uniform_filter1d((out ** 2).mean(1), n_(2.0), mode='wrap')) + 1e-6
    out = out * ((e / np.median(e)) ** -0.42)[:, None]
    n = len(out); t = np.arange(n) / SR; q = lambda f: round(f * L) / L
    drone = sum(np.sin(2 * np.pi * q(hz('F2') * kk) * t + kk) / kk for kk in (1, 2, 3)) * (.6 + .4 * lfo(n, 2))
    return out / rms(out) * .3 + pan(drone, 0) / rms(drone) * .02


# ================================================================== NH003 jazz 1919
@asset('NH003', 'Jazz New Orleans 1919 tự sáng tác 64 s vòng lặp (120 bpm, Si giáng, 2 chorus 16 ô nhịp): kèn trumpet chơi giai điệu sinh theo luật (nốt hợp âm + đi bậc, nhịp nghịch phách), clarinet chạy obbligato móc đơn swing, banjo gảy 4 phách, tuba nhịp 1–3, snare chổi; xử lý kiểu đĩa than cổ (dải 250–4500 Hz, bão hòa nhẹ, tiếng lạo xạo, rè).', title='jazz 1919, kiểu đĩa than')
def NH003():
    r = R(203); bpm = 120; bt = 60 / bpm; bars = 32; L = bars * 4 * bt
    prog = [('Bb', 'M'), ('Bb', 'M'), ('G', '7'), ('G', '7'), ('C', '7'), ('C', '7'), ('F', '7'), ('F', '7'),
            ('Bb', 'M'), ('Bb', '7'), ('Eb', 'M'), ('Eb', 'm'), ('Bb', 'M'), ('G', '7'), ('C', '7'), ('F', '7')]
    chords = [chord_tones(M(c + '3'), q) for c, q in prog]
    sw = lambda b: np.floor(b) + (np.where(b % 1 >= .5, 2 / 3 + (b % 1 - .5) * 2 / 3, (b % 1) * 4 / 3) if np.ndim(b) else ((2 / 3 + (b % 1 - .5) * 2 / 3) if b % 1 >= .5 else (b % 1) * 4 / 3))
    T = lambda beat: float(sw(beat)) * bt
    tuba, banjo, drums, clar, tpt = Bus(L), Bus(L), Bus(L), Bus(L), Bus(L)
    for bar in range(bars):
        ct = chords[bar % 16]; root = ct[0]
        for k, off in enumerate((0, 2)):
            m = (root - 24) if k == 0 else (root - 24 + 7)
            tuba.add(brass(mtof(m), bt * 1.6, r, att=.03, rel=.15) * .8, (bar * 4 + off) * bt, 1, -.1)
        vo = voice(ct, 55, 67)
        for b in range(4):
            acc = 1.0 if b % 2 else .75
            for j, m in enumerate(vo): banjo.add(pluck(mtof(m), .5, r, bright=.9, pos=.12, tau1=.35, partials=18) * acc * .3, (bar * 4 + b) * bt + j * .012, 1, .35)
        for b in range(4):
            if b % 2:
                s = np.concatenate([lp(white(n_(.12), r), 5000) * env_exp(n_(.12), .03) * .7]) + np.sin(2 * np.pi * 190 * np.arange(n_(.12)) / SR) * env_exp(n_(.12), .02) * .4
                drums.add(s, (bar * 4 + b) * bt, 1, .15)
            m = n_(bt * .9); drums.add(bp(white(m, r), 2500, 9000) * np.sin(np.pi * np.arange(m) / m) ** 2 * .08, (bar * 4 + b) * bt, 1, -.2)
    # clarinet obbligato: swung eighths outlining the chords
    scale = [M('Bb3') % 12 + i for i in (0, 2, 4, 5, 7, 9, 10)]
    cur = M('F4')
    for bar in range(bars):
        ct = chords[bar % 16]; tones = sorted({c + 12 * k for c in ct for k in range(0, 4) if M('D4') <= c + 12 * k <= M('F6')})
        for e in range(8):
            if r.random() < (.35 if (bar // 4) % 2 == 0 else .15): continue
            cur = min(tones, key=lambda p: abs(p - cur - int(r.choice([-4, -2, 2, 3, 5]))))
            clar.add(reed(mtof(cur), bt * .55, r, att=.02, rel=.06, kind='clarinet') * .22, T(bar * 4 + e * .5), 1, -.35)
    # trumpet lead
    cells = [[1.5, .5, 2], [1, 1, 1, 1], [.5, 1, .5, 2], [2, 1, 1], [1.5, 1.5, 1], [3, 1]]
    mel = gen_melody(r, bars, chords, scale, 4, cells, M('F4'), M('D5') + 2, start=M('D5'), leap=.3, rest_p=.12)
    for b, d, m in mel:
        tpt.add(brass(mtof(m), max(.18, d * bt * .92), r, att=.035, rel=.1, growl=.06) * .45, T(b), 1, .05)
    band = tuba.x * .9 + banjo.x * .8 + drums.x * .7 + clar.x * 1.0 + tpt.x * 1.2
    band = reverb(band, room('room'), .25, circ=True)
    rec = bp(band, 250, 4500, 2, circ=True); rec = softclip(rec / (np.abs(rec).max() + 1e-9) * 1.6, 1.2)
    n = len(rec); crackle = np.stack([bp(impulses(n, 25, r, 3), 1500, 7000) * 3, bp(impulses(n, 25, r, 3), 1500, 7000) * 3], 1)
    hiss = np.stack([bp(white(n, r), 2000, 8000, 2, True), bp(white(n, r), 2000, 8000, 2, True)], 1) * .015
    rumble = np.stack([lp(brown(n, r), 60, 2, True)] * 2, 1) * .02
    return rec + crackle * .08 + hiss + rumble


# ================================================================== NH004
@asset('NH004', 'Dây trầm điều tra 80 s vòng lặp (96 bpm, Mi thứ): cello ostinato móc đơn căng thẳng (Em – C – Am – B, mỗi hợp âm 2 ô), contrabass ngân nốt gốc, violin tremolo cao ngân căng, trống trầm phách 1–3 và tiếng tích tắc móc đơn làm pulse đều; nửa sau dày hơn.', title='dây điều tra')
def NH004():
    r = R(204); bpm = 96; bt = 60 / bpm; bars = 32; L = bars * 4 * bt
    prog = [('E2', 'm'), ('C2', 'M'), ('A1', 'm'), ('B1', 'M')]
    cel, bas, vln, perc = Bus(L), Bus(L), Bus(L), Bus(L)
    for bar in range(bars):
        root, qu = prog[(bar // 2) % 4]; ct = chord_tones(M(root), qu); r0 = ct[0] + 12
        pat = [0, 0, 7, 0, 12, 0, 7, ct[1] - ct[0] + 12] if bar % 2 == 0 else [0, 0, 7, 0, 10 if qu == 'm' else 11, 7, 3 if qu == 'm' else 4, 7]
        for e, iv in enumerate(pat):
            v = .9 if e % 4 == 0 else .65
            cel.add(bowed(mtof(r0 + iv), bt * .48, r, 'cello', vel=v, att=.015, rel=.08, vib_depth=.002) * v * .5, (bar * 4 + e * .5) * bt, 1, -.3)
        if bar % 2 == 0: bas.add(bowed(mtof(ct[0]), bt * 8.2, r, 'bass', vel=.6, att=.4, rel=.8, vib_depth=.003) * .5, bar * 4 * bt, 1, .0)
        for b in (0, 2): perc.add(thump(52, .7, .16, r, .5) * (.9 if b == 0 else .6), (bar * 4 + b) * bt, 1, 0)
        if bar >= 8:
            for e in range(8):
                m = n_(.05); perc.add(hp(white(m, r), 6000) * env_exp(m, .008) * (.25 if e % 2 else .12), (bar * 4 + e * .5) * bt, 1, .4)
    for k in range(4):
        m0 = [M('B4'), M('C5'), M('E5'), M('D#5')][k]; d = 8 * 4 * bt / 4 * 2
        x = bowed(mtof(m0), 20.5, r, 'violin', vel=.5, att=2.5, rel=2.5, vib_depth=.004)
        tt = np.arange(len(x)) / SR; x *= .6 + .4 * np.abs(np.sin(2 * np.pi * 6.5 * tt))
        vln.add(x * .12, k * 20.0, 1, .35)
    out = cel.x * 1.0 + bas.x * .8 + perc.x * .6
    out = reverb(out, room('hall'), .25, circ=True) + vln.verb('hall', .5) * .9
    return out


# ================================================================== NH005
@asset('NH005', 'Ambient băng giá 80 s vòng lặp (La thứ ngũ cung): pad sine lạnh ở quãng cao (Am(add9) – Fmaj7 – Dm9 – Em7, 20 s mỗi hợp âm) với lớp lấp lánh quãng tám, sáo gió hơi thở chơi các câu ngắn ngũ cung, chuông kim loại mỏng rải rác, gió nhẹ.', title='ambient băng giá')
def NH005():
    r = R(205); L = 80.0; n = n_(L)
    chords = [('A3', 'madd9'), ('F3', 'maj7'), ('D3', 'm9'), ('E3', 'm7')]
    P = Bus(L)
    for k, (root, qu) in enumerate(chords):
        fs = [mtof(m) for m in voice(chord_tones(M(root), qu), 60, 79)]
        P.add(pad(fs, 26, r, voices=2, detune=5, att=7, rel=7, kind='sine') * .9, k * 20 - 3, 1, 0)
        P.add(pad([f * 2 for f in fs[:2]], 26, r, voices=2, detune=4, att=8, rel=8, kind='sine') * .25, k * 20 - 2, 1, .3)
    F = Bus(L); penta = [M('A4'), M('C5'), M('D5'), M('E5'), M('G5'), M('A5')]
    tph = 4.0
    while tph < L - 2:
        cur = int(r.integers(1, 4))
        for j in range(int(r.integers(3, 6))):
            cur = int(np.clip(cur + r.choice([-1, 1, 1, 2, -2]), 0, len(penta) - 1)); d = r.uniform(1.2, 2.6)
            F.add(breathy(mtof(penta[cur]), d, r, att=.35, rel=.7, air=.5) * .3, tph, 1, -.25); tph += d * .9
        tph += r.uniform(5, 9)
    C = Bus(L); tc = 1.0
    while tc < L:
        for j in range(int(r.integers(2, 5))):
            C.add(lp(bell(r.uniform(2400, 5200), 3, .9, r), 8000, 2) * .05, tc + j * r.uniform(.08, .25), 1, r.uniform(-.8, .8))
        tc += r.uniform(3, 8)
    wind = np.stack([bp(pink(n, r), 300, 2500, 2, True) * curve(n, .2, r, .3, 1) for _ in range(2)], 1)
    for k, (root, qu) in enumerate(chords):   # soft low root drone under each chord
        P.add(pad([mtof(M(root) - 12), mtof(M(root))], 26, r, voices=2, detune=3, att=8, rel=8, kind='sine') * .35, k * 20 - 3, 1, 0)
    out = P.verb('huge', .5) / (rms(P.x) + 1e-9) * .3 + F.verb('huge', .6) / (rms(F.x) + 1e-9) * .12 + lp(C.verb('huge', .7), 7000, 4, circ=True) / (rms(C.x) + 1e-9) * .03 + wind / rms(wind) * .03
    return out


# ================================================================== NH006
@asset('NH006', 'Ambient biển 96 s vòng lặp (Rê Dorian): cello hát những câu dài chậm, drone trầm Rê, sóng biển tổng hợp nhẹ ở lớp xa (nhịp ~9 s), chuông phao xa ngân vang, pad nhẹ — cho các vụ trên biển/hải đăng.', title='ambient biển')
def NH006():
    r = R(206); L = 96.0; n = n_(L); t = np.arange(n) / SR; q = lambda f: round(f * L) / L
    drone = sum(np.sin(2 * np.pi * q(hz('D2') * k) * t + k) / k ** 1.3 * (.6 + .4 * lfo(n, k, k)) for k in (1, 2, 3, 4, 5))
    drone = pan(lp(drone, 700, 2, circ=True), 0)
    chords = [('D3', 'm7'), ('G2', 'M'), ('C3', 'add9'), ('A2', 'm7')]
    P = Bus(L)
    for k, (root, qu) in enumerate(chords * 2):
        fs = [mtof(m) for m in voice(chord_tones(M(root), qu), 52, 72)]
        P.add(pad(fs, 16, r, voices=3, detune=6, bright=.15, att=5, rel=5), k * 12 - 2, 1, 0)
    scale = [M('D3') % 12 + i for i in (0, 2, 3, 5, 7, 9, 10)]
    C = Bus(L); tch = [chord_tones(M(c), q_) for c, q_ in chords]
    mel = gen_melody(r, 16, tch * 4, scale, 6, [[3, 3], [4, 2], [2, 2, 2], [6]], M('A2'), M('E4'), start=M('D3'), leap=.2, rest_p=.25, phrase=4)
    bt = L / 96
    for b, d, m in mel:
        C.add(bowed(mtof(m), d * bt * 1.05, r, 'cello', vel=.6, att=.5, rel=.8, vib_depth=.004) * .3, b * bt, 1, -.2)
    W = np.zeros((n, 2)); tw = 1.0
    while tw < L:
        d = r.uniform(5, 8); m = n_(d); e = np.sin(np.pi * np.linspace(0, 1, m)) ** 3
        sw_ = lp(pink(m, r), 300 + 1200 * e.mean(), 2) * e
        place(W, sw_, tw, 1, r.uniform(-.5, .5), circ=True); tw += r.uniform(7, 11)
    W = lp(W, 1800, 2, circ=True)
    B = Bus(L)
    for k in range(6): B.add(bell(hz('F#5'), 9, 3.5, r) * .2, 4 + k * 16 + r.uniform(-1, 1), 1, .6)
    out = (drone / rms(drone) * .25 + P.verb('hall', .4) / (rms(P.x) + 1e-9) * .2 + C.verb('hall', .5) / (rms(C.x) + 1e-9) * .3
           + reverb(W, room('sea'), .4, circ=True) / rms(W) * .1 + B.verb('huge', .8, .3) / (rms(B.x) + 1e-9) * .04)
    return out


# ================================================================== NH007
@asset('NH007', 'Nhạc hộp kiểu cũ 64 s vòng lặp (3/4, La thứ, ~90 bpm): giai điệu tự sáng tác chơi trên răng lược kim loại (tổng hợp cộng tính, mỗi răng lệch ±20 cent), bè đệm hợp âm rải, cao độ trôi rất nhẹ như lò xo yếu dần; ở cuối chậm lại rồi tiếng lên dây cót lách cách nối về đầu.', title='nhạc hộp cũ', fixed_seam=True)
def NH007():
    r = R(207); bpm = 90; bt = 60 / bpm; bars = 28; T0 = .3; Lmus = bars * 3 * bt; L = 64.0
    prog = [('A3', 'm'), ('E3', 'M'), ('A3', 'm'), ('D3', 'm'), ('F3', 'M'), ('E3', 'M'), ('A3', 'm'), ('E3', '7')]
    chords = [chord_tones(M(c), q) for c, q in prog]
    scale = [M('A3') % 12 + i for i in (0, 2, 3, 5, 7, 8, 11)]
    cells = [[1, 1, 1], [2, 1], [1.5, .5, 1], [1, 2], [3]]
    mel = gen_melody(r, bars, chords, scale, 3, cells, M('E5'), M('E6'), start=M('A5'), leap=.25, rest_p=.05)
    tune = {m: r.uniform(-20, 20) for m in range(40, 100)}
    def tine(m, v):
        f = mtof(m) * 2 ** (tune[m] / 1200)
        return additive(f, 2.2, [(1, 1, .9), (2.76, .35, .25), (5.4, .15, .08), (8.9, .06, .04)], env_exp(n_(2.2), 2.0, .001), r=r) * v
    # time warp: last 3 bars slow down (ritardando)
    def tw(beat):
        b0 = (bars - 3) * 3
        if beat <= b0: return T0 + beat * bt
        x = beat - b0; return T0 + b0 * bt + bt * (x + .08 * x * x)
    B = Bus(L)
    for b, d, m in mel: B.add(tine(m, .5), tw(b), 1, r.uniform(-.2, .2))
    for bar in range(bars):
        ct = chords[bar % 8]; lo = voice(ct, M('A3'), M('A4'))
        B.add(tine(ct[0] + 12 if ct[0] + 12 >= M('A3') else ct[0] + 24, .3), tw(bar * 3), 1, -.3)
        for j, m in enumerate(lo[:2]): B.add(tine(m, .18), tw(bar * 3 + 1 + j), 1, .3)
    end = tw(bars * 3) + 1.0
    # winding ratchet clicks between end of tune and loop start
    k = 0; tc = end
    while tc < L + T0 - .08:   # wraps into the first .3 s, right before the tune restarts
        m = n_(.02); s = hp(r.standard_normal(m), 2500) * env_exp(m, .002) * .5
        if not (L - .12 < tc < L + .06): B.add(s, tc, 1, .1)   # keep the exact seam between two clicks
        tc += .11 + .02 * r.random(); k += 1
    # continuous soft rasp of the winding key under the clicks (also bridges the seam)
    dw = L + T0 - end; m = n_(dw); e = np.minimum(1, np.arange(m) / n_(.4)) * np.minimum(1, (m - np.arange(m)) / n_(.12))
    B.add(bp(r.standard_normal(m), 1200, 4500, 2) * e * .1 * (1 + .1 * np.sin(2 * np.pi * 9 * np.arange(m) / SR)), end, 1, .1)
    # slight pitch drift / wobble on the whole thing (spring)
    x = B.x; n = len(x); tt = np.arange(n) / SR
    wob = 1 + .002 * np.sin(2 * np.pi * (1 / L) * 3 * tt)
    idx = np.cumsum(wob); idx = idx / idx[-1] * (n - 1)
    x = np.stack([np.interp(idx, np.arange(n), x[:, c]) for c in range(2)], 1)
    x = reverb(x, room('small'), .25, circ=True)
    hissn = np.stack([lp(white(n, r), 6000, 2, True) for _ in range(2)], 1) * .004
    return x + hissn


# ================================================================== NH008
@asset('NH008', 'Synth thập niên 80 77 s vòng lặp (100 bpm, La thứ, Am – F – Dm – E): arpeggio móc kép qua lọc cộng hưởng mở/đóng chậm, bass vuông móc đơn, pad saw lệch tông, trống tối giản (kick, snare nửa nhịp có reverb cổng, hi-hat khẽ) — tông điều tra lạnh, nhịp đều.', title='synth 80s')
def NH008():
    r = R(208); bpm = 100; bt = 60 / bpm; bars = 32; L = bars * 4 * bt; n = n_(L)
    prog = [('A2', 'm'), ('F2', 'M'), ('D2', 'm'), ('E2', 'M')]
    arp, bass, padb, drm = Bus(L), Bus(L), Bus(L), Bus(L)
    cut = curve(n, .05, r, 0, 1) * .5 + .5 * (.5 + .5 * lfo(n, 4))
    for bar in range(bars):
        root, qu = prog[(bar // 2) % 4]; ct = chord_tones(M(root), qu)
        vo = voice(ct, M('A3'), M('A5')); pat = [vo[i % len(vo)] for i in (0, 1, 2, 1, 0, 2, 1, 2)] * 2
        for s16, m in enumerate(pat):
            t0 = (bar * 4 + s16 * .25) * bt; nn = n_(bt * .24)
            x = saw(np.full(nn, mtof(m + 12 * (s16 % 8 == 7))), nn) * env_exp(nn, .07)
            c = cut[min(n - 1, n_(t0))]; x = lp(x, 500 + 4500 * c, 2) + .3 * bp(x, 800 + 3000 * c, 1300 + 4000 * c, 2)
            arp.add(x * .22, t0, 1, .4 * np.sin(s16 * .9))
        for e in range(8):
            nn = n_(bt * .45); f = mtof(ct[0] - 12 + (12 if e % 4 == 3 else 0))
            bass.add(lp(square(np.full(nn, f), nn, .5), 700, 2) * adsr(nn, .005, .1, .7, .05) * .35, (bar * 4 + e * .5) * bt, 1, 0)
        if bar % 2 == 0:
            fs = [mtof(m) for m in voice(ct, M('E3'), M('C5'))]
            padb.add(pad(fs, 8 * bt + 1.5, r, voices=3, detune=12, bright=.3, att=.8, rel=1.2), bar * 4 * bt, 1, 0)
        for b in (0, 2):
            nn = n_(.4); tt = np.arange(nn) / SR; f = 50 + 90 * np.exp(-tt / .03)
            drm.add(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(nn, .18) * .8, (bar * 4 + b) * bt, 1, 0)
        if bar % 2 == 1:
            nn = n_(.35); s = (bp(white(nn, r), 900, 6000) * env_exp(nn, .06) + np.sin(2 * np.pi * 185 * np.arange(nn) / SR) * env_exp(nn, .04) * .6)
            drm.add(s * .55, (bar * 4 + 2) * bt, 1, .05)
        for e in range(8):
            nn = n_(.05); drm.add(hp(white(nn, r), 7000) * env_exp(nn, .012) * (.12 if e % 2 else .06), (bar * 4 + e * .5) * bt, 1, -.3)
    gated = reverb(drm.x, room('plate'), .35, circ=True)
    out = arp.x * 1.0 + bass.x * .9 + padb.x * .7 + gated * .8
    out = reverb(out, room('hall'), .18, circ=True)
    return out


# ================================================================== NH009
@asset('NH009', 'Nhạc thời Victoria 80 s vòng lặp (3/4, 72 bpm, Son thứ, Gm – Cm – D7 – Gm – E♭ – Cm – D – D7): đàn harmonium hơi thở ống bễ phồng/xẹp theo ô nhịp, violin chơi giai điệu tự sáng tác buồn, bass cello pizzicato nhẹ; xử lý thu âm cũ nhẹ (dải hẹp, rè, lạo xạo thưa).', title='harmonium Victoria')
def NH009():
    r = R(209); bpm = 72; bt = 60 / bpm; bars = 32; L = bars * 3 * bt
    prog = [('G3', 'm'), ('C3', 'm'), ('D3', '7'), ('G3', 'm'), ('Eb3', 'M'), ('C3', 'm'), ('D3', 'M'), ('D3', '7')]
    chords = [chord_tones(M(c), q) for c, q in prog]
    H, V, Bp = Bus(L), Bus(L), Bus(L)
    for bar in range(bars):
        ct = chords[bar % 8]; fs = [mtof(m) for m in voice(ct, M('G3'), M('D5'))]
        d = 3 * bt + .4
        h = sum(reed(f, d, r, att=.35, rel=.4, kind='harmonium') for f in fs) / len(fs)
        tt = np.arange(len(h)) / SR; h *= .75 + .25 * np.sin(np.pi * np.clip(tt / d, 0, 1))
        H.add(h * .5, bar * 3 * bt, 1, -.15)
        Bp.add(pluck(mtof(ct[0] - 12), 1.4, r, bright=.3, pos=.3, tau1=.6) * .5, bar * 3 * bt, 1, .1)
        if bar % 2: Bp.add(pluck(mtof(ct[0] - 5), 1.0, r, bright=.3, pos=.3, tau1=.5) * .3, (bar * 3 + 2) * bt, 1, .1)
    scale = [M('G3') % 12 + i for i in (0, 2, 3, 5, 7, 8, 9, 10, 11)]
    cells = [[2, 1], [1, 1, 1], [3], [1.5, .5, 1], [1, 2]]
    mel = gen_melody(r, bars, chords, scale, 3, cells, M('D4'), M('G5'), start=M('Bb4'), leap=.2, rest_p=.06)
    for b, d, m in mel:
        V.add(bowed(mtof(m), d * bt * 1.02 + .1, r, 'violin', vel=.55, att=.12, rel=.25, vib_depth=.005) * .28, b * bt, 1, .25)
    out = H.x + V.x * 1.2 + Bp.x * .45
    out = reverb(out, room('room'), .3, circ=True)
    out = bp(out, 120, 6500, 2, circ=True)
    n = len(out)
    crack = np.stack([bp(impulses(n, 6, r, 3), 1500, 6000) for _ in range(2)], 1) * .15
    hiss = np.stack([bp(white(n, r), 2000, 7000, 2, True) for _ in range(2)], 1) * .004
    return out / (np.abs(out).max() + 1e-9) + crack + hiss


# ================================================================== NH010
@asset('NH010', 'Ambient Bắc Âu 96 s vòng lặp (Mi Aeolian): pad sine/tam giác tối giản đổi hợp âm rất chậm (Em – Cmaj7 – Am(add9) – Bm7, 24 s mỗi hợp âm), giọng hát vocalise xa không lời (nguyên âm “a/o” tổng hợp formant, vibrato) chìm trong reverb rất lớn, gió lạnh nhẹ — cho núi tuyết, rừng phương Bắc.', title='ambient Bắc Âu')
def NH010():
    r = R(210); L = 96.0; n = n_(L)
    chords = [('E3', 'm'), ('C3', 'maj7'), ('A2', 'madd9'), ('B2', 'm7')]
    P = Bus(L)
    for k, (root, qu) in enumerate(chords):
        fs = [mtof(m) for m in voice(chord_tones(M(root), qu), 48, 72)]
        P.add(pad(fs, 30, r, voices=2, detune=4, att=8, rel=8, kind='sine'), k * 24 - 3, 1, 0)
        P.add(pad([mtof(M(root) - 12)], 30, r, voices=1, att=8, rel=8, kind='sine') * .25, k * 24 - 3, 1, 0)
    Vb = Bus(L); scale = [M('E4') + i for i in (0, 2, 3, 5, 7, 8, 10, 12)]
    tv = 6.0; cur = 4
    while tv < L - 4:
        for j in range(int(r.integers(2, 4))):
            cur = int(np.clip(cur + r.choice([-2, -1, 1, 2]), 0, len(scale) - 1)); d = r.uniform(2.5, 4.5)
            f0 = vibrato(n_(d), mtof(scale[cur]), .006, 5.0, delay=.5, r=r)
            v = formant_voice(f0, len(f0), VOWELS[str(r.choice(['a', 'o']))], r, breath=.1)
            v = v / (rms(v) + 1e-9) * adsr(len(v), .8, .3, .85, 1.2)
            Vb.add(v * .05, tv, 1, r.uniform(-.4, .4)); tv += d * .95
        tv += r.uniform(6, 10)
    wind = np.stack([bp(pink(n, r), 400, 3000, 2, True) * curve(n, .15, r, .45, .8) for _ in range(2)], 1)
    out = P.verb('huge', .45) / (rms(P.x) + 1e-9) * .3 + Vb.verb('huge', .85, .25) / (rms(Vb.x) + 1e-9) * .16 + wind / rms(wind) * .025
    return out
