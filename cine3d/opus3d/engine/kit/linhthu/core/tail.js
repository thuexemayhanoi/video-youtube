// Đuôi dạng dây: day (hổ, báo), xoe (cáo, sói: xù), ngua (chùm sợi dài), bo (chùm chót), cut (cụn), lua (đuôi rồng có mào), giay (dải giấy). set(t, { wag, sp, lift, curl, side, ground, str, yaw, pitch })
import * as THREE from 'three';
import { makeChain, bendCurve } from './chain.js';
import { mat } from './detail.js';
import { phuLong } from './long.js';
import { noise3 } from '../../../util.js';
const lob = (u, a, b, p = 1) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (u - a) / (b - a)))), p);
export const DUOI = {
  day:  { len: 1.0, n: 26, m: 9, r: u => .046 - .016 * u + (u > .94 ? -(u - .94) * .35 : 0), p0: -.75, c: 1.0 },
  xoe:  { len: .92, n: 34, m: 16, r: u => .028 + .125 * Math.pow(u, .9) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), .75) + .002, ridge: .24, p0: -.7, c: .85 },
  cao:  { len: .98, n: 34, m: 16, r: u => .02 + .078 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, .8) * .97 + .02)), 1.15), ridge: .1, p0: -.7, c: .85, long: .085 },   // chổi cáo: phồng giữa, vót nhọn, lông xù phủ ngoài
  ngua: { len: 1.0, n: 26, m: 14, r: u => .035 + .085 * Math.pow(Math.sin(Math.PI * Math.min(1, .08 + u * .72)), .8) * (1 - .75 * u ** 5), ridge: .3, p0: -.35, c: -1.1 },
  bo:   { len: .82, n: 26, m: 10, r: u => u < .72 ? .026 - .012 * u : .017 + .05 * lob(u, .7, 1.04), ridge: .3, rs: .7, p0: -.9, c: -.6 },
  cut:  { len: .17, n: 9, m: 10, r: u => .055 * Math.sqrt(Math.max(.01, 1 - u * u * .96)), ridge: .2, p0: .35, c: .4 },
  lua:  { len: 1.0, n: 34, m: 12, r: u => u < .55 ? .07 - .055 * u : .04 + .075 * lob(u, .55, 1.03, .8), ridge: .42, p0: -.5, c: 1.4 },
};
export function makeTail(S, o = {}) {
  const D = { ...DUOI[o.kind || 'day'], ...(o.over || {}) }, L = o.L ?? .5, sc = o.sc || 1, rg = D.ridge || 0, rs = D.rs || 0, seed = o.seed || 0; const tone = o.tone || ((u, a) => { let v = o.Lt ?? L; if ((o.kind === 'xoe' || o.kind === 'cao') && u > .78) v += (Math.min(1, v * 1.6) - v) * Math.min(1, (u - .78) * 8); return v * (.72 + .28 * (Math.cos(a) * .5 + .5)); });
  const c = makeChain(S, { n: D.n, m: D.m, len: D.len * sc, r: u => D.r(u) * sc * (o.fat || 1), L: tone, ridge: rg ? (a, u) => u < rs ? 0 : rg * (noise3(Math.cos(a) * 2.3 + seed, Math.sin(a) * 2.3, u * 9) - .45) * 2 * Math.min(1, (u - rs) * 5) : null, mat: o.mat || mat(S, 1, { det: o.det === 'scale' ? 'fur' : o.det || 'fur', ds: 2.2, vc: 1, rest: 1, rim: o.rim }), parent: o.parent, restR: .06 });
  const base = { yaw: Math.PI, p0: o.p0 ?? D.p0, c: o.c ?? D.c };
  let lg = null; if (D.long) { lg = phuLong(S, c.mesh, { tam: 1, n: o.lop || 20, dai: D.long * sc, ds: 4, rim: (o.rim ?? 1) * .6, goc: .5 }); for (let i = 0; i <= D.n; i++) for (let j = 0; j <= D.m; j++) lg.lo[(i * (D.m + 1) + j) * 4 + 3] = D.long * sc * Math.min(1, .25 + i / D.n * 2.4) * (i / D.n > .9 ? 1 - (i / D.n - .9) * 3 : 1); }
  const chai = () => { if (!lg) return; const a = lg.lo, w = D.m + 1; for (let i = 0; i <= D.n; i++) { const t = c.F[i].t; for (let j = 0; j < w; j++) { const q = (i * w + j) * 4; a[q] = t.x; a[q + 1] = t.y; a[q + 2] = t.z; } } lg.mesh.geometry.attributes.lo.needsUpdate = true; };
  const set = (t, p = {}) => { const w = p.wag ?? .25, sp = p.sp ?? 1.5, li = p.lift || 0, st = p.str || 0, gr = p.ground || 0, ph = (o.ph || 0) + seed; const yaw = base.yaw + (o.yaw || 0) + (p.yaw || 0) + (gr ? (p.side || 1) * .35 : 0), pit = base.p0 * (1 - st) + li * 1.1 + (o.pitch || 0) + (p.pitch || 0) - gr * .1, cu = (p.curl ?? base.c) * (1 - st * .8); const q = p.inv;
    c.set(bendCurve(D.n, D.len * sc, yaw + Math.sin(t * sp + ph) * w * .45, pit, u => ({ y: Math.sin(t * sp + ph - u * 2.6) * w * 1.9 + (gr ? (p.side || 1) * 1.5 * u : 0) + (p.by || 0), p: gr ? (u < .35 ? .9 : .15) : cu * (.35 + u) + Math.cos(t * sp * .8 + ph - u * 2.2) * w * .5 })), { hold: .3 }); chai(); };
  set(0); return { ...c, set, c };
}
