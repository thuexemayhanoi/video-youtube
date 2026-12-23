// C09 · Sừng trâu
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { SUNG, sung, doi } from '../core/horn.js';
import { sungRong } from './C08_sung_rong.js';
// Sừng trâu/bò cong ra ngang rồi vểnh; loai 'de' cho sừng dê xoắn
export const sungTrau = (S, h, o = {}) => sungRong(S, h, { loai: 'trau', ...o });
export const asset = { id: 'C09', ten: 'Sừng trâu', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'trau', L: .3 }); sungTrau(S, h, { s: 1.15 }); return h; }, S => { const h = makeQuad(S, { loai: 'ho', L: .6 }); sungTrau(S, h, { s: .8 }); return h; }, S => { const h = makeNguoi(S, { do: 'tuong', dang: 'lucluong', mu: null, dauThu: { kind: 'trau', L: .35 } }); sungTrau(S, h, { s: .9 }); return h; }], ['dung', 'gam', 'di'], 1.8) };
