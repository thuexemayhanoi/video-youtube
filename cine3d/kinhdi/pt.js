// PT001–PT015 · Phương tiện 3D cho kênh phim tài liệu bí ẩn (procedural three.js, không logo/huy hiệu thật).
// Mỗi build trả { object, update(t), view, times }. Preview: 2 mốc = 2 góc máy quay quanh xe (opts.noOrbit = true để tắt khi dựng cảnh).
// opts chung: lightsOn (đèn pha sáng), wheelsSpin (số vòng/giây khi xe chạy, mặc định 0), noOrbit, noGround.
import { shape, M, glassM, chromeM, rubberM, lampM, setShadow, ext, rbox, bx, cy, tube, lines, archBody, cabin, wheel, plume, waterPlane, hullGeo, plankTex, horse, groundDisc, THREE, rng } from './lib/ptkit.js';

// ----------------------------------------------------------------- khung trình bày (xoay quanh xe giữa 2 mốc)
function present(G, opts, { aim = [0, .8, 0], dist = 8, h = 2, fov = 30, a = [.6, 2.5], env = 'studio', ground = 30, groundColor = '#2a2b2d', extra = [], update, light, aper, fog } = {}) {
  const root = new THREE.Group(); root.add(G); extra.forEach(e => root.add(e));
  if (ground && !opts.noGround) root.add(groundDisc(ground, groundColor));
  const cam = ang => [aim[0] + Math.cos(ang) * dist, aim[1] + h, aim[2] + Math.sin(ang) * dist];
  return { object: root, env, light, aper, view: { pos: cam(a[0]), aim, fov }, times: [0, 1],
    update(t, ctx) { update && update(t);
      if (fog && ctx && ctx.scene && !opts.noFog) { ctx.scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]); ctx.scene.background = new THREE.Color(fog[0]); }
      if (ctx && ctx.camera && !opts.noOrbit) { const ang = a[0] + (a[1] - a[0]) * Math.min(1, Math.max(0, t)); ctx.camera.position.set(...cam(ang)); ctx.camera.lookAt(...aim); } } };
}
const spinAll = (ws, t, rps = 0) => ws.forEach(w => { w.userData.spin.rotation.z = -t * rps * Math.PI * 2; });
function headlamp(r, x, y, z, on) { const g = new THREE.Group(); const ring = cy(r * 1.15, r * 1.15, .04, chromeM(), 0, 0, 0, 20, 'x'); g.add(ring);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lampM('#fff3d6', on ? 3 : .25)); lens.rotation.z = -Math.PI / 2; lens.scale.y = .35; lens.position.x = .02; g.add(lens);
  g.position.set(x, y, z); return g; }
function grilleBars(x, y0, y1, zw, n, m = chromeM(), vertical = false) { const g = new THREE.Group();
  g.add(bx(.03, y1 - y0, zw, M('dark', '#090909'), x - .01, (y0 + y1) / 2, 0));
  for (let i = 0; i <= n; i++) { if (vertical) g.add(bx(.04, y1 - y0, .02, m, x, (y0 + y1) / 2, -zw / 2 + zw * i / n)); else g.add(bx(.04, .02, zw, m, x, y0 + (y1 - y0) * i / n, 0)); }
  return g; }
function spotOn(G, on, pos, target) { if (!on) return; for (const s of [-1, 1]) { const L = new THREE.SpotLight('#fff1d0', 40, 40, .45, .5, 1.5); L.position.set(pos[0], pos[1], pos[2] * s); L.target.position.set(target[0], 0, pos[2] * s); G.add(L, L.target); } }

// ----------------------------------------------------------------- xe hơi dùng chung biên dạng
function sedan(s, opts) {
  const G = new THREE.Group(), paint = M('plastic', s.paint, { rough: s.rough ?? .22 }), W = s.W;
  const bev = s.split ? .05 : (s.bevel ?? .06); s = { ...s, xf: Math.max(...s.top.map(p => p[0])) + bev, xr: Math.min(...s.top.map(p => p[0])) - bev, bx0: s.xr, bx1: s.xf };
  const arches = s.wheels.map(x => [x, s.r, s.r + .045]);
  if (s.split) { // hai màu: thân dưới / thân trên (xe cảnh sát Nhật)
    const lower = archBody(s.bx0, s.bx1, s.yb, arches, [[s.bx1, s.split], [s.bx0, s.split]]);
    G.add(ext(lower, W, M('plastic', s.lower, { rough: .25 }), { bevel: .05 }));
    G.add(ext([[s.bx0, s.split - .001], [s.bx1, s.split - .001], ...s.top.filter(p => p[1] > s.split)], W, paint, { bevel: .05 }));
  } else G.add(ext(archBody(s.bx0, s.bx1, s.yb, arches, s.top), W, paint, { bevel: s.bevel ?? .06 }));
  G.add(cabin(s.cab, s.win, W - .06, s.frame ? M('plastic', s.frame, { rough: .3 }) : paint, s.roof, s.roofMat ? M(s.roofMat[0], s.roofMat[1], { rough: .7 }) : paint));
  const ws = []; for (const x of s.wheels) for (const z of [-1, 1]) { const w = wheel({ r: s.r, w: s.tw ?? .2, white: s.whitewall, rim: s.rim ?? '#bfc3c7' }); w.position.set(x, s.r, z * (W / 2 - (s.tw ?? .2) / 2 + .03)); G.add(w); ws.push(w); }
  // cản trước/sau, đèn, lưới tản nhiệt
  const bm = s.bumper === 'black' ? M('plastic', '#1a1a1a', { rough: .5 }) : chromeM();
  G.add(rbox(.16, .15, W + .02, .05, bm, s.xf + .06, s.bumperY ?? .42, 0)); G.add(rbox(.16, .15, W + .02, .05, bm, s.xr - .06, s.bumperY ?? .42, 0));
  if (s.grille) G.add(grilleBars(s.xf + .045, s.grille[0], s.grille[1], s.grille[2], s.grille[3], s.bumper === 'black' ? M('plastic', '#222', { rough: .4 }) : chromeM(), s.grille[4]));
  for (const L of s.lamps || []) { if (L.rect) { G.add(bx(.04, L.h, L.w, lampM('#fff3d6', opts.lightsOn ? 3 : .3), s.xf + .05, L.y, L.z)); G.add(bx(.04, L.h, L.w, lampM('#fff3d6', opts.lightsOn ? 3 : .3), s.xf + .05, L.y, -L.z)); }
    else { G.add(headlamp(L.r, s.xf + .03, L.y, L.z, opts.lightsOn)); G.add(headlamp(L.r, s.xf + .03, L.y, -L.z, opts.lightsOn)); } }
  for (const L of s.tail || []) for (const z of [-1, 1]) G.add(bx(.05, L.h, L.w, lampM('#ff2a1a', opts.lightsOn ? 2.5 : .5), (L.x ?? s.xr) - .03, L.y, z * L.z));
  // tay nắm cửa + khe cửa
  for (const d of s.doors || []) for (const z of [-1, 1]) { G.add(bx(.12, .025, .02, chromeM(), d[0] - .15, d[1], z * (W / 2 + .045))); G.add(bx(.008, d[2], .004, M('dark', '#050505'), d[0], d[1] - d[2] / 2 + .08, z * (W / 2 + .058))); }
  spotOn(G, opts.lightsOn, [s.xf, .7, .6], [s.xf + 12]);
  setShadow(G); G.userData.wheels = ws; return { G, ws };
}

// ----------------------------------------------------------------- PT001 xe tải quân sự Liên Xô 1950s (3 cầu, thùng bạt, xích tuyết)
function truck(opts) {
  const G = new THREE.Group(), olive = M('plastic', '#4a5232', { rough: .75 }), dark = M('plastic', '#1d1f18', { rough: .8 }), canvas = M('cloth', '#6b6a4c');
  G.add(bx(6.4, .18, .9, dark, -.1, .95, 0));                                       // khung gầm
  // mui động cơ + lưới tản nhiệt dọc
  G.add(rbox(1.6, .62, 1.0, .08, olive, 2.45, 1.45, 0));
  G.add(grilleBars(3.27, 1.0, 1.72, .9, 12, M('plastic', '#2e3322', { rough: .6 }), true));
  G.add(rbox(.1, .78, 1.02, .03, olive, 3.25, 1.36, 0));
  for (const s of [-1, 1]) { G.add(headlamp(.11, 3.18, 1.55, s * .78, opts.lightsOn)); G.add(cy(.03, .03, .2, dark, 3.1, 1.43, s * .78)); }
  // chắn bùn trước dạng cánh cong
  for (const s of [-1, 1]) { const f = ext([[3.25, 1.05], [3.1, 1.32], [2.75, 1.48], [2.3, 1.48], [1.85, 1.3], [1.6, 1.0], [1.72, .98], [1.95, 1.2], [2.3, 1.36], [2.75, 1.36], [3.05, 1.22], [3.12, 1.04]], .42, olive, { bevel: .03, z: s * .78 }); G.add(f);
    G.add(bx(.9, .05, .35, dark, 1.25, 1.0, s * 1.02)); }                                 // bậc lên xuống
  // cabin
  const cabPts = [[.35, .98], [1.65, .98], [1.65, 1.78], [1.52, 2.42], [.35, 2.45]];
  G.add(ext(cabPts, 1.95, olive, { bevel: .05, holes: [] }));
  for (const s of [-1, 1]) { G.add(bx(.62, .45, .02, glassM(), 1.12, 2.05, s * 1.01)); G.add(bx(.04, 1.0, .02, M('dark', '#050505'), .55, 1.55, s * 1.01)); G.add(bx(.12, .03, .03, M('metal', '#555', { rough: .5 }), .7, 1.62, s * 1.02));
    G.add(bx(.03, .5, .78, glassM(), 1.62, 2.1, s * .44)); G.add(tube([1.6, 2.3, s * 1.0], [1.75, 2.2, s * 1.25], .012, dark, 4)); G.add(bx(.03, .16, .12, glassM(), 1.75, 2.2, s * 1.27)); }
  G.add(bx(.04, .55, .06, olive, 1.64, 2.1, 0));
  // thùng hàng gỗ + bạt căng trên khung vòm
  G.add(bx(3.6, .1, 2.2, M('wood', '#4b4630'), -1.55, 1.12, 0));
  for (const s of [-1, 1]) G.add(bx(3.6, .48, .06, olive, -1.55, 1.4, s * 1.08));
  G.add(bx(.06, .48, 2.2, olive, -3.33, 1.4, 0)); G.add(bx(.06, .48, 2.2, olive, .22, 1.4, 0));
  const cg = new THREE.CylinderGeometry(1.1, 1.1, 3.62, 28, 1, false, -Math.PI / 2, Math.PI); cg.rotateZ(Math.PI / 2); cg.scale(1, .78, 1);
  const cv = new THREE.Mesh(cg, canvas); cv.position.set(-1.55, 1.62, 0); G.add(cv);
  for (const x of [-3.2, -2.3, -1.4, -.5, .1]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(1.115, .025, 6, 20, Math.PI), dark); rib.rotation.y = Math.PI / 2; rib.scale.set(1, .78, 1); rib.position.set(x, 1.62, 0); G.add(rib); }
  // bánh xe + xích chống trượt
  const ws = [];
  for (const x of [2.45, -1.05, -2.25]) for (const s of [-1, 1]) { const w = wheel({ r: .5, w: .3, style: 'truck', rim: '#3c4430' }); w.position.set(x, .5, s * .86); G.add(w); ws.push(w);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const c = bx(.04, .03, .32, M('metal', '#4a4a48', { rough: .6 }), Math.cos(a) * .5, Math.sin(a) * .5, 0); c.rotation.z = a; w.userData.spin.add(c); } }
  G.add(rbox(.12, .16, 2.0, .04, dark, 3.32, .95, 0));
  G.add(tube([-.1, .62, -.5], [-.1, .62, .5], .05, dark, 8));
  setShadow(G); return { G, ws };
}

// ----------------------------------------------------------------- PT002 đầu máy hơi nước + toa gỗ
function locomotive(opts) {
  const au = opts.variant === 'au', G = new THREE.Group();
  const black = M('plastic', au ? '#1f3a2a' : '#141414', { rough: .45 }), red = M('plastic', '#7a1a12', { rough: .5 }), brass = M('metal', '#b08a3a', { rough: .3 }), iron = M('metal', '#2c2c2c', { rough: .55 });
  // đường ray
  const rail = M('metal', '#5c5650', { rough: .4 }), sleeper = M('wood', '#3b2e22');
  for (const s of [-1, 1]) G.add(bx(40, .12, .07, rail, -8, .06, s * .72));
  for (let i = 0; i < 64; i++) G.add(bx(.22, .1, 2.4, sleeper, 11 - i * .62, -.0, 0));
  // nồi hơi
  G.add(cy(.78, .78, 5.6, black, 1.4, 2.1, 0, 28, 'x'));
  G.add(cy(.84, .84, .9, M('plastic', '#0c0c0c', { rough: .6 }), 4.4, 2.1, 0, 28, 'x'));
  G.add(cy(.6, .6, .06, iron, 4.88, 2.1, 0, 24, 'x'));
  for (const x of [-.6, .9, 2.4, 3.9]) G.add(cy(.8, .8, .06, brass, x, 2.1, 0, 28, 'x'));
  G.add(cy(.2, .26, .9, black, 4.3, 3.15, 0, 16)); G.add(cy(.3, .2, .12, black, 4.3, 3.62, 0, 16));    // ống khói
  { const d = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass); d.position.set(2.2, 2.82, 0); G.add(d); }   // vòm hơi
  { const d = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), black); d.position.set(.6, 2.82, 0); G.add(d); }     // vòm cát
  G.add(cy(.05, .05, .35, brass, -.6, 3.0, 0, 8));                                              // còi
  // cabin
  G.add(rbox(1.9, 1.6, 2.5, .04, black, -2.2, 2.7, 0)); G.add(rbox(2.3, .12, 2.8, .05, black, -2.2, 3.56, 0));
  for (const s of [-1, 1]) { G.add(bx(.7, .7, .02, glassM(), -2.0, 3.05, s * 1.26)); }
  G.add(bx(.02, .5, .5, glassM(), -1.24, 3.1, .7)); G.add(bx(.02, .5, .5, glassM(), -1.24, 3.1, -.7));
  // bệ, xi lanh, bánh dẫn động + thanh truyền
  G.add(bx(8.2, .3, 2.2, black, .4, 1.25, 0)); G.add(bx(.25, .5, 2.6, red, 4.95, 1.1, 0));
  for (const s of [-1, 1]) { G.add(cy(.32, .32, 1.1, black, 4.0, 1.25, s * 1.0, 18, 'x')); G.add(cy(.06, .06, .4, chromeM(), 5.15, 1.15, s * .8, 10, 'x')); G.add(cy(.16, .16, .05, chromeM(), 5.36, 1.15, s * .8, 16, 'x')); }
  const ws = [];
  for (const x of [1.6, .1, -1.4]) for (const s of [-1, 1]) { const w = wheel({ r: .78, w: .14, style: 'spoke', spokes: 16, wood: au ? '#2a4a34' : '#1a1a1a', iron: '#262626' }); w.position.set(x, .78, s * .78); G.add(w); ws.push(w); }
  for (const x of [3.4, 4.3]) for (const s of [-1, 1]) { const w = wheel({ r: .42, w: .12, style: 'spoke', spokes: 10, wood: '#1a1a1a' }); w.position.set(x, .42, s * .78); G.add(w); ws.push(w); }
  const rods = []; for (const s of [-1, 1]) { const rod = bx(3.4, .08, .05, chromeM(), .1, .78, s * .9); G.add(rod); rods.push(rod); G.add(bx(2.3, .06, .05, chromeM(), 2.6, 1.0, s * .93)); }
  for (const s of [-1, 1]) for (const z of [.55]) { G.add(cy(.16, .16, .25, iron, 5.1, 1.05, s * z, 14, 'x')); }      // đệm va
  if (au) { const cc = ext([[5.0, .15], [5.8, .15], [5.0, .95]], 2.0, red, { bevel: .02 }); G.add(cc); }
  // toa than
  G.add(rbox(3.2, 1.6, 2.5, .05, black, -4.4, 1.95, 0)); G.add(bx(3.0, .4, 2.3, M('stone', '#151515'), -4.4, 2.85, 0));
  for (const x of [-3.5, -5.3]) for (const s of [-1, 1]) { const w = wheel({ r: .45, w: .12, style: 'spoke', spokes: 10, wood: '#1a1a1a' }); w.position.set(x, .45, s * .78); G.add(w); ws.push(w); }
  // toa khách gỗ
  const wood = M('wood', au ? '#5b2a1a' : '#6a3d1e'), cream = M('plastic', '#d8c9a6', { rough: .6 }), tex = plankTex('coach', au ? '#5b2a1a' : '#6a3d1e', 'rgba(20,10,4,.5)', 10); tex.repeat.set(4, 1);
  const body = rbox(10, 2.3, 2.7, .08, new THREE.MeshPhysicalMaterial({ map: tex, roughness: .5, clearcoat: .4 }), -11.8, 2.15, 0); G.add(body);
  const rp = []; for (let i = 0; i <= 16; i++) { const a = -1 + i / 8; rp.push([1.42 * a, .38 * (1 - a * a)]); } rp.push([1.42, -.02], [-1.42, -.02]);
  const roof = ext(rp, 10.2, M('plastic', '#2a2a2a', { rough: .7 }), { bevel: .03 }); roof.rotation.y = Math.PI / 2; roof.position.set(-11.8, 3.3, 0); G.add(roof);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { G.add(bx(.7, .7, .02, lampM('#ffcf7a', opts.lightsOn ? 1.6 : .08), -7.6 - i * 1.15, 2.55, s * 1.36)); G.add(bx(.85, .06, .03, cream, -7.6 - i * 1.15, 2.95, s * 1.37)); }
  for (const x of [-8.3, -9.3, -14.3, -15.3]) for (const s of [-1, 1]) { const w = wheel({ r: .45, w: .12, style: 'spoke', spokes: 10, wood: '#1a1a1a' }); w.position.set(x, .45, s * .78); G.add(w); ws.push(w); }
  for (const x of [-8.8, -14.8]) G.add(bx(1.8, .3, 2.0, iron, x, .8, 0));
  const smoke = plume({ origin: [4.3, 3.7, 0], n: 46, rise: 1.4, spread: .7, grow: 3.2, size: .9, wind: [-1.1, .1, .15], color: '#c9c6c0', life: 6, opacity: .6, seed: 4 });
  const steam = plume({ origin: [4.9, .9, .9], n: 16, rise: .25, spread: .5, grow: 2, size: .5, wind: [.3, 0, .6], color: '#f2f2f2', life: 2.5, opacity: .45, seed: 9 });
  G.add(smoke.group, steam.group);
  setShadow(G); smoke.group.traverse(o => { o.castShadow = false; }); steam.group.traverse(o => { o.castShadow = false; });
  return { G, ws, rods, smoke, steam };
}

// ----------------------------------------------------------------- tàu thủy: thân tham số + cột + buồm
function sailMesh(w, h, curve, m, taper = 0) { const g = new THREE.PlaneGeometry(w, h, 10, 8); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / w + .5, v = y / h + .5; p.setX(i, x * (1 - taper * (v))); p.setZ(i, curve * Math.sin(u * Math.PI) * (.6 + .4 * Math.sin(v * Math.PI))); }
  g.computeVertexNormals(); const mm = new THREE.Mesh(g, m); mm.castShadow = true; mm.receiveShadow = true; mm.userData.base = Float32Array.from(p.array); return mm; }
function triSail(a, b, c, bulge, m) { // tam giác buồm tam (jib/staysail), phồng theo pháp tuyến
  const n = 8, P = [], I = []; const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
  const N = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).normalize();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; const p = A.clone().multiplyScalar(w).addScaledVector(B, u).addScaledVector(C, v); p.addScaledVector(N, bulge * 27 * u * v * w); P.push(p.x, p.y, p.z); }
  const idx = (i, j) => { let k = 0; for (let q = 0; q < i; q++) k += n - q + 1; return k + j; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { I.push(idx(i, j), idx(i + 1, j), idx(i, j + 1)); if (j < n - i - 1) I.push(idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const mm = new THREE.Mesh(g, m); mm.castShadow = mm.receiveShadow = true; return mm; }

function brigantine(opts) {
  const G = new THREE.Group(), ship = new THREE.Group(); G.add(ship);
  const L = 31, B = 7.4; const { hull, deck, hb, sh } = hullGeo({ L, B, D: 3.6, sheer: .9, bw: 1.0, bowP: 1.5, sternP: .62 });
  const hm = new THREE.Mesh(hull, new THREE.MeshPhysicalMaterial({ color: '#121212', roughness: .55, side: THREE.DoubleSide, clearcoat: .3 })); hm.castShadow = hm.receiveShadow = true; ship.add(hm);
  const dt = plankTex('deck', '#7d6748', 'rgba(25,15,6,.6)', 24); dt.repeat.set(4, 1);
  const dk = new THREE.Mesh(deck, new THREE.MeshStandardMaterial({ map: dt, roughness: .85 })); dk.receiveShadow = true; ship.add(dk);
  // dải sơn trắng mạn (đặc trưng tàu buôn thế kỷ 19) — dải mảnh dưới mép mạn
  const stripe = new THREE.Mesh(hull.clone(), new THREE.MeshStandardMaterial({ color: '#cfc7b5', roughness: .7, side: THREE.DoubleSide })); stripe.scale.set(1.001, 1, 1.004);
  stripe.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('void main() {', 'void main() { if (vY < 0.25 || vY > 0.55) discard;'); };
  ship.add(stripe);
  const wood = M('wood', '#3c2a1a'), spar = M('wood', '#5a4128'), canvas = new THREE.MeshPhysicalMaterial({ color: '#b5b0a4', roughness: .95, side: THREE.DoubleSide, sheen: .5, sheenColor: new THREE.Color('#ddd8cc') });
  // nhà boong, cửa hầm, bánh lái, xuồng (giá xuồng bỏ trống theo cốt truyện)
  ship.add(rbox(4.5, 1.6, 3.6, .1, M('wood', '#6b5338'), -9.5, sh(.2) + .8, 0)); ship.add(rbox(4.9, .15, 4.0, .05, wood, -9.5, sh(.2) + 1.65, 0));
  ship.add(rbox(3, .9, 2.8, .08, M('wood', '#6b5338'), 3.2, sh(.6) + .45, 0)); ship.add(bx(2.2, .4, 2.2, wood, -2, sh(.43) + .25, 0));
  const wheelH = wheel({ r: .6, w: .08, style: 'spoke', spokes: 8, wood: '#4a3420' }); wheelH.rotation.y = Math.PI / 2; wheelH.position.set(-13.2, sh(.07) + 1.4, 0); ship.add(wheelH);
  for (const s of [-1, 1]) ship.add(bx(1.6, .1, .1, wood, -6.5, sh(.29) + 1.3, s * 1.4));
  // cột buồm
  const fx = 5.6, mx = -3.6, fy = sh(.68), my = sh(.38);
  ship.add(cy(.22, .28, 24, spar, fx, fy + 12, 0, 14)); ship.add(cy(.12, .16, 10, spar, fx, fy + 28, 0, 10));
  ship.add(cy(.24, .3, 26, spar, mx, my + 13, 0, 14)); ship.add(cy(.12, .16, 9, spar, mx, my + 29.5, 0, 10));
  ship.add(tube([L / 2 - .6, sh(.98) + .8, 0], [L / 2 + 8, sh(1) + 3.6, 0], .2, spar, 10, .12));              // cần mũi
  // buồm vuông cột mũi (4 tầng)
  const yards = [[fy + 8, 15, 6.5], [fy + 14.5, 13, 6], [fy + 20.5, 11, 5], [fy + 26, 8.5, 4]];
  const sails = [];
  for (const [y, w, h] of yards) { ship.add(cy(.12, .12, w + 1, spar, fx + .25, y + h / 2, 0, 8, 'z'));
    const s = sailMesh(w, h, 1.1, canvas, -.12); s.rotation.y = -Math.PI / 2; s.position.set(fx + .6, y, 0); ship.add(s); sails.push(s); }
  // buồm dọc (gaff) cột chính
  const gs = ext([[0, 0], [10.5, 0], [9.8, 11], [0, 14]], .02, canvas, { bevel: 0 }); gs.position.set(mx - 10.8, my + 3, 0); ship.add(gs); sails.push(gs);
  ship.add(tube([mx, my + 3, 0], [mx - 11, my + 3.4, 0], .14, spar, 8)); ship.add(tube([mx, my + 17, 0], [mx - 9.8, my + 14.2, 0], .12, spar, 8));
  // buồm tam giác mũi
  for (const [k, top] of [[0, fy + 18], [1, fy + 22]]) ship.add(triSail([L / 2 + 6.5 - k * 3, sh(1) + 3.0 - k * .8, 0], [fx + .3, top, 0], [L / 2 - 1 - k * 2, sh(.95) + 1.6, 0], .5, canvas));
  ship.add(triSail([fx - .5, fy + 16, 0], [mx + .4, my + 20, 0], [mx + .5, my + 2.5, 0], .45, canvas));
  // dây chằng
  const P = []; for (const [x, y0, top] of [[fx, fy, fy + 30], [mx, my, my + 32]]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.push([[x - 1.5 + i * .9, y0 + 1, s * hb(x / L + .5) * .96], [x, top - 8 - i * 4, 0]]);
  P.push([[L / 2 + 8, sh(1) + 3.6, 0], [fx, fy + 31, 0]], [[fx, fy + 31, 0], [mx, my + 33, 0]], [[mx, my + 33, 0], [-L / 2 + .5, sh(0) + 1.2, 0]], [[L / 2 + 8, sh(1) + 3.6, 0], [L / 2 - 1, -1.5, 0]]);
  ship.add(lines(P, '#1a140e'));
  setShadow(ship); stripe.castShadow = false;
  ship.position.y = 1.6;
  const sea = waterPlane({ size: 420, seg: 90, color: '#2a3339', amp: .35, rough: .3 });
  return { G, ship, sails, sea };
}

function tender(opts) {
  const G = new THREE.Group(), ship = new THREE.Group(); G.add(ship);
  const L = 26, B = 5.6; const { hull, deck, sh } = hullGeo({ L, B, D: 2.4, sheer: .7, bw: .8, bowP: 1.4, sternP: .7 });
  const hm = new THREE.Mesh(hull, new THREE.MeshPhysicalMaterial({ color: '#151515', roughness: .5, side: THREE.DoubleSide, clearcoat: .3 })); ship.add(hm);
  const bottom = new THREE.Mesh(hull.clone(), new THREE.MeshStandardMaterial({ color: '#6b2018', roughness: .7, side: THREE.DoubleSide })); bottom.scale.set(1.002, 1, 1.006);
  bottom.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('void main() {', 'void main() { if (vY > -1.2) discard;'); }; ship.add(bottom);
  const dt = plankTex('deck2', '#80694a', 'rgba(25,15,6,.6)', 20); dt.repeat.set(3, 1); ship.add(new THREE.Mesh(deck, new THREE.MeshStandardMaterial({ map: dt, roughness: .85 })));
  const white = M('plastic', '#d9d4c8', { rough: .55 }), black = M('plastic', '#121212', { rough: .5 }), buff = M('plastic', '#b8945a', { rough: .5 });
  // ca bin + buồng lái có cửa kính
  ship.add(rbox(7, 2.0, 3.4, .08, white, -1.5, sh(.45) + 1.0, 0)); ship.add(rbox(7.6, .14, 3.9, .05, M('wood', '#3c2a1a'), -1.5, sh(.45) + 2.05, 0));
  ship.add(rbox(2.6, 1.6, 3.0, .06, white, 2.6, sh(.6) + 2.9, 0)); ship.add(rbox(3.0, .12, 3.4, .04, M('wood', '#3c2a1a'), 2.6, sh(.6) + 3.75, 0));
  for (let i = 0; i < 4; i++) ship.add(bx(.02, .55, .5, glassM(), 3.91, sh(.6) + 3.1, -1.05 + i * .7));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) ship.add(cy(.14, .14, .05, glassM(), -4.4 + i * 1.1, sh(.45) + 1.2, s * 1.72, 12, 'z'));
  // ống khói đen viền vàng
  ship.add(cy(.6, .65, 4.6, black, -.6, sh(.48) + 4.0, 0, 20)); ship.add(cy(.66, .66, .5, buff, -.6, sh(.48) + 3.0, 0, 20));
  ship.add(cy(.12, .12, 1.6, black, .4, sh(.48) + 3.0, .9, 8));
  // cột + cần + xuồng con
  const spar = M('wood', '#5a4128'); ship.add(cy(.12, .16, 12, spar, 7, sh(.77) + 6, 0, 10)); ship.add(cy(.1, .12, 9, spar, -8, sh(.2) + 4.5, 0, 10));
  ship.add(tube([7, sh(.77) + 1.5, 0], [10.5, sh(.85) + 3.5, 0], .07, spar, 6));
  const boat = rbox(3.4, .5, 1.2, .25, white, -5.2, sh(.3) + 2.5, 1.9); ship.add(boat); for (const x of [-6.4, -4.0]) ship.add(tube([x, sh(.3) + 1.0, 2.4], [x, sh(.3) + 3.2, 2.0], .04, black, 5));
  // lan can
  const rails = []; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const u = .1 + i * .07; }
  ship.add(lines([[[7, sh(.77) + 12, 0], [12.5, sh(1) + .8, 0]], [[7, sh(.77) + 12, 0], [-8, sh(.2) + 9, 0]], [[-8, sh(.2) + 9, 0], [-12.5, sh(0) + 1, 0]], [[7, sh(.77) + 11, 0], [6, sh(.75) + .9, 2.6]], [[7, sh(.77) + 11, 0], [6, sh(.75) + .9, -2.6]]], '#1a140e'));
  setShadow(ship); bottom.castShadow = false; ship.position.y = 1.0;
  const smoke = plume({ origin: [-.6, sh(.48) + 6.4, 0], n: 50, rise: 1.6, spread: .8, grow: 3.5, size: 1.6, wind: [-1.0, .15, .3], color: '#3c3a38', life: 7, opacity: .55, seed: 6 });
  G.add(smoke.group);
  const sea = waterPlane({ size: 420, seg: 90, color: '#28333a', amp: .45, rough: .3 });
  return { G, ship, sea, smoke };
}

// ----------------------------------------------------------------- PT007 máy bay phản lực ba động cơ 1971 (hãng hư cấu)
function trijet(opts) {
  const G = new THREE.Group(), white = M('plastic', '#e9e8e4', { rough: .35 }), metal = M('metal', '#b9bdc2', { rough: .35 }), stripe = M('plastic', '#1f4f5c', { rough: .35 }), orange = M('plastic', '#c8642a', { rough: .4 }), dark = M('plastic', '#2a2c2e', { rough: .5 });
  const R = 1.85, L = 30, y0 = 3.0;
  // thân: trụ + mũi + đuôi thuôn (lathe)
  const prof = []; const N = 40;
  for (let i = 0; i <= N; i++) { const u = i / N, x = -L / 2 - 9 + (L + 14.5) * u; let r = R;
    if (u > .88) r = R * Math.sqrt(Math.max(0, 1 - Math.pow((u - .88) / .12, 2))) ; if (u < .2) r = R * (.25 + .75 * Math.pow(u / .2, .6)); prof.push(new THREE.Vector2(Math.max(.01, r), x)); }
  const lg = new THREE.LatheGeometry(prof, 32); lg.rotateZ(-Math.PI / 2); lg.translate(0, y0, 0);
  // vật liệu thân: trắng trên, kim loại dưới, sọc xanh + cam theo chiều dài (shader theo y)
  const fm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .35, clearcoat: .5 });
  fm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', `#include <color_fragment>
      float h = vP.y - ${y0.toFixed(2)}; vec3 c = vec3(.91,.905,.89);
      if (h < -.35) c = vec3(.66,.68,.70);
      if (h > -.35 && h < .05) c = vec3(.12,.31,.36);
      if (h > .05 && h < .16) c = vec3(.78,.39,.16);
      float win = step(abs(h - .45), .14) * step(.55, fract(vP.x * 1.95)) * step(vP.x, ${(L / 2 - 3).toFixed(1)}) * step(${(-L / 2 + 1).toFixed(1)}, vP.x);
      c = mix(c, vec3(.05,.06,.08), win);
      float ck = step(${(L / 2 + 1.6).toFixed(1)}, vP.x) * step(h, .85) * step(.25, h) * step(vP.x, ${(L / 2 + 3.2).toFixed(1)}) * step(.45, abs(vP.z));
      c = mix(c, vec3(.04,.05,.07), ck);
      diffuseColor.rgb = c;`); };
  const fus = new THREE.Mesh(lg, fm); fus.castShadow = fus.receiveShadow = true; G.add(fus);
  // cánh xuôi sau (dựng geometry trong mặt XY rồi xoay để sải cánh nằm theo z)
  const wingG = (root, tip, span, sweep, t) => { const g = new THREE.ExtrudeGeometry(shape([[0, 0], [root, 0], [sweep + tip, span], [sweep, span]]), { depth: t, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 }); g.translate(0, 0, -t / 2); g.rotateX(Math.PI / 2); return g; };
  for (const s of [-1, 1]) { const wg = wingG(5.8, 2.4, 14.5, -5.2, .35); if (s < 0) wg.scale(1, 1, -1); const wing = new THREE.Mesh(wg, white); wing.material.side = THREE.DoubleSide;
    wing.position.set(-1.0, y0 - 1.1, s * 1.4); wing.rotation.x = s * -.07; G.add(wing);
    G.add(bx(1.4, .35, .5, dark, -3.0, y0 - 1.3, s * 6.5)); G.add(bx(1.4, .35, .45, dark, -5.0, y0 - 1.2, s * 11)); }
  // đuôi chữ T + 3 động cơ phía sau
  const fin = ext([[0, 0], [5.5, 0], [2.6, 0 + 7.2], [.2, 7.2]], .4, white, { bevel: .08 }); fin.position.set(-L / 2 - 6.5, y0 + 1.3, 0); G.add(fin);
  const fstripe = ext([[1.2, 2.4], [4.3, 2.4], [3.4, 4.6], [.9, 4.6]], .02, stripe, { bevel: 0, z: .23 }); fstripe.position.copy(fin.position); G.add(fstripe); const fs2 = fstripe.clone(); fs2.position.z = -.46; fs2.position.x = fin.position.x; G.add(fs2);
  const fo = ext([[2.0, 3.0], [3.2, 3.0], [2.8, 3.8], [1.8, 3.8]], .02, orange, { bevel: 0, z: .235 }); fo.position.copy(fin.position); G.add(fo);
  for (const s of [-1, 1]) { const sg = wingG(3.0, 1.4, 5.5, -2.4, .22); if (s < 0) sg.scale(1, 1, -1); const st = new THREE.Mesh(sg, white); st.material.side = THREE.DoubleSide; st.position.set(-L / 2 - 4.4, y0 + 8.5, 0); G.add(st); }
  for (const s of [-1, 1]) { const e = cy(.72, .62, 4.4, white, -L / 2 - 2.5, y0 + .6, s * 2.6, 20, 'x'); G.add(e); G.add(cy(.6, .6, .1, dark, -L / 2 - .28, y0 + .6, s * 2.6, 20, 'x')); G.add(bx(1.6, .25, 1.0, white, -L / 2 - 2.5, y0 + .6, s * 1.9)); }
  G.add(cy(.8, .75, 2.2, white, -L / 2 - 2.0, y0 + 2.2, 0, 20, 'x')); G.add(cy(.66, .66, .1, dark, -L / 2 - .88, y0 + 2.2, 0, 20, 'x'));
  // càng đáp
  const gear = M('metal', '#7a7d80', { rough: .5 }), ws = [];
  for (const [x, z, n] of [[L / 2 + 1.5, 0, 2], [0, 3.2, 2], [0, -3.2, 2]]) { G.add(tube([x, y0 - 1.2, z], [x, .55, z], .12, gear, 8));
    for (const k of [-1, 1]) { const w = wheel({ r: .55, w: .32, style: 'truck', rim: '#8a8d90' }); w.position.set(x, .55, z + k * .3 * (n === 2 ? 1 : 0)); G.add(w); ws.push(w); } }
  // cầu thang sau thả xuống (đặc trưng dòng ba động cơ đời đầu)
  const stair = new THREE.Group(); const sl = 4.6, ang = .52;
  stair.add(bx(sl, .1, 1.0, M('metal', '#8f9396', { rough: .4 }), -sl / 2, 0, 0));
  for (let i = 0; i < 12; i++) stair.add(bx(.08, .1, .95, M('metal', '#5c6064', { rough: .5 }), -.2 - i * .36, .1, 0));
  for (const s of [-1, 1]) stair.add(tube([-.1, .9, s * .5], [-sl, .9, s * .5], .03, M('metal', '#9a9ea2'), 6));
  stair.position.set(-L / 2 - 3.2, y0 - R + .2, 0); stair.rotation.z = ang; G.add(stair);
  // đèn hiệu
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), lampM('#ff2010', 3)); beacon.position.set(-2, y0 + R + .05, 0); G.add(beacon);
  for (const s of [-1, 1]) { const nl = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), lampM(s > 0 ? '#20ff40' : '#ff2010', 3)); nl.position.set(-2.2, y0 - 1.0, s * 15.7); G.add(nl); }
  setShadow(G); return { G, ws, beacon };
}

// ----------------------------------------------------------------- PT009 xe buýt châu Âu (1970 Na Uy / 2009 Ireland)
function bus(opts) {
  const ie = opts.variant === 'ie', G = new THREE.Group();
  const c1 = M('plastic', ie ? '#e9e7e2' : '#9b2018', { rough: .3 }), c2 = M('plastic', ie ? '#1d4f8a' : '#e3dccb', { rough: .35 }), L = 11, W = 2.5;
  const r = .5, arches = [[3.2, r, .58], [-2.6, r, .58]];
  G.add(ext(archBody(-L / 2, L / 2, .32, arches, [[L / 2, 1.05], [L / 2 + .02, 1.2], [-L / 2, 1.2]]), W - .08, c1, { bevel: .06 }));
  // tầng kính + khung + mái
  const yb = 1.2, yt = ie ? 2.75 : 2.6;
  const win = []; for (let i = 0; i < 7; i++) { const x0 = -L / 2 + .5 + i * 1.32; win.push([[x0, yb + .12], [x0 + 1.15, yb + .12], [x0 + 1.15, yt - .15], [x0, yt - .15]]); }
  const out = [[L / 2 + .04, yb], [L / 2 + .04, yt - .1], [L / 2 - .2, yt], [-L / 2, yt], [-L / 2, yb]];
  G.add(cabin(out, win, W, ie ? c2 : c1, [[L / 2 - .25, yt - .05], [-L / 2 + .02, yt - .05], [-L / 2 + .02, yt + .12], [L / 2 - .3, yt + .12]], c2));
  G.add(ext([[-L / 2 + .05, yt + .1], [L / 2 - .3, yt + .1], [L / 2 - .5, yt + .32], [-L / 2 + .25, yt + .32]], W - .3, c2, { bevel: .1 }));
  G.add(bx(L - .1, .16, W + .04, c2, 0, 1.18, 0));                                     // dải màu giữa
  // kính chắn gió trước lớn + cửa lên xuống
  G.add(bx(.04, 1.25, W - .25, glassM(), L / 2 + .07, 1.95, 0));
  G.add(bx(1.1, 1.9, .03, glassM(), 4.2, 1.35, W / 2 + .02)); G.add(bx(.02, 1.9, .035, M('dark', '#050505'), 4.2, 1.35, W / 2 + .03));
  G.add(bx(.03, .35, 1.8, lampM('#fff7d8', 1.2), L / 2 + .08, yt + .05, 0));             // bảng tuyến (không chữ)
  for (const s of [-1, 1]) { G.add(headlamp(.12, L / 2 + .02, .75, s * .95, opts.lightsOn)); G.add(bx(.05, .25, .15, lampM('#ff2a1a', .5), -L / 2 - .04, .8, s * 1.0)); }
  G.add(rbox(.2, .3, W + .02, .06, M('plastic', '#1c1c1c', { rough: .6 }), L / 2 + .06, .5, 0)); G.add(rbox(.2, .3, W + .02, .06, M('plastic', '#1c1c1c', { rough: .6 }), -L / 2 - .06, .5, 0));
  for (const s of [-1, 1]) G.add(tube([L / 2, 2.2, s * 1.28], [L / 2 + .35, 2.0, s * 1.45], .02, M('dark', '#111'), 4));
  const ws = []; for (const [x] of arches) for (const s of [-1, 1]) { const w = wheel({ r, w: .28, style: 'truck', rim: '#9a9a9a' }); w.position.set(x, r, s * (W / 2 - .12)); G.add(w); ws.push(w); }
  spotOn(G, opts.lightsOn, [L / 2, .8, .9], [L / 2 + 14]);
  setShadow(G); return { G, ws };
}

// ----------------------------------------------------------------- PT010 xe ngựa 4 bánh mui đen · PT014 xe gỗ 2 bánh chở rơm
function carriage(opts) {
  const G = new THREE.Group(), black = M('plastic', '#121212', { rough: .35 }), leather = M('cloth', '#1a1715'), trim = M('metal', '#9a7a3a', { rough: .35 });
  const H = horse({ coat: opts.coat || '#2e2018' }); H.position.set(3.1, 0, 0); G.add(H);
  // thân xe kiểu buggy/phaeton: thùng thấp cong, ghế sau có mui gập
  G.add(ext([[-1.5, .88], [.45, .88], [.72, 1.22], [.55, 1.3], [-.2, 1.3], [-.5, 1.45], [-1.45, 1.5], [-1.65, 1.2]], 1.2, black, { bevel: .04 }));
  G.add(rbox(.9, .14, 1.1, .05, leather, -.95, 1.5, 0)); G.add(rbox(.12, .5, 1.1, .05, leather, -1.42, 1.75, 0));
  const hg = new THREE.CylinderGeometry(.78, .78, 1.28, 20, 1, true, 0, Math.PI * .62); hg.rotateX(Math.PI / 2); hg.rotateZ(Math.PI * .5);
  const hood = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: '#141210', roughness: .55, side: THREE.DoubleSide })); hood.position.set(-.9, 1.48, 0); G.add(hood);
  for (const k of [0, .55, 1.1]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(.785, .012, 4, 16, Math.PI * .62), trim); rib.rotation.z = Math.PI * .5 + 0; rib.position.set(-.9, 1.48, 0); rib.scale.set(1, 1, 1); }
  for (const s of [-1, 1]) G.add(tube([-1.65, 1.5, s * .62], [-.4, 1.75, s * .62], .012, trim, 4));
  // ghế xà ích + chỗ để chân
  G.add(rbox(.6, .45, 1.2, .06, black, .35, 1.5, 0)); G.add(rbox(.5, .12, 1.1, .05, leather, .3, 1.78, 0)); G.add(rbox(.1, .35, 1.1, .04, leather, .05, 1.95, 0)); G.add(bx(.6, .06, 1.2, black, 1.9, 1.25, 0));
  for (const s of [-1, 1]) { const lan = new THREE.Group(); lan.add(bx(.14, .2, .14, lampM('#ffd590', opts.lightsOn ? 2.5 : .3))); lan.add(cy(.0, .1, .1, black, 0, .15, 0, 6)); lan.position.set(.62, 1.6, s * .66); G.add(lan); }
  // khung gầm, nhíp lá, bánh (sau lớn hơn trước)
  G.add(bx(3.6, .08, .12, black, .3, .8, .4)); G.add(bx(3.6, .08, .12, black, .3, .8, -.4));
  const ws = [];
  for (const [x, r] of [[-1.1, .72], [1.35, .52]]) for (const s of [-1, 1]) { const w = wheel({ r, w: .07, style: 'spoke', spokes: 14, wood: '#1b1b1b', iron: '#2d2d2d' }); w.position.set(x, r, s * .82); G.add(w); ws.push(w); }
  for (const x of [-1.1, 1.35]) G.add(tube([x, .62, -.85], [x, .62, .85], .03, black, 6));
  for (const s of [-1, 1]) G.add(tube([1.8, .95, s * .5], [3.9, 1.35, s * .38], .035, M('wood', '#2a1e14'), 6));   // càng xe
  setShadow(G); return { G, ws, H };
}
function haycart(opts) {
  const G = new THREE.Group(), wood = M('wood', '#6b4b2c'), old = M('wood', '#4e3a26');
  const H = horse({ coat: '#7a5232', mane: '#3a2716' }); H.position.set(3.0, 0, 0); G.add(H);
  const pt = plankTex('cart', '#6b4b2c', 'rgba(20,12,4,.6)', 8); const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: .9 });
  G.add(bx(3.0, .12, 1.6, pm, -.5, .95, 0));
  for (const s of [-1, 1]) { G.add(bx(3.0, .35, .06, pm, -.5, 1.2, s * .8)); for (let i = 0; i < 6; i++) G.add(bx(.06, .9, .06, old, -1.9 + i * .56, 1.4, s * .82)); G.add(bx(3.1, .06, .06, old, -.5, 1.85, s * .82)); }
  // đống rơm: khối nhiễu màu rơm
  const hg = new THREE.SphereGeometry(1, 48, 24); const p = hg.attributes.position, r = rng(4);
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = .92 + .06 * Math.sin(v.x * 5 + v.y * 4) * Math.cos(v.z * 4) + .03 * Math.sin(v.x * 13 + v.z * 11); v.multiplyScalar(n); if (v.y < -.3) v.y = -.3; p.setXYZ(i, v.x, v.y, v.z); }
  hg.computeVertexNormals(); hg.scale(1.6, .7, .85);
  const hay = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: '#b8964e', roughness: .95 })); hay.position.set(-.5, 1.55, 0); G.add(hay);
  const straws = []; for (let i = 0; i < 220; i++) { const a = r() * 6.28, b = r() * 3.14; const x = -.5 + Math.cos(a) * Math.sin(b) * 1.6, y = 1.55 + Math.cos(b) * .7, z = Math.sin(a) * Math.sin(b) * .85; if (y < 1.3) continue; straws.push([[x, y, z], [x + (r() - .5) * .35, y + (r() - .5) * .2, z + (r() - .5) * .35]]); }
  G.add(lines(straws, '#a8873f'));
  const ws = []; for (const s of [-1, 1]) { const w = wheel({ r: .78, w: .1, style: 'spoke', spokes: 12, wood: '#5a3f24', iron: '#2c2a28' }); w.position.set(-.4, .78, s * 1.0); G.add(w); ws.push(w); }
  G.add(tube([-.4, .78, -1.05], [-.4, .78, 1.05], .05, old, 8));
  for (const s of [-1, 1]) G.add(tube([1.0, .95, s * .55], [3.8, 1.35, s * .38], .04, old, 6));
  setShadow(G); return { G, ws, H };
}

// ----------------------------------------------------------------- PT013 xe đạp cổ khung thép đen, giỏ trước
function bicycle() {
  const G = new THREE.Group(), frame = M('plastic', '#121212', { rough: .3 }), r = .35;
  const ws = []; for (const x of [-.55, .55]) { const w = wheel({ r, w: .035, style: 'bike', spokes: 32, tire: '#1a1a1a' }); w.position.set(x, r, 0); G.add(w); ws.push(w); }
  const BB = [-.05, .3, 0], ST = [-.18, .88, 0], HT = [.42, .86, 0], HB = [.47, .7, 0];
  G.add(tube(BB, ST, .016, frame)); G.add(tube(ST, HT, .015, frame)); G.add(tube(BB, HB, .018, frame)); G.add(tube(HT, HB, .022, frame));
  for (const z of [-.04, .04]) { G.add(tube([-.55, r, z], BB, .01, frame)); G.add(tube([-.55, r, z], ST, .01, frame)); G.add(tube(HB, [.55, r, z], .012, frame)); }
  G.add(tube([-.2, .9, 0], [-.22, 1.0, 0], .012, chromeM())); G.add(rbox(.26, .06, .17, .03, M('cloth', '#2a1c12'), -.24, 1.02, 0));
  G.add(tube(HT, [.38, 1.04, 0], .012, chromeM())); G.add(tube([.38, 1.04, -.3], [.38, 1.04, .3], .011, chromeM())); for (const s of [-1, 1]) G.add(cy(.018, .018, .1, M('cloth', '#2a1c12'), .38, 1.04, s * .33, 8, 'z'));
  // chắn bùn
  for (const x of [-.55, .55]) { const fm = new THREE.Mesh(new THREE.TorusGeometry(r + .03, .02, 4, 20, Math.PI * .8), frame); fm.position.set(x, r, 0); fm.rotation.z = x < 0 ? .3 : .25; fm.scale.z = 2; G.add(fm); }
  // giỏ mây trước
  const wc = document.createElement('canvas'); wc.width = wc.height = 128; { const g = wc.getContext('2d'); g.fillStyle = '#6e5230'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#a88452' : '#8f6d3f'; g.fillRect(x * 8 + 1, y * 8 + 1, 7, 6); } }
  const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 1); const wick = new THREE.MeshStandardMaterial({ map: wt, roughness: .9 }); const bk = new THREE.Group(); bk.position.set(.62, .92, 0);
  bk.add(bx(.3, .02, .32, wick, 0, 0, 0)); for (const [w, d, x, z] of [[.3, .02, 0, .16], [.3, .02, 0, -.16], [.02, .32, .15, 0], [.02, .32, -.15, 0]]) bk.add(bx(w, .2, d, wick, x, .1, z));
  G.add(bk); G.add(tube([.47, .7, 0], [.62, .9, 0], .008, frame));
  // bàn đạp + đĩa xích
  G.add(cy(.09, .09, .02, chromeM(), -.05, .3, .05, 20, 'z')); G.add(tube([-.05, .3, .07], [.05, .17, .1], .01, chromeM())); G.add(tube([-.05, .3, -.07], [-.15, .43, -.1], .01, chromeM()));
  G.add(lines([[[-.05, .39, .05], [-.55, .38, .05]], [[-.05, .21, .05], [-.55, .32, .05]]], '#333'));
  G.add(headlamp(.05, .52, .95, 0, false));
  G.add(tube([-.3, .3, 0], [-.42, 0, .2], .008, frame));                                   // chân chống
  G.rotation.x = -.04;
  setShadow(G); return { G, ws };
}

// ----------------------------------------------------------------- PT015 xe điện New Orleans 1919 (gỗ sơn xanh, cần lấy điện)
function streetcar(opts) {
  const G = new THREE.Group(), green = M('plastic', '#2f5a3a', { rough: .45 }), cream = M('plastic', '#d9caa0', { rough: .55 }), red = M('plastic', '#7a2a1c', { rough: .5 }), roofM = M('plastic', '#3a3a36', { rough: .8 });
  const L = 14, W = 2.6;
  G.add(rbox(L, 1.0, W, .06, green, 0, 1.25, 0));
  const win = []; for (let i = 0; i < 10; i++) { const x0 = -L / 2 + .7 + i * 1.28; win.push([[x0, 1.85], [x0 + 1.0, 1.85], [x0 + 1.0, 2.85], [x0, 2.85]]); }
  G.add(cabin([[L / 2, 1.75], [L / 2, 3.05], [-L / 2, 3.05], [-L / 2, 1.75]], win, W, cream, null));
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) G.add(bx(.98, .25, .02, lampM('#e8c070', opts.lightsOn ? 1.2 : .05), -L / 2 + 1.2 + i * 1.28, 2.75, s * (W / 2 - .01)));
  G.add(bx(L + .05, .14, W + .04, red, 0, 1.78, 0));
  // mái vòm + mái phụ (monitor roof) có ô cửa thông gió
  G.add(ext([[-L / 2 - .2, 3.0], [L / 2 + .2, 3.0], [L / 2 + .05, 3.2], [-L / 2 - .05, 3.2]], W + .1, roofM, { bevel: .05 }));
  G.add(rbox(L - 1.2, .4, 1.4, .1, roofM, 0, 3.4, 0)); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) G.add(bx(.4, .18, .02, glassM(), -L / 2 + 1.2 + i * .74, 3.42, s * .71));
  // cần lấy điện + dây điện trên cao
  const pole = tube([-3.2, 3.62, 0], [3.4, 6.2, 0], .035, M('metal', '#2a2a2a'), 6); G.add(pole); G.add(cy(.06, .06, .14, M('metal', '#555'), 3.4, 6.22, 0, 10, 'z')); G.add(rbox(.8, .25, .5, .05, M('metal', '#2a2a2a'), -3.2, 3.55, 0));
  G.add(lines([[[-30, 6.3, 0], [30, 6.3, 0]], [[-30, 6.9, 0], [30, 6.9, 0]]], '#1a1a1a'));
  G.add(lines(Array.from({ length: 6 }, (_, i) => [[-25 + i * 10, 6.3, 0], [-25 + i * 10, 6.9, 0]]), '#1a1a1a'));
  // bục lên xuống hai đầu + đèn pha
  for (const s of [-1, 1]) { G.add(bx(.04, .9, W - .3, glassM(), s * (L / 2 + .03), 2.4, 0)); G.add(headlamp(.15, s * (L / 2 + .02), 3.25, 0, opts.lightsOn)); if (s < 0) G.children[G.children.length - 1].rotation.y = Math.PI;
    G.add(bx(.8, .12, W - .4, M('metal', '#3a3a3a'), s * (L / 2 - .3), .55, 0)); }
  // giá chuyển hướng + bánh thép + ray trên đường lát đá
  const ws = []; for (const bxo of [-4.6, 4.6]) { G.add(bx(2.6, .45, W - .4, M('metal', '#232323', { rough: .6 }), bxo, .62, 0));
    for (const dx of [-.75, .75]) for (const s of [-1, 1]) { const w = wheel({ r: .38, w: .1, style: 'truck', rim: '#3a3a3a', tire: '#2a2a2a' }); w.position.set(bxo + dx, .38, s * .72); G.add(w); ws.push(w); } }
  const cob = document.createElement('canvas'); cob.width = cob.height = 256; const g = cob.getContext('2d'), rr = rng(3); g.fillStyle = '#3a3936'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 70 + rr() * 40 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.ellipse(x * 16 + (y % 2) * 8 + 8, y * 16 + 8, 7, 6.5, 0, 0, 7); g.fill(); }
  const ct = new THREE.CanvasTexture(cob); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(30, 30); ct.colorSpace = THREE.SRGBColorSpace;
  const street = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: ct, roughness: .85 })); street.rotation.x = -Math.PI / 2; street.receiveShadow = true; G.add(street);
  for (const s of [-1, 1]) G.add(bx(60, .04, .08, M('metal', '#6a645c', { rough: .35 }), 0, .02, s * .72));
  setShadow(G); street.castShadow = false; return { G, ws };
}

// ===================================================================== ASSETS
export const ASSETS = {
  PT001: { name: 'Xe tải quân sự Liên Xô 1950s', build(K, o = {}) { const { G, ws } = truck(o);
    return present(G, o, { aim: [0, 1.3, 0], dist: 13, h: 1.6, a: [.65, 2.45], update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT002: { name: 'Tàu hỏa hơi nước + toa gỗ', build(K, o = {}) { const { G, ws, rods, smoke, steam } = locomotive(o);
    return present(G, o, { aim: [-2, 2, 0], dist: 19, h: 2.5, a: [.55, 1.15], ground: 45, groundColor: '#2b2824', update: t => { const tt = t * 3; spinAll(ws, tt, o.wheelsSpin || 0); smoke.update(tt + 3); steam.update(tt + 1); } }); } },
  PT003: { name: 'Tàu buồm brigantine 1872', build(K, o = {}) { const { G, ship, sails, sea } = brigantine(o);
    const r = present(G, o, { aim: [0, 9, 0], dist: 58, h: -2.5, fov: 34, a: [.55, 2.35], env: 'fog', ground: 0, extra: [sea.mesh], light: { sunI: 1.6, fill: .9, shadowExtent: 30 }, fog: ['#8b9298', 30, 170],
      update: t => { const tt = t * 4; sea.update(tt); ship.rotation.x = Math.sin(tt * .7) * .03; ship.rotation.z = Math.sin(tt * .5) * .015; ship.position.y = 1.6 + Math.sin(tt * .8) * .15; } }); return r; } },
  PT004: { name: 'Tàu tiếp tế hơi nước 1900', build(K, o = {}) { const { G, ship, sea, smoke } = tender(o);
    return present(G, o, { aim: [0, 3, 0], dist: 36, h: 2, fov: 32, a: [.5, 2.4], env: 'fog', ground: 0, extra: [sea.mesh], light: { sunI: 1.5, fill: .9, shadowExtent: 25 }, fog: ['#8b9298', 25, 140],
      update: t => { const tt = t * 4; sea.update(tt); smoke.update(tt + 4); ship.rotation.x = Math.sin(tt * .8) * .035; ship.rotation.z = Math.sin(tt * .6) * .02; } }); } },
  PT005: { name: 'Xe sedan Mỹ 1960s', build(K, o = {}) { const { G, ws } = sedan({ paint: o.paint || '#e8e6df', W: 2.0, r: .36, wheels: [1.62, -1.5], xr: -2.72, xf: 2.72, yb: .3, whitewall: true,
      top: [[2.74, .45], [2.76, .8], [2.62, .93], [1.1, .99], [.7, 1.0], [-1.9, 1.0], [-2.62, 1.0], [-2.76, .88], [-2.74, .45]],
      cab: [[.72, .99], [.05, 1.42], [-1.0, 1.44], [-1.75, .99]], win: [[[.52, 1.04], [.04, 1.37], [-.42, 1.38], [-.42, 1.04]], [[-.55, 1.04], [-.55, 1.39], [-1.0, 1.39], [-1.55, 1.04]]],
      roof: [[.1, 1.39], [-1.02, 1.41], [-1.0, 1.46], [.06, 1.44]], grille: [.55, .85, 1.0, 6], lamps: [{ r: .085, y: .75, z: .56 }, { r: .085, y: .75, z: .78 }],
      tail: [{ y: .95, h: .1, w: .1, z: .9, x: -2.78 }, { y: .6, h: .1, w: .25, z: .7 }], doors: [[.6, .92, .55], [-.5, .92, .55]] }, o);
    for (const s of [-1, 1]) G.add(ext([[-1.4, .99], [-2.5, 1.17], [-2.79, 1.15], [-2.79, .97]], .1, M('plastic', o.paint || '#e8e6df', { rough: .22 }), { bevel: .02, z: s * .93 }));
    G.add(bx(5.4, .03, .02, chromeM(), 0, .78, 1.05)); G.add(bx(5.4, .03, .02, chromeM(), 0, .78, -1.05));
    return present(G, o, { aim: [0, .75, 0], dist: 9, h: 1.0, update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT006: { name: 'Xe sedan Mỹ 1970s', build(K, o = {}) { const { G, ws } = sedan({ paint: o.paint || '#8fb6c9', W: 1.96, r: .35, wheels: [1.55, -1.5], xr: -2.65, xf: 2.68, yb: .32,
      top: [[2.7, .45], [2.72, .86], [2.62, .91], [.75, .96], [-2.0, .98], [-2.62, .96], [-2.68, .86], [-2.66, .45]],
      cab: [[.72, .96], [.02, 1.36], [-1.2, 1.37], [-1.9, .98]], win: [[[.52, 1.01], [.02, 1.31], [-.72, 1.32], [-.72, 1.01]], [[-.92, 1.03], [-.92, 1.28], [-1.12, 1.29], [-1.22, 1.03]]],
      roof: [[.02, 1.34], [-1.24, 1.35], [-1.9, .99], [-1.75, 1.04], [-1.22, 1.39], [.0, 1.39]], roofMat: ['cloth', '#22283a'], frame: null,
      grille: [.55, .82, 1.0, 5, true], lamps: [{ rect: true, y: .72, z: .72, w: .26, h: .14 }], tail: [{ y: .72, h: .14, w: .45, z: .65 }], doors: [[.75, .9, .58]] }, o);
    G.add(bx(5.3, .04, .02, chromeM(), 0, .65, .99)); G.add(bx(5.3, .04, .02, chromeM(), 0, .65, -.99));
    return present(G, o, { aim: [0, .72, 0], dist: 9, h: 1.0, update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT007: { name: 'Máy bay phản lực ba động cơ 1971 (hãng hư cấu)', build(K, o = {}) { const { G, ws, beacon } = trijet(o);
    const apron = groundDisc(80, '#303235'); const ln = []; for (let i = 0; i < 12; i++) ln.push(bx(3, .01, .25, M('plastic', '#c8b860', { rough: .6 }), 20 - i * 6, .01, -9));
    return present(G, o, { aim: [-2, 3.5, 0], dist: 50, h: 5, fov: 36, a: [.75, 2.6], ground: 0, extra: [apron, ...ln], light: { shadowExtent: 30 }, fog: ['#15171c', 70, 240],
      update: t => { beacon.material.emissiveIntensity = (Math.sin(t * 20) > 0) ? 4 : .2; } }); } },
  PT008: { name: 'Xe cảnh sát Nhật (kiểu 1980s–2000s, không huy hiệu)', build(K, o = {}) { const { G, ws } = sedan({ paint: '#f1f1ee', lower: '#0f0f10', split: .74, W: 1.74, r: .32, wheels: [1.42, -1.38], xr: -2.38, xf: 2.42, yb: .3,
      top: [[2.44, .45], [2.46, .82], [2.36, .86], [.75, .92], [-1.7, .95], [-2.35, .93], [-2.4, .84], [-2.4, .45]],
      cab: [[.72, .92], [.08, 1.38], [-1.05, 1.39], [-1.66, .95]], win: [[[.52, .97], [.07, 1.33], [-.36, 1.34], [-.36, .97]], [[-.48, .97], [-.48, 1.34], [-1.0, 1.35], [-1.45, .97]]],
      roof: [[.08, 1.36], [-1.06, 1.37], [-1.04, 1.42], [.04, 1.41]], frame: '#151515', bumper: 'black', grille: [.55, .78, .9, 4], lamps: [{ rect: true, y: .68, z: .62, w: .3, h: .13 }],
      tail: [{ y: .78, h: .12, w: .4, z: .58 }], doors: [[.6, .88, .55], [-.45, .88, .55]], rim: '#9a9ea2' }, o);
    const bar = new THREE.Group(); bar.add(rbox(.32, .16, 1.15, .06, lampM('#ff1a10', o.lightsOn !== false ? 2.2 : .6), 0, 0, 0)); bar.add(bx(.36, .05, 1.2, M('plastic', '#1a1a1a'), 0, -.09, 0)); bar.position.set(-.45, 1.55, 0); G.add(bar);
    G.add(bx(.03, .1, .5, M('plastic', '#d8d8d8'), 2.5, .45, 0));                          // biển số trống
    return present(G, o, { aim: [0, .7, 0], dist: 8.5, h: 1.0, update: t => { spinAll(ws, t, o.wheelsSpin || 0); bar.children[0].material.emissiveIntensity = 1.4 + Math.sin(t * 25) * 1.2; } }); } },
  PT009: { name: 'Xe buýt một tầng châu Âu (1970 Na Uy / 2009 Ireland)', build(K, o = {}) { const { G, ws } = bus(o);
    return present(G, o, { aim: [0, 1.5, 0], dist: 18, h: 1.5, a: [.6, 2.5], update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT010: { name: 'Xe ngựa thế kỷ 19 (4 bánh, mui đen, 1 ngựa)', build(K, o = {}) { const { G, ws, H } = carriage(o);
    return present(G, o, { aim: [1, 1.3, 0], dist: 10, h: .8, a: [.7, 2.3], groundColor: '#2e2a25', update: t => { spinAll(ws, t, o.wheelsSpin || 0); H.userData.walk(t * 1.3); } }); } },
  PT011: { name: 'Xe Ford-style 1940s đen (có biến thể cảnh sát)', build(K, o = {}) {
    const G = new THREE.Group(), black = M('plastic', o.paint || '#0e0e0f', { rough: .18 }), W = 1.5;
    G.add(ext([[-2.45, .42], [2.3, .42], [2.42, .55], [2.44, .78], [2.36, .95], [2.15, 1.03], [1.2, 1.07], [.7, 1.1], [-1.35, 1.12], [-2.0, 1.0], [-2.38, .78], [-2.48, .5]], W, black, { bevel: .1, bseg: 3 }));
    G.add(cabin([[.72, 1.1], [.22, 1.52], [-.85, 1.55], [-1.5, 1.1]], [[[.55, 1.15], [.18, 1.46], [-.25, 1.48], [-.25, 1.15]], [[-.37, 1.15], [-.37, 1.49], [-.82, 1.5], [-1.25, 1.15]]], W, black, [[.2, 1.48], [-.86, 1.5], [-.82, 1.6], [.16, 1.58]], black));
    const fender = (cx, front) => archBody(cx - .95, cx + .95, .36, [[cx, .36, .41]], front ? [[cx + .98, .5], [cx + .85, .82], [cx + .4, .98], [cx - .2, .97], [cx - .7, .7], [cx - .95, .45]] : [[cx + .9, .5], [cx + .6, .9], [cx, 1.0], [cx - .5, .92], [cx - .9, .62]]);
    for (const s of [-1, 1]) { G.add(ext(fender(1.5, true), .3, black, { bevel: .09, bseg: 3, z: s * .8 })); G.add(ext(fender(-1.55, false), .3, black, { bevel: .09, bseg: 3, z: s * .8 }));
      G.add(bx(1.7, .05, .32, M('plastic', '#1b1b1b', { rough: .7 }), 0, .4, s * .82)); G.add(headlamp(.12, 2.42, .8, s * .8, o.lightsOn)); }
    G.add(grilleBars(2.56, .5, .88, .5, 12, chromeM(), true)); G.add(rbox(.12, .1, 1.9, .04, chromeM(), 2.55, .4, 0)); G.add(rbox(.12, .1, 1.9, .04, chromeM(), -2.55, .42, 0));
    for (const s of [-1, 1]) G.add(bx(.04, .1, .1, lampM('#ff2a1a', .5), -2.48, .8, s * .45));
    const ws = []; for (const x of [1.5, -1.55]) for (const s of [-1, 1]) { const w = wheel({ r: .36, w: .2, white: o.police ? false : true, rim: '#1b1b1b' }); w.position.set(x, .36, s * .82); G.add(w); ws.push(w); }
    if (o.police !== false && o.police) { for (const s of [-1, 1]) G.add(bx(.9, .42, .01, M('plastic', '#ecebe6', { rough: .3 }), .1, .82, s * .81)); const siren = new THREE.Group(); siren.add(cy(.1, .12, .16, lampM('#ff2010', 2.5), 0, 0, 0, 14)); siren.position.set(-.3, 1.7, 0); G.add(siren); }
    setShadow(G);
    return present(G, o, { aim: [0, .75, 0], dist: 8.5, h: 1.0, update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT012: { name: 'Xe Fiat-style nhỏ 1970s màu be', build(K, o = {}) { const { G, ws } = sedan({ paint: o.paint || '#d8c9a3', W: 1.36, r: .26, wheels: [.92, -.92], xr: -1.45, xf: 1.45, yb: .26, bevel: .15,
      top: [[1.4, .34], [1.46, .5], [1.4, .64], [1.15, .74], [.62, .8], [-1.0, .86], [-1.32, .8], [-1.48, .62], [-1.46, .36]],
      cab: [[.6, .8], [.2, 1.22], [-.1, 1.27], [-.75, 1.27], [-1.15, .86]], win: [[[.44, .85], [.18, 1.17], [-.25, 1.2], [-.25, .85]], [[-.36, .85], [-.36, 1.2], [-.72, 1.21], [-.98, .85]]],
      roof: [[.16, 1.22], [-.1, 1.25], [-.76, 1.25], [-.74, 1.31], [-.1, 1.31], [.12, 1.27]], lamps: [{ r: .08, y: .64, z: .47 }], tail: [{ y: .62, h: .1, w: .12, z: .5 }], doors: [[.55, .78, .45]], tw: .16, rim: '#c9c3b5' }, o);
    for (let i = 0; i < 5; i++) G.add(bx(.12, .015, .5, M('dark', '#111'), -1.3 + i * .06, .8, 0)); G.add(bx(.7, .02, .7, M('cloth', '#2a2622'), -.32, 1.33, 0));
    return present(G, o, { aim: [0, .6, 0], dist: 6.2, h: .9, groundColor: '#5a4a38', update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT013: { name: 'Xe đạp cổ khung thép đen có giỏ', build(K, o = {}) { const { G, ws } = bicycle(o);
    return present(G, o, { aim: [0, .6, 0], dist: 3.2, h: .35, fov: 32, a: [1.35, 2.2], groundColor: '#3a3631', update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
  PT014: { name: 'Xe kéo nông trại Bavaria chở rơm', build(K, o = {}) { const { G, ws, H } = haycart(o);
    return present(G, o, { aim: [.8, 1.3, 0], dist: 10, h: .9, a: [.75, 2.3], groundColor: '#3d3428', update: t => { spinAll(ws, t, o.wheelsSpin || 0); H.userData.walk(t * 1.3); } }); } },
  PT015: { name: 'Xe điện New Orleans 1919', build(K, o = {}) { const { G, ws } = streetcar(o);
    return present(G, o, { aim: [0, 2.4, 0], dist: 20, h: 1.0, a: [.55, 2.45], ground: 0, update: t => spinAll(ws, t, o.wheelsSpin || 0) }); } },
};
