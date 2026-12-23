// C13 · Mặt người trên thân thú
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeLong } from '../body/B1_than_dai.js';
import { makeChim, makeQuat } from '../body/B3_chim.js';
import { makeFolk } from '../../folk.js';
// Đầu người thật (dựng từ makeFolk: tóc, mũ, râu, biểu cảm, khẩu hình) ghép lên cổ thú. nguoi: thông số nhân vật; s cỡ
export function matNguoi(S, h, o = {}) { const a = makeFolk(S, { mat: 'thuong', toc: 'xoa', ...(o.nguoi || {}) }), hd = a.J.head, dich = h.B?.dau || h.hd || h.dauAt || h.head?.g || tim(h, 'co'); if (h.head) h.head.g.visible = false; const g = grp({ parent: dich, p: o.p || [0, 0, 0], r: o.r, s: o.s || 1.25 }), w = grp({ parent: g }); w.add(hd); const p0 = hd.position.clone(); w.position.copy(p0).negate(); h.mat13 = a; h.ticks.push((t, p) => { const f = p?.f || {}; a.pose({ head: [0, 0, 0] }); a.face({ ...f, open: f.open ?? f.talk ?? 0, blink: f.blink || 0 }); w.position.copy(hd.position).negate(); }); return a; }
export const asset = { id: 'C13', ten: 'Mặt người trên thân thú', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ho', L: .7, neck: [1.05, .66] }); matNguoi(S, h, { nguoi: { fem: 1, toc: 'bui', mat: 'traixoan' } }); return h; }, S => { const h = makeLong(S, { loai: 'ran', L: .4, len: 8, r: .24, cot: 0 }); matNguoi(S, h, { s: 1.7, p: [0, .1, .05], nguoi: { toc: 'buigay', mat: 'dai', rau: 'dai' } }); return h; }, S => { const h = makeChim(S, { loai: 'hac', L: .85 }); matNguoi(S, h, { s: .8, nguoi: { fem: 1, toc: 'bui' } }); return h; }], [{ act: 'dung', map: ['dung', 'cuon', 'dau'] }, 'di', { act: 'gam', t: 1 }], 2, { ho: { map: ['dung', 'cuon', 'dau'] } }) };
