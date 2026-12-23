// C05 · Bốn cánh
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeChim, makeQuat } from '../body/B3_chim.js';
import { canh, dtCanh, dtCanhNguoi } from './C04_canh_long.js';
import { AP } from '../../adult.js';
export const bonCanh = (S, h, o = {}) => canh(S, h, { doi: 2, ...o });
export const asset = { id: 'C05', ten: 'Bốn cánh', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ho', L: .35, dongtac: dtCanh }); bonCanh(S, h, { span: 1.6, L: .7 }); return h; }, S => makeChim(S, { loai: 'qua', L: .5, span: 1.3, capCanh: [{ z: .1, y: .12, s: 1 }, { z: -.1, y: .1, s: .85, nga: .3 }] })], [{ act: 'xoe', t: 1.2 }, 'bay', { act: 'dung', map: ['dung', 'dau'] }], 2.8, { ho: { act: 'xoe', t: 1.2 } }) };
