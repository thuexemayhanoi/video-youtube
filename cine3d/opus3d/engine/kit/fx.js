// Hiệu ứng hạt không trạng thái (vị trí = hàm của i và t): lấp lánh phép thuật, bụi nắng, đom đóm,
// mảnh vụn (lá/lông) bung ra, vệt gió khi bay. Render khung bất kỳ vẫn đúng.
import * as THREE from 'three';
import { mulberry, clamp } from '../util.js';

const softDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(31, 4, 2, 56); x.fillRect(4, 31, 56, 2);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();

// điểm sáng cộng màu; place(i, t, rnd) → [x,y,z, alpha, size] hoặc null
export function makeSparkles(S, o = {}) {
  const N = o.n ?? 200, rnd = mulberry(o.seed ?? 77), seeds = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), rnd()]);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), al = new Float32Array(N), sz = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('alpha', new THREE.BufferAttribute(al, 1)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softDot() }, color: { value: new THREE.Color(o.color ?? '#ffe7a0').multiplyScalar(o.boost ?? 2.2) }, scale: { value: S.H * .5 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float alpha; attribute float size; varying float vA; uniform float scale;
      void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 color; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(color * t.rgb * vA, t.a * vA); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.noOutline = true; S.scene.add(pts);
  function update(t, place) {
    for (let i = 0; i < N; i++) {
      const r = place(i, t, seeds[i]);
      if (!r) { al[i] = 0; continue; }
      pos[i * 3] = r[0]; pos[i * 3 + 1] = r[1]; pos[i * 3 + 2] = r[2]; al[i] = clamp(r[3] ?? 1); sz[i] = r[4] ?? (o.size ?? .08);
    }
    geo.attributes.position.needsUpdate = geo.attributes.alpha.needsUpdate = geo.attributes.size.needsUpdate = true;
  }
  return { points: pts, update, mat };
}

// mảnh vụn có hình (lá, lông vũ) bung từ một điểm lúc t0, rơi xoay theo trọng lực + gió
export function makeDebris(S, o = {}) {
  const { G, M } = S, N = o.n ?? 40, rnd = mulberry(o.seed ?? 5);
  const geo = o.geo ?? G.sphere(1, 8, 6, { ico: 0 });
  const im = new THREE.InstancedMesh(geo, o.mat ?? M('leaf', o.color ?? '#5c9a3c', { side: THREE.DoubleSide }), N);
  im.castShadow = true; im.userData.noOutline = true; im.userData.fx = true; im.frustumCulled = false; S.scene.add(im);
  const P = Array.from({ length: N }, () => ({ v: [(rnd() - .5) * 2, rnd() * 1.2 + .2, (rnd() - .5) * 2], spin: [rnd() * 8, rnd() * 8, rnd() * 8], s: .6 + rnd() * .7, ph: rnd() * 6 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  function update(t, t0, origin, spd = 2.5, life = 3) {
    for (let i = 0; i < N; i++) {
      const p = P[i], u = t - t0;
      if (u < 0 || u > life) { im.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
      const drag = (1 - Math.exp(-u * 1.6)) / 1.6;
      v.set(origin.x + p.v[0] * spd * drag + Math.sin(u * 2 + p.ph) * .15 * u, origin.y + p.v[1] * spd * drag - .45 * u * u, origin.z + p.v[2] * spd * drag);
      e.set(p.spin[0] * u, p.spin[1] * u, p.spin[2] * u); q.setFromEuler(e);
      const k = (o.size ?? .08) * p.s * (1 - clamp((u - life + .5) / .5));
      sc.set(k * (o.sx ?? 1), k * (o.sy ?? .15), k * (o.sz ?? .55));
      im.setMatrixAt(i, m4.compose(v, q, sc));
    }
    im.instanceMatrix.needsUpdate = true;
  }
  update(-1, 0, new THREE.Vector3());
  return { mesh: im, update };
}

// vệt gió/tốc độ quanh máy quay khi bay
export function makeStreaks(S, o = {}) {
  const N = o.n ?? 60, rnd = mulberry(o.seed ?? 12);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: o.color ?? '#ffffff', transparent: true, opacity: o.opacity ?? .35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), N);
  im.userData.noOutline = true; im.userData.fx = true; im.frustumCulled = false; S.scene.add(im);
  const P = Array.from({ length: N }, () => [(rnd() - .5) * 24, (rnd() - .5) * 10, rnd() * 60, .6 + rnd()]);
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  function update(t, center, dir, speed = 20, on = 1) {
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    for (let i = 0; i < N; i++) {
      const p = P[i], z = ((p[2] - t * speed * p[3]) % 60 + 60) % 60 - 30;
      v.set(p[0], p[1], z).applyQuaternion(q).add(center);
      s.set(.02 * on, .02 * on, (1.5 + p[3] * 2) * on); im.setMatrixAt(i, m4.compose(v, q, s));
    }
    im.instanceMatrix.needsUpdate = true;
  }
  return { mesh: im, update };
}
