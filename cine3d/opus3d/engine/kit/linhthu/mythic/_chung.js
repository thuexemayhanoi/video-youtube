// Chung cho nhóm E: động tác người, cầm đồ, sừng, hào quang. Tạo hình riêng của kênh.
import * as THREE from 'three';
export { con, ss } from '../creatures/con.js';
import { ss } from '../core/rig.js';
export { mat, TIME } from '../core/detail.js'; export { grp } from '../core/rig.js'; export { cam, suong } from '../core/phu.js'; export { hat, lua } from '../core/lua.js';
export { DO, MU, TOC, surf, headPt, hairShell, fab, xam, nep, VAN, mayRam, mayRu, taiPhat, seo } from '../people/bo.js';
export * as PK from '../people/costumes/phukien.js'; export * as L from '../props/_lam.js';
import { NACT, noiMieng } from '../people/nguoi.js'; import { AP, ADULT_FACES } from '../../adult.js';
import { mat } from '../core/detail.js'; import { grp } from '../core/rig.js';
export { THREE, NACT, noiMieng, ADULT_FACES };
const S1 = Math.sin, mg = AP.merge;
export const dung = t => NACT.dung(t), di = t => NACT.di(t), nhip = (a, b, c, d, T) => t => { const x = t % T; return ss(a, b, x) * (1 - ss(c, d, x)); };
export const NG = { gian: { brow: -1, raise: -.35, lid: .2, smile: -.7, open: .15 }, vui: { brow: .1, raise: .25, lid: .35, smile: 1, open: .2 }, buon: { brow: .75, raise: .15, lid: .5, smile: -.6, lookY: -.6 }, so: { brow: .8, raise: .8, lid: -.15, smile: -.4, open: .4 }, hien: { brow: .15, raise: .1, lid: .4, smile: .45 }, nghiem: { brow: -.45, raise: -.1, lid: .3, smile: -.3 }, nham: { blink: 1, smile: .15 } };
// thế tay dùng nhiều (hệ ngực: x phải âm, y cao, z trước)
export const A = {
  truong: (x = -.34, y = .1, z = .24) => ({ ikR: [x, y, z], curlR: 1, thumbR: .8 }),                       // cầm gậy/trượng dựng bên phải
  vai: t => { const k = nhip(.1, .8, 1.7, 2.4, 2.8)(t); return { ...mg(dung(t), AP.clasp), spine: [.42 * k, 0, 0], head: [.22 * k, 0, 0], f: NG.hien }; },
  chap: t => ({ ...dung(t), ikR: [-.018, .06, .22], ikL: [.018, .06, .22], wrR: [-.9, 0, .1], wrL: [-.9, 0, -.1], curlL: 0, curlR: 0, head: [.12, 0, 0], f: { ...NG.nham, open: .2 + .2 * S1(t * 9) } }),
  chi: t => ({ ...dung(t), ikR: [-.16, .2 + .01 * S1(t * 3), .56], curlR: .7, thumbR: .4, spine: [.06, .15, 0], f: { ...NG.gian, open: noiMieng(t) } }),
  noi: t => ({ ...NACT.noi(t) }),
  ngua: t => ({ ...dung(t), head: [-.3 + .03 * S1(t), .15 * S1(t * .5), 0], shL: [.1, 0, .12] }),
  gianDu: t => { const k = ss(0, .3, t); return { ...dung(t), shL: [.6 * k, 0, .2 + .9 * k], elL: [.4 + .9 * k], curlL: .9, spine: [-.12 * k, 0, 0], head: [-.15 * k, .03 * S1(t * 22), 0], f: { ...NG.gian, open: .3 + .4 * k } }; },
  vung: t => { const c = t % 1.6, a = ss(0, .45, c), b = ss(.45, .62, c), k = a * (1 - ss(1, 1.6, c)); return { ...dung(t), ikR: [-.24 + .16 * b, .18 + .5 * (a - b) * 1 + .05 * b, .2 + .3 * b], curlR: 1, thumbR: .8, shL: [.4 * k, 0, .5 * k], elL: [.6], spine: [-.18 * (a - b) + .3 * b * k, -.4 * (a - b) + .35 * b * k, 0], stepL: [.2 * k, 0, 0], stepR: [-.18 * k, 0, 0], rootY: -.05 * k, vat: [-.9 * (a - b) + 1.35 * b * k, 0, -.3 * k], f: NG.gian }; },
  ngoi: t => mg(AP.seatRest, { head: [.03 * S1(t * .6), .1 * S1(t * .5), 0] }),
  khoc: t => ({ ...dung(t), ikR: [-.02, .27, .15], curlR: .3, head: [.35, 0, .05], chest: [.1 + .02 * S1(t * 8), 0, 0], f: { ...NG.buon, blink: .8 } }),
  dang: t => ({ ...dung(t), shL: [.5, 0, 1.2 + .06 * S1(t * 1.4)], shR: [.5, 0, 1.2 + .06 * S1(t * 1.4)], elL: [.4], elR: [.4], curlL: .1, curlR: .1, head: [-.2, 0, 0] }),
};
// sừng: ống cong thuôn nhọn, có nhánh; pts trong hệ đầu H (tâm đầu, x phải dương; tự nhân đôi)
export function sung(S, H, P, r0, { L = .7, nhanh = [], k = 1 } = {}) { const m = mat(S, L, { rough: .4, rim: 1.2 }), mk = (Q, r) => { const c = new THREE.CatmullRomCurve3(Q), g = new THREE.TubeGeometry(c, 18, r, 8), p = g.attributes.position, n = 18; for (let i = 0; i <= n; i++) { const o = c.getPoint(i / n), f = Math.max(.08, 1 - (i / n) ** 1.3 * .92) * (1 + .05 * Math.sin(i * 2.4)); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * f, o.y + (p.getY(q) - o.y) * f, o.z + (p.getZ(q) - o.z) * f); } } g.computeVertexNormals(); return g; }; for (const s of [1, -1]) for (const [Q, r] of [[P, r0], ...nhanh]) { const e = new THREE.Mesh(mk(Q.map(v => new THREE.Vector3(v[0] * s * k, v[1] * k, v[2] * k)), r), m); e.castShadow = true; H.add(e); } }
// mảng vảy bám mặt/cổ: các vảy nhỏ xếp lớp theo toạ độ đầu đơn vị
export function vayMat(S, h, surf, o, D, { L = .5, r = .0085 } = {}) { const n = D.length * 2, im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), mat(S, L, { rough: .25, metal: .3, rim: 1.4 }), n), T = new THREE.Object3D(); let i = 0; for (const s of [1, -1]) for (const [x, y, k = 1] of D) { const p = surf(o, x * s, y); T.position.set(p[0], p[1], p[2]); T.rotation.set(.35, s * x * 1.3, 0); T.scale.set(r * k, r * k * 1.15, r * k * .4); T.updateMatrix(); im.setMatrixAt(i++, T.matrix); } im.castShadow = true; h.add(im); return im; }
// hào quang đĩa mảnh sau đầu
export function haoQuang(S, h, { r = .3, L = 1, y = .16, z = -.12, tia = 0, op = .5 } = {}) { const g = grp({ parent: h.J.head, p: [0, y, z] }), m = mat(S, L, { flat: 1, opacity: op, dw: true, side: THREE.DoubleSide }); g.add(new THREE.Mesh(new THREE.RingGeometry(r * .93, r, 64), m)); g.add(new THREE.Mesh(new THREE.CircleGeometry(r * .93, 48), mat(S, L, { flat: 1, opacity: op * .28, dw: true, side: THREE.DoubleSide }))); for (let i = 0; i < tia; i++) { const a = i / tia * 6.283, t = new THREE.Mesh(new THREE.PlaneGeometry(.006, r * (i % 2 ? .3 : .55)), m); t.position.set(Math.sin(a) * r * 1.22, Math.cos(a) * r * 1.22, 0); t.rotation.z = -a; g.add(t); } g.traverse(x => { x.userData.fx = 1; }); return g; }
export const VC = (h, sp) => h;
// ô cận mặt khi nói (thêm vào anims); y = tầm mắt
export const canMat = (y = 1.62, r = .25, act = 'noi') => ({ act, t: .55, nhan: 'nói', az: .35, el: .03, fov: 22, frame: { c: [0, y, .03], r } });
export const G3 = (az0 = .6, still = 'dung', t = .6) => [{ az: az0, el: .1, act: still, t }, { az: 0, el: .05, act: still, t }, { az: Math.PI, el: .1, act: still, t }];
export const IMP = 1;
