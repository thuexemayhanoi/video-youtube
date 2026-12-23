// A11 · Góc máy đặc biệt, thuần theo t. Chủ thể p = { head: Vector3, x, y, z, yaw, size (cao), hr (bán kính đầu) }; u = 0..1 trong khung hình.
//   mat  cận mắt (tiêu cự dài, đẩy chậm) · thap góc thấp sát đất ngước lên · bam bám sau lưng / bên hông · nuoc máy trồi xuyên mặt nước · cau cẩu từ thấp lên cao toàn cảnh
// MAY[tên](p, u, { t, mat: cao độ mặt nước, az, k, doc: 9:16 }) → { pos, target, fov, aper }
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, wob = (t, s) => Math.sin(t * .9 + s) * .6 + Math.sin(t * 1.7 + s * 2.3) * .4;
const dirY = a => V(Math.sin(a), 0, Math.cos(a)), out = (pos, target, fov, o = {}) => ({ pos: pos.toArray(), target: target.toArray(), fov, aper: 0, focus: pos.distanceTo(target), ...o });
export const MAY = {
  mat(p, u, o = {}) { const r = p.hr || p.size * .09, a = p.yaw + (o.az ?? .32), d = r * (11 - 2.6 * sm(u)) * (o.doc ? 1.5 : 1) * (o.k || 1), tg = p.head.clone().addScaledVector(dirY(p.yaw), r * .8); tg.y += r * .12; const pos = tg.clone().addScaledVector(dirY(a), d); pos.y += r * .25; return out(pos, tg, 15); },
  thap(p, u, o = {}) { const s = p.size, a = p.yaw + (o.az ?? .5) + .12 * (u - .5), d = s * (1.55 - .2 * sm(u)) * (o.doc ? 1.35 : 1) * (o.k || 1), pos = V(p.x, p.y, p.z).addScaledVector(dirY(a), d); pos.y = p.y + Math.max(.06, s * .07); return out(pos, V(p.x, p.y + s * .62, p.z), 48); },
  bam(p, u, o = {}) { const s = p.size, t = o.t || 0, a = p.yaw + Math.PI + (o.az ?? .42), pos = V(p.x, p.y, p.z).addScaledVector(dirY(a), s * 2.3 * (o.k || 1)); pos.y = p.y + s * .95 + wob(t, 2) * s * .012; pos.x += wob(t, 5) * s * .012; const tg = V(p.x, p.y + s * .62, p.z).addScaledVector(dirY(p.yaw), s * 1.1); return out(pos, tg, 38); },
  nuoc(p, u, o = {}) { const s = p.size, w = o.mat ?? 0, a = p.yaw + (o.az ?? .35), k = sm((u - .15) / .7), pos = V(p.x, 0, p.z).addScaledVector(dirY(a), s * (2.4 - .3 * k) * (o.k || 1)); pos.y = w + s * (-.42 + .95 * k); return out(pos, V(p.x, w + s * (-.05 + .5 * k), p.z), 42); },
  cau(p, u, o = {}) { const s = p.size, k = sm(u), a = p.yaw + (o.az ?? .5) + .5 * k, d = s * (1.7 + 4.2 * k) * (o.k || 1), el = .1 + .62 * k, tg = V(p.x, p.y + s * (.6 - .25 * k), p.z); return out(tg.clone().addScaledVector(dirY(a), d * Math.cos(el)).add(V(0, d * Math.sin(el), 0)), tg, 36); },
};
export const TEN_MAY = Object.keys(MAY);
// 9:16 cắt từ cảnh ngang: khung nhiều người thành một người đang nói / nhân vật đầu tiên; toàn cảnh lùi thêm
export const DOC = { two: 'ms', group: 'ms', ots: 'mcu', track: 'full', ms: 'mcu' };
