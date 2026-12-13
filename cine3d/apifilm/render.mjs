// Render a scene.html (window.setup / window.renderFrame(t)) to JPEG frames, headless Chromium + SwiftShader.
// usage: node render.mjs <sceneDir> <framesDir> <W> <H> <fps> <seconds> [--times t1,t2,...] [--worker i n]
// Prints "ERR <msg>" for page/console errors and "INFO <msg>" for progress.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [sceneDir, framesDir, W, H, FPS, SECS] = process.argv.slice(2, 8);
const w = +W, h = +H, fps = +FPS, secs = +SECS;
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv.slice(i + 1) : null; };
const tArg = arg('--times'), wArg = arg('--worker');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(sceneDir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  fs.readFile(p.endsWith(path.sep) ? path.join(p, 'index.html') : p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); console.log(`ERR missing file ${req.url}`); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

let frames;
if (tArg) frames = tArg[0].split(',').map((t, i) => ({ t: +t, name: `test_${i}` }));
else {
  const total = Math.round(secs * fps), [wi, wn] = wArg ? [+wArg[0], +wArg[1]] : [0, 1];
  const per = Math.ceil(total / wn), a = wi * per, b = Math.min(total, a + per);
  frames = []; for (let f = a; f < b; f++) frames.push({ t: f / fps, name: `f_${String(f).padStart(5, '0')}` });
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => console.log(`ERR pageerror: ${String(e.message || e).slice(0, 500)}`));
page.on('console', (m) => { if (m.type() === 'error') console.log(`ERR console: ${m.text().slice(0, 500)}`); });
let ok = true;
try {
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => typeof window.setup === 'function' && typeof window.renderFrame === 'function', null, { timeout: 60000 });
  await page.evaluate(() => window.setup(), null);
} catch (e) { console.log(`ERR setup failed: ${String(e.message || e).slice(0, 500)}`); ok = false; }
if (ok) {
  fs.mkdirSync(framesDir, { recursive: true });
  const t0 = Date.now();
  for (const [i, f] of frames.entries()) {
    try {
      await page.evaluate((t) => window.renderFrame(t), f.t);
      await page.screenshot({ path: path.join(framesDir, `${f.name}.jpg`), type: 'jpeg', quality: 94,
        clip: { x: 0, y: 0, width: w, height: h } });
    } catch (e) { console.log(`ERR renderFrame(${f.t.toFixed(3)}): ${String(e.message || e).slice(0, 400)}`); break; }
    if (!tArg && i % 24 === 0) console.log(`INFO ${f.name} ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)} s/frame`);
  }
}
await browser.close(); server.close();
