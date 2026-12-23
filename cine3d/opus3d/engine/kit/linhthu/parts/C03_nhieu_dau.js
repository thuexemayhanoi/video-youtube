// C03 · Nhiều đầu (tới 9)
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeLong } from '../body/B1_than_dai.js';
import { makeHead } from '../core/head.js';
import { makeBirdHead } from '../core/chimdau.js';
// Nhiều đầu (tới 9), mỗi đầu một cổ uốn riêng, nói lệch nhịp nhau. chim: 1 dùng đầu chim. cap: xếp tháp (3-3-3)
export function nhieuDau(S, h, o = {}) { const n = o.n || 9, at = grp({ parent: tim(h, o.neo || 'gay', 'co'), r: o.r }), hs = (o.hs ?? cd(h) * .62), L = o.L ?? LL(h), D = [], len = o.len ?? .8, r0 = o.r0 ?? .1, r1 = o.r1 ?? .058, m = o.mat || h.mat, thap = o.thap || 0;
  for (let i = 0; i < n; i++) { const row = thap ? Math.floor(i / 3) : i % 2, k = thap ? (i % 3) - 1 : n > 1 ? i / (n - 1) * 2 - 1 : 0, ln = len * (thap ? .7 + row * .42 : 1 - .12 * k * k + (i % 2) * .18), ch = makeChain(S, { n: 20, m: 10, len: ln, r: u => r0 + (r1 - r0) * u, L: (u, a) => L * (Math.cos(a) < -.4 ? 1.35 : 1), mat: mat(S, 1, { det: o.det || 'fur', ds: o.ds || 2.4, vc: 1, rest: 1 }), parent: at }), hd = grp({ parent: at }), head = o.chim ? makeBirdHead(S, { mat: m, L, mo: o.mo || 'qua', rco: r1 / hs, ...(o.head || {}) }) : makeHead(S, { kind: o.kind || h.spec?.kind || 'ran', L, det: o.det || 'fur', neck: [{ a: [0, -.02, -.12], b: [0, .02, .02], r: r1 / hs * 1.05, r2: .09 }], ...(o.head || {}) }); head.g.scale.setScalar(hs); hd.add(head.g); D.push({ k, row, i, ch, hd, head, ln }); }
  h.dau9 = D; h.ticks.push((t, p) => { for (const d of D) { const s = d.i * 1.7, w = Math.sin(t * 1.1 + s) * .12, sp = (o.xoe ?? 1.05) * d.k; d.ch.set(bendCurve(20, d.ln, sp + w, (o.doc ?? .95) + d.row * (thap ? .12 : .22) + Math.sin(t * .9 + s) * .06, u => ({ y: -sp * 1.5 * u - w, p: -(o.gap ?? 1.75) * u * (1 + d.row * .12) + Math.sin(t * 1.3 + s) * .12 })), { hold: .4 }); d.ch.place(d.hd, 1, 0, 0, 1); const hf = p?.f || {}, noi = hf.talk ? hf.talk * (.5 + .5 * Math.sin(t * 9 + s * 2)) : Math.max(0, Math.sin(t * .8 + s) - .86) * 5; d.head.pose({ ...hf, talk: o.chi != null ? (d.i === o.chi ? hf.talk : 0) : noi, blink: Math.max(0, 1 - Math.abs(((t * .27 + s) % 1) * 3.7 - .12) / .1) }); } }); return D; }
export const asset = { id: 'C03', ten: 'Nhiều đầu (tới 9)', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ho', head: null, neck: [.86, .5] }); nhieuDau(S, h, { n: 9, kind: 'meo', len: .75, hs: .62 }); return h; }, S => { const h = makeLong(S, { loai: 'ran', head: null, len: 7, r: .26, cot: 0 }); nhieuDau(S, h, { n: 7, neo: 'co', kind: 'ran', det: 'scale', ds: 4, len: 1.3, r0: .15, r1: .09, hs: .95, doc: .5, gap: .6 }); return h; }, S => { const h = makeQuad(S, { loai: 'cao', head: null }); nhieuDau(S, h, { n: 3, kind: 'cho', len: .4, hs: .7, r0: .075, r1: .06 }); return h; }], [{ act: 'dung', map: ['dung', 'cuon', 'dung'] }, 'di', 'gam'], 2.2, { ho: { map: ['dung', 'cuon', 'dung'] } }) };
