// FX001–FX025 · Hiệu ứng hình ảnh động (particles / shader / đèn) cho phim tài liệu bí ẩn. Procedural, chạy CPU (SwiftShader).
// Mỗi FX: { object, update(t), times (4 mốc → contact sheet thể hiện chuyển động), view, env, ownLights }.
// Lớp phủ toàn màn hình (FX003/013/017/020/023) vẽ thẳng trong clip-space: không cần gắn vào camera, dùng được ở mọi cảnh.
import { M, glassM, lampM, setShadow, ext, rbox, bx, cy, tube, lines, wheel, plume, particles, dotTex, puffTex, waterPlane, plankTex, groundDisc, THREE, rng, noise1 } from './lib/ptkit.js';
import { skyDome } from '../engine/sets.js';

const T4 = [0, 1.3, 2.6, 3.9];
const at = (o, x, y, z) => (o.position.set(x, y, z), o), flat = o => (o.rotation.x = -Math.PI / 2, o);
// ----------------------------------------------------------------- khung cảnh tối giản: nền + tường + 1 nguồn sáng
function room({ wall = '#2b2926', floor = '#1d1c1a', wallZ = -3.5, w = 16, h = 8, wallTex, floorTex } = {}) {
  const G = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, 16), floorTex || M('ground', floor)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; G.add(f);
  if (wall) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallTex || M('stone', wall)); wl.position.set(0, h / 2, wallZ); wl.receiveShadow = true; G.add(wl); }
  return G;
}
function hemi(G, sky = '#3a4660', ground = '#141210', i = .35) { const h = new THREE.HemisphereLight(sky, ground, i); G.add(h); return h; }
function dirLight(G, color, i, pos, ext = 8, target = [0, 0, 0]) { const d = new THREE.DirectionalLight(color, i); d.position.set(...pos); d.target.position.set(...target); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: .5, far: 60 }); d.shadow.bias = -.0005; d.shadow.normalBias = .02; G.add(d, d.target); return d; }
function ptLight(G, color, i, pos, dist = 12, shadow = true) { const p = new THREE.PointLight(color, i, dist, 1.6); p.position.set(...pos); p.castShadow = shadow; if (shadow) { p.shadow.mapSize.set(512, 512); p.shadow.bias = -.002; } G.add(p); return p; }
// lớp phủ clip-space (shader nhận vUv, time, aspect)
function overlay(frag, uniforms = {}, { blending = THREE.NormalBlending } = {}) {
  const u = { time: { value: 0 }, aspect: { value: 16 / 9 }, ...uniforms };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float time, aspect;\n float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }\n float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p *= 2.03; a *= .5; } return s; }\n' + frag });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = 999; q.userData.u = u; return q;
}
// chữ trên canvas → texture (font DejaVu có sẵn, hiển thị đúng dấu tiếng Việt)
function textTex(text, { w = 1024, h = 256, font = 'bold 120px "DejaVu Sans"', color = '#fff', bg = null, glow = 0, align = 'center' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = font; g.textAlign = align; g.textBaseline = 'middle'; if (glow) { g.shadowColor = color; g.shadowBlur = glow; } g.fillStyle = color; g.fillText(text, align === 'center' ? w / 2 : 20, h / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
function trees(G, n, seed, { rx = [-12, 12], rz = [-16, -5], col = '#0e1512', snow = false } = {}) { const r = rng(seed), m = M('foliage', col), sm = M('cloth', '#d8dee6');
  for (let i = 0; i < n; i++) { const x = rx[0] + r() * (rx[1] - rx[0]), z = rz[0] + r() * (rz[1] - rz[0]), s = .8 + r() * .8; const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
    t.add(cy(.07, .1, 1.2, M('wood', '#2a1e16'), 0, .6, 0, 6)); for (let k = 0; k < 3; k++) { t.add(at(new THREE.Mesh(new THREE.ConeGeometry(1 - k * .25, 1.4, 8), m), 0, 1.05 + k * .75, 0)); if (snow) t.add(at(new THREE.Mesh(new THREE.ConeGeometry(.75 - k * .2, .5, 8), sm), 0, 1.5 + k * .75, 0)); }
    t.children.forEach(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); G.add(t); } }

// ----------------------------------------------------------------- hệ hạt rơi/bay trong hộp quấn vòng (tuyết, mưa, bụi)
function boxParticles(N, box, { size = .04, color = '#fff', opacity = .9, vel = [0, -1, 0], jitter = .3, seed = 1, additive = false, tex } = {}) {
  const P = particles(N, { size, color, opacity, additive, tex }), pos = P.userData.pos, r = rng(seed), S = [];
  for (let i = 0; i < N; i++) S.push([r(), r(), r(), .6 + r() * .8, r() * 6.28]);
  const [x0, x1, y0, y1, z0, z1] = box; const W = x1 - x0, H = y1 - y0, D = z1 - z0;
  const wrap = (v, a, L) => a + ((v - a) % L + L) % L;
  P.userData.step = (t, k = 1) => { for (let i = 0; i < N; i++) { const [a, b, c, s, ph] = S[i];
    pos[i * 3] = wrap(x0 + a * W + vel[0] * t * s * k + Math.sin(t * 1.7 + ph) * jitter, x0, W);
    pos[i * 3 + 1] = wrap(y0 + b * H + vel[1] * t * s * k + Math.cos(t * 1.3 + ph) * jitter * .5, y0, H);
    pos[i * 3 + 2] = wrap(z0 + c * D + vel[2] * t * s * k + Math.sin(t * 1.1 + ph * 2) * jitter, z0, D); }
    P.geometry.attributes.position.needsUpdate = true; };
  P.userData.step(0); return P;
}
// vệt mưa: LineSegments dài theo vận tốc
function rainStreaks(N, box, { len = .35, vel = [-1.5, -11, 0], color = '#a9b8c8', opacity = .45, seed = 2 } = {}) {
  const p = new Float32Array(N * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const L = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); L.frustumCulled = false;
  const r = rng(seed), S = []; for (let i = 0; i < N; i++) S.push([r(), r(), r(), .8 + r() * .4]);
  const [x0, x1, y0, y1, z0, z1] = box, W = x1 - x0, H = y1 - y0, D = z1 - z0, v = new THREE.Vector3(...vel), dir = v.clone().normalize();
  const wrap = (q, a, n) => a + ((q - a) % n + n) % n;
  L.userData.step = t => { for (let i = 0; i < N; i++) { const [a, b, c, s] = S[i]; const x = wrap(x0 + a * W + v.x * t * s, x0, W), y = wrap(y0 + b * H + v.y * t * s, y0, H), z = wrap(z0 + c * D + v.z * t * s, z0, D);
    p.set([x, y, z, x - dir.x * len * s, y - dir.y * len * s, z - dir.z * len * s], i * 6); } g.attributes.position.needsUpdate = true; };
  L.userData.step(0); return L;
}
// sương lăn: sprite mềm lớn trôi chậm sát đất
function fogBank(n, { area = [-10, 10, -10, 4], y = [.2, 1.6], size = [3, 6], color = '#9aa3ab', opacity = .35, drift = [.25, 0, .05], seed = 3 } = {}) {
  const G = new THREE.Group(), r = rng(seed), S = [];
  for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, opacity, depthWrite: false, rotation: r() * 6.28 }); const s = new THREE.Sprite(m);
    const sc = size[0] + r() * (size[1] - size[0]); s.scale.set(sc * 1.6, sc * .7, 1); G.add(s); S.push({ s, x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), y: y[0] + r() * (y[1] - y[0]), k: .6 + r() * .8, ph: r() * 6.28 }); }
  const W = area[1] - area[0];
  G.userData.step = t => { for (const q of S) { const x = area[0] + (((q.x - area[0]) + drift[0] * t * q.k) % W + W) % W; q.s.position.set(x, q.y + Math.sin(t * .4 + q.ph) * .12, q.z + Math.sin(t * .2 + q.ph) * .4);
    q.s.material.rotation += 0; q.s.material.opacity = opacity * (.7 + .3 * Math.sin(t * .5 + q.ph)) * Math.min(1, Math.min(x - area[0], area[1] - x) / 2); } };
  G.userData.step(0); return G;
}

// ===================================================================== ASSETS
export const ASSETS = {
  // ------------------------------------------------------------- FX001 bão tuyết
  FX001: { name: 'Bão tuyết hạt (gió ngang, mật độ chỉnh được)', build(K, o = {}) {
    const G = new THREE.Group(), dens = o.density ?? 1;
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(60, 40, 40, 30), M('ground', '#cfd6df')); snow.rotation.x = -Math.PI / 2; { const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, noise1(p.getX(i) * .3, 1) * .25 + noise1(p.getY(i) * .4, 2) * .2); snow.geometry.computeVertexNormals(); } snow.receiveShadow = true; G.add(snow);
    trees(G, 30, 7, { rx: [-18, 18], rz: [-30, -11], snow: true }); hemi(G, '#5a6c88', '#1a1e26', .55); dirLight(G, '#a9bede', .9, [-6, 9, 4], 14);
    const tent = ext([[-1.1, 0], [1.1, 0], [0, 1.2]], 2.2, M('cloth', '#3d3a2c'), { bevel: .02 }); tent.position.set(1.5, 0, -3); tent.rotation.y = .4; G.add(tent);
    const near = boxParticles(Math.round(4500 * dens), [-10, 10, 0, 7, -8, 5.5], { size: .2, color: '#f2f6fa', opacity: .9, vel: [7, -1.6, 1], jitter: .5, seed: 11 });
    const far = boxParticles(Math.round(5000 * dens), [-30, 30, 0, 14, -30, -10], { size: .3, color: '#dfe7ef', opacity: .55, vel: [9, -1.2, 0], jitter: .8, seed: 12 });
    const gust = fogBank(14, { area: [-16, 16, -12, 2], y: [.3, 2.5], size: [4, 8], color: '#c9d3de', opacity: .28, drift: [3.5, 0, 0], seed: 4 });
    G.add(near, far, gust);
    return { object: G, ownLights: true, env: 'night', view: { pos: [0, 1.5, 6.5], aim: [0, 1.0, -4], fov: 46 }, times: T4,
      update(t, c) { near.userData.step(t); far.userData.step(t); gust.userData.step(t); if (c && c.scene) { c.scene.fog = new THREE.Fog('#2c3646', 6, 30); c.scene.background = new THREE.Color('#2c3646'); } } }; } },

  // ------------------------------------------------------------- FX002 sương mù thể tích
  FX002: { name: 'Sương mù thể tích trôi chậm (xám lạnh / vàng London)', build(K, o = {}) {
    const london = o.variant === 'london', G = room({ wall: null, floor: london ? '#2a2620' : '#1e2124', w: 40 });
    const col = london ? '#b8a878' : '#8f9aa4';
    hemi(G, london ? '#7a6a48' : '#4a5668', '#121212', .45);
    const post = new THREE.Group(); post.add(cy(.06, .09, 3.6, M('metal', '#1d1d1f', { rough: .5 }), 0, 1.8, 0, 10)); const lampG = new THREE.Mesh(new THREE.SphereGeometry(.18, 14, 10), lampM('#ffd79a', 3)); lampG.position.y = 3.7; post.add(lampG);
    post.add(cy(.25, .12, .25, M('metal', '#1d1d1f'), 0, 3.95, 0, 6)); post.position.set(1.5, 0, -4); G.add(post); setShadow(post);
    ptLight(G, '#ffcf8a', 14, [1.5, 3.6, -4], 14, false);
    for (let i = 0; i < 5; i++) { const h = bx(3, 6 + i, 3, M('stone', '#2a2b2e'), -8 + i * 4.5, 3 + i / 2, -14 - (i % 2) * 3); G.add(h); }
    const fog = fogBank(70, { area: [-16, 16, -14, 3], y: [.2, 2.2], size: [3, 7], color: col, opacity: .32, drift: [.6, 0, 0], seed: 5 });
    const high = fogBank(30, { area: [-18, 18, -18, -6], y: [2.5, 5], size: [6, 10], color: col, opacity: .22, drift: [.35, 0, 0], seed: 6 });
    G.add(fog, high);
    return { object: G, ownLights: true, env: 'fog', view: { pos: [0, 1.6, 5], aim: [0, 1.4, -4], fov: 40 }, times: T4,
      update(t, c) { fog.userData.step(t * 2.5); high.userData.step(t * 2.5); if (c && c.scene) { c.scene.fog = new THREE.Fog(london ? '#6e6448' : '#4a535c', 3, 24); c.scene.background = new THREE.Color(london ? '#6e6448' : '#4a535c'); } } }; } },

  // ------------------------------------------------------------- FX003 hạt phim + vignette lưu trữ (lớp phủ)
  FX003: { name: 'Hạt phim, xước nhẹ & tối viền (lớp phủ tư liệu cũ)', build(K, o = {}) {
    const G = room({ wall: '#5c564c', floor: '#3a352e' }); hemi(G, '#c8bca8', '#2a241c', .9); dirLight(G, '#fff0d8', 1.4, [3, 6, 4], 8);
    const chair = new THREE.Group(); chair.add(bx(.9, .08, .9, M('wood', '#5a3d24'), 0, .9, 0)); for (const [x, z] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) chair.add(bx(.06, .9, .06, M('wood', '#4a3220'), x, .45, z)); chair.add(bx(.9, 1, .08, M('wood', '#5a3d24'), 0, 1.4, -.42)); setShadow(chair); chair.position.set(0, 0, -1.5); G.add(chair);
    G.add(bx(1.2, 1.6, .05, M('paper', '#d8ccb0'), -2.5, 2.2, -3.45));
    const ov = overlay(`
      void main(){ vec2 uv = vUv; float fr = floor(time * 24.);
        float g = hash(floor(uv * vec2(960., 540.)) + vec2(fr * 13.1, fr * 7.7)) - .5;                                 // hạt
        float sc = 0.; for (int i = 0; i < 3; i++){ float fi = float(i); float x = hash(vec2(fr * .37 + fi, fi * 7.)); float on = step(.55, hash(vec2(fr, fi * 3.)));
          sc += on * smoothstep(.0015, 0., abs(uv.x - x - sin(uv.y * 3. + fr) * .002)) * (.5 + .5 * hash(vec2(floor(uv.y * 40.), fr))); }   // xước dọc
        float dust = step(.9985, hash(floor(uv * vec2(320., 180.)) + fr * 5.3));               // đốm bụi
        vec2 d = uv - .5; d.x *= aspect; float vig = smoothstep(.45, 1.05, length(d));           // tối viền
        float flick = .04 * (hash(vec2(fr, 1.)) - .5);
        float a = clamp(vig * .75 + abs(g) * .22 + sc * .5 + dust * .7 + abs(flick), 0., 1.);
        vec3 c = mix(vec3(.08,.06,.04), vec3(.95,.9,.8), step(0., g) * (1. - vig)) ; c = mix(c, vec3(.9,.86,.78), sc + dust);
        gl_FragColor = vec4(c, a * ${(o.strength ?? 1).toFixed(2)}); }`);
    G.add(ov);
    return { object: G, ownLights: true, env: 'studio', view: { pos: [0, 1.6, 3.5], aim: [0, 1.2, -1.5], fov: 40 }, times: [0, .5, 1.04, 1.5], update(t) { ov.userData.u.time.value = t; } }; } },

  // ------------------------------------------------------------- FX004 bụi trong tia sáng
  FX004: { name: 'Bụi lơ lửng trong chùm sáng xiên', build(K, o = {}) {
    const G = room({ wall: '#24211d', floor: '#1b1916', wallZ: -3 }); hemi(G, '#3a3a44', '#0c0b0a', .18);
    // ô cửa sổ trên tường trái → chùm sáng xiên
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), M('stone', '#26231f')); wl.rotation.y = Math.PI / 2; wl.position.set(-3.5, 4, 0); wl.receiveShadow = true; G.add(wl);
    G.add(bx(.1, 1.4, 1.0, lampM('#fff2d8', 2.5), -3.48, 3.2, -.5));
    const sp = new THREE.SpotLight('#ffe8c0', 60, 14, .32, .4, 1.2); sp.position.set(-3.4, 3.2, -.5); sp.target.position.set(1.2, 0, .3); sp.castShadow = true; G.add(sp, sp.target);
    const dir = new THREE.Vector3(1.2 + 3.4, -3.2, .8).normalize(), L = 6.2;
    const beamG = new THREE.CylinderGeometry(.55, 1.6, L, 24, 1, true); beamG.translate(0, -L / 2, 0);
    const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform float time; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = e * (vUv.y) * .22 * (.9 + .1 * sin(time * 2. + vUv.x * 30.)); gl_FragColor = vec4(vec3(1., .9, .72) * a, 1.); }' });
    const beam = new THREE.Mesh(beamG, beamM); beam.position.set(-3.4, 3.2, -.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); G.add(beam);
    const N = 1800, P = particles(N, { size: .07, color: '#fff1d6', opacity: 1, additive: true }), pos = P.userData.pos, r = rng(8), S = [];
    for (let i = 0; i < N; i++) S.push([r(), r(), r(), r() * 6.28]);
    const box = new THREE.Box3(new THREE.Vector3(-3.2, 0, -1.8), new THREE.Vector3(1.8, 3.4, 1.8)); G.add(P);
    const col = new Float32Array(N * 3); P.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); P.material.vertexColors = true;
    const A = new THREE.Vector3(-3.4, 3.2, -.5), v = new THREE.Vector3();
    const step = t => { for (let i = 0; i < N; i++) { const [a, b, c, ph] = S[i]; v.set(-3.2 + a * 5 + Math.sin(t * .3 + ph) * .3, (b * 3.4 + t * .04 * Math.sin(ph)) % 3.4, -1.8 + c * 3.6 + Math.cos(t * .25 + ph) * .3);
      pos.set([v.x, v.y, v.z], i * 3); const w = v.clone().sub(A), along = w.dot(dir), perp = w.clone().addScaledVector(dir, -along).length(), rad = .55 + along / L * 1.05;
      const lit = along > 0 && along < L ? Math.max(0, 1 - perp / rad) : 0; const tw = .5 + .5 * Math.sin(t * 3 + ph * 5); const k = Math.pow(lit, .6) * (.4 + .6 * tw);
      col.set([k, k * .92, k * .78], i * 3); } P.geometry.attributes.position.needsUpdate = true; P.geometry.attributes.color.needsUpdate = true; };
    step(0); G.add(bx(1.2, .8, .7, M('wood', '#3a2a1c'), .8, .4, .4));
    return { object: G, ownLights: true, env: 'none', view: { pos: [2.2, 1.6, 4.2], aim: [-.6, 1.5, -.3], fov: 42 }, times: T4, update(t) { step(t * 3); beamM.uniforms.time.value = t; } }; } },

  // ------------------------------------------------------------- FX005 dấu chân lún tuyết
  FX005: { name: 'Dấu chân lún tuyết hiện dần rồi bị tuyết phủ', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#5d6f8c', '#1c2028', .5); const d = dirLight(G, '#b8c8e0', 1.0, [-3, 6, -6], 8);
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(200, 200, 4, 4), M('ground', '#c9d0da')); snow.rotation.x = -Math.PI / 2; snow.receiveShadow = true; G.add(snow); d.castShadow = false;
    const fc = document.createElement('canvas'); fc.width = 128; fc.height = 256; { const g = fc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(64, 80, 40, 66, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(64, 200, 32, 44, 0, 0, 7); g.fill();
      g.fillStyle = '#777'; for (let i = 0; i < 6; i++) g.fillRect(34, 40 + i * 18, 60, 6); }
    const ft = new THREE.CanvasTexture(fc);
    const prints = [], n = 14;
    for (let i = 0; i < n; i++) { const m = new THREE.MeshStandardMaterial({ color: '#5d6a80', roughness: 1, alphaMap: ft, transparent: true, opacity: 0, depthWrite: false });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(.2, .4), m); p.rotation.x = -Math.PI / 2; const z = 2.5 - i * .55, x = (i % 2 ? .14 : -.14) + Math.sin(i * .5) * .5;
      p.position.set(x, .006, z); p.rotation.z = Math.sin(i * .5) * .3; G.add(p); prints.push({ p, t0: i * .32 }); }
    const fall = boxParticles(2500, [-8, 8, 0, 6, -10, 5], { size: .12, color: '#f4f7fb', opacity: .9, vel: [.8, -1.0, 0], jitter: .4, seed: 21 }); G.add(fall);
    trees(G, 12, 3, { rz: [-18, -9], snow: true });
    return { object: G, ownLights: true, env: 'night', view: { pos: [1.2, 1.9, 4.6], aim: [0, 0, -.6], fov: 42 }, times: [0.6, 2.0, 4.6, 9],
      update(t, c) { for (const q of prints) { const a = smooth(q.t0, q.t0 + .25, t), cover = smooth(q.t0 + 3, q.t0 + 7, t); q.p.material.opacity = a * (1 - cover * .85); } fall.userData.step(t);
        if (c && c.scene) { c.scene.fog = new THREE.Fog('#4a5464', 3, 20); c.scene.background = new THREE.Color('#4a5464'); } } }; } },

  // ------------------------------------------------------------- FX006 mưa đêm + giọt trên kính
  FX006: { name: 'Mưa đêm xiên & giọt nước chảy trên kính', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#304058', '#0a0a0c', .3);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .12, metalness: .5 })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; G.add(road);
    // đèn đường phía xa → đốm sáng nhòe sau kính
    for (let i = 0; i < 6; i++) { const x = -8 + i * 3.4, z = -10 - (i % 2) * 4; G.add(cy(.05, .07, 4, M('metal', '#111'), x, 2, z, 6)); const b = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), lampM(i % 3 ? '#ffcf8a' : '#cfe2ff', 4)); b.position.set(x, 4, z); G.add(b); ptLight(G, '#ffc880', 6, [x, 3.8, z], 9, false); }
    const rain = rainStreaks(2600, [-10, 10, 0, 10, -14, 2], { len: .5, vel: [-2, -12, 0], color: '#9fb0c4', opacity: .4 }); G.add(rain);
    const splash = boxParticles(400, [-8, 8, .02, .12, -12, 1], { size: .018, color: '#c8d6e6', opacity: .5, vel: [0, 0, 0], jitter: .2, seed: 4 }); G.add(splash);
    // kính phía trước camera: shader giọt nước chạy xuống
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float time; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){ vec2 uv = vUv * vec2(26., 12.); float a = 0.; vec3 c = vec3(0.);
          for (int k = 0; k < 2; k++){ float fk = float(k); vec2 g = uv * (1. + fk * .7); vec2 id = floor(g); float r = h(id + fk * 3.1);
            float sp = .3 + r * .9; float y = fract(g.y / 12. * 0. + (vUv.y + time * sp * .12 + r) ) ; vec2 f = fract(g) - .5;
            vec2 cell = vec2(id.x, floor(vUv.y * 12. * (1. + fk * .7) + time * sp * 1.4 + r * 10.)); float rr = h(cell);
            vec2 q = fract(vec2(g.x, vUv.y * 12. * (1. + fk * .7) + time * sp * 1.4 + r * 10.)) - .5; q.x += sin(q.y * 6. + rr * 10.) * .08;
            float drop = smoothstep(.13, .05, length(q * vec2(1., 1.6))) * step(.55, rr);
            float trail = smoothstep(.04, .0, abs(q.x)) * step(0., q.y) * step(.55, rr) * .35;
            a += drop * .5 + trail * .6; c += vec3(.75, .82, .9) * (drop * .25 + drop * smoothstep(.06, .0, length(q - vec2(-.03, .03))) * .8 + trail * .4); }
          vec2 sc = fract(vUv * vec2(70., 42.)) - .5; float sl = length(sc); float sOn = step(.975, h(floor(vUv * vec2(70., 42.)))); float rim = smoothstep(.32, .24, sl) * smoothstep(.12, .24, sl) * sOn; float hl = smoothstep(.1, .0, length(sc - vec2(-.1, .12))) * sOn; a += rim * .35 + hl * .5; c += vec3(.8,.86,.92) * (rim * .3 + hl * .8);
          gl_FragColor = vec4(c, clamp(a, 0., .9) * .55 + .06); }` }));
    glass.position.set(0, 1.5, 2.6); G.add(glass);
    G.add(bx(4.6, .3, .2, M('plastic', '#0a0a0a', { rough: .5 }), 0, .2, 2.65)); G.add(bx(.25, 2.8, .2, M('plastic', '#0a0a0a', { rough: .5 }), -2.25, 1.5, 2.65));
    return { object: G, ownLights: true, env: 'night', aper: 14, view: { pos: [0, 1.5, 4.0], aim: [0, 1.6, -8], fov: 48 }, times: T4,
      update(t) { rain.userData.step(t); splash.userData.step(t * 3); glass.material.uniforms.time.value = t; } }; } },

  // ------------------------------------------------------------- FX007 sóng biển & bọt
  FX007: { name: 'Sóng biển vỗ bờ & bọt trắng', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#8aa0b4', '#2a2620', .7); dirLight(G, '#f0e6d4', 1.4, [-8, 6, -10], 20);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(60, 30, 60, 30), M('ground', '#8c7d64')); sand.rotation.x = -Math.PI / 2; { const p = sand.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getY(i)) * .06 + .02 + noise1(p.getX(i) * .4, 2) * .05); sand.geometry.computeVertexNormals(); }
    sand.position.z = 6; sand.receiveShadow = true; G.add(sand);
    // biển: lưới dịch đỉnh, sóng chạy vào bờ (+z), màu bọt ở ngọn sóng
    const W = 70, D = 50, g = new THREE.PlaneGeometry(W, D, 110, 80); g.rotateX(-Math.PI / 2); g.translate(0, 0, -D / 2 + 6);
    const col = new Float32Array(g.attributes.position.count * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sea = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .1, transparent: true, opacity: .96 })); G.add(sea);
    const p = g.attributes.position, base = Float32Array.from(p.array);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.6, 80, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float time; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float lace = n(vUv * vec2(90., 8.) + vec2(time * .3, 0.)) * .6 + n(vUv * vec2(220., 18.)) * .4; float edge = smoothstep(.0, .25, vUv.y) * smoothstep(1., .55, vUv.y);
          float a = smoothstep(.35, .7, lace) * edge; gl_FragColor = vec4(vec3(.95,.97,1.), a * .9); }` }));
    foam.rotation.x = -Math.PI / 2; G.add(foam);
    const step = t => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; const ph = z * .55 - t * 1.6 + Math.sin(x * .08) * .8;
      const shoal = Math.min(1, Math.max(0, (8 - z) / 30)); const crest = Math.pow(Math.max(0, Math.sin(ph)), 3);
      const y = (Math.sin(ph) * .35 + crest * .35) * (.4 + shoal) + Math.sin(x * .3 + t * .9) * .06 + Math.sin((x - z) * .7 + t * 1.3) * .04 - .05;
      p.array[i * 3 + 1] = y; const f = Math.min(1, crest * shoal * 1.8); col.set([.06 + f * .84, .14 + f * .78, .18 + f * .76], i * 3); }
      p.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
      const run = Math.sin(t * 1.6 * .5) * 1.4; foam.position.set(0, .06 + Math.max(0, run) * .02, 6.6 + run); foam.material.uniforms.time.value = t; };
    step(0);
    G.add(rbox(3, 1.4, 2, .4, M('stone', '#3a3936'), -6, .3, 3)); G.add(rbox(2, 1, 1.6, .4, M('stone', '#3a3936'), -4.2, .2, 4.5));
    return { object: G, ownLights: true, env: 'day', view: { pos: [3, 3.2, 13], aim: [-1, 0, 0], fov: 42 }, times: [0, 1.1, 2.2, 3.3],
      update(t, c) { step(t * 1.4); if (c && c.scene) { c.scene.fog = new THREE.Fog('#a8b6c2', 20, 70); c.scene.background = new THREE.Color('#a8b6c2'); } } }; } },

  // ------------------------------------------------------------- FX008 tia đèn hải đăng quét
  FX008: { name: 'Tia đèn hải đăng quét trong sương (có thể tắt đột ngột)', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#3a4862', '#0a0a0c', .6); dirLight(G, '#9fb0d0', .9, [12, 14, 10], 14, [0, 5, -6]);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 2), M('stone', '#2a2b2c')); rock.scale.set(1.6, .45, 1.2); rock.position.set(0, -.5, -6); rock.receiveShadow = true; G.add(rock);
    const tower = new THREE.Group(); tower.position.set(0, 1.5, -6);
    tower.add(cy(1.0, 1.4, 9, M('stone', '#d8d4ca'), 0, 4.5, 0, 24)); tower.add(cy(1.15, 1.15, .3, M('metal', '#1a1a1a'), 0, 9.1, 0, 24));
    tower.add(cy(.8, .8, 1.3, glassM(), 0, 9.9, 0, 16)); tower.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.0, .9, 16), M('metal', '#1a1a1a')), 0, 11, 0));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.35, 14, 10), lampM('#fff6d8', 6)); lamp.position.y = 9.9; tower.add(lamp); setShadow(tower); G.add(tower);
    const pl = ptLight(G, '#fff1c8', 18, [0, 11.4, -6], 18, false);
    const mk = () => { const L = 60, g = new THREE.CylinderGeometry(.35, 7, L, 24, 1, true); g.translate(0, -L / 2, 0); g.rotateZ(Math.PI / 2);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 1 } },
        vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform float k; void main(){ float e = pow(abs(dot(vN, vV)), 2.); float a = e * pow(vUv.y, 2.2) * .5 * k; gl_FragColor = vec4(vec3(1., .96, .85) * a, 1.); }' });
      return new THREE.Mesh(g, m); };
    const beams = new THREE.Group(); beams.position.set(0, 11.4, -6); const b1 = mk(), b2 = mk(); b2.rotation.y = Math.PI; beams.add(b1, b2); G.add(beams);
    const sea = waterPlane({ size: 300, seg: 70, color: '#121a20', amp: .3, rough: .2 }); G.add(sea.mesh);
    const fog = fogBank(26, { area: [-30, 30, -30, 0], y: [1, 6], size: [8, 14], color: '#3c4654', opacity: .25, drift: [.8, 0, 0], seed: 9 }); G.add(fog);
    const offAt = o.offAt ?? 4.5;
    return { object: G, ownLights: true, env: 'night', view: { pos: [9, 4, 18], aim: [0, 7, -6], fov: 44 }, times: [0, 1.2, 2.4, 5.0],
      update(t, c) { beams.rotation.y = t * .9 + .5; const on = t < offAt ? 1 : 0; b1.material.uniforms.k.value = b2.material.uniforms.k.value = on; lamp.material.emissiveIntensity = on ? 6 : .05; pl.intensity = on ? 18 : 0;
        sea.update(t); fog.userData.step(t * 2); if (c && c.scene) { c.scene.fog = new THREE.Fog('#141a24', 10, 90); c.scene.background = new THREE.Color('#141a24'); } } }; } },

  // ------------------------------------------------------------- FX009 lửa trại
  FX009: { name: 'Lửa trại nhỏ có tàn bay, hắt ánh cam', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#1a2234', '#0a0806', .15);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 40), M('ground', '#2a2620')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; G.add(ground);
    const logs = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const l = tube([Math.cos(a) * .5, .05, Math.sin(a) * .5], [Math.cos(a) * .05, .35, Math.sin(a) * .05], .06, M('wood', '#2e2016'), 8); logs.add(l); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; logs.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(.12, 0), M('stone', '#4a4640')), Math.cos(a) * .7, .06, Math.sin(a) * .7)); }
    setShadow(logs); G.add(logs);
    const flameMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, seed: { value: Math.random() * 10 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float time, seed; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ vec2 uv = vUv; float y = uv.y; float nn = n(vec2(uv.x * 5. + seed, uv.y * 4. - time * 3.)) * .6 + n(vec2(uv.x * 11., uv.y * 9. - time * 5.)) * .4;
          float w = (1. - y) * .42 * (.7 + .5 * nn); float d = abs(uv.x - .5 + sin(y * 6. + time * 4. + seed) * .04 * y);
          float a = smoothstep(w, w * .3, d) * smoothstep(1., .3, y + nn * .25) * smoothstep(0., .08, y);
          vec3 c = mix(vec3(1., .35, .05), vec3(1., .85, .45), smoothstep(.2, .0, d) * (1. - y)); gl_FragColor = vec4(c * a * 1.6, 1.); }` });
    const flames = []; for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.6), flameMat()); f.position.set(0, .85, 0); f.rotation.y = i / 4 * Math.PI; G.add(f); flames.push(f); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#ff8a30', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(3, 3, 1); glow.position.y = .6; G.add(glow);
    const fire = ptLight(G, '#ff8a3a', 22, [0, .8, 0], 10, true);
    const N = 160, E = particles(N, { size: .035, color: '#ffb060', additive: true }), ep = E.userData.pos, r = rng(4), S = []; for (let i = 0; i < N; i++) S.push([r(), r() * 6.28, .5 + r()]); G.add(E);
    const smoke = plume({ origin: [0, 1.4, 0], n: 20, rise: .8, spread: .3, grow: 3, size: .6, wind: [.2, 0, 0], color: '#4a4440', life: 6, opacity: .3, seed: 2 }); G.add(smoke.group);
    // khúc gỗ ngồi + tảng đá nhận ánh lửa (thay cho khuôn mặt, không dựng người)
    G.add(tube([-1.9, .15, -.9], [-1.5, .15, 1.0], .15, M('wood', '#2e221a'), 10)); G.add(tube([1.6, .15, -1.4], [2.0, .15, .6], .15, M('wood', '#2e221a'), 10));
    const tent = ext([[-1, 0], [1, 0], [0, 1.3]], 2, M('cloth', '#4a4a36'), { bevel: .02 }); tent.position.set(-.5, 0, -3.2); G.add(tent); setShadow(G);
    trees(G, 18, 5, { rz: [-18, -9] });
    return { object: G, ownLights: true, env: 'night', view: { pos: [2.6, 1.5, 3.8], aim: [0, .6, -.5], fov: 44 }, times: [0, .37, .81, 1.26],
      update(t, c) { for (const f of flames) f.material.uniforms.time.value = t; const fl = .75 + .25 * Math.sin(t * 17) * Math.sin(t * 7.3) + .1 * Math.sin(t * 31); fire.intensity = 22 * fl; fire.position.x = Math.sin(t * 9) * .05; glow.material.opacity = .3 * fl;
        for (let i = 0; i < N; i++) { const [a, ph, s] = S[i]; const u = ((t * .35 * s + a) % 1); ep.set([Math.sin(ph) * .2 * (1 + u * 3) + Math.sin(t * 2 + ph) * .1 * u, .4 + u * 3.2, Math.cos(ph) * .2 * (1 + u * 3)], i * 3); }
        E.geometry.attributes.position.needsUpdate = true; smoke.update(t * 2); if (c && c.scene) { c.scene.fog = new THREE.Fog('#06080c', 4, 18); c.scene.background = new THREE.Color('#06080c'); } } }; } },

  // ------------------------------------------------------------- FX010 diễn hoạt mật mã
  FX010: { name: 'Diễn hoạt mật mã: ký tự bay lên, xoay, xếp thành bản giải', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#203048', '#05060a', .3);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), M('wood', '#1e1813')); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; G.add(desk);
    const paper = bx(2.6, .01, 1.6, M('paper', '#cdbf9f'), 0, .005, .8); G.add(paper);
    const final = (o.text || 'BẢN GIẢI MÃ').split(''); const glyphs = '▲◆●■✚ΘΦΨΩ∆⊕⊗◐◑ЖЯ'.split('');
    const mats = {}; const mt = ch => mats[ch] || (mats[ch] = new THREE.SpriteMaterial({ map: textTex(ch, { w: 128, h: 160, font: 'bold 78px "DejaVu Sans"', color: '#d8f0ff', glow: 18 }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const N = 34, r = rng(7), S = [];
    for (let i = 0; i < N; i++) { const s = new THREE.Sprite(mt(glyphs[i % glyphs.length])); s.scale.set(.24, .3, 1); G.add(s);
      const ix = i < final.length ? i : -1; S.push({ s, start: [(r() - .5) * 2.2, .02, .4 + r() * .9], mid: [(r() - .5) * 3.4, .8 + r() * 1.4, (r() - .5) * 1.2], ix, ph: r() * 6.28 }); }
    const slot = i => [(i - (final.length - 1) / 2) * .26, 1.35, 0];
    const pl = ptLight(G, '#9fd0ff', 4, [0, 1.5, .8], 6, false);
    const step = t => { for (const q of S) { const up = smooth(0, 1.2, t), arr = smooth(1.8, 3.2, t); let p;
        const m = q.mid.map((v, k) => v + (k === 1 ? Math.sin(t * 2 + q.ph) * .08 : Math.cos(t * 1.5 + q.ph) * .08));
        p = q.start.map((v, k) => v + (m[k] - v) * up);
        if (q.ix >= 0) { const sl = slot(q.ix); p = p.map((v, k) => v + (sl[k] - v) * arr); q.s.material = arr > .5 ? mt(final[q.ix]) : mt(glyphs[(q.ix + Math.floor(t * 8)) % glyphs.length]); q.s.scale.set(.24 + arr * .06, (.24 + arr * .06) * 1.25, 1); }
        else { q.s.material.opacity = 1; p[1] += arr * 0; q.s.scale.setScalar(.22 * (1 - arr * .7)); }
        q.s.position.set(...p); q.s.material.rotation = (1 - arr) * Math.sin(t * 3 + q.ph) * 1.2; } };
    step(0);
    return { object: G, ownLights: true, env: 'none', view: { pos: [0, 1.4, 3.6], aim: [0, .9, 0], fov: 42 }, times: [0, 1.0, 2.2, 3.6], update(t) { step(t); pl.intensity = 3 + Math.sin(t * 5) * .6; } }; } },

  // ------------------------------------------------------------- FX011 neon nhấp nháy + phản chiếu mặt đường ướt
  FX011: { name: 'Biển neon chớp tắt phản chiếu trên mặt đường ướt', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#1a2030', '#050505', .2);
    const wallT = plankTex('brick', '#2a1e1a', 'rgba(10,6,4,.8)', 24); wallT.repeat.set(3, 2);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: wallT, roughness: .9 })); wall.position.set(0, 4, -2.5); wall.receiveShadow = true; G.add(wall);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshPhysicalMaterial({ color: '#060607', roughness: .08, metalness: .3, clearcoat: 1 })); road.rotation.x = -Math.PI / 2; road.position.z = 2.5; G.add(road);
    const word = o.text || 'HOTEL', color = o.color || '#ff3a5a';
    const tex = textTex(word, { w: 1024, h: 256, font: 'bold 170px "DejaVu Sans"', color: '#ffffff' });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sign.position.set(0, 3.2, -2.45); G.add(sign);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.2), new THREE.MeshBasicMaterial({ map: dotTex(), color, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.set(0, 3.2, -2.44); G.add(halo);
    G.add(bx(4.4, 1.3, .08, M('plastic', '#121212', { rough: .9 }), 0, 3.2, -2.52));
    // phản chiếu: bản lật ngược kéo dài, mờ dần (thủ thuật rẻ thay cho Reflector)
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: tex }, col: { value: new THREE.Color(color) }, k: { value: 1 }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform sampler2D map; uniform vec3 col; uniform float k, time; void main(){ float d = 1. - vUv.y; float x = vUv.x + sin(d * 60. + time * 3.) * .006 * d; float a = 0.; for (int i = 0; i < 7; i++){ float v = d * 1.5 - .12 + float(i - 3) * .025 * (.4 + d); a += texture2D(map, vec2(x + float(i - 3) * .003, clamp(v, 0., 1.))).a * step(0., v) * step(v, 1.); } a /= 7.; a *= smoothstep(.75, .1, d) * .7 * k; gl_FragColor = vec4(col * a, 1.); }' }));
    refl.rotation.x = -Math.PI / 2; refl.position.set(0, .01, .55); G.add(refl);
    const pl = ptLight(G, color, 10, [0, 2.4, -1.2], 10, false);
    const pattern = [1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1];
    for (let i = 0; i < 6; i++) G.add(at(new THREE.Mesh(new THREE.CircleGeometry(.3 + i * .1, 16), new THREE.MeshPhysicalMaterial({ color: '#070809', roughness: .02, metalness: .2, clearcoat: 1 })), -3 + i * 1.3, .012, 1 + (i % 3) * .8));
    G.children.slice(-6).forEach(m => m.rotation.x = -Math.PI / 2);
    return { object: G, ownLights: true, env: 'none', view: { pos: [0, 1.4, 6], aim: [0, 1.6, -1], fov: 44 }, times: [0, .25, .5, 1.25],
      update(t) { const on = pattern[Math.floor(t * 8) % pattern.length] * (.85 + .15 * Math.sin(t * 60)); sign.material.opacity = .15 + .85 * on; halo.material.opacity = .4 * on; refl.material.uniforms.k.value = .15 + on; refl.material.uniforms.time.value = t; pl.intensity = 10 * on; } }; } },

  // ------------------------------------------------------------- FX012 đèn xoay cảnh sát
  FX012: { name: 'Đèn xoay cảnh sát quét lên tường và cây (màu theo quốc gia)', build(K, o = {}) {
    const G = room({ wall: '#3a3834', floor: '#1a1a1c', wallZ: -4, w: 30 }); hemi(G, '#1a2030', '#050505', .12);
    trees(G, 8, 2, { rx: [-9, 9], rz: [-3.6, -2.6], col: '#1c2a20' });
    const cols = o.colors || ['#ff1a1a', '#1a4aff'];                              // Mỹ: đỏ/xanh; Nhật: ['#ff1a1a','#ff1a1a']
    const bar = new THREE.Group(); bar.position.set(0, 1.5, 2.5); G.add(bar); bar.add(bx(1.2, .12, .3, M('plastic', '#111'), 0, -.1, 0));
    const spots = cols.map((c, i) => { const s = new THREE.SpotLight(c, 220, 25, .35, .5, 1.4); s.castShadow = true; s.shadow.mapSize.set(512, 512); s.position.set(i ? .35 : -.35, 0, 0); bar.add(s); bar.add(s.target);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), lampM(c, 4)); bulb.position.copy(s.position); bar.add(bulb); return { s, bulb, ph: i * Math.PI }; });
    const car = new THREE.Group(); car.add(rbox(4.4, .7, 1.8, .2, M('plastic', '#0c0c0c', { rough: .3 }), 0, .55, 0)); car.add(rbox(2.2, .55, 1.6, .2, M('plastic', '#0c0c0c', { rough: .3 }), -.2, 1.15, 0)); car.add(rbox(2.0, .4, 1.62, .1, glassM(), -.2, 1.15, 0));
    for (const [x, z] of [[-1.4, .9], [1.4, .9], [-1.4, -.9], [1.4, -.9]]) car.add(cy(.34, .34, .22, M('plastic', '#090909', { rough: .9 }), x, .34, z, 16, 'z'));
    car.position.set(0, 0, 2.5); G.add(car); bar.position.set(-.2, 1.5, 2.5);
    return { object: G, ownLights: true, env: 'none', view: { pos: [3.5, 1.8, 8], aim: [0, 1.6, -2], fov: 46 }, times: [0, .35, .7, 1.05],
      update(t) { for (const q of spots) { const a = t * 6 + q.ph; q.s.target.position.set(Math.sin(a) * 8, -.6, -Math.cos(a) * 8 - 2); const face = Math.max(0, -Math.cos(a)); q.bulb.material.emissiveIntensity = 1 + 5 * Math.pow(Math.max(0, Math.cos(a - 3.14)), 4); } } }; } },

  // ------------------------------------------------------------- FX013 chớp flash máy ảnh
  FX013: { name: 'Chớp flash máy ảnh: lóe trắng rồi lóa mờ', build(K, o = {}) {
    const G = room({ wall: '#2c2a26', floor: '#1e1c1a', wallZ: -3 }); hemi(G, '#3a3a40', '#0a0908', .25);
    const cam = new THREE.Group(); cam.add(rbox(.32, .26, .22, .03, M('plastic', '#141414', { rough: .5 }))); cam.add(cy(.07, .08, .14, M('metal', '#222'), 0, 0, .16, 16, 'z'));
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(.2, .05, .14, 20, 1, true), M('metal', '#d8d8d8', { rough: .15 })); dish.rotation.x = Math.PI / 2; dish.position.set(.25, .2, .1); cam.add(dish);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), lampM('#ffffff', .2)); bulb.position.set(.25, .2, .1); cam.add(bulb);
    cam.position.set(-.8, 1.4, 1.2); cam.rotation.y = -.5; setShadow(cam); G.add(cam);
    G.add(bx(1.6, .9, .8, M('wood', '#3a2a1c'), .8, .45, -1.2)); G.add(bx(.5, .7, .4, M('cloth', '#5a4a3a'), .7, 1.25, -1.2));
    const flash = ptLight(G, '#ffffff', 0, [-.55, 1.6, 1.3], 14, true);
    const ov = overlay('uniform float k, bw; void main(){ vec2 d = vUv - vec2(.4,.55); d.x *= aspect; float bloom = exp(-dot(d,d) * 3.); gl_FragColor = vec4(vec3(1.), clamp(k * (.55 + .45 * bloom) + bw * .0, 0., 1.)); }', { k: { value: 0 }, bw: { value: 0 } }); G.add(ov);
    const ov2 = overlay('uniform float k; void main(){ vec2 d = vUv - .5; d.x *= aspect; float v = smoothstep(.3, .95, length(d)); gl_FragColor = vec4(vec3(.5), k * (.35 + v * .4)); }', { k: { value: 0 } }, { blending: THREE.MultiplyBlending }); ov2.renderOrder = 998;
    ov2.material.blending = THREE.CustomBlending; ov2.material.blendSrc = THREE.DstColorFactor; ov2.material.blendDst = THREE.ZeroFactor; G.add(ov2);
    const env = t => { const u = t % 2.0; return u < .06 ? u / .06 : Math.exp(-(u - .06) * 5); };
    return { object: G, ownLights: true, env: 'none', view: { pos: [1.5, 1.5, 3.5], aim: [0, 1.1, -1], fov: 42 }, times: [0, .05, .25, .7],
      update(t) { const e = env(t); flash.intensity = e * 120; bulb.material.emissiveIntensity = .2 + e * 8; ov.userData.u.k.value = e * .95; ov2.userData.u.k.value = t % 2 > .06 ? Math.min(1, e * 3) * .6 : 0; } }; } },

  // ------------------------------------------------------------- FX014 ánh đèn dầu lay động
  FX014: { name: 'Ánh đèn dầu lay động, bóng rung trên tường', build(K, o = {}) {
    const wt = plankTex('wallp', '#4a3a2a', 'rgba(20,12,6,.5)', 14); wt.repeat.set(2, 1);
    const G = room({ wall: '#4a3a2a', floor: '#2a2018', wallZ: -1.6, wallTex: new THREE.MeshStandardMaterial({ map: wt, roughness: .9 }) }); hemi(G, '#20242e', '#0a0806', .06);
    const table = bx(2.2, .08, 1.0, M('wood', '#3c2a1a'), 0, .8, -.6); G.add(table); for (const [x, z] of [[-1, -.2], [1, -.2], [-1, -1], [1, -1]]) G.add(bx(.06, .8, .06, M('wood', '#2c1e12'), x, .4, z - .0));
    // đèn bão: chân kim loại + bầu kính + ngọn lửa
    const lamp = new THREE.Group(); lamp.position.set(.4, .84, -.5); lamp.add(cy(.1, .12, .1, M('metal', '#3a3020', { rough: .4 }), 0, .05, 0, 16)); lamp.add(cy(.07, .1, .05, M('metal', '#3a3020'), 0, .12, 0, 16));
    const glass = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#fff4e0', roughness: .05, transmission: .9, transparent: true, opacity: .35 })); glass.scale.y = 1.4; glass.position.y = .26; lamp.add(glass);
    lamp.add(cy(.05, .05, .05, M('metal', '#3a3020'), 0, .4, 0, 12)); for (const s of [-1, 1]) lamp.add(tube([s * .1, .1, 0], [s * .1, .44, 0], .006, M('metal', '#3a3020'), 4));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), lampM('#ffb050', 5)); flame.scale.y = 2.4; flame.position.y = .26; lamp.add(flame); G.add(lamp);
    const L = ptLight(G, '#ffa850', 9, [.4, 1.1, -.5], 9, true); L.shadow.mapSize.set(1024, 1024);
    // vật đổ bóng: chai, sách, ly
    G.add(cy(.05, .06, .32, new THREE.MeshPhysicalMaterial({ color: '#2a4a30', roughness: .1, transmission: .3 }), .0, 1.0, -.55, 12)); G.add(cy(.015, .02, .1, M('wood', '#3a2a1c'), .0, 1.2, -.55, 8));
    G.add(bx(.3, .08, .22, M('cloth', '#5a2a1c'), -.4, .88, -.45)); G.add(bx(.28, .06, .2, M('cloth', '#2a3a4a'), -.42, .95, -.47)); G.add(cy(.04, .03, .1, M('metal', '#8a8a8a', { rough: .3 }), .75, .89, -.4, 12));
    setShadow(G);
    return { object: G, ownLights: true, env: 'none', view: { pos: [.2, 1.3, 2.2], aim: [0, 1.05, -1], fov: 44 }, times: [1.57, 2.0, 2.77, .3],
      update(t) { const f = .78 + .3 * Math.sin(t * 13) * Math.sin(t * 5.1) + .1 * Math.sin(t * 29); L.intensity = 11 * f; L.position.set(.4 + Math.sin(t * 7) * .08, 1.1 + Math.sin(t * 11) * .02, -.5 + Math.cos(t * 6) * .06); flame.scale.set(1 + .1 * Math.sin(t * 20), 2.2 + .5 * f, 1); flame.position.x = Math.sin(t * 9) * .006; } }; } },

  // ------------------------------------------------------------- FX015 hơi thở lạnh
  FX015: { name: 'Hơi thở lạnh phả ra trong trời giá', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#4a5a78', '#101318', .45); dirLight(G, '#a8bcd8', .8, [-3, 4, 3], 6);
    G.add(flat(new THREE.Mesh(new THREE.PlaneGeometry(20, 20), M('ground', '#c4ccd6'))));
    // người minh họa trung tính (ma-nơ-canh tối, không danh tính): đầu + vai + mũ len
    const fig = new THREE.Group(); fig.position.set(0, 0, 0);
    const coat = M('cloth', '#2a2e36'), skin = M('skin', '#a88a74');
    fig.add(cy(.3, .38, 1.0, coat, 0, 1.0, 0, 16)); const sh = new THREE.Mesh(new THREE.SphereGeometry(.34, 18, 12), coat); sh.scale.set(1.2, .5, .75); sh.position.y = 1.5; fig.add(sh);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 18, 14), skin); head.scale.set(.9, 1.1, 1); head.position.set(0, 1.72, 0); fig.add(head); fig.add(at(new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), skin), 0, 1.7, .115));
    const hat = new THREE.Mesh(new THREE.SphereGeometry(.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), M('cloth', '#5a2a24')); hat.position.set(0, 1.75, 0); fig.add(hat);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(.1, .05, 8, 16), M('cloth', '#6a6a5a')); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.58; fig.add(scarf);
    fig.rotation.y = Math.PI / 2 - .25; setShadow(fig); G.add(fig);
    const breath = plume({ origin: [.12, 1.67, .03], n: 24, rise: .08, spread: .08, grow: 4, size: .09, wind: [.55, .02, -.1], color: '#eef2f6', life: 1.6, opacity: .7, seed: 3 });
    G.add(breath.group); trees(G, 10, 8, { rz: [-12, -5], snow: true });
    return { object: G, ownLights: true, env: 'night', view: { pos: [.35, 1.72, 1.35], aim: [.35, 1.64, 0], fov: 36 }, times: [.15, .5, 1.0, 1.6],
      update(t, c) { const cyc = t % 3.2; breath.group.visible = true; const inBreath = cyc < 1.6; breath.update(cyc); breath.group.children.forEach(s => { if (!inBreath) s.material.opacity *= Math.max(0, 1 - (cyc - 1.6) / 1.2); });
        if (c && c.scene) { c.scene.fog = new THREE.Fog('#2c3442', 4, 20); c.scene.background = new THREE.Color('#2c3442'); } } }; } },

  // ------------------------------------------------------------- FX016 chữ phấn hiện dần trên tường gạch
  FX016: { name: 'Chữ phấn trắng tự vẽ lên tường gạch, bụi phấn rơi', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#46505e', '#141210', .5); dirLight(G, '#d8dce4', 1.0, [2, 4, 5], 6);
    const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 512; { const g = bc.getContext('2d'), r = rng(9); g.fillStyle = '#3a2a24'; g.fillRect(0, 0, 1024, 512);
      for (let y = 0; y < 16; y++) for (let x = -1; x < 17; x++) { const v = r(); g.fillStyle = `rgb(${110 + v * 40 | 0},${52 + v * 20 | 0},${40 + v * 14 | 0})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${r() * .15})`; g.fillRect(r() * 1024, r() * 512, 2, 2); } }
    const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({ map: bt, roughness: .95 })); wall.position.set(0, 1.5, 0); G.add(wall);
    G.add(flat(new THREE.Mesh(new THREE.PlaneGeometry(10, 6), M('ground', '#2a2622'))));
    const text = o.text || 'AI ĐÃ ĐƯA BELLA VÀO CÂY DU?';
    // chữ phấn vẽ tay: từng ký tự lệch góc/chân chữ/cỡ, nét viền thô dày-mỏng không đều; rồi "rắc" phấn theo hạt: alpha không đều, vệt xước chéo theo hướng kéo phấn, lỗ rỗ
    const tc = document.createElement('canvas'); tc.width = 2048; tc.height = 256; let textW;
    { const mk = document.createElement('canvas'); mk.width = 2048; mk.height = 256; const m = mk.getContext('2d'), rr = rng(17); m.textBaseline = 'middle'; m.lineJoin = 'round'; m.lineCap = 'round'; m.fillStyle = m.strokeStyle = '#fff';
      let x = 40; for (const ch of text) { const sz = 92 + (rr() - .5) * 12; m.font = `${sz | 0}px "DejaVu Sans"`; const adv = m.measureText(ch).width;
        if (ch !== ' ') for (let pass = 0; pass < 3; pass++) { m.save(); m.translate(x + adv / 2 + (rr() - .5) * 3, 128 + (rr() - .5) * 10 + Math.sin(x * .004) * 6); m.rotate((rr() - .5) * .12 - .02); m.lineWidth = 3 + rr() * 5; m.globalAlpha = pass === 0 ? 1 : .6; m.strokeText(ch, -adv / 2 + (rr() - .5) * 2.5, (rr() - .5) * 2.5); if (pass === 0) m.fillText(ch, -adv / 2, 0); m.restore(); }
        x += adv * (.97 + rr() * .1) + (ch === ' ' ? 10 : 2); }
      textW = (x + 30) / 2048;
      const md = m.getImageData(0, 0, 2048, 256).data, g = tc.getContext('2d'), out = g.createImageData(2048, 256), od = out.data, r = rng(3);
      // nhiễu vệt chéo (hướng kéo phấn ~ -25°) dạng giá trị ngẫu nhiên kéo dài
      const grain = new Float32Array(64 * 1024); for (let i = 0; i < grain.length; i++) grain[i] = r();
      const gv = (u, v) => { const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, G2 = (a, b) => grain[((b & 63) * 1024 + (a & 1023))]; return (G2(iu, iv) * (1 - fu) + G2(iu + 1, iv) * fu) * (1 - fv) + (G2(iu, iv + 1) * (1 - fu) + G2(iu + 1, iv + 1) * fu) * fv; };
      for (let y = 0; y < 256; y++) for (let xx = 0; xx < 2048; xx++) { const i = (y * 2048 + xx) * 4, ma = md[i + 3] / 255; if (ma < .02) continue;
        const u = xx * .9 + y * .42, v = y * .9 - xx * .42; const streak = gv(u * .05, v * .9), pit = r() < .2 ? .15 : 1, speck = .55 + r() * .45;
        let a = ma * Math.min(1, Math.max(0, (streak - .22) * 1.8)) * pit * speck; od[i] = 236; od[i + 1] = 236; od[i + 2] = 228; od[i + 3] = Math.min(255, a * 255) | 0; }
      // bụi phấn mờ quanh nét
      for (let k = 0; k < 9000; k++) { const xx = r() * 2048 | 0, y = r() * 256 | 0, i = (y * 2048 + xx) * 4; if (md[i + 3] > 0 || r() < .97) { const j = (Math.min(255, y + 2 + (r() * 6 | 0)) * 2048 + xx) * 4; if (md[i + 3] > 0) { od[j] = od[j + 1] = 236; od[j + 2] = 228; od[j + 3] = Math.max(od[j + 3], 30 + r() * 60 | 0); } } }
      g.putImageData(out, 0, 0); }
    const tt = new THREE.CanvasTexture(tc);
    const chalk = new THREE.Mesh(new THREE.PlaneGeometry(5.4, .68), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: tt }, prog: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform sampler2D map; uniform float prog; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } void main(){ float a = texture2D(map, vUv).a; float edge = prog + (h(vec2(floor(vUv.y * 40.), 1.)) - .5) * .01; a *= smoothstep(edge, edge - .004, vUv.x); gl_FragColor = vec4(vec3(.93,.93,.9), a); }' }));
    chalk.position.set(0, 1.7, .01); G.add(chalk);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .08, 8), M('paper', '#f0f0ea')); tip.rotation.z = .8; G.add(tip);
    const N = 600, D = particles(N, { size: .014, color: '#f0f0ea', opacity: .85 }), dp = D.userData.pos, r = rng(5), S = []; for (let i = 0; i < N; i++) S.push([r(), r(), r(), r()]); G.add(D);
    const pile = particles(160, { size: .02, color: '#e8e8e0', opacity: .7 }), pp = pile.userData.pos; G.add(pile);
    const dur = 4, marks = [.4, 1.5, 2.8];
    return { object: G, ownLights: true, env: 'studio', view: { pos: [.8, 1.6, 3.4], aim: [0, 1.45, 0], fov: 46 }, times: [.4, 1.5, 2.8, 4.6],
      update(t) { const pr = Math.min(1, t / dur) * textW; chalk.material.uniforms.prog.value = pr; const tx = -2.7 + pr * 5.4, ty = 1.7 + Math.sin(t * 25) * .15;
        tip.position.set(tx, ty, .05); tip.visible = t < dur + .3;
        for (let i = 0; i < N; i++) { const [a, b, c, d] = S[i]; // 70% rơi liên tục theo đầu phấn, 30% là "bung" bụi tại các mốc times (lúc phấn gõ mạnh)
          let born, x0; if (d < .7) { born = a * Math.min(t, dur); x0 = -2.7 + Math.min(1, born / dur) * textW * 5.4; } else { const mk = marks[(d * 10 | 0) % 3]; born = mk + a * .15; x0 = -2.7 + Math.min(1, mk / dur) * textW * 5.4; }
          const age = t - born; if (age < 0 || t < .05) { dp[i * 3 + 1] = -5; continue; }
          const y = 1.7 + (c - .5) * .25 - (.06 + c * .1) * age - .45 * age * age * (.3 + c * .4); const dx = (b - .5) * (.06 + age * .12) + Math.sin(age * 3 + i) * .02 * age;
          dp.set([x0 + dx, Math.max(.012, y), .03 + c * .08 + age * .02], i * 3); }
        D.geometry.attributes.position.needsUpdate = true;
        for (let i = 0; i < 160; i++) { const f = i / 160; const show = f * dur * 1.1 < t; pp.set(show ? [-2.7 + (f + (S[i][1] - .5) * .02) * textW * 5.4, .012 + S[i][2] * .01, .05 + S[i][0] * .12] : [0, -5, 0], i * 3); } pile.geometry.attributes.position.needsUpdate = true;
        D.geometry.attributes.position.needsUpdate = true; } }; } },

  // ------------------------------------------------------------- FX017 tách lớp sự thật / truyền thuyết
  FX017: { name: 'Màn hình tách đôi: sự thật (màu) / truyền thuyết (sepia)', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#8aa0b8', '#2a2420', .7); dirLight(G, '#ffe8c8', 1.6, [-4, 6, 5], 10);
    // cảnh minh họa: hải đăng thu nhỏ trên đảo đá
    const isl = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 2), M('stone', '#4a4a44')); isl.scale.set(1.4, .4, 1); G.add(isl);
    G.add(cy(.45, .6, 3.2, M('stone', '#e0dcd2'), 0, 2.3, 0, 20)); G.add(cy(.38, .38, .5, glassM(), 0, 4.1, 0, 14)); G.add(at(new THREE.Mesh(new THREE.ConeGeometry(.5, .5, 14), M('metal', '#7a1a14')), 0, 4.6, 0));
    G.add(at(new THREE.Mesh(new THREE.BoxGeometry(1, .7, .8), M('stone', '#d8d2c4')), 1.1, 1.1, .3));
    const sea = waterPlane({ size: 80, seg: 50, color: '#2a4a5c', amp: .12 }); sea.mesh.position.y = .1; G.add(sea.mesh); setShadow(G);
    const labelL = textTex('SỰ THẬT', { w: 512, h: 128, font: 'bold 64px "DejaVu Sans"', color: '#eaf6ee', bg: 'rgba(20,90,60,.85)' }), labelR = textTex('TRUYỀN THUYẾT', { w: 512, h: 128, font: 'bold 56px "DejaVu Sans"', color: '#2a1a08', bg: 'rgba(230,190,110,.9)' });
    const ov = overlay(`uniform float split, lab; uniform sampler2D tl, tr;
      void main(){ vec4 o = vec4(0.); float right = step(split, vUv.x);
        o = vec4(vec3(.66,.47,.25), right * .42);                                                      // phủ màu sepia nửa phải
        float line = smoothstep(.003, .0, abs(vUv.x - split)); o = mix(o, vec4(1.,1.,1.,1.), line * .9);
        vec2 a = (vUv - vec2(.06, .82)) / vec2(.24, .08); if (a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) { vec4 t = texture2D(tl, a); o = mix(o, vec4(t.rgb, 1.), t.a * lab); }
        vec2 b = (vUv - vec2(split + .05, .82)) / vec2(.28, .08); if (b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) { vec4 t = texture2D(tr, b); o = mix(o, vec4(t.rgb, 1.), t.a * lab); }
        float g = fract(sin(dot(vUv * 800. + time, vec2(12.9898,78.233))) * 43758.5453); o.a += right * (g - .5) * .06;
        gl_FragColor = o; }`, { split: { value: 1 }, lab: { value: 0 }, tl: { value: labelL }, tr: { value: labelR } }); G.add(ov);
    return { object: G, ownLights: true, env: 'day', view: { pos: [0, 3, 12], aim: [0, 2.2, 0], fov: 40 }, times: [0, .8, 1.6, 3],
      update(t) { sea.update(t); ov.userData.u.split.value = 1 - .5 * smooth(0, 1.6, t); ov.userData.u.lab.value = smooth(1.2, 2.2, t); ov.userData.u.time.value = t; } }; } },

  // ------------------------------------------------------------- FX018 hologram ADN
  FX018: { name: 'Hologram chuỗi xoắn kép ADN phát sáng xoay chậm', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#102030', '#020306', .25);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshPhysicalMaterial({ color: '#020305', roughness: .15, metalness: .5 })); floor.rotation.x = -Math.PI / 2; G.add(floor);
    const helix = new THREE.Group(); helix.position.y = 1.6; G.add(helix);
    const N = 44, H = 2.8, R = .42, sg = new THREE.SphereGeometry(.045, 10, 8);
    const mA = new THREE.MeshBasicMaterial({ color: '#5fd0ff', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }), mB = new THREE.MeshBasicMaterial({ color: '#9f7bff', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
    const rung = new THREE.MeshBasicMaterial({ color: '#4ab8ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false });
    const iA = new THREE.InstancedMesh(sg, mA, N), iB = new THREE.InstancedMesh(sg, mB, N), Mx = new THREE.Matrix4();
    for (let i = 0; i < N; i++) { const y = -H / 2 + H * i / (N - 1), a = i * .42; const pA = [Math.cos(a) * R, y, Math.sin(a) * R], pB = [-pA[0], y, -pA[2]];
      Mx.makeTranslation(...pA); iA.setMatrixAt(i, Mx); Mx.makeTranslation(...pB); iB.setMatrixAt(i, Mx); if (i % 2 === 0) { const t = tube(pA, pB, .012, rung, 6); helix.add(t); } }
    helix.add(iA, iB);
    const strand = (sgn, m) => { const pts = []; for (let i = 0; i <= 120; i++) { const u = i / 120, y = -H / 2 + H * u, a = u * (N - 1) * .42; pts.push(new THREE.Vector3(sgn * Math.cos(a) * R, y, sgn * Math.sin(a) * R)); }
      return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .014, 6), m); };
    helix.add(strand(1, mA), strand(-1, mB));
    const nodes = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['A-T', 'G-C', 'STR', 'SNP', 'Y-DNA', 'mtDNA'][i], { w: 256, h: 96, font: 'bold 52px "DejaVu Sans Mono"', color: '#9fe4ff', glow: 10 }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.set(.5, .19, 1); G.add(s); nodes.push({ s, a: i / 6 * 6.28, y: .6 + i * .4 }); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .008, 6, 64), rung); ring.rotation.x = Math.PI / 2; G.add(ring);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.0, .08, 40), new THREE.MeshBasicMaterial({ color: '#103048' })); base.position.y = .04; G.add(base);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#2a8acc', transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(3, 4, 1); glow.position.y = 1.6; G.add(glow);
    ptLight(G, '#3aa0ff', 6, [0, 1.6, .5], 6, false);
    return { object: G, ownLights: true, env: 'none', view: { pos: [0, 1.7, 4.2], aim: [0, 1.5, 0], fov: 42 }, times: [0, 1, 2, 3],
      update(t) { helix.rotation.y = t * .6; ring.position.y = .2 + ((t * .7) % 1) * 2.8; ring.material.opacity = .35; for (const q of nodes) { const a = q.a + t * .4; q.s.position.set(Math.cos(a) * 1.25, q.y, Math.sin(a) * 1.25); q.s.material.opacity = .5 + .5 * Math.sin(t * 2 + q.a); } } }; } },

  // ------------------------------------------------------------- FX019 chớp sáng xa trên trời
  FX019: { name: 'Chớp sáng xa ở chân trời, rọi sáng mây', build(K, o = {}) {
    const G = new THREE.Group(); const hm = hemi(G, '#1a2234', '#06070a', .25);
    const hills = new THREE.Mesh(new THREE.PlaneGeometry(200, 60, 80, 1), M('ground', '#07090c')); const hp = hills.geometry.attributes.position; for (let i = 0; i < hp.count; i++) if (hp.getY(i) > 0) hp.setY(i, 2 + noise1(hp.getX(i) * .08, 3) * 4 + noise1(hp.getX(i) * .3, 4)); hills.position.set(0, -2, -60); G.add(hills);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshBasicMaterial({ color: '#06070a' })); ground.rotation.x = -Math.PI / 2; G.add(ground);
    const clouds = new THREE.Group(), r = rng(4), CM = []; for (let i = 0; i < 40; i++) { const m = new THREE.SpriteMaterial({ map: puffTex(), color: '#2a3040', transparent: true, opacity: .9, depthWrite: false }); const s = new THREE.Sprite(m); const sc = 18 + r() * 25; s.scale.set(sc * 1.8, sc * .6, 1); s.position.set(-90 + r() * 180, 16 + r() * 14, -80 - r() * 40); clouds.add(s); CM.push({ m, d: Math.abs(s.position.x - 20) }); } G.add(clouds);
    // tia chớp: đường gấp khúc ngẫu nhiên (tạo lại cho mỗi cú chớp)
    const bolt = new THREE.Group(); G.add(bolt); const bm = new THREE.LineBasicMaterial({ color: '#e8f0ff', transparent: true, opacity: 1 });
    const mkBolt = seed => { bolt.clear(); const rr = rng(seed); const segs = []; const go = (p, dir, len, depth) => { let q = p.slice(); for (let i = 0; i < len; i++) { const n = [q[0] + (rr() - .5) * 3 + dir * .6, q[1] - 1.6 - rr() * 1.2, q[2]]; segs.push([q, n]); if (depth < 2 && rr() < .18) go(n, (rr() - .5) * 2, 3 + rr() * 4 | 0, depth + 1); q = n; } };
      go([20, 30, -100], 0, 16, 0); bolt.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs.flat().map(p => new THREE.Vector3(...p))), bm)); };
    mkBolt(1);
    const flashL = new THREE.PointLight('#c8d8ff', 0, 400, 1.2); flashL.position.set(20, 30, -90); G.add(flashL);
    const strikes = [[.8, 1], [2.75, 2], [5.2, 3]];
    return { object: G, ownLights: true, env: 'night', view: { pos: [0, 2, 10], aim: [5, 10, -60], fov: 50 }, times: [.3, .85, 1.0, 2.8],
      update(t, c) { let f = 0, seed = 0; for (const [s, sd] of strikes) { const u = t - s; if (u >= 0 && u < .6) { const v = u < .05 ? 1 : u < .12 ? .3 : u < .17 ? .9 : Math.exp(-(u - .17) * 10) * .6; if (v > f) { f = v; seed = sd; } } }
        bolt.visible = f > .5; if (seed) mkBolt(seed); bm.opacity = f; flashL.intensity = f * 3500; hm.intensity = .25 + f * .6;
        for (const q of CM) q.m.color.set('#2a3040').lerp(new THREE.Color('#b8c4e8'), f * Math.max(0, 1 - q.d / 120));
        if (c && c.scene) { const sky = new THREE.Color('#0c1018').lerp(new THREE.Color('#3a4868'), f * .7); c.scene.background = sky; c.scene.fog = new THREE.Fog(sky, 60, 220); } } }; } },

  // ------------------------------------------------------------- FX020 nhấp nháy máy chiếu cổ
  FX020: { name: 'Nhấp nháy máy chiếu cổ: rung khung, đốm cháy, tốc độ không đều', build(K, o = {}) {
    const G = room({ wall: '#6a6050', floor: '#3c342a' }); hemi(G, '#d0c4ac', '#2a241c', 1.0); dirLight(G, '#fff0d8', 1.2, [2, 6, 4], 8);
    G.add(bx(1.6, 2.2, .08, M('wood', '#4a3220'), -1.2, 1.1, -3.4)); G.add(cy(.25, .25, .9, M('wood', '#5a3d24'), 1.2, .45, -1.6, 14)); G.add(bx(.8, .05, .8, M('wood', '#5a3d24'), 1.2, .92, -1.6));
    const ov = overlay(`uniform float burn;
      void main(){ float fr = floor(time * 18.); vec2 uv = vUv;
        float fl = .25 * hash(vec2(fr, 3.)) + .1 * sin(time * 50.);                                      // độ sáng giật
        float g = hash(floor(uv * vec2(640., 360.)) + vec2(fr * 3.7, fr)) - .5;
        float sc = 0.; for (int i = 0; i < 4; i++){ float fi = float(i); float x = hash(vec2(fr * .21 + fi * 1.3, fi)); sc += step(.5, hash(vec2(fr + fi, 9.))) * smoothstep(.002, .0, abs(uv.x - x)); }
        float spots = 0.; for (int i = 0; i < 3; i++){ float fi = float(i); vec2 c = vec2(hash(vec2(fr, fi)), hash(vec2(fi, fr))); float r = .01 + .05 * hash(vec2(fr * fi, 2.)); vec2 d = uv - c; d.x *= aspect;
          spots += step(.8, hash(vec2(fr, fi + 20.))) * smoothstep(r, r * .3, length(d) + fbm(uv * 30. + fi) * .02); }
        vec2 d = uv - .5; d.x *= aspect; float vig = smoothstep(.35, .95, length(d));
        vec2 bc = (uv - vec2(.68, .42)) * vec2(aspect, 1.); float bv = length(bc) + (fbm(uv * 9.) - .5) * .16; float br = burn * .55;
        float hole = smoothstep(br, br - .02, bv) * step(.001, burn); float ring = smoothstep(br + .035, br, bv) * (1. - hole) * step(.001, burn); float chr = smoothstep(br + .13, br + .03, bv) * (1. - hole - ring) * step(.001, burn);
        vec3 col = vec3(1.,.96,.88); float a = clamp(abs(g) * .3 + sc * .6 + vig * .7 + max(fl, 0.) * .5, 0., 1.);
        col = mix(col * step(0., fl) + vec3(.05,.04,.03) * (1. - step(0., fl)), vec3(1.,.97,.9), sc);
        col = mix(col, vec3(.05,.03,.02), vig);
        vec4 o = vec4(col, a); o = mix(o, vec4(1., .95, .8, .95), spots * .9);
        o = mix(o, vec4(.22, .1, .03, .85), chr); o = mix(o, vec4(1., .5, .12, 1.), ring); o = mix(o, vec4(1., .98, .92, 1.), hole);
        gl_FragColor = o; }`, { burn: { value: 0 } }); G.add(ov);
    let cam0;
    return { object: G, ownLights: true, env: 'studio', view: { pos: [0, 1.6, 3.5], aim: [0, 1.3, -2], fov: 42 }, times: [0, .44, 1.06, 2.2],
      update(t, c) { ov.userData.u.time.value = t; ov.userData.u.burn.value = smooth(1.6, 2.6, t) * .9;
        if (c && c.camera) { cam0 ||= c.camera.position.clone(); const fr = Math.floor(t * 18); const j = (Math.sin(fr * 12.9898) * 43758.5453) % 1; c.camera.position.set(cam0.x + (j - .5) * .02, cam0.y + Math.sin(fr * 3.1) * .015, cam0.z); c.camera.lookAt(0, 1.3, -2); } } }; } },

  // ------------------------------------------------------------- FX021 bóng người dài trên tường
  FX021: { name: 'Bóng người dài méo trên tường (không lộ chủ thể)', build(K, o = {}) {
    const G = room({ wall: '#4a4640', floor: '#2a2824', wallZ: -2, w: 20 }); hemi(G, '#20242c', '#080808', .08);
    const L = new THREE.SpotLight('#ffd8a8', 160, 30, .7, .4, 1.3); L.position.set(5, .5, 6); L.target.position.set(-1, 1.6, -2); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -.0005; G.add(L, L.target);
    // ma-nơ-canh ngoài khung hình (chỉ đổ bóng): khung cửa che, camera không thấy
    const fig = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#222' }); const cap = (r, l, y) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); c.position.y = y; fig.add(c); return c; };
    cap(.18, .6, 1.25); const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), m); head.position.y = 1.78; fig.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .02, 16), m); hat.position.y = 1.88; fig.add(hat); fig.add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .14, 14), m)).position.y = 1.95;
    const legs = [cap(.07, .7, .45), cap(.07, .7, .45)]; legs[0].position.x = -.1; legs[1].position.x = .1; const arms = [cap(.05, .55, 1.25), cap(.05, .55, 1.25)]; arms[0].position.x = -.26; arms[1].position.x = .26;
    const coat = new THREE.Mesh(new THREE.ConeGeometry(.36, 1.0, 12, 1, true), m); coat.position.y = .9; fig.add(coat);
    fig.traverse(c => { if (c.isMesh) { c.castShadow = true; c.material = m; } }); m.colorWrite = false; m.depthWrite = false;   // vô hình với camera, vẫn đổ bóng
    G.add(fig);
    G.add(bx(.25, 3, .3, M('wood', '#2a2016'), 2.2, 1.5, -.5)); G.add(bx(.6, 1, .6, M('wood', '#3a2a1c'), -2.5, .5, -1.4));
    return { object: G, ownLights: true, env: 'none', view: { pos: [-1.5, 1.6, 4.5], aim: [-.5, 1.6, -2], fov: 46 }, times: [0, 1.5, 3, 4.5],
      update(t) { const u = t / 4.5; fig.position.set(3.4 - u * 2.2, 0, 3.2 - u * 1.0); fig.rotation.y = -1.2; const w = Math.sin(t * 4); legs[0].rotation.x = w * .35; legs[1].rotation.x = -w * .35; arms[0].rotation.x = -w * .3; arms[1].rotation.x = w * .3; fig.position.y = Math.abs(Math.sin(t * 4)) * .03; } }; } },

  // ------------------------------------------------------------- FX022 mặt nước gợn đêm
  FX022: { name: 'Mặt hồ đêm gợn lăn tăn phản chiếu trăng', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#1a2438', '#05060a', .2); const moonL = dirLight(G, '#cdd8ee', .7, [0, 10, -40], 30);
    const sky = skyDome('#03050c', '#121a30', '#050608', [0, .25, -1], '#2a3450', .006); sky.userData.u.stars.value = .8; G.add(sky);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: '#cdd4e6', fog: false })); moon.position.set(0, 26, -110); G.add(moon);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#5a6890', transparent: true, opacity: .22, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(16, 16, 1); halo.position.copy(moon.position); G.add(halo);
    const g = new THREE.PlaneGeometry(120, 120, 160, 160); g.rotateX(-Math.PI / 2); const p = g.attributes.position, base = Float32Array.from(p.array);
    const water = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#03050a', roughness: .3, metalness: .5, clearcoat: 1, clearcoatRoughness: .04 })); G.add(water);
    const shore = new THREE.Mesh(new THREE.PlaneGeometry(200, 30, 60, 1), M('ground', '#06080a')); const sp = shore.geometry.attributes.position; for (let i = 0; i < sp.count; i++) if (sp.getY(i) > 0) sp.setY(i, 15 + 3 + noise1(sp.getX(i) * .05, 2) * 5); shore.position.set(0, -15, -60); G.add(shore);
    trees(G, 30, 11, { rx: [-50, 50], rz: [-62, -56], col: '#05070a' });
    // lấp lánh trên dải trăng
    const N = 500, S = particles(N, { size: .12, color: '#e8eeff', additive: true }), spos = S.userData.pos, r = rng(2), seeds = []; for (let i = 0; i < N; i++) seeds.push([(r() - .5) * (2 + r() * 8), -r() * 55, r() * 6.28]); G.add(S);
    const step = t => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.array[i * 3 + 1] = .05 * Math.sin(x * 1.1 + t * 1.3) + .04 * Math.sin(z * 1.7 - t * 1.1 + x * .3) + .03 * Math.sin((x + z) * 2.3 + t * 2.1); }
      p.needsUpdate = true; g.computeVertexNormals();
      for (let i = 0; i < N; i++) { const [x, z, ph] = seeds[i]; spos.set([x * (1 + -z / 30), .06, z], i * 3); } S.geometry.attributes.position.needsUpdate = true; S.material.opacity = .6 + .4 * Math.sin(t * 7); };
    const col = new Float32Array(N * 3); S.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); S.material.vertexColors = true;
    step(0);
    return { object: G, ownLights: true, env: 'night', view: { pos: [0, 2.2, 8], aim: [0, 4, -60], fov: 50 }, times: T4,
      update(t, c) { step(t); for (let i = 0; i < N; i++) { const k = Math.max(0, Math.sin(t * 6 + seeds[i][2] * 3 + i)); col.set([k, k, k * 1.05], i * 3); } S.geometry.attributes.color.needsUpdate = true;
        if (c && c.scene) { c.scene.fog = new THREE.Fog('#070a14', 30, 130); c.scene.background = new THREE.Color('#070a14'); } } }; } },

  // ------------------------------------------------------------- FX023 chuyển cảnh giấy cũ cháy viền
  FX023: { name: 'Chuyển cảnh: khung hình như giấy cũ cháy xém viền, lộ cảnh mới', build(K, o = {}) {
    const G = room({ wall: '#2a3440', floor: '#1a2028' }); hemi(G, '#6a7a90', '#141820', .7); dirLight(G, '#d8e4f0', 1.2, [3, 6, 4], 8);
    G.add(cy(.4, .4, 2, M('stone', '#7a8088'), 0, 1, -1.5, 20)); G.add(at(new THREE.Mesh(new THREE.SphereGeometry(.5, 18, 12), M('metal', '#b8a060', { rough: .3 })), 0, 2.4, -1.5));
    // ảnh "cảnh cũ" vẽ trên giấy: tông sepia, khung trắng
    const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 576; { const g = pc.getContext('2d'), r = rng(5); const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, '#c9b48e'); gr.addColorStop(1, '#8a7452'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
      g.fillStyle = '#5a4630'; g.fillRect(0, 380, 1024, 196); g.fillStyle = '#4a3a28'; for (let i = 0; i < 9; i++) { g.fillRect(80 + i * 110, 230 - (i % 3) * 30, 70, 160 + (i % 3) * 30); g.fillRect(70 + i * 110, 220 - (i % 3) * 30, 90, 16); }
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(60,40,20,${r() * .12})`; g.fillRect(r() * 1024, r() * 576, 2, 2); } g.strokeStyle = '#efe6d2'; g.lineWidth = 28; g.strokeRect(14, 14, 996, 548); }
    const ptx = new THREE.CanvasTexture(pc); ptx.colorSpace = THREE.SRGBColorSpace;
    const ov = overlay(`uniform float prog; uniform sampler2D img;
      void main(){ vec2 uv = vUv; float n = fbm(uv * 5.) * .6 + fbm(uv * 17.) * .4;
        vec2 d = uv - .5; d.x *= aspect; float r = length(d) / 1.05;                          // cháy từ viền vào tâm
        float th = 1. - prog * 1.35;  float v = r + (n - .5) * .35;
        float paper = step(v, th); float edge = smoothstep(th - .05, th, v) * paper; float glow = smoothstep(th + .025, th, v) * (1. - paper);
        vec3 c = texture2D(img, uv).rgb; c = mix(c, vec3(.25,.12,.04), edge * 1.2); c = mix(c, vec3(.02), smoothstep(th - .015, th, v) * paper);
        vec4 o = vec4(c, paper); o = mix(o, vec4(1.,.55,.12, 1.), glow * .95);
        gl_FragColor = o; }`, { prog: { value: 0 }, img: { value: ptx } }); G.add(ov);
    const N = 120, E = particles(N, { size: .03, color: '#ffa040', additive: true }), ep = E.userData.pos, r = rng(3), S = []; for (let i = 0; i < N; i++) S.push([r() * 6.28, r(), r()]); G.add(E);
    return { object: G, ownLights: true, env: 'studio', view: { pos: [0, 1.6, 3.5], aim: [0, 1.4, -1.5], fov: 42 }, times: [0, .9, 1.7, 2.6],
      update(t) { const pr = smooth(.1, 2.6, t); ov.userData.u.prog.value = pr; ov.userData.u.time.value = t;
        for (let i = 0; i < N; i++) { const [a, b, c] = S[i]; const rad = (1.7 - pr * 1.7) * (1 + b * .2); ep.set([Math.cos(a) * rad * 1.6, 1.6 + Math.sin(a) * rad * .9 + c * .3 * ((t * 2) % 1), 1.4], i * 3); }
        E.geometry.attributes.position.needsUpdate = true; E.visible = pr > .05 && pr < .97; } }; } },

  // ------------------------------------------------------------- FX024 băng giá lan trên kính
  FX024: { name: 'Hoa văn băng giá lan dần trên kính cửa sổ', build(K, o = {}) {
    const G = new THREE.Group(); hemi(G, '#4a5a78', '#101318', .4); dirLight(G, '#b0c4e0', .8, [-4, 6, -6], 10);
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M('ground', '#b8c2ce')); snow.rotation.x = -Math.PI / 2; snow.position.z = -10; G.add(snow); trees(G, 14, 6, { rz: [-20, -7], snow: true });
    const frame = new THREE.Group(); const wood = M('wood', '#3a2a1c'); frame.add(bx(2.6, .12, .12, wood, 0, 2.6, 0)); frame.add(bx(2.6, .12, .12, wood, 0, .5, 0)); frame.add(bx(.12, 2.2, .12, wood, -1.25, 1.55, 0)); frame.add(bx(.12, 2.2, .12, wood, 1.25, 1.55, 0)); frame.add(bx(.06, 2.0, .08, wood, 0, 1.55, 0)); frame.add(bx(2.4, .06, .08, wood, 0, 1.55, 0)); G.add(frame);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6, 1, 1), M('stone', '#2a2420')); wall.position.set(0, 1.5, .08);
    const hole = new THREE.Shape([new THREE.Vector2(-5, -3), new THREE.Vector2(5, -3), new THREE.Vector2(5, 3), new THREE.Vector2(-5, 3)]); hole.holes.push(new THREE.Path([new THREE.Vector2(-1.3, -1.05), new THREE.Vector2(-1.3, 1.15), new THREE.Vector2(1.3, 1.15), new THREE.Vector2(1.3, -1.05)]));
    const wm = new THREE.Mesh(new THREE.ShapeGeometry(hole), M('stone', '#2a2420')); wm.position.set(0, 1.5, .08); G.add(wm);
    const frost = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { prog: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float prog; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p = p * 2.1 + vec2(1.7, 9.2); a *= .5; } return s; }
        float fern(vec2 p){ float s = 0.; for (int i = 0; i < 4; i++){ p = abs(fract(p * 1.9) - .5); s += smoothstep(.06, .0, min(p.x, p.y) - .002) * .4; } return s; }
        void main(){ vec2 uv = vUv; float e = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)); float grow = prog * .36;
          float f = fb(uv * 7.); float front = e - grow + (f - .5) * .18;
          float cover = smoothstep(.02, -.02, front); float cryst = fern(uv * 6. + f * 2.) * smoothstep(.1, -.02, front);
          float a = cover * (.28 + .32 * fb(uv * 30.)) * (.5 + .5 * smoothstep(.0, .2, grow - e + .1)) + cryst * .55; vec3 c = vec3(.86, .92, 1.);
          gl_FragColor = vec4(c, clamp(a, 0., .85)); }` }));
    frost.position.set(0, 1.55, .02); G.add(frost);
    const glassP = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0), new THREE.MeshPhysicalMaterial({ color: '#a8b8c8', roughness: .05, transparent: true, opacity: .12 })); glassP.position.set(0, 1.55, .0); G.add(glassP);
    const fall = boxParticles(1500, [-10, 10, 0, 8, -20, -2], { size: .06, color: '#eef2f8', opacity: .8, vel: [.5, -1, 0], seed: 9 }); G.add(fall); setShadow(frame);
    return { object: G, ownLights: true, env: 'night', view: { pos: [0, 1.6, 2.6], aim: [0, 1.55, 0], fov: 50 }, times: [0, 1.5, 3, 4.5],
      update(t, c) { frost.material.uniforms.prog.value = smooth(0, 4.5, t); fall.userData.step(t); if (c && c.scene) { c.scene.fog = new THREE.Fog('#2c3646', 6, 30); c.scene.background = new THREE.Color('#2c3646'); } } }; } },

  // ------------------------------------------------------------- FX025 hoàng hôn chuyển đêm (time-lapse) — tái dùng skyDome của engine
  FX025: { name: 'Hoàng hôn chuyển đêm (time-lapse bầu trời)', build(K, o = {}) {
    const G = new THREE.Group(); const hm = hemi(G, '#c88a60', '#2a1e18', .6); const sun = dirLight(G, '#ffb070', 1.6, [-30, 4, -40], 30);
    const sky = skyDome('#3a4a7a', '#f2864a', '#2a1e1a', [-.3, .06, -1], '#ffcf8a', .06); G.add(sky);
    const hills = new THREE.Mesh(new THREE.PlaneGeometry(300, 40, 120, 1), M('ground', '#0c0a0a')); const hp = hills.geometry.attributes.position; for (let i = 0; i < hp.count; i++) if (hp.getY(i) > 0) hp.setY(i, 20 + 2 + noise1(hp.getX(i) * .04, 7) * 7 + noise1(hp.getX(i) * .15, 8) * 2); hills.position.set(0, -20, -90); G.add(hills);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 200), M('ground', '#151210')); ground.rotation.x = -Math.PI / 2; G.add(ground);
    trees(G, 20, 4, { rx: [-30, 30], rz: [-40, -25], col: '#0a0a0a' });
    const houses = new THREE.Group(); const win = []; for (let i = 0; i < 4; i++) { const h = bx(4, 3, 4, M('stone', '#1a1614'), -12 + i * 7, 1.5, -28 - (i % 2) * 5); houses.add(h); const w = bx(.8, .8, .05, lampM('#ffcf7a', 0), -12 + i * 7, 1.8, -25.95 - (i % 2) * 5); houses.add(w); win.push(w); } G.add(houses);
    const C = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
    return { object: G, ownLights: true, env: 'none', view: { pos: [0, 2, 10], aim: [-4, 6, -60], fov: 55 }, times: [0, 1, 2, 3],
      update(t, c) { const u = Math.min(1, t / 3); const U = sky.userData.u;
        U.top.value.copy(u < .5 ? C('#3a4a7a', '#1c2450', u * 2) : C('#1c2450', '#04060e', (u - .5) * 2)); U.hor.value.copy(u < .5 ? C('#f2864a', '#8a3a4a', u * 2) : C('#8a3a4a', '#0c1224', (u - .5) * 2));
        U.sunDir.value.set(-.3, .06 - u * .25, -1).normalize(); U.sunCol.value.copy(C('#ffcf8a', '#000000', Math.min(1, u * 1.6))); U.stars.value = smooth(.55, 1, u);
        sun.intensity = 1.6 * (1 - smooth(0, .6, u)); hm.color.copy(C('#c88a60', '#1a2238', u)); hm.intensity = .6 - .4 * u; win.forEach((w, i) => w.material.emissiveIntensity = smooth(.4 + i * .08, .6 + i * .08, u) * 2.5);
        if (c && c.scene) { const f = u < .5 ? C('#d08a64', '#4a3048', u * 2) : C('#4a3048', '#060a14', (u - .5) * 2); c.scene.fog = new THREE.Fog(f, 40, 160); } } }; } },
};
