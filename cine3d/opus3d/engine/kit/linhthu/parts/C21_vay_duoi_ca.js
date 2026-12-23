// C21 · Vây và đuôi cá lớn
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeCa, makeVay, makeMai, makeRua } from '../body/B4_thuy_quai.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
// Vây lưng, vây bên, đuôi cá lớn: phan ⊂ ['lung','duoi','ben']; s cỡ
export function vayCa(S, h, o = {}) { const ph = o.phan || ['lung', 'duoi', 'ben'], s = o.s || 1, L = o.L ?? LL(h, 1.2), F = [], ad = (at, v) => { const y = makeVay(S, { L, ...v }); at.add(y.mesh); F.push(y); }; if (ph.includes('lung')) ad(tim(h, 'lung'), { n: 11, a: [0, -.03, .3 * s], b: [0, -.03, -.3 * s], d: u => [0, 1, -.35 - u * .3], r: u => .3 * s * (.45 + .55 * Math.sin(Math.PI * (.15 + u * .75))), am: .1 }); if (ph.includes('duoi')) { const at = grp({ parent: tim(h, 'duoi') }); for (const y of [1, -1]) ad(at, { n: 8, a: [0, 0, .04], b: [0, y * .03, -.06], d: u => [0, y * (1 - u * .95), -.75 - u * .4], r: u => .62 * s * (1 - .45 * Math.sin(Math.PI * u * .6)), am: .2 }); } if (ph.includes('ben')) for (const x of [1, -1]) ad(tim(h, x > 0 ? 'vaiL' : 'vaiR', 'lung'), { n: 8, a: [0, 0, .05], b: [0, -.03, -.1], d: u => [x * (1 - u * .3), .1 - u * .4, -.5 - u * .5], r: u => .4 * s * (1 - u * .35), lx: .2, ly: 1, am: .2 }); h.ticks.push(t => { for (const f of F) f.set(t); }); return F; }
export const asset = { id: 'C21', ten: 'Vây và đuôi cá lớn', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ngua', L: .6, tail: null }); vayCa(S, h, { s: 1.1 }); return h; }, S => { const h = makeNguoi(S, { do: 'kho', fem: 1, toc: 'xoa' }); vayCa(S, h, { phan: ['ben', 'lung'], s: .7, L: .8 }); return h; }, S => makeCa(S, { loai: 'chep' })], [{ act: 'dung', map: ['dung', 'dung', 'boi'] }, { act: 'di', map: ['di', 'di', 'boi'] }], 1.8, { ho: { map: ['dung', 'dung', 'boi'] } }) };
