// sets.js — parametric backgrounds (original). drawSet(set, t, st): world coords, floor at FLOOR, safe width -600..2520.
// set.type: livingroom, kitchen, bathroom, street, bus, office, lab, spaceship, park, cafe, alien, store, classroom, space, bedroom, rooftop
// set.pal: [wall/sky, darker, light accent, deep shadow] — one palette per world.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, bands } from './toon.js';
import { drawProp } from './props.js';
import { drawSet2 } from './sets2.js';

export const FLOOR = 900;
const X0 = -700, X1 = 2620;
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };

function wall(p) { fillOnly(rect(X0, -400, X1 - X0, FLOOR + 400), p[0], { boil: 0 }); fillOnly(rect(X0, 520, X1 - X0, FLOOR - 520), mix(p[0], p[3], .12), { boil: 0 }); stroke([[X0, 520], [X1, 520]], 4, { line: mix(p[0], p[3], .5) }); }
function floor(p, col) { shape(rect(X0, FLOOR, X1 - X0, 500), { fill: col || p[1], lw: 7 }); for (let i = 0; i < 14; i++) stroke([[X0 + i * 260, FLOOR + 30], [X0 + i * 260 - 80, FLOOR + 200]], 4, { line: mix(col || p[1], p[3], .35) }); }
function windowCity(x, y, w, h, p, t, time = 'day') {
  shape(rr(x, y, w, h, 10), { fill: time === 'night' ? '#0f1630' : time === 'dawn' ? '#ffb38a' : '#bfe9ff', lw: 7, shade: () => {
    if (time === 'dawn') { fillOnly(ell(x + w * .7, y + h * .75, 60, 60, 30), '#ffe08a', { boil: .3 }); }
    if (time === 'night') { fillOnly(ell(x + w * .75, y + h * .25, 36, 36, 24), '#fff3c4', { boil: .3 }); for (let i = 0; i < 12; i++) dot(x + hash(i) * w, y + hash(i + 9) * h * .5, 3, '#ffffff'); }
    for (let i = 0; i < 7; i++) { const bw = w / 6, bh = h * (.3 + hash(i * 3.3) * .45); fillOnly(rect(x + i * bw - 10, y + h - bh, bw - 6, bh + 4), time === 'night' ? '#1e2850' : mix(p[3], p[0], .35), { boil: .2 });
      if (time !== 'day') for (let j = 0; j < 3; j++) fillOnly(rect(x + i * bw + 8, y + h - bh + 16 + j * 34, 12, 14), '#ffcf4a', { boil: 0 }); }
  } });
  stroke([[x + w / 2, y], [x + w / 2, y + h]], 6); stroke([[x, y + h / 2], [x + w, y + h / 2]], 6);
}
function couch(x, p) { shape(rr(x, FLOOR - 170, 420, 120, 40), { fill: p[2] }); shape(rr(x - 30, FLOOR - 120, 480, 110, 30), { fill: mix(p[2], p[3], .2) }); shape(rr(x - 50, FLOOR - 150, 70, 150, 26), { fill: p[2] }); shape(rr(x + 400, FLOOR - 150, 70, 150, 26), { fill: p[2] }); }
function counter(x0, x1, p, h = 300) { shape(rect(x0, FLOOR - h, x1 - x0, h), { fill: p[2] }); shape(rect(x0 - 20, FLOOR - h - 24, x1 - x0 + 40, 28), { fill: mix(p[2], p[3], .3) }); for (let x = x0 + 30; x < x1 - 120; x += 180) { shape(rr(x, FLOOR - h + 40, 150, h - 70, 8), { fill: mix(p[2], p[0], .3) }); dot(x + 130, FLOOR - h + 90, 6); } }
function cabinets(x0, x1, y, p) { for (let x = x0; x < x1; x += 170) shape(rr(x, y, 160, 170, 8), { fill: mix(p[2], p[0], .2) }); }
function shelf(x, y, p, t) { shape(rect(x, y, 300, 18), { fill: p[3] }); drawProp('book', x + 70, y, t); drawProp('plant', x + 220, y, t); }
export function fabricator(x, t, st = {}) {   // the one glowing device (Ozzie's quantum fabricator; any 'device' set uses it)
  shape(rr(x - 130, FLOOR - 430, 260, 430, 24), { fill: '#8a90a0', shade: () => fillOnly(rect(x - 140, FLOOR - 440, 70, 450), '#6d7383', { boil: .3 }) });
  shape(rr(x - 100, FLOOR - 230, 200, 30, 8), { fill: '#5a6070' });
  const on = st.on || 0, spin = t * (1 + on * 6);
  shape(ell(x, FLOOR - 330, 80, 80, 40), { fill: '#1b1422' });
  if (on > 0) {
    fillOnly(ell(x, FLOOR - 330, 80 + 50 * on, 80 + 50 * on, 40), '#b7ff5a', { alpha: .25 * on, boil: .5 });
    for (let i = 0; i < 5; i++) { const a = spin + i * TAU / 5; stroke(spline([[x, FLOOR - 330], [x + Math.cos(a) * 40, FLOOR - 330 + Math.sin(a) * 40], [x + Math.cos(a + .9) * 72, FLOOR - 330 + Math.sin(a + .9) * 72]], false), 8, { line: '#b7ff5a' }); }
    fillOnly(ell(x, FLOOR - 330, 26, 26, 20), '#f4ffe0', { boil: .3 });
  }
  shape(ell(x, FLOOR - 330, 80, 80, 40), { fill: null, lw: 9 });
  for (let i = 0; i < 3; i++) dot(x - 50 + i * 50, FLOOR - 120, 9, i === Math.floor(t * 3) % 3 ? '#b7ff5a' : '#3a3f4a');
  if (st.out) { const k = clamp(st.pop || 1); push(); translate(x, FLOOR - 230); scale(1 + .25 * Math.sin(k * Math.PI) * (1 - k), k > 0 ? 1 - .2 * Math.sin(k * Math.PI) : 1); drawProp(st.out, 0, 0, t); pop(); }
}

export function drawSet(S, t, st = {}) {
  const p = S.pal, ty = S.type;
  switch (ty) {
    case 'livingroom': case 'bedroom':
      wall(p); windowCity(700, 160, 520, 340, p, t, S.time || 'day'); floor(p, mix(p[1], p[3], .2));
      shape(ell(960, FLOOR + 80, 620, 60, 40), { fill: mix(p[2], p[1], .5) });
      if (ty === 'bedroom') { shape(rr(1240, FLOOR - 200, 560, 200, 20), { fill: p[2] }); shape(rr(1240, FLOOR - 260, 120, 120, 30), { fill: '#ffffff' }); }
      else { couch(1260, p); drawProp('lamp', 220, FLOOR, t); shape(rr(140, FLOOR - 420, 260, 170, 10), { fill: '#2b2b38' }); fillOnly(rr(152, FLOOR - 408, 236, 146, 6), S.time === 'night' ? '#6fa8ff' : '#3a3f5a', { alpha: .8 }); }
      shelf(1420, 300, p, t); break;
    case 'kitchen':
      wall(p); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) stroke(rect(-200 + i * 280, 520 + j * 60, 280, 60), 3, { line: mix(p[0], p[3], .25), closed: true });
      cabinets(-160, 760, 180, p); windowCity(880, 160, 360, 280, p, t, 'day');
      counter(-200, 820, p); drawProp('toaster', 300, FLOOR - 324, t); drawProp('mug', 600, FLOOR - 324, t);
      shape(rr(1300, FLOOR - 620, 300, 620, 30), { fill: '#e8eef2', shade: () => fillOnly(rect(1290, FLOOR - 630, 80, 640), '#c9d2da', { boil: .3 }) }); stroke([[1300, FLOOR - 400], [1600, FLOOR - 400]], 6); stroke([[1560, FLOOR - 560], [1560, FLOOR - 450]], 9);
      if (S.device) fabricator(1820, t, st.device || {});
      floor(p, mix(p[2], p[3], .15)); break;
    case 'bathroom':
      fillOnly(rect(X0, -400, X1 - X0, FLOOR + 400), p[0], { boil: 0 });
      for (let i = 0; i < 18; i++) for (let j = 0; j < 9; j++) stroke(rect(-600 + i * 180, 100 + j * 90, 180, 90), 3, { line: mix(p[0], p[3], .3), closed: true });
      shape(rr(1180, 180, 420, 420, 30), { fill: '#e8f6ff', shade: () => fillOnly([[1180, 600], [1600, 260], [1600, 600]], '#d4ecf8', { boil: .3 }) });
      shape(rr(1240, FLOOR - 300, 300, 60, 18), { fill: p[2] }); shape(rect(1300, FLOOR - 240, 180, 240), { fill: mix(p[2], p[1], .3) });
      stroke([[1390, FLOOR - 300], [1390, FLOOR - 340], [1430, FLOOR - 340]], 9);
      shape(rr(-300, 200, 600, 700, 20), { fill: mix(p[0], p[1], .4) }); floor(p, p[1]); break;
    case 'street': case 'rooftop':
      bands([p[0], mix(p[0], p[2], .4), p[2]], -400, 520);
      for (let i = 0; i < 9; i++) { const x = -600 + i * 380, h = 380 + hash(i * 2.7) * 260, c = i % 2 ? p[1] : mix(p[1], p[3], .3);
        shape(rect(x, FLOOR - 120 - h, 330, h + 30), { fill: c }); for (let r = 0; r < Math.floor(h / 110); r++) for (let k = 0; k < 3; k++) shape(rr(x + 30 + k * 100, FLOOR - 60 - h + r * 110, 60, 70, 6), { fill: mix(p[2], '#ffffff', .4), lw: 5 }); }
      shape(rect(X0, FLOOR - 40, X1 - X0, 60), { fill: mix(p[2], '#ffffff', .2) });
      shape(rect(X0, FLOOR + 20, X1 - X0, 400), { fill: '#59546a' }); for (let i = 0; i < 12; i++) shape(rect(X0 + i * 300, FLOOR + 180, 140, 18), { fill: '#f4f1ea', lw: 4 });
      if (ty === 'street') { drawProp('sign', 1580, FLOOR - 30, t, { label: 'BUS 7' }); shape(rr(250, FLOOR - 130, 300, 30, 10), { fill: p[3] }); stroke([[280, FLOOR - 100], [280, FLOOR - 40]], 8); stroke([[520, FLOOR - 100], [520, FLOOR - 40]], 8); }
      if (st.bus) { const bx = lerp(2600, 1100, clamp(st.bus)); shape(rr(bx, FLOOR - 470, 1200, 440, 50), { fill: '#ffd23f' }); for (let i = 0; i < 5; i++) shape(rr(bx + 60 + i * 220, FLOOR - 430, 180, 150, 14), { fill: '#bfe9ff' }); shape(ell(bx + 200, FLOOR - 30, 60, 60, 24), { fill: '#2b2b38' }); shape(ell(bx + 950, FLOOR - 30, 60, 60, 24), { fill: '#2b2b38' }); }
      break;
    case 'bus':
      fillOnly(rect(X0, -400, X1 - X0, FLOOR + 400), p[0], { boil: 0 });
      for (let i = 0; i < 6; i++) { const x = -400 + i * 520; shape(rr(x, 170, 420, 300, 24), { fill: '#bfe9ff', shade: () => { const off = (t * 420) % 840; for (let k = -1; k < 4; k++) fillOnly(rect(x + k * 210 - off % 210, 300 + hash(k + Math.floor(t)) * 40, 150, 220), mix(p[2], '#ffffff', .3), { boil: .2 }); } }); }
      shape(rect(X0, 470, X1 - X0, 40), { fill: p[1] });
      for (let i = 0; i < 6; i++) { const x = -300 + i * 520; shape(rr(x, FLOOR - 260, 300, 120, 26), { fill: p[2] }); shape(rr(x, FLOOR - 160, 320, 90, 20), { fill: mix(p[2], p[3], .25) }); }
      for (let i = 0; i < 4; i++) stroke([[-100 + i * 700, 0], [-100 + i * 700, FLOOR]], 12, { line: '#c0c6cf' });
      floor(p, p[3]); break;
    case 'office':
      wall(p); for (let i = 0; i < 4; i++) shape(rr(-300 + i * 340, FLOOR - 380, 260, 380, 8), { fill: mix(p[2], p[1], .3) });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { shape(rr(-280 + i * 340, FLOOR - 360 + j * 120, 220, 100, 6), { fill: p[2], lw: 5 }); dot(-170 + i * 340, FLOOR - 310 + j * 120, 6); }
      shape(ell(1150, 230, 70, 70, 30), { fill: '#ffffff' }); { const a = t * TAU / 60; stroke([[1150, 230], [1150 + Math.sin(a) * 52, 230 - Math.cos(a) * 52]], 5); stroke([[1150, 230], [1150, 190]], 8); }
      shape(rr(1500, 140, 420, 300, 8), { fill: mix(p[0], '#ffffff', .3) }); for (let i = 0; i < 9; i++) stroke([[1500, 160 + i * 32], [1920, 160 + i * 32]], 4, { line: mix(p[1], p[3], .3) });
      floor(p, mix(p[1], p[3], .1)); shape(rr(880, FLOOR - 250, 560, 40, 8), { fill: p[3] }); shape(rect(920, FLOOR - 210, 480, 210), { fill: mix(p[3], p[1], .4) });
      drawProp('paper', 1000, FLOOR - 250, t); drawProp('stamp', 1300, FLOOR - 250, t); break;
    case 'lab': case 'spaceship':
      fillOnly(rect(X0, -400, X1 - X0, FLOOR + 400), p[0], { boil: 0 });
      for (let i = 0; i < 6; i++) { const x = -400 + i * 520; shape(rr(x, 140, 380, 260, 16), { fill: '#1b1f3b', shade: () => { for (let k = 0; k < 4; k++) stroke(rect(x + 30, 170 + k * 50, 120 + hash(i * 4 + k + Math.floor(t * 2)) * 180, 10), 3, { line: p[2], closed: true }); } }); }
      if (ty === 'spaceship') { shape(ell(960, 330, 360, 200, 40), { fill: '#05060f', shade: () => { for (let i = 0; i < 40; i++) dot(600 + hash(i) * 720, 140 + hash(i + 3) * 380, 3, '#ffffff'); } }); }
      shape(rect(X0, FLOOR - 260, X1 - X0, 40), { fill: p[1] }); for (let i = 0; i < 8; i++) shape(rr(-500 + i * 420, FLOOR - 220, 300, 220, 12), { fill: mix(p[1], p[3], .2) });
      floor(p, p[3]); if (S.device) fabricator(1820, t, st.device || {}); break;
    case 'park':
      bands([p[0], mix(p[0], '#ffffff', .3)], -400, 600); fillOnly(ell(300, 150, 80, 80, 30), '#ffe08a', { boil: .3 });
      for (let i = 0; i < 7; i++) { const x = -500 + i * 480; shape(rect(x - 20, FLOOR - 330, 40, 330), { fill: '#7d4a2a' }); shape(ell(x, FLOOR - 420, 150, 130, 30), { fill: i % 2 ? p[1] : mix(p[1], p[3], .3) }); }
      shape(rect(X0, FLOOR - 40, X1 - X0, 500), { fill: p[2] }); shape(rr(700, FLOOR - 140, 420, 30, 10), { fill: '#c96f3a' }); stroke([[730, FLOOR - 110], [730, FLOOR - 30]], 8); stroke([[1090, FLOOR - 110], [1090, FLOOR - 30]], 8); break;
    case 'cafe': case 'store':
      wall(p); windowCity(-200, 160, 600, 360, p, t, 'day');
      counter(900, 2100, p, 280); for (let i = 0; i < 5; i++) shape(rr(1000 + i * 220, 160, 160, 200, 10), { fill: mix(p[2], '#ffffff', .2) });
      if (ty === 'cafe') { drawProp('cake', 1150, FLOOR - 304, t); drawProp('coffee', 1500, FLOOR - 304, t); } else { for (let i = 0; i < 4; i++) drawProp(['bottle', 'gift', 'bag', 'ball'][i], 1050 + i * 220, FLOOR - 304, t); }
      floor(p, mix(p[1], p[3], .2)); break;
    case 'alien':
      bands([p[0], mix(p[0], p[2], .5), p[2]], -400, 700);
      for (let i = 0; i < 3; i++) shape(ell(200 + i * 700, 120 + i * 40, 60 + i * 30, 60 + i * 30, 30), { fill: mix(p[2], '#ffffff', .4) });
      for (let i = 0; i < 8; i++) { const x = -500 + i * 420; shape(spline([[x - 60, FLOOR], [x - 30, FLOOR - 300 - hash(i) * 200], [x + 10, FLOOR - 420 - hash(i) * 200], [x + 60, FLOOR]]), { fill: i % 2 ? p[1] : p[3] }); shape(ell(x + 10, FLOOR - 440 - hash(i) * 200, 50, 40, 20), { fill: p[2] }); }
      shape(rect(X0, FLOOR - 20, X1 - X0, 500), { fill: mix(p[1], p[3], .4) }); break;
    case 'classroom':
      wall(p); shape(rr(400, 160, 1100, 400, 12), { fill: '#2f5a44', shade: () => { text(S.board || 'TODAY: BE NORMAL', 950, 360, { font: '800 64px "Baloo 2"', fill: '#f4f1ea' }); } });
      for (let i = 0; i < 5; i++) shape(rr(-200 + i * 520, FLOOR - 200, 320, 40, 8), { fill: p[2] }); floor(p, p[1]); break;
    case 'space':
      fillOnly(rect(X0, -400, X1 - X0, 2000), '#05060f', { boil: 0 }); for (let i = 0; i < 120; i++) dot(X0 + hash(i) * (X1 - X0), -300 + hash(i + 7) * 1500, 2 + hash(i + 2) * 3, '#ffffff');
      shape(ell(1500, 1500, 1200, 700, 60), { fill: p[1] }); break;
    default: if (!drawSet2(S, t, st)) { wall(p); floor(p); }
  }
}
