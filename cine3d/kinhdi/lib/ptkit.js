// Bộ dựng dùng chung cho PT (phương tiện) và FX (hiệu ứng) — procedural three.js, không tài sản ngoài.
// Hình khối xe: đùn (extrude) biên dạng nhìn ngang + vòm bánh xe; kính = khối kính tối + khung cột sơn hai bên.
// Hạt: Points + texture chấm mềm vẽ bằng canvas (cùng ý tưởng dotTex của engine/sets.js, viết lại vì hàm đó không export).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat } from './kit.js';
import { rng, noise1 } from '../../engine/util.js';

const MC = {};
export function M(kind, color, o) { const k = kind + color + JSON.stringify(o || {}); return MC[k] || (MC[k] = mat(kind, color, o)); }
export const glassM = () => MC.__glass || (MC.__glass = new THREE.MeshPhysicalMaterial({ color: '#0d141c', roughness: .06, metalness: .4, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.4 }));
export const chromeM = () => M('metal', '#d9dcdf', { rough: .12 });
export const rubberM = () => M('plastic', '#141414', { rough: .9 });
export function lampM(color = '#fff2cf', ei = 1) { const k = 'lamp' + color + ei; if (MC[k]) return MC[k]; const m = new THREE.MeshStandardMaterial({ color: '#111', emissive: new THREE.Color(color), emissiveIntensity: ei, roughness: .2 }); return (MC[k] = m); }

export function setShadow(o, cast = true) { o.traverse(c => { if (c.isMesh) { c.castShadow = cast; c.receiveShadow = true; } }); return o; }
export function shape(pts, holes = []) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  return s;
}
// đùn biên dạng (x,y) theo trục z, tâm z = 0
export function ext(pts, depth, material, { bevel = .03, holes = [], bseg = 2, z = 0 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape(pts, holes), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: bseg, curveSegments: 6 });
  g.translate(0, 0, -depth / 2 + z); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}
export function rbox(w, h, d, r, material, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * .999), material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function bx(w, h, d, material, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function cy(rt, rb, h, material, x = 0, y = 0, z = 0, n = 16, axis = 'y') {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, n), material); m.position.set(x, y, z);
  if (axis === 'x') m.rotation.z = Math.PI / 2; if (axis === 'z') m.rotation.x = Math.PI / 2; m.castShadow = m.receiveShadow = true; return m;
}
const _up = new THREE.Vector3(0, 1, 0);
export function tube(a, b, r, material, n = 8, r2) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, L, n), material);
  m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.castShadow = m.receiveShadow = true; return m;
}
// dây chằng / dây điện: LineSegments mảnh (rẻ hơn ống)
export function lines(pairs, color = '#1b1712', opacity = 1) {
  const p = new Float32Array(pairs.length * 6); pairs.forEach(([a, b], i) => { p.set(a, i * 6); p.set(b, i * 6 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
}

// biên dạng thân có vòm bánh: đáy y=yb từ xr tới xf, vòm quanh trục bánh (cx, cy) bán kính R; top: điểm từ trước ra sau
export function archBody(xr, xf, yb, arches, top) {
  const pts = [[xr, yb]];
  for (const [cx, cy, R] of [...arches].sort((a, b) => a[0] - b[0])) {
    const s = Math.max(-1, Math.min(1, (yb - cy) / R)), al = Math.asin(s), dx = R * Math.cos(al);
    pts.push([cx - dx, yb]); const n = 12;
    for (let i = 1; i < n; i++) { const a = (Math.PI - al) - (Math.PI - 2 * al) * i / n; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    pts.push([cx + dx, yb]);
  }
  pts.push([xf, yb]); return pts.concat(top);
}
// cabin: khối kính + khung cột hai bên (lỗ = cửa sổ) + mái
export function cabin(outline, holes, W, frameMat, roofPts, roofMat) {
  const g = new THREE.Group();
  g.add(ext(outline, W - .16, glassM(), { bevel: .02 }));
  for (const s of [-1, 1]) g.add(ext(outline, .035, frameMat, { holes, bevel: .012, z: s * (W / 2 - .045) }));
  if (roofPts) g.add(ext(roofPts, W - .1, roofMat || frameMat, { bevel: .03 }));
  return g;
}

// bánh xe: trục theo z. style: 'car' (lốp + mâm + chụp), 'spoke' (nan gỗ/thép), 'disc'
const WG = {};
export function wheel({ r = .34, w = .2, style = 'car', white = false, rim = '#c9ccd0', tire = '#151515', spokes = 12, hub = .4, wood = '#5a3d22', iron = '#2a2a2c' } = {}) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  if (style === 'car') {
    const k = 'car' + r + w; WG[k] ||= { tire: new THREE.TorusGeometry(r * .78, r * .22, 10, 28), side: new THREE.CylinderGeometry(r * .62, r * .62, w * .7, 24), cap: new THREE.SphereGeometry(r * .36, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2) };
    const t = new THREE.Mesh(WG[k].tire, M('plastic', tire, { rough: .9 })); t.scale.z = w / (r * .44); spin.add(t);
    const s = new THREE.Mesh(WG[k].side, M('metal', rim, { rough: .3 })); s.rotation.x = Math.PI / 2; spin.add(s);
    if (white) { const wr = new THREE.Mesh(new THREE.TorusGeometry(r * .64, r * .06, 6, 28), M('plastic', '#eeeae0', { rough: .5 })); wr.position.z = w * .38; spin.add(wr); const wr2 = wr.clone(); wr2.position.z = -w * .38; spin.add(wr2); }
    for (const s2 of [-1, 1]) { const c = new THREE.Mesh(WG[k].cap, chromeM()); c.rotation.x = s2 * Math.PI / 2; c.scale.y = .35; c.position.z = s2 * w * .35; spin.add(c); }
  } else if (style === 'truck') {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r * .74, r * .26, 10, 28), M('plastic', tire, { rough: .95 })); t.scale.z = w / (r * .52); spin.add(t);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r * .5, r * .5, w * .8, 20), M('plastic', rim, { rough: .6 })); s.rotation.x = Math.PI / 2; spin.add(s);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(r * .16, r * .2, w * .95, 12), M('metal', '#3a3a36', { rough: .5 })); hb.rotation.x = Math.PI / 2; spin.add(hb);
  } else { // spoke: vành sắt + nan + moay-ơ (xe ngựa, xe đạp, đầu máy)
    const thick = style === 'bike' ? r * .035 : r * .07;
    const rimG = new THREE.Mesh(new THREE.TorusGeometry(r - thick, thick, 6, 36), M(style === 'bike' ? 'plastic' : 'metal', style === 'bike' ? tire : iron, { rough: .6 })); rimG.scale.z = w / (thick * 2); spin.add(rimG);
    if (style !== 'bike') { const fel = new THREE.Mesh(new THREE.TorusGeometry(r - thick * 2.6, thick * .9, 6, 36), M('wood', wood)); fel.scale.z = w * .8 / (thick * 1.8); spin.add(fel); }
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(r * .12, r * .14, w * 1.6, 12), style === 'bike' ? chromeM() : M('wood', wood)); hubM.rotation.x = Math.PI / 2; spin.add(hubM);
    const sr = style === 'bike' ? .004 : r * .035;
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, zz = style === 'bike' ? (i % 2 ? .02 : -.02) : 0;
      spin.add(tube([Math.cos(a) * r * .1, Math.sin(a) * r * .1, zz], [Math.cos(a) * (r - thick * 2), Math.sin(a) * (r - thick * 2), 0], sr, style === 'bike' ? chromeM() : M('wood', wood), 5)); }
  }
  g.userData.spin = spin; setShadow(g); return g;
}

// tròn mềm cho hạt
let _dot; export function dotTex() { if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _dot = new THREE.CanvasTexture(c); return _dot; }
// đám mây khói/sương mềm (texture nhiễu)
let _puff; export function puffTex() { if (_puff) return _puff; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = rng(5);
  for (let i = 0; i < 40; i++) { const x = 64 + (r() - .5) * 60, y = 64 + (r() - .5) * 60, s = 18 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  const m = g.createRadialGradient(64, 64, 20, 64, 64, 64); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = m; g.fillRect(0, 0, 128, 128);
  _puff = new THREE.CanvasTexture(c); return _puff; }

// Points có bộ nhớ vị trí; step(i, t, p) ghi vị trí hạt i vào p (Float32Array offset) — dùng cho mưa, tuyết, bụi, tàn lửa
export function particles(N, { size = .05, color = '#ffffff', opacity = 1, additive = false, tex = dotTex(), atten = true } = {}) {
  const pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size, color, map: tex, transparent: true, opacity, depthWrite: false, sizeAttenuation: atten, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.pos = pos; return p;
}
// cột khói/hơi nước: nhiều sprite mềm bay lên, nở dần, trôi theo gió. Trả { group, update(t) }
export function plume({ origin = [0, 0, 0], n = 40, rise = 1.2, spread = .5, grow = 2.5, size = .6, wind = [1, 0, 0], color = '#d8d8d8', life = 5, opacity = .55, seed = 3 } = {}) {
  const G = new THREE.Group(), r = rng(seed), S = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, depthWrite: false, opacity: 0, rotation: r() * 6.28 });
    const s = new THREE.Sprite(m); G.add(s); S.push({ s, ph: i / n, dx: (r() - .5) * spread, dz: (r() - .5) * spread, k: .7 + r() * .6 });
  }
  const update = t => { for (const q of S) { const u = ((t / life + q.ph) % 1 + 1) % 1, h = u * life;
    q.s.position.set(origin[0] + wind[0] * h * h * .5 * q.k + q.dx * u * 3, origin[1] + rise * h * q.k + wind[1] * h, origin[2] + wind[2] * h * q.k + q.dz * u * 3);
    q.s.scale.setScalar(size * (1 + grow * u)); q.s.material.opacity = opacity * Math.min(1, u * 8) * (1 - u) * (1 - u); } };
  update(0); return { group: G, update };
}

// mặt nước sóng (dịch đỉnh trên CPU, lưới thưa): trả { mesh, update(t) }
export function waterPlane({ size = 300, seg = 90, color = '#1f2d36', amp = .35, rough = .22, chop = 1 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: .15 });
  const w = new THREE.Mesh(g, m); w.receiveShadow = true; const p = g.attributes.position, base = Float32Array.from(p.array);
  const update = t => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2];
    p.array[i * 3 + 1] = amp * (Math.sin(x * .12 + t * .9) * .6 + Math.sin(z * .17 - t * 1.1 + x * .05) * .4 + Math.sin((x + z) * .4 * chop + t * 1.7) * .18); }
    p.needsUpdate = true; g.computeVertexNormals(); };
  update(0); return { mesh: w, update };
}

// thân tàu tham số: dài L, rộng B, mớn D, mạn chắn sóng bw, độ cong boong sheer. Trả { hull, deck } (trục x: mũi +x)
export function hullGeo({ L = 30, B = 7, D = 3.2, sheer = .8, bw = .9, bowP = 1.6, sternP = .6, nu = 48, nv = 16 } = {}) {
  const hb = u => B / 2 * (u > .5 ? Math.max(.02, Math.pow(Math.cos((u - .5) * Math.PI), 1 / bowP)) : Math.max(sternP, Math.pow(Math.cos((.5 - u) * Math.PI), .35)));
  const sh = u => sheer * Math.pow(2 * u - 1, 2) + (u > .5 ? sheer * .4 * (2 * u - 1) : 0);
  const dep = u => D * (u > .9 ? Math.max(.2, 1 - (u - .9) * 6) : u < .04 ? .8 + u * 5 : 1);
  const P = [], I = []; const rows = nv + 3;
  for (let i = 0; i <= nu; i++) { const u = i / nu, x = L * (u - .5), h = hb(u), y0 = sh(u);
    // v: 0 = mép mạn trái trên, ... đáy ..., mạn phải trên
    const ring = [];
    ring.push([x, y0 + bw, -h * .98]); ring.push([x, y0, -h]);
    for (let j = 1; j < nv; j++) { const th = -Math.PI / 2 + Math.PI * j / nv; const c = Math.cos(th);
      ring.push([x, y0 - dep(u) * Math.pow(c, .7) - (y0) * Math.pow(c, 3), h * Math.sin(th) * (1 - .15 * c)]); }
    ring.push([x, y0, h]); ring.push([x, y0 + bw, h * .98]);
    ring.forEach(p => P.push(...p));
  }
  const R = nv + 3;
  { const C = P.length / 3; let cy0 = 0, cz0 = 0; for (let j = 0; j < R; j++) { cy0 += P[j * 3 + 1]; cz0 += P[j * 3 + 2]; } P.push(-L / 2, cy0 / R, cz0 / R);
    for (let j = 0; j < R - 1; j++) I.push(C, j + 1, j); I.push(C, 0, R - 1); }   // vách đuôi (transom)
  for (let i = 0; i < nu; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + R; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // boong
  const DP = [], DI = []; const nz = 8;
  for (let i = 0; i <= nu; i++) { const u = i / nu, x = L * (u - .5), h = hb(u) * .97, y = sh(u) + .02; for (let k = 0; k <= nz; k++) DP.push(x, y, -h + 2 * h * k / nz); }
  for (let i = 0; i < nu; i++) for (let k = 0; k < nz; k++) { const a = i * (nz + 1) + k, b = a + nz + 1; DI.push(a, a + 1, b, b, a + 1, b + 1); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(DP, 3)); dg.setIndex(DI); dg.computeVertexNormals();
  return { hull: g, deck: dg, hb, sh };
}

// texture ván gỗ boong / ván ốp
export function plankTex(key, base = '#7a5a3a', line = 'rgba(30,18,8,.55)', n = 16, w = 512) {
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), r = rng(key.length * 7 + n);
  g.fillStyle = base; g.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) { const y = i * w / n; g.fillStyle = `rgba(${r() * 40 | 0},${r() * 25 | 0},0,${.08 + r() * .12})`; g.fillRect(0, y, w, w / n); g.fillStyle = line; g.fillRect(0, y, w, 2);
    for (let k = 0; k < 3; k++) { const x = r() * w; g.fillRect(x, y, 2, w / n); } }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${r() * .06})`; g.fillRect(r() * w, r() * w, 30 + r() * 80, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ngựa cách điệu tỷ lệ thật (cao vai ~1,6 m), đầu hướng +x. Trả group có userData.legs để đung đưa
export function horse({ coat = '#5a3a24', mane = '#1e140e', seed = 1 } = {}) {
  const G = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: coat, roughness: .55 }), mm = new THREE.MeshStandardMaterial({ color: mane, roughness: .8 }), hoof = M('plastic', '#1a1612', { rough: .7 });
  const cap = (r, len, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len ?? d.length(), 6, 16), cm);
    m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(_up, d.normalize()); return m; };
  // thân: lathe theo trục x (mông → ngực), dẹt hai bên
  const lat = (prof, n = 20) => { const g = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(Math.max(.001, r), x)), n); g.rotateZ(-Math.PI / 2); return g; };
  const bg = lat([[-1.02, 0], [-.98, .2], [-.85, .33], [-.6, .38], [-.2, .37], [.2, .38], [.55, .36], [.78, .3], [.9, .15], [.93, 0]]); bg.scale(1, 1, .82);
  const body = new THREE.Mesh(bg, cm); body.position.set(0, 1.3, 0); G.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 10), cm); belly.scale.set(1.8, .8, .9); belly.position.set(0, 1.12, 0); G.add(belly);
  G.add(tube([.55, 1.38, 0], [1.0, 1.98, 0], .12, cm, 14, .24));                                                     // cổ thuôn
  const hgeo = lat([[0, 0], [.04, .1], [.14, .13], [.3, .1], [.45, .08], [.55, .075], [.6, .04], [.62, 0]], 14); hgeo.scale(1, 1, .72);
  const head = new THREE.Mesh(hgeo, cm); head.position.set(.98, 2.03, 0); head.rotation.z = -.95; G.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(.035, .13, 6), cm); e.position.set(.98, 2.14, s * .06); e.rotation.z = -.25; G.add(e);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.02, 8, 6), M('dark', '#0b0805')); eye.position.set(1.08, 1.97, s * .085); G.add(eye);
    const nos = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 5), M('dark', '#0b0805')); nos.position.set(1.36, 1.66, s * .05); G.add(nos); }
  const mn = new THREE.Mesh(new THREE.BoxGeometry(.06, .66, .045), mm); mn.position.set(.8, 1.78, 0); mn.rotation.z = .68; G.add(mn);
  const fore = new THREE.Mesh(new THREE.BoxGeometry(.05, .14, .04), mm); fore.position.set(1.0, 2.1, 0); fore.rotation.z = -.4; G.add(fore);
  G.add(tube([-.95, 1.48, 0], [-1.1, .72, 0], .03, mm, 8, .09));                                                     // đuôi
  const legs = [];
  for (const [lx, lz, ph, back] of [[.55, .17, 0, 0], [.55, -.17, Math.PI, 0], [-.6, .17, Math.PI, 1], [-.6, -.17, 0, 1]]) {
    const L = new THREE.Group(); L.position.set(lx, 1.18, lz);
    L.add(tube([0, .05, 0], [back ? -.06 : .02, -.5, 0], back ? .085 : .07, cm, 10, back ? .15 : .11)); const low = new THREE.Group(); low.position.set(back ? -.06 : .02, -.5, 0); L.add(low);
    low.add(tube([0, 0, 0], [0, -.55, 0], .035, cm, 8, .045)); low.add(cy(.05, .06, .07, hoof, 0, -.58, 0, 10));
    const knee = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), cm); low.add(knee); const fet = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), cm); fet.position.y = -.5; low.add(fet);
    G.add(L); legs.push({ L, low, ph });
  }
  const strap = M('cloth', '#1a1410'); const collar = new THREE.Mesh(new THREE.TorusGeometry(.24, .045, 8, 20), strap); collar.position.set(.72, 1.58, 0); collar.rotation.y = Math.PI / 2; collar.rotation.x = .55; G.add(collar);
  { const band = new THREE.Mesh(new THREE.TorusGeometry(.4, .03, 6, 24), strap); band.rotation.y = Math.PI / 2; band.scale.set(1, 1.05, .85); band.position.set(.05, 1.26, 0); G.add(band); } G.add(tube([1.2, 1.78, .1], [.3, 1.66, .3], .008, strap, 4)); G.add(tube([1.2, 1.78, -.1], [.3, 1.66, -.3], .008, strap, 4));
  const blk = new THREE.Mesh(new THREE.TorusGeometry(.11, .015, 4, 12), strap); blk.position.set(1.16, 1.84, 0); blk.rotation.y = Math.PI / 2; G.add(blk);
  G.userData.legs = legs; G.userData.walk = t => { for (const q of legs) { const a = Math.sin(t * 5 + q.ph); q.L.rotation.z = a * .28; q.low.rotation.z = Math.max(0, -a) * .5; } };
  setShadow(G); return G;
}

// nền đơn giản cho preview: đĩa đất/đường
export function groundDisc(r = 30, color = '#26282b', kind = 'ground') { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), M(kind, color)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; }
export { THREE, noise1, rng };
