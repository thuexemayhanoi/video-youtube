// objects.js — "living object" and animal characters for the Toon Universe engine (original code).
// cast entry: { kind: "object", body: <BODY>, h, w, pal: { body, shade, accent, limb, shoe, eye }, legs?: false }
// BODY: donut, umbrella, shoe, sandwich, hat, cloud, clock, ghost, cat, dog, mouse, moon, fridge, tv, radio, teapot, star, blob,
//       dragon, pen, lock, crow, toad
// Floating bodies (cloud, ghost, moon, star) have no legs and bob in the air. Everything else walks on noodle legs + big shoes.
import { clamp, hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';
import { registerKind, armTargets, arm, face, WHITE } from './rig.js';

const FLOAT = new Set(['cloud', 'ghost', 'moon', 'star']);
const mixc = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const shade = (P, x, y, w, h) => () => fillOnly(rect(x, y, w, h), P.shade || '#00000033', { boil: .4, alpha: .45 });

// Each body draws itself centred at (0, cy) inside w × h and returns the face anchor [fx, fy, scale] and arm shoulders [y, spread].
const BODY = {
  donut(P, w, h, cy, t) {
    shape(ell(0, cy, w * .5, h * .5, 40), { fill: P.body || '#d9a05b', lw: 7, shade: shade(P, -w * .6, cy - h, w * .35, h * 2) });
    const ic = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; const r = 1 + (i % 2 ? .06 : -.02); ic.push([Math.cos(a) * w * .42 * r, cy - h * .04 + Math.sin(a) * h * .4 * r]); }
    shape(ic, { fill: P.accent || '#ff8fb1', lw: 6, shade: () => { for (let i = 0; i < 14; i++) { const a = hash(i * 3.1) * TAU, r = .45 + hash(i * 1.7) * .45; fillOnly(rr(Math.cos(a) * w * .38 * r - 7, cy + Math.sin(a) * h * .34 * r - 3, 16, 7, 3), ['#ffffff', '#ffd23f', '#6fd3ff', '#9dff8a'][i % 4], { boil: .2 }); } } });
    shape(ell(0, cy - h * .2, w * .09, h * .06, 20), { fill: P.shade || '#a8743d', lw: 6 });
    return [0, cy + h * .14, Math.min(w, h) / 230, cy + h * .05, w * .5];
  },
  umbrella(P, w, h, cy, t) {
    const top = cy - h * .5, base = cy + h * .12, sc = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; sc.push([Math.cos(a) * w * .5, base + Math.sin(a) * (base - top)]); }
    for (let i = 4; i >= 0; i--) { const x0 = -w * .5 + i * w * .25; sc.push(...arc(x0 + w * .125, base, w * .125, h * .06, 0, Math.PI, 8).reverse()); }
    shape(sc, { fill: P.body || '#d23c3c', lw: 7, shade: () => { for (let i = 1; i < 4; i++) stroke([[0, top], [-w * .5 + i * w * .25, base]], 4, { line: mixc(P.body || '#d23c3c', '#000000', .3) }); } });
    stroke([[0, base], [0, cy + h * .5 - 20]], 10, { line: P.limb || INK }); stroke(arc(-18, cy + h * .5 - 20, 18, 18, 0, Math.PI, 10), 10, { line: P.limb || INK });
    return [0, cy - h * .1, Math.min(w, h) / 250, base - 10, w * .32];
  },
  shoe(P, w, h, cy, t) {
    const b = cy + h * .5, pts = spline([[-w * .5, b - h * .9], [-w * .1, b - h * .95], [0, b - h * .55], [w * .3, b - h * .45], [w * .52, b - h * .25], [w * .5, b], [-w * .5, b]]);
    shape(pts, { fill: P.body || '#3a6fd6', lw: 7, shade: shade(P, -w * .6, b - h, w * .3, h) });
    shape(rr(-w * .52, b - h * .14, w * 1.06, h * .16, 12), { fill: P.accent || '#ffffff', lw: 6 });
    for (let i = 0; i < 3; i++) stroke([[-w * .05 + i * w * .1, b - h * .7 + i * h * .08], [w * .12 + i * w * .1, b - h * .62 + i * h * .08]], 5);
    return [w * .2, b - h * .3, Math.min(w, h) / 300, b - h * .5, w * .3];
  },
  sandwich(P, w, h, cy, t) {
    const y0 = cy - h * .5, L = [['#e9b46a', .26], ['#7cc95a', .1], ['#e0463a', .12], ['#ffd23f', .1], ['#e9b46a', .26]];
    let y = y0; const sh = h / L.reduce((s, l) => s + l[1], 0);
    L.forEach(([col, k], i) => { const hh = k * sh; shape(i === 0 ? spline([[-w * .5, y + hh], [-w * .5, y + hh * .3], [0, y - hh * .25], [w * .5, y + hh * .3], [w * .5, y + hh]]) : rr(-w * .5 - (i % 2) * 10, y, w + (i % 2) * 20, hh, hh * .4), { fill: P[`l${i}`] || col, lw: 6 }); y += hh; });
    for (let i = 0; i < 6; i++) dot(-w * .3 + hash(i) * w * .6, y0 + h * .08 + hash(i + 3) * h * .1, 3, '#fff6d8');
    return [0, cy - h * .2, Math.min(w, h) / 230, cy, w * .5];
  },
  hat(P, w, h, cy, t) {
    const b = cy + h * .5;
    shape(ell(0, b - h * .08, w * .55, h * .1, 30), { fill: P.body || '#2b2b38', lw: 7 });
    shape(rr(-w * .34, cy - h * .5, w * .68, h * .9, 18), { fill: P.body || '#2b2b38', lw: 7, shade: shade(P, -w * .4, cy - h, w * .2, h * 2) });
    shape(rect(-w * .34, b - h * .36, w * .68, h * .14), { fill: P.accent || '#d23c3c', lw: 6 });
    return [0, cy - h * .12, Math.min(w, h) / 240, b - h * .2, w * .36];
  },
  cloud(P, w, h, cy, t) {
    const puffs = [[-.3, .12, .24], [-.12, -.12, .3], [.14, -.18, .3], [.32, .08, .24], [0, .14, .34]], col = P.body || '#f4f6fb';
    for (const [x, y, r] of puffs) shape(ell(x * w, cy + y * h, r * w, r * h * 1.1, 28), { fill: col, lw: 7 });
    for (const [x, y, r] of puffs) fillOnly(ell(x * w, cy + y * h, r * w - 7, r * h * 1.1 - 7, 28), col, { boil: .2 });
    fillOnly(ell(0, cy + h * .3, w * .45, h * .1, 20), P.shade || '#cfd6e6', { boil: .3, alpha: .7 });
    return [0, cy + h * .02, Math.min(w, h) / 200, cy + h * .1, w * .48];
  },
  clock(P, w, h, cy, t) {
    for (const s of [-1, 1]) shape(ell(s * w * .3, cy - h * .45, w * .14, h * .1, 20), { fill: P.accent || '#d6b14a', lw: 6 });
    shape(ell(0, cy, w * .48, h * .45, 40), { fill: P.body || '#d23c3c', lw: 7 });
    shape(ell(0, cy, w * .4, h * .37, 40), { fill: '#fff8e6', lw: 6, shade: () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(Math.cos(a) * w * .34, cy + Math.sin(a) * h * .31, 4); } } });
    const ha = (P.dir === 'back' ? -1 : 1) * t * TAU / 12, ma = (P.dir === 'back' ? -1 : 1) * t * TAU / 2;
    stroke([[0, cy + h * .1], [Math.sin(ma) * w * .3, cy + h * .1 - Math.cos(ma) * h * .3]], 4, { line: '#555' });
    stroke([[0, cy + h * .1], [Math.sin(ha) * w * .2, cy + h * .1 - Math.cos(ha) * h * .2]], 6, { line: '#555' });
    return [0, cy - h * .06, Math.min(w, h) / 270, cy, w * .46];
  },
  ghost(P, w, h, cy, t) {
    const pts = [...arc(0, cy - h * .1, w * .45, h * .42, Math.PI, TAU, 18)];
    for (let i = 0; i <= 8; i++) { const x = w * .45 - i * w * .9 / 8, y = cy + h * .45 + (i % 2 ? -h * .08 : 0) + Math.sin(t * TAU * 1.2 + i) * 6; pts.push([x + Math.sin(t * 2 + i) * 6, y]); }
    shape(spline(pts), { fill: P.body || '#f2f6ff', lw: 7, shade: () => fillOnly(rect(-w * .6, cy - h, w * .25, h * 2), P.shade || '#d4def2', { boil: .4, alpha: .6 }) });
    return [0, cy - h * .1, Math.min(w, h) / 210, cy, w * .44];
  },
  cat(P, w, h, cy, t, kind = 'cat') {
    const hb = cy + h * .5, bodyH = h * .48, headR = Math.min(w * .32, h * .28), hy = cy - h * .5 + headR + h * .04;
    const tw = Math.sin(t * TAU * .8) * .3;
    stroke(quad([-w * .3, hb - bodyH * .4], [-w * .75, hb - bodyH * (1.4 + tw)], [-w * .55, hb - bodyH * 1.9], 16), 16, { line: P.body || '#f08a24' });
    shape(ell(0, hb - bodyH * .5, w * .36, bodyH * .5, 30), { fill: P.body || '#f08a24', lw: 7, shade: shade(P, -w * .5, hb - bodyH, w * .2, bodyH) });
    shape(ell(w * .02, hb - bodyH * .42, w * .18, bodyH * .36, 20), { fill: P.accent || '#fff1dc', lw: 0, stroke: false });
    const ear = kind === 'dog' ? (s) => shape(spline([[s * headR * .55, hy - headR * .6], [s * headR * 1.15, hy - headR * .2], [s * headR * 1.05, hy + headR * .7], [s * headR * .75, hy + headR * .35]]), { fill: P.shade || '#a35a1a', lw: 6 })
      : kind === 'mouse' ? (s) => shape(ell(s * headR * .85, hy - headR * .8, headR * .55, headR * .55, 24), { fill: P.body || '#9a9aa8', lw: 6, shade: () => fillOnly(ell(s * headR * .85, hy - headR * .8, headR * .32, headR * .32, 20), P.accent || '#ffb3c1', { boil: .3 }) })
      : (s) => shape([[s * headR * .25, hy - headR * .8], [s * headR * .85, hy - headR * 1.45], [s * headR * .95, hy - headR * .45]], { fill: P.body || '#f08a24', lw: 6 });
    ear(-1); ear(1);
    shape(ell(0, hy, headR * 1.08, headR, 36), { fill: P.body || '#f08a24', lw: 7 });
    if (kind !== 'dog') for (const s of [-1, 1]) for (let k = 0; k < 2; k++) stroke([[s * headR * .55, hy + headR * .35 + k * 8], [s * headR * 1.35, hy + headR * .2 + k * 18]], 3);
    shape(ell(headR * .12, hy + headR * .3, headR * .16, headR * .11, 16), { fill: kind === 'dog' ? INK : '#ff8fb1', lw: 4 });
    return [0, hy - headR * .2, headR / 120, hb - bodyH * .85, w * .28];
  },
  dog(P, w, h, cy, t) { return BODY.cat(P, w, h, cy, t, 'dog'); },
  mouse(P, w, h, cy, t) { return BODY.cat(P, w, h, cy, t, 'mouse'); },
  moon(P, w, h, cy, t) {
    shape(ell(0, cy, w * .5, h * .5, 48), { fill: P.body || '#fff3c4', lw: 7, shade: () => { fillOnly(ell(-w * .3, cy, w * .4, h * .55, 30), P.shade || '#ead68e', { boil: .4, alpha: .6 }); for (let i = 0; i < 5; i++) shape(ell(-w * .36 + hash(i) * w * .14 + (i > 2 ? w * .5 : 0), cy - h * .32 + hash(i + 4) * h * .2 + (i % 2) * h * .45, 10 + hash(i + 2) * 18, 8 + hash(i + 2) * 14, 16), { fill: P.shade || '#ead68e', lw: 4 }); } });
    return [0, cy, Math.min(w, h) / 230, cy + h * .1, w * .5];
  },
  star(P, w, h, cy, t) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .45 : 1; pts.push([Math.cos(a) * w * .5 * r, cy + Math.sin(a) * h * .5 * r]); }
    shape(spline(pts, true, 4), { fill: P.body || '#ffd23f', lw: 7 });
    return [0, cy + h * .05, Math.min(w, h) / 260, cy + h * .1, w * .4];
  },
  fridge(P, w, h, cy, t) {
    shape(rr(-w * .5, cy - h * .5, w, h, 26), { fill: P.body || '#e8eef2', lw: 7, shade: shade(P, -w * .55, cy - h, w * .15, h * 2) });
    stroke([[-w * .5, cy - h * .12], [w * .5, cy - h * .12]], 6); stroke([[w * .36, cy - h * .4], [w * .36, cy - h * .2]], 9); stroke([[w * .36, cy - h * .02], [w * .36, cy + h * .2]], 9);
    if (P.screen !== false) shape(rr(-w * .3, cy + h * .02, w * .45, h * .2, 10), { fill: P.accent || '#22303a', lw: 5 });
    return [0, cy - h * .3, Math.min(w, h * .6) / 220, cy - h * .1, w * .5];
  },
  tv(P, w, h, cy, t) {
    stroke([[-w * .1, cy - h * .5], [-w * .3, cy - h * .78]], 5); stroke([[w * .1, cy - h * .5], [w * .3, cy - h * .78]], 5);
    shape(rr(-w * .5, cy - h * .5, w, h * .85, 28), { fill: P.body || '#a0744a', lw: 7 });
    shape(rr(-w * .4, cy - h * .4, w * .62, h * .62, 40), { fill: P.accent || '#7fc9c9', lw: 6, shade: () => { for (let y = 0; y < 8; y++) stroke([[-w * .4, cy - h * .38 + y * h * .08], [w * .22, cy - h * .38 + y * h * .08]], 2, { line: '#ffffff33' }); } });
    for (let k = 0; k < 2; k++) shape(ell(w * .36, cy - h * .25 + k * h * .22, w * .05, w * .05, 14), { fill: '#3a3a44', lw: 4 });
    return [-w * .09, cy - h * .12, Math.min(w, h) / 300, cy, w * .5];
  },
  radio(P, w, h, cy, t) {
    stroke([[w * .3, cy - h * .45], [w * .45, cy - h * .95]], 5); dot(w * .45, cy - h * .95, 7);
    shape(rr(-w * .5, cy - h * .45, w, h * .9, 22), { fill: P.body || '#c96f3a', lw: 7 });
    shape(rr(-w * .42, cy + h * .02, w * .84, h * .32, 12), { fill: P.accent || '#f4e2b8', lw: 5, shade: () => { for (let i = 0; i < 9; i++) stroke([[-w * .38 + i * w * .095, cy + h * .06], [-w * .38 + i * w * .095, cy + h * .3]], 3); } });
    return [0, cy - h * .2, Math.min(w, h) / 260, cy, w * .5];
  },
  teapot(P, w, h, cy, t) {
    stroke(quad([w * .4, cy], [w * .75, cy - h * .05], [w * .7, cy - h * .35], 10), 16, { line: P.body || '#6fb0d8' });
    stroke(arc(-w * .5, cy - h * .02, w * .14, h * .2, Math.PI * .5, Math.PI * 1.5, 12), 12, { line: P.body || '#6fb0d8' });
    shape(ell(0, cy + h * .08, w * .45, h * .4, 36), { fill: P.body || '#6fb0d8', lw: 7, shade: shade(P, -w * .55, cy - h, w * .2, h * 2) });
    shape(ell(0, cy - h * .3, w * .25, h * .08, 20), { fill: P.accent || '#ffffff', lw: 6 }); shape(ell(0, cy - h * .4, w * .07, h * .06, 12), { fill: P.accent || '#ffffff', lw: 5 });
    return [0, cy + h * .05, Math.min(w, h) / 240, cy + h * .05, w * .44];
  },
  dragon(P, w, h, cy, t) {   // big shy dragon: round belly, small wings, snout, spikes
    const b = P.body || '#e8823a', fl = Math.sin(t * TAU * .8) * .15;
    stroke(spline([[-w * .4, cy + h * .3], [-w * .75, cy + h * .38], [-w * .85, cy + h * .1]], false), 22, { line: b });
    shape([[-w * .85, cy + h * .1], [-w * .95, cy - h * .02], [-w * .78, cy + h * .02]], { fill: P.accent || '#ffcf4a', lw: 5 });
    for (const sx of [-1, 1]) shape([[-w * .1 * sx - w * .05, cy - h * .2], [-w * (.55 + fl) * (sx > 0 ? 1 : .8), cy - h * (.55 + fl)], [-w * .45, cy - h * .15]], { fill: P.wing || mixc(b, '#7a3a5a', .35), lw: 6 });
    shape(ell(0, cy + h * .12, w * .45, h * .4, 32), { fill: b, lw: 7, shade: shade(P, -w * .55, cy - h, w * .2, h * 2) });
    shape(ell(w * .05, cy + h * .22, w * .26, h * .26, 24), { fill: P.accent || '#ffd890', lw: 6 });
    for (let i = 0; i < 5; i++) shape([[-w * .3 + i * w * .12, cy - h * .2 - Math.abs(2 - i) * -h * .02], [-w * .24 + i * w * .12, cy - h * .34], [-w * .18 + i * w * .12, cy - h * .21]], { fill: P.accent || '#ffcf4a', lw: 4 });
    shape(ell(w * .18, cy - h * .38, w * .3, h * .22, 26), { fill: b, lw: 7 });
    shape(ell(w * .42, cy - h * .3, w * .14, h * .1, 16), { fill: b, lw: 6 }); dot(w * .5, cy - h * .33, 5); dot(w * .44, cy - h * .32, 5);
    for (const sx of [-1, 1]) shape([[w * .1 + sx * w * .1, cy - h * .56], [w * .06 + sx * w * .14, cy - h * .72], [w * .16 + sx * w * .08, cy - h * .58]], { fill: P.accent || '#ffcf4a', lw: 4 });
    return [w * .14, cy - h * .4, Math.min(w, h) / 300, cy - h * .05, w * .42];
  },
  pen(P, w, h, cy, t) {   // fountain pen standing on its nib
    const b = P.body || '#2b2b48';
    shape([[-w * .12, cy + h * .3], [w * .12, cy + h * .3], [0, cy + h * .5]], { fill: P.accent || '#e8b830', lw: 6 }); stroke([[0, cy + h * .33], [0, cy + h * .45]], 3);
    shape(rr(-w * .2, cy - h * .5, w * .4, h * .82, w * .18), { fill: b, lw: 7, shade: shade(P, -w * .25, cy - h, w * .12, h * 2) });
    shape(rect(-w * .21, cy + h * .15, w * .42, h * .06), { fill: P.accent || '#e8b830', lw: 5 }); stroke([[w * .14, cy - h * .45], [w * .14, cy - h * .05]], 6, { line: P.accent || '#e8b830' });
    return [0, cy - h * .2, Math.min(w * 2.2, h) / 300, cy - h * .02, w * .2];
  },
  lock(P, w, h, cy, t) {   // colossal iron padlock with a face
    const b = P.body || '#5a5f6a';
    stroke(arc(0, cy - h * .18, w * .32, h * .32, Math.PI, TAU, 18), w * .1, { line: P.accent || '#8a6a3a' });
    shape(rr(-w * .48, cy - h * .2, w * .96, h * .68, w * .14), { fill: b, lw: 8, shade: shade(P, -w * .55, cy - h, w * .2, h * 2) });
    for (let i = 0; i < 5; i++) dot(-w * .38 + i * w * .19, cy - h * .12, 7, '#2b2b38');
    shape(spline([[-w * .06, cy + h * .26], [w * .06, cy + h * .26], [w * .04, cy + h * .4], [-w * .04, cy + h * .4]]), { fill: P.accent || '#b08a3a', lw: 5 });
    return [0, cy + h * .02, Math.min(w, h) / 260, cy + h * .05, w * .48];
  },
  crow(P, w, h, cy, t) {   // plump bird body (crow, magpie), beak drawn after the face
    const b = P.body || '#2b2b38';
    shape([[-w * .38, cy + h * .1], [-w * .72, cy + h * .3], [-w * .5, cy + h * .38]], { fill: P.tail || b, lw: 5 });
    shape(ell(0, cy + h * .05, w * .42, h * .45, 30), { fill: b, lw: 7, shade: shade(P, -w * .5, cy - h, w * .2, h * 2) });
    if (P.accent) shape(ell(w * .08, cy + h * .2, w * .22, h * .22, 18), { fill: P.accent, lw: 5 });
    shape([[w * .32, cy - h * .12], [w * .62, cy - h * .05], [w * .34, cy + h * .02]], { fill: P.beak || '#e8b830', lw: 5 });
    return [w * .02, cy - h * .14, Math.min(w, h) / 230, cy + h * .08, w * .4];
  },
  toad(P, w, h, cy, t) {
    const b = P.body || '#7a9a4a';
    shape(ell(0, cy + h * .1, w * .5, h * .4, 30), { fill: b, lw: 7, shade: shade(P, -w * .55, cy - h, w * .2, h * 2) });
    shape(ell(0, cy + h * .26, w * .34, h * .18, 20), { fill: P.accent || '#e8e0a0', lw: 5 });
    for (const sx of [-1, 1]) shape(ell(sx * w * .22, cy - h * .24, w * .14, h * .14, 16), { fill: b, lw: 6 });
    return [0, cy - h * .12, Math.min(w, h) / 230, cy + h * .1, w * .48];
  },
  blob(P, w, h, cy, t) {
    shape(spline(ell(0, cy, w * .5, h * .5, 10).map(([x, y], i) => [x * (1 + .05 * Math.sin(t * 3 + i)), y])), { fill: P.body || '#9dff8a', lw: 7, shade: shade(P, -w * .6, cy - h, w * .25, h * 2) });
    return [0, cy - h * .1, Math.min(w, h) / 220, cy, w * .48];
  },
};
export const BODIES = Object.keys(BODY);

function objectChar(c, st, e) {
  const P = c.pal || {}, H = c.h, W = c.w, t = st.t, b = BODY[c.body] ? c.body : 'blob';
  const float = FLOAT.has(b) || c.legs === false, legH = float ? 0 : H * .26, bodyH = H - legH;
  const lift = float ? 40 + Math.sin(t * TAU * .6 + H) * 14 : 0;
  push(); translate(0, -lift);
  const cy = -legH - bodyH / 2;
  const limb = P.limb || INK, shoeCol = P.shoe || '#2b2b38';
  if (!float) {
    const step = st.walk ? Math.sin(t * TAU * 2) * 22 : 0, lw = Math.max(10, W * .055);
    for (const [lx, o] of [[-W * .16, step], [W * .16, -step]]) {
      stroke(quad([lx, -legH - 6], [lx + o * .5 + (lx < 0 ? -8 : 8), -legH * .5], [lx + o, -18], 10), lw, { line: limb });
      shape(ell(lx + o + 16, -14, Math.max(26, W * .12), Math.max(15, W * .065), 22), { fill: shoeCol, lw: 6, shade: () => fillOnly(ell(lx + o + 26, -22, W * .04, W * .02, 10), '#ffffff55', { boil: 0 }) });
    }
  } else fillOnly(ell(0, lift, W * .35, 12, 20), '#00000022', { boil: 0 });
  // arms behind/in front, body, face
  const anchors = BODY[b](P, W, bodyH, cy, t);
  const [fx, fy, fs, shY, spread] = anchors;
  const arms = armTargets(st.act, st.u, t, st.talk > .05, st.talk), L = Math.max(70, H * .26), aw = Math.max(9, W * .05);
  if (c.arms !== false) {
    push(); arm(-spread, shY, L, arms[1], aw, limb, P.glove || WHITE, 1); pop();
  }
  face(c, st, e, fx, fy, clamp(fs * 1.5, .4, 2.2), P.body || '#ffffff');
  if (c.arms !== false) arm(spread, shY, L, arms[0], aw, limb, P.glove || WHITE, 1);
  pop();
}
registerKind('object', objectChar);
