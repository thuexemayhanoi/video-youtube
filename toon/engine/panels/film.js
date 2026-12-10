// film.js — Toon Universe panel-film player for the two image-generated styles (original code, MIT).
//   manga-panels   black-and-white manga page: screentone art, slanted gutters, right-to-left panel order,
//                  vertical-free English balloons, katakana sound effects slammed letter by letter, one spot colour
//   comic-history  a comic page on a table: cut-paper figures with card edges and cast shadows, printed colour,
//                  paper caption boxes, year/place tags pasted at the top left, English shouts
// timeline.json (shots, lines, beats) + art/manifest.json (screened/keyed generated art) → render(t), any frame in any order.
import { clamp, lerp, hash, TAU, ss, eio, back, eo } from '/core/lib.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
const QS = new URLSearchParams(location.search);
const W = 1920, H = 1080, q12 = t => Math.floor(t * 12 + 1e-6) / 12;
const TL = await (await fetch('timeline.json')).json();
const LIPS = await (await fetch('lips.json')).json();
const ART = await (await fetch('art/manifest.json')).json();
const MG = TL.style === 'manga-panels';
const CAST = Object.fromEntries(TL.cast.map(c => [c.id, c]));
for (const sc of TL.scenes) sc.bl = TL.beats.filter(b => b.scene === sc.id);
const find = (arr, t) => { let lo = 0, hi = arr.length - 1, r = arr[0]; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].t0 <= t) { r = arr[m]; lo = m + 1; } else hi = m - 1; } return r; };

// —— palette ——
const P = MG ? { paper: '#F3F0E8', ink: '#121212', acc: ART.acc || '#F03C1E', table: '#F3F0E8', box: '#F3F0E8' }
             : { paper: '#F1E8D2', ink: '#2B2219', acc: '#C8463A', table: '#7B6A57', box: '#F5E9C4' };
const F = MG ? { say: '900 44px "Noto Serif"', sayB: '"Noto Serif"', shout: '900 64px "Noto Sans"', box: '700 38px "Noto Serif"', sfx: '"Dela Gothic One"', small: 'italic 800 34px "Barlow Condensed"', title: '900 120px "Noto Sans"' }
             : { say: '400 44px "Lilita One"', sayB: '"Lilita One"', shout: '400 62px "Lilita One"', box: '400 36px "Old Standard TT"', sfx: '"Lilita One"', small: '400 34px "IM Fell English SC"', title: '400 118px "IM Fell English SC"' };

// —— images ——
const IMG = {};
async function load(file) { if (!file || IMG[file]) return; const im = new Image(); im.src = 'art/' + file; await im.decode(); IMG[file] = im; }
const files = new Set();
for (const s of Object.values(ART.sets || {})) files.add(s.file);
for (const f of Object.values(ART.figs || {})) { if (f.body) files.add(f.body.file); for (const b of Object.values(f.bust || {})) files.add(b.file); }
for (const s of Object.values(ART.ins || {})) files.add(s.file);
if (ART.cover) files.add(ART.cover.file);
await Promise.all([...files].map(load));
const img = f => f && IMG[f];

// —— offscreen helpers: paper grain, tone patterns ——
function off(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const GRAIN = (() => { const c = off(512, 512), x = c.getContext('2d'), im = x.createImageData(512, 512), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = 128 + (hash(i * .173) - .5) * 70; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } x.putImageData(im, 0, 0); return c; })();
const TONE = {};
function dotTone(cell = 8, cov = .35) {   // 45° AM dot screen tile, ink on transparent
  const k = cell + ':' + cov; if (TONE[k]) return TONE[k];
  const s = Math.round(cell * Math.SQRT2) * 2, c = off(s, s), x = c.getContext('2d'); x.fillStyle = P.ink;
  const r = Math.sqrt(cov / Math.PI) * cell;
  for (const [px, py] of [[0, 0], [s / 2, s / 2], [s, 0], [0, s], [s, s]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  return (TONE[k] = g.createPattern(c, 'repeat'));
}

// —— page layout: 2×2 panels of 16:9, one page per ≤4 shots of the same scene ——
const M = 70, G = 44, PW = 1920, PH = 1080, PAGE_W = 2 * M + 2 * PW + G, PAGE_H = 2 * M + 2 * PH + G;
const SL = MG ? 34 : 0;   // slant of the vertical gutter (manga energy)
const pages = []; let cur = null;
TL.shots.forEach((s, i) => {
  const full = s.type === 'title' || s.type === 'end';
  if (full || !cur || cur.full || cur.shots.length >= 4 || cur.scene !== s.scene) { cur = { shots: [], scene: s.scene, full }; pages.push(cur); }
  s.page = pages.length - 1; s.slot = cur.shots.length; cur.shots.push(s); s.idx = i;
});
function slotRect(slot) {          // reading order: manga right→left, comic left→right
  const r = slot >> 1, c0 = slot & 1, c = MG ? 1 - c0 : c0;
  return { x: M + c * (PW + G), y: M + r * (PH + G), w: PW, h: PH };
}
function slotPoly(slot) {          // panel outline in page space (slanted inner gutter for manga)
  const R = slotRect(slot), r = slot >> 1, c = MG ? 1 - (slot & 1) : (slot & 1);
  const tilt = SL * (r ? -1 : 1);
  let [x0, y0, x1, y1] = [R.x, R.y, R.x + R.w, R.y + R.h];
  if (c === 0) return [[x0, y0], [x1 + tilt, y0], [x1 - tilt, y1], [x0, y1]];
  return [[x0 + tilt, y0], [x1, y0], [x1, y1], [x0 - tilt, y1]];
}

// —— which beats/lines matter for a shot ——
const sceneOf = id => TL.scenes.find(s => s.id === id);
function linesIn(s) { return TL.lines.filter(l => l.t1 > s.t0 && l.t0 < s.t1); }

// —— figure placement inside a panel ——
const EMO = { neutral: 'neutral', deadpan: 'neutral', confused: 'neutral', happy: 'happy', smug: 'happy', tender: 'happy', angry: 'angry', panic: 'surprised', surprised: 'surprised', sad: 'sad' };
function emoAt(cid, sc, t) { let e = 'neutral'; for (const b of sc.bl) { if (b.t0 > t) break; if (b.who === cid && b.emo) e = b.emo; } return EMO[e] || 'neutral'; }
function presence(cid, sc, t) {    // {on, dx}: entrances/exits slide in from the side
  let on = sc.start_present[cid] !== false, dx = 0;
  for (const b of sc.bl) {
    if (b.t0 > t) break; if (b.who !== cid) continue;
    if (b.act === 'enter_l' || b.act === 'enter_r') { on = true; if (t < b.t1) dx = (1 - ss((t - b.t0) / (b.t1 - b.t0))) * (b.act === 'enter_l' ? -1400 : 1400); }
    if (b.act === 'exit_l' || b.act === 'exit_r') { if (t >= b.t1) on = false; else dx = ss((t - b.t0) / (b.t1 - b.t0)) * (b.act === 'exit_l' ? -1400 : 1400); }
  }
  return { on, dx };
}
function actAt(cid, sc, t) { for (const b of sc.bl) { if (b.t0 > t) break; if (b.who === cid && b.act && t < b.t1) return { act: b.act, u: (t - b.t0) / (b.t1 - b.t0) }; } return null; }
function talkAmp(cid, t) {
  const L = find(TL.lines, t); if (!L || L.who !== cid || L.off || t < L.t0 || t >= L.t1) return 0;
  const a = LIPS[L.lid] || []; return a[Math.min(a.length - 1, Math.max(0, Math.floor((q12(t) - L.t0) * 24)))] || 0;
}
function motion(cid, sc, t) {      // small performance on twos: bob while talking, hops, shakes
  const tq = q12(t), A = actAt(cid, sc, t); let x = 0, y = 0, r = 0, s = 1;
  const amp = talkAmp(cid, t); y -= amp * 10; r += Math.sin(tq * 5 + cid.length) * amp * .012;
  if (A) {
    const u = A.u;
    if (A.act === 'jump' || A.act === 'hop') y -= Math.sin(clamp(u) * Math.PI) * (A.act === 'jump' ? 140 : 60);
    if (A.act === 'shake' || A.act === 'jitter') x += Math.sin(tq * 60) * 14;
    if (A.act === 'nod') y += Math.max(0, Math.sin(u * TAU * 2)) * 14;
    if (A.act === 'armsup' || A.act === 'point') s = 1 + .04 * Math.sin(clamp(u * 3) * Math.PI);
    if (A.act === 'facepalm' || A.act === 'shrug') r += Math.sin(u * Math.PI) * .05;
    if (A.act === 'sleep') r += -.06;
  }
  return { x, y, r, s };
}

// —— drawing primitives ——
function poly(pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
function cover(im, x, y, w, h, fx = .5, fy = .5, z = 1) {   // draw image to cover the box, focus point fx,fy, extra zoom z
  if (!im) { g.fillStyle = P.paper; g.fillRect(x, y, w, h); return; }
  const k = Math.max(w / im.width, h / im.height) * z, iw = im.width * k, ih = im.height * k;
  g.drawImage(im, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih);
}
function shadowed(fn, dx, dy, blur, alpha) {
  if (MG) { fn(); return; }
  g.save(); g.shadowColor = `rgba(30,20,10,${alpha})`; g.shadowOffsetX = dx; g.shadowOffsetY = dy; g.shadowBlur = blur; fn(); g.restore();
}
function figure(cid, kind, emo, x, footY, height, flip, mo) {   // kind 'body' (feet at footY) or 'bust' (bottom edge at footY)
  const f = ART.figs[cid]; if (!f) return null;
  const a = kind === 'bust' ? (f.bust[emo] || f.bust.neutral || f.body) : f.body; if (!a) return null;
  const im = img(a.file); if (!im) return null;
  const [bx0, by0, bx1, by1] = a.bbox || [0, 0, im.width, im.height];
  const k = height / (by1 - by0) * (mo ? mo.s : 1), w = (bx1 - bx0) * k;
  g.save(); g.translate(x + (mo ? mo.x : 0), footY + (mo ? mo.y : 0)); g.rotate(mo ? mo.r : 0); if (flip) g.scale(-1, 1);
  shadowed(() => g.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, -w / 2, -(by1 - by0) * k, w, (by1 - by0) * k), 14, 16, 6, .42);
  g.restore();
  const head = a.head || [(bx0 + bx1) / 2, by0 + (by1 - by0) * .12];
  const hx = (head[0] - (bx0 + bx1) / 2) * k * (flip ? -1 : 1);
  return { hx: x + (mo ? mo.x : 0) + hx, hy: footY + (mo ? mo.y : 0) - (by1 - head[1]) * k, top: footY - (by1 - by0) * k, w, hr: clamp(w * (kind === 'bust' ? .3 : .22), 60, 330) };
}

// —— panel content (page space, clipped to the panel) ——
function panelContent(s, R, t) {
  const sc = sceneOf(s.scene), set = ART.sets[sc.set], u = t - s.t0, dur = Math.max(.5, s.t1 - s.t0);
  const push = 1 + .05 * eio(clamp(u / Math.max(4, dur)));
  const heads = {};
  if (s.type === 'insert') {
    const ins = ART.ins[s.prop] || ART.ins[s.label] || null;
    cover(img(ins && ins.file) || img(set && set.file), R.x, R.y, R.w, R.h, .5, .5, push * (ins ? 1 : 1.6));
    if (s.label) captionBox(s.label, R.x + R.w / 2, R.y + 110, 'center');
    return heads;
  }
  const people = sc.cast.filter(c => presence(c, sc, t).on);
  if (s.type === 'wide' || !s.on || !s.on.length) {
    cover(img(set && set.file), R.x, R.y, R.w, R.h, .5, .5, push);
    const order = people.slice().sort((a, b) => (sc.block[a] || 960) - (sc.block[b] || 960));
    order.forEach(cid => {
      const pr = presence(cid, sc, t), small = CAST[cid].kind === 'creature';
      const x = R.x + (sc.block[cid] || 960) + pr.dx, hgt = (small ? .3 : .66) * R.h * (CAST[cid].h ? clamp(CAST[cid].h / 270, .8, 1.15) : 1);
      const flip = (sc.block[cid] || 960) > 960;
      const h = figure(cid, 'body', emoAt(cid, sc, t), x, R.y + R.h * .97, hgt, flip, motion(cid, sc, t)); if (h) heads[cid] = h;
    });
  } else if (s.type === 'two') {
    const on = s.on.slice(0, 2);
    const mid = on.reduce((a, c) => a + (sc.block[c] || 960), 0) / on.length;
    cover(img(set && set.file), R.x, R.y, R.w, R.h, clamp(mid / 1920), .6, 1.45 * push);
    on.forEach((cid, i) => {
      const pr = presence(cid, sc, t); if (!pr.on) return;
      const x = R.x + (on.length === 1 ? 960 : (i ? 1360 : 560)) + pr.dx;
      const h = figure(cid, 'body', emoAt(cid, sc, t), x, R.y + R.h * 1.32, R.h * 1.18, i === 1, motion(cid, sc, t)); if (h) heads[cid] = h;
    });
  } else {   // cu: a bust on one side, emotion tone on the other
    const cid = s.on[0], emo = emoAt(cid, sc, t), side = (hash(s.idx * 3.1) > .5) ? 1 : -1;
    cover(img(set && set.file), R.x, R.y, R.w, R.h, side > 0 ? .7 : .3, .45, 2.2 * push);
    emotionGround(R, emo, t, side);
    const x = R.x + R.w / 2 + side * 420;
    const h = figure(cid, 'bust', emo, x, R.y + R.h + 6, R.h * .98, side < 0, motion(cid, sc, t)); if (h) heads[cid] = h;
  }
  return heads;
}
function emotionGround(R, emo, t, side) {   // the manga emotion background / the comic coloured card
  const cx = R.x + R.w / 2 + side * 420, cy = R.y + R.h * .42, b = Math.floor(t * 12) % 3;
  if (MG) {
    if (emo === 'surprised' || emo === 'angry') {   // focus lines, boiling
      g.save(); g.fillStyle = P.paper; g.globalAlpha = 1; g.fillRect(R.x, R.y, R.w, R.h); g.fillStyle = P.ink;
      for (let i = 0; i < 130; i++) { const a = i / 130 * TAU + hash(i + b * 77) * .04, r0 = 330 + hash(i * 7 + b) * 160, w = .006 + hash(i * 3 + b) * .01;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a - w) * 2400, cy + Math.sin(a - w) * 2400); g.lineTo(cx + Math.cos(a + w) * 2400, cy + Math.sin(a + w) * 2400); g.fill(); }
      g.restore();
    } else if (emo === 'happy') {    // radial dot gradient + sparkles
      g.save(); g.fillStyle = P.paper; g.fillRect(R.x, R.y, R.w, R.h);
      g.fillStyle = dotTone(9, .22); g.fillRect(R.x, R.y, R.w, R.h);
      g.fillStyle = P.paper; const rg = 560 + Math.sin(t * 2) * 10; g.beginPath(); g.arc(cx, cy, rg, 0, TAU); g.fill();
      for (let i = 0; i < 9; i++) { const sx = R.x + 120 + hash(i * 9.1) * (R.w - 240), sy = R.y + 90 + hash(i * 4.7) * (R.h - 200) - ((t * 30 + i * 40) % 80); spark(sx, sy, 16 + hash(i) * 18); }
      g.restore();
    } else if (emo === 'sad') {      // vertical line tone, gloom
      g.save(); g.fillStyle = P.paper; g.fillRect(R.x, R.y, R.w, R.h); g.fillStyle = P.ink;
      for (let x = R.x; x < R.x + R.w; x += 14) g.fillRect(x, R.y, 4 + 3 * Math.sin(x * .01), R.h);
      g.restore();
    }
  } else {
    if (emo !== 'neutral') {         // a printed-colour card behind the figure, tilted, with a hard paper shadow
      const col = { happy: '#E8C25A', angry: '#C8463A', surprised: '#D98A3A', sad: '#6E86A8' }[emo];
      g.save(); g.translate(cx, cy + 80); g.rotate(-.05 * side);
      shadowed(() => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, rr = (i % 2 ? 470 : 540) + hash(i * 3.3) * 30; g.lineTo(Math.cos(a) * rr * 1.25, Math.sin(a) * rr); } g.closePath(); g.fill(); }, 10, 12, 4, .45);
      g.restore();
    }
  }
}
function spark(x, y, r) { g.save(); g.fillStyle = P.paper; g.strokeStyle = P.ink; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? r * .25 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); g.restore(); }

// —— lettering ——
function wrap(text, font, maxW) { g.font = font; const out = []; let cur = ''; for (const w of text.split(/\s+/)) { const tt = cur ? cur + ' ' + w : w; if (g.measureText(tt).width > maxW && cur) { out.push(cur); cur = w; } else cur = tt; } if (cur) out.push(cur); return out; }
function balloon(text, ax, ay, R, t0, t, shout, idx, hr = 150, avoid = []) {   // ax,ay: speaker's head (page space); hr: head radius
  const font = shout ? F.shout.replace(/\d+px/, '50px') : F.say, lh = shout ? 58 : 52, maxW = shout ? 760 : 700;
  const rows = wrap(text, font, maxW); g.font = font;
  const tw = Math.max(...rows.map(r => g.measureText(r).width)), th = rows.length * lh;
  const bw = tw + 110, bh = th + 80, pad = 34;
  // candidate spots around the head; keep inside the panel, off the face, off other balloons, near the mouth
  const cands = [[ax, ay - hr - 60 - bh / 2], [ax - hr - 70 - bw / 2, ay - hr * .5], [ax + hr + 70 + bw / 2, ay - hr * .5],
                 [ax - hr - 40 - bw / 2, ay - hr - bh / 2], [ax + hr + 40 + bw / 2, ay - hr - bh / 2],
                 [R.x + pad + bw / 2, R.y + pad + bh / 2], [R.x + R.w - pad - bw / 2, R.y + pad + bh / 2]];
  let best = null, bs = 1e18;
  for (const [cx0, cy0] of cands) {
    const cx = clamp(cx0, R.x + bw / 2 + pad, R.x + R.w - bw / 2 - pad), cy = clamp(cy0, R.y + bh / 2 + pad, R.y + R.h - bh / 2 - pad);
    let sc = Math.hypot(cx - cx0, cy - cy0) * 2 + Math.hypot(cx - ax, cy - ay) * .5;
    const dx = Math.max(0, Math.abs(cx - ax) - bw / 2), dy = Math.max(0, Math.abs(cy - ay) - bh / 2);
    if (Math.hypot(dx, dy) < hr * .9) sc += 1e6 * (1 - Math.hypot(dx, dy) / hr);
    for (const o of avoid) if (Math.abs(cx - o[0]) < (bw + o[2]) / 2 + 20 && Math.abs(cy - o[1]) < (bh + o[3]) / 2 + 20) sc += 5e5;
    if (sc < bs) { bs = sc; best = [cx, cy]; }
  }
  const [bx, by] = best; avoid.push([bx, by, bw, bh]);
  const u = t - t0, s = u < .14 ? back(u / .14, 2) : 1, b = Math.floor(t * 12) % 3;
  g.save(); g.translate(bx, by); g.scale(s, s);
  const tail = () => {   // from the balloon toward the mouth, stopping short of the head
    const vx = ax - bx, vy = ay - by, d = Math.hypot(vx, vy) || 1, reach = Math.max(0, d - hr * .85), ex = vx / d * reach, ey = vy / d * reach;
    const nx = -vy / d * 26, ny = vx / d * 26; g.moveTo(nx, ny); g.lineTo(ex, ey); g.lineTo(-nx, -ny); };
  g.lineJoin = 'round'; g.lineWidth = MG ? 5 : 6; g.strokeStyle = P.ink; g.fillStyle = MG ? P.paper : '#FFFDF4';
  const shape = () => {
    g.beginPath();
    if (shout) { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, k = i % 2 ? 1 : 1.16 + hash(i + b * 13 + idx) * .08; g.lineTo(Math.cos(a) * bw / 2 * k, Math.sin(a) * bh / 2 * k); } g.closePath(); }
    else if (MG) g.ellipse(0, 0, bw / 2 * 1.04, bh / 2 * 1.08, 0, 0, TAU);
    else { const r = 34; g.roundRect(-bw / 2, -bh / 2, bw, bh, r); }
  };
  g.beginPath(); tail(); g.fill(); g.stroke();
  shadowed(() => { shape(); g.fill(); }, 6, 8, 2, .35); shape(); g.stroke();
  g.beginPath(); tail(); g.fill();
  g.fillStyle = P.ink; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  rows.forEach((r, i) => g.fillText(r, 0, -th / 2 + lh * (i + .5) + 2));
  g.restore();
}
function captionBox(text, x, y, align = 'left', t0 = null, t = 0) {   // narration / tag / insert label (paper box, ink border, offset shadow)
  const rows = wrap(text, F.box, 1100); g.font = F.box; const lh = 46;
  const tw = Math.max(...rows.map(r => g.measureText(r).width)), bw = tw + 64, bh = rows.length * lh + 40;
  const x0 = align === 'center' ? x - bw / 2 : x, n = t0 == null ? 1e9 : Math.floor((t - t0) * 40);
  g.save(); g.fillStyle = P.ink; g.fillRect(x0 + 10, y + 10, bw, bh); g.fillStyle = P.box; g.fillRect(x0, y, bw, bh);
  g.lineWidth = 5; g.strokeStyle = P.ink; g.strokeRect(x0, y, bw, bh);
  g.fillStyle = P.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; let k = 0;
  rows.forEach((r, i) => { const vis = r.slice(0, Math.max(0, n - k)); k += r.length; g.fillText(vis, x0 + 32, y + 20 + lh * (i + .5)); });
  g.restore();
}
const KANA = { thump: 'ドンッ', crash: 'ガシャーン', boing: 'ボヨン', pop: 'ポンッ', whoosh: 'ヒュッ', ding: 'チーン', steps: 'タッタッ', squeak: 'キュッ', snore: 'グー', heartbeat: 'ドクン', click: 'パチッ', buzz: 'ブーン', sting: 'ジャーン', rumble: 'ゴゴゴ', creak: 'ギィ', tick: 'チクタク', slurp: 'ズズッ', horn: 'ブブーッ', stamp: 'バンッ', blip: 'ピッ', boot: 'ウィーン', brush: 'シャカシャカ', device: 'ガチャン' };
const WORD = { thump: 'THUMP!', crash: 'CRASH!', boing: 'BOING!', pop: 'POP!', whoosh: 'WHOOSH!', ding: 'DING!', steps: 'TAP TAP', squeak: 'SQUEAK!', snore: 'ZZZ…', heartbeat: 'BA-DUM', click: 'CLICK!', buzz: 'BZZZ', sting: 'TA-DA!', rumble: 'RUMBLE', creak: 'CREEAK', tick: 'TICK TOCK', slurp: 'SLURP!', horn: 'HONK!', stamp: 'STAMP!', blip: 'BLIP!', boot: 'WHIRR', brush: 'SCRUB SCRUB', device: 'CLUNK!' };
function sfxLetters(name, x, y, t0, t, size) {
  const txt = MG ? (KANA[name] || 'ドンッ') : (WORD[name] || name.toUpperCase() + '!'); const u = t - t0; if (u < 0 || u > 2.2) return;
  const font = `${MG ? '' : '400 '}${size}px ${F.sfx}`; g.font = font; let cx = x - g.measureText(txt).width * .45; const b = Math.floor(t * 12) % 3;
  [...txt].forEach((ch, i) => {
    const a = u - i * .06; if (a < 0) return;
    const small = MG && 'ッャュョァィゥェォ'.includes(ch), sz = small ? .62 : 1, w = g.measureText(ch).width * sz;
    const s = (a < .18 ? lerp(1.8, 1, eo(a / .18)) : 1) * sz, rot = (hash(i * 7.7 + t0) - .5) * .35, jx = (hash(i + b * 31) - .5) * 3, jy = (hash(i * 3 + b * 17) - .5) * 3;
    g.save(); g.translate(cx + w / 2 + jx, y + (small ? size * .18 : 0) + jy + i * (MG ? 0 : -6)); g.rotate(rot); g.scale(s, s);
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = size * .34; g.strokeStyle = P.ink; g.strokeText(ch, 0, 0); g.lineWidth = size * .27 * (MG ? 1 : .6); g.strokeStyle = MG ? P.paper : '#FFF4D6'; g.strokeText(ch, 0, 0);
    g.fillStyle = MG ? P.ink : (i % 2 ? '#E8B13A' : P.acc); g.fillText(ch, 0, 0); g.restore();
    cx += w * .92;
  });
}

// —— one panel (page space) ——
function drawPanel(s, t, state) {   // state: 'empty' | 'live' | 'done'
  const R = slotRect(s.slot), pts = slotPoly(s.slot);
  g.save(); poly(pts);
  if (state === 'empty') { g.fillStyle = P.paper; g.fill(); if (MG) { g.setLineDash([22, 14]); g.lineWidth = 4; g.strokeStyle = P.ink; g.stroke(); } g.restore(); return; }
  g.clip();
  const tt = state === 'done' ? s.t1 - .02 : t;
  if (s.type === 'title' || s.type === 'end') { titlePanel(s, R, tt); g.restore(); outline(pts); return; }
  const heads = panelContent(s, R, tt);
  // ink-in wipe (reading direction) for the live panel's first 0.12 s
  if (state === 'live') { const u = (t - s.t0) / .12; if (u < 1) { g.fillStyle = P.paper; const w = R.w * (1 - ss(u)); if (MG) g.fillRect(R.x, R.y, w, R.h); else g.fillRect(R.x + R.w - w, R.y, w, R.h); } }
  // sound effects of this shot
  const sc = sceneOf(s.scene);
  for (const b of sc.bl) if (b.sfx && b.t0 >= s.t0 - .01 && b.t0 < s.t1 && tt >= b.t0 && ['thump', 'crash', 'boing', 'pop', 'whoosh', 'ding', 'squeak', 'snore', 'heartbeat', 'click', 'buzz', 'sting', 'rumble', 'creak', 'slurp', 'horn', 'stamp', 'device', 'steps', 'tick', 'blip', 'boot', 'brush'].includes(b.sfx)) {
    const hx = b.who && heads[b.who] ? heads[b.who].hx : R.x + R.w * .5; sfxLetters(b.sfx, clamp(hx + 260, R.x + 260, R.x + R.w - 360), s.type === 'insert' ? R.y + R.h - 220 : R.y + 190, b.t0, tt, MG ? 150 : 130);
  }
  // balloons: lines spoken during this shot, latest two
  const ls = linesIn(s).filter(l => l.t0 <= tt + .02);
  const show = ls.filter(l => tt < l.t1 + .5).slice(-2), avoid = [];
  show.forEach((l, i) => {
    if (l.off || !heads[l.who]) { captionBox((l.off ? l.name + ': ' : l.name + ': ') + l.text, R.x + 70, R.y + R.h - 200 - (show.length - 1 - i) * 10, 'left'); return; }
    const h = heads[l.who]; balloon(l.text, h.hx, h.hy, R, l.t0, tt, l.emo === 'panic' || l.emo === 'angry' || /!$/.test(l.text) && l.text.length < 26, i, h.hr, avoid);
  });
  g.restore(); outline(pts);
}
function outline(pts) { g.save(); poly(pts); g.lineJoin = 'miter'; g.lineWidth = MG ? 7 : 8; g.strokeStyle = P.ink; g.stroke(); g.restore(); }

function titlePanel(s, R, t) {
  const u = t - s.t0, end = s.type === 'end';
  const set = ART.cover || (ART.sets && Object.values(ART.sets)[0]);
  cover(img(set && set.file), R.x, R.y, R.w, R.h, .5, .5, 1 + .04 * eio(clamp(u / 4)));
  if (MG) { g.fillStyle = dotTone(8, .3); g.globalAlpha = 1; g.fillRect(R.x, R.y, R.w, R.h * .36); g.fillStyle = P.paper; g.fillRect(R.x, R.y + R.h * .36 - 8, R.w, 8); }
  const txt = end ? 'THE END' : (s.text || TL.title);
  g.save(); g.font = F.title; const rows = wrap(txt.toUpperCase(), F.title, 1600); const lh = 132, y0 = R.y + (end ? 330 : 210) - (rows.length - 1) * lh / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  rows.forEach((r, i) => { const a = u - i * .25; if (a < 0) return; const sc = a < .25 ? back(a / .25, 2) : 1; g.save(); g.translate(R.x + R.w / 2, y0 + i * lh); g.scale(sc, sc);
    g.lineWidth = 26; g.strokeStyle = P.ink; g.strokeText(r, 0, 0); g.lineWidth = 12; g.strokeStyle = MG ? P.paper : '#FFF4D6'; g.strokeText(r, 0, 0); g.fillStyle = MG ? P.ink : P.acc; g.fillText(r, 0, 0); g.restore(); });
  g.restore();
  if (end) {
    const lines = [TL.title, 'Original story and animation · Toon Universe Stories', 'Voices: Kokoro TTS (Apache-2.0) · Music: original, made with ACE-Step 1.5 (MIT) · Art: FLUX.2 [klein] 4B (Apache-2.0) via stable-diffusion.cpp (MIT)', 'Sound effects synthesized in code · Fonts: SIL Open Font License'];
    g.save(); g.fillStyle = P.box; const bw = 1500, bh = 250, bx = R.x + R.w / 2 - bw / 2, by = R.y + R.h - bh - 90; g.fillRect(bx, by, bw, bh); g.lineWidth = 5; g.strokeStyle = P.ink; g.strokeRect(bx, by, bw, bh);
    g.fillStyle = P.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { g.font = i ? (MG ? '700 26px "Noto Serif"' : '400 26px "IM Fell English"') : F.box; g.fillText(l, R.x + R.w / 2, by + 50 + i * 54); }); g.restore();
  } else if (!MG) {
    g.save(); g.font = F.small; g.textAlign = 'center'; g.fillStyle = P.ink; g.fillText('A COMIC HISTORY OF THINGS THAT NEVER HAPPENED', R.x + R.w / 2, R.y + R.h - 70); g.restore();
  }
}

// —— camera ——
function camFor(s) { const R = slotRect(s.slot); return { cx: R.x + R.w / 2, cy: R.y + R.h / 2, z: .965 }; }
const WHOLE = { cx: PAGE_W / 2, cy: PAGE_H / 2, z: Math.min(W / PAGE_W, H / PAGE_H) * .98 };
function camera(s, t) {
  const pg = pages[s.page], c1 = camFor(s), u = t - s.t0;
  let c = c1;
  if (s.slot > 0) { const c0 = camFor(pg.shots[s.slot - 1]), k = eio(clamp(u / .42)); c = { cx: lerp(c0.cx, c1.cx, k), cy: lerp(c0.cy, c1.cy, k), z: lerp(c0.z, c1.z, k) * (1 - .1 * Math.sin(k * Math.PI)) }; }
  // pull back to the whole page at the end of a page that closes a scene
  const last = s.slot === pg.shots.length - 1, nxt = TL.shots[s.idx + 1];
  if (last && !pg.full && (!nxt || nxt.scene !== s.scene)) { const k = eio(clamp((t - (s.t1 - .9)) / .7)); c = { cx: lerp(c.cx, WHOLE.cx, k), cy: lerp(c.cy, WHOLE.cy, k), z: lerp(c.z, WHOLE.z, k) }; }
  return c;
}
function shake(t) {   // decaying jitter on hits
  const sc = TL.scenes.find(x => t >= x.t0 && t < x.t1); if (!sc) return [0, 0];
  let a = 0; for (const b of sc.bl) { if (b.t0 > t) break; if (['thump', 'crash', 'stamp', 'boing'].includes(b.sfx)) a = Math.max(a, 26 * Math.exp(-(t - b.t0) / .07)); }
  const k = Math.floor(t * 30); return [(hash(k) - .5) * a, (hash(k + 5) - .5) * a];
}

// —— frame ——
function page(pg, s, t) {
  g.fillStyle = P.paper; g.fillRect(0, 0, PAGE_W, PAGE_H);
  for (const o of pg.shots) {
    if (pg.full) { g.save(); g.translate(-M, -M); g.scale(PAGE_W / (PW + 0), PAGE_H / (PH + 0)); g.restore(); }
    drawPanel(o, t, o.idx < s.idx ? 'done' : o.idx === s.idx ? 'live' : 'empty');
  }
}
const FROM = +(QS.get('from') || 0), LEN = +(QS.get('len') || 0);
window.DUR = LEN > 0 ? Math.min(LEN, TL.dur - FROM) : TL.dur;
window.render = (t) => {
  t = clamp(t + FROM, 0, TL.dur - 1e-3);
  const s = find(TL.shots, t), pg = pages[s.page];
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = P.table; g.fillRect(0, 0, W, H);
  if (!MG) { g.globalAlpha = .35; g.drawImage(GRAIN, 0, 0, W, H); g.globalAlpha = 1; }
  if (pg.full) {   // title / end: one full-screen panel
    const R = slotRect(s.slot), z = Math.max(W / R.w, H / R.h);
    g.setTransform(z, 0, 0, z, W / 2 - (R.x + R.w / 2) * z, H / 2 - (R.y + R.h / 2) * z); g.save(); poly(slotPoly(s.slot)); g.clip(); titlePanel(s, R, t); g.restore();
  } else {
    const c = camera(s, t), [sx, sy] = shake(t);
    g.setTransform(c.z, 0, 0, c.z, W / 2 - c.cx * c.z + sx, H / 2 - c.cy * c.z + sy);
    page(pg, s, t);
    // impact frame (manga): invert for 2 frames on the first panel of a new scene
    if (MG && s.slot === 0 && t - s.t0 < 2 / 30 && s.idx > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  }
  // screen-space: tags (time/place) and chapter cards
  g.setTransform(1, 0, 0, 1, 0, 0);
  const tg = TL.tags.find(x => t >= x.t0 && t < x.t1); if (tg && !QS.get('thumb')) captionBox(tg.text, 70, 56, 'left', tg.t0, t);
  // print texture over everything
  g.globalAlpha = MG ? .1 : .18; g.globalCompositeOperation = 'multiply'; g.drawImage(GRAIN, (Math.floor(t * 12) % 3) * -37, 0, W + 120, H + 120); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (QS.get('thumb')) thumbOverlay();
};
function thumbOverlay() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  (QS.get('thumb') || TL.title).split('|').forEach((ln, i) => {
    g.font = MG ? '900 124px "Noto Sans"' : '400 124px "Lilita One"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 26; g.strokeStyle = P.ink; g.strokeText(ln, 70, 150 + i * 140); g.lineWidth = 12; g.strokeStyle = P.paper; g.strokeText(ln, 70, 150 + i * 140);
    g.fillStyle = i % 2 ? P.acc : P.ink; g.fillText(ln, 70, 150 + i * 140);
  });
}
await Promise.all((MG ? ['900 44px "Noto Serif"', '700 38px "Noto Serif"', '900 64px "Noto Sans"', '80px "Dela Gothic One"', 'italic 800 34px "Barlow Condensed"']
                      : ['400 44px "Lilita One"', '400 36px "IM Fell English"', '400 34px "IM Fell English SC"', '400 30px "Old Standard TT"']).map(f => document.fonts.load(f, MG ? 'Aドンッ' : 'A')));
window.READY = true;
