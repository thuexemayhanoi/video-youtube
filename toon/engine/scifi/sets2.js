// sets2.js — more parametric backgrounds for the Toon Universe engine (original code).
// types: diner, moon, mars, desert, ocean, underwater, sky, arcade, library, train, platform, neoncity, suburb, stage, countryside, beach,
//        garage, theater (= stage), station (= platform), saturn (= alien ringed sky), museum
// pal: [sky/wall, darker, accent, deep]; time: day | dawn | dusk | night
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, shape, fillOnly, stroke, ell, arc, spline, rr, rect, dot, text, bands } from './toon.js';
import { drawProp } from './props.js';
import { drawSet3 } from './sets3.js';

const FLOOR = 900, X0 = -700, X1 = 2620;
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };
const sky = (p, time, y1 = FLOOR) => {
  const top = time === 'night' ? '#0c1030' : time === 'dusk' ? mix(p[0], '#3a1f5a', .5) : time === 'dawn' ? mix(p[0], '#ffb38a', .4) : p[0];
  bands([top, mix(top, p[2], .25), mix(top, p[2], .5)], -500, y1);
  if (time === 'night') for (let i = 0; i < 70; i++) dot(X0 + hash(i * 1.3) * (X1 - X0), -300 + hash(i * 2.1) * 800, 1.5 + hash(i) * 2.5, '#ffffff');
};
const wallp = p => { fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), p[0], { boil: 0 }); fillOnly(rect(X0, 560, X1 - X0, FLOOR - 560), mix(p[0], p[3], .15), { boil: 0 }); stroke([[X0, 560], [X1, 560]], 4, { line: mix(p[0], p[3], .5) }); };
const floorp = (col, line) => { shape(rect(X0, FLOOR, X1 - X0, 500), { fill: col, lw: 7 }); for (let i = 0; i < 14; i++) stroke([[X0 + i * 260, FLOOR + 30], [X0 + i * 260 - 80, FLOOR + 200]], 4, { line }); };
const ground = (col, deep) => { shape(rect(X0, FLOOR - 10, X1 - X0, 520), { fill: col, lw: 7 }); for (let i = 0; i < 22; i++) fillOnly(ell(X0 + hash(i * 3.7) * (X1 - X0), FLOOR + 40 + hash(i * 1.9) * 300, 30 + hash(i) * 50, 8 + hash(i + 2) * 8, 14), deep, { boil: .2, alpha: .5 }); };
const hills = (cols, y, amp, seed = 0) => cols.forEach((c, k) => { const pts = [[X0, FLOOR + 10]]; for (let i = 0; i <= 24; i++) { const x = X0 + i / 24 * (X1 - X0); pts.push([x, y + k * 70 - amp * (.5 + .5 * Math.sin(i * .9 + k * 2 + seed)) * (1 - k * .25)]); } pts.push([X1, FLOOR + 10]); shape(pts, { fill: c, lw: 5 }); });
const win = (x, y, w, h, col, line = INK) => { shape(rr(x, y, w, h, 8), { fill: col, lw: 6 }); stroke([[x + w / 2, y], [x + w / 2, y + h]], 5); };

export function drawSet2(S, t, st = {}) {
  const p = S.pal, ty = S.type, tm = S.time || 'day';
  switch (ty) {
    case 'diner':
      wallp(p); for (let i = 0; i < 5; i++) win(-500 + i * 520, 140, 380, 300, tm === 'night' ? '#1e2850' : '#bfe9ff');
      text(S.sign || 'DINER', 960, 90, { font: '900 90px "Titan One"', fill: p[2], outlineW: 10 });
      shape(rect(X0, FLOOR - 300, X1 - X0, 40), { fill: mix(p[2], '#ffffff', .2) }); shape(rect(X0, FLOOR - 262, X1 - X0, 262), { fill: p[1] });
      for (let i = 0; i < 9; i++) { const x = -500 + i * 360; shape(rect(x - 8, FLOOR - 120, 16, 120), { fill: '#9aa3ad' }); shape(ell(x, FLOOR - 128, 60, 20, 20), { fill: p[2] }); }
      drawProp('coffee', 300, FLOOR - 300, t); drawProp('cake', 1400, FLOOR - 300, t);
      for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) fillOnly(rect(X0 + i * 210 + (j % 2) * 105, FLOOR + j * 105, 105, 105), j % 2 === i % 2 ? '#f4f1ea' : '#2b2b38', { boil: 0 });
      break;
    case 'moon': case 'mars': {
      const isM = ty === 'mars';
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), isM ? mix('#e08a5a', p[0], .3) : '#05060f', { boil: 0 });
      if (!isM) { for (let i = 0; i < 90; i++) dot(X0 + hash(i) * (X1 - X0), -300 + hash(i + 7) * 1000, 1.5 + hash(i + 2) * 3, '#ffffff'); shape(ell(1500, 170, 110, 110, 40), { fill: '#5aa0e8', shade: () => fillOnly(ell(1470, 150, 60, 40, 20), '#7cc95a', { boil: .3 }) }); }
      else shape(ell(300, 160, 50, 50, 30), { fill: '#fff3c4' });
      hills([isM ? '#c0603a' : '#8a8f9e', isM ? '#a94f2e' : '#a7acb8'], FLOOR - 160, 180, 1);
      ground(isM ? '#d97a4a' : '#c9ccd4', isM ? '#a94f2e' : '#9a9eab');
      for (let i = 0; i < 6; i++) { const x = -300 + i * 500 + hash(i) * 120; shape(ell(x, FLOOR + 60 + hash(i + 3) * 160, 90, 26, 24), { fill: isM ? '#b65a35' : '#a7acb8', lw: 5 }); }
      if (S.base) { shape(rr(1300, FLOOR - 260, 520, 260, 120), { fill: '#e8eef2' }); shape(rr(1380, FLOOR - 200, 120, 90, 40), { fill: '#6fd3ff' }); stroke([[1700, FLOOR - 260], [1700, FLOOR - 420]], 8); shape(ell(1700, FLOOR - 430, 40, 14, 16), { fill: '#d23c3c' }); }
      break;
    }
    case 'desert': {
      sky(p, tm, FLOOR - 200);
      if (tm !== 'night') shape(ell(1500, 260, 130, 130, 40), { fill: mix(p[2], '#ffffff', .4) });
      for (let i = 0; i < 6; i++) { const x = -400 + i * 520; fillOnly(rect(x, FLOOR - 340 - hash(i) * 120, 50, 340), mix(p[3], '#000000', .2), { boil: .2 }); if (tm === 'night' || S.neon) stroke(rect(x + 8, FLOOR - 320 - hash(i) * 120, 34, 40), 4, { line: ['#ff4fd8', '#4ff0ff', '#ffe14f'][i % 3], closed: true }); }
      hills([mix(p[1], p[3], .3), p[1]], FLOOR - 120, 120, 3); ground(p[2], mix(p[2], p[3], .4));
      shape(rect(X0, FLOOR + 120, X1 - X0, 120), { fill: '#2b2b38' }); for (let i = 0; i < 12; i++) fillOnly(rect(X0 + ((i * 300 - t * 600) % 3300 + 3300) % 3300, FLOOR + 172, 140, 14), '#ffd23f', { boil: 0 });
      break;
    }
    case 'ocean': case 'beach': {
      sky(p, tm, FLOOR - 220);
      for (let i = 0; i < 4; i++) { const x = ((i * 700 + t * 20) % 3200) - 600; shape(ell(x, 140 + i * 40, 130, 40, 20), { fill: '#ffffff', lw: 5 }); }
      const sea = mix(p[1], '#1f6fa8', .5), ys = ty === 'beach' ? FLOOR - 180 : FLOOR - 260;
      fillOnly(rect(X0, ys, X1 - X0, 1200), sea, { boil: 0 });
      for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 40; i++) { const x = X0 + i / 40 * (X1 - X0); pts.push([x, ys + 30 + k * 60 + Math.sin(x * .01 + t * 2 + k) * 10]); } stroke(pts, 4, { line: mix(sea, '#ffffff', .35) }); }
      if (ty === 'beach') { shape(spline([[X0, FLOOR - 60], [400, FLOOR - 90], [1400, FLOOR - 70], [X1, FLOOR - 100], [X1, FLOOR + 500], [X0, FLOOR + 500]]), { fill: '#f3d9a0', lw: 7 }); shape(rect(1500, FLOOR - 420, 20, 420), { fill: '#7d4a2a' }); shape(arc(1510, FLOOR - 420, 220, 90, Math.PI, TAU, 20), { fill: p[2], lw: 6 }); }
      else { shape(spline([[X0, FLOOR - 40], [960, FLOOR - 70], [X1, FLOOR - 40], [X1, FLOOR + 500], [X0, FLOOR + 500]]), { fill: '#a0744a', lw: 7 }); for (let i = 0; i < 10; i++) stroke([[X0 + i * 340, FLOOR - 50], [X0 + i * 340, FLOOR + 400]], 4, { line: '#7d5530' }); shape(rect(X0, FLOOR - 160, X1 - X0, 16), { fill: '#7d5530' }); }
      break;
    }
    case 'underwater': {
      bands(['#0b3a6a', '#125a8a', '#1f7aa8'], -500, FLOOR);
      for (let i = 0; i < 6; i++) fillOnly([[200 + i * 380, -500], [320 + i * 380, -500], [120 + i * 380 + Math.sin(t + i) * 30, FLOOR], [0 + i * 380, FLOOR]], '#ffffff', { alpha: .06, boil: 0 });
      for (let i = 0; i < 9; i++) { const x = -500 + i * 400, h = 200 + hash(i) * 300, pts = []; for (let k = 0; k <= 10; k++) pts.push([x + Math.sin(t * 1.5 + k * .6 + i) * 14 * k / 10, FLOOR - k / 10 * h]); stroke(pts, 16, { line: i % 2 ? '#3aa86a' : '#2b8a5a' }); }
      for (let i = 0; i < 18; i++) { const y = FLOOR - ((t * 80 + hash(i) * 1400) % 1400); shape(ell(X0 + hash(i * 3) * (X1 - X0) + Math.sin(t + i) * 10, y, 8 + hash(i) * 8, 8 + hash(i) * 8, 12), { fill: '#bfe9ff', lw: 3 }); }
      ground('#e0c98a', '#c4a868'); for (let i = 0; i < 5; i++) shape(ell(-300 + i * 600, FLOOR + 10, 100, 60, 20), { fill: ['#ff8fb1', '#ffd23f', '#b05ab8'][i % 3], lw: 6 });
      break;
    }
    case 'sky': {
      sky(p, tm, FLOOR + 400);
      for (let i = 0; i < 7; i++) { const x = ((i * 520 - t * 30) % 3600 + 3600) % 3600 - 800, y = 150 + hash(i) * 500; for (const [dx, dy, r] of [[-60, 10, 70], [0, -20, 90], [70, 10, 70]]) fillOnly(ell(x + dx, y + dy, r, r * .7, 20), '#ffffff', { alpha: .9, boil: .2 }); }
      for (let i = 0; i < 3; i++) { const x = 200 + i * 760, y = 520 + hash(i) * 120 + Math.sin(t * .5 + i) * 12, w = 300 + hash(i + 1) * 160;
        shape(spline([[x - w, y], [x + w, y], [x + w * .4, y + 160], [x, y + 260], [x - w * .5, y + 150]]), { fill: '#a0744a', lw: 6 }); shape(ell(x, y, w, 40, 30), { fill: p[1], lw: 6 }); if (i === 1 || S.house) { shape(rect(x - 80, y - 150, 160, 130), { fill: '#f4f1ea' }); shape([[x - 110, y - 150], [x, y - 230], [x + 110, y - 150]], { fill: p[2] }); } }
      break;
    }
    case 'arcade': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), '#120c2a', { boil: 0 });
      for (let i = 0; i < 30; i++) dot(X0 + hash(i) * (X1 - X0), -200 + hash(i + 1) * 500, 3, ['#ff4fd8', '#4ff0ff', '#ffe14f'][i % 3]);
      text(S.sign || 'ARCADE', 960, 120, { font: '900 110px "Titan One"', fill: '#ff4fd8', outlineW: 10, outlineCol: '#4ff0ff' });
      for (let i = 0; i < 7; i++) { const x = -500 + i * 470, c = [p[2], p[1], '#4ff0ff', '#ffe14f'][i % 4];
        shape(rr(x, FLOOR - 560, 260, 560, 20), { fill: mix(c, '#000000', .3), lw: 7 }); shape(rr(x + 30, FLOOR - 500, 200, 160, 10), { fill: '#05060f', shade: () => { for (let k = 0; k < 4; k++) dot(x + 60 + hash(k + i + Math.floor(t * 4)) * 140, FLOOR - 470 + hash(k * 3 + i) * 100, 8, c); } });
        shape(rect(x + 20, FLOOR - 320, 220, 60), { fill: c }); dot(x + 80, FLOOR - 290, 12, '#d23c3c'); stroke([[x + 160, FLOOR - 290], [x + 160, FLOOR - 330]], 6); }
      for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) fillOnly(rect(X0 + i * 210 + (j % 2) * 105, FLOOR + j * 105, 105, 105), (i + j) % 2 ? '#2b1f4a' : '#1a1233', { boil: 0 });
      break;
    }
    case 'library': case 'museum': {
      wallp(p);
      for (let i = 0; i < 6; i++) { const x = -500 + i * 520; shape(rect(x, 100, 440, FLOOR - 100), { fill: '#7d4a2a', lw: 7 });
        for (let r = 0; r < 5; r++) { shape(rect(x, 120 + r * 150 + 120, 440, 16), { fill: '#5a3420' }); if (ty === 'library') for (let b = 0; b < 12; b++) fillOnly(rect(x + 14 + b * 35, 120 + r * 150 + 30 + hash(b + r * 9 + i) * 30, 28, 90 - hash(b + r * 9 + i) * 30), ['#d23c3c', '#3a6fd6', '#ffd23f', '#3aa86a', '#b05ab8'][(b + r + i) % 5], { boil: .2 }); } }
      if (ty === 'museum') for (let i = 0; i < 3; i++) shape(rr(80 + i * 640, 180, 380, 280, 6), { fill: '#e8d2a0', lw: 9, shade: () => fillOnly(ell(270 + i * 640, 320, 110, 80, 20), p[2], { boil: .3 }) });
      shape(rr(700, FLOOR - 220, 520, 50, 8), { fill: '#a0744a' }); drawProp('book', 860, FLOOR - 220, t); drawProp('lamp', 1100, FLOOR - 220, t);
      floorp(mix(p[1], p[3], .3), mix(p[1], p[3], .6));
      break;
    }
    case 'train': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), p[0], { boil: 0 });
      for (let i = 0; i < 6; i++) { const x = -400 + i * 520; shape(rr(x, 170, 420, 300, 24), { fill: tm === 'night' ? '#0c1030' : '#bfe9ff', shade: () => { const off = (t * 900) % 600;
        for (let k = 0; k < 6; k++) { const bx = x - 200 + ((k * 150 - off) % 900 + 900) % 900; fillOnly(rect(bx, 470 - 80 - hash(k) * 160, 90, 300), tm === 'night' ? '#1e2850' : mix(p[1], '#ffffff', .5), { boil: .2 }); if (tm === 'night') fillOnly(rect(bx + 30, 380 - hash(k) * 120, 14, 14), '#ffcf4a', { boil: 0 }); } } }); }
      shape(rect(X0, 470, X1 - X0, 40), { fill: p[1] }); for (let i = 0; i < 9; i++) stroke([[-500 + i * 400, 0], [-500 + i * 400, 60]], 6, { line: '#c0c6cf' });
      for (let i = 0; i < 6; i++) { const x = -300 + i * 520; shape(rr(x, FLOOR - 300, 300, 160, 26), { fill: p[2] }); shape(rr(x, FLOOR - 160, 320, 90, 20), { fill: mix(p[2], p[3], .3) }); }
      floorp(p[3], mix(p[3], '#000000', .3));
      break;
    }
    case 'platform': case 'station': {
      sky(p, tm, FLOOR - 200);
      for (let i = 0; i < 7; i++) { const x = -500 + i * 420, h = 300 + hash(i * 3) * 300; shape(rect(x, FLOOR - 200 - h, 320, h), { fill: mix(p[1], p[3], hash(i) * .5), lw: 5 }); }
      shape(rect(X0, 60, X1 - X0, 60), { fill: p[3] }); for (let i = 0; i < 6; i++) shape(rect(-400 + i * 560, 120, 30, FLOOR - 120), { fill: p[3] });
      shape(rr(780, 180, 360, 90, 10), { fill: '#1b1422', shade: () => text(S.sign || 'PLATFORM 9', 960, 225, { font: '40px "VT323"', fill: '#ffcf4a' }) });
      if (st.train !== undefined || S.trainIn) { const k = clamp(st.train ?? 1), tx = lerp(2600, -300, k); shape(rr(tx, FLOOR - 560, 2400, 460, 40), { fill: p[2] }); for (let i = 0; i < 6; i++) shape(rr(tx + 80 + i * 380, FLOOR - 500, 260, 160, 14), { fill: tm === 'night' ? '#ffe08a' : '#bfe9ff' }); }
      shape(rect(X0, FLOOR - 100, X1 - X0, 40), { fill: '#ffd23f' }); floorp('#9aa3ad', '#7d8590');
      break;
    }
    case 'neoncity': {
      sky(p, 'night', FLOOR);
      for (let i = 0; i < 10; i++) { const x = -600 + i * 330, h = 420 + hash(i * 2.7) * 380; shape(rect(x, FLOOR - h, 300, h), { fill: mix('#1a1233', p[3], hash(i) * .5), lw: 5, shade: () => { for (let r = 0; r < Math.floor(h / 70); r++) for (let k = 0; k < 4; k++) if (hash(i * 31 + r * 7 + k) > .45) fillOnly(rect(x + 20 + k * 70, FLOOR - h + 30 + r * 70, 40, 34), hash(r + k + i) > .7 ? '#ffe08a' : '#4ff0ff55', { boil: 0 }); } });
        if (i % 3 === 0) { const c = ['#ff4fd8', '#4ff0ff', '#ffe14f'][i % 3], fl = hash(Math.floor(t * 8) + i) > .08 ? 1 : .3; shape(rr(x + 40, FLOOR - h + 60, 220, 80, 12), { fill: null, lw: 8, line: c }); text(['NOODLE', 'HOTEL', '24H', 'RADIO'][i % 4], x + 150, FLOOR - h + 100, { font: '900 44px "Titan One"', fill: c }); } }
      shape(rect(X0, FLOOR - 20, X1 - X0, 520), { fill: '#1b1630' }); for (let i = 0; i < 10; i++) fillOnly(rect(X0 + i * 330, FLOOR + 40, 200, 300), ['#ff4fd8', '#4ff0ff', '#ffe14f'][i % 3], { alpha: .12, boil: .2 });
      break;
    }
    case 'suburb': {
      sky(p, tm, FLOOR - 120);
      for (let i = 0; i < 5; i++) { const x = -400 + i * 620, c = [p[2], p[1], mix(p[2], '#ffffff', .3)][i % 3];
        shape(rect(x, FLOOR - 340, 440, 340), { fill: c, lw: 7 }); shape([[x - 40, FLOOR - 340], [x + 220, FLOOR - 520], [x + 480, FLOOR - 340]], { fill: p[3], lw: 7 });
        win(x + 40, FLOOR - 280, 130, 110, tm === 'night' ? '#ffe08a' : '#bfe9ff'); shape(rr(x + 260, FLOOR - 220, 110, 220, 8), { fill: mix(c, '#000000', .3) }); }
      shape(rect(X0, FLOOR - 20, X1 - X0, 60), { fill: '#7cc95a' }); shape(rect(X0, FLOOR + 40, X1 - X0, 500), { fill: '#9aa3ad', lw: 7 });
      for (let i = 0; i < 10; i++) shape(rect(X0 + i * 340, FLOOR - 70, 16, 70), { fill: '#f4f1ea' }); stroke([[X0, FLOOR - 60], [X1, FLOOR - 60]], 6, { line: '#f4f1ea' });
      break;
    }
    case 'stage': case 'theater': {
      fillOnly(rect(X0, -500, X1 - X0, FLOOR + 500), '#1a1020', { boil: 0 });
      for (const s of [-1, 1]) { const x0 = s < 0 ? X0 : 1500; shape(rect(x0, -500, 1100, FLOOR + 500), { fill: p[2] || '#b22a3a', lw: 7, shade: () => { for (let i = 0; i < 9; i++) stroke([[x0 + i * 120 + 60, -500], [x0 + i * 120 + 60 + Math.sin(t + i) * 8, FLOOR]], 5, { line: mix(p[2] || '#b22a3a', '#000000', .35) }); } }); }
      shape(rect(X0, -500, X1 - X0, 220), { fill: mix(p[2] || '#b22a3a', '#000000', .2), lw: 7 });
      fillOnly([[760, -300], [1160, -300], [1500, FLOOR], [420, FLOOR]], '#fff8d0', { alpha: .14, boil: 0 });
      text(S.sign || 'TONIGHT', 960, 0, { font: '900 70px "Titan One"', fill: '#ffd23f', outlineW: 8 });
      shape(rect(X0, FLOOR - 10, X1 - X0, 60), { fill: '#a0744a', lw: 7 }); shape(rect(X0, FLOOR + 50, X1 - X0, 500), { fill: '#2b1f2a' });
      for (let i = 0; i < 14; i++) shape(ell(X0 + 100 + i * 240, FLOOR + 260, 90, 70, 20), { fill: '#3a2a3a', lw: 5 });
      break;
    }
    case 'countryside': {
      sky(p, tm, FLOOR - 160);
      if (tm === 'day' || tm === 'dawn') shape(ell(1600, 200, 100, 100, 30), { fill: '#ffe08a' });
      hills([mix(p[1], '#ffffff', .2), p[1]], FLOOR - 200, 180, 2);
      shape(rect(1200, FLOOR - 380, 360, 300), { fill: '#d23c3c', lw: 7 }); shape([[1170, FLOOR - 380], [1380, FLOOR - 540], [1590, FLOOR - 380]], { fill: '#7d4a2a', lw: 7 }); shape(rr(1320, FLOOR - 260, 120, 180, 8), { fill: '#f4f1ea' });
      for (let i = 0; i < 4; i++) { const x = -300 + i * 300; shape(rect(x - 15, FLOOR - 300, 30, 220), { fill: '#7d4a2a' }); shape(ell(x, FLOOR - 340, 110, 100, 24), { fill: mix(p[1], '#000000', .15) }); }
      ground(p[2], mix(p[2], p[3], .3)); for (let i = 0; i < 12; i++) shape(rect(X0 + i * 280, FLOOR - 60, 14, 80), { fill: '#a0744a' }); stroke([[X0, FLOOR - 40], [X1, FLOOR - 40]], 6, { line: '#a0744a' });
      break;
    }
    case 'garage': {
      wallp(p); for (let i = 0; i < 3; i++) shape(rect(-300 + i * 400, 160, 320, 18), { fill: '#7d4a2a' });
      for (let i = 0; i < 9; i++) stroke([[-260 + i * 120, 178], [-260 + i * 120 + 10, 260]], 6, { line: '#5a6070' });
      shape(rr(1100, 120, 760, 520, 10), { fill: '#9aa3ad', lw: 7, shade: () => { for (let k = 0; k < 8; k++) stroke([[1100, 180 + k * 60], [1860, 180 + k * 60]], 4, { line: '#7d8590' }); } });
      shape(rr(300, FLOOR - 240, 620, 50, 8), { fill: '#a0744a' }); drawProp('gadget', 480, FLOOR - 240, t); drawProp('clock', 760, FLOOR - 240, t);
      floorp('#6d7383', '#5a6070'); break;
    }
    case 'saturn': {
      sky(p, 'night', FLOOR); shape(ell(1400, 260, 200, 200, 40), { fill: p[2] }); stroke(ell(1400, 270, 380, 70, 40), 14, { line: mix(p[2], '#ffffff', .4) });
      hills([p[1], mix(p[1], p[3], .4)], FLOOR - 140, 120, 5); ground(mix(p[1], p[3], .5), p[3]); break;
    }
    default: return drawSet3(S, t, st);
  }
  return true;
}
export const SET2_TYPES = ['diner', 'moon', 'mars', 'desert', 'ocean', 'beach', 'underwater', 'sky', 'arcade', 'library', 'museum', 'train', 'platform', 'station', 'neoncity', 'suburb', 'stage', 'theater', 'countryside', 'garage', 'saturn'];
