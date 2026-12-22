// HC001–HC030 · hoạt cảnh nhân vật (clip chuyển động theo t, lặp vòng được). Dùng lại nhân vật NV (nv.js CAST + buildChar,
// tương đương K.get('NVxxx') nhưng cho phép đổi đạo cụ/tư thế) và rig kinhdi/lib/human.js (pose/walkPose/keyPose...).
// Quy ước: minh họa trung tính — không mô phỏng hành vi tấn công, không thi thể/thương tích; hiện trường luôn ngoài khung.
import * as THREE from 'three';
import { pose, idlePose, walkPose, runPose, keyPose, addPose, mixPose, lookAt, blink, prop, holdProp, stageFloor, backdrop, M } from './lib/human.js';
import { CAST, buildChar } from './nv.js';
import { OUTFIT } from './tp.js';

const TAU = Math.PI * 2, sm = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pulse = (t, a, b, T) => { const u = ((t % T) + T) % T; return u < a || u > b ? 0 : Math.sin((u - a) / (b - a) * Math.PI); };

// ---------------------------------------------------------------------------------------- nhân vật / cảnh
function actor(K, id, extra = {}, sub = null) {
  const spec = sub != null ? CAST[id].group[sub] : CAST[id];
  const ch = buildChar(K, { ...spec, x: 0, ry: 0, ...extra }), g = new THREE.Group(); g.add(ch); g.userData.ch = ch; return g;
}
const C = g => g.userData.ch, HH = g => g.userData.ch.userData.H;
function stage(K, o = {}) {
  const root = new THREE.Group();
  if (o.floor !== false) root.add(stageFloor(K, { c: o.floorC || '#2a2b2e', ground: o.ground || 'ground' }));
  if (o.wall !== false) root.add(backdrop(K, { c: o.wallC || '#1c1f25' }));
  return root;
}
const straight = P => ({ ...P, hips: [0, 0, 0], spine: [P.spine[0], 0, 0], chest: [P.chest[0], 0, 0] });
// ngồi ghế (hông ~0,47 m), thân hơi đổ trước
const sitP = (g, o = {}) => ({ ...addPose(straight(HH(g).base), { hipL: [-1.5, -.12, .02], hipR: [-1.5, .05, -.02], kneeL: [1.45 - .16, 0, 0], kneeR: [1.45 - .02, 0, 0], ankleL: [.14, -.15, .05], ankleR: [.06, .1, -.03], spine: [o.lean ?? .1, 0, 0] }), hipsY: -.45 });
// ngồi xếp bằng trên đất
const crossP = g => ({ ...addPose(straight(HH(g).base), { hipL: [-1.35, -.67, .68], hipR: [-1.37, .6, -.71], kneeL: [1.94, 0, 0], kneeR: [2.08, 0, 0], ankleL: [.38, -.15, .05], ankleR: [.3, .1, -.03], spine: [.18, 0, 0] }), hipsY: -.8 });
const hideSkirts = g => { const H = HH(g); if (H.coatSkirt) H.coatSkirt.visible = false; };
const mat = (K, kind, c, o) => M(K, kind, c, o);
const box = (K, w, h, d, kind, c, p = [0, 0, 0], r = null) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(K, kind, c)); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (K, rt, rb, h, kind, c, p = [0, 0, 0], r = null, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(K, kind, c)); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = m.receiveShadow = true; return m; };

// thử đạo cụ DC thật (dc.js) nếu đã có, chuẩn hóa theo bbox; nếu lỗi dùng bản cục bộ
async function dcOr(K, id, height, fallback) {
  // dc.js đang được tác nhân khác dựng (preview có sàn/phông riêng) → hiện dùng bản cục bộ; bật lại khi DC có cờ 'bare'
  if (!globalThis.HC_USE_DC) { const f = fallback(); f.userData.dc = null; return f; }
  try { const B = await K.get(id); const o = B.object || B; const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3());
    if (!(sz.y > 1e-3) || !isFinite(sz.y)) throw 0; const w = new THREE.Group(); o.position.sub(new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2)); w.add(o); w.scale.setScalar(height / sz.y); w.userData.dc = id; return w; }
  catch (e) { const f = fallback(); f.userData.dc = null; return f; }
}
function desk(K, { w = 1.2, d = .62, h = .74, c = '#4a3324' } = {}) {
  const g = new THREE.Group(); g.add(box(K, w, .04, d, 'wood', c, [0, h - .02, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(K, .045, h - .04, .045, 'wood', c, [sx * (w / 2 - .05), (h - .04) / 2, sz * (d / 2 - .05)]));
  return g;
}
function chair(K, { h = .46, c = '#3b2a1e' } = {}) {
  const g = new THREE.Group(); g.add(box(K, .44, .04, .42, 'wood', c, [0, h, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(K, .035, h, .035, 'wood', c, [sx * .19, h / 2, sz * .18]));
  g.add(box(K, .44, .45, .035, 'wood', c, [0, h + .24, -.2])); return g;
}
function lampLocal(K) {
  const g = new THREE.Group(); g.add(cyl(K, .07, .08, .02, 'metal', '#2f3a33', [0, .01, 0]), cyl(K, .008, .008, .36, 'metal', '#2f3a33', [0, .19, 0]));
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.11, .1, 18, 1, true), mat(K, 'metal', '#24513a', { side: THREE.DoubleSide })); sh.position.set(.08, .36, 0); sh.rotation.z = .5; g.add(sh);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), mat(K, 'emissive', '#ffe2a8')); b.position.set(.1, .33, 0); g.add(b); return g;
}
function deskLight(root, pos, c = '#ffcf8a', I = 2.2) { const L = new THREE.PointLight(c, I, 3.5, 1.6); L.position.set(...pos); L.castShadow = true; L.shadow.mapSize.set(512, 512); root.add(L); return L; }
function typewriterLocal(K) {
  const g = new THREE.Group(); g.add(box(K, .3, .08, .24, 'metal', '#1d1f22', [0, .04, 0]), box(K, .34, .04, .05, 'metal', '#2b2d31', [0, .11, -.08]), cyl(K, .02, .02, .36, 'plastic', '#111', [0, .135, -.08], [0, 0, Math.PI / 2]));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) g.add(cyl(K, .008, .008, .01, 'plastic', '#e8e2d4', [-.12 + i * .03, .085 + r * .008, .07 - r * .03], null, 8));
  g.add(box(K, .21, .16, .004, 'paper', '#eee7d6', [0, .2, -.09], [-.2, 0, 0])); return g;
}
// hạt tuyết/mưa: vị trí = gốc + vận tốc·t quấn trong hộp → lặp tự nhiên, xác định theo t
function particles(K, { n = 900, box: B = [6, 4, 4], c = '#ffffff', size = .025, vel = [1.5, -.6, 0], center = [0, 2, 0], opacity = .9 }) {
  const pos = new Float32Array(n * 3), r = K.rng(77); for (let i = 0; i < n * 3; i++) pos[i] = (r() - .5) * B[i % 3];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
  // hạt tròn mềm, giới hạn cỡ khi sát ống kính (không map thì hạt thành ô vuông trắng)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
  const pm = new THREE.PointsMaterial({ color: c, size: size * 1.25, map: new THREE.CanvasTexture(cv), transparent: true, opacity, depthWrite: false });
  pm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, 16.0);\n#include <logdepthbuf_vertex>'); };
  const pts = new THREE.Points(geo, pm); pts.position.set(...center); pts.frustumCulled = false;
  pts.userData.update = t => { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const h = B[k] / 2; let v = pos[i * 3 + k] + vel[k] * t + Math.sin(i * 1.7 + t * (k + 1)) * .05; a[i * 3 + k] = ((v + h) % B[k] + B[k]) % B[k] - h; } geo.attributes.position.needsUpdate = true; };
  return pts;
}
function treeLocal(K, s = 1) { const g = new THREE.Group(); g.add(cyl(K, .06 * s, .09 * s, 1.6 * s, 'wood', '#3b2c20', [0, .8 * s, 0], null, 8));
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((.7 - i * .17) * s, .9 * s, 10), mat(K, 'foliage', '#1f3326')); c.position.y = (1.3 + i * .5) * s; c.castShadow = true; g.add(c); } return g; }
function stringLine(K, a, b) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 1, 5), mat(K, 'cloth', '#b0161c'));
  m.userData.set = u => { const A = new THREE.Vector3(...a), E = A.clone().lerp(new THREE.Vector3(...b), Math.max(.001, u)); m.position.copy(A.clone().add(E).multiplyScalar(.5)); m.scale.set(1, A.distanceTo(E), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), E.clone().sub(A).normalize()); m.visible = u > .01; }; return m; }

// môi trường chạng vạng/đêm ngoài trời tuyết (dùng cho HC003, HC005): sàn tuyết lớn, đồi chân trời, rừng xa, trời gradient, key ấm thấp + trăng lạnh
function skyTex(top, mid, low) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(.62, mid); g.addColorStop(.78, low); g.addColorStop(1, low); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function duskEnv(K, root, o = {}) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), mat(K, 'ground', o.snow || '#9aa6ba')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(55, 55, 40, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(o.top || '#060a16', o.mid || '#1c2a48', o.low || '#5a5060'), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.y = 12; sky.renderOrder = -1; root.add(sky);
  const hillM = mat(K, 'ground', o.hill || '#2c3850'), r = K.rng(o.seed || 5);
  for (let i = 0; i < 9; i++) { const a = (o.hillA ?? -Math.PI / 2) + (i - 4) * .32 + (r() - .5) * .15, d = 26 + r() * 10, h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), hillM);
    h.position.set(Math.cos(a) * d, -1.2, Math.sin(a) * d); h.scale.set(9 + r() * 8, 3.5 + r() * 4, 6); root.add(h); }
  for (let i = 0; i < (o.trees ?? 26); i++) { const a = (o.hillA ?? -Math.PI / 2) + (r() - .5) * 2.6, d = 16 + r() * 14, t = treeLocal(K, 1.4 + r() * 1.4); t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); root.add(t); }
  const key = new THREE.DirectionalLight(o.keyC || '#ffb47a', o.keyI ?? 1.6); key.position.set(...(o.keyP || [-4, 2.2, -8])); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 30 }); root.add(key, key.target);
  const moon = new THREE.DirectionalLight('#8fa8e0', o.moonI ?? .7); moon.position.set(5, 7, 4); root.add(moon);
  return { ground, key, moon };
}
// gói clip: chu kỳ T, preview 4 mốc (contact sheet thể hiện chuyển động); update(t) lặp theo T
const clip = (o, T, upd) => ({ aper: 1.5, ...o, floor: false, times: o.times || [0, T * .25, T * .5, T * .75], loop: T, update: t => upd(((t % T) + T) % T, t) });

// ---------------------------------------------------------------------------------------- 30 hoạt cảnh
const A = {};

A.HC001 = { name: 'Ngồi đọc hồ sơ', async build(K) {
  const root = stage(K, { wallC: '#15171c' }), a = actor(K, 'NV001'); hideSkirts(a);
  const dk = desk(K); dk.position.set(0, 0, .55); root.add(dk, chair(K), a);
  const lamp = await dcOr(K, 'DC004', .45, () => lampLocal(K)); lamp.position.set(-.42, .74, .62); root.add(lamp); deskLight(root, [-.3, 1.1, .62], '#ffcf8a', 1.6); deskLight(root, [.6, 1.6, 1.4], '#9fb4ff', .6);
  root.add(box(K, .46, .012, .32, 'paper', '#c6a26a', [0, .747, .45]), box(K, .21, .004, .29, 'paper', '#ece4cf', [-.11, .756, .45]), box(K, .21, .004, .29, 'paper', '#ece4cf', [.11, .756, .45]));
  const page = new THREE.Group(); page.position.set(0, .759, .45); page.add(box(K, .21, .003, .29, 'paper', '#f1ead6', [.105, 0, 0])); root.add(page);
  const base = addPose(sitP(a), { shoulderL: [-.75, 0, -.12], shoulderR: [-.75, 0, .12], elbowL: [-1.05, 0, 0], elbowR: [-1.05, 0, 0], wristL: [0, 0, .2], wristR: [0, 0, -.2], neck: [.3, 0, 0], head: [.25, 0, 0] });
  const turn = addPose(base, { shoulderR: [-.25, -.1, .25], elbowR: [-.3, 0, 0], chest: [0, .12, 0] });
  const think = addPose(base, { shoulderR: [.12, .1, .1], elbowR: [.15, 0, 0], wristR: [.15, 0, 0], shoulderL: [.05, 0, 0], neck: [-.3, 0, 0], head: [-.2, .22, .05], spine: [-.08, 0, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.35, 1.25, 1.9], aim: [0, .85, .35], fov: 34 } }, 8, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, base], [2, base], [2.6, turn], [3.2, base], [4.6, base], [5.4, think], [7, think], [8, base]], u))); blink(C(a), t, u > 5 && u < 7.2 ? 'focused' : 'calm');
    page.rotation.z = -Math.PI * sm(cl((u - 2.3) / .8)); }); } };

A.HC002 = { name: 'Ghim manh mối lên bảng', build(K) {
  const root = stage(K, { wallC: '#1a1c21' }), a = actor(K, 'NV028'); a.rotation.y = Math.PI; root.add(a);
  root.add(box(K, 1.6, 1.0, .03, 'wood', '#7a5a3a', [0, 1.45, -.55]), box(K, 1.5, .92, .01, 'paper', '#a8835a', [0, 1.45, -.53]));
  const pins = [[-.5, 1.7], [.1, 1.62], [.45, 1.3], [-.2, 1.2]], z = -.52, photos = [];
  pins.forEach(([x, y], i) => { const ph = box(K, .14, .1, .004, 'paper', ['#d6d0c2', '#cfc6b0', '#d9d3c7', '#c9c1ad'][i], [x, y - .06, z + .004]); root.add(ph); photos.push(ph);
    root.add(cyl(K, .008, .008, .012, 'plastic', '#b31b1b', [x, y, z + .012], [Math.PI / 2, 0, 0], 8)); });
  const P3 = (p) => [p[0], p[1], z + .016], s1 = stringLine(K, P3(pins[0]), P3(pins[1])), s2 = stringLine(K, P3(pins[1]), P3(pins[2])); root.add(s1, s2);
  const base = HH(a).base, reach = addPose(base, { shoulderR: [-2.3, 0, .15], elbowR: [-.35, 0, 0], neck: [-.15, 0, 0], head: [-.15, .1, 0] });
  const reach2 = addPose(base, { shoulderR: [-1.9, 0, -.3], elbowR: [-.4, 0, 0], shoulderL: [-1.6, 0, .4], elbowL: [-.5, 0, 0], head: [-.2, -.1, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.6, 1.5, 1.9], aim: [0, 1.25, -.4], fov: 38 } }, 6, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, base], [.8, reach], [1.6, reach], [2.2, base], [3, reach2], [4.4, reach2], [5.2, base], [6, base]], u))); blink(C(a), t, 'focused');
    photos[3].visible = u > 1.3; s1.userData.set(sm(cl((u - 2.8) / .8))); s2.userData.set(sm(cl((u - 3.6) / .8))); }); } };

A.HC003 = { name: 'Đi bộ trong tuyết ngược gió', build(K) {
  const root = new THREE.Group(), a = actor(K, 'NV004', { hold: null, poseAdd: {} }); a.rotation.y = .3; root.add(a);
  duskEnv(K, root, { hillA: -Math.PI / 2 - .5, keyP: [-3, 2.4, -7], keyI: 1.4, keyC: '#9fc0ff', moonI: .55, low: '#3a4866', mid: '#16223c' });
  const rim = new THREE.SpotLight('#cfe0ff', 45, 9, .45, .6); rim.position.set(-1.8, 2.6, -2.6); rim.target = a; root.add(rim);
  const sn = particles(K, { n: 1400, box: [7, 4, 5], vel: [-2.2, -.7, -.4], size: .03, center: [0, 1.8, 0] }); root.add(sn);
  const mounds = []; for (let i = 0; i < 15; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.25 + (i % 3) * .1, 10, 6), mat(K, 'ground', '#b4bfd0')); m.scale.y = .25; m.receiveShadow = true; m.userData.a = (i % 5) * 2.4 + (i * .37) % 2.4; m.userData.s = -2.2 + Math.floor(i / 5) * 1.6 + (i * .53) % .8; root.add(m); mounds.push(m); }
  const fpM = new THREE.MeshStandardMaterial({ color: '#3a4458', roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), prints = [];
  for (let k = 0; k < 12; k++) { const f = new THREE.Mesh(new THREE.CircleGeometry(1, 12), fpM.clone()); f.rotation.x = -Math.PI / 2; f.scale.set(.07, .16, 1); f.userData.k = k; root.add(f); prints.push(f); }
  const dX = Math.sin(.3), dZ = Math.cos(.3);
  const shield = { shoulderR: [-2.0, 1.3, .15], elbowR: [-1.75, 0, 0], wristR: [.1, 0, -.2], head: [.28, -.15, 0], neck: [.12, 0, 0] };
  return clip({ object: root, env: 'night', view: { pos: [2.3, 1.25, 2.7], aim: [-.1, .95, 0], fov: 36 } }, 2.4, (u, t) => {
    let P = walkPose(C(a), u / 1.2, { heavy: .85, stride: .7, swing: .3, lean: .16 });
    const S = {}; for (const k in shield) S[k] = shield[k].map((v, n) => v - (k === 'head' || k === 'neck' ? 0 : P[k][n]));
    P = addPose(P, S); pose(C(a), P); blink(C(a), t, 'tired'); sn.userData.update(t);
    mounds.forEach(m => { const al = ((m.userData.a - u * 1.0) % 12 + 12) % 12 - 6; m.position.set(al * dX + m.userData.s * dZ, 0, al * dZ - m.userData.s * dX); });
    prints.forEach(f => { const k = f.userData.k, age = ((u - k * .6) % 7.2 + 7.2) % 7.2, al = -age * 1.0 + .25, side = (k % 2 ? .1 : -.1);
      f.position.set(al * dX + side * dZ, .006, al * dZ - side * dX); f.rotation.z = -.3; f.material.opacity = age < .45 ? 0 : .75 * (1 - age / 7.2); }); }); } };

A.HC004 = { name: 'Rọi đèn pin trong bóng tối', build(K) {
  const root = stage(K, { wallC: '#121418', floorC: '#1c1d20' }), a = actor(K, 'NV011', { hold: { R: ['flashlight', [0, -.03, .02], [1.57, 0, 0], { intensity: 30, beam: .05, beamR: .38 }] } }); root.add(a);
  for (let i = 0; i < 5; i++) root.add(box(K, .5, .4 + i * .15, .4, 'wood', '#3a3128', [-1.4 + i * .7, .2 + i * .07, 1.8 - (i % 2) * .4], [0, i * .3, 0]));
  const base = addPose(HH(a).base, { shoulderR: [-1.05, 0, -.05], elbowR: [-.3, 0, 0], wristR: [.25, 0, 0], spine: [.05, 0, 0] });
  return clip({ object: root, env: 'night', view: { pos: [-1.3, 1.45, -1.6], aim: [.2, 1.05, .8], fov: 44 } }, 6, (u, t) => {
    const y = keyPose([[0, { v: [0, 0, 0] }], [1, { v: [.55, 0, 0] }], [2.6, { v: [-.45, 0, 0] }], [4, { v: [-.45, 0, 0] }], [6, { v: [0, 0, 0] }]], u).v[0];
    const P = lookAt(addPose(base, { chest: [0, y * .5, 0], spine: [0, y * .3, 0] }), y * .5, -.05);
    pose(C(a), idlePose(C(a), t, P)); blink(C(a), t, u > 2.6 && u < 4 ? 'focused' : 'worried'); }); } };

A.HC005 = { name: 'Dựng lều & trượt tuyết', build(K) {
  const root = new THREE.Group(), a = actor(K, 'NV002'), b = actor(K, 'NV003');
  duskEnv(K, root, { hillA: -Math.PI / 2 - .3, keyP: [-5, 1.6, -7], keyI: 2.0, keyC: '#ff9e5e', moonI: .5, low: '#8a5a52', mid: '#26304e', top: '#070b18', seed: 9, snow: '#7c879c' });
  a.position.set(-1.0, 0, .35); a.rotation.y = Math.PI / 2 - .2; b.position.set(1.55, 0, .45); b.rotation.y = -1.93; root.add(a, b);
  // lều chữ A: lưới mịn để bạt nhấp nhô theo gió
  const sh = new THREE.Shape(); sh.moveTo(-.75, 0); sh.lineTo(.75, 0); sh.lineTo(0, .95); sh.closePath();
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false, steps: 14, curveSegments: 1 }); tg.translate(0, 0, -.95);
  const tp = tg.attributes.position, t0 = tp.array.slice();
  const tt = new THREE.Mesh(tg, mat(K, 'cloth', '#7a7e66', { side: THREE.DoubleSide })); tt.castShadow = true; tt.receiveShadow = true;
  const door = new THREE.Mesh(new THREE.ShapeGeometry((() => { const d = new THREE.Shape(); d.moveTo(-.32, 0); d.lineTo(.32, 0); d.lineTo(0, .62); d.closePath(); return d; })()), mat(K, 'dark', '#22251f'));
  door.position.set(0, .01, .953); tt.add(door);
  const tent = new THREE.Group(); tent.add(tt); tent.position.set(.15, 0, -1.0); tent.rotation.y = -.5; root.add(tent);
  for (let i = 0; i < 3; i++) root.add(box(K, .07, .015, 1.7, 'wood', '#8a5a32', [-1.9 + i * .15, .7, -1.5], [-1.25, 0, .05 * i]));
  const anchor = new THREE.Vector3(0, .95, .95).applyAxisAngle(new THREE.Vector3(0, 1, 0), -.5).add(tent.position);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 5), mat(K, 'cloth', '#d8c9a0')); root.add(rope);
  // cọc + búa gỗ
  const stake = box(K, .03, .3, .03, 'wood', '#9a7a52', [0, 0, 0]); stake.position.set(-.55, .1, .35); root.add(stake);
  const hammer = new THREE.Group(); hammer.add(cyl(K, .012, .012, .34, 'wood', '#6a4a2c', [0, 0, .12], [Math.PI / 2, 0, 0], 6), box(K, .06, .06, .13, 'wood', '#4a3422', [0, 0, .29], [0, Math.PI / 2, 0]));
  hammer.position.set(0, -.08, 0); HH(a).J.wristR.add(hammer);
  const sn = particles(K, { n: 700, box: [7, 4, 5], vel: [-1.4, -.6, 0], size: .022 }); root.add(sn);
  const kneel = { ...addPose(straight(HH(a).base), { hipL: [-1.6, 0, .1], kneeL: [2.2, 0, 0], hipR: [-.2, 0, -.05], kneeR: [2.0, 0, 0], ankleR: [.6, 0, 0], spine: [.45, 0, 0], neck: [.25, 0, 0], shoulderL: [-.6, 0, -.1], elbowL: [-.5, 0, 0], wristL: [.3, 0, 0] }), hipsY: -.42 };
  const up = addPose(kneel, { shoulderR: [-2.0, 0, .1], elbowR: [-1.3, 0, 0], wristR: [-.3, 0, 0], chest: [-.08, -.12, 0] });
  const hit = addPose(kneel, { shoulderR: [-.85, 0, .15], elbowR: [-.35, 0, 0], wristR: [.5, 0, 0], spine: [.12, 0, 0], chest: [.06, .08, 0] });
  const pullA = addPose(straight(HH(b).base), { spine: [-.3, 0, 0], chest: [-.1, 0, 0], neck: [.25, 0, 0], shoulderL: [-.75, 0, -.22], shoulderR: [-.75, 0, .22], elbowL: [-.35, 0, 0], elbowR: [-.35, 0, 0], wristL: [.45, 0, 0], wristR: [.45, 0, 0], hipL: [-.55, 0, .08], kneeL: [.5, 0, 0], ankleL: [.15, 0, 0], hipR: [.3, 0, -.08], kneeR: [.25, 0, 0] });
  const pullB = addPose(pullA, { spine: [-.16, 0, 0], shoulderL: [.4, 0, 0], shoulderR: [.4, 0, 0], elbowL: [-.95, 0, 0], elbowR: [-.95, 0, 0], hipL: [-.08, 0, 0], kneeL: [.1, 0, 0] });
  const hA = new THREE.Vector3(), hB = new THREE.Vector3();
  return clip({ object: root, env: 'night', view: { pos: [1.0, 1.5, 3.8], aim: [.2, .72, -.3], fov: 42 } }, 3, (u, t) => {
    // búa: nhịp 0,75 s — nhấc chậm, giáng nhanh, nảy nhẹ
    const ph = (u % .75) / .75, sw = ph < .62 ? sm(ph / .62) : 1 - sm((ph - .62) / .1 > 1 ? 1 : (ph - .62) / .1);
    pose(C(a), mixPose(hit, up, ph < .62 ? sm(ph / .62) : Math.max(0, 1 - (ph - .62) / .1))); blink(C(a), t, 'focused');
    stake.position.y = .1 - (ph > .72 && ph < .8 ? .006 : 0);
    // kéo dây: 2 nhịp kéo mỗi chu kỳ, giật về có lực rồi nhả
    const g = .5 - .5 * Math.cos(u / 1.5 * TAU), pull = Math.pow(g, .7); pose(C(b), idlePose(C(b), t, mixPose(pullA, pullB, pull))); blink(C(b), t + 1, 'focused');
    b.position.x = 1.55 + pull * .06;
    a.updateMatrixWorld(true); b.updateMatrixWorld(true); HH(b).J.wristL.getWorldPosition(hA); HH(b).J.wristR.getWorldPosition(hB); hA.add(hB).multiplyScalar(.5);
    rope.position.copy(anchor).add(hA).multiplyScalar(.5); rope.scale.set(1, anchor.distanceTo(hA), 1); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hA.clone().sub(anchor).normalize());
    // bạt nhấp nhô theo gió + căng theo lực kéo
    const w = u / 3 * TAU;
    for (let i = 0; i < tp.count; i++) { const x = t0[i * 3], y = t0[i * 3 + 1], z = t0[i * 3 + 2], f = y / .95, side = (1 - f) * f * 4;
      tp.array[i * 3] = x + (Math.sin(z * 3.2 + w * 2) * .035 + Math.sin(w * 3 + z) * .02) * side * Math.sign(x || 1) + Math.sin(z * 2 + w) * .03 * f * f;
      tp.array[i * 3 + 1] = y + f * f * (Math.sin(z * 2.5 + w * 2) * .025 + pull * .03) - .03; }
    tp.needsUpdate = true; tg.computeVertexNormals(); sn.userData.update(t); }); } };

A.HC006 = { name: 'Đứng nhìn ra biển', build(K) {
  const root = stage(K, { floorC: '#5a5448', wall: false }), a = actor(K, 'NV008', { hold: null }); a.rotation.y = Math.PI; root.add(a);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(30, 18, 60, 30), mat(K, 'water', '#2c3d48')); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.15, -10); root.add(sea);
  const sp = sea.geometry.attributes.position, s0 = sp.array.slice(), H = HH(a), base = addPose(H.base, { head: [-.05, 0, 0] });
  return clip({ object: root, env: 'fog', view: { pos: [2.0, 1.35, 3.0], aim: [-.1, 1.0, -1.2], fov: 34 } }, 4, (u, t) => {
    for (let i = 0; i < sp.count; i++) sp.array[i * 3 + 2] = Math.sin(s0[i * 3] * .8 + u / 4 * TAU) * .08 + Math.sin(s0[i * 3 + 1] * 1.3 - u / 2 * TAU) * .05; sp.needsUpdate = true;
    const cg = pulse(u, .8, 3.4, 4); pose(C(a), idlePose(C(a), t, addPose(lookAt(base, Math.sin(u / 4 * TAU) * .5, .02 - cg * .08), { shoulderR: [-.55 * cg, 0, .3 * cg], elbowR: [-1.7 * cg, 0, 0], wristR: [.3 * cg, 0, 0], chest: [0, -.08 * cg, 0] }))); const g = Math.sin(u / 4 * TAU) * .5 + Math.sin(u * TAU) * .25;
    if (H.coatSkirt) { H.coatSkirt.rotation.x = .07 + g * .05; H.coatSkirt.rotation.z = g * .035; H.coatSkirt.scale.x = 1 + g * .03; } }); } };

A.HC007 = { name: 'Kéo vali qua sảnh', build(K) {
  const root = stage(K, { floorC: '#5c564e', wall: false }), a = actor(K, 'NV007'); a.rotation.y = Math.PI / 2; root.add(a);
  const cols = [], tiles = []; for (let i = 0; i < 6; i++) { const c = cyl(K, .16, .18, 3.2, 'stone', '#8a8478', [0, 1.6, -1.2], null, 14); root.add(c); cols.push(c); }
  for (let i = 0; i < 10; i++) { const tl = box(K, .9, .005, 2.4, 'stone', i % 2 ? '#6a645a' : '#59534a', [0, .003, -.2]); root.add(tl); tiles.push(tl); }
  return clip({ object: root, env: 'studio', view: { pos: [.4, 1.35, 3.0], aim: [0, 1.0, 0], fov: 38 } }, 2.4, (u, t) => {
    let P = walkPose(C(a), u / 1.2, { stride: 1.05, swing: .8 }); P = addPose(P, { shoulderR: [-P.shoulderR[0] + .05, 0, -.08], elbowR: [-P.elbowR[0] - .1, 0, 0] });
    const look = sm(cl(Math.sin(t / 4.8 * Math.PI) * 1.3)); P = lookAt(P, -look * 1.1, 0); P.chest = [P.chest[0], P.chest[1] - look * .25, 0];
    pose(C(a), P); blink(C(a), t, look > .3 ? 'worried' : 'neutral'); const v = 1.45;
    cols.forEach((c, i) => c.position.x = 4.5 - ((i * 1.8 + t * v) % 10.8)); tiles.forEach((tl, i) => tl.position.x = 4.5 - ((i * .9 + t * v) % 9)); }); } };

A.HC008 = { name: 'Gõ máy đánh chữ', async build(K) {
  const root = stage(K, { wallC: '#16181d' }), a = actor(K, 'NV011'); hideSkirts(a);
  const dk = desk(K, { w: 1.0 }); dk.position.set(0, 0, .52); root.add(dk, chair(K), a);
  const tw = await dcOr(K, 'DC007', .2, () => typewriterLocal(K)); tw.position.set(0, .74, .42); tw.rotation.y = Math.PI; root.add(tw);
  const lamp = lampLocal(K); lamp.position.set(-.4, .74, .66); lamp.rotation.y = -.35; root.add(lamp); deskLight(root, [-.3, 1.08, .64], '#ffcf8a', 1.8); deskLight(root, [.8, 1.7, 1.5], '#9fb4ff', .5);
  const base = addPose(sitP(a, { lean: .14 }), { shoulderL: [-.85, 0, -.1], shoulderR: [-.85, 0, .1], elbowL: [-.95, 0, 0], elbowR: [-.95, 0, 0], wristL: [.25, 0, 0], wristR: [.25, 0, 0], neck: [.25, 0, 0], head: [.2, 0, 0] });
  const lever = addPose(base, { shoulderL: [-.25, -.2, .25], elbowL: [-.5, 0, 0], chest: [0, -.12, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.2, 1.3, 1.85], aim: [0, .85, .35], fov: 34 } }, 3, (u, t) => {
    const ty = u < 2.2, kL = ty ? Math.max(0, Math.sin(u * 23)) : 0, kR = ty ? Math.max(0, Math.sin(u * 23 + 1.9)) : 0;
    const P = addPose(base, { wristL: [kL * .35, 0, 0], elbowL: [kL * .08, 0, 0], wristR: [kR * .35, 0, 0], elbowR: [kR * .08, 0, 0] });
    pose(C(a), idlePose(C(a), t, keyPose([[0, P], [2.2, P], [2.55, lever], [2.85, base], [3, base]], u))); blink(C(a), t, 'focused'); }); } };

A.HC009 = { name: 'Mở phong bì đọc thư', build(K) {
  const root = stage(K, { wallC: '#181a1f' }), a = actor(K, 'NV034', { hold: null, poseAdd: {} }); a.rotation.y = .25; root.add(a);
  const env = prop(K, 'envelope'); holdProp(C(a), 'L', env, [0, -.02, .06], [Math.PI / 2, 0, 0]);
  const letter = prop(K, 'paper'); letter.scale.set(.7, 1, .5); holdProp(C(a), 'R', letter, [0, -.02, .06], [Math.PI / 2, 0, 0]);
  const strip = box(K, .16, .004, .012, 'paper', '#d9c9a5', [0, .0, .055]); env.add(strip);
  const R0 = HH(a).base, base = addPose(R0, { shoulderL: [-.6, 0, -.1], elbowL: [-1.0, 0, 0], wristL: [.5, 0, 0], shoulderR: [-.6, 0, .1], elbowR: [-1.0, 0, 0], wristR: [.5, 0, 0], neck: [.32, 0, 0], head: [.22, 0, 0] });
  const tear = addPose(base, { shoulderR: [.1, 0, .2], elbowR: [.35, 0, 0] });
  const read = addPose(R0, { shoulderL: [-.05, 0, -.05], elbowL: [-.35, 0, 0], shoulderR: [-.7, 0, .28], elbowR: [-1.1, 0, 0], wristR: [.35, 0, 0], neck: [.3, 0, 0], head: [.2, 0, 0] });
  return clip({ object: root, env: 'studio', view: { pos: [1.0, 1.5, 1.9], aim: [0, 1.28, 0], fov: 36 } }, 6, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, base], [.8, base], [1.3, tear], [1.8, base], [2.4, read], [5.2, read], [6, base]], u))); blink(C(a), t, u > 3 && u < 5.5 ? 'focused' : 'neutral');
    strip.visible = u < 1.2 || u > 5.8; letter.visible = u > 1.9 && u < 5.6; }); } };

A.HC010 = { name: 'Chơi nhạc jazz', build(K) {
  const root = stage(K, { wallC: '#1b1418', floorC: '#3a2a22' }), a = actor(K, 'NV013', { hold: null, poseAdd: {} }); root.add(a); { const tr = prop(K, 'trumpet'); tr.position.set(.0, -.035, .2); tr.rotation.set(.18, 0, 0); HH(a).J.skull.add(tr); }
  const spot = new THREE.SpotLight('#ffcc88', 12, 9, .35, .5, 1.4); spot.position.set(1.2, 3.6, 2); spot.target = a; spot.castShadow = true; root.add(spot);
  const base = addPose(straight(HH(a).base), { shoulderR: [-.95, 0, .42], elbowR: [-1.55, 0, 0], wristR: [.2, 0, 0], shoulderL: [-.9, 0, -.42], elbowL: [-1.5, 0, 0], wristL: [.2, 0, 0], head: [-.12, 0, 0], neck: [-.05, 0, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.9, 1.45, 1.7], aim: [0, 1.2, 0], fov: 34 } }, 2, (u, t) => {
    const b = Math.sin(u * TAU), b2 = Math.sin(u / 2 * TAU);
    pose(C(a), addPose(base, { spine: [b * .03 - .05, b2 * .08, 0], chest: [-b * .04, 0, b2 * .04], kneeL: [Math.max(0, b) * .12, 0, 0], ankleR: [-Math.max(0, Math.sin(u * TAU * 2)) * .25, 0, 0], hips: [0, b2 * .06, 0] })); blink(C(a), t, 'calm'); }); } };

A.HC011 = { name: 'Hai người leo đồi đêm', build(K) {
  const root = new THREE.Group(), slope = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), mat(K, 'foliage', '#26301f')); slope.rotation.x = -Math.PI / 2 + .22; root.add(slope);
  const a = actor(K, 'NV002'), b = actor(K, 'NV003', { hold: { L: ['paper', [0, -.02, .05], [Math.PI / 2, 0, 0]] } }); a.position.set(-.5, 0, .4); b.position.set(.45, 0, -.3); a.rotation.y = b.rotation.y = Math.PI; root.add(a, b);
  const sil = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 1 }); [a, b].forEach(g => g.traverse(o => { if (o.isMesh) o.material = sil; }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), new THREE.MeshBasicMaterial({ color: '#dfe6ee' })); moon.position.set(3, 5.5, -12); root.add(moon);
  return clip({ object: root, env: 'night', view: { pos: [.6, 1.0, 3.6], aim: [0, 1.1, -1], fov: 40 } }, 2.6, (u, t) => {
    [a, b].forEach((g, i) => { let P = walkPose(C(g), u / 1.3 + i * .37, { heavy: .5, stride: .8, lean: .2 }); if (i) P = addPose(P, { shoulderL: [-.9 - P.shoulderL[0], 0, 0], elbowL: [-1.0 - P.elbowL[0], 0, 0], head: [.3, 0, 0] });
      pose(C(g), P); g.position.y = .22 * -g.position.z; }); }); } };

A.HC012 = { name: 'Kéo dây buồm', build(K) {
  const root = new THREE.Group(), deck = new THREE.Group(); root.add(deck);
  deck.add(box(K, 4, .1, 3, 'wood', '#6b4f36', [0, -.05, 0])); for (let i = 0; i < 9; i++) deck.add(box(K, 4, .004, .02, 'wood', '#3f2e20', [0, .002, -1.4 + i * .35]));
  deck.add(cyl(K, .08, .1, 5, 'wood', '#5a4430', [0, 2.5, -1.0], null, 12));
  const a = actor(K, 'NV017'); a.position.set(.1, 0, .35); a.rotation.y = Math.PI * .9; deck.add(a);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 6), mat(K, 'cloth', '#b8a57c')); deck.add(rope);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), mat(K, 'water', '#22313b')); sea.rotation.x = -Math.PI / 2; sea.position.y = -.4; root.add(sea);
  const st = addPose(straight(HH(a).base), { hipL: [-.25, 0, .22], hipR: [.2, 0, -.22], kneeL: [.35, 0, 0], kneeR: [.25, 0, 0], spine: [-.12, 0, 0] });
  const hi = addPose(st, { shoulderL: [-2.5, 0, -.1], shoulderR: [-1.6, 0, .1], elbowL: [-.2, 0, 0], elbowR: [-.6, 0, 0], head: [-.3, 0, 0] });
  const lo = { ...addPose(st, { shoulderL: [-1.6, 0, -.1], shoulderR: [-2.5, 0, .1], elbowL: [-.6, 0, 0], elbowR: [-.2, 0, 0], spine: [.15, 0, 0], kneeL: [.5, 0, 0], kneeR: [.45, 0, 0], head: [-.15, 0, 0] }), hipsY: -.04 }; hi.hipsY = 0;
  const hA = new THREE.Vector3(), top = new THREE.Vector3(0, 3.2, -1.0);
  return clip({ object: root, env: 'fog', view: { pos: [2.2, 1.6, 2.6], aim: [0, 1.3, -.2], fov: 40 } }, 2.4, (u, t) => {
    pose(C(a), mixPose(hi, lo, .5 - .5 * Math.cos(u / 1.2 * TAU))); blink(C(a), t, 'focused');
    deck.rotation.z = Math.sin(u / 2.4 * TAU) * .06; deck.rotation.x = Math.sin(u / 1.2 * TAU + 1) * .025;
    root.updateMatrixWorld(true); C(a).userData.H.J.holdL.getWorldPosition(hA); deck.worldToLocal(hA); const v = top.clone().sub(hA);
    rope.position.copy(hA.clone().add(top).multiplyScalar(.5)); rope.scale.set(1, v.length(), 1); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); }); } };

A.HC013 = { name: 'Leo cầu thang xoắn', build(K) {
  const root = stage(K, { wall: false, floorC: '#2a2a2a' }), stair = new THREE.Group(); root.add(stair);
  const N = 22, dA = .38, dH = .19, R = .95;
  stair.add(cyl(K, .22, .22, 9, 'stone', '#6c675e', [0, 0, 0], null, 18));
  for (let i = -8; i < N; i++) { const p = new THREE.Group(); p.add(box(K, R, .07, .38, 'stone', '#77726a', [R / 2 + .18, i * dH, 0])); p.rotation.y = -i * dA; stair.add(p); }
  stair.add(new THREE.Mesh(new THREE.CylinderGeometry(R + .35, R + .35, 9, 32, 1, true), mat(K, 'stone', '#4d4944', { side: THREE.BackSide })));
  const a = actor(K, 'NV019', { hold: { R: ['lantern', [0, -.02, 0], [0, 0, 0], { intensity: 2.2 }] } }, 1); a.position.set(.72, 0, 0); a.rotation.y = .12; root.add(a);
  return clip({ object: root, env: 'night', view: { pos: [1.9, 2.0, -1.5], aim: [.6, .95, .25], fov: 46 } }, 2.4, (u, t) => {
    const ph = u / 2.4, c = Math.cos(ph * TAU); stair.rotation.y = ph * 2 * dA; stair.position.y = -ph * 2 * dH;
    let P = walkPose(C(a), ph, { stride: .65, lean: .12 }); P.kneeL[0] += Math.max(0, c) * .5; P.kneeR[0] += Math.max(0, -c) * .5; P.hipL[0] -= Math.max(0, c) * .3; P.hipR[0] -= Math.max(0, -c) * .3;
    pose(C(a), addPose(P, { shoulderR: [-.7 - P.shoulderR[0], 0, .1], elbowR: [-.9 - P.elbowR[0], 0, 0] })); blink(C(a), t, 'focused'); }); } };

A.HC014 = { name: 'Lấy hàng trên kệ', build(K) {
  const root = stage(K, { wallC: '#2b2d30', floorC: '#5c5a55' }), a = actor(K, 'NV021', { hold: null, outfit: OUTFIT.jp84f.map(l => l.t === 'coat' ? { ...l, c: '#3f6b66' } : l) }); a.rotation.y = -Math.PI / 2; root.add(a);
  const shelf = new THREE.Group(); shelf.position.set(-.75, 0, 0); root.add(shelf); for (let i = 0; i < 4; i++) shelf.add(box(K, .45, .03, 2.2, 'wood', '#cfc8ba', [0, .3 + i * .45, 0]));
  shelf.add(box(K, .45, 1.8, .03, 'wood', '#bdb6a8', [0, .9, -1.1]), box(K, .45, 1.8, .03, 'wood', '#bdb6a8', [0, .9, 1.1]));
  const cols = ['#c0392b', '#d4ac0d', '#2e86c1', '#28b463', '#e67e22', '#d5d8dc'];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) if (!(r === 2 && i === 5)) shelf.add(box(K, .14, .16, .16, 'plastic', cols[(r * 3 + i) % 6], [.02, .4 + r * .45, -.95 + i * .23]));
  const cart = new THREE.Group(); cart.position.set(.25, 0, 1.0); root.add(cart);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(.5, .35, .7, 4, 3, 5), new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: .8, roughness: .35, wireframe: true })); bk.position.y = .75; cart.add(bk);
  for (const sx of [-.2, .2]) for (const sz of [-.3, .3]) cart.add(cyl(K, .04, .04, .03, 'plastic', '#222', [sx, .04, sz], [0, 0, Math.PI / 2], 10), cyl(K, .01, .01, .55, 'metal', '#9aa0a6', [sx, .32, sz], null, 6));
  const item = box(K, .14, .16, .16, 'plastic', '#2e86c1'), inHand = item.clone(); holdProp(C(a), 'R', inHand, [0, -.06, .04]);
  const onShelf = item.clone(); onShelf.position.set(-.73, 1.3, .2); root.add(onShelf); const inCart = item.clone(); inCart.position.set(.1, .7, 0); cart.add(inCart);
  const b0 = straight(HH(a).base), push = addPose(b0, { shoulderL: [-.9, 0, 0], elbowL: [-.6, 0, 0], shoulderR: [-.9, 0, 0], elbowR: [-.6, 0, 0], spine: [.1, 0, 0] });
  const reach = addPose(b0, { shoulderR: [-2.4, 0, .5], elbowR: [-.25, 0, 0], shoulderL: [-.6, 0, 0], elbowL: [-.6, 0, 0], head: [-.3, -.4, 0], neck: [0, -.2, 0], spine: [-.05, -.15, 0], ankleL: [-.25, 0, 0], ankleR: [-.25, 0, 0] });
  const drop = addPose(b0, { shoulderR: [-1.0, 0, -.2], elbowR: [-.6, 0, 0], chest: [0, .35, 0], spine: [.1, .2, 0], head: [.3, .3, 0] });
  return clip({ object: root, env: 'studio', view: { pos: [2.0, 1.4, 1.6], aim: [-.3, 1.1, .2], fov: 40 } }, 5, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, push], [.8, push], [1.6, reach], [2.3, reach], [3.1, drop], [3.7, drop], [4.4, push], [5, push]], u))); blink(C(a), t, 'calm');
    inHand.visible = u > 2.1 && u < 3.5; onShelf.visible = u <= 2.1; inCart.visible = u >= 3.5; }); } };

A.HC015 = { name: 'Đưa phong bì trên máy bay', build(K) {
  const root = stage(K, { wallC: '#2a2d33', floorC: '#3b3f4a' }), a = actor(K, 'NV022'), b = actor(K, 'NV023'); hideSkirts(a);
  const seat = new THREE.Group(); seat.add(box(K, .5, .12, .5, 'cloth', '#3a4a6a', [0, .44, 0]), box(K, .5, .7, .1, 'cloth', '#3a4a6a', [0, .85, -.25], [-.12, 0, 0]), box(K, .08, .22, .5, 'plastic', '#9aa0a6', [.29, .58, 0]));
  root.add(seat, a, b); a.rotation.y = seat.rotation.y = Math.PI / 2 - .2; b.position.set(.95, 0, .35); b.rotation.y = -Math.PI / 2;
  for (let i = 0; i < 4; i++) root.add(box(K, .02, .3, .22, 'glass', '#a8c0d8', [-.45, 1.15, -1.2 + i * .8]));
  const envA = prop(K, 'envelope'), envB = prop(K, 'envelope'); holdProp(C(a), 'R', envA, [0, -.02, .05], [Math.PI / 2, 0, 0]); holdProp(C(b), 'R', envB, [0, -.02, .05], [Math.PI / 2, 0, 0]);
  const S = sitP(a, { lean: .02 }), give = addPose(S, { shoulderR: [-1.35, -.3, .1], elbowR: [-.25, 0, 0], head: [0, .3, 0] });
  const sb = straight(HH(b).base), take = addPose(sb, { shoulderR: [-1.1, .2, -.1], elbowR: [-.4, 0, 0], spine: [.15, 0, 0], head: [.25, -.1, 0] });
  return clip({ object: root, env: 'studio', view: { pos: [2.1, 1.45, 1.9], aim: [.4, 1.0, 0], fov: 38 } }, 5, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, S], [1, S], [1.8, give], [2.8, give], [3.6, S], [5, S]], u))); blink(C(a), t, 'neutral');
    pose(C(b), idlePose(C(b), t + 2, keyPose([[0, sb], [1.4, sb], [2.2, take], [2.9, take], [3.6, sb], [5, sb]], u))); blink(C(b), t + 1, 'calm');
    envA.visible = u < 2.5 || u > 4.8; envB.visible = u >= 2.5 && u < 4.6; }); } };

A.HC016 = { name: 'Nhảy dù đêm (bóng xa)', build(K) {
  const root = stage(K, { wall: false, floor: false }), plane = new THREE.Group(); root.add(plane);
  const town = particles(K, { n: 700, box: [60, .1, 80], vel: [0, 0, 20], size: .09, c: '#ffcf80', opacity: .85, center: [0, -9, -10] }); root.add(town);
  const back = new THREE.PointLight('#ffd6a0', 6, 4, 1.6); back.position.set(0, 2.3, .2); root.add(back);
  plane.add(cyl(K, 1.0, 1.0, 9, 'plastic', '#3a3d42', [0, 2.6, -5], [Math.PI / 2, 0, 0], 20));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.0, 3, 20), mat(K, 'plastic', '#34373c')); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 2.6, 1.0); plane.add(tail);
  plane.add(box(K, .2, 1.8, 1.6, 'plastic', '#2e3135', [0, 3.9, .3]), box(K, .7, .04, 2.6, 'plastic', '#55595f', [0, 1.05, 1.6], [-.68, 0, 0]));
  plane.add(box(K, 4.2, .08, 1.1, 'plastic', '#34373c', [0, 3.05, 1.5]), box(K, 8, .14, 2.4, 'plastic', '#3a3d42', [0, 2.1, -6.2]));
  for (let i = 0; i < 16; i++) plane.add(box(K, .02, .16, .2, 'emissive', '#e8c890', [1.0, 2.85, -9.2 + i * .55]));
  for (const sx of [1, -1]) plane.add(cyl(K, .38, .38, 1.6, 'plastic', '#2f3236', [sx * 1.35, 3.0, -.9], [Math.PI / 2, 0, 0], 14));
  const a = actor(K, 'NV022'); root.add(a); const sil = new THREE.MeshStandardMaterial({ color: '#23272e', roughness: .9 }); a.traverse(o => { if (o.isMesh) o.material = sil; });
  const rain = particles(K, { n: 1600, box: [8, 6, 8], vel: [-.3, -7, 0], size: .02, c: '#9fb0c0', opacity: .6, center: [0, 3, 0] }); root.add(rain);
  const moon = new THREE.DirectionalLight('#8fa6d0', 1.1); moon.position.set(6, 8, 4); root.add(moon); const rl = new THREE.PointLight('#ff4030', 1.2, 6); rl.position.set(0, 3.2, 1.6); root.add(rl);
  return clip({ object: root, env: 'night', view: { pos: [8.5, 1.4, 3.2], aim: [0, 2.0, -1.6], fov: 40 } }, 4, (u, t) => {
    const k = u / 4; a.position.set(0, Math.max(0, 2.0 - k * 2.6 * Math.tan(.68)), .7 + k * 2.6);
    pose(C(a), walkPose(C(a), u, { stride: .6 })); a.visible = k < .92; rl.intensity = Math.sin(t * 6) > .6 ? 1.2 : .18; rain.userData.update(t); town.userData.update(u); }); } };

A.HC017 = { name: 'Lái xe đêm', build(K) {
  const root = new THREE.Group(), a = actor(K, 'NV015'); hideSkirts(a); a.position.set(0, .05, 0); root.add(a);
  root.add(box(K, .55, .14, .55, 'cloth', '#2a2522', [0, .48, -.02]), box(K, .55, .72, .12, 'cloth', '#2a2522', [0, .9, -.33], [-.12, 0, 0]), box(K, 1.6, .3, .5, 'cloth', '#0c0d0f', [.3, .92, .78]));
  for (const x of [-.55, 1.15]) root.add(box(K, .06, .75, .06, 'plastic', '#16171a', [x, 1.38, 1.15], [-.6, 0, 0])); root.add(box(K, 1.8, .07, .07, 'plastic', '#16171a', [.3, 1.7, 1.38]), box(K, 1.8, .5, .05, 'plastic', '#0d0e10', [.3, .55, .98]));
  root.add(box(K, 1.7, .05, 1.4, 'plastic', '#121418', [.3, .86, 1.75]));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 60), mat(K, 'ground', '#1c1d1f')); road.rotation.x = -Math.PI / 2; road.position.set(.3, -.02, 31); root.add(road);
  const dashes = []; for (let i = 0; i < 16; i++) { const d = box(K, .12, .01, 1.2, 'paper', '#d8d4c4', [-.6, .0, 3 + i * 3.4]); root.add(d); dashes.push(d); }
  const posts = []; for (let i = 0; i < 12; i++) { const p = box(K, .08, .8, .08, 'paper', '#c9c4b2', [3.6, .4, 3 + i * 4.5333]); root.add(p); posts.push(p); }
  const hl = new THREE.SpotLight('#fff0d0', 40, 30, .45, .6, 1.2); hl.position.set(.3, .8, 2.6); hl.target.position.set(.3, 0, 14); root.add(hl, hl.target);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 8, 26), mat(K, 'plastic', '#111')); wheel.position.set(0, 1.0, .5); wheel.rotation.x = -1.1; root.add(wheel);
  const sweep = new THREE.PointLight('#fff1cc', 0, 10, 1.4); root.add(sweep); const dash = new THREE.PointLight('#6fa0ff', .25, 1.5); dash.position.set(0, 1.0, .7); root.add(dash);
  const drive = addPose(sitP(a, { lean: .02 }), { shoulderL: [-1.05, 0, -.18], shoulderR: [-1.05, 0, .18], elbowL: [-.55, 0, 0], elbowR: [-.55, 0, 0], wristL: [0, 0, .3], wristR: [0, 0, -.3] });
  return clip({ object: root, env: 'night', view: { pos: [.62, 1.5, -1.05], aim: [.1, 1.12, 2.2], fov: 50 } }, 4, (u, t) => {
    const st = Math.sin(u / 4 * TAU) * .12; wheel.rotation.z = st * 2; pose(C(a), addPose(drive, { shoulderL: [st * .3, 0, 0], shoulderR: [-st * .3, 0, 0], head: [0, st * .4, 0] }));
    const v = u * 6.8; dashes.forEach((d, i) => { d.position.z = 3 + ((i * 3.4 - v) % 54.4 + 54.4) % 54.4; }); posts.forEach((p, i) => { p.position.z = 3 + ((i * 4.5333 - v) % 54.4 + 54.4) % 54.4; });
    const k = u / 4; sweep.position.set(-2.2, 1.2, 30 - k * 30); sweep.intensity = 3 * Math.sin(k * Math.PI); }); } };

A.HC018 = { name: 'Trẻ em đi qua rừng', build(K) {
  const root = stage(K, { wall: false, floorC: '#2c3224' });
  const kids = [actor(K, 'NV025'), actor(K, 'NV025', { seed: 61, hair: 'short', hairColor: '#a8865a', skin: '#e9c9a8', height: 1.42 }), actor(K, 'NV025', { seed: 62, sex: 'f', hair: 'braids', hairColor: '#5a3a22', height: 1.46, outfit: 'fam75girl' })];
  kids.forEach((g, i) => { g.position.set(-.55 + i * .55, 0, -.2 * i); g.rotation.y = Math.PI / 2; root.add(g); });
  const trees = []; for (let i = 0; i < 12; i++) { const tr = treeLocal(K, .9 + (i % 4) * .15); tr.position.z = (i % 2 ? -2.2 : -3.4) - (i % 3) * .5; root.add(tr); trees.push(tr); }
  return clip({ object: root, env: 'fog', view: { pos: [.6, 1.25, 3.4], aim: [0, .9, -.4], fov: 40 } }, 2.2, (u, t) => {
    kids.forEach((g, i) => { let P = walkPose(C(g), u / 1.1 + i * .3, { stride: .9 });
      if (i === 0) { const pt = pulse(t % 6.6, 2.2, 6, 6.6); P = addPose(P, { shoulderL: [(-1.5 - P.shoulderL[0]) * pt, 0, .2 * pt], elbowL: [.1 * pt, 0, 0], head: [0, .5 * pt, 0], chest: [0, .2 * pt, 0] }); }
      pose(C(g), P); blink(C(g), t + i, 'calm'); });
    trees.forEach((tr, i) => tr.position.x = 5 - ((i + t * 1.2) % 12)); }); } };

A.HC019 = { name: 'Xếp thuốc lên kệ', build(K) {
  const root = stage(K, { wallC: '#2c3034', floorC: '#4a4c50' }), a = actor(K, 'NV027'); a.rotation.y = Math.PI; root.add(a);
  const sh = new THREE.Group(); sh.position.set(0, 0, -.55); root.add(sh); for (let i = 0; i < 4; i++) sh.add(box(K, 1.4, .025, .28, 'wood', '#e3ddd0', [0, .9 + i * .3, 0]));
  const bc = ['#7a4a22', '#d8d4ca', '#3c6e9a', '#b8d0c0'], gb = new THREE.CylinderGeometry(.025, .025, .09, 10);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) if ((i + r) % 5) { const b = new THREE.Mesh(gb, mat(K, 'plastic', bc[(i + r) % 4])); b.position.set(-.6 + i * .08, .96 + r * .3, 0); sh.add(b); }
  const bot = new THREE.Mesh(gb, mat(K, 'plastic', '#7a4a22')); holdProp(C(a), 'R', bot, [0, -.04, .02]); const placed = bot.clone(); placed.position.set(.08, 1.56, 0); sh.add(placed);
  const base = straight(HH(a).base), put = addPose(base, { shoulderR: [-1.65, 0, .1], elbowR: [-.45, 0, 0], head: [-.1, 0, 0] });
  const look = addPose(base, { shoulderR: [-.6, 0, .1], elbowR: [-1.7, 0, 0], wristR: [.2, .3, 0], neck: [.2, 0, 0], head: [.15, .1, 0] });
  return clip({ object: root, env: 'studio', view: { pos: [1.3, 1.5, 1.4], aim: [0, 1.3, -.4], fov: 38 } }, 5, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, look], [1.6, look], [2.4, put], [3.0, put], [3.8, base], [4.4, base], [5, look]], u))); blink(C(a), t, u < 1.7 ? 'focused' : 'calm');
    bot.visible = u < 2.8 || u > 4.6; placed.visible = !bot.visible; }); } };

A.HC020 = { name: 'Bước lên tàu hỏa', build(K) {
  const root = stage(K, { wall: false, floorC: '#4a4744' }), a = actor(K, 'NV034', { hold: { L: ['suitcase', [0, .02, 0], [0, Math.PI / 2, 0]] }, poseAdd: {} }); root.add(a);
  const car = new THREE.Group(); car.position.set(0, 0, -1.05); root.add(car); car.add(box(K, 6, 2.6, .1, 'plastic', '#3c5446', [0, 1.7, 0]), box(K, 6, .12, .1, 'plastic', '#c8b070', [0, 1.45, .06]), box(K, 6, .25, .3, 'plastic', '#2a2c2e', [0, 3.05, -.05]), box(K, .9, 2.0, .06, 'emissive', '#6a5232', [0, 1.4, .05]), box(K, 1.02, 2.08, .04, 'plastic', '#1e2320', [0, 1.4, .03]));
  for (const x of [-2.2, -1.2, 1.2, 2.2]) car.add(box(K, .75, .55, .05, 'emissive', '#c9a66a', [x, 2.05, .06]), box(K, .82, .62, .04, 'plastic', '#1e2320', [x, 2.05, .04]));
  for (const x of [-2.2, 2.2]) car.add(cyl(K, .38, .38, .12, 'metal', '#1c1d1f', [x, .45, .05], [Math.PI / 2, 0, 0], 16));
  for (let i = 0; i < 3; i++) root.add(box(K, .9, .05, .3, 'metal', '#585c60', [0, .2 + i * .22, -.45 - i * .2]));
  const base = straight(HH(a).base), tip = addPose(base, { shoulderR: [-2.4, 0, .45], elbowR: [-1.4, 0, 0], head: [.05, .3, 0], neck: [0, .2, 0] });
  return clip({ object: root, env: 'fog', view: { pos: [2.2, 1.5, 2.4], aim: [0, 1.2, -.4], fov: 40 } }, 5, (u, t) => {
    let P;
    if (u < 2) { a.position.set(0, 0, .3); a.rotation.y = .9 + (Math.PI - .9) * sm(cl((u - 1.5) / .5)); P = keyPose([[0, base], [.6, tip], [1.3, tip], [1.9, base]], u); }
    else { const k = sm(cl((u - 2) / 2.4)), ph = (u - 2) / 1.1, c = Math.cos(ph * TAU); a.rotation.y = Math.PI; a.position.set(0, k * .66, .3 - k * .95);
      P = walkPose(C(a), ph, { stride: .75 }); P.kneeL[0] += Math.max(0, c) * .5; P.kneeR[0] += Math.max(0, -c) * .5; P.shoulderL = base.shoulderL; P.elbowL = base.elbowL; }
    pose(C(a), P); blink(C(a), t, 'calm'); }); } };

A.HC021 = { name: 'Tuần tra phố sương', build(K) {
  const root = stage(K, { wall: false, floorC: '#2e2d2b', ground: 'stone' }), a = actor(K, 'NV031', { hold: { R: ['lantern', [0, -.02, .02], [0, 0, 0], { intensity: 2.4 }] } }); a.rotation.y = Math.PI / 2 + .25; root.add(a);
  const posts = [], walls = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.add(cyl(K, .05, .07, 2.4, 'plastic', '#1d1f21', [0, 1.2, 0], null, 10), box(K, .22, .3, .22, 'emissive', '#ffe3a0', [0, 2.52, 0]), new THREE.Mesh(new THREE.ConeGeometry(.2, .14, 4), mat(K, 'plastic', '#1d1f21'))); g.children[2].position.y = 2.74; g.children[2].rotation.y = Math.PI / 4; const L = new THREE.PointLight('#ffcf80', 2.2, 5, 1.6); L.position.y = 2.4; g.add(L); g.position.z = -1.4; root.add(g); posts.push(g); }
  for (let i = 0; i < 6; i++) { const w = box(K, 1.4, 3.6 + (i % 3) * .5, .5, 'stone', i % 2 ? '#3d3833' : '#45403a', [0, 1.8, -2.2]); root.add(w); walls.push(w); }
  return clip({ object: root, env: 'fog', view: { pos: [.9, 1.5, 3.2], aim: [0, 1.25, -.5], fov: 40 } }, 3, (u, t) => {
    let P = walkPose(C(a), u / 1.5, { stride: .7, swing: .5 }); const raise = pulse(t % 9, 3, 8, 9);
    P = lookAt(addPose(P, { shoulderR: [-P.shoulderR[0] - .5 - raise, 0, -.1], elbowR: [-P.elbowR[0] - .7 + raise * .3, 0, 0] }), -raise * .6, 0);
    pose(C(a), P); blink(C(a), t, 'focused'); posts.forEach((p, i) => p.position.x = 6 - ((i * 3 + t * .9) % 12)); walls.forEach((w, i) => w.position.x = 4.2 - ((i * 1.4 + t * .9) % 8.4)); }); } };

A.HC022 = { name: 'Khóa cửa kéo rèm', build(K) {
  const root = stage(K, { wallC: '#2b2420', floorC: '#3d3026' }), a = actor(K, 'NV010', { hold: null, outfit: OUTFIT.TP007.filter(l => l.t !== 'apron') }); a.rotation.y = Math.PI; root.add(a);
  root.add(box(K, 4, 2.8, .1, 'wood', '#5a4a3c', [0, 1.4, -.65]), box(K, .85, 2.0, .05, 'wood', '#3a2a1e', [-.65, 1.0, -.58]), box(K, .9, 1.0, .02, 'emissive', '#2a4060', [.75, 1.45, -.59]));
  const bolt = box(K, .14, .03, .03, 'metal', '#a89a70', [-.33, 1.1, -.54]); root.add(bolt);
  const cL = box(K, .5, 1.25, .03, 'cloth', '#6a2a2a', [.1, 1.45, -.52]), cR = box(K, .5, 1.25, .03, 'cloth', '#6a2a2a', [1.4, 1.45, -.52]); root.add(box(K, 1.5, .04, .05, 'wood', '#2a1e14', [.75, 2.1, -.53])); root.add(cL, cR);
  const moon = new THREE.PointLight('#8fb0ff', 1.4, 4); moon.position.set(.75, 1.5, -1.2); root.add(moon);
  const base = straight(HH(a).base), lock = addPose(base, { shoulderR: [-1.4, 0, -.45], elbowR: [-.6, 0, 0], head: [.1, .3, 0], chest: [0, .3, 0] });
  const pullC = addPose(base, { shoulderL: [-1.6, 0, .55], elbowL: [-.3, 0, 0], shoulderR: [-1.6, 0, -.55], elbowR: [-.3, 0, 0], chest: [0, -.25, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.2, 1.5, 2.2], aim: [.1, 1.2, -.4], fov: 40 } }, 6, (u, t) => {
    a.position.set(u < 2.2 ? -.25 : u < 2.6 ? -.25 + (u - 2.2) / .4 * .97 : u < 4.6 ? .72 : .72 - (u - 4.6) / 1.4 * .97, 0, u > 4.6 ? (u - 4.6) / 1.4 * .5 : 0);
    pose(C(a), idlePose(C(a), t, keyPose([[0, base], [.6, lock], [1.6, lock], [2.2, base], [2.8, pullC], [4.0, pullC], [4.6, base], [6, base]], u))); blink(C(a), t, 'worried');
    bolt.position.x = -.33 + .08 * sm(cl((u - 1.0) / .5)) * (u < 5.8 ? 1 : 0); const c = sm(cl((u - 3.0) / 1.0)) * (u < 5.9 ? 1 : 0); cL.position.x = .1 + c * .4; cR.position.x = 1.4 - c * .4; }); } };

A.HC023 = { name: 'Ngồi quanh lửa trại', build(K) {
  const root = stage(K, { wall: false, floorC: '#232a1e' }), ppl = [actor(K, 'NV035', {}, 0), actor(K, 'NV035', {}, 1), actor(K, 'NV002')];
  ppl.forEach((g, i) => { const ang = i * TAU / 3 + .4; g.position.set(Math.sin(ang), 0, Math.cos(ang)); g.rotation.y = ang + Math.PI; root.add(g); hideSkirts(g); });
  for (let i = 0; i < 6; i++) root.add(cyl(K, .035, .035, .5, 'wood', '#4a3422', [0, .05, 0], [Math.PI / 2, i * 1.05, .3], 6));
  const flames = []; for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.09 - i * .01, .35 - i * .03, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb040' : '#ff7a20', transparent: true, opacity: .85 })); f.position.set(Math.sin(i * 2.4) * .06, .2, Math.cos(i * 2.4) * .06); root.add(f); flames.push(f); }
  const fire = new THREE.PointLight('#ff9a40', 3, 6, 1.5); fire.position.y = .4; fire.castShadow = true; root.add(fire);
  const ss = ppl.map(g => addPose(crossP(g), { shoulderL: [-1.05, 0, -.15], shoulderR: [-1.05, 0, .15], elbowL: [-.55, 0, 0], elbowR: [-.55, 0, 0], wristL: [-.6, 0, 0], wristR: [-.6, 0, 0] }));
  return clip({ object: root, env: 'night', view: { pos: [2.25, 1.45, .4], aim: [-.1, .5, 0], fov: 42 } }, 4, (u, t) => {
    ppl.forEach((g, i) => { const talk = pulse((t + i * 1.4) % 4, .5, 2.5, 4); let P = addPose(lookAt(ss[i], Math.sin(u / 4 * TAU + i * 2) * .35, .1), { wristL: [Math.sin(u / 4 * TAU * 2 + i) * .1, 0, 0] });
      if (i === 2) { const r = pulse(u, 1.2, 2.8, 4); P = addPose(P, { spine: [r * .4, 0, 0], shoulderR: [-r * .6, 0, 0], elbowR: [r * .45, 0, 0], shoulderL: [-r * .45, 0, 0], elbowL: [r * .35, 0, 0], neck: [r * .15, 0, 0] }); }
      pose(C(g), idlePose(C(g), t + i, P)); blink(C(g), t + i, talk > .3 ? 'talk' : 'calm'); });
    flames.forEach((f, i) => { f.scale.y = .8 + .35 * Math.sin(t * 9 + i * 1.7) * Math.sin(t * 5.3 + i); f.rotation.z = Math.sin(t * 4 + i) * .1; }); fire.intensity = 2.6 + Math.sin(t * 11) * .4 + Math.sin(t * 6.7) * .3; }); } };

A.HC024 = { name: 'Vứt túi đồ', build(K) {
  const root = stage(K, { wallC: '#25282c', floorC: '#3a3c3e', ground: 'stone' }), a = actor(K, 'NV037'); root.add(a);
  const bin = new THREE.Group(); bin.position.set(.1, 0, -.5); bin.add(cyl(K, .25, .22, .8, 'plastic', '#3c4a3e', [0, .4, 0], null, 18)); const lid = cyl(K, .27, .27, .04, 'plastic', '#2f3b31', [0, .82, 0], null, 18); bin.add(lid); root.add(bin);
  const H = HH(a), bag = H.J.holdR.children[0], fall = bag ? bag.clone() : prop(K, 'bag'); fall.visible = false; root.add(fall);
  return clip({ object: root, env: 'night', view: { pos: [1.9, 1.35, 2.3], aim: [0, .9, -.3], fov: 40 } }, 6, (u, t) => {
    let P, x;
    if (u < 2) { x = -1.6 + u * .8; a.rotation.y = Math.PI / 2; P = walkPose(C(a), u / 1.1, { stride: .7, swing: .5 }); }
    else if (u < 3.6) { x = 0; a.rotation.y = Math.PI / 2 + Math.PI / 2 * sm(cl((u - 2) / .4)) * (1 - sm(cl((u - 3.3) / .3))); const lift = pulse(u, 2.3, 3.5, 6); P = addPose(straight(H.base), { shoulderR: [-1.2 * lift, 0, .1 * lift], elbowR: [-.3 * lift, 0, 0], spine: [.15 * lift, 0, 0] }); }
    else { x = (u - 3.6) * .8; a.rotation.y = Math.PI / 2; P = walkPose(C(a), (u - 3.6) / 1.1, { stride: .7, swing: .5 }); }
    a.position.set(x, 0, 0); pose(C(a), P); blink(C(a), t, 'neutral'); const d = u - 2.95;
    if (bag) bag.visible = u < 2.95; fall.visible = d > 0 && d < .45; if (fall.visible) fall.position.set(.1, 1.15 - d * d * 8, -.45); lid.rotation.x = -pulse(u, 2.6, 3.4, 6) * .9; }); } };

A.HC025 = { name: 'Nhìn qua cửa sổ', build(K) {
  const root = stage(K, { wallC: '#1a1a1d', floorC: '#262421' }), a = actor(K, 'NV036'); a.rotation.y = Math.PI - .35; root.add(a);
  root.add(box(K, 4, 2.8, .1, 'wood', '#2a2622', [0, 1.4, -.6]), box(K, .8, 1.1, .02, 'emissive', '#2c4a70', [.35, 1.5, -.54]));
  for (const [x, y, w, h] of [[.35, 2.06, .86, .05], [.35, .94, .86, .05], [.35, 1.5, .03, 1.1], [-.07, 1.5, .05, 1.16], [.77, 1.5, .05, 1.16]]) root.add(box(K, w, h, .05, 'wood', '#1c1712', [x, y, -.52]));
  const cur = box(K, .45, 1.3, .03, 'cloth', '#4a4038', [.15, 1.45, -.48]); root.add(cur);
  const moon = new THREE.SpotLight('#8fb2ff', 9, 5, .5, .6); moon.position.set(.35, 1.6, -1.4); moon.target = a; root.add(moon);
  const base = straight(HH(a).base), peek = addPose(base, { shoulderL: [-1.5, .2, .35], elbowL: [-.6, 0, 0], spine: [.08, 0, 0], neck: [.05, -.2, 0], head: [0, -.25, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.55, 1.55, 1.0], aim: [.1, 1.42, -.4], fov: 38 } }, 6, (u, t) => {
    const k = keyPose([[0, { v: [0] }], [1, { v: [1] }], [4.5, { v: [1] }], [5.5, { v: [0] }], [6, { v: [0] }]], u).v[0];
    pose(C(a), idlePose(C(a), t, mixPose(base, peek, k))); cur.position.x = .15 - k * .26; cur.scale.x = 1 - k * .35; blink(C(a), t, 'focused'); }); } };

A.HC026 = { name: 'Đứng nghe phán quyết', build(K) {
  const root = stage(K, { wallC: '#3a2c22', floorC: '#4a3828' }), a = actor(K, 'NV011'); hideSkirts(a); a.rotation.y = Math.PI; root.add(a);
  const bench = new THREE.Group(); bench.add(box(K, 1.6, .05, .4, 'wood', '#5a3a24', [0, .46, 0]), box(K, 1.6, .5, .05, 'wood', '#5a3a24', [0, .7, .22])); root.add(bench);
  root.add(box(K, 1.8, 1.0, .06, 'wood', '#4a2e1c', [0, .5, -.6]), box(K, 3, 1.2, .5, 'wood', '#3e2616', [0, .6, -2.4]));
  const sitH = addPose(sitP(a, { lean: .05 }), { shoulderL: [-.5, 0, -.2], shoulderR: [-.5, 0, .2], elbowL: [-.9, 0, 0], elbowR: [-.9, 0, 0] });
  const stand = addPose(straight(HH(a).base), { shoulderL: [-.35, 0, -.25], shoulderR: [-.35, 0, .25], elbowL: [-.9, 0, 0], elbowR: [-.9, 0, 0], wristL: [0, -.4, 0], wristR: [0, .4, 0], head: [.05, 0, 0] }); stand.hipsY = 0;
  return clip({ object: root, env: 'studio', view: { pos: [-1.1, 1.4, -2.0], aim: [0, 1.0, .1], fov: 40 } }, 6, (u, t) => {
    pose(C(a), idlePose(C(a), t * .5, keyPose([[0, sitH], [1.4, sitH], [2.4, stand], [5.2, stand], [6, sitH]], u))); blink(C(a), t, u > 2 ? 'fear' : 'worried'); }); } };

A.HC027 = { name: 'Pipet ADN', build(K) {
  const root = stage(K, { wallC: '#1e2a30', floorC: '#3c4246' }), a = actor(K, 'NV039', { hold: { R: ['pipette', [0, -.02, .03], [0, 0, 0]] } }); a.rotation.y = Math.PI; root.add(a);
  root.add(box(K, 1.6, .05, .7, 'plastic', '#c8cdd0', [0, .9, -.55]), box(K, 1.6, .85, .65, 'plastic', '#a8b0b6', [0, .45, -.55]));
  const rack = new THREE.Group(); rack.position.set(.12, .93, -.38); root.add(rack); rack.add(box(K, .22, .04, .1, 'plastic', '#3a78c0')); for (let i = 0; i < 6; i++) rack.add(cyl(K, .008, .006, .05, 'glass', '#f0e0e8', [-.09 + i * .036, .035, 0], null, 8));
  root.add(box(K, .55, .35, .03, 'emissive', '#3a7ab0', [-.35, 1.35, -.78]), box(K, .6, .4, .02, 'plastic', '#111', [-.35, 1.35, -.8]), box(K, .05, .3, .05, 'plastic', '#222', [-.35, 1.07, -.8]));
  const base = addPose(straight(HH(a).base), { shoulderR: [-1.05, 0, -.25], elbowR: [-1.0, 0, 0], shoulderL: [-.8, 0, .2], elbowL: [-1.0, 0, 0], spine: [.12, 0, 0], neck: [.3, 0, 0], head: [.3, 0, 0] });
  const dip = addPose(base, { shoulderR: [.15, 0, 0], elbowR: [.12, 0, 0] }), look = addPose(base, { neck: [-.3, -.2, 0], head: [-.3, -.35, 0], chest: [0, -.15, 0] });
  return clip({ object: root, env: 'studio', view: { pos: [1.2, 1.55, 1.2], aim: [0, 1.15, -.45], fov: 38 } }, 5, (u, t) => {
    pose(C(a), idlePose(C(a), t, keyPose([[0, base], [.6, dip], [1.0, base], [1.5, dip], [1.9, base], [2.6, look], [4.2, look], [5, base]], u))); blink(C(a), t, 'focused'); }); } };

A.HC028 = { name: 'Phóng viên chạy vào tòa soạn', build(K) {
  const root = stage(K, { wall: false, floorC: '#4a4440' }), a = actor(K, 'NV012', { hold: { R: ['paper', [0, -.02, .05], [Math.PI / 2, 0, 0]] }, pencil: false }); root.add(a);
  const desks = []; for (let i = 0; i < 8; i++) { const d = new THREE.Group(); d.add(desk(K, { w: 1.1, d: .6, c: '#5a4a3a' }), box(K, .32, .2, .25, 'metal', '#2a2c30', [-.2, .84, 0]), box(K, .3, .02, .22, 'paper', '#e8e2d2', [.25, .76, 0])); d.position.x = i % 2 ? 1.0 : -1.0; root.add(d); desks.push(d); }
  return clip({ object: root, env: 'studio', view: { pos: [.5, 1.4, 3.6], aim: [0, 1.1, 0], fov: 40 } }, 1.4, (u, t) => {
    let P = runPose(C(a), u / .7); const raise = .5 + .5 * Math.sin(t * .8); P = addPose(P, { shoulderR: [-P.shoulderR[0] - 2.3 * raise - (1 - raise) * .8, 0, .2], elbowR: [-P.elbowR[0] - .3, 0, 0] });
    pose(C(a), P); blink(C(a), t, 'focused'); desks.forEach((d, i) => d.position.z = -6 + ((Math.floor(i / 2) * 2.2 + t * 2.6) % 8.8)); }); } };

A.HC029 = { name: 'Ghi chép sau dây phong tỏa', build(K) {
  const root = stage(K, { wall: false, floorC: '#3a3a38', ground: 'stone' }), a = actor(K, 'NV036', { hold: { L: ['notebook', [0, -.04, .03], [Math.PI / 2, 0, 0]], R: ['pen', [0, -.03, .02], [.6, 0, 0]] } }); root.add(a);
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .6, side: THREE.DoubleSide, map: K.canvasTex('hc029tape', 256, 32, (g, w, h) => { g.fillStyle = '#e8c020'; g.fillRect(0, 0, w, h); g.fillStyle = '#151515'; for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 28, 0); g.lineTo(x + 12, h); g.fill(); } }, { repeat: 1 }) });
  for (const x of [-1.6, 1.6]) root.add(cyl(K, .03, .03, 1.0, 'metal', '#b04020', [x, .5, .55], null, 8));
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .07, 16, 1), tapeMat); tape.position.set(0, .95, .55); root.add(tape); const tp = tape.geometry.attributes.position, t0 = tp.array.slice();
  const base = addPose(straight(HH(a).base), { shoulderL: [-.62, 0, -.08], elbowL: [-1.0, 0, 0], wristL: [.5, 0, 0], shoulderR: [-.6, 0, .22], elbowR: [-1.05, 0, 0], wristR: [.4, 0, 0], neck: [.3, 0, 0], head: [.25, 0, 0] }), up = addPose(base, { neck: [-.3, 0, 0], head: [-.35, -.4, 0] });
  return clip({ object: root, env: 'fog', view: { pos: [.85, 1.35, 3.0], aim: [0, 1.12, 0], fov: 38 } }, 5, (u, t) => {
    const w = u < 3 ? Math.sin(u * 14) * .06 : 0; pose(C(a), idlePose(C(a), t, addPose(keyPose([[0, base], [3, base], [3.5, up], [4.5, up], [5, base]], u), { wristR: [w, w * .5, 0], elbowR: [w * .4, 0, 0] }))); blink(C(a), t, 'focused');
    for (let i = 0; i < tp.count; i++) { const x = t0[i * 3]; tp.array[i * 3 + 2] = Math.sin(x * 2 + t * 3) * .02; tp.array[i * 3 + 1] = t0[i * 3 + 1] - (1 - Math.pow(x / 1.6, 2)) * .06; } tp.needsUpdate = true; }); } };

A.HC030 = { name: 'Viết bằng bút lông', build(K) {
  const root = stage(K, { wallC: '#1a1714' }), a = actor(K, 'NV029', { hold: { R: ['brush', [0, -.02, .03], [.5, 0, 0]] } }); hideSkirts(a);
  const dk = desk(K, { w: 1.0, c: '#3b2818' }); dk.position.set(0, 0, .52); root.add(dk, chair(K), a);
  root.add(box(K, .3, .004, .4, 'paper', '#eadfc4', [-.05, .745, .45]), cyl(K, .03, .035, .05, 'glass', '#101820', [.28, .77, .42], null, 12), cyl(K, .02, .02, .16, 'plastic', '#e8dfc8', [-.38, .82, .62], null, 10));
  const fl = new THREE.PointLight('#ffb860', 1.8, 3, 1.7); fl.position.set(-.38, .95, .62); root.add(fl);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.012, .04, 8), new THREE.MeshBasicMaterial({ color: '#ffc870' })); flame.position.set(-.38, .92, .62); root.add(flame);
  const write = addPose(sitP(a, { lean: .14 }), { shoulderR: [-.85, 0, .05], elbowR: [-1.05, 0, 0], wristR: [.2, 0, 0], shoulderL: [-.7, 0, -.15], elbowL: [-1.1, 0, 0], neck: [.3, 0, 0], head: [.25, 0, 0] });
  const dip = addPose(write, { shoulderR: [-.05, 0, -.3], chest: [0, -.1, 0] }), read = addPose(write, { shoulderR: [.3, 0, 0], elbowR: [.2, 0, 0], spine: [-.08, 0, 0], neck: [-.05, 0, 0] });
  return clip({ object: root, env: 'night', view: { pos: [1.25, 1.3, 1.9], aim: [0, .9, .4], fov: 34 } }, 6, (u, t) => {
    const w = u > 1.2 && u < 3.8 ? Math.sin(u * 16) * .05 : 0;
    pose(C(a), idlePose(C(a), t, addPose(keyPose([[0, write], [.5, dip], [1.0, write], [3.8, write], [4.4, read], [5.6, read], [6, write]], u), { wristR: [w, 0, w], shoulderR: [0, 0, w * .5] }))); blink(C(a), t, u > 4.2 ? 'calm' : 'focused');
    fl.intensity = 1.6 + Math.sin(t * 13) * .2; flame.scale.y = 1 + Math.sin(t * 17) * .15; }); } };

export const ASSETS = A;
