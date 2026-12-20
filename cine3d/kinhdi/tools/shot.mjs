#!/usr/bin/env node
// Render một clip MP4 chuyển động thật (không phải ảnh tĩnh) cho 1 tài sản hoặc 1 shot của pilot.
//   node kinhdi/tools/shot.mjs --asset HC003 --dur 4 [--fps 24 --w 1280 --h 720 --t0 0]
//        [--cam '{"keys":[{"t":0,"pos":[..],"aim":[..],"fov":40},{"t":4,...}],"shake":.01}'] [--fx FX001,FX003] [--opts '{..}']
//        [--out kinhdi/clips/HC003.mp4]
// Mỗi khung gọi window.render(t0 + i/fps) rồi chụp JPEG, đẩy thẳng vào FFmpeg (libx264, yuv420p, BT.709).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(KD, '..');
const LEMO = process.env.LEMO_ROOT || '/root/lemo-opuscar'; process.env.PLAYWRIGHT_BROWSERS_PATH ||= '/opt/pw-browsers';
const { chromium } = await import(pathToFileURL(path.join(LEMO, 'node_modules/playwright-core/index.mjs')).href);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const ID = opt('asset'), DUR = +opt('dur', 4), FPS = +opt('fps', 24), W = +opt('w', 1280), H = +opt('h', 720), T0 = +opt('t0', 0);
const OUT = path.resolve(opt('out', path.join(KD, 'clips', `${ID}.mp4`))); fs.mkdirSync(path.dirname(OUT), { recursive: true });
const qs = new URLSearchParams({ asset: ID, w: W, h: H }); for (const k of ['cam', 'fx', 'opts']) if (opt(k)) qs.set(k, opt(k));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream' };
const server = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]);
  const f = u.startsWith('/node_modules/') ? path.join(LEMO, u) : u.startsWith('/lemo/') ? path.join(LEMO, u.slice(6)) : path.join(ROOT, u);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = [];
page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
const t0 = Date.now(); let code = 0;
try {
  await page.goto(`http://127.0.0.1:${port}/kinhdi/preview.html?${qs}`);
  await page.waitForFunction(() => window.READY || window.ERROR, null, { timeout: 180000 });
  const err = await page.evaluate(() => window.ERROR); if (err) throw new Error(err);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS);
  for (let i = 0; i < N; i++) {
    await page.evaluate(t => window.render(t), T0 + i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); code = await new Promise(r => ff.on('close', r));
  const meta = { ...(await page.evaluate(() => window.META)), out: path.relative(ROOT, OUT), dur: DUR, fps: FPS, w: W, h: H, renderMs: Date.now() - t0, errors: errs };
  fs.writeFileSync(OUT.replace(/\.mp4$/, '.json'), JSON.stringify(meta, null, 1));
  console.log(`OK   ${ID} → ${meta.out} · ${N} khung · ${(meta.renderMs / 1000).toFixed(1)} s${errs.length ? ' · lỗi console: ' + errs.length : ''}`);
} catch (e) { code = 1; console.log(`FAIL ${ID} ${String(e.message || e).split('\n')[0]}`); }
await browser.close(); server.close(); process.exit(code ? 1 : 0);
