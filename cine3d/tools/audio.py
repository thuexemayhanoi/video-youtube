#!/usr/bin/env python3
"""Cine3D audio: voice-over, procedural SFX, music bed, ducking, loudness, mux.

  python tools/audio.py vo  films/<id>/film.json   # Kokoro TTS -> build/vo/*.wav + build/vo.json (lip-sync timing for the renderer)
  python tools/audio.py mix films/<id>/film.json   # build/events.json + vo + music -> build/mix.wav -> build/<id>_final.mp4

Runs with the Lemo-Opuscar venv (kokoro-onnx, numpy, scipy, soundfile). No network, no paid API.
LEMO env var points at the pinned Lemo-Opuscar checkout (default /root/lemo-opuscar).
"""
import sys, os, json, subprocess, re, zlib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

LEMO = os.environ.get('LEMO', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LEMO, 'core', 'audio'))
import sfx as X  # noqa: E402  (Lemo procedural SFX primitives, mono float @ 48 kHz)

SR = X.SR
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAN = {'juno': -.18, 'pip': .18, 'narrator': 0}


# ---------------------------------------------------------------- extra SFX built on Lemo primitives
def tone(f, d, a=.004, tau=None, kind='sine'):
    t = X.t_(d); ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / SR if np.ndim(f) else 2 * np.pi * f * t
    w = np.sin(ph) if kind == 'sine' else np.sign(np.sin(ph)) * .6 + np.sin(ph) * .4
    env = np.minimum(1, t / a) * (np.exp(-t / tau) if tau else np.minimum(1, (d - t) / .03))
    return (w * env).astype(np.float32)

def bell(f, v=1., tau=.6):
    d = tau * 4; return X.norm(tone(f, d, tau=tau) + .5 * tone(f * 2.76, d, tau=tau * .5) + .25 * tone(f * 5.4, d, tau=tau * .3), v)

def mixs(*xs):
    out = np.zeros(max(len(x) for x in xs), np.float32)
    for x in xs: out[:len(x)] += x
    return out

def loop_env(d, fade=.4):
    t = X.t_(d); return np.minimum(1, np.minimum(t / fade, (d - t) / fade)).clip(0, 1)

def bed(d, lo, hi, swell=0, v=1.):
    x = X.bp(X.brown(d) if lo < 300 else X.noise(d), max(20, lo), hi)
    if swell: x *= .55 + .45 * np.sin(2 * np.pi * X.t_(d) / swell) ** 2
    return X.norm(x * loop_env(d), v)

def lib(name, d):
    r = np.random.default_rng(zlib.crc32(name.encode()))
    if name in ('step', 'step_wood', 'none'): return X.step(.8) if name == 'step' else mixs(X.thump(.7, 140), X.click(.7, .35))
    if name == 'tap': return X.click(1.4, .6)
    if name == 'click': return X.click(1.0, 1.0)
    if name == 'fizzle': return X.norm(X.bp(X.noise(.6), 2000, 7000) * X.env_exp(.6, .16), .6)
    if name == 'beep': return np.concatenate([tone(1250, .09), np.zeros(int(.05 * SR), np.float32), tone(1650, .11)]) * .5
    if name == 'power_up': return X.norm(tone(np.linspace(180, 950, int(.8 * SR)), .8) * np.linspace(.3, 1, int(.8 * SR)), .6)
    if name == 'hover': return X.norm((X.lp(X.brown(d), 380) + .4 * tone(118 + 4 * np.sin(np.arange(int(d * SR)) / SR * 9), d)) * loop_env(d, .3), .7)
    if name in ('ignite_soft', 'ignite'): return X.ignite(.6 if name == 'ignite_soft' else 1)
    if name == 'chime_rise':
        out = np.zeros(int(2.6 * SR), np.float32)
        for i, f in enumerate([784, 988, 1175, 1568]): b = bell(f, .5, .5); s = int(i * .22 * SR); out[s:s + len(b)] += b[:len(out) - s]
        return out
    if name == 'sparkle':
        out = np.zeros(int(1.8 * SR), np.float32)
        for i in range(7): b = bell(2200 + r.random() * 2400, .25, .25); s = int(r.random() * .9 * SR); out[s:s + len(b)] += b[:len(out) - s]
        return out
    if name == 'crickets':
        out = np.zeros(int(d * SR), np.float32); t = 0.
        while t < d - .3:
            for k in range(3): c = tone(4400 + r.random() * 300, .035) * .5; s = int((t + k * .06) * SR); out[s:s + len(c)] += c[:len(out) - s]
            t += .5 + r.random() * .9
        return out * loop_env(d)
    if name == 'wind': return bed(d, 120, 900, swell=7, v=.8)
    if name == 'gust': return X.whoosh(1.1, .9)
    if name == 'whoosh': return X.whoosh(.45, .9)
    if name == 'waves': return bed(d, 150, 2500, swell=6.5, v=.85)
    if name == 'city': return X.norm(bed(d, 40, 420, swell=11) + .03 * tone(96, d), .8)
    if name == 'gull':
        f = np.concatenate([np.linspace(1900, 1300, int(.25 * SR)), np.linspace(2100, 1400, int(.3 * SR))]); return X.norm(tone(f, len(f) / SR) * X.bp(np.ones(len(f)) + .3 * X.noise(len(f) / SR), 900, 4000), .5)
    if name == 'hum': return X.norm((tone(100, d) + .4 * tone(200, d) + .15 * tone(300, d)) * loop_env(d, .6), .5)
    if name == 'horn': return X.norm(X.lp(tone(148, 1.6, a=.08, kind='saw') + .6 * tone(186, 1.6, a=.08, kind='saw'), 900), .8)
    if name == 'land': return X.thump(1.0, 60)
    if name == 'catch': return mixs(X.pop(.7), X.click(.8, .5))
    if name == 'clock':
        out = np.zeros(int(d * SR), np.float32)
        for i in range(int(d)): c = X.click(1.6 if i % 2 else 1.25, .5); s = int(i * SR); out[s:s + len(c)] += c[:len(out) - s]
        return out
    if name == 'door': c = X.creak(.7); t = X.thump(.9, 90); out = np.zeros(len(c) + int(.4 * SR), np.float32); out[:len(c)] += c; out[-len(t):] += t[:len(out)]; return out
    if name == 'chair': c = X.creak(.5)[:int(.4 * SR)]; k = X.clack(.8, .8); return np.concatenate([c, k])
    if name == 'kettle':
        n = int(d * SR); f = np.linspace(1900, 2700, n); w = tone(f, d) * np.linspace(0, 1, n) ** 1.5
        return X.norm(w * .6 + X.bp(X.noise(d), 1500, 5000) * .25 * loop_env(d), .6)
    if name == 'rattle':
        out = np.zeros(int(d * SR), np.float32); t = 0.
        while t < d - .1: c = X.clack(.8 + r.random() * .6, .6); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += .07 + r.random() * .12
        return out
    if name == 'pour':
        n = int(d * SR); g = .6 + .4 * np.sin(2 * np.pi * np.arange(n) / SR * (7 + 3 * np.sin(np.arange(n) / SR * 2)))
        return X.norm(X.bp(X.noise(d), 600, 3200) * g * loop_env(d, .15), .55)
    if name == 'clink': return X.norm(mixs(bell(3150, 1, .25), bell(4120, .6, .2)), .7)
    if name == 'ding': return X.ding(1)
    sys.stderr.write(f'audio.py: unknown sfx "{name}" -> soft click\n'); return X.click(1, .3)


# ---------------------------------------------------------------- helpers
def loop_bed(m, n, xf_s=1.5):
    """Repeat a music cue to n samples. The cues end with a fade and 2-9 s of silence (generator tail), which plain tiling
    turned into a gap every minute of a long film: cut where the music last plays within 12 dB of its median level
    (250 ms blocks) and join the repeats with an equal-power crossfade."""
    w = SR // 4; nb = len(m) // w
    if nb >= 8:
        e = 10 * np.log10((m[:nb * w].mean(1) ** 2).reshape(nb, w).mean(1) + 1e-12)   # m is (samples, 2)
        loud = np.nonzero(e > np.median(e) - 12)[0]
        if len(loud): m = m[:max((int(loud[-1]) + 1) * w, SR)]
    xf = int(xf_s * SR)
    if len(m) < 4 * xf: return np.tile(m, (int(np.ceil(n / len(m))), 1))[:n]
    k = np.linspace(0, np.pi / 2, xf, dtype=np.float32)[:, None]; fin, fout = np.sin(k), np.cos(k)
    out = np.zeros((n + len(m), 2), np.float32); pos, step = 0, len(m) - xf
    while pos < n:
        s = m.copy()
        if pos: s[:xf] *= fin
        s[-xf:] *= fout
        out[pos:pos + len(s)] += s; pos += step
    return out[:n]

def load(p):
    a, sr = sf.read(p, dtype='float32', always_2d=True)
    if sr != SR: a = resample_poly(a, SR, sr, axis=0).astype(np.float32)
    return a

def paths(fp):
    F = json.load(open(fp)); d = os.path.dirname(os.path.abspath(fp)); b = os.path.join(d, 'build'); os.makedirs(b, exist_ok=True); return F, d, b


def cmd_vo(fp):
    F, d, b = paths(fp); vd = os.path.join(b, 'vo'); os.makedirs(vd, exist_ok=True)
    lines = [{'id': f'l{i:02d}', 'text': L['text'], 'voice': L.get('voice', 'af_bella'), 'speed': L.get('speed', .95 if L['who'] != 'narrator' else .9)} for i, L in enumerate(F['lines'])]
    json.dump(lines, open(os.path.join(b, 'vo_lines.json'), 'w'), indent=1)
    subprocess.run([sys.executable, os.path.join(LEMO, 'core', 'tts', 'tts.py'), os.path.join(b, 'vo_lines.json'), vd], check=True)
    dur = json.load(open(os.path.join(vd, 'dur.json')))
    vo = [{'i': i, 'who': L['who'], 'start': L['t'], 'end': round(L['t'] + dur[f'l{i:02d}'], 3)} for i, L in enumerate(F['lines'])]
    for a, c in zip(vo, vo[1:]):
        if a['end'] > c['start'] - .1: sys.stderr.write(f"warning: line {a['i']} ends {a['end']} overlapping line {c['i']} at {c['start']}\n")
    if vo and vo[-1]['end'] > F['dur'] - .3: sys.stderr.write(f"warning: last line ends {vo[-1]['end']} > dur {F['dur']}\n")
    json.dump(vo, open(os.path.join(b, 'vo.json'), 'w'), indent=1); print('vo.json', len(vo), 'lines')


# Optional local foley, no auto-install or provider calls.
def earshot_cue(spec, duration, build, take):
    import hashlib, pathlib
    request=spec[3:].strip()
    if not request or len(request)>140 or request.startswith('-') or any(ord(c)<32 for c in request):
        raise ValueError('invalid Earshot cue')
    exe=os.environ.get('EARSHOT')
    if not exe or not os.path.isabs(exe) or not os.access(exe,os.X_OK):
        raise RuntimeError('Set EARSHOT to a reviewed local executable')
    if not np.isfinite(duration) or not 0<duration<=120:
        raise ValueError('invalid Earshot duration')
    key=hashlib.sha256(json.dumps([request,duration,take,exe]).encode()).hexdigest()[:24]
    folder=pathlib.Path(build)/'sfx';folder.mkdir(parents=True,exist_ok=True)
    out=folder/(key+'.wav')
    if not out.exists():
        tmp=folder/(key+'.tmp.wav')
        args=[exe,'make','-o',str(tmp),'--seed',str(take+1),'--dur',str(duration)]
        if request.startswith('sound='):
            sound=request[6:]
            if not re.fullmatch(r'[A-Za-z0-9_.:-]{1,100}',sound) or sound.startswith('-'):
                raise ValueError('invalid sound id')
            args+=['--sound',sound]
        else: args+=[request]
        env={k:v for k,v in os.environ.items() if not re.search(r'API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|ANTHROPIC|OPENAI|GEMINI',k,re.I)}
        try:
            subprocess.run(args,check=True,timeout=180,env=env,capture_output=True,text=True)
            info=sf.info(str(tmp))
            if not 0<info.duration<=120.5:raise ValueError('invalid WAV')
            tmp.replace(out)
        finally:tmp.unlink(missing_ok=True)
    x=load(str(out)).mean(1).astype(np.float32)
    if not len(x) or not np.isfinite(x).all():raise ValueError('invalid samples')
    return x


def cmd_mix(fp):
    F, d, b = paths(fp); D = F['dur']; N = int(D * SR)
    ev = json.load(open(os.path.join(b, 'events.json')))['events']
    vo = json.load(open(os.path.join(b, 'vo.json'))) if os.path.exists(os.path.join(b, 'vo.json')) else []
    fx = np.zeros((N, 2), np.float32); amb = np.zeros((N, 2), np.float32); voice = np.zeros((N, 2), np.float32)
    smap,takes=F.get('sfx_map',{}),{}
    for e in ev:
        name=smap.get(e['name'],e['name'])
        if name == 'none': continue
        if name.startswith('es:'):
            take=takes[name]=(takes.get(name,-1)+1)%3
            x=earshot_cue(name,float(e.get('dur',1.0)),b,take)
        else:
            x=lib(name,e.get('dur',1.0)).astype(np.float32)
        X.add(amb if e.get('dur', 0) >= 5 else fx, x, e['t'], e.get('gain', .5), e.get('pan', PAN.get(e.get('who'), 0) * 1.5))
    for v in vo:
        w = load(os.path.join(b, 'vo', f"l{v['i']:02d}.wav")).mean(1)
        X.add(voice, w, v['start'], 1.0, PAN.get(v['who'], 0))
    # music bed: loop / trim, fades, duck under the voice
    M = F.get('music', {}); mus = np.zeros((N, 2), np.float32)
    mp = os.path.join(HERE, 'music', 'cine3d', f"{M.get('cue', F['look'])}.ogg")
    if os.path.exists(mp):
        m = load(mp); m = m if m.shape[1] == 2 else np.repeat(m, 2, 1)
        if len(m) < N: m = loop_bed(m, N)   # longer film than the cue: loop it without its silent tail
        reps = int(np.ceil(N / len(m))); m = np.tile(m, (reps, 1))[:N]; t = np.arange(N) / SR
        m *= np.minimum(1, np.minimum(t / 1.5, (D - t) / 2.5)).clip(0, 1)[:, None]
        g = 10 ** (M.get('gain', -18) / 20); duck = np.ones(N, np.float32); dk = 10 ** (-M.get('duck', 8) / 20)
        for v in vo: s, e = int((v['start'] - .15) * SR), int((v['end'] + .25) * SR); duck[max(0, s):min(N, e)] = dk
        k = int(.25 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same').astype(np.float32)
        mus = m * g * duck[:, None]
    else: sys.stderr.write(f'warning: no music at {mp}\n')
    # ambience beds (events with dur >= 5 s) duck 6 dB under the voice as well
    ad = np.ones(N, np.float32)
    for v in vo: s_, e_ = int((v['start'] - .15) * SR), int((v['end'] + .25) * SR); ad[max(0, s_):min(N, e_)] = .5
    k = int(.25 * SR); ad = np.convolve(ad, np.ones(k) / k, 'same').astype(np.float32); fx += amb * ad[:, None]
    mix = fx * 10 ** (-12 / 20) * 2.2 + voice * 10 ** (-6 / 20) * 2.2 + mus * 4
    mix = np.stack([X.limit(mix[:, 0], .95), X.limit(mix[:, 1], .95)], 1)
    raw = os.path.join(b, 'mix_raw.wav'); sf.write(raw, mix, SR, subtype='FLOAT')
    out = os.path.join(b, 'mix.wav')
    j = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m1 = json.loads(j[j.rindex('{'):j.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m1['input_i']}:measured_TP={m1['input_tp']}:measured_LRA={m1['input_lra']}"
          f":measured_thresh={m1['input_thresh']}:offset={m1['target_offset']}:linear=true,aresample=48000")
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', af, '-ar', '48000', out], check=True)
    os.remove(raw)
    vid = os.path.join(b, f"{F['id']}.mp4"); fin = os.path.join(b, f"{F['id']}_final.mp4")
    if os.path.exists(vid):
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', vid, '-i', out, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', fin], check=True)
    q = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', q)[-1]; TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', q)[-1]
    rep = {'lufs': float(I), 'true_peak': float(TP), 'events': len(ev), 'vo_lines': len(vo), 'final': fin if os.path.exists(fin) else None}
    json.dump(rep, open(os.path.join(b, 'audio_qa.json'), 'w'), indent=1); print(json.dumps(rep))


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('vo', 'mix'): sys.exit(__doc__)
    {'vo': cmd_vo, 'mix': cmd_mix}[sys.argv[1]](sys.argv[2])
