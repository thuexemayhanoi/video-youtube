// C07 · Một sừng
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { SUNG, sung, doi } from '../core/horn.js';
// Một sừng giữa trán. l dài, cong, r gốc
export function motSung(S, h, o = {}) { const hs = cd(h), g = SUNG.mot({ l: .34, ...o }), at = tim(h, 'tran', 'chop', 'dau'); return sung(S, g, at, { r: [o.nga ?? .55, 0, 0], p: o.p, mat: o.mat, s: o.s }); }
export const asset = { id: 'C07', ten: 'Một sừng', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ngua', L: .85 }); motSung(S, h, { l: .42 }); return h; }, S => { const h = makeQuad(S, { loai: 'bao', L: .4 }); motSung(S, h, { l: .28, cong: 1.4 }); return h; }, S => { const h = makeNguoi(S, { do: 'tuthan', mu: null, dauThu: { kind: 'de' } }); motSung(S, h, { l: .3 }); return h; }], ['dung', 'di', 'gam'], 1.6, { ho: { map: ['dung', 'dung', 'dung'] } }) };
