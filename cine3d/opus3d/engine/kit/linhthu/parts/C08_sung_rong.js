// C08 · Sừng rồng phân nhánh
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { SUNG, sung, doi } from '../core/horn.js';
// Sừng rồng phân nhánh: kieu 0 (ngả sau), 1 (choãi), 2 (dựng cao)
export function sungRong(S, h, o = {}) { const g = SUNG[o.loai || 'rong']({ kieu: o.kieu || 0, s: o.s || 1, ...o }), at = tim(h, 'dau', 'tran'), a = h.head?.at?.sung || [.045, .13, .02]; return cap(x => sung(S, x > 0 ? g : doi(g), h.head ? h.head.g : at, { p: [a[0] * x, a[1] + (o.dy || 0), a[2] + (o.dz || 0)], mat: o.mat, r: o.r && [o.r[0], o.r[1] * x, o.r[2] * x] })); }
export const asset = { id: 'C08', ten: 'Sừng rồng phân nhánh', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ngua', L: .7 }); sungRong(S, h, { kieu: 0, s: 1.2 }); return h; }, S => { const h = makeQuad(S, { loai: 'lan', L: .5 }); sungRong(S, h, { kieu: 1 }); return h; }, S => { const h = makeNguoi(S, { do: 'tuong', mu: null, dauThu: { kind: 'rong', det: 'scale' } }); sungRong(S, h, { kieu: 2, s: .9 }); return h; }], ['dung', 'gam', 'di'], 1.6) };
