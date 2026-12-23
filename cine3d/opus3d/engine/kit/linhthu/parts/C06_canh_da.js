// C06 · Cánh da kiểu dơi
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { canh, dtCanh, dtCanhNguoi } from './C04_canh_long.js';
import { AP } from '../../adult.js';
export const canhDa = (S, h, o = {}) => canh(S, h, { kind: 'da', L: LL(h, .8), ...o });
export const asset = { id: 'C06', ten: 'Cánh da kiểu dơi', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'soi', L: .3, dongtac: dtCanh }); canhDa(S, h, { span: 1.8, L: .42 }); return h; }, S => { const h = makeNguoi(S, { do: 'aotoi', dang: 'cong', dongtac: dtCanhNguoi(AP) }); canhDa(S, h, { span: 1.6, L: .3 }); return h; }], [{ act: 'xoe', t: 1.2 }, 'bay', 'di'], 2.8, { ho: { act: 'xoe', t: 1.2 } }) };
