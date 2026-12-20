"""Kinh dị · AT001–AT035 procedural sound effects (one function per ID, seeded, offline).

Each builder returns a stereo float array at 48 kHz. Ambiences are built circularly (see dsp.py) so the
file loops seamlessly; one-shots start and end on a quiet room tone. Mastering, encoding, measuring and
the registry are handled by render.py. No samples, no recordings, nothing downloaded.
"""
import numpy as np
from dsp import *  # noqa: F401,F403
from dsp import SR, R, n_, t_, db, norm, rms, bp, lp, hp, peak, resonate, white, pink, brown, shaped, curve, lfo, saw, square, sine, \
    adsr, env_exp, fade, pan, st, place, wrap, width, reverb, room, make_ir, distance, impulses, grains, click_kernel, ping_kernel, \
    modal, bell, thump, stick_slip, walla, phase_of, softclip, formant_voice, VOWELS, filt, sos_lp

ASSETS = {}
def asset(i, desc, loop=True, origin='new', reuse_of=None, title=''):
    def deco(fn):
        ASSETS[i] = {'build': fn, 'desc': desc, 'loop': loop, 'origin': origin, 'reuse_of': reuse_of, 'title': title}; return fn
    return deco

TOOLS = 'cine3d/tools/audio.py'


# ------------------------------------------------------------------ shared beds
def wind_bed(L, r, lo=90, hi=900, gust_rate=.35, howl=None, depth=.75, circ=True):
    """Stereo wind: two decorrelated brown/pink bands whose level follows slow gusts, plus optional howl
    (narrow noise band, centre frequency following the gusts)."""
    n = n_(L); g = curve(n, gust_rate, r, 1 - depth, 1.0) ** 2.2
    out = np.zeros((n, 2))
    for ch in range(2):
        b = brown(n, r) * .7 + pink(n, r) * .3
        lowb = bp(b, lo, hi, 2, circ); hib = bp(pink(n, r), hi, hi * 4, 2, circ) * .25
        gg = np.roll(g, int(ch * .35 * SR))   # gust arrives a little later on one side
        out[:, ch] = lowb * (.2 + .8 * gg) + hib * gg ** 2.5
    if howl:
        f0, f1, amt = howl; fc = f0 + (f1 - f0) * g
        I = lp(white(n, r), 18, 2, circ); Q = lp(white(n, r), 18, 2, circ); ph = phase_of(fc, n)
        h = (I * np.cos(ph) + Q * np.sin(ph)); h = h / (rms(h) + 1e-9) * rms(out) * amt * g ** 1.5
        out += pan(h, .25) * .7 + pan(np.roll(h, n_(.02)), -.4) * .3
    return out

def room_tone(n, r, level=.02, lo=60, hi=900):
    """Quiet stereo room tone so one-shots never drop to digital silence."""
    return st(bp(white(n, r), lo, hi), bp(white(n, r), lo, hi)) * level

def floor(buf, r, rel_db=-30, lo=60, hi=900, circ=True):
    """Add a room tone rel_db below the programme's RMS (keeps quiet gaps above the −60 dB 'silence' line)."""
    n = len(buf); t = st(bp(pink(n, r), lo, hi, 2, circ), bp(pink(n, r), lo, hi, 2, circ)); t /= rms(t) + 1e-12
    return buf + t * rms(buf) * db(rel_db)

def mix(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs: out[:len(x)] += x
    return out


# ================================================================== AT001–AT020
@asset('AT001', 'Gió núi gào 20 s vòng lặp liền mạch: hai lớp gió trầm 90–900 Hz (brown/pink lọc band-pass) lệch pha trái/phải, cơn giật chậm, lớp hú cộng hưởng hẹp trượt 230–520 Hz theo cơn gió, lớp xa vang thung lũng.',
       origin='adapted', reuse_of=f"{TOOLS} lib('wind') (bed band-pass + swell) — mở rộng: stereo, cơn giật ngẫu nhiên, lớp hú, reverb thung lũng", title='gió núi, gust + hú')
def AT001():
    r = R(101); L = 20.0
    near = wind_bed(L, r, 110, 1000, .3, howl=(230, 520, .9), depth=.92)
    far = wind_bed(L, r, 60, 500, .2, depth=.5) * .6
    far = reverb(far, room('valley'), wet=.7, dry=.3, circ=True)
    return near + far

@asset('AT002', 'Bão tuyết rít 20 s vòng lặp: gió cao 400–3500 Hz điều biến mạnh, tiếng rít hẹp 900–1800 Hz, lớp hạt tuyết quất (hạt noise cao tần dày theo cơn), nền gió trầm xa.',
       origin='adapted', reuse_of=f"{TOOLS} lib('wind') — thêm lớp rít và hạt tuyết", title='bão tuyết')
def AT002():
    r = R(102); L = 20.0; n = n_(L)
    w = wind_bed(L, r, 400, 3500, .6, howl=(900, 1800, 1.1), depth=.85)
    low = wind_bed(L, r, 70, 400, .25, depth=.5) * .7
    g = curve(n, .6, r, .1, 1) ** 2
    kern = [click_kernel(r, 3000, 12000, .003), click_kernel(r, 2000, 8000, .005)]
    gr = np.stack([grains(n, 900, r, kern) * g, grains(n, 900, r, kern) * np.roll(g, 9000)], 1)
    gr = gr / (rms(gr) + 1e-9) * rms(w) * .45
    return reverb(w + low + gr, room('valley'), .25, circ=True)

@asset('AT003', 'Bước chân trên tuyết 12 s vòng lặp (20 bước, nhịp 0,6 s): mỗi bước là chùm hạt lạo xạo bị nén (nhiều xung nhỏ lọc 600–6000 Hz trong ~0,25 s) + tiếng thịch trầm, trái/phải xen kẽ, nền gió nhẹ xa.',
       origin='adapted', reuse_of="Lemo-Opuscar sfx.step (xung noise lọc) qua cine3d/tools/audio.py — làm lại thành bước tuyết dạng hạt", title='bước tuyết')
def AT003():
    r = R(103); L = 12.0; n = n_(L); buf = np.zeros((n, 2))
    for k in range(20):
        t0 = k * .6 + r.uniform(-.03, .03); d = .32; m = n_(d)
        env = np.minimum(1, np.arange(m) / n_(.03)) * np.exp(-np.arange(m) / n_(.09))
        imp = impulses(m, 2200, r, 2.5) * env
        crunch = bp(imp, 600, 6000) * 1.5 + bp(imp, 1500, 3500)
        body = lp(white(m, r), 250) * env * .5 + thump(70, d, .05, r) * .4
        s = crunch / (np.abs(crunch).max() + 1e-9) + body * .6
        place(buf, s * r.uniform(.75, 1), t0, 1, (-.25 if k % 2 else .25) + r.uniform(-.05, .05), circ=True)
    buf = reverb(buf, room('outdoor'), .15, circ=True)
    return buf + wind_bed(L, r, 120, 700, .25, depth=.5) * .08

@asset('AT004', 'Sàn gỗ kẽo kẹt 14 s vòng lặp: bước chân chậm trên ván gỗ (thịch 90–130 Hz + tiếng gõ ván) và tiếng cót két kéo dài do ma sát (chuỗi xung stick-slip 40–140 Hz qua cộng hưởng thân ván), phòng gỗ nhỏ.',
       origin='adapted', reuse_of="Lemo-Opuscar sfx.creak/thump qua cine3d/tools/audio.py lib('step_wood') — creak dài stick-slip, cộng hưởng ván", title='sàn gỗ')
def AT004():
    r = R(104); L = 14.0; n = n_(L); buf = np.zeros((n, 2))
    steps = [.6, 1.95, 3.4, 4.9, 7.2, 8.6, 10.1, 11.7]
    for k, t0 in enumerate(steps):
        p = -.3 + .6 * k / len(steps)
        place(buf, thump(r.uniform(85, 130), .4, .06, r, .6) * .9, t0, 1, p, circ=True)
        knock = modal([310, 720, 1350], [1, .5, .3], [.03, .02, .012], .12, r) * .5
        place(buf, knock, t0 + .01, 1, p, circ=True)
        if r.random() < .75:
            d = r.uniform(.5, 1.3); m = n_(d)
            f = np.linspace(r.uniform(90, 140), r.uniform(40, 70), m) * (1 + .3 * np.sin(np.linspace(0, r.uniform(2, 6), m)))
            c = stick_slip(d, f, r, .08, body=((380, 9, 1.), (820, 11, .7), (1650, 13, .45), (2900, 15, .2)), sharp=.45)
            c *= np.sin(np.linspace(0, np.pi, m)) ** .7
            place(buf, c / (np.abs(c).max() + 1e-9) * .55, t0 + .08, 1, p + .1, circ=True)
    buf = reverb(buf, room('wood'), .35, circ=True)
    return floor(buf, r, -28)

@asset('AT005', 'Sóng vỗ bờ 18 s vòng lặp (2 con sóng): sóng dâng trầm, đổ vỡ băng rộng, bọt sủi xì xào rút dần (hạt cao tần) quét trái–phải, nền sóng xa liên tục.',
       origin='adapted', reuse_of=f"{TOOLS} lib('waves') (bed + swell) — tách thành chu kỳ dâng/đổ/rút, bọt dạng hạt, stereo", title='sóng biển')
def AT005():
    r = R(105); L = 18.0; n = n_(L); buf = np.zeros((n, 2))
    for k, t0 in enumerate([.4, 9.2]):
        d = 9.5; m = n_(d); t = np.arange(m) / SR
        swell = lp(brown(m, r), 300) * np.clip(t / 2.2, 0, 1) ** 2 * np.exp(-np.clip(t - 2.2, 0, None) / 1.2)
        brk = bp(pink(m, r), 150, 6000) * np.exp(-np.clip(t - 2.3, 0, None) / .7) * (t > 2.2) * np.clip((t - 2.2) / .08, 0, 1)
        fizz_env = np.clip((t - 2.5) / .3, 0, 1) * np.exp(-np.clip(t - 2.8, 0, None) / 1.3) * np.clip((d - t) / 1.5, 0, 1)
        fizz = grains(m, 1800, r, [click_kernel(r, r.uniform(1500, 3500), r.uniform(7000, 12000), r.uniform(.002, .005)) for _ in range(8)]) * fizz_env
        wash = hp(pink(m, r), 1200) * fizz_env * .6
        y = (swell * .8 + brk * 1.0 + (fizz / (rms(fizz) + 1e-9) * .25 + wash * .4)) * np.clip((d - t) / 1.0, 0, 1)
        pp = np.linspace(-.5 if k else .5, .5 if k else -.5, m)
        s = np.stack([y * np.cos((pp + 1) * np.pi / 4), y * np.sin((pp + 1) * np.pi / 4)], 1) * 1.41
        place(buf, s, t0, 1, circ=True)
    surf = np.stack([bp(brown(n, r), 80, 1200, 2, True), bp(brown(n, r), 80, 1200, 2, True)], 1) * (.55 + .45 * lfo(n, 4))[:, None]
    buf = buf / (rms(buf) + 1e-9) + surf / (rms(surf) + 1e-9) * .35
    return reverb(buf, room('sea'), .25, circ=True)

@asset('AT006', 'Thân tàu gỗ & sóng mạn 18 s vòng lặp: nước vỗ mạn trầm (xung noise 80–700 Hz + cộng hưởng thân tàu ~110 Hz), gỗ thân tàu rên khẽ (stick-slip tần số thấp qua formant gỗ), dây thừng kẽo kẹt, khoang gỗ vang ngắn.',
       origin='adapted', reuse_of="Lemo-Opuscar sfx.creak (qua cine3d/tools/audio.py) — creak trầm dài, cộng hưởng khoang tàu", title='tàu gỗ')
def AT006():
    r = R(106); L = 18.0; n = n_(L); buf = np.zeros((n, 2))
    t0 = .2
    while t0 < L:
        d = 1.2; m = n_(d); t = np.arange(m) / SR
        s = bp(brown(m, r), 80, 700) * np.clip(t / .05, 0, 1) * np.exp(-t / .25)
        s += resonate(s, [(110, 6, .6), (240, 8, .3)])
        place(buf, s / (np.abs(s).max() + 1e-9) * r.uniform(.5, 1), t0, 1, r.uniform(-.6, .6), circ=True); t0 += r.uniform(.9, 2.2)
    for t0 in [1.5, 6.8, 12.4, 15.9]:
        d = r.uniform(1.4, 2.6); m = n_(d)
        f = np.linspace(r.uniform(35, 55), r.uniform(25, 40), m) * (1 + .25 * np.sin(np.linspace(0, 5, m)))
        c = stick_slip(d, f, r, .35, body=((160, 4, 1.), (330, 5, .8), (620, 6, .5), (1100, 8, .25)), sharp=.5)
        c *= np.sin(np.linspace(0, np.pi, m)); place(buf, c / (np.abs(c).max() + 1e-9) * .5, t0, 1, r.uniform(-.4, .4), circ=True)
    for t0 in [3.9, 10.2]:
        d = .8; m = n_(d); c = stick_slip(d, np.linspace(160, 90, m), r, .2, body=((900, 8, 1.), (1800, 10, .6), (3200, 12, .3)))
        place(buf, c * np.sin(np.linspace(0, np.pi, m)) / (np.abs(c).max() + 1e-9) * .3, t0, 1, .6, circ=True)
    hull = np.stack([lp(brown(n, r), 200, 2, True), lp(brown(n, r), 200, 2, True)], 1) * .25 * (.6 + .4 * lfo(n, 3))[:, None]
    return reverb(buf + hull, room('wood'), .4, circ=True)

@asset('AT007', 'Buồm phần phật 16 s vòng lặp: vải buồm đập gió (noise 150–2500 Hz điều biến biên độ 7–14 Hz theo cơn), tiếng phựt lớn khi buồm căng, dây thừng rung ù trầm, nền gió biển.', title='buồm & dây')
def AT007():
    r = R(107); L = 16.0; n = n_(L); t = np.arange(n) / SR
    gust = curve(n, .5, r, .15, 1) ** 1.5
    rate = 7 + 7 * gust; ph = np.cumsum(rate / SR) * 2 * np.pi
    flap = (np.abs(np.sin(ph)) ** 8) * gust ** 1.5
    cloth = bp(pink(n, r), 150, 2500, 2, True) * (.03 + 1.6 * flap)
    cloth2 = bp(pink(n, r), 300, 4000, 2, True) * (.02 + 1.6 * np.roll(flap, 700)) * .6
    buf = st(cloth * .8 + cloth2 * .4, cloth * .5 + cloth2 * .8)
    for t0 in [2.1, 7.6, 12.9]:
        m = n_(.35); s = lp(white(m, r), 1800) * env_exp(m, .04) + thump(55, .35, .06, r) * .8
        place(buf, s * 2.2, t0, 1, r.uniform(-.3, .3), circ=True)
    rope = np.zeros(n)
    for f in (96.0, 143.0):
        k = round(f * L) / L; rope += np.sin(2 * np.pi * k * t) * (lp(white(n, r), 6, 2, True) * 3 + .4)
    rope = rope * gust * .07
    buf += pan(rope, -.2)
    buf += wind_bed(L, r, 120, 1200, .4, depth=.6) * .35
    return reverb(buf, room('sea'), .18, circ=True)

def tick(r, hi=True):
    m = n_(.25); x = np.zeros(m); nz = n_(.004)
    x[:nz] = hp(white(nz, r), 1500) * np.exp(-np.arange(nz) / n_(.0008))
    f = [2150, 3420, 5230, 7100] if hi else [1850, 2960, 4570, 6300]
    x += modal(f, [1, .7, .45, .2], [.018, .012, .008, .005], .25, r) * .6
    x += modal([410, 880], [.6, .3], [.03, .02], .25, r) * .7   # wooden case
    return x

@asset('AT008', 'Đồng hồ quả lắc tích tắc 12 s vòng lặp (60 nhịp/phút, tích cao – tắc thấp xen kẽ): xung cơ khí + cộng hưởng kim loại 2–7 kHz + hộp gỗ 400–900 Hz, phòng nhỏ, nền phòng rất nhỏ. Tốc độ chỉnh qua tham số bpm.',
       origin='adapted', reuse_of=f"{TOOLS} lib('clock') — tick/tock khác cao độ, cộng hưởng hộp gỗ, phòng", title='đồng hồ quả lắc')
def AT008(bpm=60):
    r = R(108); L = 12.0; n = n_(L); buf = np.zeros((n, 2)); per = 60 / bpm
    k = 0; t0 = .3
    while t0 < L - 1e-6:
        place(buf, tick(r, k % 2 == 0) * r.uniform(.93, 1), t0 + r.uniform(-.002, .002), 1, .12 if k % 2 == 0 else -.08, circ=True); t0 += per; k += 1
    buf = reverb(buf, room('room'), .3, circ=True)
    return floor(buf, r, -30, 80, 1200)

def key_strike(r, v=1.0):
    m = n_(.14); x = np.zeros(m); nz = n_(.006)
    x[:nz] = hp(white(nz, r), 900) * np.exp(-np.arange(nz) / n_(.0012))
    x += modal([r.uniform(1300, 1700), r.uniform(2400, 3000), r.uniform(3800, 4500)], [1, .6, .3], [.012, .008, .005], .14, r) * .6
    x += thump(r.uniform(150, 210), .14, .02, r, .3) * .5
    return x * v

@asset('AT009', 'Máy đánh chữ 15 s: chuỗi gõ phím lách cách theo nhịp người gõ (cụm từ, khoảng nghỉ), cần chữ đập trục, chuông cuối dòng, tiếng cần gạt về dòng (bánh cóc + cạch), phòng làm việc.', loop=False, title='máy đánh chữ')
def AT009():
    r = R(109); L = 15.0; n = n_(L); buf = np.zeros((n, 2))
    t = .3; line = 0; pos = 0
    while t < L - .5:
        if pos > 38 and line < 2 and t < L - 2.5:
            place(buf, bell(2350, 1.6, .5, r) * .35, t, 1, .4)
            t += .35; m = n_(.6); rat = np.zeros(m)
            for j in range(14): c = key_strike(r, .25); i = n_(j * .025 * (1 - j / 30)); rat[i:i + len(c)] += c[:m - i]
            place(buf, rat, t, 1, .3); place(buf, mix(thump(120, .3, .05, r), key_strike(r, .8)), t + .4, 1, .1); t += 1.0; pos = 0; line += 1; continue
        place(buf, key_strike(r, r.uniform(.6, 1.0)), t, 1, -.15 + pos / 120); pos += 1
        t += r.uniform(.09, .2) + (r.uniform(.25, .6) if r.random() < .14 else 0)
    buf = reverb(buf, room('room'), .25)[:n]
    return floor(buf, r, -30, circ=False)

@asset('AT010', 'Giấy sột soạt 10 s: 4 lần lật trang (vệt noise 800–9000 Hz có gai nhăn giấy), giấy cọ xát nhẹ trên bàn, mic gần, phòng nhỏ.', loop=False,
       origin='adapted', reuse_of="cine3d/tools/audio.py (dòng procedural 'paper' trong reuse plan; dựng mới bằng noise + xung nhăn)", title='lật trang giấy')
def AT010():
    r = R(110); L = 10.0; n = n_(L); buf = np.zeros((n, 2))
    for t0 in [.5, 2.9, 5.2, 7.9]:
        d = r.uniform(.6, .9); m = n_(d); tt = np.arange(m) / SR
        env = np.sin(np.pi * tt / d) ** 2
        swish = bp(white(m, r), 800, 9000) * env * .5
        crink = bp(impulses(m, 1400, r, 3), 1200, 8000) * env * 12
        y = swish + crink
        pp = np.linspace(-.4, .4, m) * (1 if r.random() > .5 else -1)
        place(buf, np.stack([y * np.cos((pp + 1) * np.pi / 4), y * np.sin((pp + 1) * np.pi / 4)], 1) * 1.41, t0, 1)
    for t0 in [1.6, 4.1, 6.8]:
        d = 1.0; m = n_(d); env = np.sin(np.pi * np.arange(m) / m) ** 3
        place(buf, bp(white(m, r), 1500, 6000) * env * .12, t0, 1, r.uniform(-.3, .3))
    buf = reverb(buf, room('small'), .2)[:n]
    return floor(buf, r, -26, circ=False)

@asset('AT011', 'Ù trầm sub-bass 20 s vòng lặp: các sine 41–58 Hz beat chậm, bội âm 2–3 nhỏ (nghe được trên loa nhỏ), dải noise 80–200 Hz rất nhẹ, phồng lên–lắng xuống chu kỳ 10 s; tất cả tần số chẵn chu kỳ nên nối vòng không lệch pha.',
       origin='adapted', reuse_of=f"{TOOLS} lib('hum')/bed — chuyển thành drone sub-bass có beat, bội âm", title='sub-bass drone')
def AT011():
    r = R(111); L = 20.0; n = n_(L); t = np.arange(n) / SR
    q = lambda f: round(f * L) / L
    sw = .45 + .55 * lfo(n, 2, -np.pi / 2) ** 1.5
    y = np.zeros(n); yr = np.zeros(n)
    for f, a in [(41.0, 1.0), (41.45, .8), (55.0, .55), (58.2, .35)]:
        y += a * np.sin(2 * np.pi * q(f) * t); yr += a * np.sin(2 * np.pi * q(f) * t + .7)
    for f, a in [(82.0, .22), (110.0, .12), (123.0, .08)]:
        y += a * np.sin(2 * np.pi * q(f) * t + 1); yr += a * np.sin(2 * np.pi * q(f) * t + 2.1)
    nz = bp(pink(n, r), 80, 200, 2, True) * .12; nz2 = bp(pink(n, r), 80, 200, 2, True) * .12
    return st((y + nz) * sw, (yr + nz2) * np.roll(sw, n_(.4)))

@asset('AT012', 'Mưa trên mái 20 s vòng lặp: hạt mưa dày đập mái ngói (xung 400–2500 Hz) và kính (xung 2–9 kHz), lớp xì đều, giọt nước rơi từ máng thưa (tiếng tõm cao độ trượt) hai bên, nghe từ trong nhà hơi trầm.',
       origin='adapted', reuse_of="cine3d/tools/audio.py (mục procedural 'rain' trong reuse plan) — dựng lại bằng hạt xung + giọt máng", title='mưa mái nhà')
def AT012():
    r = R(112); L = 20.0; n = n_(L)
    roof_k = [ping_kernel(r.uniform(500, 2200), r.uniform(.002, .005), ph=r.random() * 6) for _ in range(28)]
    glass_k = [ping_kernel(r.uniform(2500, 8000), r.uniform(.001, .003), ph=r.random() * 6) for _ in range(20)]
    var = curve(n, .2, r, .8, 1)
    roof = np.stack([grains(n, 2500, r, roof_k, 2.5) * var, grains(n, 2500, r, roof_k, 2.5) * var], 1)
    glass = np.stack([grains(n, 500, r, glass_k, 3), grains(n, 500, r, glass_k, 3)], 1) * np.array([.7, 1.0])
    hiss = np.stack([bp(pink(n, r), 400, 7000, 2, True), bp(pink(n, r), 400, 7000, 2, True)], 1)
    buf = roof / rms(roof) * .5 + glass / rms(glass) * .25 + hiss / rms(hiss) * .3
    drips = np.zeros((n, 2)); t0 = .3; side = 1
    while t0 < L:
        m = n_(.08); f = np.linspace(r.uniform(700, 1000), r.uniform(1300, 1800), m)
        d = np.sin(phase_of(f, m)) * env_exp(m, .018)
        place(drips, d, t0, .8, .75 * side, circ=True); t0 += r.uniform(.5, 1.4); side = -side if r.random() < .4 else side
    buf = lp(buf, 6500, 1, True) + drips / (rms(drips) + 1e-9) * .08
    return reverb(buf, room('room'), .2, circ=True)

@asset('AT013', 'Gió rừng xào xạc 18 s vòng lặp: lá va nhau (noise 1,5–8 kHz + hạt lách tách dày theo cơn gió), cành cây kẽo kẹt thưa, nền gió trầm 150–700 Hz, không gian rừng.',
       origin='adapted', reuse_of=f"{TOOLS} lib('wind') — thêm lớp lá dạng hạt, cành kẽo kẹt", title='gió rừng')
def AT013():
    r = R(113); L = 18.0; n = n_(L); g = curve(n, .4, r, .3, 1) ** 1.4
    leaves = []
    for ch in range(2):
        gg = np.roll(g, ch * n_(.6))
        k = [click_kernel(r, 1500, 7000, .003), click_kernel(r, 2500, 9000, .002), click_kernel(r, 900, 4000, .006)]
        lv = grains(n, 1500, r, k, 2.0) * gg ** 1.3 + bp(pink(n, r), 1500, 8000, 2, True) * gg * .25
        leaves.append(lv)
    buf = st(*leaves); buf /= rms(buf)
    buf += wind_bed(L, r, 150, 700, .3, depth=.6) / .15 * .06
    for t0 in [4.3, 12.8]:
        d = 1.4; m = n_(d); c = stick_slip(d, np.linspace(70, 45, m), r, .3, body=((300, 5, 1), (700, 6, .6), (1400, 8, .3)))
        place(buf, c * np.sin(np.linspace(0, np.pi, m)) / (np.abs(c).max() + 1e-9) * .25, t0, 1, r.uniform(-.6, .6), circ=True)
    return reverb(buf, room('forest'), .25, circ=True)

def cricket(r, f, n_pulse=3, pr=.032):
    m = n_(n_pulse * pr + .03); t = np.arange(m) / SR; y = np.zeros(m)
    for k in range(n_pulse):
        a = n_(k * pr); b = n_(.022); seg = np.sin(2 * np.pi * f * t[:b]) * np.sin(np.pi * np.arange(b) / b) ** 2
        y[a:a + b] += seg[:m - a]
    return y

@asset('AT014', 'Côn trùng đêm 20 s vòng lặp: 6 con dế ở vị trí, cao độ (3,9–5 kHz) và nhịp khác nhau (cụm 3–4 xung), châu chấu/ve rè (dải 6–8 kHz điều biến 70–110 Hz) từng đợt, lớp xa có vang ngoài trời.',
       origin='adapted', reuse_of=f"{TOOLS} lib('crickets') — nhiều cá thể, stereo, lớp ve rè và lớp xa", title='côn trùng đêm')
def AT014():
    r = R(114); L = 20.0; n = n_(L); buf = np.zeros((n, 2))
    for c in range(6):
        f = r.uniform(3900, 5000); p = r.uniform(-.9, .9); per = r.uniform(.45, 1.1); np_ = int(r.integers(3, 5)); g = r.uniform(.3, 1) * (.4 if c > 3 else 1)
        t0 = r.random() * per
        while t0 < L:
            place(buf, cricket(r, f * r.uniform(.995, 1.005), np_) * g, t0, 1, p, circ=True); t0 += per * r.uniform(.95, 1.05)
    for k in range(3):
        t0 = r.uniform(0, L); d = r.uniform(2.5, 5); m = n_(d); tt = np.arange(m) / SR
        am = (.5 + .5 * np.sin(2 * np.pi * r.uniform(70, 110) * tt)) ** 2
        s = bp(white(m, r), 6200, 8200, 4) * am * np.sin(np.pi * tt / d) ** .5 * .12
        place(buf, s, t0, .6, r.uniform(-.7, .7), circ=True)
    buf = reverb(buf, room('forest'), .35, circ=True)
    amb = np.stack([bp(pink(n, r), 100, 600, 2, True), bp(pink(n, r), 100, 600, 2, True)], 1) * .02
    return buf + amb

@asset('AT015', 'Tàu hơi nước & ray 18 s vòng lặp: piston phì phò (4 nhát hơi mỗi vòng bánh, noise 300–2500 Hz), bánh sắt gõ khớp ray (cặp tiếng cạch kim loại mỗi ~1,1 s), ầm thân tàu trầm, còi hơi hai nốt có hơi thở ở đầu.', title='tàu hơi nước')
def AT015():
    r = R(115); L = 18.0; n = n_(L); buf = np.zeros((n, 2))
    per = L / 64
    for k in range(64):
        m = n_(.24); tt = np.arange(m) / SR; acc = 1.0 if k % 4 == 0 else .65
        ch = bp(white(m, r), 300, 2500) * np.exp(-tt / .06) * np.minimum(1, tt / .008) * acc + lp(white(m, r), 300) * np.exp(-tt / .05) * .5 * acc
        place(buf, ch, k * per + .2, .9, -.2, circ=True)
    rail = L / 16
    for k in range(16):
        for dt in (0, .12):
            c = modal([r.uniform(900, 1100), 2300, 3700], [1, .5, .3], [.03, .02, .01], .2, r) + thump(90, .2, .04, r, .6)
            place(buf, c * .7, k * rail + dt + .33, 1, .25, circ=True)
    rum = np.stack([lp(brown(n, r), 160, 2, True), lp(brown(n, r), 160, 2, True)], 1) * .5
    buf += rum / rms(rum) * rms(buf) * .6
    d = 2.6; m = n_(d); tt = np.arange(m) / SR; env = adsr(m, .12, .2, .9, .5)
    wh = (sine(560, d) + .6 * sine(700, d) + .3 * sine(1120, d) + .15 * sine(1400, d)) * env
    wh += bp(white(m, r), 500, 2000) * env * .25
    place(buf, wh * .35, 1.2, 1, .3, circ=True)
    return reverb(buf, room('outdoor'), .3, circ=True)

@asset('AT016', 'Cabin máy bay phản lực 20 s vòng lặp: tiếng ù cabin băng rộng thiên trầm (pink lọc, đỉnh 100–500 Hz), âm cánh quạt động cơ (hài 140 Hz nhẹ), tiếng rít cao xa ~3,2 kHz dao động chậm, điều hòa gió cabin.', title='cabin phản lực')
def AT016():
    r = R(116); L = 20.0; n = n_(L); t = np.arange(n) / SR; q = lambda f: round(f * L) / L
    roar = [lp(pink(n, r), 1400, 2, True) + .5 * bp(brown(n, r), 90, 500, 2, True) for _ in range(2)]
    roar = [x / rms(x) for x in roar]
    ton = sum(a * np.sin(2 * np.pi * q(140 * k) * t + k) for k, a in [(1, .12), (2, .08), (3, .05), (4, .03)])
    whine = np.sin(2 * np.pi * q(3210) * t + 3 * np.sin(2 * np.pi * q(.15) * t)) * .03 * (.6 + .4 * lfo(n, 3))
    air = hp(pink(n, r), 2500, 2, True); air /= rms(air)
    l = roar[0] + ton + whine + air * .12; rr = roar[1] + ton * .9 + whine * .7 + np.roll(air, 5000) * .12
    return reverb(st(l, rr), room('cabin'), .2, circ=True)

@asset('AT017', 'Gió rít cửa sau máy bay mở 15 s vòng lặp: luồng gió gầm mạnh băng rộng (brown + pink), áp suất dao động 2–7 Hz đập vào tai, tiếng hú khe cửa trượt 700–1600 Hz, động cơ xa phía sau.',
       origin='adapted', reuse_of=f"{TOOLS} lib('wind') — đẩy lên gió gầm, buffeting áp suất, hú khe cửa", title='gió cửa máy bay')
def AT017():
    r = R(117); L = 15.0; n = n_(L); t = np.arange(n) / SR
    base = wind_bed(L, r, 60, 2500, .8, howl=(700, 1600, 1.2), depth=.6)
    buff = 1 + .45 * (curve(n, 12, r, -1, 1)) * curve(n, .5, r, .3, 1)
    base *= buff[:, None]
    roar = np.stack([lp(brown(n, r), 400, 2, True), lp(brown(n, r), 400, 2, True)], 1)
    base += roar / rms(roar) * rms(base) * .7
    eng = np.sin(2 * np.pi * round(118 * L) / L * t) * .02 + lp(pink(n, r), 900, 2, True) * .1
    return base + pan(eng / (rms(eng) + 1e-9) * rms(base) * .2, .3)

def phone_bell(r, d=.4, rate=20.0):
    m = n_(d + 1.2); y = np.zeros(m); k = 0; t = 0.
    P1 = [(1, 1, .5), (2.32, .5, .3), (3.9, .35, .18), (5.6, .2, .1)]
    while t < d:
        f = 1020 if k % 2 == 0 else 1290
        b = modal([f * a for a, _, _ in P1], [g for _, g, _ in P1], [tt for _, _, tt in P1], 1.0, r) * .5
        i = n_(t); y[i:i + len(b)] += b[:m - i]; t += 1 / rate; k += 1
    return y

@asset('AT018', 'Chuông điện thoại quay số 12 s vòng lặp: chuông cơ hai quả chuông kim loại (1,02 / 1,29 kHz, hài không điều hòa) bị búa gõ 20 lần/giây, kiểu reng đôi (0,4 s – nghỉ 0,2 s – 0,4 s), lặp mỗi 3 s, vang phòng.', title='chuông điện thoại cơ')
def AT018():
    r = R(118); L = 12.0; n = n_(L); buf = np.zeros((n, 2))
    for k in range(4):
        t0 = .1 + k * 3.0
        place(buf, phone_bell(r), t0, .5, .15, circ=True); place(buf, phone_bell(r), t0 + .6, .5, .15, circ=True)
    buf = reverb(buf, room('room'), .3, circ=True)
    return floor(buf, r, -30)

@asset('AT019', 'Siêu thị & máy tính tiền 20 s vòng lặp: đám đông nói chuyện xa không rõ lời (24 giọng tổng hợp formant), tiếng máy tính tiền “ting” và phím bấm, xe đẩy lạch cạch lăn qua, đèn/điều hòa ù, vang không gian lớn.', title='siêu thị')
def AT019():
    r = R(119); L = 20.0; n = n_(L)
    crowd = walla(L, 24, r); crowd = reverb(crowd, room('hall'), .6, .5, circ=True)
    buf = crowd / rms(crowd) * .5
    for t0 in [3.2, 11.5, 17.0]:
        for j in range(3): place(buf, key_strike(r, .25), t0 + j * .13, 1, .5, circ=True)
        place(buf, bell(2640, 1.5, .45, r, partials=[(1, 1, 1), (1.5, .4, .6), (2.0, .3, .5)]) * .18, t0 + .5, 1, .5, circ=True)
    t0 = 6.0; d = 4.0; m = n_(d); cart = np.zeros(m); tt = 0.
    while tt < d - .1:
        c = modal([r.uniform(1800, 3200), r.uniform(4000, 6000)], [1, .5], [.02, .01], .1, r) * r.uniform(.2, .6); i = n_(tt); cart[i:i + len(c)] += c[:m - i]; tt += r.uniform(.03, .09)
    cart += lp(brown(m, r), 300) * .3; cart *= np.sin(np.pi * np.arange(m) / m) ** 1.5
    pp = np.linspace(-.8, .8, m); place(buf, np.stack([cart * np.cos((pp + 1) * np.pi / 4), cart * np.sin((pp + 1) * np.pi / 4)], 1) * .5, t0, 1, circ=True)
    t = np.arange(n) / SR; hum = (np.sin(2 * np.pi * 100 * t) * .01 + np.sin(2 * np.pi * 200 * t) * .005) + bp(pink(n, r), 200, 1200, 2, True) * .03
    return buf + pan(hum, 0)

def doppler_render(src_fn, n, path_fn, c=343.0):
    """Render a moving source: path_fn(t) → (x, y) metres relative to listener; src_fn(te) gives the source sample
    values at emission times te (vectorised). Returns stereo with delay, 1/r, air absorption and panning."""
    t = np.arange(n) / SR; x, y = path_fn(t); rr = np.sqrt(x ** 2 + y ** 2)
    te = t - rr / c
    for _ in range(3):
        x, y = path_fn(te); rr = np.sqrt(x ** 2 + y ** 2); te = t - rr / c
    s = src_fn(te); g = 1 / np.maximum(rr, 3) ** .9
    near = s * g; far = lp(s, 1800, 1) * g
    mixk = np.clip(rr / 120, 0, 1); y_ = near * (1 - mixk) + far * mixk
    p = np.clip(x / np.maximum(rr, 1), -1, 1) * .9; a = (p + 1) * np.pi / 4
    return np.stack([y_ * np.cos(a), y_ * np.sin(a)], 1) * 1.41

@asset('AT020', 'Còi cảnh sát hiện đại 16 s: còi hú lên xuống (wail 650–1500 Hz, chu kỳ 3,6 s) xen đoạn yelp nhanh, xe chạy ngang qua người nghe rồi xa dần — mô phỏng Doppler thật (trễ theo khoảng cách), suy giảm 1/r, hấp thụ không khí, vang phố.', loop=False, title='còi cảnh sát Doppler')
def AT020():
    r = R(120); L = 16.0; n = n_(L)
    ft = np.arange(-2 * SR, n + SR) / SR
    yelp = np.clip(np.minimum(ft - 6.4, 8.6 - ft) / .2, 0, 1)
    f = yelp * (900 + 500 * (np.abs(((ft * 3.2) % 1) * 2 - 1))) + (1 - yelp) * (650 + 850 * (.5 - .5 * np.cos(2 * np.pi * ft / 3.6)))
    ph = np.cumsum(f) / SR * 2 * np.pi
    wave = np.sin(ph) + .45 * np.sin(2 * ph) + .25 * np.sin(3 * ph) + .12 * np.sin(5 * ph)
    wave = bp(wave, 500, 4500)
    src = lambda te: np.interp(te, ft, wave)
    path = lambda t: (-180 + 24 * t, 9.0 + 0 * t)
    y = doppler_render(src, n, path)
    y = reverb(y, room('street'), .35)[:n]
    return floor(fade(y, .2, 1.0), r, -34, 60, 500, circ=False)



# ================================================================== AT021–AT035
@asset('AT021', 'Còi thổi cảnh sát 1888 8 s: còi đồng hai ống (2,35 + 2,52 kHz tạo tiếng “rè” phách) thổi một hồi dài 1,6 s rồi hai hồi ngắn, hơi thở và rung lưỡi gà, vang dội trong ngõ hẹp tường gạch (phản xạ sớm dày, RT60 1,3 s).', loop=False, title='còi đồng 1888, ngõ hẹp')
def AT021():
    r = R(121); L = 8.0; n = n_(L); buf = np.zeros((n, 2))
    for t0, d in [(.6, 1.6), (2.7, .45), (3.35, .7)]:
        m = n_(d); tt = np.arange(m) / SR; env = adsr(m, .03, .1, .9, .08)
        fl = 1 + .004 * np.sin(2 * np.pi * 23 * tt) + .002 * curve(m, 10, r, -1, 1, periodic=False)
        y = np.zeros(m)
        for f, a in [(2350, 1), (2520, .8)]: ph = phase_of(f * fl, m); y += a * (np.sin(ph) + .2 * np.sin(2 * ph))
        y += bp(white(m, r), 1800, 6000) * .25
        place(buf, y * env * .4, t0, 1, -.1)
    buf = reverb(buf, room('alley'), .55)[:n]
    return floor(buf, r, -27, 80, 1200, circ=False)

@asset('AT022', 'Vó ngựa & bánh xe gỗ 16 s vòng lặp: ngựa chạy nước kiệu trên đá lát (cặp tiếng lộp cộp, mỗi tiếng có xung cứng + cộng hưởng 600–1500 Hz + thân trầm), bánh gỗ bọc sắt lăn lọc cọc qua từng viên đá, thân xe kẽo kẹt, leng keng dây cương, vang phố hẹp.',
       origin='adapted', reuse_of="Lemo-Opuscar sfx.step/clack (qua cine3d/tools/audio.py) — dựng lại thành vó ngựa + bánh xe", title='xe ngựa trên đá lát')
def AT022():
    r = R(122); L = 16.0; n = n_(L); buf = np.zeros((n, 2))
    beat = L / 52; t0 = .17
    for k in range(52):
        for j, dt in enumerate((0, .07)):
            c = modal([r.uniform(550, 750), r.uniform(1200, 1600), r.uniform(2400, 3000)], [1, .6, .3], [.02, .012, .008], .2, r) * .8
            c = mix(c, thump(r.uniform(220, 300), .12, .025, r, .4) * .7)
            place(buf, c * r.uniform(.6, 1) * (1 if k % 2 == 0 else .8), t0 + k * beat + dt + r.uniform(-.006, .006), 1, -.2 + j * .1, circ=True)
    wh = np.zeros(n); t = 0.
    while t < L:
        b = thump(r.uniform(70, 120), .2, .03, r, .8) * r.uniform(.3, 1); i = n_(t); seg = b[:max(0, n - i)]; wh[i:i + len(seg)] += seg; t += r.uniform(.06, .12)
    wh = wrap(np.concatenate([wh, np.zeros(SR)])[:, None], n)[:, 0] + lp(brown(n, r), 200, 2, True) * .3
    buf += pan(wh * .5, .25)
    for t1 in [3.1, 9.4, 13.2]:
        d = .9; m = n_(d); c = stick_slip(d, np.linspace(120, 80, m), r, .1, body=((500, 8, 1), (1100, 10, .6), (2300, 12, .3)), sharp=.4)
        place(buf, c * np.sin(np.linspace(0, np.pi, m)) / (np.abs(c).max() + 1e-9) * .25, t1, 1, .35, circ=True)
    t = .3
    while t < L:
        place(buf, bell(r.uniform(3200, 4800), .5, .12, r) * .05, t, 1, r.uniform(-.3, .3), circ=True); t += r.uniform(.25, .9)
    return reverb(buf, room('street'), .3, circ=True)

def hinge(d, r, f0=150, f1=60):
    m = n_(d); f = np.geomspace(f0, f1, m) * (1 + .35 * curve(m, 2.5, r, -1, 1, periodic=False))
    c = stick_slip(d, f, r, .06, body=((210, 8, 1.), (470, 10, .8), (1150, 12, .55), (2400, 14, .35), (3900, 16, .15)), sharp=.6)
    return c * np.sin(np.linspace(0, np.pi, m)) ** .6

@asset('AT023', 'Cửa kẽo kẹt mở 7 s: bản lề rỉ rít chậm 3,6 s (ma sát stick-slip trượt cao độ 150→60 Hz, cộng hưởng tấm cửa gỗ 200–4000 Hz), kết thúc bằng tiếng gỗ chạm nhẹ vào chặn cửa, phòng gỗ vang ngắn.', loop=False,
       origin='adapted', reuse_of=f"{TOOLS} lib('door') (creak + thump) — creak dài trượt cao độ, cộng hưởng tấm cửa", title='cửa bản lề rỉ')
def AT023():
    r = R(123); L = 7.0; n = n_(L); buf = np.zeros((n, 2))
    c = hinge(3.6, r); place(buf, c / (np.abs(c).max() + 1e-9) * .8, .5, 1, -.15)
    knock = mix(modal([180, 420, 980], [1, .5, .3], [.06, .03, .015], .5, r), thump(95, .4, .06, r, .5))
    place(buf, knock * .9, 4.25, 1, -.25)
    buf = reverb(buf, room('wood'), .35)[:n]
    return floor(buf, r, -30, circ=False)

@asset('AT024', 'Còi sương mù & chuông phao 20 s vòng lặp: còi sương mù xa kiểu diaphone (âm trầm 150 Hz giàu hài, tiếng “ụt” hạ giọng cuối), mỗi 10 s, vang mặt biển dài; chuông phao leng keng thất thường theo sóng; nước vỗ nhẹ.', title='còi sương mù + chuông phao')
def AT024():
    r = R(124); L = 20.0; n = n_(L); buf = np.zeros((n, 2))
    for t0 in (1.5, 11.5):
        d = 3.6; m = n_(d); tt = np.arange(m) / SR
        f = 150 * (1 - .12 * np.clip((tt - 3.0) / .5, 0, 1))
        x = saw(f, m) * .7 + square(f * .5, m) * .3
        x = lp(x, 700, 2) + resonate(x, [(300, 3, .5), (600, 4, .25)])
        x *= adsr(m, .25, .3, .9, .45)
        place(buf, distance(x, 400) * 40, t0, 1, -.3, circ=True)
    t = .4
    while t < L:
        place(buf, bell(r.uniform(560, 600), 4, 1.4, r) * r.uniform(.15, .45), t, 1, .45, circ=True); t += r.uniform(1.2, 3.6)
    buf = reverb(buf, room('sea'), .6, circ=True)
    lap = np.stack([bp(brown(n, r), 120, 1500, 2, True), bp(brown(n, r), 120, 1500, 2, True)], 1) * (.5 + .5 * lfo(n, 5))[:, None]
    return buf + lap / rms(lap) * rms(buf) * .35

@asset('AT025', 'Gió cát đồi cát 18 s vòng lặp: cát lăn rào rào (hạt rất nhỏ 2,5–12 kHz dày lên theo cơn gió, lệch trái/phải), gió biển 100–1200 Hz, sóng xa rất nhẹ.',
       origin='adapted', reuse_of=f"{TOOLS} lib('wind') — thêm lớp hạt cát", title='gió cát')
def AT025():
    r = R(125); L = 18.0; n = n_(L)
    w = wind_bed(L, r, 100, 1200, .35, depth=.75)
    g = curve(n, .45, r, .1, 1) ** 2
    k = [click_kernel(r, r.uniform(2500, 4000), r.uniform(9000, 13000), .0015) for _ in range(6)]
    sand = np.stack([grains(n, 4000, r, k, 1.5) * g, grains(n, 4000, r, k, 1.5) * np.roll(g, n_(.8))], 1)
    sand = sand / rms(sand) * rms(w) * .6
    surf = np.stack([bp(brown(n, r), 80, 900, 2, True)] * 2, 1) * (.5 + .5 * lfo(n, 2))[:, None]
    return reverb(w + sand + surf / rms(surf) * rms(w) * .15, room('outdoor'), .2, circ=True)

def owl(r, f=390):
    seq = [(0, .55), (.95, .22), (1.25, .7)]; y = np.zeros(n_(2.2))
    for t0, d in seq:
        m = n_(d); tt = np.arange(m) / SR
        ff = f * (1 + .05 * np.sin(np.pi * tt / d) - .03 * tt / d)
        s = np.sin(phase_of(ff, m)) + .08 * np.sin(2 * phase_of(ff, m)) + bp(white(m, r), f * .8, f * 1.5) * .15
        s *= np.sin(np.pi * tt / d) ** 1.2; i = n_(t0); y[i:i + m] += s
    return y

def caw(r, f=560):
    d = .38; m = n_(d); tt = np.arange(m) / SR
    ff = f * (1 + .15 * np.sin(np.pi * tt / d)) * (1 + .03 * curve(m, 40, r, -1, 1, periodic=False))
    src = saw(ff, m) + .6 * r.standard_normal(m)
    y = resonate(src, [(1200, 4, 1), (2100, 5, .8), (3300, 6, .4)]) * np.sin(np.pi * tt / d) ** .7
    return softclip(y / (np.abs(y).max() + 1e-9) * 1.5, 1.5)

@asset('AT026', 'Cú & quạ 16 s vòng lặp: cú kêu “hù… hù-hù” trầm ~390 Hz ở xa trong rừng (vang dài), quạ kêu khàn ba tiếng ở khoảng cách trung bình (nguồn răng cưa + nhiễu qua formant 1,2/2,1/3,3 kHz), nền đêm rất nhẹ.',
       origin='adapted', reuse_of=f"{TOOLS} lib('gull') (sine trượt cao độ) — dựng mới cú/quạ bằng formant", title='cú & quạ')
def AT026():
    r = R(126); L = 16.0; n = n_(L); buf = np.zeros((n, 2))
    for t0, f in [(1.0, 390), (8.6, 380)]:
        place(buf, distance(owl(r, f), 30) * 3, t0, 1, -.5, circ=True)
    for t0 in [4.6, 5.15, 5.8, 13.1, 13.7]:
        place(buf, caw(r, r.uniform(520, 600)) * .35, t0, 1, .45, circ=True)
    buf = reverb(buf, room('forest'), .5, circ=True)
    amb = np.stack([bp(pink(n, r), 150, 900, 2, True), bp(pink(n, r), 150, 900, 2, True)], 1)
    return buf + amb / rms(amb) * rms(buf) * .12

@asset('AT027', 'Lửa trại lách tách 16 s vòng lặp: củi nổ lách tách (xung nhọn biên độ phân bố mũ, cộng hưởng ngắn), vài tiếng nổ lớn, lửa cháy xì xào 2–6 kHz, ầm lửa trầm chập chờn, khí nóng phù phù.',
       origin='adapted', reuse_of="Lemo-Opuscar sfx.roar (brown lp + crack) qua cine3d/tools/audio.py — thêm lớp nổ lách tách, stereo", title='lửa trại')
def AT027():
    r = R(127); L = 16.0; n = n_(L)
    fl = curve(n, 3, r, .5, 1)
    roar = [lp(brown(n, r), 400, 2, True) * fl for _ in range(2)]
    hiss = [bp(white(n, r), 2000, 6000, 2, True) * curve(n, 8, r, .2, 1) for _ in range(2)]
    k = [ping_kernel(r.uniform(1500, 5000), r.uniform(.0008, .003), ph=r.random() * 6) for _ in range(12)]
    cr = [grains(n, 18, r, k, 3.5) for _ in range(2)]
    out = st(*roar) / rms(st(*roar)) * .5 + st(*hiss) / rms(st(*hiss)) * .12 + st(*cr) / (rms(st(*cr)) + 1e-9) * .25
    for t0 in [2.4, 7.7, 12.1]:
        m = n_(.3); c = hp(white(m, r), 800) * env_exp(m, .01) + thump(140, .3, .04, r, .5) * .5
        place(out, c * .9, t0, 1, r.uniform(-.4, .4), circ=True)
    return reverb(out, room('outdoor'), .15, circ=True)

@asset('AT028', 'Nước sông chảy 18 s vòng lặp: nước róc rách (hàng nghìn bọt nhỏ là sine trượt cao độ 300–1800 Hz rải hai kênh), dòng chảy noise 200–3000 Hz, sóng nhỏ vỗ bờ chậm, không gian ngoài trời.',
       origin='adapted', reuse_of="cine3d/tools/audio.py lib('pour') (noise bp điều biến) — thêm lớp bọt nước", title='sông chảy')
def AT028():
    r = R(128); L = 18.0; n = n_(L); out = np.zeros((n, 2))
    for ch in range(2):
        t = r.random() * .02; y = np.zeros(n + SR)
        while t < L:
            d = r.uniform(.015, .06); m = n_(d); f0 = r.uniform(300, 1800)
            f = f0 * (1 + np.linspace(0, r.uniform(.3, 1.2), m))
            b = np.sin(phase_of(f, m)) * env_exp(m, d / 3, .0015) * r.uniform(.2, 1)
            i = n_(t); y[i:i + m] += b; t += r.exponential(1 / 45)
        out[:, ch] = wrap(y[:, None], n)[:, 0]
    flow = np.stack([bp(pink(n, r), 200, 3000, 2, True) * curve(n, 2, r, .6, 1) for _ in range(2)], 1)
    lap = np.stack([lp(brown(n, r), 400, 2, True)] * 2, 1) * (.4 + .6 * lfo(n, 6))[:, None]
    out = out / rms(out) * .5 + flow / rms(flow) * .35 + lap / rms(lap) * .2
    return reverb(out, room('outdoor'), .2, circ=True)

@asset('AT029', 'Máy quay phim quay tay 12 s vòng lặp: tay quay 2 vòng/giây, bánh răng cóc lạch cạch (16 răng/vòng), cơ cấu kéo phim cạch theo khung hình, tiếng phim chạy rì rì điều biến theo nhịp tay, tốc độ dao động nhẹ.', title='máy quay quay tay')
def AT029():
    r = R(129); L = 12.0; n = n_(L); buf = np.zeros((n, 2)); revs = 24
    T = L / revs
    for k in range(revs):
        tr = k * T + .07
        for j in range(16):
            place(buf, modal([r.uniform(2800, 3600), 5200], [1, .4], [.006, .004], .03, r) * .25, tr + j * T / 16 * (1 + .03 * np.sin(j)), 1, .2, circ=True)
        for j in range(8):
            c = mix(modal([1300 * r.uniform(.97, 1.03), 2600], [1, .5], [.012, .008], .08, r) * .5, thump(160, .08, .015, r, .3) * .18)
            place(buf, c * (1.0 if j == 0 else .55), tr + j * T / 8 + .01 + r.uniform(-.003, .003), 1, -.1, circ=True)
    t = np.arange(n) / SR; am = .6 + .4 * np.abs(np.sin(np.pi * revs * t / L))
    whirr = np.stack([bp(white(n, r), 1000, 4000, 2, True) * am, bp(white(n, r), 1000, 4000, 2, True) * am], 1)
    buf += whirr / rms(whirr) * rms(buf) * .35
    buf = reverb(buf, room('small'), .2, circ=True)
    return floor(buf, r, -32)

@asset('AT030', 'Khóa cửa & then cài 6 s: chìa tra vào ổ (chuỗi tiếng lạch cạch của chốt bi), xoay chìa “cạch” lò xo, then sắt trượt ma sát kim loại rồi đóng “cộp” chắc, phòng vang ngắn.', loop=False,
       origin='adapted', reuse_of=f"{TOOLS} lib('door') — dựng mới chuỗi khóa kim loại", title='khóa & then')
def AT030():
    r = R(130); L = 6.0; n = n_(L); buf = np.zeros((n, 2))
    for j in range(6):
        place(buf, modal([r.uniform(3000, 4200), r.uniform(5500, 7000)], [1, .5], [.008, .005], .04, r) * .35, .5 + j * .07 + r.uniform(0, .02), 1, .1)
    d = .45; m = n_(d); place(buf, bp(white(m, r), 2500, 7000) * np.sin(np.pi * np.arange(m) / m) * .06, .5, 1, .1)
    place(buf, mix(modal([1800, 2900, 4300], [1, .6, .3], [.04, .025, .015], .3, r), thump(200, .2, .02, r, .3) * .4) * .8, 1.45, 1, .1)
    place(buf, modal([2400, 3600], [1, .5], [.02, .012], .2, r) * .5, 1.62, 1, .1)
    d = .9; m = n_(d); tt = np.arange(m) / SR
    scr = bp(white(m, r), 1500, 5500) * (.5 + .5 * curve(m, 30, r, 0, 1, periodic=False)) * np.sin(np.pi * tt / d) ** .5
    scr = resonate(scr, [(2100, 12, 1), (3300, 14, .6)]) + scr * .3
    place(buf, scr * .5, 2.6, 1, -.1)
    place(buf, mix(thump(110, .5, .07, r, .6), modal([900, 1650, 2700], [1, .6, .35], [.08, .05, .03], .5, r) * .6), 3.55, 1, -.15)
    buf = reverb(buf, room('room'), .3)[:n]
    return floor(buf, r, -30, circ=False)

def engine(te, rpm_fn, r_seed=0):
    rpm = rpm_fn(te); f = rpm / 60 * 2   # 4 cylinders, 4-stroke → 2 firings per revolution
    ph = np.cumsum(np.gradient(te) * f); frac = ph % 1.0
    p = np.exp(-frac / .12) + .6 * np.exp(-((frac + .5) % 1) / .12)
    return p

@asset('AT031', 'Động cơ ô tô xa 16 s: xe chạy tới gần rồi xa dần (Doppler thật, 1/r, hấp thụ không khí, quét trái→phải); máy nổ 4 xi-lanh trầm (xung đánh lửa qua cộng hưởng ống xả 90–400 Hz), lốp nghiến sỏi lạo xạo mạnh lên khi xe ở gần, vang ngoài trời.', loop=False, title='ô tô chạy ngang Doppler')
def AT031():
    r = R(131); L = 16.0; n = n_(L)
    ft = np.arange(-2 * SR, n + SR) / SR
    rpm = 1700 + 250 * np.tanh((ft - 7) / 3)
    f = rpm / 60 * 2; ph = np.cumsum(f) / SR; frac = ph % 1.0
    jit = 1 + .15 * curve(len(ft), 30, r, -1, 1, periodic=False)
    pulse = (np.exp(-frac / .1)) * jit
    eng = resonate(pulse - pulse.mean(), [(95, 3, 1), (190, 4, .7), (380, 5, .35), (900, 6, .1)]) + .3 * lp(r.standard_normal(len(ft)), 2500) * (.2 + pulse * .2)
    gravel = bp(impulses(len(ft), 3500, r, 2.0), 800, 7000) * 1.5 + lp(r.standard_normal(len(ft)), 600) * .3
    src_e = lambda te: np.interp(te, ft, eng); src_g = lambda te: np.interp(te, ft, gravel)
    path = lambda t: (-95 + 12 * t, 7.0 + 0 * t)
    y = doppler_render(src_e, n, path) + doppler_render(src_g, n, path) * .5
    y = reverb(y, room('outdoor'), .3)[:n]
    return floor(fade(y, .3, 1.0), r, -34, 60, 500, circ=False)

def laugh(r, f0=180):
    k = int(r.integers(3, 6)); d = k * .17 + .2; m = n_(d); y = np.zeros(m)
    for j in range(k):
        s_ = n_(.14); ff = f0 * (1.15 - .05 * j) * np.ones(s_)
        sy = formant_voice(ff, s_, VOWELS['a'], r, .35) * np.sin(np.pi * np.arange(s_) / s_) ** 1.3
        i = n_(j * .17); y[i:i + s_] += sy * (1 - .12 * j)
    return y

@asset('AT032', 'Đám đông phố đêm 20 s vòng lặp: rì rầm nhiều người nói xa không rõ lời (30 giọng formant tổng hợp, phố có vang), vài tràng cười ngắn trung tính, bước chân trên vỉa hè lác đác, nền phố đêm trầm.', title='đám đông phố đêm')
def AT032():
    r = R(132); L = 20.0; n = n_(L)
    crowd = walla(L, 30, r, f0_range=(90, 230))
    buf = reverb(crowd, room('street'), .55, circ=True); buf /= rms(buf); buf *= .5
    for t0 in [3.4, 9.8, 15.2]:
        place(buf, distance(laugh(r, r.uniform(160, 230)), 12) * 4, t0, 1, r.uniform(-.7, .7), circ=True)
    t = .2
    while t < L:
        s_ = mix(thump(r.uniform(120, 170), .15, .02, r, .5) * .5, hp(white(n_(.05), r), 1500) * env_exp(n_(.05), .006) * .4)
        place(buf, s_ * .25, t, 1, r.uniform(-.8, .8), circ=True); t += r.uniform(.25, .7)
    city = np.stack([bp(brown(n, r), 40, 400, 2, True)] * 2, 1)
    return buf + city / rms(city) * .12

@asset('AT033', 'Máy tính CRT thập niên 1980–90 16 s vòng lặp: tiếng rít cao tần flyback 15,7 kHz nhẹ, ù điện 60 Hz và hài, ổ cứng quay rì 120 Hz + tiếng đầu đọc lạch cạch từng chuỗi, phím gõ cơ học, phòng nhỏ.', title='máy tính CRT')
def AT033():
    r = R(133); L = 16.0; n = n_(L); t = np.arange(n) / SR; q = lambda f: round(f * L) / L
    hum = sum(a * np.sin(2 * np.pi * q(60 * k) * t + k) for k, a in [(1, .5), (2, .3), (3, .2), (5, .08)])
    whine = np.sin(2 * np.pi * q(15734) * t) * .04
    hdd = (np.sin(2 * np.pi * q(120) * t) * .3 + np.sin(2 * np.pi * q(240) * t) * .15) + bp(white(n, r), 300, 2000, 2, True) * .05
    buf = pan(hum * .022 + hdd * .07, -.2) + pan(whine, .1)
    for t0 in [1.2, 5.6, 9.1, 13.4]:
        for j in range(int(r.integers(6, 14))):
            place(buf, modal([r.uniform(1800, 2600), r.uniform(3800, 4800)], [1, .5], [.006, .004], .03, r) * .35, t0 + j * r.uniform(.02, .06), 1, -.2, circ=True)
    tt = 2.5
    while tt < L - .5:
        if (tt % 8) < 4.5:
            place(buf, key_strike(r, r.uniform(.3, .5)), tt, 1, .2, circ=True)
        tt += r.uniform(.1, .22) + (.4 if r.random() < .1 else 0)
    return reverb(buf, room('small'), .25, circ=True)

@asset('AT034', 'Xé phong bì 5 s: cầm phong bì (giấy sột soạt nhẹ), xé “roạt” 0,6 s (xung sợi giấy dày, 1–7 kHz, tăng dần), rút lá thư ra (vệt noise mềm 1,5–6 kHz), tờ thư bật nhẹ, phòng nhỏ.', loop=False,
       origin='adapted', reuse_of="cine3d/tools/audio.py (mục procedural 'paper' trong reuse plan) — dựng mới tiếng xé dạng hạt", title='xé phong bì')
def AT034():
    r = R(134); L = 5.0; n = n_(L); buf = np.zeros((n, 2))
    d = .5; m = n_(d); place(buf, bp(white(m, r), 1500, 7000) * np.sin(np.pi * np.arange(m) / m) ** 2 * .08, .3, 1, -.1)
    d = .6; m = n_(d); tt = np.arange(m) / SR
    env = np.clip(tt / .05, 0, 1) * (.4 + .6 * tt / d) * np.clip((d - tt) / .04, 0, 1)
    tear = bp(impulses(m, 6000, r, 2.0), 1000, 7000) * env * 3 + bp(white(m, r), 2000, 9000) * env * .15
    pp = np.linspace(-.3, .35, m); place(buf, np.stack([tear * np.cos((pp + 1) * np.pi / 4), tear * np.sin((pp + 1) * np.pi / 4)], 1) * 1.41, 1.2, 1)
    d = .8; m = n_(d); place(buf, bp(white(m, r), 1500, 6000) * np.sin(np.pi * np.arange(m) / m) ** 1.5 * .12, 2.5, 1, .15)
    m = n_(.25); place(buf, bp(white(m, r), 800, 5000) * env_exp(m, .03) * .25, 3.4, 1, .2)
    buf = reverb(buf, room('small'), .2)[:n]
    return floor(buf, r, -26, circ=False)

@asset('AT035', 'Búa thẩm phán & phòng xử 8 s: búa gỗ gõ hai lần lên đế (xung cứng + mode gỗ 0,8/1,7/2,9 kHz + thịch bàn 120 Hz), vang hội trường lớn RT60 ~2,6 s lặng dần, nền phòng xử im ắng.', loop=False, title='búa thẩm phán, hội trường')
def AT035():
    r = R(135); L = 8.0; n = n_(L); buf = np.zeros((n, 2))
    for t0, v in [(.6, 1.0), (1.25, .85)]:
        g = mix(modal([r.uniform(780, 820), 1700, 2900, 4100], [1, .6, .4, .2], [.05, .03, .02, .01], .4, r), thump(120, .4, .05, r, .6) * .8)
        place(buf, g * v, t0, 1, .05)
    buf = reverb(buf, room('hall'), .6)[:n]
    return floor(buf, r, -26, 60, 700, circ=False)
