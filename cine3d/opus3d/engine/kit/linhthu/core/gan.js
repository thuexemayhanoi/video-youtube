// Dụng cụ gắn bộ phận lên mọi dạng thân: dinh() bắn tia tìm mặt da, tamDinh() gắn vật theo pháp tuyến, noiCo() chọn xương gần nhất.
import * as THREE from 'three';
import { V, grp } from './rig.js';
const R = new THREE.Raycaster();
export const cd = h => h.spec?.hs || 1;   // cỡ đầu
export const LL = (h, k = 1) => Math.min(1, (h.spec?.L ?? .6) * k);
export const than = h => { const L = []; h.root.traverse(m => { if (m.isMesh && m.visible && !m.userData.fx && !m.isInstancedMesh) L.push(m); }); return L; };
export function xuong(h, p) { let b = h.root, d = 1e9; const v = V(), L = h.B ? Object.values(h.B) : h.J ? [h.J.chest, h.J.hips, h.J.head] : [h.body?.isObject3D ? h.body : h.neo.lung?.parent || h.root]; for (const o of L) { o.getWorldPosition(v); const q = v.distanceTo(p); if (q < d) { d = q; b = o; } } return b; }
// từ điểm from (tọa độ thế giới lúc nghỉ) bắn theo dir; trả nhóm gắn vào xương, +z theo pháp tuyến
export function dinh(h, from, dir, o = {}) { h.root.updateMatrixWorld(true); R.set(V(...from), V(...dir).normalize()); R.far = o.xa || 9; const H = R.intersectObjects(o.vao || than(h), false).filter(i => i.face); if (!H.length) return null; const i = H[0], n = i.face.normal.clone(); if (!i.object.isSkinnedMesh) n.transformDirection(i.object.matrixWorld); if (n.dot(R.ray.direction) > 0) n.negate(); const par = o.vaoXuong || xuong(h, i.point), g = grp(), M = new THREE.Matrix4().lookAt(n, V(), V(0, 1, 0)); M.setPosition(i.point); M.premultiply(par.matrixWorld.clone().invert()); M.decompose(g.position, g.quaternion, g.scale); if (h.root.scale.x) g.scale.setScalar(1 / (par.getWorldScale(V()).x || 1) * h.root.scale.x); par.add(g); return g; }
export const cap = f => [f(1), f(-1)];   // hai bên
export const tim = (h, ...k) => { for (const x of k) if (h.at(x)) return h.at(x); return h.root; };
