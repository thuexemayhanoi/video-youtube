// Dụng cụ xương chung: khớp nối tính tay (FK/IK) trong hệ toạ độ gốc của thân, không phụ thuộc matrixWorld nên dựng khung nào cũng ra một kết quả.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler();
export const qe = (x = 0, y = 0, z = 0, o = 'YXZ') => Q().setFromEuler(E.set(x, y, z, o));
const M4 = new THREE.Matrix4(), X = V(), Y = V(), Z = V();
// hướng nhìn: quay sao cho trục −y (xương thõng xuống) trỏ theo d, mặt trước giữ gần +z
export function aim(d, fwd, rest, out = Q()) {   // rest: hướng nghỉ; giữ mặt phẳng dọc: quay quanh trục vuông góc
  const b = basis(rest, fwd), a = basis(d, fwd); return out.copy(a).multiply(b.invert());
}
function basis(d, f) { Y.copy(d).normalize(); X.crossVectors(Y, f); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); M4.makeBasis(X, Y, Z); return Q().setFromRotationMatrix(M4); }
// hai khúc: a gốc, t đích, l1, l2, hướng gập bend → điểm khớp giữa + đích thật
export function ik2(a, t, l1, l2, bend) { const d = V().subVectors(t, a); let L = d.length(); const mx = (l1 + l2) * .9995, mn = Math.abs(l1 - l2) * 1.02 + 1e-4; const cl = Math.max(mn, Math.min(mx, L)); d.multiplyScalar(1 / (L || 1)); const e = V().copy(a).addScaledVector(d, cl), c = (l1 * l1 + cl * cl - l2 * l2) / (2 * l1 * cl), s = Math.sqrt(Math.max(0, 1 - c * c)); const b = V().copy(bend).addScaledVector(d, -bend.dot(d)); if (b.lengthSq() < 1e-8) b.set(0, 0, 1); b.normalize(); return { k: V().copy(a).addScaledVector(d, c * l1).addScaledVector(b, s * l1), e }; }
// toạ độ gốc của các xương: fk(B, tên cha) lưu q, p
export class FK { constructor(B, bones) { this.B = B; this.bones = bones; this.w = {}; } run(n) { const u = this.bones[n].up, b = this.B[n], w = this.w[n] ||= { p: V(), q: Q() }; if (!u) { w.p.copy(b.position); w.q.copy(b.quaternion); } else { const W = this.w[u]; w.p.copy(b.position).applyQuaternion(W.q).add(W.p); w.q.copy(W.q).multiply(b.quaternion); } return w; }
  setQ(n, q) { const u = this.bones[n].up; this.B[n].quaternion.copy(u ? Q().copy(this.w[u].q).invert().multiply(q) : q); return this.run(n); } }
export const grp = (o = {}) => { const g = new THREE.Group(); if (o.p) g.position.set(...o.p); if (o.r) g.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? g.scale.set(...o.s) : g.scale.setScalar(o.s); if (o.parent) o.parent.add(g); return g; };
export const mix = (a, b, k) => a + (b - a) * k;
// trộn hai tư thế (số, mảng, đối tượng lồng nhau)
export function blend(a, b, k) { if (a == null) a = zero(b); if (b == null) b = zero(a); if (typeof a === 'number' || typeof b === 'number') return a + (b - a) * k; if (Array.isArray(a) || Array.isArray(b)) return Array.from({ length: Math.max(a.length || 0, b.length || 0) }, (_, i) => blend(a[i] ?? 0, b[i] ?? 0, k)); if (typeof a === 'object') { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = blend(a[n], b[n], k); return o; } return k < .5 ? a : b; }
const zero = v => typeof v === 'number' ? 0 : Array.isArray(v) ? v.map(zero) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, zero(x)])) : 0;
// chuyển mượt a→b theo x (a > b thì giảm dần)
export const ss = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
