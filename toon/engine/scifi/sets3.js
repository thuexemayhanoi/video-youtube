// sets3.js — storybook-kingdom and school/town backgrounds for the Toon Universe engine (original code).
// types: throne (option "throne": false = great hall without a throne), market, study, bridge, battlements, mountain, cave,
//        meadow (options "castle", "tents", "well", "sketch"), bakery, shop, farmyard, castlekitchen, banquet, workshop,
//        bedchamber, attic, gate, garden, belfry, schoolyard, oldtown (option "tower"), riverbank, blank
// pal: [wall/sky, darker, accent, deep]; time: day | dawn | dusk | night. Every set draws in world coords (floor at 900).
import { lerp, hash, TAU } from '/core/lib.js';
import { INK, shape, fillOnly, stroke, ell, arc, spline, rr, rect, dot, text, bands } from './toon.js';
import { drawProp } from './props.js';

const FLOOR = 900, X0 = -700, X1 = 2620;
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };
const skyTop = (p, tm) => tm === 'night' ? '#0c1030' : tm === 'dusk' ? mix(p[0], '#7a3a5a', .55) : tm === 'dawn' ? mix(p[0], '#ffb38a', .45) : mix(p[0], '#9fd8ff', .35);
const sky = (p, tm, y1 = FLOOR) => {
  const top = skyTop(p, tm);
  bands([top, mix(top, tm === 'dusk' ? '#ffb070' : p[2], .25), mix(top, tm === 'dusk' ? '#ffd08a' : '#ffffff', .4)], -500, y1);
  if (tm === 'night') { for (let i = 0; i < 70; i++) dot(X0 + hash(i * 1.3) * (X1 - X0), -300 + hash(i * 2.1) * 800, 1.5 + hash(i) * 2.5, '#ffffff'); shape(ell(1700, 120, 70, 70, 30), { fill: '#fff4c8', lw: 6 }); }
  else if (tm === 'dusk') fillOnly(ell(1650, y1 - 260, 130, 130, 30), '#ffd27a', { boil: .2, alpha: .9 });
  else shape(ell(1650, 140, 80, 80, 30), { fill: '#ffe08a', lw: 6 });
};
const lit = tm => tm === 'night' || tm === 'dusk';
const glass = tm => tm === 'night' ? '#1e2850' : tm === 'dusk' ? '#ffb38a' : tm === 'dawn' ? '#ffd0a8' : '#bfe9ff';
const cloud = (x, y, s, col = '#ffffff') => { for (const [dx, dy, r] of [[0, 0, 60], [55, -20, 50], [105, 5, 45], [-50, 8, 42]]) fillOnly(ell(x + dx * s, y + dy * s, r * s, r * s * .8, 20), col, { boil: .2, alpha: .9 }); };

// —— shared pieces ——
function stoneWall(p, y0 = -500, y1 = FLOOR, col = p[0]) {
  fillOnly(rect(X0, y0, X1 - X0, y1 - y0), col, { boil: 0 });
  const line = mix(col, p[3], .32);
  for (let r = 0, y = Math.max(y0, -100); y < y1; r++, y += 95) {
    stroke([[X0, y], [X1, y]], 3, { line });
    for (let x = X0 + (r % 2) * 120; x < X1; x += 240) stroke([[x, y], [x, Math.min(y1, y + 95)]], 3, { line });
  }
}
const stoneFloor = (p, col = mix(p[1], p[3], .25)) => { shape(rect(X0, FLOOR, X1 - X0, 500), { fill: col, lw: 7 }); for (let i = 0; i < 16; i++) stroke([[X0 + i * 240, FLOOR], [X0 + i * 240 - 140, FLOOR + 500]], 4, { line: mix(col, p[3], .45) }); stroke([[X0, FLOOR + 110], [X1, FLOOR + 110]], 4, { line: mix(col, p[3], .45) }); };
const woodFloor = (col, line) => { shape(rect(X0, FLOOR, X1 - X0, 500), { fill: col, lw: 7 }); for (let i = 0; i < 5; i++) stroke([[X0, FLOOR + 40 + i * 70], [X1, FLOOR + 40 + i * 70]], 4, { line }); };
const ground = (col, deep) => { shape(rect(X0, FLOOR - 10, X1 - X0, 520), { fill: col, lw: 7 }); for (let i = 0; i < 22; i++) fillOnly(ell(X0 + hash(i * 3.7) * (X1 - X0), FLOOR + 40 + hash(i * 1.9) * 300, 30 + hash(i) * 50, 8 + hash(i + 2) * 8, 14), deep, { boil: .2, alpha: .5 }); };
const cobbles = (col, deep) => { shape(rect(X0, FLOOR - 10, X1 - X0, 520), { fill: col, lw: 7 }); for (let r = 0; r < 5; r++) for (let i = 0; i < 18; i++) fillOnly(ell(X0 + i * 190 + (r % 2) * 95, FLOOR + 30 + r * 60, 60 + r * 8, 16 + r * 3, 14), deep, { boil: .2, alpha: .45 }); };
function hills(cols, y, amp, seed = 0) {
  cols.forEach((c, k) => { const pts = [[X0, FLOOR + 10]]; for (let i = 0; i <= 24; i++) { const x = X0 + i / 24 * (X1 - X0); pts.push([x, y + k * 70 - amp * (.5 + .5 * Math.sin(i * .9 + k * 2 + seed)) * (1 - k * .25)]); } pts.push([X1, FLOOR + 10]); shape(pts, { fill: c, lw: 6 }); });
}
function archWin(x, y, w, h, col, frame = INK) {
  shape([...rect(x, y + w / 2, w, h - w / 2).slice(2), [x, y + w / 2], ...arc(x + w / 2, y + w / 2, w / 2, w / 2, Math.PI, TAU, 14), [x + w, y + w / 2]], { fill: col, lw: 7 });
  stroke([[x + w / 2, y], [x + w / 2, y + h]], 5); stroke([[x, y + h * .55], [x + w, y + h * .55]], 5);
}
function banner(x, y, w, h, col, acc) {
  shape([[x, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h - w * .35], [x, y + h]], { fill: col, lw: 6 });
  shape(ell(x + w / 2, y + h * .38, w * .22, w * .22, 16), { fill: acc, lw: 5 }); stroke([[x - 20, y], [x + w + 20, y]], 8, { line: '#7d4a2a' });
}
function torch(x, y, t) {
  shape(rr(x - 10, y, 20, 70, 6), { fill: '#5a3a2a', lw: 5 });
  const f = 1 + .15 * Math.sin(t * TAU * 3 + x);
  fillOnly(ell(x, y - 20, 70, 70, 20), '#ffcf4a', { boil: .3, alpha: .18 });
  shape(spline([[x - 18, y], [x - 12 * f, y - 30], [x + Math.sin(t * 7 + x) * 6, y - 62 * f], [x + 12 * f, y - 30], [x + 18, y]]), { fill: '#ff9a3a', lw: 5 });
  fillOnly(spline([[x - 8, y - 4], [x, y - 34 * f], [x + 8, y - 4]]), '#ffe08a', { boil: .3 });
}
function crenels(y, x0, x1, col, mh = 110, mw = 150, gap = 110) {
  shape(rect(x0, y, x1 - x0, FLOOR - y + 20), { fill: col, lw: 7 });
  for (let x = x0; x < x1; x += mw + gap) shape(rect(x, y - mh, mw, mh + 4), { fill: col, lw: 7 });
}
function castle(x, base, s, col, roof, flag, t) {   // distant castle silhouette, origin bottom-centre
  const c = mix(col, '#ffffff', .1);
  shape(rect(x - 260 * s, base - 170 * s, 520 * s, 170 * s), { fill: c, lw: 5 });
  for (let i = 0; i < 4; i++) shape(rect(x - 260 * s + i * 150 * s, base - 200 * s, 70 * s, 32 * s), { fill: c, lw: 4 });
  for (const tx of [-300, 300, -40]) { const th = tx === -40 ? 340 : 270; shape(rect(x + (tx - 55) * s, base - th * s, 110 * s, th * s), { fill: c, lw: 5 });
    shape([[x + (tx - 75) * s, base - th * s], [x + tx * s, base - (th + 130) * s], [x + (tx + 75) * s, base - th * s]], { fill: roof, lw: 5 });
    win(x + (tx - 18) * s, base - (th - 50) * s, 36 * s, 56 * s); }
  stroke([[x - 40 * s, base - 470 * s], [x - 40 * s, base - 560 * s]], 4); shape([[x - 40 * s, base - 560 * s], [x + (40 + 10 * Math.sin(t * 4)) * s, base - 535 * s], [x - 40 * s, base - 510 * s]], { fill: flag, lw: 4 });
  shape([...arc(x, base - 60 * s, 55 * s, 60 * s, Math.PI, TAU, 10), [x + 55 * s, base], [x - 55 * s, base]], { fill: '#3a2a2a', lw: 5 });
}
const win = (x, y, w, h, col = '#2b2233') => shape([...arc(x + w / 2, y + w / 2, w / 2, w / 2, Math.PI, TAU, 8), [x + w, y + h], [x, y + h]], { fill: col, lw: 4 });
function timberHouse(x, w, h, wall, roof, tm, seed) {
  shape(rect(x, FLOOR - h, w, h + 20), { fill: wall, lw: 7 });
  stroke([[x, FLOOR - h * .52], [x + w, FLOOR - h * .52]], 7, { line: '#5a3a2a' }); stroke([[x + w * .5, FLOOR - h], [x + w * .5, FLOOR - h * .52]], 7, { line: '#5a3a2a' });
  stroke([[x, FLOOR - h * .52], [x + w * .5, FLOOR - h]], 6, { line: '#5a3a2a' }); stroke([[x + w, FLOOR - h * .52], [x + w * .5, FLOOR - h]], 6, { line: '#5a3a2a' });
  shape([[x - 40, FLOOR - h], [x + w / 2, FLOOR - h - 170 - hash(seed) * 60], [x + w + 40, FLOOR - h]], { fill: roof, lw: 7 });
  const wc = lit(tm) ? '#ffe08a' : '#bfe9ff'; shape(rr(x + w * .18, FLOOR - h * .42, w * .26, h * .2, 6), { fill: wc, lw: 5 }); shape(rr(x + w * .58, FLOOR - h * .42, w * .26, h * .2, 6), { fill: wc, lw: 5 });
}
function stall(x, c1, c2, t, goods) {
  shape(rect(x - 200, FLOOR - 230, 400, 230), { fill: '#a0744a', lw: 7 }); shape(rect(x - 220, FLOOR - 250, 440, 30), { fill: '#7d4a2a', lw: 6 });
  stroke([[x - 200, FLOOR - 250], [x - 200, FLOOR - 520]], 9, { line: '#5a3a2a' }); stroke([[x + 200, FLOOR - 250], [x + 200, FLOOR - 520]], 9, { line: '#5a3a2a' });
  for (let i = 0; i < 6; i++) shape([[x - 240 + i * 80, FLOOR - 560], [x - 160 + i * 80, FLOOR - 560], [x - 160 + i * 80, FLOOR - 470], [x - 200 + i * 80, FLOOR - 450], [x - 240 + i * 80, FLOOR - 470]], { fill: i % 2 ? c2 : c1, lw: 5 });
  for (let i = 0; i < 7; i++) shape(ell(x - 150 + i * 50, FLOOR - 268 - (i % 2) * 18, 26, 22, 14), { fill: goods[i % goods.length], lw: 4 });
}
function tree(x, s, col, trunk = '#7d4a2a', y = FLOOR) {
  shape(rect(x - 18 * s, y - 260 * s, 36 * s, 260 * s), { fill: trunk, lw: 6 });
  for (const [dx, dy, r] of [[0, -330, 120], [-80, -270, 90], [85, -265, 95]]) shape(ell(x + dx * s, y + dy * s, r * s, r * s * .9, 22), { fill: col, lw: 6 });
}
function pine(x, s, col, y = FLOOR) { shape(rect(x - 12 * s, y - 60 * s, 24 * s, 60 * s), { fill: '#5a3a2a', lw: 5 }); for (let k = 0; k < 3; k++) shape([[x - (110 - k * 25) * s, y - (50 + k * 90) * s], [x, y - (190 + k * 90) * s], [x + (110 - k * 25) * s, y - (50 + k * 90) * s]], { fill: col, lw: 5 }); }
function bunting(x0, x1, y, t, cols) {
  const pts = []; for (let i = 0; i <= 20; i++) { const x = lerp(x0, x1, i / 20); pts.push([x, y + Math.sin(i / 20 * Math.PI) * 60]); }
  stroke(pts, 4);
  for (let i = 1; i < 20; i++) { const [x, yy] = pts[i], sw = Math.sin(t * 3 + i) * 4; shape([[x - 22, yy], [x + 22, yy], [x + sw, yy + 46]], { fill: cols[i % cols.length], lw: 4 }); }
}
function candle(x, y, t, h = 60) { shape(rr(x - 10, y - h, 20, h, 5), { fill: '#f4f1ea', lw: 5 }); fillOnly(ell(x, y - h - 30, 40, 40, 16), '#ffcf4a', { boil: .3, alpha: .2 }); shape(spline([[x - 7, y - h - 2], [x + Math.sin(t * 9 + x) * 3, y - h - 30], [x + 7, y - h - 2]]), { fill: '#ffb03a', lw: 4 }); }
function shelfRow(x, y, w, cols, kind = 'jar') {
  shape(rect(x, y, w, 16), { fill: '#5a3420', lw: 5 });
  for (let i = 0; i < Math.floor(w / 70); i++) { const cx = x + 35 + i * 70, c = cols[i % cols.length];
    if (kind === 'jar') shape(rr(cx - 22, y - 60, 44, 60, 10), { fill: c, lw: 5 });
    else if (kind === 'bread') shape(ell(cx, y - 24, 32, 22, 16), { fill: c, lw: 5 });
    else shape(rect(cx - 14, y - 80 + hash(i + x) * 20, 28, 80 - hash(i + x) * 20), { fill: c, lw: 4 }); }
}
function gear(x, y, r, a, col) {
  const pts = []; for (let i = 0; i < 24; i++) { const ang = a + i / 24 * TAU, rr2 = i % 2 ? r : r * 1.18; pts.push([x + Math.cos(ang) * rr2, y + Math.sin(ang) * rr2]); }
  shape(pts, { fill: col, lw: 6 }); shape(ell(x, y, r * .35, r * .35, 16), { fill: mix(col, '#000000', .3), lw: 5 });
}

export function drawSet3(S, t, st = {}) {
  const p = S.pal, ty = S.type, tm = S.time || 'day';
  switch (ty) {
    case 'throne': {
      stoneWall(p);
      for (const x of [-420, 340, 1560, 2300]) archWin(x, 120, 200, 420, glass(tm));
      for (const x of [80, 1180, 1940]) banner(x, 60, 150, 360, p[2], '#ffcf4a');
      for (const x of [20, 1880]) torch(x, 560, t);
      stoneFloor(p);
      fillOnly([[860, FLOOR], [1060, FLOOR], [1300, FLOOR + 500], [620, FLOOR + 500]], p[2], { boil: .2 });
      if (S.throne !== false) {
        shape(rr(700, FLOOR - 70, 520, 70, 8), { fill: mix(p[1], p[3], .3), lw: 6 }); shape(rr(640, FLOOR - 30, 640, 40, 8), { fill: mix(p[1], p[3], .2), lw: 6 });
        shape([[840, FLOOR - 70], [840, FLOOR - 520], [900, FLOOR - 600], [960, FLOOR - 560], [1020, FLOOR - 600], [1080, FLOOR - 520], [1080, FLOOR - 70]], { fill: '#e0b040', lw: 7 });
        shape(rr(870, FLOOR - 480, 180, 300, 30), { fill: p[2], lw: 6 }); shape(rr(820, FLOOR - 200, 280, 60, 14), { fill: p[2], lw: 6 });
      } else { shape(rr(500, FLOOR - 230, 920, 40, 8), { fill: '#7d4a2a', lw: 6 }); shape(rect(540, FLOOR - 190, 840, 190), { fill: '#5a3420', lw: 6 }); drawProp('paper', 760, FLOOR - 230, t); drawProp('book', 1160, FLOOR - 230, t); }
      break;
    }
    case 'market': {
      sky(p, tm, FLOOR - 200); cloud(200, 120, 1); cloud(1300, 80, .8);
      for (let i = 0; i < 7; i++) timberHouse(-600 + i * 470, 400, 330 + hash(i * 3.1) * 120, i % 2 ? '#f1e8d2' : mix(p[0], '#ffffff', .4), i % 3 ? p[3] : '#a0442a', tm, i);
      bunting(-500, 900, 120, t, [p[2], '#ffcf4a', '#3e7cb1']); bunting(1000, 2400, 140, t, ['#ffcf4a', p[2], '#5f9e6e']);
      stall(120, p[2], '#f4f1ea', t, ['#f26b5b', '#ffcf4a', '#7cc95a']); stall(1800, '#3e7cb1', '#f4f1ea', t, ['#e0a050', '#c98a62', '#ffe08a']);
      if (S.sign) drawProp('sign', 1650, FLOOR - 20, t, { label: S.sign });
      cobbles(mix(p[1], '#ffffff', .15), mix(p[1], p[3], .35));
      break;
    }
    case 'study': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), p[0], { boil: 0 });
      for (let i = 0; i < 12; i++) stroke([[X0 + i * 300, -500], [X0 + i * 300, FLOOR]], 5, { line: mix(p[0], p[3], .25) });
      for (const x of [-480, 2140]) { shape(rect(x, 60, 420, FLOOR - 60), { fill: '#6b3e26', lw: 7 }); for (let r = 0; r < 5; r++) shelfRow(x, 220 + r * 150, 420, ['#d23c3c', '#3a6fd6', '#ffd23f', '#3aa86a', '#b05ab8', '#e8d2a0'], 'book'); }
      archWin(780, 110, 360, 420, glass(tm)); shape(rr(250, 160, 360, 260, 8), { fill: '#e8d2a0', lw: 6, shade: () => { stroke(spline([[290, 230], [380, 200], [470, 260], [560, 220]], false), 4); stroke(spline([[300, 330], [420, 300], [520, 360]], false), 4); dot(440, 290, 8, '#d23c3c'); } });
      shape(rect(1300, 160, 300, 330), { fill: '#7d4a2a', lw: 6 }); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { shape(rect(1316 + k * 96, 176 + r * 104, 84, 90), { fill: '#4a2e1c', lw: 4 }); shape(ell(1358 + k * 96, 236 + r * 104, 30, 14, 10), { fill: '#f4e8c8', lw: 3 }); }
      shape(rr(640, FLOOR - 230, 640, 40, 8), { fill: '#7d4a2a', lw: 6 }); shape(rect(680, FLOOR - 190, 560, 190), { fill: '#5a3420', lw: 6 });
      drawProp('paper', 820, FLOOR - 230, t); drawProp('book', 1000, FLOOR - 230, t); candle(1160, FLOOR - 230, t);
      woodFloor(mix(p[1], '#5a3420', .4), mix(p[1], p[3], .5));
      if (lit(tm)) fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .18, boil: 0 });
      break;
    }
    case 'bridge': {
      sky(p, tm, FLOOR - 160); cloud(300, 140, .9);
      hills([mix(p[1], '#ffffff', .3), mix(p[1], '#ffffff', .1)], FLOOR - 330, 140, 1);
      castle(1750, FLOOR - 330, .55, mix(p[0], '#9aa3ad', .5), p[2], p[2], t);
      fillOnly(rect(X0, FLOOR - 330, X1 - X0, 200), '#5aa0d0', { boil: 0 });
      for (let i = 0; i < 18; i++) { const x = X0 + ((i * 210 + t * 40) % (X1 - X0)); stroke([[x, FLOOR - 300 + (i % 4) * 40], [x + 80, FLOOR - 300 + (i % 4) * 40]], 4, { line: '#bfe9ff' }); }
      shape(rect(X0, FLOOR - 140, X1 - X0, 150), { fill: mix(p[1], '#9aa3ad', .4), lw: 7 });
      for (let i = 0; i < 15; i++) stroke([[X0 + i * 240, FLOOR - 140], [X0 + i * 240, FLOOR]], 4, { line: mix(p[1], p[3], .4) }); stroke([[X0, FLOOR - 70], [X1, FLOOR - 70]], 4, { line: mix(p[1], p[3], .4) });
      if (S.toll !== false) { shape(rect(1780, FLOOR - 420, 50, 420), { fill: '#7d4a2a', lw: 6 }); shape(rect(1830, FLOOR - 380, 560, 34), { fill: '#d23c3c', lw: 6, shade: () => { for (let k = 0; k < 5; k++) fillOnly(rect(1880 + k * 110, FLOOR - 380, 50, 34), '#f4f1ea', { boil: 0 }); } }); }
      stoneFloor(p, mix(p[1], '#9aa3ad', .55));
      break;
    }
    case 'battlements': {
      sky(p, tm, FLOOR - 200); if (tm !== 'night') { cloud(200, 160, 1); cloud(1200, 90, .8); }
      hills([mix(p[1], tm === 'night' ? '#0c1030' : '#ffffff', .35), mix(p[1], tm === 'night' ? '#0c1030' : '#ffffff', .15)], FLOOR - 260, 120, 3);
      for (let i = 0; i < 6; i++) { const x = 300 + i * 260; shape(rect(x, FLOOR - 300, 60, 40), { fill: '#f1e8d2', lw: 3 }); shape([[x - 10, FLOOR - 300], [x + 30, FLOOR - 330], [x + 70, FLOOR - 300]], { fill: '#a0442a', lw: 3 }); }
      shape(rect(-640, -200, 420, FLOOR + 200), { fill: mix(p[1], p[3], .1), lw: 7 }); for (let i = 0; i < 3; i++) shape(rect(-640 + i * 150, -270, 100, 80), { fill: mix(p[1], p[3], .1), lw: 6 });
      stroke([[-430, -270], [-430, -420]], 6); shape([[-430, -420], [-300 + 12 * Math.sin(t * 4), -385], [-430, -350]], { fill: p[2], lw: 5 }); archWin(-500, 120, 140, 240, lit(tm) ? '#ffe08a' : '#2b2233');
      crenels(FLOOR - 160, -220, X1, mix(p[1], p[3], .2), 120, 170, 120);
      if (lit(tm)) { torch(260, FLOOR - 380, t); torch(1660, FLOOR - 380, t); }
      stoneFloor(p);
      break;
    }
    case 'mountain': {
      sky(p, tm, FLOOR); cloud(500, 220, 1.1);
      for (const [x, w, h, c] of [[-300, 900, 760, mix(p[1], '#ffffff', .35)], [700, 1100, 900, mix(p[1], '#ffffff', .2)], [1900, 900, 700, mix(p[1], '#ffffff', .3)]]) {
        shape([[x - w / 2, FLOOR], [x - w * .1, FLOOR - h * .8], [x, FLOOR - h], [x + w * .12, FLOOR - h * .85], [x + w / 2, FLOOR]], { fill: c, lw: 6 });
        shape([[x - w * .1, FLOOR - h * .8], [x, FLOOR - h], [x + w * .12, FLOOR - h * .85], [x + w * .05, FLOOR - h * .78], [x - w * .03, FLOOR - h * .84]], { fill: '#f4f8ff', lw: 5 });
      }
      for (let i = 0; i < 6; i++) pine(-500 + i * 560 + hash(i) * 120, .9 + hash(i * 2) * .4, mix(p[2], '#000000', .25));
      ground(mix(p[3], '#9a8a7a', .5), p[3]);
      for (let i = 0; i < 5; i++) shape(ell(-300 + i * 620, FLOOR + 10, 90 + hash(i) * 40, 50, 16), { fill: '#8a8a90', lw: 6 });
      break;
    }
    case 'cave': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), mix(p[3], '#000000', .35), { boil: 0 });
      shape(spline([[1500, FLOOR], [1440, 500], [1600, 160], [1950, 80], [2300, 220], [2450, 600], [2420, FLOOR]]), { fill: glass(tm), lw: 8 });
      fillOnly(rect(1450, FLOOR - 160, 1000, 160), mix(p[2], '#5f9e6e', .5), { boil: .2, alpha: .8 });
      for (let i = 0; i < 9; i++) { const x = -600 + i * 380; shape([[x, -100], [x + 70, -100], [x + 35, 120 + hash(i) * 160]], { fill: mix(p[1], p[3], .4), lw: 6 }); }
      for (let i = 0; i < 6; i++) { const x = -500 + i * 330; shape(spline([[x - 120, FLOOR], [x - 60, FLOOR - 300 - hash(i * 3) * 200], [x + 80, FLOOR - 250], [x + 140, FLOOR]]), { fill: mix(p[1], p[3], .2 + hash(i) * .3), lw: 6 }); }
      for (let i = 0; i < 5; i++) { const x = 100 + i * 260, k = .6 + .4 * Math.sin(t * 2 + i); fillOnly(ell(x, FLOOR - 40, 60, 40, 16), p[2], { alpha: .25 * k, boil: .2 }); shape([[x - 20, FLOOR], [x, FLOOR - 90], [x + 20, FLOOR]], { fill: mix(p[2], '#ffffff', .3), lw: 4 }); }
      if (S.gold !== false) for (let i = 0; i < 14; i++) shape(ell(900 + (i % 7) * 50, FLOOR - 20 - Math.floor(i / 7) * 26, 26, 14, 12), { fill: '#ffcf4a', lw: 4 });
      ground(mix(p[1], p[3], .5), p[3]);
      break;
    }
    case 'meadow': {
      sky(p, tm, FLOOR - 120); if (tm === 'day') { cloud(300, 150, 1); cloud(1100, 90, .8); }
      hills([mix(p[1], '#ffffff', .25), p[1]], FLOOR - 260, 170, 4);
      if (S.castle) castle(1700, FLOOR - 330, .62, mix(p[0], '#9aa3ad', .55), p[2] || '#a0442a', p[2], t);
      if (S.tents) for (let i = 0; i < 3; i++) { const x = -200 + i * 900, c = [p[2], '#3e7cb1', '#ffcf4a'][i]; shape([[x - 170, FLOOR - 40], [x, FLOOR - 380], [x + 170, FLOOR - 40]], { fill: c, lw: 7, shade: () => { for (let k = -2; k <= 2; k++) stroke([[x, FLOOR - 380], [x + k * 70, FLOOR - 40]], 5, { line: '#f4f1ea' }); } }); stroke([[x, FLOOR - 380], [x, FLOOR - 470]], 5); shape([[x, FLOOR - 470], [x + 70 + 10 * Math.sin(t * 4 + i), FLOOR - 450], [x, FLOOR - 430]], { fill: '#f4f1ea', lw: 4 }); }
      else { tree(-300, 1, mix(p[1], '#000000', .15)); tree(2350, 1.1, mix(p[1], '#000000', .2)); }
      if (S.well) { shape(rr(1250, FLOOR - 170, 260, 170, 14), { fill: '#9aa3ad', lw: 7 }); stroke([[1270, FLOOR - 170], [1270, FLOOR - 380]], 10, { line: '#7d4a2a' }); stroke([[1490, FLOOR - 170], [1490, FLOOR - 380]], 10, { line: '#7d4a2a' }); shape([[1230, FLOOR - 380], [1380, FLOOR - 470], [1530, FLOOR - 380]], { fill: '#a0442a', lw: 6 }); }
      ground(p[2], mix(p[2], p[3], .3));
      for (let i = 0; i < 26; i++) { const x = X0 + hash(i * 5.3) * (X1 - X0), y = FLOOR + 20 + hash(i * 2.2) * 260; shape(ell(x, y, 9, 9, 8), { fill: ['#ffffff', '#ffcf4a', '#ff8fb1'][i % 3], lw: 3 }); }
      if (S.sketch) { fillOnly(rect(X0, -500, X1 - X0, 2000), '#ffffff', { alpha: .35, boil: 0 }); for (let i = 0; i < 14; i++) stroke([[X0 + i * 260, -400], [X0 + i * 260 + 120, FLOOR + 400]], 2, { line: '#9aa3ad', alpha: .6 }); }
      break;
    }
    case 'bakery': case 'shop': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), p[0], { boil: 0 }); fillOnly(rect(X0, 520, X1 - X0, FLOOR - 520), mix(p[0], p[3], .12), { boil: 0 });
      if (ty === 'bakery') {
        shape([[-560, FLOOR], [-560, 420], ...arc(-260, 420, 300, 300, Math.PI, TAU, 18), [40, FLOOR]], { fill: '#b0563a', lw: 7, shade: () => { for (let r = 0; r < 6; r++) stroke([[-560, 480 + r * 70], [40, 480 + r * 70]], 3, { line: '#8a3a2a' }); } });
        shape([...arc(-260, 640, 150, 130, Math.PI, TAU, 14), [-110, 780], [-410, 780]], { fill: '#2b1a1a', lw: 6, shade: () => { const k = .7 + .3 * Math.sin(t * 5); fillOnly(ell(-260, 760, 120 * k, 60 * k, 16), '#ff9a3a', { boil: .3 }); fillOnly(ell(-260, 770, 70 * k, 30 * k, 12), '#ffe08a', { boil: .3 }); } });
        for (let r = 0; r < 3; r++) shelfRow(1500, 220 + r * 170, 900, ['#e0a050', '#c98a62', '#f0c070', '#b07a3a'], 'bread');
      } else {
        for (let r = 0; r < 3; r++) shelfRow(1500, 220 + r * 170, 900, [p[2], '#ffcf4a', '#7fd1c2', '#ff8fb1'], 'jar');
        for (let i = 0; i < 5; i++) { const x = 160 + i * 260, sw = Math.sin(t * 1.5 + i) * 6; stroke([[x, -100], [x + sw, 120]], 3); shape(ell(x + sw, 170, 60, 70, 20), { fill: [p[2], '#ffcf4a', '#f26b5b'][i % 3], lw: 6, shade: () => fillOnly(ell(x + sw, 170, 40, 50, 16), '#fff4c8', { boil: .3, alpha: lit(tm) ? .7 : .25 }) }); }
      }
      shape(rr(560, 160, 560, 330, 10), { fill: glass(tm), lw: 7 }); stroke([[840, 160], [840, 490]], 6); if (S.sign) text(S.sign, 840, 120, { font: '900 56px "Titan One"', fill: p[2], outlineW: 8 });
      shape(rect(500, FLOOR - 270, 1000, 40), { fill: mix(p[2], '#ffffff', .25), lw: 7 }); shape(rect(520, FLOOR - 232, 960, 232), { fill: '#8a5a3a', lw: 7 });
      if (ty === 'bakery') { drawProp('cake', 700, FLOOR - 270, t); for (let i = 0; i < 4; i++) shape(ell(920 + i * 120, FLOOR - 296, 50, 28, 16), { fill: '#e0a050', lw: 5 }); }
      else { drawProp('lamp', 760, FLOOR - 270, t); drawProp('bottle', 1100, FLOOR - 270, t); }
      woodFloor(mix(p[1], '#a0744a', .5), mix(p[1], p[3], .45));
      if (tm === 'night') fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .15, boil: 0 });
      break;
    }
    case 'farmyard': {
      sky(p, tm, FLOOR - 140); cloud(400, 140, 1);
      hills([mix(p[1], '#ffffff', .3)], FLOOR - 220, 120, 6);
      shape(rect(1200, FLOOR - 460, 640, 460), { fill: '#c8463a', lw: 7 }); shape([[1150, FLOOR - 460], [1520, FLOOR - 700], [1890, FLOOR - 460]], { fill: '#7d4a2a', lw: 7 });
      shape(rect(1400, FLOOR - 300, 240, 300), { fill: '#8a2f2a', lw: 7 }); stroke([[1400, FLOOR - 300], [1640, FLOOR]], 6, { line: '#f4f1ea' }); stroke([[1640, FLOOR - 300], [1400, FLOOR]], 6, { line: '#f4f1ea' });
      for (const [x, s] of [[-350, 1], [-120, .8], [2250, 1.1]]) shape(spline([[x - 130 * s, FLOOR], [x - 110 * s, FLOOR - 170 * s], [x, FLOOR - 230 * s], [x + 110 * s, FLOOR - 170 * s], [x + 130 * s, FLOOR]]), { fill: '#f0c050', lw: 6 });
      for (let i = 0; i < 14; i++) shape(rect(X0 + 100 + i * 240, FLOOR - 120, 16, 120), { fill: '#a0744a', lw: 5 }); stroke([[X0, FLOOR - 100], [X1, FLOOR - 100]], 7, { line: '#a0744a' }); stroke([[X0, FLOOR - 55], [X1, FLOOR - 55]], 7, { line: '#a0744a' });
      shape(rr(400, FLOOR - 80, 300, 80, 10), { fill: '#7d4a2a', lw: 6 });
      ground(mix(p[2], '#8a6a3a', .4), mix(p[2], p[3], .4));
      break;
    }
    case 'castlekitchen': {
      stoneWall(p);
      shape(rect(-500, 300, 760, FLOOR - 300), { fill: mix(p[1], p[3], .3), lw: 8 }); shape(rect(-560, 260, 880, 60), { fill: mix(p[1], p[3], .1), lw: 7 });
      shape(rect(-430, 420, 620, FLOOR - 420), { fill: '#1b1218', lw: 7, shade: () => { const k = .75 + .25 * Math.sin(t * 6); fillOnly(ell(-120, FLOOR - 30, 240 * k, 90 * k, 18), '#ff9a3a', { boil: .3 }); fillOnly(ell(-120, FLOOR - 20, 140 * k, 50 * k, 14), '#ffe08a', { boil: .3 }); } });
      shape([...arc(-120, FLOOR - 150, 130, 110, 0, Math.PI, 16)], { fill: '#2b2b38', lw: 7 }); fillOnly(ell(-120, FLOOR - 150, 120, 22, 18), '#7cc95a', { boil: .4 });
      for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; fillOnly(ell(-160 + i * 40, FLOOR - 180 - u * 140, 18 + u * 20, 14 + u * 14, 12), '#f4f8ff', { alpha: .6 * (1 - u), boil: .3 }); }
      stroke([[500, 120], [1500, 120]], 8, { line: '#5a3a2a' }); for (let i = 0; i < 6; i++) { const x = 560 + i * 170; stroke([[x, 120], [x, 170]], 4); shape([...arc(x, 210, 44, 40, 0, TAU, 16)], { fill: '#c8763a', lw: 5 }); }
      for (let r = 0; r < 2; r++) shelfRow(1700, 280 + r * 180, 760, ['#e8d2a0', p[2], '#7fd1c2', '#c98a62'], 'jar');
      shape(rr(560, FLOOR - 250, 900, 40, 8), { fill: '#a0744a', lw: 6 }); for (const x of [600, 1400]) shape(rect(x, FLOOR - 210, 30, 210), { fill: '#7d4a2a', lw: 5 });
      drawProp('soup', 800, FLOOR - 250, t); for (let i = 0; i < 4; i++) shape(ell(1050 + i * 80, FLOOR - 275, 32, 26, 14), { fill: ['#f26b5b', '#ffcf4a', '#7cc95a', '#b05ab8'][i], lw: 5 });
      stoneFloor(p);
      break;
    }
    case 'banquet': {
      stoneWall(p);
      for (const x of [-380, 2240]) archWin(x, 120, 200, 420, glass(tm));
      for (const x of [140, 740, 1340, 1900]) banner(x, 60, 140, 320, p[2], '#ffcf4a');
      stroke([[960, -300], [960, 80]], 6); shape(rr(660, 80, 600, 30, 10), { fill: '#5a3a2a', lw: 6 }); for (let i = 0; i < 6; i++) candle(700 + i * 104, 80, t, 40);
      shape(rr(-200, FLOOR - 300, 2300, 50, 10), { fill: '#f4f1ea', lw: 7 }); shape(rect(-180, FLOOR - 252, 2260, 120), { fill: mix(p[2], '#ffffff', .1), lw: 6 });
      for (let i = 0; i < 9; i++) { const x = -60 + i * 260; shape(ell(x, FLOOR - 302, 60, 14, 16), { fill: '#ffffff', lw: 4 }); if (i % 2) shape(rr(x + 80, FLOOR - 370, 34, 70, 8), { fill: '#e0b040', lw: 5 }); }
      drawProp('cake', 960, FLOOR - 300, t); shape(ell(500, FLOOR - 330, 90, 50, 20), { fill: '#c97a3a', lw: 6 }); shape(ell(1450, FLOOR - 325, 80, 40, 20), { fill: '#7cc95a', lw: 6 });
      stoneFloor(p);
      break;
    }
    case 'workshop': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), mix(p[0], '#a0744a', .25), { boil: 0 }); for (let i = 0; i < 16; i++) stroke([[X0 + i * 220, -500], [X0 + i * 220, FLOOR]], 4, { line: mix(p[0], p[3], .3) });
      shape(rect(-400, 150, 700, 380), { fill: '#c8a878', lw: 7 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) dot(-340 + i * 110, 200 + j * 110, 6, '#5a3a2a');
      stroke([[-300, 220], [-300, 340]], 8); stroke([[-100, 210], [-60, 380]], 9); shape(ell(130, 280, 50, 50, 18), { fill: '#c0c6cf', lw: 6 });
      archWin(700, 120, 320, 380, glass(tm));
      for (let r = 0; r < 3; r++) shelfRow(1500, 220 + r * 170, 900, S.goods === 'pillow' ? ['#ff8fb1', '#7fd1c2', '#ffe08a', '#b0a0ff'] : [p[2], '#e8d2a0', '#7fd1c2', '#c98a62'], S.goods === 'pillow' ? 'bread' : 'jar');
      shape(rr(500, FLOOR - 260, 900, 50, 8), { fill: '#8a5a3a', lw: 7 }); for (const x of [540, 1340]) shape(rect(x, FLOOR - 210, 40, 210), { fill: '#6b3e26', lw: 6 });
      drawProp('gadget', 700, FLOOR - 260, t); drawProp('lamp', 1000, FLOOR - 260, t); drawProp('book', 1240, FLOOR - 260, t);
      woodFloor(mix(p[1], '#8a5a3a', .4), mix(p[1], p[3], .45));
      if (tm === 'night') { fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .2, boil: 0 }); fillOnly(ell(1000, FLOOR - 400, 600, 400, 30), '#ffcf4a', { alpha: .08, boil: 0 }); }
      break;
    }
    case 'bedchamber': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), p[0], { boil: 0 }); for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) fillOnly(ell(X0 + 90 + i * 190, 60 + j * 130, 16, 16, 10), mix(p[0], p[2], .25), { boil: .2 });
      archWin(-260, 140, 300, 420, glass(tm)); if (tm === 'night') shape(ell(-110, 260, 50, 50, 20), { fill: '#fff4c8', lw: 5 });
      for (const x of [1250, 2150]) shape(rect(x, 80, 40, FLOOR - 80), { fill: '#6b3e26', lw: 6 });
      shape(rr(1200, 40, 1040, 90, 20), { fill: p[2], lw: 7 }); for (const x of [1220, 2120]) shape([[x, 120], [x + 100, 120], [x + 70, 600], [x + 20, 600]], { fill: mix(p[2], p[3], .2), lw: 6 });
      shape(rr(1270, FLOOR - 340, 900, 180, 30), { fill: '#f4f1ea', lw: 7 }); shape(rr(1240, FLOOR - 250, 960, 250, 30), { fill: p[2], lw: 7 }); for (let i = 0; i < 3; i++) shape(rr(1300 + i * 140, FLOOR - 400, 160, 90, 40), { fill: '#ffffff', lw: 6 });
      shape(rr(600, FLOOR - 220, 200, 220, 12), { fill: '#7d4a2a', lw: 6 }); candle(700, FLOOR - 220, t);
      woodFloor(mix(p[1], '#7d4a2a', .4), mix(p[1], p[3], .5)); shape(ell(960, FLOOR + 80, 600, 70, 30), { fill: mix(p[2], '#ffffff', .2), lw: 6 });
      if (tm === 'night') fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .25, boil: 0 });
      break;
    }
    case 'attic': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), mix(p[0], '#7d4a2a', .3), { boil: 0 });
      for (let i = 0; i < 14; i++) stroke([[X0 + i * 260, -500], [X0 + i * 260, FLOOR]], 4, { line: mix(p[0], p[3], .35) });
      shape([[X0, -500], [960, -500], [X0, 500]], { fill: '#5a3a2a', lw: 7 }); shape([[X1, -500], [960, -500], [X1, 500]], { fill: '#5a3a2a', lw: 7 });
      for (const k of [.3, .6]) { stroke([[lerp(X0, 960, k), lerp(500, -500, k)], [lerp(X1, 960, k), lerp(500, -500, k)]], 14, { line: '#6b4a32' }); }
      shape(ell(960, 230, 160, 160, 30), { fill: glass(tm), lw: 9 }); stroke([[800, 230], [1120, 230]], 6); stroke([[960, 70], [960, 390]], 6);
      for (const [x, w, h] of [[-300, 260, 200], [-80, 200, 150], [2000, 300, 220]]) shape(rect(x, FLOOR - h, w, h), { fill: '#a0744a', lw: 6, shade: () => stroke([[x, FLOOR - h * .5], [x + w, FLOOR - h * .5]], 4) });
      shape(rr(1500, FLOOR - 200, 360, 200, 30), { fill: '#7d4a2a', lw: 7 }); shape(rect(1500, FLOOR - 120, 360, 20), { fill: '#e0b040', lw: 5 });
      const sw = Math.sin(t * 1.2) * 8; stroke([[600, -100], [600 + sw, 200]], 3); shape(rr(570 + sw, 200, 60, 80, 12), { fill: '#ffcf4a', lw: 5 }); fillOnly(ell(600 + sw, 240, 160, 160, 20), '#ffcf4a', { alpha: lit(tm) ? .15 : .06, boil: 0 });
      stroke(arc(X0 + 300, 420, 120, 120, -Math.PI * .5, 0, 8), 2, { line: '#d8d8e0' }); stroke(arc(X0 + 300, 420, 70, 70, -Math.PI * .5, 0, 8), 2, { line: '#d8d8e0' });
      woodFloor(mix(p[1], '#7d4a2a', .5), mix(p[1], p[3], .5));
      if (tm === 'night') fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .25, boil: 0 });
      break;
    }
    case 'gate': {
      sky(p, tm, FLOOR - 120);
      const wc = mix(p[1], '#9aa3ad', .4);
      crenels(-60, X0, X1, wc, 100, 140, 100);
      for (let r = 0; r < 9; r++) stroke([[X0, 40 + r * 100], [X1, 40 + r * 100]], 3, { line: mix(wc, p[3], .35) });
      for (const x of [380, 1540]) { shape(rect(x - 160, -240, 320, FLOOR + 240), { fill: mix(wc, p[3], .1), lw: 7 }); for (let i = 0; i < 3; i++) shape(rect(x - 160 + i * 120, -310, 80, 80), { fill: mix(wc, p[3], .1), lw: 6 }); archWin(x - 40, 80, 80, 160, lit(tm) ? '#ffe08a' : '#2b2233'); }
      shape([...arc(960, 380, 300, 300, Math.PI, TAU, 18), [1260, FLOOR], [660, FLOOR]], { fill: '#2b1f24', lw: 8, shade: () => { fillOnly(rect(660, 380, 600, FLOOR - 380), mix(p[2], '#000000', .55), { boil: 0, alpha: .5 }); for (let i = 0; i < 8; i++) stroke([[690 + i * 76, 80], [690 + i * 76, 300]], 8, { line: '#6d7383' }); for (let j = 0; j < 3; j++) stroke([[660, 120 + j * 80], [1260, 120 + j * 80]], 8, { line: '#6d7383' }); } });
      for (const x of [140, 1780]) { stroke([[x, -240], [x, -380]], 6); shape([[x, -380], [x + 130 + 12 * Math.sin(t * 4 + x), -350], [x, -320]], { fill: p[2], lw: 5 }); }
      if (lit(tm)) { torch(600, 560, t); torch(1320, 560, t); }
      ground(mix(p[2], '#a08a6a', .5), mix(p[2], p[3], .4));
      break;
    }
    case 'garden': {
      sky(p, tm, FLOOR - 160); cloud(300, 120, .9);
      castle(1800, FLOOR - 300, .5, mix(p[0], '#9aa3ad', .55), p[2], p[2], t);
      for (let i = 0; i < 8; i++) shape(rr(-650 + i * 420, FLOOR - 300, 360, 300, 60), { fill: mix(p[1], '#000000', .1 + (i % 2) * .08), lw: 7 });
      for (const x of [300, 1620]) { shape(rect(x - 14, FLOOR - 200, 28, 200), { fill: '#7d4a2a', lw: 5 }); shape(ell(x, FLOOR - 290, 110, 110, 24), { fill: mix(p[1], '#000000', .2), lw: 7 }); }
      shape(ell(960, FLOOR - 30, 300, 60, 30), { fill: '#c0c6cf', lw: 7 }); fillOnly(ell(960, FLOOR - 40, 260, 40, 24), '#7fc8ff', { boil: .2 });
      shape(rr(930, FLOOR - 300, 60, 260, 20), { fill: '#c0c6cf', lw: 6 }); shape(ell(960, FLOOR - 300, 110, 30, 20), { fill: '#c0c6cf', lw: 6 });
      for (let i = 0; i < 8; i++) { const u = (t * .9 + i / 8) % 1, a = i / 8 * TAU; fillOnly(ell(960 + Math.cos(a) * 60 * u * 2, FLOOR - 320 - Math.sin(u * Math.PI) * 120 + u * 260, 8, 10, 8), '#bfe9ff', { boil: .2, alpha: 1 - u * .5 }); }
      for (let i = 0; i < 20; i++) shape(ell(X0 + 80 + i * 170, FLOOR + 30 + (i % 2) * 30, 16, 16, 10), { fill: ['#ff8fb1', '#ffcf4a', '#f26b5b', '#ffffff'][i % 4], lw: 4 });
      ground(mix(p[2], '#e8d2a0', .5), mix(p[2], p[3], .3));
      if (tm === 'night') fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .2, boil: 0 });
      break;
    }
    case 'belfry': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), mix(p[3], '#5a3a2a', .4), { boil: 0 });
      for (let i = 0; i < 10; i++) stroke([[X0 + i * 360, -500], [X0 + i * 360, FLOOR]], 16, { line: '#4a2e20' });
      stroke([[X0, 40], [X1, 40]], 18, { line: '#4a2e20' });
      shape(ell(1650, 300, 300, 300, 40), { fill: glass(tm), lw: 10, shade: () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke([[1650 + Math.cos(a) * 240, 300 + Math.sin(a) * 240], [1650 + Math.cos(a) * 280, 300 + Math.sin(a) * 280]], 8); } } });
      const a = t * TAU / 40; stroke([[1650, 300], [1650 - Math.sin(a) * 200, 300 - Math.cos(a) * 200]], 9); stroke([[1650, 300], [1650 - Math.sin(a / 12) * 130, 300 - Math.cos(a / 12) * 130]], 12);
      gear(80, 420, 150, t * .5, '#c8963a'); gear(360, 640, 100, -t * .75, '#b07a3a'); gear(-160, 720, 90, -t * .8, '#9a6a3a');
      stroke([[900, -100], [900, 80]], 8); shape(spline([[760, 380], [790, 160], [900, 80], [1010, 160], [1040, 380], [1060, 420], [740, 420]]), { fill: '#d8a040', lw: 8, shade: () => fillOnly(rect(740, 80, 90, 360), '#00000033', { boil: .3 }) });
      shape(ell(900, 430, 30, 30, 14), { fill: '#8a6a2a', lw: 6 }); stroke([[1040, 300], [1100, FLOOR - 40]], 5, { line: '#c8a878' });
      woodFloor('#6b4a32', '#4a2e20');
      if (tm === 'night') fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#0a0820', { alpha: .2, boil: 0 });
      break;
    }
    case 'schoolyard': {
      sky(p, tm, FLOOR - 200); if (tm === 'day') cloud(400, 110, .9);
      shape(rect(-300, 120, 2500, FLOOR - 200), { fill: mix(p[0], '#f4f1ea', .7), lw: 7 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) shape(rr(-240 + i * 280, 180 + r * 170, 200, 110, 6), { fill: lit(tm) && hash(i + r * 9) > .4 ? '#ffe08a' : '#bfe9ff', lw: 5 });
      shape(rect(840, -40, 240, 170), { fill: mix(p[0], '#f4f1ea', .6), lw: 7 }); shape(ell(960, 40, 70, 70, 30), { fill: '#ffffff', lw: 6 }); { const k = t * TAU / 50; stroke([[960, 40], [960 + Math.sin(k) * 52, 40 - Math.cos(k) * 52]], 5); stroke([[960, 40], [960, 4]], 7); }
      for (const x of [-420, 2300]) { shape(rect(x - 20, FLOOR - 300, 40, 300), { fill: '#6b3e26', lw: 6 }); for (const [dx, dy, r] of [[0, -400, 150], [-110, -330, 110], [110, -330, 115]]) shape(ell(x + dx, FLOOR + dy, r, r * .85, 24), { fill: tm === 'night' ? '#b0789a' : '#ffb8cf', lw: 6 }); }
      for (let i = 0; i < 12; i++) { const u = (t * .15 + hash(i)) % 1; fillOnly(ell(-500 + hash(i * 3) * 3000 - u * 200, -100 + u * 1100, 7, 5, 8), '#ffc8d8', { boil: .2 }); }
      shape(rr(560, FLOOR - 120, 380, 26, 8), { fill: '#a0744a', lw: 6 }); for (const x of [590, 910]) stroke([[x, FLOOR - 96], [x, FLOOR - 20]], 8);
      shape(rect(X0, FLOOR - 20, X1 - X0, 520), { fill: '#c8c0b0', lw: 7 }); for (let i = 0; i < 14; i++) stroke([[X0 + i * 260, FLOOR - 20], [X0 + i * 260 - 90, FLOOR + 500]], 3, { line: '#a8a090' });
      break;
    }
    case 'oldtown': {
      sky(p, tm, FLOOR - 200);
      if (S.tower) { shape(rect(860, -260, 200, FLOOR - 200), { fill: mix(p[1], '#e8d2a0', .4), lw: 7 }); shape([[830, -260], [960, -420], [1090, -260]], { fill: p[3], lw: 7 }); shape(ell(960, -120, 70, 70, 24), { fill: '#ffffff', lw: 6 }); const k = t * TAU / 60; stroke([[960, -120], [960 + Math.sin(k) * 50, -120 - Math.cos(k) * 50]], 5); }
      for (let i = 0; i < 7; i++) { if (S.tower && i === 3) continue; const x = -620 + i * 460, h = 360 + hash(i * 4.1) * 100, c = [mix(p[0], '#f4f1ea', .6), mix(p[1], '#f4f1ea', .5), '#e8d2a0'][i % 3];
        shape(rect(x, FLOOR - h, 400, h + 20), { fill: c, lw: 7 });
        shape(spline([[x - 50, FLOOR - h + 10], [x + 200, FLOOR - h - 110], [x + 450, FLOOR - h + 10], [x + 200, FLOOR - h - 40]]), { fill: p[3], lw: 7 });
        shape(rr(x + 40, FLOOR - h + 60, 130, 100, 6), { fill: lit(tm) ? '#ffe08a' : '#bfe9ff', lw: 5 }); shape(rr(x + 230, FLOOR - h + 60, 130, 100, 6), { fill: lit(tm) ? '#ffe08a' : '#bfe9ff', lw: 5 });
        shape(rect(x + 30, FLOOR - 250, 340, 50), { fill: p[2], lw: 5 }); shape(rr(x + 140, FLOOR - 190, 120, 190, 8), { fill: mix(c, '#000000', .35), lw: 6 }); }
      const pts = []; for (let i = 0; i <= 24; i++) pts.push([X0 + i * (X1 - X0) / 24, 60 + Math.sin(i / 24 * Math.PI * 4) * 30]); stroke(pts, 3);
      for (let i = 1; i < 24; i += 2) { const [x, y] = pts[i]; shape(ell(x, y + 40, 26, 34, 16), { fill: i % 4 === 1 ? '#f26b5b' : '#ffcf4a', lw: 4, shade: () => fillOnly(ell(x, y + 40, 16, 22, 12), '#fff4c8', { boil: .3, alpha: lit(tm) ? .8 : .2 }) }); }
      cobbles(mix(p[1], '#c8c0b0', .6), mix(p[1], p[3], .4));
      if (S.sketch) { fillOnly(rect(X0, -500, X1 - X0, 2000), '#ffffff', { alpha: .4, boil: 0 }); }
      break;
    }
    case 'riverbank': {
      sky(p, tm, FLOOR - 220);
      for (let i = 0; i < 10; i++) { const x = -600 + i * 340, h = 160 + hash(i * 1.7) * 160; fillOnly(rect(x, FLOOR - 380 - h, 260, h), mix(p[1], '#ffffff', .35), { boil: .1 }); }
      stroke(spline([[200, FLOOR - 330], [700, FLOOR - 470], [1200, FLOOR - 330]], false), 10); stroke([[200, FLOOR - 330], [1200, FLOOR - 330]], 8);
      fillOnly(rect(X0, FLOOR - 380, X1 - X0, 240), mix('#5aa0d0', p[0], .3), { boil: 0 });
      for (let i = 0; i < 20; i++) { const x = X0 + ((i * 190 + t * 50) % (X1 - X0)); stroke([[x, FLOOR - 350 + (i % 5) * 44], [x + 70, FLOOR - 350 + (i % 5) * 44]], 4, { line: tm === 'dusk' ? '#ffd08a' : '#e0f4ff' }); }
      shape(spline([[X0, FLOOR - 140], [400, FLOOR - 170], [1400, FLOOR - 130], [X1, FLOOR - 160], [X1, FLOOR + 600], [X0, FLOOR + 600]]), { fill: p[2], lw: 7 });
      for (let i = 0; i < 16; i++) { const x = -600 + i * 210 + hash(i) * 60, sw = Math.sin(t * 2 + i) * 6; stroke(spline([[x, FLOOR - 120], [x + sw, FLOOR - 220], [x + sw * 2, FLOOR - 290]], false), 5, { line: mix(p[2], '#000000', .3) }); }
      ground(p[2], mix(p[2], p[3], .3));
      break;
    }
    case 'blank': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 1000), '#fbf8f0', { boil: 0 });
      for (const [x, y, w, h] of [[-560, -200, 900, 560], [420, -260, 700, 440], [1200, -180, 1100, 520], [-500, 420, 640, 380], [1760, 400, 700, 420]]) stroke([...rect(x, y, w, h), [x, y]], 10, { line: '#1b1422', alpha: .85 });
      for (let i = 0; i < 9; i++) stroke([[X0 + 200 + i * 340, 520 + hash(i) * 100], [X0 + 380 + i * 340, 480 + hash(i * 2) * 120]], 3, { line: '#9aa3ad', alpha: .7 });
      for (let i = 0; i < 4; i++) fillOnly(ell(200 + i * 520, 300 + hash(i * 5) * 300, 40 + hash(i) * 30, 30, 16), '#1b1422', { alpha: .12 + .05 * Math.sin(t + i), boil: .3 });
      stroke([[X0, FLOOR], [X1, FLOOR]], 6, { line: '#1b1422' }); fillOnly(rect(X0, FLOOR, X1 - X0, 500), '#efe9dc', { boil: 0 });
      break;
    }
    default: return false;
  }
  return true;
}
export const SET3_TYPES = ['throne', 'market', 'study', 'bridge', 'battlements', 'mountain', 'cave', 'meadow', 'bakery', 'shop', 'farmyard', 'castlekitchen', 'banquet', 'workshop', 'bedchamber', 'attic', 'gate', 'garden', 'belfry', 'schoolyard', 'oldtown', 'riverbank', 'blank'];
