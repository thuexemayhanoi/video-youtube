// C18 · Mai rùa
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeCa, makeVay, makeMai, makeRua } from '../body/B4_thuy_quai.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
// Mai rùa gắn lưng: r cỡ, h cao, L
export function maiRua(S, h, o = {}) { const m = makeMai(S, { r: .36, h: .24, L: .3, ...o }), g = grp({ parent: tim(h, 'mai', 'lung'), p: o.p || [0, -.06, 0], r: o.g, s: o.s }); g.add(m.g || m); return g; }
export const asset = { id: 'C18', ten: 'Mai rùa', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ngua', L: .7 }); maiRua(S, h, { r: .34, h: .24 }); return h; }, S => { const h = makeNguoi(S, { do: 'kho', dang: 'gay' }); maiRua(S, h, { r: .26, h: .16, p: [0, -.04, .03], g: [-Math.PI / 2, 0, 0] }); return h; }, S => makeRua(S, { L: .35 })], ['dung', 'di', { act: 'gam', map: ['gam', 'gam', 'dung'] }], 1.8, { views: [{ az: .8, el: .25 }, { az: 0 }, { az: 2.7, el: .35 }] }) };
