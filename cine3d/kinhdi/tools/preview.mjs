#!/usr/bin/env node
// Render ảnh preview cho tài sản 3D (NV BC TP DC PT HC FX DH-3D).
//   node kinhdi/tools/preview.mjs NV001 NV002 ...  [--w 960 --h 540] [--sheet]   (hoặc --all NV để render mọi ID trong nv.js)
// Ghi kinhdi/previews/<ID>.jpg (nhiều mốc thời gian → ghép ngang thành contact sheet) và kinhdi/previews/<ID>.json (META: tris, buildMs, lỗi).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(KD, '..');
const LEMO = process.env.LEMO_ROOT || '/root/lemo-opuscar'; process.env.PLAYWRIGHT_BROWSERS_PATH ||= '/opt/pw-browsers';
const { chromium } = await import(pathToFileURL(path.join(LEMO, 'node_modules/playwright-core/index.mjs')).href);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const W = +opt('w', 960), H = +opt('h', 540);
let ids = argv.filter((a, i) => /^[A-Z]{2}\d{3}$/.test(a) && argv[i - 1] !== '--all');
const all = opt('all'); if (all) { const src = fs.readFileSync(path.join(KD, all.toLowerCase() + '.js'), 'utf8'); ids = [...new Set([...src.matchAll(new RegExp(`\\b(${all}\\d{3})\\s*:`, 'g'))].map(m => m[1]))]; }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream' };
const server = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]);
  const f = u.startsWith('/node_modules/') ? path.join(LEMO, u) : u.startsWith('/lemo/') ? path.join(LEMO, u.slice(6)) : path.join(ROOT, u);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(b); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const out = path.join(KD, 'previews'); fs.mkdirSync(out, { recursive: true });
let fail = 0;
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  const t0 = Date.now(); let meta = { id, ok: false };
  try {
    await page.goto(`http://127.0.0.1:${port}/kinhdi/preview.html?asset=${id}&w=${W}&h=${H}`);
    await page.waitForFunction(() => window.READY || window.ERROR, null, { timeout: 120000 });
    const err = await page.evaluate(() => window.ERROR); if (err) throw new Error(err);
    meta = { ...(await page.evaluate(() => window.META)), ok: true };
    const frames = [];
    for (const [i, t] of meta.times.entries()) { await page.evaluate(t => window.render(t), t); const f = path.join(out, `.${id}_${i}.jpg`); fs.writeFileSync(f, await page.screenshot({ type: 'jpeg', quality: 88 })); frames.push(f); }
    const dst = path.join(out, `${id}.jpg`);
    if (frames.length === 1) fs.renameSync(frames[0], dst);
    else { // contact sheet: tối đa 4 khung, thu nhỏ còn 1/2 mỗi khung
      const n = frames.length, sc = n > 2 ? 2 : 1;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...frames.flatMap(f => ['-i', f]), '-filter_complex',
        frames.map((_, i) => `[${i}:v]scale=iw/${sc}:ih/${sc}[v${i}]`).join(';') + ';' + frames.map((_, i) => `[v${i}]`).join('') + (n > 2 ? `xstack=inputs=${n}:layout=${n === 3 ? '0_0|w0_0|0_h0' : '0_0|w0_0|0_h0|w0_h0'}` : `hstack=inputs=${n}`), '-q:v', '4', dst]);
      frames.forEach(f => fs.unlinkSync(f));
    }
    meta.renderMs = Date.now() - t0; meta.errors = errs;
    console.log(`OK   ${id} ${meta.name} · ${meta.tris} tris · build ${meta.buildMs} ms · ${meta.renderMs} ms`);
  } catch (e) { fail++; meta.error = String(e.message || e).slice(0, 600); meta.errors = errs; console.log(`FAIL ${id} ${meta.error.split('\n')[0]}`); }
  fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify(meta, null, 1)); await page.close();
}
await browser.close(); server.close(); process.exit(fail ? 1 : 0);
