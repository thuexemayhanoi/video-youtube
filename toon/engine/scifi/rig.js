// rig.js — parametric cartoon cast for the Sci-Fi Sitcom Toon engine (original designs; eye/mouth/hand drawing adapted from
// Lemo-Opuscar styles/scifi-toon/demo/chars.js, MIT License, (c) 2026 SecondFirst Pty Ltd t/a LemoLab).
// Every character: local coords, origin at the feet, y down, facing right (+1). drawChar(c, st) where st is the pose state.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';
import { drawProp } from './props.js';

export const WHITE = '#ffffff', MOUTH_IN = '#4a1a2a', TONGUE = '#e8637a';

export let EYES = 'toon', IRIS = '#3a6fd6';
export let GLOVES = false;
export function setEyes(kind, gloves = false) { EYES = kind || 'toon'; GLOVES = gloves; }
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = '#f2c9a0', closed = false, lw = 6, jitter = 0, lower = 0, happy = false, iris = null } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  if (happy) { stroke(arc(cx, cy + ry * .35, rx * .8, ry * .6, Math.PI * 1.1, Math.PI * 1.9, 14), lw); return; }
  const dark = (() => { const h = String(skin); if (h[0] !== '#' || h.length < 7) return false; const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .3 * v[0] + .59 * v[1] + .11 * v[2] < 90; })();
  if (EYES === 'pie') {   // 1930s pie-cut eyes: tall black oval with a wedge of white
    const px = cx + look[0] * rx * .25 + jitter, py = cy + look[1] * ry * .2, er = rx * .62, eh = ry * .92;
    shape(ell(px, py, er, eh, 30), { fill: dark ? WHITE : INK, lw, shade: () => fillOnly([[px + er * .15, py - eh * .55], [px + er * .7, py - eh * .78], [px + er * .55, py - eh * .2]], dark ? INK : WHITE, { boil: .4 }) });
    if (lid > 0) { const yl = py - eh + lid * 2 * eh; fillOnly([[px - er * 1.4, py - eh * 1.4], [px + er * 1.4, py - eh * 1.4], [px + er * 1.4, yl], [px - er * 1.4, yl]], skin, { boil: .5 }); stroke([[px - er * 1.2, yl], [px + er * 1.2, yl]], lw); }
    return;
  }
  if (EYES === 'dot') {   // 1950s graphic: small solid ovals, lid as a flat line
    const px = cx + look[0] * rx * .3 + jitter, py = cy + look[1] * ry * .25, er = rx * .34, eh = ry * .48;
    fillOnly(ell(px, py, er, eh, 20), dark ? WHITE : INK, { boil: .3 });
    if (lid > .15) { const yl = py - eh + lid * 2 * eh; fillOnly([[px - er * 1.6, py - eh * 1.6], [px + er * 1.6, py - eh * 1.6], [px + er * 1.6, yl], [px - er * 1.6, yl]], skin, { boil: .3 }); stroke([[px - er * 1.5, yl], [px + er * 1.5, yl]], lw * .8); }
    if (lower > .2) stroke([[px - er * 1.3, py + eh * .9], [px + er * 1.3, py + eh * .9]], lw * .6);
    return;
  }
  if (EYES === 'anime') {   // 80s cel: tall eye, coloured iris, two highlights, heavy upper lash
    const ix = cx + look[0] * rx * .35 + jitter, iy = cy + look[1] * ry * .2 + ry * .08, ir = rx * .58, ih = ry * .74, ic = iris || IRIS;
    shape(ell(cx, cy, rx, ry, 36), { fill: WHITE, lw: lw * .7, shade: () => {
      fillOnly(ell(ix, iy, ir, ih, 28), ic, { boil: .2 });
      fillOnly(ell(ix, iy + ih * .25, ir * .9, ih * .55, 24), '#00000033', { boil: .2 });
      fillOnly(ell(ix, iy, ir * .45, ih * .5, 20), '#120c20', { boil: .2 });
      fillOnly(ell(ix - ir * .35, iy - ih * .4, ir * .28, ih * .2, 14), WHITE, { boil: 0 });
      fillOnly(ell(ix + ir * .3, iy + ih * .35, ir * .14, ih * .1, 10), WHITE, { boil: 0 });
      if (lid > 0) { const yl = cy - ry + lid * 2 * ry; fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl]], skin, { boil: .3 }); }
    } });
    stroke(arc(cx, cy + ry * .05, rx * 1.08, ry * 1.04, Math.PI * 1.05, Math.PI * 1.95, 16), lw * 1.5);
    return;
  }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: WHITE, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) { const yb = cy + ry - lower * 2 * ry; fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.4], [cx - rx * 1.3, cy + ry * 1.4]], skin, { boil: .5 }); }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6 } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  const P = [...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)];
  shape(P, { fill: MOUTH_IN, lw, shade: () => {
    if (o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + 6), WHITE, { boil: .3 });
    fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), TONGUE, { boil: .3 });
  } });
}
export function hand(x, y, ang, r = 20, col = '#f2c9a0', { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw }); pop();
}
const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });
const zz = (x, y, t) => { for (let i = 0; i < 3; i++) { const u = ((t * .6 + i / 3) % 1); text('z', x + u * 60 + i * 8, y - u * 120, { font: `800 ${30 + u * 30}px "Baloo 2"`, fill: WHITE, outlineW: 8 }); } };

// —— emotions → face parameters ——
export const EMO = {
  neutral: { lid: .18, brow: 0, sm: .1, pupil: 4.5 },
  happy: { lid: .1, brow: .25, sm: .9, pupil: 5 },
  sad: { lid: .35, brow: -.55, sm: -.6, pupil: 4.5, tilt: .5 },
  angry: { lid: .3, brow: -.9, sm: -.5, pupil: 3.5, v: true },
  deadpan: { lid: .5, brow: 0, sm: 0, pupil: 4 },
  panic: { lid: 0, brow: .9, sm: -.4, pupil: 3, jit: 4, sweat: 1, wide: 1.25 },
  surprised: { lid: 0, brow: 1, sm: 0, pupil: 3.5, wide: 1.2 },
  smug: { lid: .45, brow: .35, sm: .6, pupil: 4.5, skew: .6 },
  confused: { lid: .15, brow: .5, sm: -.2, pupil: 4.5, skew: -.5, asym: 1 },
  tender: { lid: .3, brow: .5, sm: .45, pupil: 5.5, tilt: .3 },
};

// —— arm targets per action (relative to shoulder, in body units, facing right) ——
export function armTargets(act, u, t, talking, ss) {
  // returns [[fx,fy,fist],[bx,by,fist]]  (front arm, back arm) in units of arm length
  const osc = Math.sin(t * TAU * 1.3), osc2 = Math.sin(t * TAU * 2.1 + 1);
  const rest = [[.12, .95, 0], [-.12, .95, 0]];
  switch (act) {
    case 'point': return [[.95, -.05, 0], [-.1, .95, 0]];
    case 'armsup': return [[.45, -.9 + .05 * osc2, 0], [-.45, -.9 - .05 * osc2, 0]];
    case 'shrug': return [[.6, -.25, 0], [-.6, -.25, 0]];
    case 'facepalm': return [[.35, -.85, 0], [-.1, .95, 0]];
    case 'wave': return [[.5 + .25 * Math.sin(t * TAU * 3), -.85, 0], [-.1, .95, 0]];
    case 'think': return [[.4, -.6, 1], [.2, .35, 0]];
    case 'cross': return [[-.1, .3, 1], [.3, .35, 1]];
    case 'hold': case 'wear': return [[.7, .25, 1], [-.1, .95, 0]];
    case 'sip': return [[.45, -.55 + .1 * Math.sin(u * Math.PI), 1], [-.1, .95, 0]];
    case 'brush': return [[.45 + .08 * Math.sin(t * TAU * 5), -.55, 1], [-.1, .95, 0]];
    case 'stamp': { const k = Math.abs(Math.sin(u * Math.PI * 2)); return [[.75, -.6 + 1.0 * (1 - k), 1], [-.1, .95, 0]]; }
    case 'jitter': return [[.3 + .1 * osc2, .4, 1], [-.3 - .1 * osc2, .4, 1]];
    case 'sleep': return [[.25, .5, 0], [-.25, .55, 0]];
    case 'nod': return [[.2, .6, 0], [-.15, .9, 0]];
    default:
      if (talking) return [[.55 + .12 * osc, .15 + .2 * osc2 * ss, 0], [-.18, .9, 0]];
      return rest;
  }
}

export function arm(sx, sy, L, tgt, w, col, handCol, face) {
  const ex = sx + tgt[0] * L, ey = sy + tgt[1] * L;
  shape(noodle([sx, sy], [ex, ey], -L * .18 * (tgt[1] < 0 ? -1 : 1), w, w * .85), { fill: col, lw: 6 });
  hand(ex, ey, Math.atan2(ey - sy, ex - sx), w * (GLOVES ? 1.25 : .95), GLOVES ? WHITE : handCol, { fist: !!tgt[2] });
}

export const KINDS = {};
export const registerKind = (k, fn) => { KINDS[k] = fn; };
// —— the main draw ——
// st: { emo, talk (0..1 mouth), act, u (0..1 progress of act), t, look:[x,y], blink, face (+1/-1), bob, prop }
export function drawChar(c, st) {
  const k = c.kind;
  if (k === 'creature') return creature(c, st);
  const e = EMO[st.emo] || EMO.neutral, P = c.pal, H = c.h, W = c.w, t = st.t;
  push();
  let dx = 0, dy = 0, rot = 0, sy = 1;
  if (st.act === 'jitter' || e.jit) { dx += (hash(Math.floor(t * 12) * 3.1 + H) - .5) * (st.act === 'jitter' ? 12 : 5); }
  if (st.act === 'shake') { dx += Math.sin(t * TAU * 9) * 10; }
  if (st.act === 'jump') { const j = Math.sin(clamp(st.u) * Math.PI); dy -= j * 120; sy = 1 + .12 * j; }
  if (st.act === 'hop') { const j = Math.abs(Math.sin(st.u * Math.PI * 2)); dy -= j * 60; }
  if (st.act === 'sleep') { rot = -.08; }
  if (st.walk) { dy -= Math.abs(Math.sin(t * TAU * 2)) * 10; rot += Math.sin(t * TAU * 2) * .03; }
  sy *= 1 + .012 * Math.sin(t * TAU * .5 + H);                          // breathing
  translate(dx, dy); rotate(rot); scale(st.face, sy);
  if (KINDS[k]) KINDS[k](c, st, e); else if (k === 'robot') robot(c, st, e); else human(c, st, e);
  pop();
  if (st.act === 'sleep' && !st.dormant) zz(W * .3 * st.face, -H * 1.05, t);
}

export function face(c, st, e, cx, cy, s, skin) {
  // big white eyes touching, brows, mouth; s = face scale
  const blink = st.blink, wide = e.wide || 1, lookX = st.look[0], lookY = st.look[1];
  const rx = 24 * s * wide, ry = 30 * s * wide, gap = rx * .95;
  const jit = e.jit ? (hash(Math.floor(st.t * 12) * 7.7) - .5) * e.jit : 0;
  const sleeping = st.act === 'sleep';
  const happyEye = st.emo === 'happy' && st.talk < .05 && (Math.floor(st.t * 1.5) % 3 === 0);
  for (const side of [-1, 1]) {
    const ex = cx + side * gap * .52 + 10 * s, ey = cy - (e.asym && side > 0 ? 6 * s : 0);
    eye(ex, ey, rx * (side > 0 ? 1 : .94), ry, { lid: blink ? 1 : e.lid, look: [lookX, lookY], pupil: e.pupil * s, skin, closed: sleeping, jitter: jit, happy: happyEye, lw: 6, iris: c.pal && c.pal.eye });
    // brow
    const by = ey - ry - 10 * s - e.brow * 10 * s, tilt = (e.v ? -side * .35 : side * (e.tilt || 0) * .3) + (e.asym && side > 0 ? -.3 : 0);
    stroke([[ex - rx * .8, by + tilt * rx * .5 * side], [ex + rx * .8, by - tilt * rx * .5 * side]], 7);
  }
  const mo = clamp(st.talk * (st.emo === 'panic' ? 1.6 : 1.1));
  mouth(cx + 14 * s, cy + ry + 26 * s, 46 * s, { o: mo, w: 1 + (e.wide ? .2 : 0) - mo * .15, sm: e.sm, skew: e.skew || 0 });
  if (e.sweat && Math.floor(st.t * 2) % 2 === 0) sweat(cx - gap * 1.6, cy - ry * .6, s);
}

function human(c, st, e) {
  const P = c.pal, H = c.h, W = c.w, t = st.t;
  const tall = c.build === 'tall', headR = H * (tall ? .115 : .2), bodyTop = -H * (tall ? .72 : .62), hip = -H * (tall ? .44 : .24), shoulderY = bodyTop + H * .06;
  const legW = W * .16, step = st.walk ? Math.sin(t * TAU * 2) * 18 : 0;
  // legs + shoes
  for (const [lx, o] of [[-W * .16, step], [W * .16, -step]]) {
    shape(noodle([lx, hip], [lx + o, -14], 0, legW, legW * .9), { fill: P.bottom, lw: 6 });
    shape(ell(lx + o + 12, -10, legW * .95, 14, 20), { fill: INK === P.bottom ? '#333' : '#2b2b38', lw: 6 });
  }
  const arms = armTargets(st.act, st.u, t, st.talk > .05, st.talk);
  const L = H * .3, aw = W * .15;
  // back arm
  arm(-W * .22, shoulderY + 10, L, [arms[1][0], arms[1][1], arms[1][2]], aw, P.top, P.skin, 1);
  // torso (pear/bean)
  const tw = W * .5;
  shape(spline([[-tw * .7, bodyTop + 10], [0, bodyTop - 6], [tw * .7, bodyTop + 10], [tw * 1.02, hip - 20], [tw * .8, hip + 8], [-tw * .8, hip + 8], [-tw * 1.02, hip - 20]]), {
    fill: P.top, lw: 7, shade: () => fillOnly(rect(-tw * 1.1, bodyTop, tw * .55, H), P.shade || '#0003', { boil: .5, alpha: .35 })
  });
  if (c.extra === 'apron' || c.extra === 'vest') stroke([[0, bodyTop + 4], [0, hip]], 5);
  if (st.prop && st.act === 'wear' || st.worn === 'tie') tie(8, bodyTop + 12, H * .3);
  // head
  const hx = 6, hy = bodyTop - headR * .92 + (st.act === 'nod' ? Math.abs(Math.sin(st.u * Math.PI * 3)) * 8 : 0);
  const headPts = c.head === 'long' ? spline(ell(hx, hy - headR * .1, headR * .82, headR * 1.15, 10)) : c.head === 'square' ? rr(hx - headR, hy - headR * 1.05, headR * 2, headR * 2.05, headR * .45) : ell(hx, hy, headR * 1.02, headR, 40);
  shape(noodle([hx - 4, hy + headR * .7], [hx - 2, bodyTop + 14], 0, headR * .5, headR * .55), { fill: P.skin, lw: 6 });
  shape(headPts, { fill: P.skin, lw: 7, shade: () => fillOnly(ell(hx - headR * .9, hy + headR * .2, headR * .6, headR * 1.2, 20), P.shade, { boil: .4, alpha: .45 }) });
  hair(c, hx, hy, headR);
  face(c, st, e, hx + headR * .15, hy - headR * .05, headR / 62, P.skin);
  if (c.extra === 'mustache') shape(spline([[hx + headR * .05, hy + headR * .42], [hx + headR * .55, hy + headR * .36], [hx + headR * .85, hy + headR * .55], [hx + headR * .3, hy + headR * .52], [hx - headR * .2, hy + headR * .55], [hx - headR * .1, hy + headR * .4]]), { fill: P.hair, lw: 5 });
  if (c.extra === 'glasses') for (const sd of [-1, 1]) shape(ell(hx + headR * .15 + sd * headR * .36 + 6, hy - headR * .05, headR * .34, headR * .3, 24), { fill: null, lw: 5, line: '#2a2030' });
  // front arm + held prop
  arm(W * .18, shoulderY + 12, L, arms[0], aw, P.top, P.skin, 1);
  heldProp(c, st, W * .18 + arms[0][0] * L, shoulderY + 12 + arms[0][1] * L);
}

function hair(c, hx, hy, r) {
  const P = c.pal;
  switch (c.hair) {
    case 'beanie':
      shape([...arc(hx, hy - r * .15, r * 1.08, r * 1.0, Math.PI, TAU, 20), [hx + r * 1.1, hy - r * .2], [hx - r * 1.1, hy - r * .2]], { fill: P.accent || '#3a8ad6', lw: 7 });
      shape(ell(hx, hy - r * 1.18, r * .22, r * .2, 16), { fill: P.accent || '#3a8ad6', lw: 6 }); break;
    case 'bun':
      shape(ell(hx - r * .15, hy - r * 1.25, r * .45, r * .38, 20), { fill: P.hair, lw: 6 });
      shape([...arc(hx, hy - r * .05, r * 1.05, r * 1.0, Math.PI * 1.02, Math.PI * 1.98, 18), [hx + r * .9, hy - r * .45], [hx - r * .9, hy - r * .4]], { fill: P.hair, lw: 6 }); break;
    case 'tuft': shape(spline([[hx - r * .2, hy - r * .95], [hx + r * .1, hy - r * 1.5], [hx + r * .3, hy - r * .95]]), { fill: P.hair, lw: 6 }); break;
    case 'curly': for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * .13); shape(ell(hx + Math.cos(a) * r * .95, hy + Math.sin(a) * r * .95, r * .3, r * .3, 14), { fill: P.hair, lw: 6 }); } break;
    case 'bowl': shape([...arc(hx, hy - r * .1, r * 1.1, r * 1.05, Math.PI * .95, Math.PI * 2.05, 20)], { fill: P.hair, lw: 6 }); break;
    case 'long': shape(spline([[hx - r * 1.1, hy + r * 1.2], [hx - r * 1.2, hy - r * .6], [hx, hy - r * 1.15], [hx + r * 1.1, hy - r * .6], [hx + r * .9, hy - r * .1], [hx - r * .4, hy - r * .5], [hx - r * .7, hy + r * 1.2]]), { fill: P.hair, lw: 6 }); break;
    case 'cap': shape([...arc(hx, hy - r * .2, r * 1.05, r * .95, Math.PI, TAU, 18), [hx + r * 1.7, hy - r * .25], [hx - r * 1.05, hy - r * .25]], { fill: P.accent || '#d23c3c', lw: 7 }); break;
    default: break;   // bald
  }
}

function robot(c, st, e) {
  const P = c.pal, H = c.h, W = c.w, t = st.t;
  const base = -H * .12, bodyTop = -H * .62, shoulderY = bodyTop + 26;
  // legs: two short pistons on rounded feet
  for (const lx of [-W * .2, W * .2]) {
    const o = st.walk ? Math.sin(t * TAU * 2 + (lx > 0 ? Math.PI : 0)) * 14 : 0;
    shape(rr(lx - 13 + o, base - 10, 26, H * .16, 10), { fill: P.shade, lw: 6 });
    shape(rr(lx - 30 + o, -24, 62, 26, 12), { fill: P.body, lw: 6 });
  }
  const arms = armTargets(st.act, st.u, t, st.talk > .05, st.talk);
  const L = H * .28, aw = W * .13;
  arm(-W * .4, shoulderY, L, arms[1], aw, P.shade, P.body, 1);
  // body: rounded box with a chest panel
  shape(rr(-W * .5, bodyTop, W, base - bodyTop + 6, 26), { fill: P.body, lw: 7, shade: () => fillOnly(rect(-W * .6, bodyTop, W * .28, H), P.shade, { boil: .4, alpha: .6 }) });
  shape(rr(-W * .28, bodyTop + 30, W * .56, (base - bodyTop) * .42, 10), { fill: P.face, lw: 5 });
  for (let i = 0; i < 3; i++) dot(-W * .14 + i * W * .14, bodyTop + 30 + (base - bodyTop) * .21, 7, i === Math.floor(t * 2) % 3 ? (P.accent || '#ffcf4a') : '#556');
  if (st.worn === 'tie' || (st.act === 'wear' && st.u > .5)) tie(4, bodyTop + 4, H * .28);
  // neck + head
  shape(rr(-12, bodyTop - 26, 24, 30, 6), { fill: P.shade, lw: 6 });
  const hw = c.head === 'square' ? W * .62 : W * .54, hh = H * .27, hx = 4, hy = bodyTop - 22 - hh / 2 + (st.act === 'nod' ? Math.abs(Math.sin(st.u * Math.PI * 3)) * 6 : 0);
  shape(rr(hx - hw, hy - hh / 2, hw * 2, hh, c.head === 'square' ? 12 : 30), { fill: P.body, lw: 7, shade: () => fillOnly(rect(hx - hw - 4, hy - hh, hw * .45, hh * 2), P.shade, { boil: .4, alpha: .6 }) });
  // face plate
  shape(rr(hx - hw * .82, hy - hh * .38, hw * 1.64, hh * .78, 22), { fill: P.face, lw: 6 });
  if (c.extra === 'antenna') { stroke([[hx - 6, hy - hh / 2], [hx - 16, hy - hh / 2 - 46]], 6); shape(ell(hx - 16, hy - hh / 2 - 52, 11, 11, 16), { fill: P.accent || '#ffcf4a', lw: 5 }); }
  if (c.extra === 'visor') shape(rr(hx - hw * 1.02, hy - hh * .62, hw * 2.04, 18, 6), { fill: P.accent || '#d23c3c', lw: 5 });
  // ear bolts
  for (const sd of [-1, 1]) shape(ell(hx + sd * hw, hy, 10, 16, 16), { fill: P.shade, lw: 5 });
  const s = hh / 150;
  face(c, st, e, hx + 2, hy - hh * .06, s * 1.05, P.face);
  arm(W * .42, shoulderY, L, arms[0], aw, P.shade, P.body, 1);
  heldProp(c, st, W * .42 + arms[0][0] * L, shoulderY + arms[0][1] * L);
}

function tie(x, y, L) {
  shape([[x - 12, y], [x + 12, y], [x + 6, y + 14], [x + 16, y + L], [x, y + L + 18], [x - 16, y + L], [x - 6, y + 14]], { fill: '#d23c3c', lw: 5 });
}

function heldProp(c, st, x, y) {
  if (!st.prop || st.act === 'wear') return;
  if (['hold', 'sip', 'brush', 'stamp'].includes(st.act)) { push(); translate(x + 10, y - 10); scale(.8); drawProp(st.act === 'sip' ? 'mug' : st.prop, 0, 0, st.t, {}); pop(); }
}

function creature(c, st) {
  const P = c.pal, H = c.h, W = c.w, t = st.t;
  push();
  const hop = st.act === 'hop' ? Math.abs(Math.sin(clamp(st.u) * Math.PI * 2)) : 0;
  translate(0, -hop * 70); scale(st.face, 1 - hop * .1 + .03 * Math.sin(t * TAU * 1.5));
  // mop-like body: a wobbly blob with fringe
  const pts = []; for (let i = 0; i < 18; i++) { const a = Math.PI + i / 17 * Math.PI; pts.push([Math.cos(a) * W * .55, -H * .35 + Math.sin(a) * H * .7]); }
  for (let i = 0; i <= 8; i++) pts.push([W * .55 - i / 8 * W * 1.1, -4 + (i % 2) * 14]);
  shape(pts, { fill: P.body, lw: 6, shade: () => fillOnly(rect(-W, -H, W * .5, H * 2), P.shade, { boil: .4, alpha: .6 }) });
  eye(W * .05, -H * .62, 15, 18, { lid: st.blink ? 1 : .05, look: st.look, pupil: 4, skin: P.body, lw: 5 });
  eye(W * .32, -H * .6, 14, 17, { lid: st.blink ? 1 : .05, look: st.look, pupil: 4, skin: P.body, lw: 5 });
  mouth(W * .2, -H * .3, 22, { o: st.act === 'hop' ? .5 : 0, sm: .8, lw: 5 });
  pop();
}
