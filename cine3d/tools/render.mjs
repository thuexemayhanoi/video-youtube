#!/usr/bin/env node
// Cine3D renderer: headless Chromium (SwiftShader WebGL2 on CPU, or the GPU when one exists) → JPEG frames → ffmpeg.
//   node tools/render.mjs films/stylized/film.json [--out out.mp4] [--from s] [--to s] [--workers 2] [--w 1920 --h 1080]
//                         [--stills 0,5,12.5] [--crf 18] [--events build/events.json]
// Env: LEMO_ROOT (default /root/lemo-opuscar: three r170 + playwright-core in node_modules, assets under /lemo/),
//      PLAYWRIGHT_BROWSERS_PATH (default /opt/pw-browsers), CINE3D_GPU=1 to use a real GPU instead of SwiftShader.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LEMO = process.env.LEMO_ROOT || '/root/lemo-opuscar';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= '/opt/pw-browsers';
const { chromium } = await import(pathToFileURL(path.join(LEMO, 'node_modules/playwright-core/index.mjs')).href);

const argv = process.argv.slice(2), film = argv.find(a => !a.startsWith('--') && a.endsWith('.json'));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
if (!film) { console.error('usage: render.mjs films/<id>/film.json [--out x.mp4] [--from s] [--to s] [--workers n] [--stills t,t]'); process.exit(2); }
const W = +opt('w', 1920), H = +opt('h', 1080), workers = +opt('workers', 1), crf = opt('crf', '18');
const filmDir = path.dirname(path.resolve(ROOT, film)), build = path.join(filmDir, 'build'); fs.mkdirSync(build, { recursive: true });

// ---- static server: / → cine3d, /node_modules/ → Lemo node_modules (three), /lemo/ → Lemo repo (fonts, Poly Haven assets)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]); let f;
  if (u.startsWith('/node_modules/')) f = path.join(LEMO, u); else if (u.startsWith('/lemo/')) f = path.join(LEMO, u.slice(6)); else f = path.join(ROOT, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;

const args = process.env.CINE3D_GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: [...args, '--disable-dev-shm-usage', '--force-device-scale-factor=1'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('[page]', e.message)); page.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html?film=${encodeURIComponent(path.relative(ROOT, path.resolve(ROOT, film)))}&w=${W}&h=${H}&static=1`);
  await page.waitForFunction(() => window.READY || window.ERROR, null, { timeout: 180000 });
  const err = await page.evaluate(() => window.ERROR); if (err) throw new Error(err);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  return page;
}
const shot = (page, t) => page.evaluate(t => window.render(t), t).then(() => page.screenshot({ type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: W, height: H } }));

const first = await openPage();
const meta = await first.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS, EV: window.EV, TEXTS: window.TEXTS, look: window.FILMDATA.look }));
fs.writeFileSync(path.join(build, 'events.json'), JSON.stringify({ dur: meta.DUR, fps: meta.FPS, events: meta.EV, lines: meta.TEXTS }, null, 1));

const stills = opt('stills');
if (stills) {
  for (const t of stills.split(',').map(Number)) { const t0 = Date.now(); const b = await shot(first, t); const f = path.join(build, `still_${String(t).padStart(5, '0')}.jpg`); fs.writeFileSync(f, b); console.log(`still t=${t}s ${Date.now() - t0} ms → ${f}`); }
  await browser.close(); server.close(); process.exit(0);
}

const fps = meta.FPS, from = +opt('from', 0), to = Math.min(+opt('to', meta.DUR), meta.DUR);
const f0 = Math.round(from * fps), f1 = Math.round(to * fps), total = f1 - f0;
const out = path.resolve(opt('out', path.join(build, 'video.mp4')));
const pages = [first]; for (let i = 1; i < workers; i++) pages.push(await openPage());
const per = Math.ceil(total / workers), t0 = Date.now(); let done = 0;
const cpu0 = os.cpus().map(c => c.times);
const segs = await Promise.all(pages.map(async (page, w) => {
  const a = f0 + w * per, b = Math.min(f1, a + per); if (a >= b) return null;
  const seg = workers > 1 ? path.join(build, `seg_${w}.mp4`) : out;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf,
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    const buf = await shot(page, f / fps); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++done % 30 === 0 || done === total) { const el = (Date.now() - t0) / 1000; process.stdout.write(`\r${done}/${total} frames  ${(el / done).toFixed(2)} s/frame  eta ${((total - done) * el / done / 60).toFixed(1)} min   `); }
  }
  ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r())); return seg;
}));
if (workers > 1) {
  const list = path.join(build, 'segs.txt'); fs.writeFileSync(list, segs.filter(Boolean).map(s => `file '${s}'`).join('\n'));
  await new Promise((r, j) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' }).on('close', c => c ? j(new Error('concat')) : r()));
  segs.filter(Boolean).forEach(s => fs.unlinkSync(s));
}
const el = (Date.now() - t0) / 1000, cpu1 = os.cpus().map(c => c.times);
const busy = cpu1.reduce((s, c, i) => s + (c.user + c.sys + c.nice) - (cpu0[i].user + cpu0[i].sys + cpu0[i].nice), 0), all = cpu1.reduce((s, c, i) => s + Object.values(c).reduce((x, y) => x + y) - Object.values(cpu0[i]).reduce((x, y) => x + y), 0);
const stats = { film, look: meta.look, frames: total, seconds: +(total / fps).toFixed(2), wall_s: +el.toFixed(1), s_per_frame: +(el / total).toFixed(3), realtime_factor: +(el / (total / fps)).toFixed(2),
  workers, w: W, h: H, cpu_util: +(busy / all).toFixed(2), cpus: os.cpus().length, cpu_model: os.cpus()[0].model, gpu: process.env.CINE3D_GPU ? 'gpu' : 'swiftshader (CPU)' };
fs.writeFileSync(path.join(build, 'render_stats.json'), JSON.stringify(stats, null, 1)); console.log('\n' + JSON.stringify(stats));
await browser.close(); server.close();
