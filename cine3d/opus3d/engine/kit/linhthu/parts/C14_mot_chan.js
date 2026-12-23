// C14 · Một chân
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeChim, makeQuat } from '../body/B3_chim.js';
// Một chân: motChan() là tham số cho makeQuad (một chân trụ giữa thân) kèm động tác nhảy cò; chim dùng nChan: 1
export const motChan = (o = {}) => ({ boChan: ['TR', 'SL', 'SR'], xT: 0, zT: -.42, lt: 1.7, them: s => [{ a: [0, s.Y - .06, s.zs - .05], b: [0, s.hy - .06, s.zh + .05], r: (s.cr + s.hr) * .56, r2: s.hr * 1.04, f: 1.1, bone: ['nguc', 'hong'] }], ...o, dongtac: a => ({ di: t => { const c = t * 1.5 % 1, y = Math.sin(Math.PI * Math.min(1, c / .62)) * (c < .62 ? 1 : 0), q = c > .62 ? Math.sin(Math.PI * (c - .62) / .38) : 0; return { y: y * .34 - q * .12, pitch: -.12 * y + .06 * q, P: { TL: [0, y * .34, 0, -.4 * y, .7 * y] }, nk: [.12 * q - .1 * y, 0], tail: { wag: .3, sp: 5, lift: .4 * y } }; }, dung: t => ({ y: Math.sin(t * 1.7) * .008, roll: Math.sin(t * 1.1) * .025, nk: [Math.sin(t * .6) * .03, Math.sin(t * .4) * .12], hd: [0, Math.sin(t * .43 + 1) * .12, 0], tail: { wag: .3, sp: 1.4 } }), ...(o.dongtac?.(a) || {}) }) });
export const asset = { id: 'C14', ten: 'Một chân', build: S => dan(S, [S => makeQuad(S, motChan({ loai: 'trau', L: .3 })), S => makeChim(S, { loai: 'hac', nChan: 1, L: .75 }), S => makeQuad(S, motChan({ loai: 'cao', L: .7 }))], [{ act: 'dung', map: ['dung', 'dau', 'dung'] }, 'di', { act: 'gam', map: ['gam', 'goi', 'gam'] }], 1.7, { ho: { map: ['dung', 'dau', 'dung'] } }) };
