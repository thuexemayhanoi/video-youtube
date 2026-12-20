// Bộ công cụ dùng chung cho tài sản kênh kinh dị (procedural three.js, CPU/SwiftShader, không API trả phí).
// Mọi module danh mục (nv.js, bc.js, ...) export ASSETS = { ID: { name, build(K, opts) } }.
// build trả về { object: THREE.Object3D, update?(t), view?: {pos,aim,fov}, env?: 'studio'|'night'|'fog'|'none', times?: [s...] }.
import * as THREE from 'three';
import { LOOKS, makeMat, segs, addOutline } from '../../engine/looks.js';
import { rng, clamp, lerp, noise1 } from '../../engine/util.js';

// "doc" = phong cách tài liệu bí ẩn: nền stylized của Cine3D, giảm bão hoà, tương phản cao, letterbox nhẹ.
export const LOOK = { ...LOOKS.stylized, id: 'stylized', exposure: .95,
  post: { ...LOOKS.stylized.post, grade: { contrast: .18, sat: .72, warm: -.05, lift: [.004, .006, .012], vignette: .5, grain: .03, letterbox: .12, ca: .4 } } };

export const mat = (kind, color, o) => makeMat(LOOK, kind, color, o);
export const seg = n => segs(LOOK, n);
export function mesh(geo, material, { shadow = true } = {}) { const m = new THREE.Mesh(geo, material); m.castShadow = shadow; m.receiveShadow = true; return m; }
export function box(w, h, d, material, x = 0, y = 0, z = 0) { const m = mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); return m; }
export function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, n = 16) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg(n)), material); m.position.set(x, y, z); return m; }
export function sph(r, material, x = 0, y = 0, z = 0, n = 20) { const m = mesh(new THREE.SphereGeometry(r, seg(n), seg(Math.ceil(n * .7))), material); m.position.set(x, y, z); return m; }
export function group(...kids) { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; }

// texture vẽ bằng canvas (chữ viết tay, giấy cũ, gỗ, đá...), có cache
const TC = {};
export function canvasTex(key, w, h, draw, { repeat = 1, srgb = true } = {}) {
  if (TC[key]) return TC[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (TC[key] = t);
}

// nạp tài sản khác theo ID (vd: HC dùng nhân vật NV, TP mặc lên người mẫu)
const MOD = { NV: 'nv', BC: 'bc', TP: 'tp', DC: 'dc', PT: 'pt', HC: 'hc', FX: 'fx', DH: 'dh' };
export async function moduleOf(id) { const m = MOD[id.slice(0, 2)]; if (!m) throw new Error('không có module cho ' + id); return import(`../${m}.js`); }
export async function get(id, opts = {}) { const M = await moduleOf(id); const A = M.ASSETS[id]; if (!A) throw new Error('chưa có tài sản ' + id); return await A.build(K, opts); }

export const K = { THREE, LOOK, mat, seg, mesh, box, cyl, sph, group, canvasTex, rng, clamp, lerp, noise1, addOutline, get };
export default K;
