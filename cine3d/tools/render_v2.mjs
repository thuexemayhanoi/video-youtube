#!/usr/bin/env node
// Cine3D V2 chunk renderer: renders frames [f0, f1) of a film into checkpointed parts that join without re-encoding.
//   node tools/render_v2.mjs <film.json> --f0 0 --f1 900 --dir build/chunks/c00 [--profile FAST] [--fps 24] [--part 150]
//        [--w 1920 --h 1080] [--hold 1] [--heads 15] [--preset medium]
//   node tools/render_v2.mjs <film.json> --probe 12 [--profile …]     cost probe: times a few frames per shot → <dir>/probe.json
//   node tools/render_v2.mjs <film.json> --stills 2,10 [--profile …]  stills for framing review
// Checkpoint/resume: every part (default 150 frames) is its own MP4 + part_<f>.ok (frames, sha256). A re-run (after a timeout,
// a lost runner or session) skips verified parts and continues; a damaged part is rendered again. Frames are deterministic
// (render(t) depends on t only), so parts and chunks rendered on different machines cut together cleanly.
// One video encode per frame, ever: JPEG frame → x264 (BT.601 full range → BT.709 limited, tagged), stitchable headers, fixed
// level/GOP, so assemble_v2.mjs joins every part of every chunk with the concat demuxer and -c copy.
// Env: LEMO_ROOT (three r170 + playwright-core), PLAYWRIGHT_BROWSERS_PATH, CINE3D_GPU=1 for a real GPU.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto';
import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LEMO = process.env.LEMO_ROOT || '/root/lemo-opuscar';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= '/opt/pw-browsers';
const argv = process.argv.slice(2), film = argv.find(a => !a.startsWith('--') && a.endsWith('.json'));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
if (!film) { console.error('usage: render_v2.mjs <film.json> --f0 A --f1 B --dir DIR [--profile P] [--fps N] [--part N] | --probe N | --stills t,t'); process.exit(2); }
const W = +opt('w', 1920), H = +opt('h', 1080), PROFILE = String(opt('profile', 'FAST')).toUpperCase(), FPSO = opt('fps', '');
const PART = Math.max(1, +opt('part', 150)), HOLD = opt('hold', '1') === '1', HEADS = +opt('heads', 15), RETRIES = +opt('retries', 2);
const { PROFILES } = await import(pathToFileURL(path.join(ROOT, 'engine/profiles.js')).href);
const P = PROFILES[PROFILE]; if (!P) { console.error(`unknown profile ${PROFILE} (${Object.keys(PROFILES).join(', ')})`); process.exit(2); }
const PRESET = opt('preset', { FAST: 'fast', BALANCED: 'medium', HIGH: 'medium', CINEMATIC: 'slow' }[PROFILE]);
const filmAbs = path.resolve(process.cwd(), film), filmRel = path.relative(ROOT, filmAbs);
if (filmRel.startsWith('..')) { console.error(`film must live under ${ROOT} (got ${filmAbs})`); process.exit(2); }
const DIR = path.resolve(opt('dir', path.join(path.dirname(filmAbs), 'build', 'v2'))); fs.mkdirSync(DIR, { recursive: true });

// ---- static server (same layout as tools/render.mjs)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); let f;
  if (u.startsWith('/node_modules/')) f = path.join(LEMO, u); else if (u.startsWith('/lemo/')) f = path.join(LEMO, u.slice(6)); else f = path.join(ROOT, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
let shaderError = null;
const { chromium } = await import(pathToFileURL(path.join(LEMO, 'node_modules/playwright-core/index.mjs')).href);
const gpuArgs = process.env.CINE3D_GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let browser = null;
async function openPage() {
  if (!browser || !browser.isConnected()) browser = await chromium.launch({ args: [...gpuArgs, '--disable-dev-shm-usage', '--force-device-scale-factor=1'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error') { const msg=m.text(); console.error('[console]',msg); if(argv.includes('--strict-shaders')&&/Shader Error|VALIDATE_STATUS|COMPILE_STATUS|WebGLProgram.*error|shader.*compil.*error/i.test(msg))shaderError=msg; } });
  const q = new URLSearchParams({ film: filmRel, w: W, h: H, static: 1, profile: PROFILE, hold: HOLD ? 1 : 0 }); if (FPSO) q.set('fps', FPSO);
  await page.goto(`http://127.0.0.1:${port}/index.html?${q}`);
  await page.waitForFunction(() => window.READY || window.ERROR, null, { timeout: 240000 });
  const err = await page.evaluate(() => window.ERROR); if (err) throw new Error(err); if(shaderError)throw new Error('shader compilation failed: '+shaderError);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  // index.html lays the stage out at 1920x1080 CSS px; for previews at another size scale the whole stage (canvas + titles)
  // to the viewport, otherwise the screenshot would be the top-left corner (v1 render.mjs has that limitation)
  if (W !== 1920 || H !== 1080) await page.addStyleTag({ content: `#stage{transform-origin:0 0;transform:scale(${W / 1920},${H / 1080})}` });
  return page;
}
// one round-trip: draw frame t, (optionally) read the head boxes, then capture the composited page (DOM titles included)
const frameAt = async (page, t, heads) => { const h = await page.evaluate(([t, heads]) => { window.render(t); return heads ? window.heads() : null; }, [t, heads]);
  return { jpg: await page.screenshot({ type: 'jpeg', quality: P.jpeg, clip: { x: 0, y: 0, width: W, height: H } }), heads: h }; };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const done = async code => { try { await browser?.close(); } catch {} server.close(); process.exit(code); };

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { console.error(`\n${sig}: stopping (finished parts stay checkpointed)`); done(143); });
let page = await openPage();
const meta = await page.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS, EV: window.EV, TEXTS: window.TEXTS, look: window.FILMDATA.look, shots: window.FILMDATA.shots || [], profile: window.PROFILE, holding: window.HOLDING }));
const fps = meta.FPS, TOTAL = Math.round(meta.DUR * fps);
fs.writeFileSync(path.join(DIR, 'events.json'), JSON.stringify({ dur: meta.DUR, fps, events: meta.EV, lines: meta.TEXTS }, null, 1));

// ---- stills
if (opt('stills')) {
  for (const t of opt('stills').split(',').map(Number)) { const f = path.join(DIR, `still_${PROFILE}_${String(t).padStart(6, '0')}.jpg`); fs.writeFileSync(f, (await frameAt(page, t, false)).jpg); if(shaderError)throw new Error('shader compilation failed: '+shaderError); console.log(f); }
  await done(0);
}
// ---- fingerprint: per-chunk key = static key (plan) + range + scene-state hash of every frame (no drawing; ~ms per frame)
if (opt('fingerprint')) {
  const pf = opt('fingerprint'), plan = JSON.parse(fs.readFileSync(pf, 'utf8')), a0 = Date.now();
  if (plan.fps !== fps) { console.error(`plan fps ${plan.fps} != page fps ${fps} (pass --fps ${plan.fps})`); await done(2); }
  for (const c of plan.chunks) {
    const sigs = await page.evaluate(([a, b, fps]) => { const o = []; for (let f = a; f < b; f++) { window.render(f / fps, true); o.push(window.stateSig()); } return o; }, [c.f0, c.f1, fps]);
    c.key = crypto.createHash('sha256').update(`${plan.static_key}|${c.f0}|${c.f1}|`).update(Buffer.from(new Uint32Array(sigs).buffer)).digest('hex').slice(0, 24);
  }
  plan.fingerprint_s = +((Date.now() - a0) / 1000).toFixed(1);
  fs.writeFileSync(pf, JSON.stringify(plan, null, 1)); console.log(JSON.stringify(plan.chunks.map(c => [c.id, c.key]))); await done(0);
}
// ---- cost probe: median ms of a few frames in each shot (render + read-back + capture), for plan_v2.mjs --probe
if (opt('probe')) {
  const n = +opt('probe'), shots = meta.shots.length ? meta.shots : [{ t0: 0, t1: meta.DUR }], res = [];
  const per = Math.max(1, Math.round(n / shots.length));
  await frameAt(page, 0.01, false);   // warm
  for (const [i, s] of shots.entries()) {
    const ms = [];
    for (let k = 0; k < per; k++) { const t = s.t0 + (s.t1 - s.t0) * (k + .5) / per; const a = Date.now(); await frameAt(page, t, false); ms.push(Date.now() - a); }
    res.push({ shot: i, t0: s.t0, t1: s.t1, ms: ms.sort((a, b) => a - b)[ms.length >> 1] });
  }
  const out = { film: filmRel, look: meta.look, profile: PROFILE, fps, cpus: os.cpus().length, cpu_model: os.cpus()[0].model, shots: res };
  fs.writeFileSync(path.join(DIR, 'probe.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await done(0);
}

// ---- chunk render
const f0 = Math.max(0, +opt('f0', 0)), f1 = Math.min(TOTAL, +opt('f1', TOTAL)); if (!(f1 > f0)) { console.error(`empty range ${f0}..${f1} (film has ${TOTAL} frames)`); await done(2); }
const GOP = 2 * Math.round(fps);
// The encoder contract shared by every part of every chunk (assemble_v2 refuses to stream-copy parts whose headers differ)
// heavy-grain looks get twice the cap: claymation at 16 Mbit/s keeps only SSIM 0.973 (grain-filtered) of the uncapped picture,
// at 32 Mbit/s 0.983; photoreal 0.989 and stylized 0.994 at 16 Mbit/s (measured on the bench clips, docs/V2.md)
const MAXRATE = P.maxrate ? P.maxrate * ({ claymation: 2 }[meta.look] || 1) : 0;
const ENC = ['-c:v', 'libx264', '-preset', PRESET, '-crf', String(P.crf), ...(MAXRATE ? ['-maxrate', `${MAXRATE}M`, '-bufsize', `${2 * MAXRATE}M`] : []), '-profile:v', 'high', '-level:v', '4.1', '-g', String(GOP), '-keyint_min', String(GOP),
  '-sc_threshold', '0', '-bf', '3', '-x264-params', 'stitchable=1', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', String(Math.round(fps) * 1000), '-movflags', '+faststart'];
const VF = 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p';
const ENCSIG = crypto.createHash('sha256').update(JSON.stringify([ENC, VF, W, H, P])).digest('hex').slice(0, 16);   // a part made under other settings is redone
const parts = []; for (let a = f0; a < f1; a += PART) parts.push([a, Math.min(f1, a + PART)]);
const partFile = a => path.join(DIR, `part_${String(a).padStart(7, '0')}.mp4`);
const okFile = a => partFile(a) + '.ok';
const isDone = ([a, b]) => { try { const o = JSON.parse(fs.readFileSync(okFile(a), 'utf8')); return o.frames === b - a && fs.existsSync(partFile(a)) && sha(partFile(a)) === o.sha256 && o.profile === PROFILE && o.fps === fps && o.enc === ENCSIG; } catch { return false; } };
const todo = parts.filter(p => !isDone(p)); const skipped = parts.length - todo.length;
console.log(`chunk ${f0}..${f1} (${f1 - f0} frames @ ${fps} fps, ${meta.look}, ${PROFILE}, hold=${meta.holding}) · ${parts.length} parts, ${skipped} already done`);
const DUMP = opt('dump', ''); if (DUMP) fs.mkdirSync(DUMP, { recursive: true });
const headsLog = fs.createWriteStream(path.join(DIR, 'heads.jsonl'), { flags: 'a' });
const cpu0 = os.cpus().map(c => c.times), t0 = Date.now(); let rendered = 0, retries = 0;

async function renderPart([a, b]) {
  const tmp = partFile(a) + '.tmp.mp4'; fs.rmSync(tmp, { force: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', VF, ...ENC, tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  let ffErr = null; ff.on('error', e => { ffErr = e; }); ff.stdin.on('error', e => { ffErr ??= e; });
  const closed = new Promise(r => ff.on('close', r));
  try {
    for (let f = a; f < b; f++) {
      if (ffErr) throw ffErr;
      const { jpg, heads } = await frameAt(page, f / fps, HEADS > 0 && f % HEADS === 0);
      if(shaderError)throw new Error('shader compilation failed: '+shaderError);
      if (heads) { const t = f / fps, sh = meta.shots.reduce((m, x) => (t >= x.t0 ? x : m), meta.shots[0] || {});   // subject of the shot
        headsLog.write(JSON.stringify({ f, t: +t.toFixed(3), heads, focus: typeof sh.focus === 'string' ? sh.focus : null }) + '\n'); }
      if (DUMP) fs.writeFileSync(path.join(DUMP, `f${String(f).padStart(7, '0')}.jpg`), jpg);   // debug: keep the exact frames sent to the encoder
      if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
      if (++rendered % 30 === 0) { const el = (Date.now() - t0) / 1000; process.stdout.write(`\r${rendered}/${todo.reduce((s, [x, y]) => s + y - x, 0)} frames  ${(el / rendered).toFixed(2)} s/frame   `); }
    }
  } catch (e) { ff.stdin.destroy(); ff.kill('SIGKILL'); await closed; fs.rmSync(tmp, { force: true }); throw e; }
  ff.stdin.end(); const code = await closed; if (code !== 0 || ffErr) { fs.rmSync(tmp, { force: true }); throw new Error(`ffmpeg exit ${code} ${ffErr || ''}`); }
  fs.renameSync(tmp, partFile(a));
  fs.writeFileSync(okFile(a), JSON.stringify({ f0: a, f1: b, frames: b - a, fps, profile: PROFILE, enc: ENCSIG, sha256: sha(partFile(a)) }));
}

for (const p of todo) {
  for (let attempt = 0; ; attempt++) {
    try { await renderPart(p); break; }
    catch (e) {   // a crashed page / lost WebGL context / dead encoder: reopen and redo only this part (bounded)
      console.error(`\npart ${p[0]}..${p[1]} failed (${String(e.message || e).slice(0, 200)})`);
      if (attempt >= RETRIES) { console.error('giving up after retries; finished parts stay checkpointed'); await done(3); }
      retries++; try { await page.close(); } catch {} try { await browser.close(); } catch {} browser = null; page = await openPage();
    }
  }
}
headsLog.end();
const el = (Date.now() - t0) / 1000, cpu1 = os.cpus().map(c => c.times);
const busy = cpu1.reduce((s, c, i) => s + (c.user + c.sys + c.nice) - (cpu0[i].user + cpu0[i].sys + cpu0[i].nice), 0), all = cpu1.reduce((s, c, i) => s + Object.values(c).reduce((x, y) => x + y) - Object.values(cpu0[i]).reduce((x, y) => x + y), 0);
const held = await page.evaluate(() => window.heldFrames());
const stats = { film: filmRel, look: meta.look, profile: PROFILE, fps, f0, f1, frames: f1 - f0, rendered_frames: rendered, skipped_parts: skipped, parts: parts.length, retries,
  held_frames: held, wall_s: +el.toFixed(1), s_per_frame: rendered ? +(el / rendered).toFixed(3) : null, cpu_util: +(busy / Math.max(1, all)).toFixed(2), cpus: os.cpus().length,
  cpu_model: os.cpus()[0].model, gpu: process.env.CINE3D_GPU ? 'gpu' : 'swiftshader (CPU)', encoder: { preset: PRESET, crf: P.crf, maxrate_mbps: MAXRATE, jpeg: P.jpeg, gop: GOP, level: '4.1', stitchable: 1 } };
fs.writeFileSync(path.join(DIR, 'chunk.json'), JSON.stringify(stats, null, 1)); console.log('\n' + JSON.stringify(stats));
await done(0);
