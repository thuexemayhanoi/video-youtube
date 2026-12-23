// C20 · Móng vuốt rồng
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { SUNG, sung, doi } from '../core/horn.js';
import { makeBiped } from '../core/biped.js';
// Móng vuốt rồng: gắn đầu ngón chân thú hoặc bàn tay người. l dài, n ngón
export function mongVuot(S, h, o = {}) { const g = SUNG.vuot({ l: o.l || .11, L: o.L }), n = o.n || 4, m = o.mat; if (h.legs && h.B) { for (const k in h.legs) { const D = h.legs[k], b = h.B[D.n[3]], q = h.spec.lt; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) / ((n - 1) / 2); sung(S, g, b, { p: [x * .046 * q, D.D.ban[1] * -.0 - .0, (.075 - .025 * x * x) * q + .015], r: [.1, x * .3, 0], mat: m }); } } return; } for (const s of ['tayL', 'tayR']) { const at = tim(h, s); for (let i = 0; i < n; i++) { const x = i - (n - 1) / 2; sung(S, g, at, { p: [x * .017, -.055, .012], r: [Math.PI / 2 - .25, 0, x * .12], mat: m }); } } }
export const asset = { id: 'C20', ten: 'Móng vuốt rồng', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ho', L: .4 }); mongVuot(S, h, { l: .13 }); return h; }, S => { const h = makeBiped(S, { kieu: 'quy', L: .35 }); mongVuot(S, h, { l: .1 }); return h; }, S => { const h = makeQuad(S, { loai: 'lan', L: .7 }); mongVuot(S, h, { l: .12, L: [.1, .3] }); return h; }], ['dung', { act: 'dung', target: 'chan' }, 'di', { act: 'gam', map: ['gam', 'gam', 'gam'] }], 1.7) };
