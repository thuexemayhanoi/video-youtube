// C02 · Đuôi lông xòe quạt
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeChim, makeQuat } from '../body/B3_chim.js';
import { makeCa, makeVay, makeMai, makeRua } from '../body/B4_thuy_quai.js';
// Đuôi lông xòe quạt; p.quat = { xoe, nang }
export function duoiQuat(S, h, o = {}) { const g = makeQuat(S, { n: 13, l: 1.2, w: .12, x: 1.05, g: .5, L: LL(h, 1.1), mat: 1, ...o }), at = grp({ parent: tim(h, 'duoi'), r: [o.nga ?? 0, 0, 0] }); at.add(g.g); h.ticks.push((t, p) => g.set({ xoe: o.xoe ?? 1, nang: o.nang ?? .9, ...(p?.quat || {}) }, t)); return g; }
export const asset = { id: 'C02', ten: 'Đuôi lông xòe quạt', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'huou', tail: null }); duoiQuat(S, h); return h; }, S => { const h = makeChim(S, { loai: 'phung', duoi: null }); duoiQuat(S, h, { l: 1.5, n: 11 }); return h; }, S => { const h = makeQuad(S, { loai: 'bao', tail: null, L: .3 }); duoiQuat(S, h, { n: 9, l: .8, L: .85 }); return h; }], [{ act: 'dung', map: ['dung', 'dau', 'dung'] }, { act: 'di', map: ['di', 'di', 'di'] }], 1.8, { ho: { map: ['dung', 'dau', 'dung'] } }) };
