// C10 · Râu rồng và râu cằm
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { makeLong } from '../body/B1_than_dai.js';
// Ria dài lượn hai bên mõm + chùm râu cằm. ria: dài, rau: dài, n sợi
export function rauRong(S, h, o = {}) { const hs = cd(h), R = [], hd = tim(h, 'mui'), par = hd.parent || hd, a = hd.position, L = o.L ?? .92, m = mat(S, L, { rough: .5, rest: 1, vc: 1, rim: 1.4 }); if (o.ria !== 0) for (const x of [1, -1]) { const c = makeChain(S, { n: 24, m: 6, len: 1, r: u => (o.day ?? .012) * (1 - u * .9), mat: m, parent: par }); R.push([x, c]); }
  if (o.rau !== 0) { const at = tim(h, 'cam', 'mui'), n = o.n || 14, T = Array.from({ length: n }, (_, i) => { const k = i / (n - 1) * 2 - 1; return { p: [k * .045, 0, -.05 + (i % 3) * .02], d: [k * .3, -1, .1 + (i % 2) * .1], l: (o.rau ?? .2) * (1 - k * k * .45) * (.85 + (i * 7 % 5) * .06), w: .012, g: .15, c: [k * .3, 0, -.25], L: .75 + (i % 3) * .12 }; }); const g = grp({ parent: at }), me = new THREE.Mesh(tufts(T, 6), mat(S, L, { vc: 1, det: 'fur', ds: 3, side: THREE.DoubleSide, rim: 1.2 })); me.castShadow = true; g.add(me); h.ticks.push(t => g.rotation.set(.06 * Math.sin(t * 1.6), 0, .05 * Math.sin(t * 1.1))); }
  h.ticks.push(t => { for (const [x, c] of R) c.set(bendCurve(20, o.ria ?? .5, x * .9, .15, u => ({ y: x * (.9 + 3.4 * u) + Math.sin(t * 2 - u * 5 + x) * .6, p: 2.6 - 5.2 * u + Math.sin(t * 1.7 - u * 4 + x) * .8 }), [x * .04 + a.x, a.y, a.z - .03]), { hold: 0 }); }); return R; }
export const asset = { id: 'C10', ten: 'Râu rồng và râu cằm', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'lan', L: .5 }); rauRong(S, h, { ria: .6, rau: .25 }); return h; }, S => { const h = makeQuad(S, { loai: 'de', L: .8 }); rauRong(S, h, { ria: 0, rau: .3 }); return h; }, S => { const h = makeNguoi(S, { do: 'tuong', mu: null, dauThu: { kind: 'rong', det: 'scale' } }); rauRong(S, h, { ria: .5, rau: .28 }); return h; }], [{ act: 'dung', target: 'dau' }, 'di', 'gam'], 1.7) };
