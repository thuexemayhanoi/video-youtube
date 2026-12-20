// Rig người trưởng thành tỷ lệ tự nhiên cho kênh kinh dị (procedural three.js, không tải mô hình ngoài).
// - Thân/tay/chân dựng bằng "tube" (vòng elip theo trục Y, có độ phồng cơ, bụng, mông) → không phải hình que.
// - Đầu ≈ 1/7,5 chiều cao; mặt trung tính (mắt + mí chớp, lông mày, mũi, miệng, tai), 6 biểu cảm.
// - Khớp xương là Group lồng nhau: root > hips > spine > chest > neck > head; chest > shoulderL/R > elbow > wrist > fingers;
//   hips > hipL/R > knee > ankle. Quy ước: nhân vật nhìn +Z, L = bên trái nhân vật = +X.
//   Góc: tay/chân ra trước = rx âm; gập gối = rx dương; gập khuỷu = rx âm; cúi đầu/cúi lưng = rx dương; dang tay trái = rz dương.
// - Trang phục theo lớp: mỗi lớp áo/quần là bản "phồng" của chính đoạn thân (cắt theo khoảng y) nên bám khớp khi chuyển động.
// API: makeHuman(K, spec) → root (userData.H), pose(root, {joint:[rx,ry,rz]}), setExpr, blink, walk, idle, lookAt; dress(H, layers).
import * as THREE from 'three';

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };

// ------------------------------------------------------------------------------------------------ geometry
// rings: [{y, rx, rz, x?, z?}] (thứ tự bất kỳ, sắp theo y). a=0 hướng +Z. arc: [a0,a1] → mảnh hở (áo choàng mở, tạp dề)
const GEO = new Map();
export let LOD = 1; export const setLOD = v => { LOD = v; };
export function tube(rings, n = 20, { arc = null, cap = false, tile = .28 } = {}) {
  n = Math.max(6, Math.round(n * LOD));
  // đường nối (seam) đặt ở sau lưng (a=π); cột seam nhân đôi để UV đúng, pháp tuyến hai bên seam được lấy trung bình
  const R = [...rings].sort((a, b) => a.y - b.y), m = R.length, open = !!arc, cols = n + 1;
  const pos = [], uv = [], idx = [];
  const per = R.reduce((s, r) => s + Math.PI * (r.rx + r.rz), 0) / m * (open ? Math.abs(arc[1] - arc[0]) / TAU : 1), us = Math.max(1, Math.round(per / tile));
  for (const r of R) for (let j = 0; j < cols; j++) {
    const a = open ? lerp(arc[0], arc[1], j / n) : Math.PI + j / n * TAU;
    pos.push((r.x || 0) + r.rx * Math.sin(a), r.y, (r.z || 0) + r.rz * Math.cos(a)); uv.push(j / n * us, r.y / tile);
  }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1; idx.push(a, b, c, b, d, c);
  }
  if (cap && !open) {
    const c0 = pos.length / 3; pos.push(R[0].x || 0, R[0].y, R[0].z || 0); uv.push(.5, R[0].y / tile);
    for (let j = 0; j < n; j++) idx.push(c0, j + 1, j);
    const c1 = pos.length / 3, L = (m - 1) * cols; pos.push(R[m - 1].x || 0, R[m - 1].y, R[m - 1].z || 0); uv.push(.5, R[m - 1].y / tile);
    for (let j = 0; j < n; j++) idx.push(c1, L + j, L + j + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (!open) { const N = g.attributes.normal; for (let i = 0; i < m; i++) { const a = i * cols, b = a + n; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
// cắt đoạn rings trong [y0,y1] (nội suy biên)
export function clip(rings, y0 = -1e9, y1 = 1e9) {
  const R = [...rings].sort((a, b) => a.y - b.y), out = [];
  const at = y => { for (let i = 0; i < R.length - 1; i++) if (y >= R[i].y && y <= R[i + 1].y) { const u = (y - R[i].y) / (R[i + 1].y - R[i].y || 1), A = R[i], B = R[i + 1];
    return { y, rx: lerp(A.rx, B.rx, u), rz: lerp(A.rz, B.rz, u), x: lerp(A.x || 0, B.x || 0, u), z: lerp(A.z || 0, B.z || 0, u) }; } return null; };
  if (y0 > R[0].y) { const r = at(y0); r && out.push(r); }
  for (const r of R) if (r.y >= y0 && r.y <= y1) out.push(r);
  if (y1 < R[R.length - 1].y) { const r = at(y1); r && out.push(r); }
  return out;
}
const inflate = (rings, d, s = 0, flare = 0, y0 = null, y1 = null) => {
  const ys = rings.map(r => r.y), lo = y0 ?? Math.min(...ys), hi = y1 ?? Math.max(...ys);
  return rings.map(r => { const f = 1 + s + flare * clamp((hi - r.y) / (hi - lo || 1)); return { ...r, rx: r.rx * f + d, rz: r.rz * f + d }; });
};

// ------------------------------------------------------------------------------------------------ materials (cache)
const MATS = new Map();
export function M(K, kind, color, o = {}) {
  const key = kind + color + JSON.stringify(o); if (MATS.has(key)) return MATS.get(key);
  let m;
  if (o.basic) m = new THREE.MeshBasicMaterial({ color });
  else m = K.mat(kind, color, o);
  if (o.side) m.side = o.side; if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = o.opacity > .6; }
  if (o.rough != null && 'roughness' in m) m.roughness = o.rough;
  if (kind === 'hair' && 'clearcoat' in m) { m.clearcoat = 0; m.roughness = .62; m.sheen = .35; }
  if (kind === 'cloth' && m.color) { const hsl = {}; m.color.getHSL(hsl); if (hsl.l > .62) m.color.setHSL(hsl.h, hsl.s, .62 + (hsl.l - .62) * .25); }
  if (kind === 'cloth' && 'sheen' in m) { m.sheen = o.sheen ?? (new THREE.Color(color).getHSL({}).l > .7 ? .12 : .35); m.sheenColor = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), .25); m.sheenRoughness = .7; }
  MATS.set(key, m); return m;
}

export const SKIN = { pale: '#f0d3c0', light: '#e7bfa2', fair: '#ddb08f', medium: '#c8946f', olive: '#b4865f', tan: '#9a6a48', brown: '#76492f', dark: '#4d3021' };
export const HAIR = { black: '#141110', dark: '#231a15', brown: '#4a3222', chestnut: '#5e3a22', auburn: '#6e3520', blond: '#a8865a', ash: '#8a7e6e', grey: '#9b9893', white: '#d6d2cb' };

// ------------------------------------------------------------------------------------------------ body template
// Toạ độ tham chiếu: người 1,75 m, chân chạm y=0. Mỗi đoạn lưu rings theo toạ độ cục bộ của khớp.
const JY = { hips: .95, spine: 1.02, chest: 1.26, neck: 1.465, head: 1.572 };
function bodySegs(P) {
  const f = P.female, b = P.build, kid = P.kid;
  const sh = lerp(1, .87, f) * (1 + (b - 1) * .6) * lerp(1, .82, kid), hp = lerp(1, 1.07, f) * (1 + (b - 1) * .7) * lerp(1, .86, kid);
  const wa = lerp(1, .86, f) * (1 + (b - 1) * 1.5) * lerp(1, .9, kid), lt = lerp(1, .86, f) * (1 + (b - 1) * .55) * lerp(1, .8, kid);
  const belly = Math.max(0, b - 1) * .16 + (P.age > 45 && !f ? .006 : 0), bust = f * (1 - kid);
  const W = (y, rx, rz, z = 0) => ({ y, rx, rz, z });
  const S = {};
  S.pelvis = { j: 'hips', r: [W(-.155, .05 * hp, .045, 0), W(-.12, .14 * hp, .095 * hp, -.005), W(-.06, .17 * hp, .112 * hp, -.012), W(-.0, .163 * hp, .108 * hp, -.006 + belly * .3), W(.05, .148 * wa, .1 * wa, belly * .5), W(.1, .142 * wa, .098 * wa, belly * .6)] };
  S.abdomen = { j: 'spine', r: [W(-.03, .148 * wa, .1 * wa, belly * .5), W(.04, .145 * wa, .102 * wa, .004 + belly), W(.12, .152 * lerp(wa, sh, .5), .104, .004 + belly * .6), W(.2, .166 * sh, .11, .004), W(.27, .172 * sh, .112, .002)] };
  S.chest = { j: 'chest', r: [W(-.05, .168 * sh, .11, .004), W(.03, .176 * sh, .118 + bust * .02, .012 + bust * .02), W(.07, .178 * sh, .116 + bust * .018, .012 + bust * .014), W(.12, .178 * sh, .108, .0), W(.165, .158 * sh, .095, -.008), W(.2, .118 * sh, .08, -.01), W(.235, .07, .06, -.005)] };
  S.neck = { j: 'neck', r: [W(-.02, .058 * lerp(1, .85, f), .056, -.004), W(.05, .05 * lerp(1, .86, f), .052, .004), W(.12, .049 * lerp(1, .86, f), .052, .012)] };
  const ua = [W(.03, .022, .022), W(.012, .05, .052), W(-.04, .056, .058), W(-.12, .048, .052), W(-.22, .04, .043), W(-.285, .037, .038), W(-.31, .02, .02)];
  const fa = [W(.025, .02, .02), W(.005, .038, .038), W(-.06, .043, .041), W(-.16, .033, .03), W(-.235, .026, .021), W(-.255, .018, .015)];
  const th = [W(.06, .05, .05), W(.03, .088, .09), W(-.06, .086, .088, .004), W(-.22, .068, .07, .006), W(-.36, .053, .056), W(-.42, .03, .03)];
  const shn = [W(.03, .045, .045), W(.0, .052, .054, -.002), W(-.09, .053, .06, -.012), W(-.2, .043, .046, -.006), W(-.33, .033, .033), W(-.41, .03, .03), W(-.43, .02, .02)];
  const sc = (rr, k) => rr.map(r => ({ ...r, rx: r.rx * k, rz: r.rz * k }));
  for (const s of ['L', 'R']) {
    S['upperArm' + s] = { j: 'shoulder' + s, r: sc(ua, lt) }; S['forearm' + s] = { j: 'elbow' + s, r: sc(fa, lt) };
    S['thigh' + s] = { j: 'hip' + s, r: sc(th, lerp(lt, hp, .5)) }; S['shin' + s] = { j: 'knee' + s, r: sc(shn, lt) };
  }
  return S;
}

// ------------------------------------------------------------------------------------------------ makeHuman
const piv = (parent, x, y, z, name) => { const g = new THREE.Group(); g.position.set(x, y, z); g.name = name; parent.add(g); return g; };
export function makeHuman(K, spec = {}) {
  const P = Object.assign({ sex: 'm', age: 35, height: null, build: 1, skin: SKIN.light, hair: 'short', hairColor: HAIR.brown, eye: '#3a2a20',
    beard: null, expr: 'neutral', seed: 1, headScale: 1, kid: 0 }, spec);
  P.female = P.sex === 'f' ? 1 : 0;
  P.height ??= P.female ? 1.64 : 1.76;
  if (P.age > 50 && !spec.hairColorFixed) P.hairColor = '#' + new THREE.Color(P.hairColor).lerp(new THREE.Color(HAIR.grey), clamp((P.age - 48) / 22) * .85).getHexString();
  const root = new THREE.Group(); root.name = P.name || 'human';
  const body = piv(root, 0, 0, 0, 'body'); body.scale.setScalar(P.height / 1.75);
  const J = { root, body }, H = { K, P, J, root, segs: bodySegs(P), parts: {}, layers: [] };
  root.userData.H = H;
  J.hips = piv(body, 0, JY.hips, 0, 'hips'); J.spine = piv(J.hips, 0, JY.spine - JY.hips, 0, 'spine');
  J.chest = piv(J.spine, 0, JY.chest - JY.spine, 0, 'chest'); J.neck = piv(J.chest, 0, JY.neck - JY.chest, 0, 'neck');
  J.head = piv(J.neck, 0, JY.head - JY.neck, .012, 'head');
  const shX = .168 * lerp(1, .9, P.female) * lerp(1, .84, P.kid);
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    J['shoulder' + s] = piv(J.chest, sx * shX, .138, -.005, 'shoulder' + s);
    J['elbow' + s] = piv(J['shoulder' + s], 0, -.295, 0, 'elbow' + s);
    J['wrist' + s] = piv(J['elbow' + s], 0, -.25, 0, 'wrist' + s);
    J['fingers' + s] = piv(J['wrist' + s], 0, -.088, .004, 'fingers' + s);
    J['hold' + s] = piv(J['wrist' + s], -sx * .0, -.075, .03, 'hold' + s);
    J['hip' + s] = piv(J.hips, sx * .088 * lerp(1, 1.05, P.female), -.06, 0, 'hip' + s);
    J['knee' + s] = piv(J['hip' + s], 0, -.41, 0, 'knee' + s);
    J['ankle' + s] = piv(J['knee' + s], 0, -.40, 0, 'ankle' + s);
  }
  // ---- skin body
  const skin = M(K, 'skin', P.skin);
  H.skinMat = skin;
  for (const [name, sg] of Object.entries(H.segs)) H.parts[name] = addMesh(H, sg.j, tube(sg.r, 20), skin);
  for (const s of ['L', 'R']) {   // khớp: cầu nhỏ lấp khe khuỷu/gối/vai
    H.parts['knee' + s] = addMesh(H, 'knee' + s, new THREE.SphereGeometry(.05 * (H.segs['shin' + s].r[1].rx / .052), 14, 10), skin);
    H.parts['elbowB' + s] = addMesh(H, 'elbow' + s, new THREE.SphereGeometry(.036 * (H.segs['forearm' + s].r[1].rx / .038), 12, 8), skin);
    hand(H, s, skin); foot(H, s, skin);
  }
  head(H, skin);
  hair(H, P.hair, P.hairColor);
  if (P.beard) beard(H, P.beard, P.hairColor);
  H.rest = restPose(P); H.restN = restPose(P, true);
  pose(root, H.rest); setExpr(root, P.expr);
  return root;
}
function addMesh(H, joint, geo, mat, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
  if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scl) m.scale.set(...scl);
  H.J[joint].add(m); return m;
}
function hand(H, s, mat) {
  const sx = s === 'L' ? 1 : -1, k = H.segs['forearm' + s].r[2].rx / .043;
  // bàn tay dẹt theo trục X (lòng bàn tay quay vào đùi khi buông tay)
  const palm = tube([{ y: .005, rx: .012, rz: .024 }, { y: -.02, rx: .016, rz: .036 }, { y: -.06, rx: .015, rz: .042 }, { y: -.09, rx: .013, rz: .04 }, { y: -.1, rx: .006, rz: .03 }], 14, { cap: true });
  H.parts['palm' + s] = addMesh(H, 'wrist' + s, palm, mat, [sx * .002, 0, .004], null, [k, k, k]);
  const fing = tube([{ y: .01, rx: .011, rz: .038 }, { y: -.03, rx: .01, rz: .036 }, { y: -.065, rx: .009, rz: .032 }, { y: -.08, rx: .004, rz: .018 }], 12, { cap: true });
  H.parts['fing' + s] = addMesh(H, 'fingers' + s, fing, mat, [sx * .002, 0, 0], null, [k, k, k]);
  const th = tube([{ y: 0, rx: .011, rz: .011 }, { y: -.04, rx: .01, rz: .01 }, { y: -.055, rx: .004, rz: .004 }], 8, { cap: true });
  H.parts['thumb' + s] = addMesh(H, 'wrist' + s, th, mat, [-sx * .004, -.025, .036], [.5, 0, -sx * .25], [k, k, k]);
  H.J['fingers' + s].rotation.x = -.18;
}
function foot(H, s, mat) {
  // bàn chân trần (giày phủ lên); dựng theo trục Y rồi xoay về +Z
  const g = tube(footRings(0), 14, { cap: true }); g.rotateX(Math.PI / 2);
  H.parts['foot' + s] = addMesh(H, 'ankle' + s, g, mat);
}
export function footRings(d, len = 1, hgt = 1) {
  // y = tiến về trước, rx = nửa bề ngang, rz = nửa chiều cao, z = -(tâm dọc) (vì rotateX(+90°) đưa z → -y)
  const R = [[-.07, .018, .026, -.05], [-.058, .036, .04, -.045], [-.01, .04, .05, -.035], [.07, .043, .034, -.052], [.14, .042, .022, -.062], [.18, .03, .016, -.066], [.192, .01, .008, -.068]];
  return R.map(([y, rx, rz, c]) => ({ y: y * len, rx: rx + d, rz: rz * hgt + d, z: -c + d * .3 }));
}
function head(H, skin) {
  const { K, P } = H, f = P.female, hs = P.headScale * lerp(1, .95, f);
  const g = piv(H.J.head, 0, 0, 0, 'skull'); g.scale.setScalar(hs); H.J.skull = g;
  const jaw = lerp(1, .86, f), W = (y, rx, rz, z = 0) => ({ y, rx, rz, z });
  const rings = [W(-.05, .012, .012, .07), W(-.044, .03 * jaw, .028, .058), W(-.03, .051 * jaw, .05, .042), W(-.005, .065 * jaw, .072, .024), W(.03, .07, .086, .012), W(.07, .075, .094, .008), W(.11, .078, .099, .0), W(.15, .071, .092, -.006), W(.175, .052, .072, -.01), W(.19, .02, .03, -.012)];
  H.headRings = rings;
  H.parts.head = addMeshTo(g, tube(rings, 24, { cap: true }), skin);
  // tai
  for (const sx of [1, -1]) { const e = addMeshTo(g, new THREE.SphereGeometry(.026, 10, 8), skin); e.position.set(sx * .075, .058, -.006); e.scale.set(.38, 1, .72); e.rotation.y = sx * .3; }
  // mũi
  const nose = tube([W(.074, .008, .007, .091), W(.05, .011, .013, .099), W(.032, .016, .017, .103), W(.022, .015, .012, .099), W(.018, .006, .005, .095)], 10, { cap: true });
  for (const sx of [1, -1]) { const al = addMeshTo(g, new THREE.SphereGeometry(.0075, 8, 6), skin); al.position.set(sx * .0115, .026, .097); al.scale.set(1, .8, .9); }
  H.parts.nose = addMeshTo(g, nose, skin); if (f) { H.parts.nose.scale.set(.8, .92, .86); H.parts.nose.position.z = -.004; }
  // mắt: tròng trắng + mống + đồng tử + mí trên (chớp/biểu cảm) + mí dưới
  const white = M(K, 'eye', '#e9e3da'), iris = M(K, 'pupil', P.eye), pup = M(K, 'pupil', '#0a0808');
  H.eyes = [];
  for (const sx of [1, -1]) {
    const e = piv(g, sx * .031, .068, .0795, 'eye');
    const ball = addMeshTo(e, new THREE.SphereGeometry(.0125, 14, 10), white); ball.castShadow = false;
    const ir = addMeshTo(e, new THREE.CircleGeometry(.0071, 16), iris); ir.position.z = .0124; ir.castShadow = false;
    const pp = addMeshTo(e, new THREE.CircleGeometry(.0032, 10), pup); pp.position.z = .0126; pp.castShadow = false;
    const lid = addMeshTo(e, new THREE.SphereGeometry(.0136, 14, 8, 0, TAU, 0, Math.PI / 2), skin); lid.castShadow = false;
    const low = addMeshTo(e, new THREE.SphereGeometry(.0134, 14, 6, 0, TAU, Math.PI * .57, Math.PI * .43), skin); low.castShadow = false;
    const brow = addMeshTo(g, new THREE.BoxGeometry(.034, .0075, .009), M(K, 'hair', '#' + new THREE.Color(P.hairColor).lerp(new THREE.Color('#1a1410'), .45).getHexString())); brow.position.set(sx * .032, .093 + f * .004, .1); brow.rotation.y = sx * .2; if (f) { brow.scale.set(.95, .62, .8); brow.rotation.z = sx * -.14; const lash = addMeshTo(lid, new THREE.TorusGeometry(.0136, .0011, 3, 12, Math.PI * .85), M(K, 'dark', '#1a1210')); lash.rotation.set(Math.PI / 2, 0, Math.PI * .075); lash.castShadow = false; }
    const sock = addMeshTo(g, new THREE.TorusGeometry(.0148, .0042, 6, 16), M(K, 'skin', '#' + new THREE.Color(P.skin).multiplyScalar(.78).getHexString())); sock.position.set(sx * .031, .068, .087); sock.scale.set(1.05, .82, .5); sock.castShadow = false;
    H.eyes.push({ e, lid, ir, pp, brow, sx });
  }
  if (f && P.age < 50) for (const sx of [1, -1]) { const bl = addMeshTo(g, new THREE.SphereGeometry(.016, 10, 6), M(K, 'skin', '#' + new THREE.Color(P.skin).lerp(new THREE.Color('#d0707a'), .12).getHexString())); bl.position.set(sx * .046, .042, .078); bl.scale.set(1, .6, .35); bl.rotation.y = sx * .6; bl.castShadow = false; }
  // miệng: đường môi + môi dưới + khoang mở
  const lip = M(K, 'skin', '#' + new THREE.Color(P.skin).lerp(new THREE.Color(f ? '#9a3a40' : '#84403a'), f ? .42 : .3).getHexString());
  H.mouth = piv(g, 0, .012, .094, 'mouth');
  H.mouthLine = addMeshTo(H.mouth, new THREE.TorusGeometry(.03, .0018, 4, 14, .95).rotateZ(-Math.PI / 2 - .475), M(K, 'dark', '#4a2420'));
  H.mouthLine.castShadow = false;
  H.lipLow = addMeshTo(H.mouth, new THREE.SphereGeometry(.012, 10, 6), lip); H.lipLow.scale.set(1.45 - f * .15, .42 + f * .14, .45 + f * .08); H.lipLow.position.set(0, -.006, .0);
  H.lipUp = addMeshTo(H.mouth, new THREE.SphereGeometry(.012, 10, 6), lip); H.lipUp.scale.set(1.4 - f * .12, .3 + f * .1, .4 + f * .06); H.lipUp.position.set(0, .004, -.001);
  if (P.age > 48) { const ln = M(K, 'skin', '#' + new THREE.Color(P.skin).multiplyScalar(.72).getHexString()), k = clamp((P.age - 48) / 25);
    for (let i = 0; i < 2 + Math.round(k); i++) { const fl = addMeshTo(g, new THREE.TorusGeometry(.05, .0011 + k * .0006, 3, 16, 1.1).rotateZ(Math.PI / 2 - .55), ln); fl.position.set(0, .118 + i * .011 - .05, .099 - i * .002); fl.rotation.x = -.25; fl.castShadow = false; }
    for (const sx of [1, -1]) { const nl = addMeshTo(g, new THREE.TorusGeometry(.03, .0013 + k * .0007, 3, 10, .9), ln); nl.position.set(sx * .005, .03, .095); nl.rotation.set(0, sx * .5, sx > 0 ? -1.2 : Math.PI + 1.2 - .9 + .9); nl.castShadow = false; } }
  H.mouthOpen = addMeshTo(H.mouth, new THREE.SphereGeometry(.012, 10, 8), M(K, 'dark', '#2a1210')); H.mouthOpen.scale.set(1.1, .1, .4); H.mouthOpen.position.z = .002;
}
function addMeshTo(parent, geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }

// ------------------------------------------------------------------------------------------------ hair & beard
function ellCap(theta0, theta1, phi0 = 0, phiL = TAU, w = 24, h = 12) { return new THREE.SphereGeometry(1, w, h, phi0, phiL, theta0, theta1 - theta0); }
const SKULL = { c: [0, .074, .002], r: [.08, .118, .1] };
function hairCap(H, mat, { inflate = .006, theta = .52, tilt = -.42, back = 0, part = 0 } = {}) {
  tilt = -Math.max(.55, Math.abs(tilt) + .25);
  const m = addMeshTo(H.J.skull, ellCap(0, theta * Math.PI), mat);
  m.position.set(SKULL.c[0], SKULL.c[1], SKULL.c[2] - .006 - back * .3); m.scale.set(SKULL.r[0] + inflate, SKULL.r[1] + inflate, SKULL.r[2] + inflate + back * .3);
  m.rotation.set(tilt, 0, part); return m;
}
// lớp tóc ôm sọ: lưới (góc a quanh đầu, t từ đỉnh xuống) với chân tóc thấp nhất phụ thuộc góc (trán, thái dương, mang tai, gáy)
const HL = (keys, a) => { a = Math.abs(((a + Math.PI) % TAU + TAU) % TAU - Math.PI); for (let i = 0; i < keys.length - 1; i++) if (a <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], sm((a - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); return keys[keys.length - 1][1]; };
function headAt(H, y) { const R = H.headRings; if (y >= R[R.length - 1].y) return { rx: 0, rz: 0, z: R[R.length - 1].z }; if (y <= R[0].y) return R[0];
  for (let i = 0; i < R.length - 1; i++) if (y <= R[i + 1].y) { const u = (y - R[i].y) / (R[i + 1].y - R[i].y); return { rx: lerp(R[i].rx, R[i + 1].rx, u), rz: lerp(R[i].rz, R[i + 1].rz, u), z: lerp(R[i].z, R[i + 1].z, u) }; } }
export function hairShell(H, mat, { d = .007, d2 = null, lower = [.15, .125, .085, .0], lowKeys = null, upper = null, n = 28, rows = 14, front = 0, part = 0, arc = null, chin = 0 } = {}) {
  const [f, t, sd, b] = lower, low = lowKeys || [[0, f], [.32, f - .004], [.85, t], [1.55, sd], [2.4, lerp(sd, b, .7)], [Math.PI, b]], top = .192;
  const pos = [], idx = [], cols = n + 1;
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) {
    const a = arc ? lerp(arc[0], arc[1], j / n) : Math.PI + j / n * TAU, u = i / rows, y0 = upper ? HL(upper, a) : top, y = lerp(y0, HL(low, a), u);
    const r = headAt(H, Math.max(-.046, Math.min(y, .1915))), ext = y < -.046 ? (-.046 - y) : 0, dd = lerp(d, d2 ?? d, u) + (front && Math.cos(a) > 0 ? front * Math.cos(a) * Math.max(0, (y - .12) / .07) : 0);
    const pr = Math.sin(a) * part;
    pos.push(r.rx * Math.sin(a) * (1 - ext * 4) + (r.rx > .001 ? dd : 0) * Math.sin(a), y + (upper && !arc ? 0 : arc ? 0 : dd * .6 * (1 - u)) + pr * .004, (r.z || 0) + r.rz * Math.cos(a) + dd * Math.cos(a) + ext * chin);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const a = i * cols + j, b2 = a + 1, c = a + cols, e = c + 1; idx.push(a, c, b2, b2, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; if (!arc) for (let i = 0; i <= rows; i++) { const a = i * cols, b2 = a + n, x = N.getX(a) + N.getX(b2), y = N.getY(a) + N.getY(b2), z = N.getZ(a) + N.getZ(b2), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b2, x / l, y / l, z / l); }
  const m = addMeshTo(H.J.skull, g, arc ? M(H.K, 'hair', '#' + mat.color.getHexString(), { side: THREE.DoubleSide }) : mat); return m;
}
export function hair(H, style, color) {
  const { K } = H; if (!style || style === 'none') return;
  const mat = M(K, 'hair', color), sk = H.J.skull, add = (geo, p, s, r) => { const m = addMeshTo(sk, geo, mat); if (p) m.position.set(...p); if (s) m.scale.set(...s); if (r) m.rotation.set(...r); return m; };
  H.hairMat = mat;
  const sh = (o) => hairShell(H, mat, o);
  switch (style) {
    case 'short': sh({ d: .007, lower: [.15, .128, .088, .005] }); break;
    case 'crop': sh({ d: .004, lower: [.155, .13, .09, .015] }); break;
    case 'combed': sh({ d: .009, d2: .006, lower: [.152, .128, .088, .005], front: .008, part: 1 }); break;
    case 'receding': sh({ d: .006, lower: [.178, .168, .085, .005] }); break;
    case 'bald': sh({ d: .005, upper: [[0, .12], [1.4, .12], [Math.PI, .11]], lower: [.1, .1, .075, .01], rows: 5 }); break;
    case 'curly': case 'perm': { sh({ d: .014, d2: style === 'perm' ? .03 : .012, lower: style === 'perm' ? [.14, .1, .03, -.015] : [.15, .125, .08, .0] });
      const r = K.rng(H.P.seed * 13 + 5), geo = new THREE.SphereGeometry(.019, 8, 6);
      for (let i = 0; i < 52; i++) { const a = r() * TAU, y = lerp(.19, style === 'perm' ? .02 : .1, Math.sqrt(r())); if (Math.cos(a) > .5 && y < .15) continue; const hr = headAt(H, y);
        add(geo, [Math.sin(a) * (hr.rx + .016), y + .004, hr.z + Math.cos(a) * (hr.rz + .016)], [1, .9, 1]); } break; }
    case 'bob': sh({ d: .01, d2: .024, lower: [.135, .1, -.01, -.025], front: .006 }); break;
    case 'long': sh({ d: .01, d2: .022, lower: [.14, .1, -.02, -.03], front: .004 });
      add(tube([{ y: .04, rx: .08, rz: .03 }, { y: -.08, rx: .09, rz: .032 }, { y: -.2, rx: .075, rz: .025 }, { y: -.24, rx: .04, rz: .015 }], 14, { cap: true }), [0, 0, -.075]); break;
    case 'bun': case 'bunLow': sh({ d: .007, lower: [.15, .12, .075, .005] });
      add(new THREE.SphereGeometry(.04, 14, 10), style === 'bun' ? [0, .15, -.1] : [0, .045, -.1], [1, .85, .8]); break;
    case 'braid': case 'braids': sh({ d: .007, lower: [.15, .12, .07, .005], part: 1 });
      { const geo = new THREE.SphereGeometry(.019, 10, 8); const xs = style === 'braids' ? [-.05, .05] : [0];
        if (style === 'braids') { for (const sx of [1, -1]) for (let i = 0; i < 17; i++) add(geo, [sx * (.074 + i * .0027) + (i % 2 ? .0035 : -.0035) * sx, .03 - i * .0195, -.04 + i * .0073], [.95 - i * .022, 1.3, .9 - i * .022]); for (const sx of [1, -1]) add(new THREE.SphereGeometry(.009, 8, 6), [sx * .118, -.3, .078], [1.3, .7, 1.3]); }
        else for (let i = 0; i < 9; i++) add(geo, [(i % 2 ? .004 : -.004), .02 - i * .03, -.092 + i * .006], [1 - i * .03, 1.15, .95 - i * .03]); } break;
    case 'under-hat': sh({ d: .006, upper: [[0, .11], [1.5, .11], [Math.PI, .1]], lower: [.11, .105, .085, .005], rows: 5 }); break;
    case 'under-hat-f': sh({ d: .008, upper: [[0, .125], [1.5, .11], [Math.PI, .1]], lower: [.125, .11, .07, .005], rows: 6 });
      add(new THREE.SphereGeometry(.036, 12, 8), [0, .05, -.1], [1, .85, .8]); break;
  }
}
export function beard(H, type, color) {
  const { K } = H, mat = M(K, 'hair', color), sk = H.J.skull;
  const add = (geo, p, s, r) => { const m = addMeshTo(sk, geo, mat); if (p) m.position.set(...p); if (s) m.scale.set(...s); if (r) m.rotation.set(...r); return m; };
  const must = (w = 1) => add(new THREE.CapsuleGeometry(.0078, .036 * w, 3, 8), [0, .023, .101], [1, 1, .8], [0, 0, Math.PI / 2]);
  if (type === 'moustache') { must(); return; }
  // vùng râu: trên = dưới môi (giữa) → má → tóc mai; dưới = cằm/hàm (full kéo dài xuống)
  const up = [[0, -.008], [.38, .0], [.62, .03], [1.1, .06], [1.75, .075]];
  if (type === 'full') { hairShell(H, mat, { arc: [-1.78, 1.78], d: .014, d2: .022, upper: up, lowKeys: [[0, -.085], [.6, -.075], [1.2, -.03], [1.78, .0]], rows: 8, n: 26, chin: .5 }); must(1.15); }
  else if (type === 'trim' || type === 'chin') { hairShell(H, mat, { arc: type === 'chin' ? [-.7, .7] : [-1.75, 1.75], d: .008, d2: .01, upper: type === 'chin' ? [[0, -.01], [.7, -.01]] : up, lowKeys: [[0, -.052], [.8, -.035], [1.3, -.005], [1.78, .01]], rows: 6, n: 22 }); if (type === 'trim') must(); }
  else if (type === 'mutton' || type === 'sideburns') { for (const sg of [1, -1]) hairShell(H, mat, { arc: sg > 0 ? [type === 'mutton' ? .55 : 1.3, 1.78] : [-1.78, type === 'mutton' ? -.55 : -1.3], d: .007, upper: [[0, .03], [1.1, .065], [1.78, .085]], lowKeys: [[0, -.02], [1, -.025], [1.4, .0], [1.78, .03]], rows: 6, n: 10 }); if (type === 'mutton') must(1.1); }
}

// ------------------------------------------------------------------------------------------------ expressions & face
export const EXPR = {
  neutral: { lid: -.36, low: 0, brow: [0, 0], mouth: [0, 0, 1] },        // brow: [nâng trong, nghiêng]; mouth: [cong(+cười/-mếu), mở, rộng]
  worried: { lid: -.5, low: .02, brow: [.5, .45], mouth: [-.5, 0, .92] },
  fear:    { lid: -.62, low: -.02, brow: [.8, .55], mouth: [-.35, .55, .85] },
  focused: { lid: -.22, low: .08, brow: [-.25, -.35], mouth: [-.15, 0, .9] },
  sad:     { lid: -.2, low: .02, brow: [.45, .6], mouth: [-.7, 0, .9] },
  tired:   { lid: -.02, low: .05, brow: [.1, .2], mouth: [-.25, 0, .95] },
  calm:    { lid: -.33, low: .02, brow: [.05, .05], mouth: [.25, 0, 1] },
  talk:    { lid: -.35, low: 0, brow: [.1, .05], mouth: [.05, .3, .95] },
};
export function setExpr(root, name, blinkAmt = 0, mix = null) {
  const H = root.userData.H; if (!H.eyes) return;
  let E = typeof name === 'string' ? EXPR[name] || EXPR.neutral : name;
  if (mix) { const B = EXPR[mix[0]], u = mix[1]; E = { lid: lerp(E.lid, B.lid, u), low: lerp(E.low, B.low, u), brow: E.brow.map((v, i) => lerp(v, B.brow[i], u)), mouth: E.mouth.map((v, i) => lerp(v, B.mouth[i], u)) }; }
  H.exprNow = E;
  for (const e of H.eyes) {
    e.lid.rotation.x = lerp(E.lid, 1.35, blinkAmt);
    e.brow.position.y = .093 + E.brow[0] * .004 - Math.abs(E.brow[1]) * .0;
    e.brow.rotation.z = e.sx * E.brow[1] * -.35; e.brow.position.x = e.sx * (.032 - E.brow[0] * .002);
  }
  const [c, o, w] = E.mouth;
  const sy = w * Math.max(.18, Math.abs(c)) * (c >= 0 ? 1 : -1) * .6;
  H.mouthLine.scale.set(w, sy, 1); H.mouthLine.position.y = .03 * sy;
  H.mouthOpen.scale.set(1.15 * w, Math.max(.08, o * .9), .45); H.mouthOpen.visible = o > .05; H.lipLow.position.y = -.006 - o * .008;
}
// chớp mắt xác định theo t (mỗi nhân vật lệch pha theo seed)
export function blink(root, t, expr) {
  const H = root.userData.H, seed = H.P.seed || 1, period = 3.1 + (seed % 7) * .29, ph = (t + seed * .53) % period;
  const b = ph < .16 ? Math.sin(ph / .16 * Math.PI) : 0; setExpr(root, expr || H.exprNow || 'neutral', b); return b;
}

// ------------------------------------------------------------------------------------------------ poses
export const JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'fingersL', 'fingersR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];
function restPose(P, neutral = false) {
  const h = clamp((P.age - 55) / 22), st = P.female ? .04 : 0;
  const R = { hips: [0, .07, -.045], spine: [.03 + h * .14, -.03, .035], chest: [h * .12, -.03, .02], neck: [h * .1, 0, 0], head: [-h * .22, 0, 0],
    shoulderL: [.06, 0, .07 + st], shoulderR: [-.02, 0, -.085 - st], elbowL: [-.32 - h * .2, 0, 0], elbowR: [-.22 - h * .2, 0, 0], wristL: [0, .2, -.06], wristR: [0, -.2, .06],
    fingersL: [-.35, 0, 0], fingersR: [-.3, 0, 0], hipL: [-h * .1 - .08, .12, .07], hipR: [-h * .1 + .02, -.05, -.04], kneeL: [h * .14 + .16, 0, 0], kneeR: [h * .14 + .02, 0, 0], ankleL: [-h * .04 - .08, .15, -.05], ankleR: [-h * .04, -.1, .03] };
  if (neutral) Object.assign(R, { hips: [0, 0, 0], spine: [R.spine[0], 0, 0], chest: [R.chest[0], 0, 0], hipL: [-h * .1, 0, .015], hipR: [-h * .1, 0, -.015], kneeL: [h * .14, 0, 0], kneeR: [h * .14, 0, 0], ankleL: [-h * .04, .1, 0], ankleR: [-h * .04, -.1, 0], elbowL: [-.2 - h * .2, 0, 0], elbowR: [-.2 - h * .2, 0, 0], shoulderL: [.03, 0, .08 + st], shoulderR: [.03, 0, -.08 - st] });
  return R;
}
// đặt góc tuyệt đối cho các khớp; khớp không nêu giữ nguyên. opts.add = cộng thêm vào tư thế nghỉ
export function pose(root, P, { add = false } = {}) {
  const H = root.userData.H, J = H.J;
  for (const k in P) { if (k === 'hipsY' || k === 'rootY') continue; const j = J[k]; if (!j) continue; const v = P[k];
    if (add) { const r = H.rest[k] || [0, 0, 0]; j.rotation.set(r[0] + v[0], r[1] + v[1], r[2] + v[2]); } else j.rotation.set(v[0], v[1], v[2]); }
  if (P.hipsY != null) J.hips.position.y = JY.hips + P.hipsY;
}
export const restOf = root => JSON.parse(JSON.stringify(root.userData.H.rest));
// trộn hai tư thế (đối tượng {joint:[...]})
export function mixPose(A, B, u) { const R = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[k] ?? B[k], b = B[k] ?? A[k];
  R[k] = Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], u)) : lerp(a, b, u); } return R; }
// cộng dồn (delta) vào tư thế
export function addPose(A, D, w = 1) { const R = { ...A }; for (const k in D) { const a = A[k] ?? [0, 0, 0], d = D[k]; R[k] = Array.isArray(d) ? a.map((v, i) => v + d[i] * w) : (a + d * w); } return R; }
// khung phím: [[t, pose], ...] → pose ở thời điểm t (smoothstep); loop = chu kỳ
export function keyPose(keys, t, loop = 0) {
  if (loop) t = ((t % loop) + loop) % loop;
  if (t <= keys[0][0]) return keys[0][1]; const L = keys[keys.length - 1]; if (t >= L[0]) return L[1];
  for (let i = 0; i < keys.length - 1; i++) if (t < keys[i + 1][0]) return mixPose(keys[i][1], keys[i + 1][1], sm((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
}
// chu kỳ đi bộ tự nhiên (phase: số bước kép). o: stride, swing, lean, bob, heavy(0..1 lê bước nặng nề)
export function walkPose(root, phase, o = {}) {
  const H = root.userData.H, R = H.restN || H.rest, st = o.stride ?? 1, sw = o.swing ?? 1, hv = o.heavy ?? 0, p = phase * TAU, s = Math.sin(p), c = Math.cos(p);
  const leg = (ph) => { const sn = Math.sin(ph), cs = Math.cos(ph); return { hip: -sn * .42 * st, knee: Math.max(0, cs) * .75 * st + .06 + Math.max(0, -sn) * .12, ankle: Math.max(0, -sn) * .25 * st - Math.max(0, cs) * .18 }; };
  const L = leg(p), Rg = leg(p + Math.PI);
  const P = { ...R };
  P.hipL = [L.hip + R.hipL[0], 0, .02]; P.hipR = [Rg.hip + R.hipR[0], 0, -.02];
  P.kneeL = [L.knee + R.kneeL[0], 0, 0]; P.kneeR = [Rg.knee + R.kneeR[0], 0, 0];
  P.ankleL = [L.ankle, .05, 0]; P.ankleR = [Rg.ankle, -.05, 0];
  P.shoulderL = [s * .35 * sw + R.shoulderL[0], 0, R.shoulderL[2] + .02]; P.shoulderR = [-s * .35 * sw + R.shoulderR[0], 0, R.shoulderR[2] - .02];
  P.elbowL = [R.elbowL[0] - .12 - Math.max(0, -s) * .35 * sw, 0, 0]; P.elbowR = [R.elbowR[0] - .12 - Math.max(0, s) * .35 * sw, 0, 0];
  P.hips = [0, s * .12 * st, -c * .03]; P.spine = [R.spine[0] + (o.lean ?? .04) + hv * .25, -s * .06, c * .02]; P.chest = [R.chest[0] + hv * .1, -s * .08, 0];
  P.head = [R.head[0] - (o.lean ?? .04) * .7 - hv * .15, s * .05, 0];
  P.hipsY = -Math.abs(Math.cos(p)) * .022 * (o.bob ?? 1) + .005 - hv * .03;
  return P;
}
export function runPose(root, phase, o = {}) {
  const P = walkPose(root, phase, { stride: 1.45, swing: 1.6, lean: .2, bob: 2, ...o }), p = phase * TAU;
  P.elbowL = [-1.3 - Math.sin(p) * .25, 0, 0]; P.elbowR = [-1.3 + Math.sin(p) * .25, 0, 0];
  P.kneeL[0] += .35 * Math.max(0, Math.cos(p)); P.kneeR[0] += .35 * Math.max(0, -Math.cos(p));
  P.hipsY = -.03 + Math.abs(Math.sin(p)) * .04; return P;
}
// thở + nhún trọng tâm nhẹ (đứng tự nhiên)
export function idlePose(root, t, base) {
  const H = root.userData.H, P = { ...(base || H.rest) }, br = Math.sin(t * 1.6), sw = Math.sin(t * .37 + H.P.seed);
  P.chest = [(P.chest?.[0] || 0) + br * .012, (P.chest?.[1] || 0), (P.chest?.[2] || 0)];
  P.hips = [(P.hips?.[0] || 0), (P.hips?.[1] || 0) + sw * .02, (P.hips?.[2] || 0) + sw * .012];
  P.head = [(P.head?.[0] || 0) - br * .01, (P.head?.[1] || 0) + Math.sin(t * .23 + 2) * .04, (P.head?.[2] || 0)];
  return P;
}
// hướng đầu/cổ (radian) chia cho cổ + đầu
export function lookAt(P, yaw = 0, pitch = 0) { const n = P.neck || [0, 0, 0], h = P.head || [0, 0, 0];
  return { ...P, neck: [n[0] + pitch * .35, n[1] + yaw * .4, n[2]], head: [h[0] + pitch * .65, h[1] + yaw * .6, h[2]] }; }
export function apply(root, P, t = null, expr = null) { pose(root, P); if (t != null) blink(root, t, expr); }

// ------------------------------------------------------------------------------------------------ clothing layers
// Mỗi lớp: { t:'top'|'pants'|'skirt'|'coat'|'vest'|'shoes'|'hat'|..., c: màu, ...tham số }. dress(H, [lớp...]) dựng theo thứ tự trong → ngoài.
const segMesh = (H, name, mat, { d = .008, s = 0, y0, y1, flare = 0, arc = null, n = 20 } = {}) => {
  const sg = H.segs[name]; let r = clip(sg.r, y0, y1); if (r.length < 2) return null;
  r = inflate(r, d, s, flare); const close = !arc && (y0 != null || y1 != null);
  const m = addMesh(H, sg.j, tube(r, n, { arc }), mat); if (arc) m.material = mat.clone(), m.material.side = THREE.DoubleSide; return m;
};
const ringAt = (H, name, y) => clip(H.segs[name].r, y, y)[0] || H.segs[name].r[0];
function clothMat(H, c, o = {}) { if (o.glossy) { const key = 'gloss' + c + o.opacity; if (MATS.has(key)) return MATS.get(key);
    const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .08, transparent: true, opacity: o.opacity ?? .45, side: THREE.DoubleSide, depthWrite: false, specularIntensity: .8, envMapIntensity: .55 }); MATS.set(key, m); return m; }
  const kind = o.kind || 'cloth', mo = { ...(o.mo || {}) }; if (o.opacity != null) mo.opacity = o.opacity, mo.side = THREE.DoubleSide;
  if (!o.pat) return M(H.K, kind, c, mo);
  const key = 'pat' + o.pat + c + (o.pat2 || ''); if (MATS.has(key)) return MATS.get(key);
  const m = H.K.mat(kind, '#ffffff'); m.map = patTex(H.K, o.pat, c, o.pat2); if ('sheenColor' in m) { m.sheen = .35; m.sheenColor = new THREE.Color(c).lerp(new THREE.Color('#fff'), .25); m.sheenRoughness = .7; } MATS.set(key, m); return m; }
// hoạ tiết vải vẽ canvas (sọc, tweed, kẻ caro, len Bắc Âu, hoa nhí, chấm bi, len đan)
export function patTex(K, pat, c, c2) {
  return K.canvasTex('pat' + pat + c + (c2 || ''), 128, 128, (g, w, h) => {
    const A = new THREE.Color(c), B = new THREE.Color(c2 || '#' + A.clone().lerp(new THREE.Color(pat === 'stripe' ? '#e8e0d0' : '#000'), .18).getHexString()), r = K.rng(pat.length * 31);
    const css = col => '#' + col.getHexString(); g.fillStyle = css(A); g.fillRect(0, 0, w, h);
    if (pat === 'stripe' || pat === 'pinstripe') { g.fillStyle = css(B); for (let x = 0; x < w; x += pat === 'stripe' ? 16 : 21) g.fillRect(x, 0, pat === 'stripe' ? 6 : 2, h); }
    else if (pat === 'tweed' || pat === 'herring') { for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = css(A.clone().lerp(v > .5 ? new THREE.Color('#fff') : new THREE.Color('#000'), .05 + r() * .09)); g.fillRect(r() * w, r() * h, 2 + r() * 3, 1); }
      if (pat === 'herring') { g.strokeStyle = css(B); g.globalAlpha = .25; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + ((x / 8) % 2 ? 8 : -8) / 2 + 4); g.stroke(); } g.globalAlpha = 1; } }
    else if (pat === 'check' || pat === 'plaid') { g.globalAlpha = .55; g.fillStyle = css(B); for (let x = 0; x < w; x += 32) { g.fillRect(x, 0, 12, h); g.fillRect(0, x, w, 12); } g.globalAlpha = .35; g.fillStyle = '#e8e2d0'; for (let x = 20; x < w; x += 32) { g.fillRect(x, 0, 2, h); g.fillRect(0, x, w, 2); } g.globalAlpha = 1; }
    else if (pat === 'nordic') { g.fillStyle = css(B); for (let y = 0; y < h; y += 64) { for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x + 8, y + 8); g.lineTo(x + 14, y + 16); g.lineTo(x + 8, y + 24); g.lineTo(x + 2, y + 16); g.fill(); } g.fillRect(0, y + 30, w, 4); g.fillRect(0, y + 40, w, 2); for (let x = 0; x < w; x += 8) g.fillRect(x, y + 48, 4, 4); } }
    else if (pat === 'floral') { for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.fillStyle = css(B); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2.2, 0, 7); g.fill(); } g.fillStyle = '#e8d890'; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill(); } }
    else if (pat === 'dots') { g.fillStyle = css(B); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w; x += 16) { g.beginPath(); g.arc(x + 4, y + 4, 2.5, 0, 7); g.fill(); } }
    else if (pat === 'denim') { for (let i = 0; i < 1800; i++) { g.fillStyle = r() < .5 ? css(B) : '#' + A.clone().multiplyScalar(.78).getHexString(); g.globalAlpha = .35; g.fillRect(r() * w, r() * h, 2, 1); }
      g.globalAlpha = .22; g.strokeStyle = '#e8e4da'; g.lineWidth = 1; for (let k = -h; k < w; k += 5) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
      g.globalAlpha = .8; g.strokeStyle = '#c8954a'; g.setLineDash([3, 2]); for (const x of [2, 66]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; }
    else if (pat === 'knit' || pat === 'cord') { g.strokeStyle = css(B); g.globalAlpha = .5; g.lineWidth = pat === 'cord' ? 3 : 1.5; for (let x = 0; x < w; x += pat === 'cord' ? 8 : 6) { g.beginPath(); for (let y = 0; y <= h; y += 6) g.lineTo(x + (pat === 'knit' ? ((y / 6) % 2 ? 2 : -2) : 0), y); g.stroke(); } g.globalAlpha = 1; }
  }, { repeat: 1 });
}
export const GARMENT = {};
// áo (sơ mi, len, áo khoác, áo mưa…): sleeves 'long'|'short'|'none'|'3q'; len 'waist'|'hip'; collar; d (độ dày)
GARMENT.top = (H, L) => {
  const mat = clothMat(H, L.c, L), d = L.d ?? .008, s = L.s ?? 0, lay = (H.topLayers = (H.topLayers || 0) + 1) * .0035;
  const lenY = { waist: .03, hip: -.1, crotch: -.14 }[L.len || 'hip'];
  const fo = L.open === 'front' ? [L.fgap ?? .34, TAU - (L.fgap ?? .34)] : undefined;
  segMesh(H, 'pelvis', mat, { d, s, y0: lenY, arc: fo }); segMesh(H, 'abdomen', mat, { d, s, arc: fo });
  if (fo) { segMesh(H, 'chest', mat, { d, s, y1: .232, arc: [fo[0] * .8, TAU - fo[0] * .8] });
    if (L.zip !== false) for (const sx of [1, -1]) { const ed = L.zipC || '#' + new THREE.Color(L.c).multiplyScalar(.6).getHexString(); addMesh(H, 'spine', new THREE.BoxGeometry(.012, .42, .01), M(H.K, 'plastic', ed), [sx * .05, .04, .118 + d], [0, sx * .3, 0]); } }
  else if (L.open === 'v') { const g = L.vgap ?? .42; segMesh(H, 'chest', mat, { d, s, y1: L.vy ?? .0 }); segMesh(H, 'chest', mat, { d, s, y0: L.vy ?? .0, y1: .232, arc: [g, TAU - g] });
    if (L.collar === 'lapel') for (const sx of [1, -1]) { const lp = addMesh(H, 'chest', new THREE.BoxGeometry(.05, .19, .006), mat, [sx * .072, .1, .125 + d], [-.12, sx * .5, sx * .22]); } }
  else segMesh(H, 'chest', mat, { d, s, y1: L.collar === 'turtle' ? .25 : .232 });
  for (const k of ['L', 'R']) {
    if (L.sleeves !== 'none') {
      segMesh(H, 'upperArm' + k, mat, { d: d * .9, s: s * .7, y0: L.sleeves === 'short' ? -.15 : -.32 });
      if (L.sleeves !== 'short') segMesh(H, 'forearm' + k, mat, { d: d * .9, s: s * .7, y0: L.sleeves === '3q' ? -.12 : -.235, flare: L.cuffFlare || 0 });
      if (L.sleeves !== 'short') addMesh(H, 'elbow' + k, new THREE.SphereGeometry(.038 + d, 12, 8), mat);
      addMesh(H, 'shoulder' + k, new THREE.SphereGeometry(.053 + d + lay, 14, 10), mat, [(k === 'L' ? -1 : 1) * .006, -.045, 0], null, [1, 1.1, 1]);
    } else addMesh(H, 'shoulder' + k, new THREE.SphereGeometry(.045 + d * .5, 12, 8), mat, [0, -.02, 0], null, [1, .7, 1]);
  }
  for (const sx of [1, -1]) addMesh(H, 'chest', new THREE.SphereGeometry(.054 + d * .6 + lay, 16, 10), mat, [sx * .085, .185, -.01], [0, 0, sx * -.36], [1.22, .5 - H.P.female * .06, .92]);
  collar(H, L.collar, L.collarC ? clothMat(H, L.collarC) : mat, d);
  if (L.buttons) buttons(H, L.buttons, d);
  if (L.pocket) for (const sx of [1, -1]) addMesh(H, 'chest', new THREE.BoxGeometry(.05, .055, .004), M(H.K, 'cloth', L.pocket), [sx * .075, .06, .13 + d]);
};
function collar(H, type, mat, d) {
  const { K } = H, nk = H.segs.neck.r;
  if (H.collarTabs && type && type !== 'lapel' && type !== 'v' && type !== 'none') { H.collarTabs.forEach(m => m.visible = false); H.collarTabs = []; }
  if (type === 'turtle') addMesh(H, 'neck', tube(inflate(clip(nk, -.02, .065), .011), 18), mat);
  else if (type === 'crew' || type === 'v') addMesh(H, 'neck', new THREE.TorusGeometry(.064, .012, 6, 18), mat, [0, -.005, .0], [Math.PI / 2 + .1, 0, 0]);
  else if (type === 'shirt' || type === 'stand' || type === 'polo') {
    addMesh(H, 'neck', tube(inflate(clip(nk, -.02, type === 'stand' ? .055 : .022), .008), 18), mat);
    if (type !== 'stand') for (const sx of [1, -1]) (H.collarTabs ||= []).push(addMesh(H, 'chest', new THREE.BoxGeometry(.05, .045, .006), mat, [sx * .03, .205, .085], [-.5, sx * .45, sx * .5]));
  }
  if (type === 'v') addMesh(H, 'chest', new THREE.ConeGeometry(.035, .09, 3), M(K, 'cloth', '#d9d4ca'), [0, .17, .098 + d], [Math.PI, 0, 0], [1, 1, .1]);
}
function buttons(H, B, d) {
  const g = new THREE.SphereGeometry(.0065, 8, 6), mat = M(H.K, B.metal ? 'metal' : 'plastic', B.c || '#1d1a17'), cols = B.double ? [.045, -.045] : [B.x ?? 0];
  for (const x of cols) for (let i = 0; i < (B.n || 4); i++) { const y = (B.top ?? .14) - i * (B.gap ?? .075), seg = y > -.03 ? 'chest' : 'abdomen', yy = seg === 'chest' ? y : y + .24;
    const rr = ringAt(H, seg, yy); addMesh(H, H.segs[seg].j, g, mat, [x, yy, (rr.z || 0) + rr.rz + d + .004]); }
}
// quần: len 'long'|'shorts'|'knee'|'capri'; flare (ống loe); cuff
GARMENT.pants = (H, L) => {
  const mat = clothMat(H, L.c, L), d = L.d ?? .007;
  segMesh(H, 'pelvis', mat, { d, y1: .085 });
  const shinY = { long: -.395, capri: -.28, knee: -.06, shorts: null }[L.len || 'long'];
  for (const k of ['L', 'R']) {
    segMesh(H, 'thigh' + k, mat, { d: d + .004, s: L.loose ?? .04, y0: L.len === 'shorts' ? -.24 : -.43 });
    if (shinY != null) { segMesh(H, 'shin' + k, mat, { d: d + .004, s: L.loose ?? .06, y0: shinY, y1: .04, flare: L.flare || 0 }); addMesh(H, 'knee' + k, new THREE.SphereGeometry(.05 + d + (L.loose ?? .06) * .03, 12, 8), mat); }
    if (L.stripe && shinY != null) addMesh(H, 'knee' + k, new THREE.BoxGeometry(.012, .36, .012), M(H.K, 'cloth', L.stripe), [(k === 'L' ? 1 : -1) * (.062 + d), -.18, 0]);
    if (L.stripe) addMesh(H, 'hip' + k, new THREE.BoxGeometry(.012, .38, .012), M(H.K, 'cloth', L.stripe), [(k === 'L' ? 1 : -1) * (.07 + d + (L.loose ?? .04) * .05), -.2, 0], [0, 0, (k === 'L' ? -1 : 1) * .08]);
  }
  if (L.belt) belt(H, L.belt, d);
  if (L.braces) for (const sx of [1, -1]) addMesh(H, 'chest', new THREE.BoxGeometry(.022, .34, .006), M(H.K, 'cloth', L.braces), [sx * .07, .02, .125], [-.05, 0, sx * .08]);
};
function belt(H, c, d = .01, y = .055, w = .032) {
  const r = ringAt(H, 'pelvis', y), g = tube([{ y: y - w / 2, rx: r.rx + d + .006, rz: r.rz + d + .006, z: r.z }, { y: y + w / 2, rx: r.rx + d + .006, rz: r.rz + d + .006, z: r.z }], 22);
  addMesh(H, 'hips', g, M(H.K, c.kind || 'plastic', c.c || c, { rough: .5 }));
  addMesh(H, 'hips', new THREE.BoxGeometry(.04, .03, .008), M(H.K, 'metal', c.buckle || '#9a8a60'), [0, y, (r.z || 0) + r.rz + d + .012]);
}
// váy/chân váy: len 'ankle'|'calf'|'knee'|'floor'; flare; bustle (thế kỷ 19)
GARMENT.skirt = (H, L) => {
  const mat = clothMat(H, L.c, L), top = L.top ?? .06, bot = { floor: -.94, ankle: -.86, calf: -.7, knee: -.5, thigh: -.3 }[L.len || 'ankle'], hp = H.segs.pelvis.r[2];
  const w = (L.flare ?? .5), n = 26, rings = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8, y = lerp(top, bot, u), e = Math.pow(u, .7);
    const rx = lerp(.15, hp.rx + .035 + w * .22 * u, Math.min(1, u * 3.2)) + (u > .3 ? (u - .3) * w * .1 : 0), rz = lerp(.105, hp.rz + .04 + w * .2 * u, Math.min(1, u * 3.2));
    const bz = L.bustle ? Math.exp(-Math.pow((u - .22) / .16, 2)) * .1 : 0;
    rings.push({ y, rx: rx * (1 + e * .05), rz: rz + bz * .5, z: -bz * .6 }); }
  const m = addMesh(H, 'hips', tube(rings, n), mat); H.skirt = m; H.skirtRings = rings;
  if (L.hem) addMesh(H, 'hips', tube([{ ...rings[8], y: bot }, { ...rings[8], y: bot + .025, rx: rings[8].rx + .003, rz: rings[8].rz + .003 }], n), M(H.K, 'cloth', L.hem));
  return m;
};
// áo khoác dài / áo choàng: len 'thigh'|'knee'|'calf'; open (xẻ trước); belt; lapels; double (2 hàng khuy)
GARMENT.coat = (H, L) => {
  const mat = clothMat(H, L.c, L), d = L.d ?? .016;
  GARMENT.top(H, { ...L, d, s: L.s ?? .03, len: 'hip', collar: L.collar ?? 'lapel', open: L.vneck ?? ((L.collar ?? 'lapel') === 'lapel' ? 'v' : (L.open ? 'front' : null)), buttons: null });
  const bot = { hip: -.16, thigh: -.33, knee: -.5, calf: -.68, ankle: -.82 }[L.len || 'knee'], rings = [], sc = 1 + (L.s ?? .04), fl = (L.flare ?? .07) * .75 * clamp(-bot / .6, .3, 1.15);
  for (let i = 0; i <= 8; i++) { const u = i / 8, y = lerp(.02, bot, u), base = ringAt(H, 'pelvis', Math.max(y, -.07)), v = clamp((-.07 - y) / (-.07 - bot || 1));
    rings.push({ y, rx: base.rx * sc + d + .004 + v * fl, rz: base.rz * sc + d + .006 + v * fl * .9, z: (base.z || 0) * (1 - v) - .006 * v }); }
  const gap = L.open ? .32 : .05; const sk = addMesh(H, 'hips', tube(rings, 26, { arc: [gap, TAU - gap] }), mat.clone()); sk.material.side = THREE.DoubleSide; H.coatSkirt = sk;
  if (L.belt) belt(H, { c: L.belt, kind: 'cloth', buckle: '#6d624f' }, d, .07, .04);
  if (L.buttons !== false) buttons(H, { n: L.btnN || (L.double ? 3 : 4), double: L.double, c: L.btnC || '#1a1714', metal: L.btnMetal, top: (L.collar ?? 'lapel') === 'lapel' ? -.02 : .12, gap: .08 }, d);
  if (L.fur) { const fm = M(H.K, 'hair', L.fur); addMesh(H, 'neck', new THREE.TorusGeometry(.092, .036, 8, 22), fm, [0, -.015, -.012], [Math.PI / 2 + .25, 0, 0]); for (let i = 0; i < 16; i++) { const a = -2.6 + i * .35; addMesh(H, 'neck', new THREE.SphereGeometry(.017 + (i % 3) * .003, 6, 4), fm, [Math.sin(a) * .104, -.012 + (i % 2) * .012, Math.cos(a) * .1 - .014]); } }
  if (L.hood) { addMesh(H, 'chest', new THREE.SphereGeometry(.1, 16, 10), mat, [0, .17, -.125], [.25, 0, 0], [1.05, .78, .5]); addMesh(H, 'chest', new THREE.TorusGeometry(.095, .026, 8, 20, Math.PI * 1.15), mat, [0, .225, -.03], [Math.PI / 2 + .3, 0, Math.PI * 1.425]); }
};
// áo gilet / ghi lê (không tay)
GARMENT.vest = (H, L) => { GARMENT.top(H, { ...L, d: L.d ?? .013, sleeves: 'none', len: 'waist', collar: 'none', buttons: L.buttons ?? { n: 5, top: .1, gap: .045, c: L.btnC || '#2a2520' } }); };
// tạp dề
GARMENT.apron = (H, L) => {
  const hp = H.segs.pelvis.r[3], mat = M(H.K, 'cloth', L.c || '#ece8de', { side: THREE.DoubleSide });
  const bot = L.len === 'long' ? -.72 : -.45, rings = [];
  for (let i = 0; i <= 5; i++) { const u = i / 5, y = lerp(.07, bot, u);
    if (H.skirtRings) { const sr = H.skirtRings, a = sr[0].y, b = sr[sr.length - 1].y, t = clamp((y - a) / (b - a)) * (sr.length - 1), k = Math.min(sr.length - 2, Math.floor(t)), f = t - k;
      rings.push({ y, rx: lerp(sr[k].rx, sr[k + 1].rx, f) + .012, rz: lerp(sr[k].rz, sr[k + 1].rz, f) + .014, z: lerp(sr[k].z || 0, sr[k + 1].z || 0, f) }); }
    else rings.push({ y, rx: hp.rx + .03 + u * .12, rz: hp.rz + .035 + u * .1, z: 0 }); }
  addMesh(H, 'hips', tube(rings, 16, { arc: [-.95, .95] }), mat);
  if (L.bib) { const r = H.segs.chest.r; addMesh(H, 'chest', tube(inflate(clip(r, -.05, .1), .022), 16, { arc: [-.6, .6] }), mat); }
  addMesh(H, 'hips', new THREE.TorusGeometry(hp.rx + .03, .006, 4, 24), mat, [0, .07, 0], [Math.PI / 2, 0, 0], [1, (hp.rz + .03) / (hp.rx + .03), 1]);
};
// áo choàng vai (cape cảnh sát)
GARMENT.cape = (H, L) => {
  const mat = M(H.K, L.kind || 'cloth', L.c, { side: THREE.DoubleSide }), rings = [];
  const bot = L.len === 'knee' ? -.75 : -.45;
  const fl = L.flare ?? .0; rings.push({ y: .25, rx: .072, rz: .07, z: -.005 }, { y: .225, rx: .16, rz: .12, z: -.008 }, { y: .19, rx: .225, rz: .15, z: -.01 }, { y: .13, rx: .255, rz: .165, z: -.01 });
  for (let i = 1; i <= 4; i++) { const u = i / 4; rings.push({ y: lerp(.13, bot, u), rx: .255 + fl * u, rz: .165 + fl * .7 * u, z: -.01 }); }
  addMesh(H, 'chest', tube(rings, 26, { arc: [.08, TAU - .08] }), mat);
};
// cà vạt / nơ
GARMENT.tie = (H, L) => { const mat = M(H.K, 'cloth', L.c); const z = (H.segs.chest.r[2].z || 0) + H.segs.chest.r[2].rz + (L.d ?? .012);
  if (L.bow) { for (const sx of [1, -1]) addMesh(H, 'chest', new THREE.ConeGeometry(.018, .04, 4), mat, [sx * .018, .205, .088], [0, 0, sx * Math.PI / 2], [1, 1, .4]); return; }
  addMesh(H, 'chest', new THREE.BoxGeometry(L.thin ? .022 : .034, .26, .006), mat, [0, .07, z + .002], [-.12, 0, 0]);
  addMesh(H, 'chest', new THREE.BoxGeometry(.022, .022, .012), mat, [0, .2, .092], [-.4, 0, Math.PI / 4]); };
GARMENT.scarf = (H, L) => { const mat = M(H.K, 'cloth', L.c); addMesh(H, 'neck', new THREE.TorusGeometry(.068, .024, 8, 18), mat, [0, .0, .0], [Math.PI / 2 + .15, 0, 0]);
  if (L.tail !== false) addMesh(H, 'chest', new THREE.BoxGeometry(.07, .26, .02), mat, [.05, .09, .13], [-.15, 0, .15]);
  if (L.shawl) { const rr = inflate(clip(H.segs.chest.r, .02, .23), .03, .06); addMesh(H, 'chest', tube(rr, 22), mat); } };
GARMENT.socks = (H, L) => { const mat = clothMat(H, L.c, L); for (const k of ['L', 'R']) { segMesh(H, 'shin' + k, mat, { d: .005, y0: -.44, y1: L.high ? -.1 : -.3 });
  const g = tube(footRings(.006), 14, { cap: true }); g.rotateX(Math.PI / 2); addMesh(H, 'ankle' + k, g, mat); } };
// giày: 'shoe'|'boot'|'sneaker'|'felt'(ủng nỉ)|'heel'|'wellies'
GARMENT.shoes = (H, L) => {
  const type = L.type || 'shoe', mat = M(H.K, type === 'sneaker' || type === 'felt' ? 'cloth' : 'plastic', L.c || '#2a211b', { rough: type === 'shoe' ? .35 : .55 });
  const sole = M(H.K, 'plastic', L.sole || (type === 'sneaker' ? '#e8e4dc' : '#1a1714'), { rough: .8 });
  for (const k of ['L', 'R']) {
    const g = tube(footRings(.008, type === 'heel' ? .92 : 1.03, type === 'heel' ? .8 : 1), 16, { cap: true }); g.rotateX(Math.PI / 2); addMesh(H, 'ankle' + k, g, mat);
    const sg = new THREE.BoxGeometry(.09, .016, .27); addMesh(H, 'ankle' + k, sg, sole, [0, -.077, .065]);
    if (type === 'boot' || type === 'felt' || type === 'wellies' || type === 'ankle') segMesh(H, 'shin' + k, mat, { d: type === 'felt' ? .02 : .014, s: .06, y0: -.44, y1: type === 'ankle' ? -.3 : type === 'boot' ? -.12 : -.06 });
    if (type === 'heel') addMesh(H, 'ankle' + k, new THREE.BoxGeometry(.03, .04, .03), sole, [0, -.07, -.05]);
  }
};
// găng tay
GARMENT.gloves = (H, L) => { const mat = M(H.K, 'cloth', L.c || '#f2f0ea'); for (const k of ['L', 'R']) for (const p of ['palm', 'fing', 'thumb']) { const src = H.parts[p + k]; const m = src.clone(); m.material = mat; m.scale.multiplyScalar(1.12); src.parent.add(m); }
  if (L.cuff) for (const k of ['L', 'R']) segMesh(H, 'forearm' + k, mat, { d: .012, y0: -.26, y1: -.2 }); };
// kính: 'round'|'big'|'sun'|'wire'
GARMENT.glasses = (H, L) => {
  const sk = H.J.skull, fr = M(H.K, 'metal', L.c || (L.type === 'big' ? '#3a2b20' : '#2a2a2a'), { rough: .4 }), type = L.type || 'round';
  const r = type === 'big' ? .02 : .016, th = type === 'big' ? .0042 : .0028;
  for (const sx of [1, -1]) { const ring = addMeshTo(sk, new THREE.TorusGeometry(r, th, 5, 18), fr); ring.position.set(sx * .032, .068, .107); ring.scale.set(1, type === 'sun' ? .8 : .85, 1); ring.castShadow = false;
    if (type === 'sun') { const lens = addMeshTo(sk, new THREE.CircleGeometry(r, 18), M(H.K, 'dark', '#0b0c0e')); lens.position.set(sx * .032, .068, .1065); lens.scale.y = .8; }
    const tm = addMeshTo(sk, new THREE.BoxGeometry(.003, .003, .1), fr); tm.position.set(sx * (.032 + r), .07, .06); tm.rotation.y = sx * .08; }
  const br = addMeshTo(sk, new THREE.BoxGeometry(.034 - r, .003, .003), fr); br.position.set(0, .072, .109);
};
GARMENT.backpack = (H, L) => { const mat = M(H.K, 'cloth', L.c || '#5b5640'); const g = tube([{ y: -.2, rx: .13, rz: .06 }, { y: -.17, rx: .15, rz: .08 }, { y: .1, rx: .14, rz: .075 }, { y: .14, rx: .11, rz: .05 }], 16);
  addMesh(H, 'chest', g, mat, [0, .0, -.2]); for (const sx of [1, -1]) addMesh(H, 'chest', new THREE.BoxGeometry(.03, .3, .015), mat, [sx * .1, .05, .125], [-.15, 0, 0]);
  if (L.roll) addMesh(H, 'chest', new THREE.CylinderGeometry(.045, .045, .3, 12), M(H.K, 'cloth', L.roll), [0, .2, -.2], [0, 0, Math.PI / 2]); };
GARMENT.satchel = (H, L) => { const mat = M(H.K, 'plastic', L.c || '#5a3a26', { rough: .6 }); addMesh(H, 'hips', new THREE.BoxGeometry(.06, .22, .28), mat, [-.2, -.05, .02]);
  addMesh(H, 'chest', new THREE.TorusGeometry(.26, .008, 4, 30, Math.PI * 1.1), mat, [-.02, -.03, .0], [0, Math.PI / 2, 2.2]); };
GARMENT.badge = (H, L) => { const sx = L.side === 'R' ? -1 : 1; const rr = ringAt(H, 'chest', .06);
  addMesh(H, 'chest', new THREE.BoxGeometry(L.w || .045, L.h || .06, .004), M(H.K, L.kind || 'plastic', L.c || '#e8e6e0'), [sx * .075, L.y ?? .06, (rr.z || 0) + rr.rz + (L.d ?? .014) + .004], [-.12, 0, 0]);
  if (L.lanyard) for (const s2 of [1, -1]) addMesh(H, 'chest', new THREE.BoxGeometry(.006, .2, .003), M(H.K, 'cloth', L.lanyard), [s2 * .035 + sx * .04, .14, .118], [-.2, 0, s2 * -.2]); };
GARMENT.epaulettes = (H, L) => { for (const k of ['L', 'R']) addMesh(H, 'shoulder' + k, new THREE.BoxGeometry(.06, .01, .06), M(H.K, 'cloth', L.c), [(k === 'L' ? -1 : 1) * .015, .055, 0]); };
GARMENT.sash = (H, L) => { const rr = inflate(clip(H.segs.chest.r, -.05, .16), .03), m = addMesh(H, 'chest', tube([{ ...rr[0], y: -.02 }, { ...rr[0], y: .02 }], 22), M(H.K, L.kind || 'plastic', L.c)); m.rotation.z = .65; m.position.y = .06; m.scale.set(1.05, 1, 1.05); };
GARMENT.headscarf = (H, L) => { const mat = M(H.K, 'cloth', L.c, { side: THREE.DoubleSide }); const m = addMeshTo(H.J.skull, ellCap(0, .62 * Math.PI), mat);
  m.position.set(0, .07, -.008); m.scale.set(.094, .13, .114); m.rotation.x = -.2;
  const k = addMeshTo(H.J.skull, new THREE.ConeGeometry(.035, .06, 4), mat); k.position.set(0, -.07, .02); k.rotation.x = Math.PI; };
// khẩu trang vải (Nhật 1984)
GARMENT.mask = (H, L) => { const f = headAt(H, .012), mm = M(H.K, 'cloth', L.c || '#ecebe4', { side: THREE.DoubleSide });
  const m = addMeshTo(H.J.skull, new THREE.SphereGeometry(1, 22, 12, Math.PI / 2 - 1.25, 2.5, .62, 1.9), mm); m.position.set(0, .026, (f.z || 0)); m.scale.set(f.rx + .008, .058, f.rz + .032);
  for (const sx of [1, -1]) { const st = addMeshTo(H.J.skull, new THREE.TorusGeometry(.012, .0025, 4, 10, Math.PI), mm); st.position.set(sx * (f.rx + .004), .03, (f.z || 0) - .01); st.rotation.set(0, sx * Math.PI / 2, 0); } };
// mũ các loại
GARMENT.hat = (H, L) => hat(H, L.type, L.c, L);
export function hat(H, type, c, L = {}) {
  const sk = H.J.skull, K = H.K, mat = M(K, L.kind || (type === 'boater' ? 'wood' : 'cloth'), c || '#2a2520'), Y = .135;
  const g = new THREE.Group(); g.position.set(0, Y, .0); g.rotation.x = L.tilt ?? -.06; g.scale.setScalar(1.07); sk.add(g);
  const add = (geo, p, s, r, m = mat) => { const o = addMeshTo(g, geo, m); if (p) o.position.set(...p); if (s) o.scale.set(...s); if (r) o.rotation.set(...r); return o; };
  const band = c2 => M(K, 'cloth', c2 || '#141210');
  const crownR = [.088, .105];
  switch (type) {
    case 'fedora': add(tube([{ y: -.005, rx: .087, rz: .105 }, { y: .06, rx: .082, rz: .098 }, { y: .09, rx: .07, rz: .084 }, { y: .1, rx: .05, rz: .066 }, { y: .085, rx: .02, rz: .05 }, { y: .08, rx: .0, rz: .0 }], 20));
      add(new THREE.CylinderGeometry(1, 1, .006, 28), [0, -.002, -.005], [.17, 1, .19]); add(tube([{ y: .0, rx: .089, rz: .107 }, { y: .02, rx: .088, rz: .106 }], 20), null, null, null, band(L.band)); break;
    case 'homburg': case 'felt': add(tube([{ y: -.005, rx: .087, rz: .105 }, { y: .07, rx: .08, rz: .096 }, { y: .085, rx: .05, rz: .06 }, { y: .088, rx: 0, rz: 0 }], 20));
      add(new THREE.CylinderGeometry(1, 1, .006, 28), [0, -.002, -.005], [.135, 1, .15]); add(tube([{ y: .0, rx: .089, rz: .107 }, { y: .018, rx: .088, rz: .106 }], 20), null, null, null, band(L.band));
      if (type === 'felt') add(new THREE.ConeGeometry(.006, .07, 6), [.07, .05, -.04], null, [.3, 0, -.6], M(K, 'cloth', '#3c5a3a')); break;
    case 'bowler': add(new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 2), [0, 0, -.003], [.088, .1, .105]); add(new THREE.TorusGeometry(.115, .01, 6, 26), [0, .0, -.005], [1, 1.15, 1], [Math.PI / 2, 0, 0]);
      add(tube([{ y: .0, rx: .089, rz: .106 }, { y: .016, rx: .088, rz: .105 }], 20), null, null, null, band()); break;
    case 'tophat': add(tube([{ y: -.005, rx: .086, rz: .102 }, { y: .1, rx: .082, rz: .098 }, { y: .18, rx: .088, rz: .104 }, { y: .182, rx: 0, rz: 0 }], 22));
      add(new THREE.CylinderGeometry(1, 1, .006, 28), [0, -.002, -.003], [.145, 1, .16]); add(tube([{ y: .005, rx: .087, rz: .103 }, { y: .03, rx: .086, rz: .102 }], 20), null, null, null, band()); break;
    case 'flatcap': add(new THREE.SphereGeometry(1, 22, 10, 0, TAU, 0, Math.PI / 2), [0, -.01, .01], [.096, .05, .12], [.12, 0, 0]); add(new THREE.CylinderGeometry(.08, .085, .012, 20, 1, false, -1.2, 2.4), [0, -.012, .1], [1, 1, .6], [.2, 0, 0]); break;
    case 'cap': add(new THREE.SphereGeometry(1, 22, 10, 0, TAU, 0, Math.PI / 2), [0, -.02, 0], [.092, .088, .109]); add(new THREE.CylinderGeometry(1, 1, .01, 24, 1, false, -1.25, 2.5), [0, -.022, .02], [.095, 1, .175], [.16, 0, 0]); add(new THREE.SphereGeometry(.012, 8, 6), [0, .066, 0]); break;
    case 'beanie': add(new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI * .55), [0, -.012, -.008], [.09, .112, .106]); add(tube([{ y: -.032, rx: .092, rz: .108 }, { y: .0, rx: .092, rz: .108 }], 20), [0, .0, -.008]);
      if (L.pom) add(new THREE.SphereGeometry(.025, 10, 8), [0, .102, -.012]); break;
    case 'ushanka': { const fur = M(K, 'hair', L.fur || '#5a4636'); add(new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 2), [0, -.01, -.005], [.093, .1, .11]);
      add(tube([{ y: -.04, rx: .1, rz: .118 }, { y: .015, rx: .1, rz: .118 }], 22), [0, 0, -.005], null, null, fur);
      for (const sx of [1, -1]) add(new THREE.BoxGeometry(.03, .11, .085), [sx * .09, -.08, -.01], null, [0, 0, sx * .08], fur); add(new THREE.BoxGeometry(.15, .045, .03), [0, -.01, .105], null, [-.3, 0, 0], fur); break; }
    case 'kepi': add(tube([{ y: -.01, rx: .088, rz: .105 }, { y: .075, rx: .082, rz: .097 }, { y: .078, rx: 0, rz: 0 }], 20)); add(new THREE.CylinderGeometry(.07, .07, .006, 18, 1, false, -1.2, 2.4), [0, -.005, .09], [1, 1, .75], [.35, 0, 0], M(K, 'plastic', '#121212'));
      if (L.band) add(tube([{ y: .0, rx: .089, rz: .106 }, { y: .02, rx: .089, rz: .106 }], 20), null, null, null, band(L.band)); if (L.badge) add(new THREE.CircleGeometry(.012, 10), [0, .04, .101], null, null, M(K, 'metal', L.badge)); break;
    case 'peaked': case 'captain': case 'police': { const top = type === 'captain' ? .12 : .11; add(tube([{ y: -.01, rx: .088, rz: .105 }, { y: .04, rx: .09, rz: .107 }, { y: .07, rx: top, rz: top * 1.12 }, { y: .085, rx: top, rz: top * 1.12 }, { y: .088, rx: 0, rz: 0 }], 22));
      add(new THREE.CylinderGeometry(.075, .075, .006, 18, 1, false, -1.25, 2.5), [0, -.006, .095], [1, 1, .8], [.3, 0, 0], M(K, 'plastic', '#121212'));
      add(tube([{ y: -.005, rx: .09, rz: .107 }, { y: .025, rx: .09, rz: .107 }], 20), null, null, null, band(L.band || '#151515')); if (L.badge) add(new THREE.CircleGeometry(.013, 10), [0, .045, .11], null, [-.15, 0, 0], M(K, 'metal', L.badge)); break; }
    case 'custodian': add(tube([{ y: -.012, rx: .09, rz: .108 }, { y: .08, rx: .085, rz: .1 }, { y: .15, rx: .06, rz: .07 }, { y: .19, rx: .03, rz: .035 }, { y: .2, rx: 0, rz: 0 }], 22));
      add(new THREE.CylinderGeometry(1, 1, .006, 26), [0, -.01, 0], [.11, 1, .125]); add(new THREE.SphereGeometry(.009, 8, 6), [0, .205, 0], null, null, M(K, 'metal', '#8c8f94'));
      add(new THREE.CircleGeometry(.02, 6), [0, .07, .1], null, [-.25, 0, 0], M(K, 'metal', L.badge || '#9aa0a8')); break;
    case 'boater': add(tube([{ y: -.005, rx: .09, rz: .106 }, { y: .055, rx: .09, rz: .106 }, { y: .057, rx: 0, rz: 0 }], 22)); add(new THREE.CylinderGeometry(1, 1, .006, 28), [0, -.002, 0], [.15, 1, .165]);
      add(tube([{ y: .012, rx: .092, rz: .108 }, { y: .03, rx: .092, rz: .108 }], 20), null, null, null, band('#16161a')); break;
    case 'souwester': add(new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 2), [0, -.02, -.005], [.095, .1, .112]);
      add(new THREE.CylinderGeometry(.15, .17, .008, 26), [0, -.03, -.03], [1, 1, 1.15], [-.22, 0, 0]); break;
    case 'pillbox': add(new THREE.CylinderGeometry(.065, .065, .05, 22), [0, .02, -.02], [1, 1, 1.1], [-.25, 0, 0]); break;
    case 'bonnet': { const m2 = M(K, 'cloth', c, { side: THREE.DoubleSide }); add(new THREE.SphereGeometry(1, 22, 12, Math.PI - .55, Math.PI + 1.1, 0, Math.PI * .62), [0, -.05, -.005], [.112, .145, .125], [.32, 0, 0], m2);
      add(new THREE.TorusGeometry(.105, .016, 6, 22, Math.PI * 1.15), [0, -.075, .03], [1, 1.2, 1], [-.3, 0, -.075 * Math.PI], m2);
      add(new THREE.BoxGeometry(.012, .1, .004), [.06, -.18, .06], null, [0, 0, -.25], M(K, 'cloth', L.ribbon || '#3a2c2a')); add(new THREE.BoxGeometry(.012, .1, .004), [-.06, -.18, .06], null, [0, 0, .25], M(K, 'cloth', L.ribbon || '#3a2c2a')); break; }
    case 'hood': { const m2 = M(K, 'cloth', c, { side: THREE.DoubleSide }); add(new THREE.SphereGeometry(1, 22, 14, Math.PI * .5 + .45, Math.PI * 2 - .9, 0, Math.PI * .75), [0, -.07, -.01], [.12, .15, .13], null, m2);
      add(new THREE.TorusGeometry(.1, .018, 6, 24), [0, -.075, .045], [1, 1.32, 1], [-.12, 0, 0], L.fur ? M(K, 'hair', L.fur) : m2); break; }
  }
  return g;
}
export function dress(H, layers) { for (const L of layers) { const f = GARMENT[L.t]; if (!f) throw new Error('không có lớp trang phục ' + L.t); f(H, L); H.layers.push(L.t); } return H; }

// ------------------------------------------------------------------------------------------------ đạo cụ cầm tay đơn giản
let _beamTex = null;
function beamTex() { if (_beamTex) return _beamTex; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#777'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
  _beamTex = new THREE.CanvasTexture(c); return _beamTex; }
export function prop(K, type, o = {}) {
  const g = new THREE.Group(), add = (geo, mat, p, r, s) => { const m = addMeshTo(g, geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); return m; };
  const metal = M(K, 'metal', o.metal || '#6f6a60', { rough: .45 }), dark = M(K, 'plastic', '#1e1b18', { rough: .6 });
  switch (type) {
    case 'lantern': { add(new THREE.CylinderGeometry(.05, .06, .02, 14), metal, [0, -.16, 0]); add(new THREE.CylinderGeometry(.045, .045, .12, 14, 1, true), M(K, 'glass', '#fff4dd'), [0, -.09, 0]);
      add(new THREE.CylinderGeometry(.03, .052, .04, 14), metal, [0, -.015, 0]); add(new THREE.TorusGeometry(.045, .004, 4, 16, Math.PI), metal, [0, .02, 0]);
      for (const a of [0, 1, 2, 3]) add(new THREE.BoxGeometry(.005, .12, .005), metal, [Math.cos(a * 1.57) * .05, -.09, Math.sin(a * 1.57) * .05]);
      const fl = add(new THREE.SphereGeometry(.014, 8, 6), M(K, 'emissive', '#ffcf7a'), [0, -.1, 0], null, [1, 1.6, 1]); fl.castShadow = false;
      if (o.light !== false) { const L = new THREE.PointLight('#ffb35a', o.intensity ?? 1.6, 4, 1.6); L.position.set(0, -.1, 0); g.add(L); g.userData.light = L; } break; }
    case 'flashlight': { add(new THREE.CylinderGeometry(.016, .016, .16, 12), M(K, 'metal', o.c || '#3a3c40', { rough: .35 }), [0, 0, 0], [Math.PI / 2, 0, 0]); add(new THREE.CylinderGeometry(.026, .017, .05, 14), M(K, 'metal', o.c || '#3a3c40'), [0, 0, .1], [Math.PI / 2, 0, 0]);
      add(new THREE.CircleGeometry(.022, 14), M(K, 'emissive', '#fff6dc'), [0, 0, .1255]);
      if (o.light !== false) { const S = new THREE.SpotLight('#fff1d6', o.intensity ?? 18, 14, .32, .45, 1.4); S.position.set(0, 0, .12); S.target.position.set(0, 0, 2); g.add(S, S.target); S.castShadow = true; S.shadow.mapSize.set(512, 512); g.userData.light = S;
        const cone = add(new THREE.ConeGeometry(o.beamR ?? .42, 2.6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff2d8', transparent: true, opacity: o.beam ?? .045, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending, alphaMap: beamTex(), fog: false }), [0, 0, 1.42], [-Math.PI / 2, 0, 0]); cone.castShadow = false; } break; }
    case 'notebook': add(new THREE.BoxGeometry(.09, .13, .012), M(K, 'cloth', o.c || '#3a2c22'), [0, 0, 0]); add(new THREE.BoxGeometry(.085, .125, .013), M(K, 'paper', '#ece4d0'), [.003, 0, 0]); break;
    case 'pencil': add(new THREE.CylinderGeometry(.0035, .0035, .14, 6), M(K, 'wood', '#c8a040'), [0, 0, 0], [0, 0, 0]); break;
    case 'paper': add(new THREE.BoxGeometry(.21, .003, .297), M(K, 'paper', o.c || '#eee6d2'), [0, 0, 0]); break;
    case 'envelope': add(new THREE.BoxGeometry(.16, .003, .11), M(K, 'paper', o.c || '#d9c9a5'), [0, 0, 0]); break;
    case 'pole': add(new THREE.CylinderGeometry(.012, .012, o.len || 1.8, 8), M(K, 'wood', o.c || '#7a5a3a'), [0, 0, 0]); add(new THREE.ConeGeometry(.014, .06, 8), metal, [0, -(o.len || 1.8) / 2 - .03, 0], [Math.PI, 0, 0]); break;
    case 'trumpet': { const br = M(K, 'metal', '#c9a24a', { rough: .25 }); add(new THREE.CylinderGeometry(.008, .008, .3, 10), br, [0, 0, .05], [Math.PI / 2, 0, 0]); add(new THREE.CylinderGeometry(.008, .06, .12, 16, 1, true), br, [0, 0, .25], [Math.PI / 2, 0, 0]);
      add(new THREE.CylinderGeometry(.007, .007, .22, 10), br, [0, -.04, .04], [Math.PI / 2, 0, 0]); for (const z of [.0, .03, .06]) add(new THREE.CylinderGeometry(.007, .007, .05, 8), br, [0, -.02, z]); add(new THREE.CylinderGeometry(.009, .006, .03, 8), br, [0, 0, -.11], [Math.PI / 2, 0, 0]); break; }
    case 'basket': { const w = M(K, 'wood', o.c || '#a07c4a'); add(new THREE.CylinderGeometry(.16, .13, .16, 18, 1, true), M(K, 'wood', o.c || '#a07c4a', { side: THREE.DoubleSide }), [0, -.3, 0], null, [1, 1, .65]);
      add(new THREE.CylinderGeometry(.13, .13, .01, 18), w, [0, -.38, 0], null, [1, 1, .65]); add(new THREE.TorusGeometry(.14, .008, 4, 18, Math.PI), w, [0, -.21, 0]);
      add(new THREE.SphereGeometry(.05, 10, 8), M(K, 'foliage', '#6d8a3a'), [-.05, -.24, 0]); add(new THREE.BoxGeometry(.08, .1, .06), M(K, 'paper', '#c9b48a'), [.05, -.24, 0]); break; }
    case 'suitcase': { const lm = M(K, 'plastic', o.c || '#5a3c28', { rough: .55 }); add(new THREE.BoxGeometry(.16, .44, .6), lm, [0, -.28, 0]); add(new THREE.TorusGeometry(.05, .009, 6, 12, Math.PI), dark, [0, -.05, 0], [0, Math.PI / 2, 0]);
      for (const z of [-.2, .2]) add(new THREE.BoxGeometry(.165, .44, .03), M(K, 'plastic', '#3b2618'), [0, -.28, z]); for (const z of [-.12, .12]) add(new THREE.BoxGeometry(.02, .03, .03), metal, [.08, -.08, z]); break; }
    case 'bag': { add(new THREE.SphereGeometry(.13, 12, 10), M(K, 'plastic', o.c || '#e8e4da', { rough: .3, opacity: .9 }), [0, -.2, 0], null, [.8, 1.1, .5]); add(new THREE.TorusGeometry(.035, .006, 4, 10), M(K, 'plastic', o.c || '#e8e4da'), [0, -.04, 0], [0, Math.PI / 2, 0]); break; }
    case 'handbag': add(new THREE.BoxGeometry(.07, .16, .26), M(K, 'plastic', o.c || '#3d2a1f', { rough: .5 }), [0, -.14, 0]); add(new THREE.TorusGeometry(.06, .006, 4, 12, Math.PI), M(K, 'plastic', o.c || '#3d2a1f'), [0, -.06, 0], [0, Math.PI / 2, 0]); break;
    case 'pipette': add(new THREE.CylinderGeometry(.012, .015, .14, 10), M(K, 'plastic', '#e9ecef'), [0, .03, 0]); add(new THREE.CylinderGeometry(.006, .002, .08, 8), M(K, 'plastic', '#dfe7ef', { opacity: .7 }), [0, -.08, 0]);
      add(new THREE.CylinderGeometry(.006, .006, .03, 8), M(K, 'plastic', '#2f6fb0'), [0, .11, 0]); break;
    case 'brush': add(new THREE.CylinderGeometry(.005, .005, .2, 8), M(K, 'wood', '#5a3a22'), [0, .05, 0]); add(new THREE.ConeGeometry(.007, .035, 8), M(K, 'hair', '#141210'), [0, -.065, 0], [Math.PI, 0, 0]); break;
    case 'pen': add(new THREE.CylinderGeometry(.004, .004, .13, 8), M(K, 'plastic', o.c || '#151515'), [0, 0, 0]); break;
    case 'clipboard': add(new THREE.BoxGeometry(.23, .32, .006), M(K, 'wood', '#8a6a44'), [0, 0, 0]); add(new THREE.BoxGeometry(.21, .28, .004), M(K, 'paper', '#efe9dc'), [0, -.015, .005]); break;
    case 'folder': add(new THREE.BoxGeometry(.23, .31, .012), M(K, 'paper', o.c || '#c8a56e'), [0, 0, 0]); break;
    case 'photo': add(new THREE.BoxGeometry(.1, .075, .002), M(K, 'paper', '#d8d4cc'), [0, 0, 0]); break;
    case 'skipole': add(new THREE.CylinderGeometry(.008, .008, 1.25, 6), M(K, 'wood', '#6a4e32'), [0, 0, 0]); add(new THREE.TorusGeometry(.04, .004, 4, 12), dark, [0, -.52, 0], [Math.PI / 2, 0, 0]); break;
  }
  return g;
}
// gắn đạo cụ vào tay (hold point); offset/rot cục bộ
export function holdProp(root, side, obj, pos = [0, 0, 0], rot = [0, 0, 0]) { const J = root.userData.H.J['hold' + side]; obj.position.set(...pos); obj.rotation.set(...rot); J.add(obj); return obj; }

// ------------------------------------------------------------------------------------------------ preview helpers
// sàn + nền tối giản cho preview nhân vật/trang phục
export function stageFloor(K, { r = 8, c = '#26272a', ground = 'ground' } = {}) {
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48), K.mat(ground, c)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return f;
}
export function backdrop(K, { c = '#1b1d22', r = 7, h = 6 } = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true, Math.PI * .65, Math.PI * .7), new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.BackSide }));
  m.position.y = h / 2 - .01; m.receiveShadow = true; return m;
}
export function countTris(obj) { let t = 0; obj.traverse(o => { if (o.isMesh) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return Math.round(t); }
// giảm lưới cầu khi dựng nhóm đông người (LOD < 1)
export function lodSpheres(root, f = LOD) { if (f >= 1) return; const cache = new Map();
  root.traverse(m => { const g = m.geometry; if (!m.isMesh || !g || g.type !== 'SphereGeometry') return; const p = g.parameters; if (p.widthSegments <= 8) return;
    const w = Math.max(8, Math.round(p.widthSegments * f * 1.4)), h = Math.max(6, Math.round(p.heightSegments * f * 1.4)); if (w >= p.widthSegments) return;
    const key = [p.radius, w, h, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength].join(); if (!cache.has(key)) cache.set(key, new THREE.SphereGeometry(p.radius, w, h, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength)); m.geometry = cache.get(key); }); }
