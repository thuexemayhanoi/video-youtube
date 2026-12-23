// Nhà máy hình học theo preset: số phân đoạn theo P.detail; low-poly → cắt mặt + nhiễu đỉnh; đất sét → nặn lồi lõm.
// mk() tạo Mesh, gắn bóng đổ và (với cel) viền mực.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { noise3 } from './util.js';

export function makeGeo(P) {
  const d = P.detail ?? 1, S = P.shading, cache = new Map();
  const n = (v, min = 3) => Math.max(min, Math.round(v * d));
  // dịch đỉnh theo nhiễu vị trí (đỉnh trùng vị trí → dịch giống nhau → không nứt đường nối)
  function displace(g, amt, freq, seed = 0, alongNormal = true) {
    const p = g.attributes.position, nrm = g.attributes.normal; if (!nrm) g.computeVertexNormals();
    const N = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = (noise3(v.x * freq + seed, v.y * freq, v.z * freq) - .5) * 2 * amt;
      if (alongNormal) { p.setXYZ(i, v.x + N.getX(i) * k, v.y + N.getY(i) * k, v.z + N.getZ(i) * k); }
      else p.setXYZ(i, v.x + (noise3(v.x * freq, v.y * freq + 3, v.z * freq) - .5) * amt, v.y + k * .5, v.z + (noise3(v.x * freq + 7, v.y * freq, v.z * freq) - .5) * amt);
    }
    p.needsUpdate = true;
  }
  function finish(g, o = {}, size = 1) {
    if (S === 'clay' && !o.smooth) {
      if (!g.index) g = mergeVertices(g);
      g.computeVertexNormals(); displace(g, (o.lump ?? .045) * size, 2.2 / size, o.seed ?? 0); g.computeVertexNormals();
    } else if (S === 'flat') {
      if (o.jit) { if (!g.index) g = mergeVertices(g); g.computeVertexNormals(); displace(g, o.jit * size, 3 / size, o.seed ?? 0, false); }
      g = g.toNonIndexed(); g.computeVertexNormals();
    }
    return g;
  }
  const c = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };
  const G = {
    sphere: (r = 1, w = 28, h = 18, o = {}) => c(`s${r},${w},${h},${JSON.stringify(o)}`, () => finish(
      S === 'flat' && !o.uv ? new THREE.IcosahedronGeometry(r, o.ico ?? 1) : new THREE.SphereGeometry(r, P.lite ? n(Math.min(w, r > 1 ? 40 : r < .03 ? 10 : 34), 6) : n(w, 6), P.lite ? n(Math.min(h, r > 1 ? 28 : r < .03 ? 7 : 24), 4) : n(h, 4), o.phiStart, o.phiLength, o.thetaStart, o.thetaLength), o, r)),
    capsule: (r = .1, len = .3, o = {}) => c(`c${r},${len},${JSON.stringify(o)}`, () => finish(new THREE.CapsuleGeometry(r, len, P.lite ? n(r < .022 ? 2 : r < .05 ? 3 : 5, 2) : n(6, 2), P.lite ? n(r < .022 ? 7 : r < .05 ? 9 : 14, 5) : n(16, 5)), o, r)),
    cyl: (rt = .1, rb = .1, h = 1, rs = 20, o = {}) => c(`y${rt},${rb},${h},${rs},${JSON.stringify(o)}`, () => finish(new THREE.CylinderGeometry(rt, rb, h, n(rs, 5), o.hs ?? 1, o.open ?? false), o, Math.max(rt, rb))),
    cone: (r = .5, h = 1, rs = 20, o = {}) => c(`k${r},${h},${rs},${JSON.stringify(o)}`, () => finish(new THREE.ConeGeometry(r, h, n(rs, 4), o.hs ?? 1, o.open ?? false), o, r)),
    box: (w = 1, h = 1, dd = 1, o = {}) => c(`b${w},${h},${dd},${JSON.stringify(o)}`, () => finish(
      (S === 'flat' || o.sharp) ? new THREE.BoxGeometry(w, h, dd, o.seg ?? 1, o.seg ?? 1, o.seg ?? 1)
        : new RoundedBoxGeometry(w, h, dd, n(3, 1), Math.min(w, h, dd) * (o.round ?? .12)), o, Math.min(w, h, dd))),
    torus: (r = .1, t = .02, rs = 10, ts = 24, arc = Math.PI * 2, o = {}) => c(`t${r},${t},${rs},${ts},${arc},${JSON.stringify(o)}`, () => finish(new THREE.TorusGeometry(r, t, n(rs, 4), n(ts, 6), arc), { ...o, smooth: true }, t)),
    lathe: (pts, segs = 24, o = {}) => c(`l${JSON.stringify(pts)},${segs},${JSON.stringify(o)}`, () => finish(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n(segs, 6)), o, Math.max(...pts.map(p => p[0])))),
    plane: (w = 1, h = 1, sx = 1, sy = 1) => c(`p${w},${h},${sx},${sy}`, () => new THREE.PlaneGeometry(w, h, sx, sy)),
    // quả khế: thân hình thoi 5 khía (gờ sắc, rãnh sâu), hai đầu thuôn — lưới tham số (vòng × dọc)
    star: (len = .12, rad = .04, o = {}) => c(`star${len},${rad},${JSON.stringify(o)}`, () => {
      const A = n(40, 15), L = n(16, 6), pos = [], idx = [];
      for (let j = 0; j <= L; j++) {
        const v = j / L, z = (v - .5) * len, prof = Math.pow(Math.sin(Math.PI * v), .62) * (1 - .08 * v);
        for (let i = 0; i <= A; i++) {
          const a = i / A * Math.PI * 2, ridge = .5 + .5 * Math.pow(Math.abs(Math.cos(a * 2.5)), 2.2);
          const r = rad * prof * (.5 + .5 * ridge);
          pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
        }
      }
      for (let j = 0; j < L; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = mergeVertices(g, 1e-5); m.computeVertexNormals();
      return finish(m, { ...o, smooth: o.smooth ?? true }, rad);
    }),
    // ống cong (lông đuôi, cành cây): pts = [[x,y,z],…], bán kính giảm dần r0→r1
    tube: (pts, r0 = .05, r1 = .02, o = {}) => c(`tube${JSON.stringify(pts)},${r0},${r1},${JSON.stringify(o)}`, () => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      const seg = n(o.seg ?? 24, 4), rs = n(o.rs ?? 10, 4);
      const g = new THREE.TubeGeometry(curve, seg, 1, rs, false);
      const p = g.attributes.position, v = new THREE.Vector3(), cp = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {   // thu nhỏ bán kính theo chiều dài
        const ring = Math.floor(i / (rs + 1)), u = ring / seg; curve.getPointAt(Math.min(1, u), cp);
        v.fromBufferAttribute(p, i).sub(cp).multiplyScalar(r0 + (r1 - r0) * u).add(cp); p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); return finish(g, { ...o, smooth: o.smooth ?? false }, r0);
    }),
    custom: (key, f, o = {}) => c('x' + key, () => finish(f(), o, o.size ?? 1)),
  };
  G.n = n; G.finish = finish; G.displace = displace;
  return G;
}

// viền mực kiểu cel: vỏ lật mặt đẩy ra theo pháp tuyến, độ dày ~ hằng số trên màn hình
export function makeOutliner(P) {
  if (!P.outline) return () => {};
  const hullCache = new WeakMap();
  const mat = new THREE.ShaderMaterial({
    uniforms: { width: { value: P.outline.width }, color: { value: new THREE.Color(P.outline.color) } },
    side: THREE.BackSide,
    vertexShader: `uniform float width;
      void main(){
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * p; vec3 vn = normalize(normalMatrix * n);
        mv.xyz += vn * width * max(1.0, -mv.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }`,
  });
  const hull = g => {
    if (hullCache.has(g)) return hullCache.get(g);
    let h = g.clone(); for (const k of Object.keys(h.attributes)) if (k !== 'position') h.deleteAttribute(k);
    h = mergeVertices(h, 1e-4); h.computeVertexNormals(); hullCache.set(g, h); return h;
  };
  return (mesh, scale = 1) => {
    if (mesh.userData.noOutline) return;
    const m = mesh.isInstancedMesh ? new THREE.InstancedMesh(hull(mesh.geometry), mat, mesh.count) : new THREE.Mesh(hull(mesh.geometry), scale === 1 ? mat : (() => { const x = mat.clone(); x.uniforms.width.value *= scale; return x; })());
    if (mesh.isInstancedMesh) { m.instanceMatrix = mesh.instanceMatrix; }
    m.castShadow = m.receiveShadow = false; m.userData.isOutline = true; m.frustumCulled = mesh.frustumCulled;
    mesh.add(m); mesh.userData.outline = m;
  };
}
