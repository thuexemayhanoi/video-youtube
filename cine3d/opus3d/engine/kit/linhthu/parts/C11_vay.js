// C11 · Vảy
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { than, cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { makeCa, makeVay, makeMai, makeRua } from '../body/B4_thuy_quai.js';
// Vảy: bề mặt (tham số vayDa cho nhà máy thân) và hàng vảy dựng/gai dọc lưng (vayLung)
export const vayDa = (o = {}) => ({ det: 'scale', ds: o.co ? 1 / o.co : 3.2, bump: o.noi ?? .004, da: .3, rough: o.bong ? .3 : .5, metal: o.kimLoai || 0, rim: 1.3 });
export function vayLung(S, h, o = {}) { const n = o.n || 14, z0 = o.z0 ?? .5, z1 = o.z1 ?? -.55, G = new THREE.BufferGeometry(), w = 1, P = [-.07, 0, .5, .07, 0, .5, 0, .12, .2, -.09, 0, -.3, .09, 0, -.3, 0, .9, -.55], I = [0, 1, 2, 0, 2, 3, 3, 2, 5, 1, 4, 2, 2, 4, 5, 3, 5, 4]; G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); const g2 = G.toNonIndexed(); g2.computeVertexNormals(); const m = mat(S, o.L ?? LL(h, 1.6), { rough: .4, side: THREE.DoubleSide, det: 'hide', ds: 3 }), A = [], vao = than(h); h.root.updateMatrixWorld(true); for (let i = 0; i < n; i++) { const u = i / (n - 1), z = z0 + (z1 - z0) * u; for (const x of o.hang === 3 ? [0, .09, -.09] : [0]) { const a = dinh(h, [x, 4, z], [0, -1, 0], { vao }); if (!a) continue; const me = new THREE.Mesh(g2, m), s = (o.s || .16) * (.55 + .6 * Math.sin(Math.PI * (.12 + u * .8))) * (x ? .6 : 1); a.rotation.set(0, 0, 0); a.quaternion.copy(a.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); me.scale.set(s, s, s * .75); me.position.y = -.012; me.castShadow = true; a.add(me); A.push(a); } } return A; }
export const asset = { id: 'C11', ten: 'Vảy', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'lan', L: .45, ...vayDa() }); vayLung(S, h, { n: 16 }); return h; }, S => { const h = makeQuad(S, { loai: 'ngua', L: .8, ...vayDa({ co: .4 }) }); vayLung(S, h, { n: 14, s: .1, z0: .3 }); return h; }, S => { const h = makeRua(S, { L: .35, det: 'scale' }); return h; }], ['dung', 'di', { act: 'gam', map: ['gam', 'gam', 'dung'] }], 1.8) };
