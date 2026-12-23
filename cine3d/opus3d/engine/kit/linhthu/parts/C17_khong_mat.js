// C17 · Không mặt
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeNguoi } from '../people/nguoi.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { blob } from '../core/sdf.js';
// Không mặt: người giữ tóc, mặt trơn nhẵn (hoặc vải quấn: quan 1); thú: đầu bịt trơn không mắt mũi miệng
export function khongMat(S, h, o = {}) { const L = o.L ?? .85; if (h.H) { for (const c of h.H.children) c.traverse(m => { if (m.isMesh && !m.userData.toc) m.userData.an = 1; }); const g = grp({ parent: h.H.parent, p: o.p || [0, .115, .012] }); for (const c of [...h.H.children]) if (!o.giu?.includes(c)) c.visible = !!o.giuToc && !!c.userData.toc; blob(S, [{ a: [0, .035, -.005], r: [.092, .11, .105] }, { a: [0, -.05, .012], r: [.066, .07, .075] }], mat(S, L, { det: o.quan ? 'cloth' : 'skin', ds: 6, vc: 1, bump: .0012, rough: .6 }), { cell: .012, k: .05, tone: () => 1, parent: g }); if (o.quan) for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.098 - Math.abs(i - 3.4) * .006, .007, 6, 26), mat(S, L * .85, { det: 'cloth', ds: 6 })); t.scale.set(1, 1.1, .9); t.position.set(0, -.07 + i * .032, 0); t.rotation.set(Math.PI / 2 + (i % 2 ? .16 : -.12), .1 * (i % 3 - 1), 0); t.castShadow = true; g.add(t); } return g; }
  h.head.g.visible = false; const s = cd(h), g = grp({ parent: h.B.dau, s }); blob(S, [{ a: [0, .03, .06], r: [.12, .12, .16] }, { a: [0, -.02, -.1], b: [0, .02, .03], r: .11, r2: .1 }], h.mat, { cell: .014, k: .05, tone: () => LL(h), parent: g }); return g; }
export const asset = { id: 'C17', ten: 'Không mặt', build: S => dan(S, [S => { const h = makeNguoi(S, { do: 'hannu', fem: 1 }); khongMat(S, h); return h; }, S => { const h = makeNguoi(S, { do: 'aotoi' }); khongMat(S, h, { quan: 1, L: .7 }); return h; }, S => { const h = makeQuad(S, { loai: 'soi', L: .7 }); khongMat(S, h); return h; }], ['dung', 'di', { act: 'gam', nhan: 'giơ tay' }], 1.4) };
