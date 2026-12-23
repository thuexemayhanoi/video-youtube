// B6 · Người và nửa người: người đầu thú (makeNguoi + dauThu), bộ xương và quỷ (makeBiped)
import { makeNguoi } from '../people/nguoi.js';
import { makeBiped } from '../core/biped.js';
import { dan } from '../core/lt.js';
import { SUNG, sungMat, sung } from '../core/horn.js';
import * as THREE from 'three';
export const makeDauThu = (S, kind, o = {}) => makeNguoi(S, { dang: 'lucluong', do: 'tuong', mu: null, ...o, dauThu: { kind, L: .45, det: 'fur', ...(o.dauThu || {}) } });
export const makeXuong = (S, o = {}) => makeBiped(S, { kieu: 'xuong', L: .85, ...o });
export const makeQuy = (S, o = {}) => { const q = makeBiped(S, { kieu: 'quy', L: .3, det: 'hide', ds: 2.2, dai: 1, rim: 1.2, ...o, head: { det: 'hide', L: .3, iris: 1, eyeE: 1.4, fang: 1.6, earL: 1.5, ...(o.head || {}) } }); if (o.sung !== 0) for (const x of [1, -1]) { const m = new THREE.Mesh(SUNG.trau({ l: .2, r: .024, side: x }), sungMat(S)); m.castShadow = true; const h = q.head.at.sung; m.position.set(x * h[0], h[1], h[2]); q.head.g.add(m); } return q; };
export const asset = { id: 'B6', ten: 'Người và nửa người', build(S) { const M = { dung: ['dung', 'dung', 'dung', 'dung'], di: ['di', 'di', 'di', 'di'], noi: ['noi', 'noi', 'vay', 'voi'], danh: ['danh', 'danh', 'danh', 'danh'], gam: ['gam', 'gam', 'gam', 'gam'] }, d = dan(S, [S2 => makeDauThu(S2, 'ngua', { c: { ao: '#555', da: '#888' } }), S2 => makeDauThu(S2, 'trau'), S2 => makeXuong(S2), S2 => makeQuy(S2)], ['dung', 'di', 'noi', 'danh', 'gam'], 1.15, { still: 'dung', ho: { act: 'gam', el: .12, az: .2 }, quay: .3 }), p0 = d.pose; d.pose = (a, t, v = {}) => p0(a, t, { ...v, map: M[a] }); return d; } };
