#!/usr/bin/env node
// Xuất cảnh của phim tại thời điểm t ra GLB + meta.json để Blender (Cycles) render ảnh poster/thumbnail chất lượng cao.
//   node tools/export_glb.mjs <film> <t> --q 'style=photoreal' --out /tmp/scene   → /tmp/scene.glb + /tmp/scene.json
import fs from 'fs'; import path from 'path'; import os from 'os';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const LIB = process.env.LIB || process.env.LEMO_OPUSCAR_HOME || path.join(os.homedir(), 'lemo-opuscar');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const [film, t] = args; const out = path.resolve(opt('--out', path.join(film, 'out', `scene_${t}`)));
const { browser, page } = await openDemo(path.resolve(film), { q: opt('--q', ''), w: 1920, h: 1080 });
const r = await page.evaluate(async tt => { window.render(tt); return await window.__opus3dExport(); }, +t);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out + '.glb', Buffer.from(r.b64, 'base64')); fs.writeFileSync(out + '.json', JSON.stringify(r.meta, null, 1));
console.log(`${out}.glb (${(fs.statSync(out + '.glb').size / 1e6).toFixed(1)} MB) + ${out}.json`);
await browser.close(); closeServer(); process.exit(0);
