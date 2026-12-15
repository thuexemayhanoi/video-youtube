#!/usr/bin/env node
// Cine3D V2 planner: splits a film into render chunks at shot boundaries and packs them onto N runners.
//   node tools/plan_v2.mjs <film.json> [--runners 8] [--profile FAST] [--fps 24] [--part 150] [--probe probe.json]
//        [--per-runner 6] [--runner-factor 1.6] [--procs 1] [--out plan.json] [--target-min 60] [--calibration 1.15] [--slow-factor 1.33] [--speed 1]
// Cost model (seconds per output frame on one free GitHub runner, 4 vCPU, SwiftShader):
//   base[look] (measured, run 48596601433, HIGH 30 fps) × profile factor[look] (Actions bench, docs/V2.md) × calibration
//   × hold factor for stepped looks (only fresh steps render: claymation 12 steps/s → 1/2 of frames at 24 fps, 2/5 at 30 fps)
//   or, with --probe (tools/render_v2.mjs --probe), the measured ms of each shot × --runner-factor.
// Chunks: consecutive shots are merged up to ~total/(runners × per-runner) frames; a longer shot is cut into equal pieces
// (frames are deterministic, so a cut inside a shot is seamless). Bins: longest-processing-time first onto the least loaded
// runner, which keeps the slowest runner within 4/3 of the optimum. --target-min suggests the runner count for a deadline.
// --procs: render processes per runner (each its own Chromium + SwiftShader GPU process, ~1.5 GB RAM each). Useful only where
// one process leaves cores idle (see SPEED; docs/V2.md); on free GitHub runners keep 1.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
// Wall-time speed-up of N render processes on one machine. On a free GitHub runner one Chromium/SwiftShader process already
// keeps 3.6 of 4 vCPUs busy, and 2 processes gave 0.99-1.07x (bench run 49059385541, three looks), so it counts as 1 there.
// On the local 4-vCPU box one process used ~1.25 cores and 2 / 3 / 4 processes gave 1.65x / 2.13x / 2.53x: pass
// --speed 1.65 (or the matching value) when planning for such a machine.
const SPEED = n => (n >= 2 ? +opt('speed', 1) : 1);
// --rebin plan.json --cached names.txt: after fingerprinting, drop chunks whose key is already stored (asset <key>.tar[.enc])
// and pack only the rest onto the runners again (LPT). Used by the workflow between fingerprint and render.
if (argv.includes('--rebin')) {
  const pf = opt('rebin'), P = JSON.parse(fs.readFileSync(pf, 'utf8')), have = new Set(fs.readFileSync(opt('cached'), 'utf8').split(/\s+/).filter(Boolean));
  for (const c of P.chunks) c.cached = have.has(`${c.key}.tar`) || have.has(`${c.key}.tar.enc`);
  const todo = P.chunks.filter(c => !c.cached), n = Math.min(+opt('runners', P.runners), todo.length);
  P.bins = Array.from({ length: n }, (_, i) => ({ bin: i, chunks: [], est_s: 0 }));
  for (const c of [...todo].sort((a, b) => b.est_s - a.est_s)) { const b = P.bins.reduce((m, x) => x.est_s < m.est_s ? x : m); b.chunks.push(c.id); b.est_s = +(b.est_s + c.est_s).toFixed(1); }
  for (const b of P.bins) b.chunks.sort();
  P.matrix = { bin: P.bins.map(b => b.bin) }; P.cached_chunks = P.chunks.length - todo.length;
  P.est_makespan_s = Math.round(Math.max(0, ...P.bins.map(b => b.est_s)) / SPEED(P.procs || 1)); P.est_makespan_min = +(P.est_makespan_s / 60).toFixed(1);
  P.est_makespan_slow_min = +(P.est_makespan_min * (P.slow_factor || 1.33)).toFixed(1);
  fs.writeFileSync(pf, JSON.stringify(P, null, 1));
  console.log(JSON.stringify({ cached: P.cached_chunks, to_render: todo.length, bins: P.bins.map(b => `${b.bin}:${b.chunks.length}ch/${Math.round(b.est_s)}s`) }));
  process.exit(0);
}
const film = argv.find(a => a.endsWith('.json') && !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--probe' && argv[argv.indexOf(a) - 1] !== '--out');
if (!film) { console.error('usage: plan_v2.mjs <film.json> [--runners N] [--profile P] [--fps N] [--part N] [--probe probe.json] [--out plan.json]'); process.exit(2); }
const F = JSON.parse(fs.readFileSync(film, 'utf8'));
const PROFILE = String(opt('profile', 'FAST')).toUpperCase(), fps = +opt('fps', F.fps || 30), PART = +opt('part', 150);
const PROCS = Math.max(1, Math.min(4, +opt('procs', 1)));
const RUNNERS = Math.max(1, Math.min(20, +opt('runners', 8))), PER = Math.max(1, +opt('per-runner', Math.max(6, 3 * PROCS))), RF = +opt('runner-factor', 1.6);
const LOOKS = { stylized: 1.67, lowpoly: 3.02, celshaded: 2.11, claymation: 1.81, photoreal: 4.34 };   // s/frame, v1 HIGH on Actions
const PROF = {                     // V2 profile / V2 HIGH, measured on Actions (bench run 49059385541, docs/bench_v2_actions)
  FAST: { stylized: .75, lowpoly: .8, celshaded: .78, claymation: .81, photoreal: .61 },
  BALANCED: { stylized: .97, lowpoly: .96, celshaded: 1, claymation: .96, photoreal: .75 },
  HIGH: {}, CINEMATIC: { stylized: 1.25, lowpoly: 1.2, celshaded: 1.2, claymation: 1.25, photoreal: 1.2 } };
const lookId = F.look in LOOKS ? F.look : 'stylized', stepFps = { claymation: 12 }[F.look] || (F.lookOverride && F.lookOverride.fps) || 0;
const capture = .12;   // share of a frame that is not scene rendering (grade, read-back, JPEG): paid on held frames too
const holdF = stepFps && stepFps < fps ? capture + (1 - capture) * stepFps / fps : 1;
// Checked against two distributed 10-min runs of the stylized bench film at 24 fps on 4 runners:
// 49023708265 (BALANCED, 2 processes = 1×) and 49062446118 (FAST, 1 process). Measured s/frame of the 8 runners against the uncalibrated model: 0.86-1.53,
// mean 1.16, set by the CPU each job draws (AMD EPYC 9V45 fastest; EPYC 9V74, Intel Xeon 6975P-C ~ +5-10 %; EPYC 7763 and
// Intel Xeon Platinum 8573C up to +55 %; same CPU: FAST/BALANCED 0.76, as the bench says). So --calibration defaults to 1.15
// (typical runner) and est_makespan_slow_min (× --slow-factor 1.33) is the makespan when the longest bin lands on the slowest
// CPU seen; plan deadlines on the slow figure.
const CAL = +opt('calibration', 1.15), SLOW = +opt('slow-factor', 1.33);
const perFrame = LOOKS[lookId] * (PROF[PROFILE]?.[lookId] ?? 1) * holdF * CAL;
const probe = opt('probe') ? JSON.parse(fs.readFileSync(opt('probe'), 'utf8')) : null;

const TOTAL = Math.round(F.dur * fps), shots = (F.shots && F.shots.length ? F.shots : [{ t0: 0, t1: F.dur }]);
const segs = shots.map((s, i) => ({ shot: i, f0: Math.round(s.t0 * fps), f1: i + 1 < shots.length ? Math.round(shots[i + 1].t0 * fps) : TOTAL }))
  .filter(s => s.f1 > s.f0);
if (segs.length && segs[0].f0 > 0) segs[0].f0 = 0;
const cost = s => { const pr = probe && probe.shots.find(x => x.shot === s.shot);
  return (s.f1 - s.f0) * (pr ? pr.ms / 1000 * RF * (probe.profile === PROFILE ? 1 : (PROF[PROFILE]?.[lookId] ?? 1) / (PROF[probe.profile]?.[lookId] ?? 1)) : perFrame); };

// ---- chunks
const target = Math.max(PART, Math.ceil(TOTAL / (RUNNERS * PER)));
const chunks = []; let cur = null;
const close = () => { if (cur) chunks.push(cur); cur = null; };
for (const s of segs) {
  const len = s.f1 - s.f0;
  if (len > target * 1.5) {   // long shot: equal pieces
    close(); const n = Math.ceil(len / target);
    for (let k = 0; k < n; k++) { const a = s.f0 + Math.round(len * k / n), b = s.f0 + Math.round(len * (k + 1) / n); chunks.push({ f0: a, f1: b, shots: [s.shot], est_s: cost(s) * (b - a) / len }); }
    continue;
  }
  if (cur && cur.f1 - cur.f0 + len > target * 1.25) close();
  if (!cur) cur = { f0: s.f0, f1: s.f0, shots: [], est_s: 0 };
  cur.f1 = s.f1; cur.shots.push(s.shot); cur.est_s += cost(s);
}
close();
chunks.forEach((c, i) => { c.id = `c${String(i).padStart(3, '0')}`; c.est_s = +c.est_s.toFixed(1); });

// ---- bins (LPT)
const bins = Array.from({ length: Math.min(RUNNERS, chunks.length) }, (_, i) => ({ bin: i, chunks: [], est_s: 0 }));
for (const c of [...chunks].sort((a, b) => b.est_s - a.est_s)) { const b = bins.reduce((m, x) => x.est_s < m.est_s ? x : m); b.chunks.push(c.id); b.est_s = +(b.est_s + c.est_s).toFixed(1); }
for (const b of bins) b.chunks.sort();
const total = chunks.reduce((s, c) => s + c.est_s, 0), makespan = Math.max(...bins.map(b => b.est_s)) / SPEED(PROCS);
// static fingerprint of everything that shapes every frame (engine, renderer, encoder contract, look/set/cast definitions);
// render_v2.mjs --fingerprint adds the per-frame scene state of each chunk, so only chunks whose pictures change re-render
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const h = crypto.createHash('sha256');
for (const f of ['index.html', 'tools/render_v2.mjs', ...fs.readdirSync(path.join(ROOT, 'engine')).filter(n => n.endsWith('.js')).sort().map(n => 'engine/' + n)])
  h.update(f).update(fs.readFileSync(path.join(ROOT, f)));
if (Object.values(F.cast || {}).some(s => s.asset)) {
  for (const f of ['ocean/assets/hero-assets.json','ocean/assets/hero-shark-v3.glb']) h.update(f).update(fs.readFileSync(path.join(ROOT,f)));
}
h.update(JSON.stringify([F.look, F.lookOverride, F.set, F.setOptions, F.cast, F.attach, F.cine, F.cineKey, PROFILE, fps, opt('w', 1920), opt('h', 1080), PART]));
const plan = { film: path.basename(film), film_path: path.relative(ROOT, path.resolve(film)), id: F.id, look: F.look, profile: PROFILE, fps, frames: TOTAL, dur: F.dur, part: PART, runners: bins.length, procs: PROCS,
  static_key: h.digest('hex').slice(0, 24), cost_model: probe ? `probe × ${RF}` : `${LOOKS[lookId]} s/f × ${PROF[PROFILE]?.[lookId] ?? 1} × hold ${holdF.toFixed(2)}`,
  est_total_runner_s: Math.round(total), est_makespan_s: Math.round(makespan), est_makespan_min: +(makespan / 60).toFixed(1), slow_factor: SLOW, est_makespan_slow_min: +(makespan * SLOW / 60).toFixed(1), chunks, bins,
  matrix: { bin: bins.map(b => b.bin) } };
const tmin = +opt('target-min', 0);
if (tmin) plan.suggest_runners = Math.min(20, Math.ceil(total * SLOW / SPEED(PROCS) / (tmin * 60) * 1.1));   // slow CPU, +10 % packing / start-up
const out = opt('out'); if (out) fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(JSON.stringify({ ...plan, chunks: plan.chunks.length, bins: plan.bins.map(b => `${b.bin}:${b.chunks.length}ch/${Math.round(b.est_s)}s`) }));
