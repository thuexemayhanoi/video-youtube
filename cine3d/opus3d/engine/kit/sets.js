// Bối cảnh dựng thủ tục, dùng lại: địa hình làng, nhà tranh, cây (khế/cây ăn quả), bụi tre, đống rơm, hàng rào, đá, cỏ,
// đồi núi xa, mây, biển sóng, đảo vàng. Mọi thứ seed cố định → cùng một cảnh ở cả 5 phong cách.
import * as THREE from 'three';
import { mulberry, noise3, fbm3, clamp, lerp } from '../util.js';

// —— địa hình ——
export function makeTerrain(S, o = {}) {
  const { M, mk } = S, size = o.size ?? 260, seg = o.seg ?? 110;
  const flatR = o.flatR ?? 14, yards = o.yards ?? [];
  const height = (x, z) => {
    const r = Math.hypot(x, z), k = clamp((r - flatR) / 40);
    return (fbm3(x * .018, 0, z * .018, 3) - .45) * 9 * k * k + (fbm3(x * .09, 3, z * .09, 2) - .5) * .25 + Math.max(0, r - 70) * .06;
  };
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const grassA = new THREE.Color(o.grass ?? '#6c9a3a'), grassB = new THREE.Color(o.grass2 ?? '#8aa848'), dirt = new THREE.Color(o.dirt ?? '#a88458');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z));
    c.copy(grassA).lerp(grassB, noise3(x * .15, 1, z * .15));
    let yard = 0; for (const yd of yards) yard = Math.max(yard, 1 - clamp((Math.hypot(x - yd[0], z - yd[1]) - yd[2]) / 1.2));
    yard *= .75 + .25 * noise3(x * .8, 5, z * .8);
    c.lerp(dirt, clamp(yard));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const geo = S.P.shading === 'flat' ? (() => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; })() : g;
  const mesh = mk(geo, M('ground', '#ffffff', { vertexColors: true, rep: 14 }), { cast: false, outline: false });
  return { mesh, height };
}

// —— nhà tranh ——
export function makeHut(S, o = {}) {
  const { M, G, mk, group } = S;
  const g = group({ p: o.p || [0, 0, 0], r: [0, o.ry ?? 0, 0] });
  const W = 3.4, D = 2.4, Hh = 1.75;
  mk(G.box(W + .6, .22, D + .6, { round: .2 }), M('mud', '#9a7a52', { rep: .4 }), { p: [0, .08, 0], parent: g });
  mk(G.box(W, Hh, D, { round: .04 }), M('wood', '#c6a874', { rep: .5 }), { p: [0, .2 + Hh / 2, 0], parent: g });
  mk(G.box(.85, 1.35, .08, { sharp: true }), M('wood', '#2a1c12', { noTex: true }), { p: [-.5, .2 + .675, D / 2 + .02], parent: g });
  mk(G.box(.62, .5, .06, { sharp: true }), M('wood', '#241810', { noTex: true }), { p: [.9, 1.25, D / 2 + .02], parent: g });
  for (let i = 0; i < 4; i++) mk(G.cyl(.022, .022, .5, 8), M('wood', '#b08a50', { noTex: true }), { p: [.68 + i * .15, 1.25, D / 2 + .06], parent: g });
  // mái tranh hai mái + đầu hồi
  const rh = 1.05, rw = D / 2 + .7, slope = Math.atan2(rh, rw), L = Math.hypot(rh, rw) + .15;
  for (const s of [1, -1]) mk(G.box(W + .9, .26, L, { round: .3 }), M('thatch', '#cfa85c', { rep: .7 }), { p: [0, .2 + Hh + rh / 2 + .02, s * rw / 2], r: [s * slope, 0, 0], parent: g });
  const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, rh); gable.lineTo(-D / 2, 0);
  const gg = G.custom('gable' + D + rh, () => new THREE.ExtrudeGeometry(gable, { depth: W - .02, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-(W - .02) / 2, 0, 0));
  mk(gg, M('wood', '#b8986a', { rep: .5 }), { p: [0, .2 + Hh, 0], parent: g });
  mk(G.cyl(.14, .14, W + 1.0, 12), M('thatch', '#b89048', { rep: .5 }), { p: [0, .2 + Hh + rh + .06, 0], r: [0, 0, Math.PI / 2], parent: g });
  for (const x of [-W / 2 - .15, W / 2 + .15]) mk(G.cyl(.06, .07, Hh + .5, 10), M('wood', '#8a6a3a', { noTex: true }), { p: [x, .2 + (Hh + .5) / 2, D / 2 + .35], parent: g });
  // chum nước
  mk(G.lathe([[0, 0], [.22, .02], [.34, .25], [.36, .45], [.28, .66], [.2, .72], [.22, .76], [0, .76]], 24), M('ceramic', '#7a4a2a'), { p: [1.35, .19, D / 2 + .55], parent: g });
  return { group: g };
}

// —— cây khế (cây ăn quả cổ tích): thân cong, cành, tán lá cụm, quả hình sao ——
export function makeFruitTree(S, o = {}) {
  const { M, G, mk, group } = S, rnd = mulberry(o.seed ?? 7);
  const g = group({ p: o.p || [0, 0, 0], r: [0, o.ry ?? 0, 0] });
  const bark = M('bark', o.bark ?? '#6b4a32', { rep: 1 });
  mk(G.tube([[0, -.2, 0], [.18, 1.2, .05], [-.08, 2.2, .12], [.05, 3.05, 0]], .32, .17, { seg: 20, rs: 14 }), bark, { parent: g });
  mk(G.sphere(.4, 16, 10), bark, { p: [0, .02, 0], s: [1.2, .35, 1.2], parent: g });
  const branches = [
    [[.05, 2.85, 0], [.8, 3.12, .32], [1.6, 3.24, .5], [2.35, 3.18, .62]],      // cành đậu (B1)
    [[0, 2.9, 0], [-.7, 3.45, -.2], [-1.35, 3.95, -.3]],
    [[.05, 3.0, 0], [.22, 3.8, -.1], [.12, 4.6, -.25]],
    [[0, 2.6, 0], [.6, 3.05, -.7], [1.05, 3.45, -1.25]],
    [[0, 2.15, .05], [-.8, 2.55, .45], [-1.55, 2.78, .65]],
  ];
  branches.forEach((b, i) => mk(G.tube(b, i === 0 ? .13 : .11, .045, { seg: 14, rs: 10 }), bark, { parent: g }));
  const leafC = o.leaf ?? ['#3e7a30', '#4d8c38', '#5c9c40'];
  const clumps = o.clumps ?? [[.2, 4.5, -.2, 1.25], [-1.2, 4.1, -.4, 1.0], [1.3, 4.0, -1.0, 1.05], [-1.5, 3.2, .6, .85], [.5, 5.1, -.5, .9],
    [-.4, 4.0, .7, .9], [1.0, 4.6, .2, .85], [-.9, 4.9, -.9, .8], [2.3, 3.75, .55, .7], [1.6, 3.45, -1.5, .7], [-2.0, 3.6, -.3, .7], [.3, 3.7, -1.3, .9]];
  const leaves = [];
  clumps.forEach(([x, y, z, r], i) => {
    const m = mk(G.sphere(1, 20, 14, { lump: .12, jit: .18, seed: i }), M('leaf', leafC[i % leafC.length]), { p: [x, y, z], s: [r * 1.1, r * .82, r], parent: g });
    leaves.push(m);
    for (let k = 0; k < 3; k++) {   // bông lá phụ cho đường viền tán vỡ ra
      const a = rnd() * 6.28, rr = r * (.75 + rnd() * .3);
      leaves.push(mk(G.sphere(1, 14, 10, { lump: .12, jit: .2, seed: i * 3 + k }), M('leaf', leafC[(i + k + 1) % leafC.length]), { p: [x + Math.cos(a) * rr, y - .2 + rnd() * .5, z + Math.sin(a) * rr], s: r * (.38 + rnd() * .15), parent: g }));
    }
  });
  // quả khế treo dưới tán
  const fruits = [], fg = G.star(.15, .052);
  const fruitM = [M('fruit', '#ecd640'), M('fruit', '#d8d848'), M('fruit', '#f2c838')];
  const N = o.fruits ?? 34;
  for (let i = 0; i < N; i++) {
    const c = clumps[i % clumps.length], a = rnd() * 6.28, rr = c[3] * (.55 + rnd() * .45);
    const pos = [c[0] + Math.cos(a) * rr, c[1] - c[3] * .7 - rnd() * .25, c[2] + Math.sin(a) * rr];
    const f = mk(fg, fruitM[i % 3], { p: pos, r: [Math.PI / 2 + (rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .4], s: .9 + rnd() * .3, parent: g });
    fruits.push({ m: f, base: pos.slice(), ph: rnd() * 6.28 });
  }
  // quả gần cành đậu (chim ăn) — đặt cố định để dàn cảnh
  const perchFruit = (o.perchFruit ?? [[1.75, 3.02, .62], [1.35, 2.98, .38], [2.05, 3.0, .78]]).map((pos, i) => {
    const f = mk(fg, fruitM[i % 3], { p: pos, r: [Math.PI / 2, i, .1], s: 1.15, parent: g }); return { m: f, base: pos.slice(), ph: i * 2 };
  });
  const perch = new THREE.Vector3(...(o.perch ?? [1.62, 3.26, .5]));   // điểm chim đậu (toạ độ cục bộ cây)
  function sway(t, amt = 1) {   // gió nhẹ: lá + quả đung đưa
    for (const [i, m] of leaves.entries()) { m.rotation.z = .03 * amt * Math.sin(t * 1.3 + i); m.rotation.x = .02 * amt * Math.sin(t * 1.1 + i * 1.7); }
    for (const f of fruits.concat(perchFruit)) { f.m.position.x = f.base[0] + .015 * amt * Math.sin(t * 2 + f.ph); }
  }
  return { group: g, fruits, perchFruit, perch, sway, leaves };
}

// —— bụi tre ——
export function makeBamboo(S, o = {}) {
  const { M, G, mk, group } = S, rnd = mulberry(o.seed ?? 3);
  const g = group({ p: o.p || [0, 0, 0] }); const stalks = [];
  const stalkM = M('wood', o.color ?? '#6f9a3c', { noTex: true }), leafM = M('leaf', o.leaf ?? '#5c8e34');
  for (let i = 0; i < (o.n ?? 9); i++) {
    const a = rnd() * 6.28, r = rnd() * .9, h = 5.5 + rnd() * 2.5, lean = (rnd() - .5) * .25;
    const s = group({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], r: [lean, rnd() * 3, (rnd() - .5) * .2], parent: g });
    mk(G.cyl(.05, .065, h, 10), stalkM, { p: [0, h / 2, 0], parent: s });
    for (let k = 1; k < 6; k++) mk(G.torus(.062, .012, 4, 12), stalkM, { p: [0, h * k / 6, 0], r: [Math.PI / 2, 0, 0], parent: s, outline: false, cast: false });
    for (let k = 0; k < 4; k++) mk(G.sphere(1, 12, 8, { jit: .25, seed: i * 5 + k }), leafM, { p: [(rnd() - .5) * .9, h - .3 - k * .7, (rnd() - .5) * .9], s: [.55, .22, .4], r: [0, rnd() * 3, 0], parent: s });
    stalks.push(s);
  }
  const sway = (t, amt = 1) => stalks.forEach((s, i) => { s.rotation.z = (i % 3 - 1) * .04 + .025 * amt * Math.sin(t * .9 + i); });
  return { group: g, sway };
}

export function makeHaystack(S, o = {}) {
  const { M, G, mk, group } = S; const g = group({ p: o.p || [0, 0, 0] });
  mk(G.cyl(1.0, 1.1, .7, 20), M('thatch', '#d4ae58', { rep: .5 }), { p: [0, .35, 0], parent: g });
  mk(G.cone(1.08, 1.5, 20), M('thatch', '#dcb862', { rep: .5 }), { p: [0, 1.42, 0], parent: g });
  mk(G.cyl(.04, .04, .7, 6), M('wood', '#6a4a2a', { noTex: true }), { p: [0, 2.3, 0], parent: g });
  return { group: g };
}

export function makeFence(S, pts, o = {}) {
  const { M, G, mk, group } = S; const g = group(); const m = M('wood', o.color ?? '#a8884e', { noTex: true });
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i]; mk(G.cyl(.04, .045, 1.0, 8), m, { p: [x, .5, z], parent: g });
    if (i) { const [x0, z0] = pts[i - 1], len = Math.hypot(x - x0, z - z0), ang = Math.atan2(z - z0, x - x0);
      for (const y of [.45, .8]) mk(G.cyl(.025, .025, len, 6), m, { p: [(x + x0) / 2, y, (z + z0) / 2], r: [0, -ang, Math.PI / 2], parent: g }); }
  }
  return { group: g };
}

export function makeRocks(S, list, o = {}) {
  const { M, G, mk, group } = S; const g = group();
  list.forEach(([x, y, z, r], i) => mk(G.sphere(1, 14, 10, { jit: .3, lump: .2, seed: i + 11 }), M('stone', o.color ?? '#8a8478', { rep: .5 }), { p: [x, y, z], s: [r * 1.3, r * .7, r], r: [0, i * 1.7, 0], parent: g }));
  return { group: g };
}

// —— cỏ (InstancedMesh) ——
export function makeGrass(S, o = {}) {
  const { M, G, P } = S, rnd = mulberry(o.seed ?? 21), N = o.n ?? 900;
  const blade = G.custom('grassTuft', () => {
    const parts = []; for (let k = 0; k < 3; k++) { const c = new THREE.ConeGeometry(.035, .32 + k * .05, 3, 1); c.translate(0, .16, 0); c.rotateZ((k - 1) * .35); c.rotateY(k * 2.1); parts.push(c); }
    const merged = mergeGeoms(parts); return merged;
  }, { smooth: true });
  const im = new THREE.InstancedMesh(blade, M('grass', o.color ?? '#5e8f34'), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < N * 3 && k < N; i++) {
    const a = rnd() * 6.28, r = (o.rMin ?? 3) + Math.sqrt(rnd()) * ((o.rMax ?? 30) - (o.rMin ?? 3));
    const x = (o.c?.[0] ?? 0) + Math.cos(a) * r, z = (o.c?.[1] ?? 0) + Math.sin(a) * r;
    if (o.avoid && o.avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const y = o.height ? o.height(x, z) : 0;
    e.set(0, rnd() * 6.28, 0); q.setFromEuler(e); s.setScalar(.7 + rnd() * .8); v.set(x, y, z);
    im.setMatrixAt(k++, m4.compose(v, q, s));
  }
  im.count = k; im.castShadow = false; im.receiveShadow = true; im.userData.noOutline = true;
  S.scene.add(im);
  return { mesh: im };
}
function mergeGeoms(list) {
  const pos = [], nor = [];
  for (const g of list) { const n = g.toNonIndexed(); n.computeVertexNormals(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

// —— đồi núi xa (sương phủ) ——
export function makeHills(S, o = {}) {
  const { M, G, mk, group } = S, rnd = mulberry(o.seed ?? 5); const g = group();
  for (let i = 0; i < (o.n ?? 14); i++) {
    const a = (o.a0 ?? -2.6) + i / (o.n ?? 14) * (o.span ?? 5.2) + (rnd() - .5) * .3, r = (o.r ?? 95) + rnd() * 50;
    const h = 10 + rnd() * 18;
    mk(G.sphere(1, 24, 14, { jit: .12, lump: .1, seed: i }), M('leaf', i % 2 ? (o.c1 ?? '#4a7a48') : (o.c2 ?? '#5a8a56')), { p: [Math.sin(a) * r, -h * .25, -Math.cos(a) * r], s: [22 + rnd() * 18, h, 18 + rnd() * 10], parent: g, cast: false, outline: false });
  }
  for (let i = 0; i < (o.mountains ?? 6); i++) {
    const a = -1.4 + i * .55 + (rnd() - .5) * .2, r = 230 + rnd() * 60, h = 45 + rnd() * 35;
    mk(G.cone(40 + rnd() * 20, h, 10, { jit: .15, seed: i + 40 }), M('stone', o.mc ?? '#7f95a8', { noTex: true }), { p: [Math.sin(a) * r, h / 2 - 8, -Math.cos(a) * r], parent: g, cast: false, outline: false });
  }
  return { group: g };
}

// —— mây ——
export function makeClouds(S, o = {}) {
  const { M, G, mk, group, P } = S, rnd = mulberry(o.seed ?? 9); const g = group();
  if (P.clouds === 'none') return { group: g, drift: () => {} };
  const mat = M('cloud', o.color ?? '#ffffff', { emissive: P.shading === 'toon' ? .35 : .18 });
  const list = [];
  for (let i = 0; i < (o.n ?? 12); i++) {
    const a = (o.a0 ?? -1.8) + rnd() * (o.span ?? 3.6), r = (o.r ?? 220) + rnd() * 120, y = (o.y ?? 45) + rnd() * 40;
    const c = group({ p: [Math.sin(a) * r, y, -Math.cos(a) * r], parent: g });
    const n = 5 + Math.floor(rnd() * 4), w = 14 + rnd() * 16;
    for (let k = 0; k < n; k++) mk(G.sphere(1, 16, 12, { lump: .15, jit: .1, seed: i * 9 + k }), mat, { p: [(k / (n - 1) - .5) * w, rnd() * 3 + (k % 2) * 2, (rnd() - .5) * 6], s: [6 + rnd() * 5, 4 + rnd() * 3, 5 + rnd() * 3], parent: c, cast: false, recv: false, outline: P.shading === 'toon' });
    list.push({ c, x: c.position.x });
  }
  return { group: g, drift: t => list.forEach((l, i) => { l.c.position.x = l.x + t * (.4 + (i % 3) * .2); }) };
}

// —— biển sóng (CPU, deterministic theo t) ——
export function makeSea(S, o = {}) {
  const { M, mk, P } = S, size = o.size ?? 700, seg = o.seg ?? (P.shading === 'flat' ? 70 : 140);
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, base = Float32Array.from(p.array);
  const mat = M('water', o.color ?? '#1d6f8c', P.shading === 'pbr' ? {} : {});
  if (P.shading === 'pbr') { mat.roughness = .1; mat.metalness = 0; mat.color.set('#0f4656'); mat.clearcoat = .4; mat.clearcoatRoughness = .08; mat.envMapIntensity = .8; }
  const mesh = mk(g, mat, { cast: false, outline: false, p: o.p || [0, 0, 0] });
  const W = [[.035, .8, .3, 1.6], [.05, -.4, .9, 1.1], [.09, .3, -.6, 2.1], [.16, .9, .5, .7]];   // [k, dirx, dirz, amp]
  function update(t) {
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2]; let y = 0;
      for (const [k, dx, dz, a] of W) y += a * Math.sin((x * dx + z * dz) * k * 2 + t * (1.1 + k * 6)) * (o.amp ?? .5) * (P.shading === 'pbr' ? .55 : 1);
      p.setY(i, y);
    }
    p.needsUpdate = true; g.computeVertexNormals();
  }
  update(0);
  return { mesh, update };
}

// —— đảo vàng ——
export function makeGoldIsland(S, o = {}) {
  const { M, G, mk, group } = S, rnd = mulberry(o.seed ?? 31);
  const g = group({ p: o.p || [0, 0, 0] });
  mk(G.sphere(1, 40, 20, { lump: .05, jit: .05, seed: 3 }), M('mud', '#d8bc78', { rep: 3 }), { p: [0, -2.5, 0], s: [34, 7.5, 24], parent: g });
  mk(G.sphere(1, 30, 16, { lump: .08, jit: .1, seed: 4 }), M('leaf', '#4f8a3a'), { p: [-6, 2.2, -6], s: [16, 5, 12], parent: g });
  const gold = M('gold', '#f2c040');
  const nug = G.sphere(1, 10, 8, { ico: 0, jit: .25, seed: 9 });
  for (let i = 0; i < (o.nuggets ?? 70); i++) {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 13;
    mk(nug, gold, { p: [Math.cos(a) * r * 1.3 + 4, 4.6 + (1 - r / 13) * 1.6 + rnd() * .4, Math.sin(a) * r * .8 + 3], s: .4 + rnd() * .9, r: [rnd() * 3, rnd() * 3, 0], parent: g, outline: false });
  }
  for (let i = 0; i < 5; i++) {   // cây dừa
    const a = .6 + i * 1.1, r = 16 + rnd() * 6, h = 8 + rnd() * 4;
    const tr = group({ p: [Math.cos(a) * r, 2.5, Math.sin(a) * r * .7], parent: g });
    mk(G.tube([[0, 0, 0], [.6, h * .5, 0], [1.4, h, .2]], .45, .25, { seg: 10, rs: 8 }), M('bark', '#8a6a44'), { parent: tr });
    for (let k = 0; k < 7; k++) { const b = k / 7 * 6.28; mk(G.sphere(1, 10, 6, { jit: .2 }), M('leaf', '#3f8a38'), { p: [1.4 + Math.cos(b) * 2.2, h - .3, .2 + Math.sin(b) * 2.2], s: [2.8, .18, .8], r: [0, -b, -.35], parent: tr }); }
  }
  return { group: g };
}
