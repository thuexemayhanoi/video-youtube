// Lông xù thật: phủ nhiều lớp vỏ mỏng quanh lưới gốc (dùng chung đỉnh và xương), mỗi lớp chỉ giữ lại các sợi còn cao hơn lớp đó.
// phuLong(S, mesh, { lo(x,y,z,n) → [chải x,y,z, dài] , n lớp, ds, goc: độ tối chân lông, rim, tam: 1 = trải phẳng theo rest (đuôi) }) → { mesh, lo }
import * as THREE from 'three';
import { mat } from './detail.js';
import { mulberry } from '../../../util.js';
let TEX = null;
function texSoi() {   // r: chiều cao sợi, g: sắc độ từng sợi, b: búi lông lớn
  if (TEX) return TEX; const N = 256, K = 52, R = mulberry(77), P = Array.from({ length: K * K }, () => [R(), R(), .45 + .55 * Math.sqrt(R()), R()]), F = 9, G = Array.from({ length: F * F }, () => R()), d = new Uint8Array(N * N * 4), sm = x => x * x * (3 - 2 * x);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N * K, y = j / N * K, a = Math.floor(x), b = Math.floor(y); let h = 0, g = .5; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = P[((b + q + K) % K) * K + (a + p + K) % K], D = Math.hypot(a + p + c[0] - x, b + q + c[1] - y) / .9, v = c[2] * Math.max(0, 1 - D * D); if (v > h) { h = v; g = c[3]; } } const u = i / N * F, v = j / N * F, U = Math.floor(u), W = Math.floor(v), f = sm(u - U), e = sm(v - W), A = (p, q) => G[(q % F) * F + p % F], bu = (A(U, W) * (1 - f) + A(U + 1, W) * f) * (1 - e) + (A(U, W + 1) * (1 - f) + A(U + 1, W + 1) * f) * e, k = (j * N + i) * 4; d[k] = h * 255; d[k + 1] = g * 255; d[k + 2] = bu * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return TEX = t;
}
const thuTu = n => { const A = []; for (let i = 0; i < 64 && A.length < n; i++) { let v = 0, f = .5, k = i; while (k) { v += f * (k & 1); k >>= 1; f /= 2; } const s = Math.round((1 - v) * n) || n; if (!A.includes(s)) A.push(s); } for (let s = 1; s <= n; s++) if (!A.includes(s)) A.push(s); return A.map(s => s / n); };   // lớp ngoài trước, vẽ ít lớp vẫn phủ đều
const _c = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function phuLong(S, mesh, o = {}) {
  const src = mesh.geometry, n = o.n || 28, g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); const c = src.attributes.position.count, lo = new Float32Array(c * 4), p = src.attributes.position.array, q = src.attributes.normal.array;
  if (o.lo) for (let i = 0; i < c; i++) lo.set(o.lo(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]]), i * 4);
  g.setAttribute('lo', new THREE.BufferAttribute(lo, 4)); g.setAttribute('sh', new THREE.InstancedBufferAttribute(new Float32Array(thuTu(n)), 1)); g.instanceCount = n;
  const ds = o.ds || 4.6, uv = o.tam ? `vec3 d = texture2D(uSoi, vec2(vR.x * ${(o.dx || 7.958).toFixed(3)}, vR.z * ${ds.toFixed(3)})).rgb;` : `vec3 w = pow(abs(vRN), vec3(6.)); w /= w.x + w.y + w.z + 1e-4; vec3 q = vR * ${ds.toFixed(3)}; vec3 d = texture2D(uSoi, q.zy).rgb * w.x + texture2D(uSoi, q.zx).rgb * w.y + texture2D(uSoi, q.xy).rgb * w.z;`;
  const m = mat(S, 1, { nhanh: 1, rough: .95, vc: 1, rest: o.tam, rim: o.rim ?? .8, long: 1, uniforms: { uSoi: { value: texSoi() } }, vdecl: 'attribute vec4 lo; attribute float sh; varying float vSh, vDai;', decl: 'varying float vSh, vDai; uniform sampler2D uSoi;',
    vert: ' { vec3 c = lo.xyz - normal * dot(lo.xyz, normal); vec3 r3 = vR * 31.; vec3 lech = vec3(sin(r3.y * 1.3 + 2. * sin(r3.z)), sin(r3.z * 1.1 + 2. * sin(r3.x * .9)), sin(r3.x * 1.2 + 2. * sin(r3.y))) * .3; float b = sin(uT * 1.7 + position.z * 5. + position.y * 3.) * .06; float dl = lo.w * (.86 + .3 * sin(r3.x * .7 + r3.y * .9 + 1.7 * sin(r3.z * .6))); transformed += (normal * (1. - .4 * sh) + (c + lech + vec3(b, 0., b)) * sh * .8) * dl * sh; vSh = sh; vDai = lo.w; }',
    frag: ` { if (vDai < .0015) discard; ${uv} if (d.r * (.68 + .5 * d.b) < vSh) discard; diffuseColor.rgb *= mix(${(o.goc ?? .45).toFixed(2)}, 1.12, pow(vSh, .6)) * (.74 + .5 * d.g) * (.9 + .2 * d.b); }` });
  const me = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m); if (mesh.isSkinnedMesh) me.bind(mesh.skeleton, mesh.bindMatrix); me.position.copy(mesh.position); me.quaternion.copy(mesh.quaternion); me.scale.copy(mesh.scale); me.castShadow = false; me.receiveShadow = true; me.frustumCulled = false; me.userData.long = 1;
  me.onBeforeRender = (r, s, cam) => { const h = r.getDrawingBufferSize?.(_s)?.y || 1080, L = (o.dai || .05) * me.matrixWorld.getMaxScaleOnAxis() * h / (2 * Math.max(.05, _c.setFromMatrixPosition(me.matrixWorld).distanceTo(_p.setFromMatrixPosition(cam.matrixWorld))) * Math.tan((cam.fov || 35) * Math.PI / 360)); g.instanceCount = Math.max(5, Math.min(n, Math.ceil(L * .45))); };   // xa: ít lớp cho nhanh
  mesh.parent?.add(me); return { mesh: me, lo };
}
