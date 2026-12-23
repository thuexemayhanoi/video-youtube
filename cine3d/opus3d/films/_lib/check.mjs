// node check.mjs films/<phim> — kiểm mọi khung hình: chủ thể trong khung, không bị che, không quay vào tường
import fs from 'fs'; import { pathToFileURL } from 'url'; const { openDemo, closeServer } = await import(pathToFileURL(process.env.LIB + '/core/render/page.mjs')); const dir = process.argv[2];
const { browser, page } = await openDemo(dir, { w: 640, h: 360, q: 'q=draft', warnings: false });
const F = JSON.parse(fs.readFileSync(`${dir}/film.json`)); const bad = []; let n = 0;
for (const s of F.shots) { if (s.intro) continue; for (const u of [.12, .5, .88]) { const t = s.t0 + (s.t1 - s.t0) * u; const r = await page.evaluate(t => window.__check(t), t); n++; if (r.bad.length || r.miss.length || r.all && !r.seen && s.type !== 'ins' || r.wall < .9) bad.push({ ...r, u, scene: F.scenes[s.scene].name }); } }
const by = {}; for (const b of bad) (by[b.idx] ||= []).push(b); console.log(`${dir}: ${F.shots.length} khung hình, ${n} điểm kiểm, ${Object.keys(by).length} khung có vấn đề`);
for (const [i, L] of Object.entries(by)) console.log(`#${i} ${L[0].t}s [${L[0].scene}] ${L[0].type} ${L[0].subj} → ${L.map(b => `${b.u}:${[...b.bad, ...b.miss.map(x => x + ':vắng'), b.all && !b.seen ? 'TRỐNG' : '', b.wall < .9 ? 'tường' + b.wall : ''].filter(Boolean).join('+')}`).join(' | ')}`);
await browser.close(); closeServer();
