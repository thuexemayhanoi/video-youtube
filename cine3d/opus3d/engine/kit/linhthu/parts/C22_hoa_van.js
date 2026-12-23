// C22 · Hoa văn thân
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeChim, makeQuat } from '../body/B3_chim.js';
import { makeCa, makeVay, makeMai, makeRua } from '../body/B4_thuy_quai.js';
// Hoa văn thân: hàm sắc độ cho nhà máy thân. van (vằn), dom (đốm), hoa (đốm rỗng), may (mây xoắn), doHinh (chấm nối vạch kiểu Hà Đồ)
import { noise3 } from '../../../util.js';
export const HV = {
  van: ({ L = .6, L2 = .08, day = 13, rong = .1 } = {}) => (x, y, z) => { const v = Math.sin((z + noise3(x * 4, y * 4, z * 3) * .22 + y * .25) * day * 2) + noise3(x * 7 + 3, y * 7, z * 7) * .5; return v > .75 - rong ? L2 : L; },
  dom: ({ L = .75, L2 = .15, co = 7, nguong = .3 } = {}) => (x, y, z) => { const p = [x * co, y * co, z * co], c = p.map(Math.floor); let d = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const q = [c[0] + i, c[1] + j, c[2] + k], h = s => { const v = Math.sin(q[0] * 127.1 + q[1] * 311.7 + q[2] * 74.7 + s) * 43758.5; return v - Math.floor(v); }; d = Math.min(d, Math.hypot(q[0] + .2 + .6 * h(1) - p[0], q[1] + .2 + .6 * h(2) - p[1], q[2] + .2 + .6 * h(3) - p[2])); } return d < nguong ? L2 : L; },
  hoa: ({ L = .7, L2 = .1, co = 6 } = {}) => { const a = HV.dom({ L: 0, L2: 1, co, nguong: .42 }), b = HV.dom({ L: 0, L2: 1, co, nguong: .24 }); return (x, y, z) => a(x, y, z) && !b(x, y, z) ? L2 : b(x, y, z) ? L * .75 : L; },
  may: ({ L = .5, L2 = .95 } = {}) => (x, y, z) => { const u = z * 3.2 + noise3(x * 2, y * 2, z * 2) * .8, v = y * 3.2, cx = Math.round(u), cy = Math.round(v), r = Math.hypot(u - cx, v - cy), a = Math.atan2(v - cy, u - cx); return r < .5 && Math.sin(r * 26 - a) > .55 ? L2 : L; },
  doHinh: ({ L = .65, L2 = .05, tam = [0, .95, 0], c = .1 } = {}) => (x, y, z) => { const u = (z - tam[2]) / c, v = (y - tam[1]) / c; for (const [g, n, r] of [[0, 1, 1.6], [Math.PI, 2, 1.6], [Math.PI / 2, 3, 1.6], [-Math.PI / 2, 4, 1.6], [0, 5, 0]]) { const X = Math.cos(g) * r, Y = Math.sin(g) * r; for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * .42, dx = X - Math.sin(g) * q, dy = Y + Math.cos(g) * q; if (Math.hypot(u - dx, v - dy) < .17) return L2; } if (n > 1) { const a = (u - X) * -Math.sin(g) + (v - Y) * Math.cos(g), b = (u - X) * Math.cos(g) + (v - Y) * Math.sin(g); if (Math.abs(b) < .045 && Math.abs(a) < (n - 1) * .21) return L2; } } return L; },
};
export const asset = { id: 'C22', ten: 'Hoa văn thân', build: S => dan(S, [S => makeQuad(S, { loai: 'ho', tone: HV.van({ L: .7 }), bung: 0 }), S => makeQuad(S, { loai: 'bao', tone: HV.hoa(), bung: 0, cell: .016 }), S => makeQuad(S, { loai: 'ngua', L: .7, tone: HV.doHinh({ L: .75 }), bung: 0, cell: .015 }), S => makeQuad(S, { loai: 'huou', tone: HV.dom({ L: .4, L2: .95, nguong: .26, co: 9 }), bung: 0 }), S => makeChim(S, { loai: 'phung', tone: HV.may() })], [{ act: 'dung', map: ['dung', 'dung', 'dung', 'dung', 'dau'] }, 'di'], 1.7, { ho: { az: .5, el: .4, map: ['dung', 'dung', 'dung', 'dung', 'dau'] } }) };
