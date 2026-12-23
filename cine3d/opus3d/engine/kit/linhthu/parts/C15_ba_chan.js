// C15 · Ba chân
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeChim, makeQuat } from '../body/B3_chim.js';
// Ba chân: thú hai chân trước + một chân sau giữa hông; chim nChan: 3
export const baChan = (o = {}) => ({ boChan: ['SR'], xS: 0, ...o });
export const asset = { id: 'C15', ten: 'Ba chân', build: S => dan(S, [S => makeChim(S, { loai: 'qua', nChan: 3, L: .12 }), S => makeQuad(S, baChan({ loai: 'bao', L: .6 })), S => makeQuad(S, baChan({ loai: 'tho', L: .5 }))], [{ act: 'dau', map: ['dau', 'dung', 'dung'] }, 'di', { act: 'xoe', map: ['xoe', 'gam', 'gam'], t: 1 }], 1.6, { ho: { map: ['dau', 'dung', 'dung'] } }) };
