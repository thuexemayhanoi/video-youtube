// Đạo cụ + khối dựng dùng chung (tách từ khung phim Lô 1–2)
import * as THREE from 'three';
import { clamp, lerp, fbm3 } from '../../engine/util.js';
export const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296;
// ———————— đạo cụ dùng chung ————————
export function props(S) {
  const { M, G, mk, group } = S;
  const P = {};
  P.bowl = () => { const g = group({ name: 'bowl' });
    mk(G.lathe([[0, 0], [.035, 0], [.075, .045], [.085, .07], [0, .07]], 20), M('ceramic', '#e9e2cf'), { parent: g });
    mk(G.torus(.082, .006, 6, 24), M('ceramic', '#3a5a8a'), { p: [0, .068, 0], r: [Math.PI / 2, 0, 0], parent: g, outline: false });
    mk(G.sphere(.07, 16, 10, { thetaLength: Math.PI / 2, uv: true }), M('ceramic', '#fbf8ee'), { p: [0, .06, 0], s: [1, .55, 1], parent: g, outline: false }); return g; };
  P.basket = (full = 0) => { const g = group({ name: 'basket' }); const wv = M('wood', '#b08a4a', { noTex: true });
    mk(G.lathe([[0, 0], [.1, 0], [.15, .06], [.17, .16], [.13, .24], [.12, .25], [0, .25]], 18), wv, { parent: g });
    mk(G.torus(.12, .012, 6, 20), M('wood', '#8a6a34', { noTex: true }), { p: [0, .25, 0], r: [Math.PI / 2, 0, 0], parent: g, outline: false });
    const fill = mk(G.sphere(.12, 12, 8), M('fruit', '#d8a07a'), { p: [0, .22, 0], s: [1, .35, 1], parent: g, outline: false }); fill.visible = !!full; g.userData.fill = fill; return g; };
  P.broom = () => { const g = group({ name: 'broom' }); mk(G.cyl(.012, .012, 1.15, 6), M('wood', '#a8844a', { noTex: true }), { p: [0, -.45, 0], parent: g });
    mk(G.cone(.1, .34, 8), M('thatch', '#c8a85a'), { p: [0, -1.12, 0], r: [Math.PI, 0, 0], s: [1, 1, .45], parent: g }); return g; };
  P.bucket = () => { const g = group({ name: 'bucket' }); mk(G.lathe([[0, 0], [.1, 0], [.12, .2], [0, .2]], 14), M('wood', '#8a6038', { noTex: true }), { parent: g });
    mk(G.torus(.1, .006, 4, 16, Math.PI), M('wood', '#5a4028', { noTex: true }), { p: [0, .2, 0], parent: g, outline: false }); return g; };
  P.shoe = () => { const g = group({ name: 'shoe' }); const red = M('cloth', '#c41e2a'), gold = M('gold', '#d8b04a');
    mk(G.sphere(.06, 14, 10), red, { s: [.55, .45, 1.5], p: [0, .03, 0], parent: g }); mk(G.cone(.025, .05, 8), red, { p: [0, .045, .09], r: [-1.1, 0, 0], parent: g });
    mk(G.torus(.035, .006, 6, 16), gold, { p: [0, .055, -.01], r: [Math.PI / 2, 0, 0], s: [1, 1.6, 1], parent: g, outline: false }); return g; };
  P.knife = () => { const g = group({ name: 'knife' }); mk(G.cyl(.014, .016, .14, 6), M('wood', '#5a3a20', { noTex: true }), { parent: g });
    mk(G.box(.05, .22, .01), M('stone', '#cfd2d4', { noTex: true }), { p: [.01, .17, 0], parent: g }); return g; };
  P.tray = () => { const g = group({ name: 'tray' }); mk(G.cyl(.12, .1, .025, 18), M('wood', '#7a2a1a', { noTex: true }), { parent: g });
    for (let i = 0; i < 5; i++) { const a = i * 1.25; mk(G.cone(.022, .07, 5), M('leaf', '#4a7a2a'), { p: [Math.cos(a) * .06, .04, Math.sin(a) * .06], r: [Math.PI / 2, a, 0], parent: g, outline: false }); } return g; };
  P.bag = () => { const g = group({ name: 'bag' }); mk(G.sphere(.15, 12, 10), M('cloth', '#8a7350'), { s: [1, 1.2, .7], parent: g });
    mk(G.torus(.12, .01, 4, 16), M('cloth', '#5a4a30'), { p: [0, .2, 0], parent: g, outline: false }); return g; };
  P.thi = () => { const g = group({ name: 'thi' }); mk(G.sphere(.075, 16, 12), M('fruit', '#f2b631'), { s: [1, .9, 1], parent: g });
    mk(G.cone(.03, .02, 4), M('leaf', '#4f7a2a'), { p: [0, .07, 0], parent: g, outline: false }); return g; };
  P.chung = (sc = 1) => { const g = group({ name: 'chung' }); const w = .16 * sc, h = .07 * sc;
    mk(G.box(w, h, w, { round: .12 }), M('leaf', '#3d7a2b'), { p: [0, h / 2, 0], parent: g }); const lat = M('wood', '#d8c890', { noTex: true });
    for (const o of [-.27, .27]) { mk(G.box(w * 1.03, h * 1.05, .006 * sc), lat, { p: [0, h / 2, o * w], parent: g, outline: false }); mk(G.box(.006 * sc, h * 1.05, w * 1.03), lat, { p: [o * w, h / 2, 0], parent: g, outline: false }); }
    return g; };
  P.day = (sc = 1) => { const g = group({ name: 'day' }); mk(G.sphere(.075 * sc, 18, 10), M('ceramic', '#f7f3ea'), { p: [0, .016 * sc, 0], s: [1, .32, 1], parent: g }); return g; };
  P.mam = (kind) => { const g = group({ name: 'mam_' + kind }); const tb = M('wood', '#5a2a1a', { noTex: true });
    mk(G.box(.75, .06, .5), tb, { p: [0, .34, 0], parent: g }); for (const [x, z] of [[-.32, -.2], [.32, -.2], [-.32, .2], [.32, .2]]) mk(G.box(.05, .32, .05), tb, { p: [x, .16, z], parent: g });
    const tray = group({ p: [0, .37, 0], parent: g }); mk(G.cyl(.3, .27, .03, 24), M('wood', '#8a2a1a', { noTex: true }), { p: [0, .015, 0], parent: tray });
    if (kind === 'lieu') { for (const [x, z] of [[-.09, -.08], [.09, -.08], [-.09, .09], [.09, .09]]) { const c = P.chung(.85); c.position.set(x - .05, .03, z); tray.add(c); }
      for (const [x, z] of [[.17, -.1], [.19, .08]]) { const d = P.day(.9); d.position.set(x, .035, z); tray.add(d); } }
    if (kind === 'ca') { mk(G.sphere(.09, 14, 10), M('fruit', '#9a4a22'), { p: [-.08, .08, 0], s: [1.3, .7, 1], parent: tray }); mk(G.sphere(.06, 12, 8), M('fruit', '#c86a2a'), { p: [.1, .07, .08], parent: tray });
      for (let i = 0; i < 6; i++) { const a = -.9 + i * .36; mk(G.capsule(.012, .22), M('feather', i % 2 ? '#2a6a8a' : '#2a8a5a'), { p: [.08 + Math.sin(a) * .1, .2, -.12 + Math.cos(a) * .02], r: [0, 0, a * .6], s: [2.2, 1, .4], parent: tray, outline: false }); }
      mk(G.sphere(.05, 12, 8), M('fruit', '#7a3a1a'), { p: [.14, .06, -.06], parent: tray }); }
    if (kind === 'hai') { for (let i = 0; i < 5; i++) { const a = i * 1.25; mk(G.sphere(.055, 12, 8), M('ceramic', ['#e88a6a', '#f2c8a8', '#d86a5a'][i % 3]), { p: [Math.cos(a) * .13, .05, Math.sin(a) * .11], s: [1.2, .5, 1], parent: tray }); }
      for (let i = 0; i < 7; i++) mk(G.sphere(.018, 10, 8), M('ceramic', '#f8f4ee'), { p: [-.05 + i * .018, .05, .02 + (i % 2) * .02], parent: tray, outline: false });
      mk(G.cone(.07, .14, 10), M('fruit', '#e8a07a'), { p: [0, .1, -.04], r: [0, 0, 1.2], parent: tray }); }
    return g; };
  P.melon = (sc = 1) => { const g = group({ name: 'melon' }); const r = .17 * sc;
    mk(G.sphere(r, 22, 16), M('fruit', '#2f6a24'), { p: [0, r * .82, 0], s: [1, .82, 1.18], parent: g });
    for (let i = 0; i < 8; i++) mk(G.sphere(r * 1.005, 16, 12, { phiStart: i / 8 * Math.PI * 2, phiLength: .16 }), M('fruit', '#163c14'), { p: [0, r * .82, 0], s: [1, .82, 1.18], r: [Math.PI / 2, 0, 0], parent: g, outline: false, cast: false });
    return g; };
  P.melonHalf = (sc = 1) => { const g = group({ name: 'melonHalf' }); const r = .17 * sc;
    mk(G.sphere(r, 22, 14, { thetaLength: Math.PI / 2 }), M('fruit', '#2f6a24'), { p: [0, 0, 0], s: [1, 1.18, .82], r: [-Math.PI / 2, 0, 0], parent: g });
    mk(G.cyl(r * .99, r * .99, .006, 24), M('fruit', '#f2f0d8'), { p: [0, .003, 0], s: [1, 1, 1.18], parent: g, outline: false });
    mk(G.cyl(r * .9, r * .9, .008, 24), M('fruit', '#e82a3a'), { p: [0, .006, 0], s: [1, 1, 1.18], parent: g, outline: false });
    for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = r * (.25 + .5 * ((i * 37 % 10) / 10)); mk(G.sphere(.008 * sc, 6, 4), M('pupil', '#140c08'), { p: [Math.cos(a) * rr, .012, Math.sin(a) * rr * 1.18], s: [1, .4, 1.6], parent: g, outline: false, cast: false }); }
    return g; };
  P.boat = () => { const g = group({ name: 'boat' }); const wd = M('wood', '#7a5434', { noTex: true });
    mk(G.lathe([[0, -.35], [.62, -.25], [.8, .05], [.82, .25], [0, .25]], 18), wd, { s: [1, 1, 3.1], parent: g });
    mk(G.box(1.4, .06, 4.2), M('wood', '#9a7448', { noTex: true }), { p: [0, .2, 0], parent: g });
    mk(G.cyl(.04, .05, 2.8, 6), wd, { p: [0, 1.6, 1.55], parent: g });
    mk(G.box(.03, 1.2, 1.0), M('cloth', '#d8c49a'), { p: [0, 2.2, 1.55], parent: g });
    mk(G.cyl(.03, .03, 1.8, 5), wd, { p: [.75, .4, -1.9], r: [.9, 0, .3], parent: g });
    return g; };
  P.cloth = () => { const g = group({ name: 'cloth' }); mk(G.box(.7, .5, .01), M('cloth', '#e8c84a'), { parent: g }); return g; };
  P.fish = (sc = 1) => {   // cá bống (giống bản thử)
    const fish = group({ name: 'bong' }); const body = group({ parent: fish });
    const fm = M('feather', '#c8903c'), bm = M('feather', '#f0d9a0'), fn = M('feather', '#a8682a');
    mk(G.sphere(.06, 20, 14), fm, { s: [1, .82, 2.1], parent: body }); mk(G.sphere(.052, 16, 12), bm, { p: [0, -.018, .01], s: [.9, .55, 1.9], parent: body, outline: false });
    mk(G.sphere(.058, 18, 12), fm, { p: [0, .004, .1], s: [1.05, .9, .9], parent: body }); mk(G.cone(.045, .08, 3), fn, { p: [0, .065, -.01], s: [.25, 1, 1.6], r: [-.3, 0, 0], parent: body });
    for (const sx of [-1, 1]) { const e = group({ p: [sx * .04, .028, .135], parent: body });
      mk(G.sphere(.018, 12, 10), M('eye', '#fbf8f2'), { parent: e, outline: false }); mk(G.sphere(.01, 10, 8), M('pupil', '#120c08'), { p: [sx * .006, 0, .011], parent: e, outline: false });
      mk(G.cone(.02, .05, 3), fn, { p: [sx * .055, -.02, .05], r: [0, 0, sx * 1.2], s: [.3, 1, 1], parent: body }); }
    const tail = group({ p: [0, 0, -.12], parent: body }); mk(G.cone(.07, .12, 4), fn, { p: [0, 0, -.05], r: [-Math.PI / 2, 0, 0], s: [.22, 1, 1], parent: tail });
    fish.scale.setScalar(sc); fish.userData.tail = tail; fish.userData.body = body; return fish; };
  P.brush = () => { const g = group({ name: 'brush' }); mk(G.cyl(.006, .007, .2, 6), M('wood', '#c8a86a', { noTex: true }), { p: [0, .06, 0], parent: g, outline: false });
    mk(G.cone(.009, .035, 8), M('hair', '#141010'), { p: [0, -.055, 0], r: [Math.PI, 0, 0], parent: g, outline: false }); return g; };
  P.ruler = () => { const g = group({ name: 'ruler' }); mk(G.box(.028, .42, .01), M('wood', '#6a3a1a', { noTex: true }), { p: [0, .16, 0], parent: g }); return g; };
  P.staff = () => { const g = group({ name: 'staff' }); mk(G.cyl(.016, .016, 1.6, 7), M('wood', '#7a2a1a', { noTex: true }), { p: [0, .25, 0], parent: g });
    for (const y of [.95, -.45]) mk(G.cyl(.019, .019, .1, 7), M('cloth', '#141010'), { p: [0, y, 0], parent: g, outline: false }); return g; };
  P.ba = () => { const g = group({ name: 'ba' }); mk(G.sphere(.022, 8, 6), M('fruit', '#8a2a1a'), { s: [1.3, .6, 1], parent: g, outline: false }); return g; };
  P.bo = () => { const g = group({ name: 'bo' }); const wv = M('wood', '#b8924a', { noTex: true });   // cái bồ đựng thóc
    mk(G.lathe([[0, 0], [.26, 0], [.33, .12], [.36, .42], [.33, .66], [.3, .7], [0, .7]], 22), wv, { parent: g });
    mk(G.torus(.3, .02, 6, 26), M('wood', '#8a6a34', { noTex: true }), { p: [0, .7, 0], r: [Math.PI / 2, 0, 0], parent: g, outline: false });
    for (let i = 0; i < 4; i++) mk(G.torus(.345, .007, 4, 26), M('wood', '#9a7438', { noTex: true }), { p: [0, .15 + i * .15, 0], r: [Math.PI / 2, 0, 0], parent: g, outline: false });
    mk(G.sphere(.29, 16, 8, { thetaLength: Math.PI / 2 }), M('fruit', '#d8b45a'), { p: [0, .64, 0], s: [1, .25, 1], parent: g, outline: false }); return g; };
  P.axe = () => { const g = group({ name: 'axe' }); mk(G.cyl(.016, .02, .75, 7), M('wood', '#8a6038', { noTex: true }), { p: [0, .2, 0], parent: g });
    const hd = group({ p: [0, .55, 0], parent: g }); mk(G.box(.05, .1, .04), M('stone', '#5a5a5e', { noTex: true }), { p: [0, 0, 0], parent: hd });
    mk(G.cyl(.09, .09, .014, 12, 1, false, -.9, 1.8), M('stone', '#7a8088', { noTex: true }), { p: [0, 0, .06], r: [Math.PI / 2, 0, 0], parent: hd }); return g; };
  P.bow = () => { const g = group({ name: 'bow' }); mk(G.torus(.42, .014, 6, 30, Math.PI * .8), M('gold', '#e0b040'), { r: [0, 0, Math.PI * .6], parent: g });
    const a0 = Math.PI * .6, a1 = Math.PI * 1.4; const p0 = [Math.cos(a0) * .42, Math.sin(a0) * .42], p1 = [Math.cos(a1) * .42, Math.sin(a1) * .42];
    mk(G.cyl(.003, .003, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 4), M('cloth', '#f0e8d0'), { p: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0], parent: g, outline: false }); return g; };
  P.arrow = () => { const g = group({ name: 'arrow' }); mk(G.cyl(.008, .008, .7, 5), M('gold', '#e8c050'), { r: [Math.PI / 2, 0, 0], parent: g, outline: false });
    mk(G.cone(.022, .08, 6), M('gold', '#f2d870'), { p: [0, 0, .38], r: [Math.PI / 2, 0, 0], parent: g, outline: false });
    for (const r of [0, 2.1, 4.2]) mk(G.box(.002, .05, .1), M('feather', '#d83a2a'), { p: [0, 0, -.32], r: [0, 0, r], parent: g, outline: false }); return g; };
  P.dan = () => { const g = group({ name: 'dan' }); const wd = M('wood', '#9a4a22', { noTex: true });   // đàn nguyệt
    mk(G.cyl(.17, .17, .05, 26), wd, { r: [Math.PI / 2, 0, 0], parent: g }); mk(G.cyl(.15, .15, .052, 24), M('wood', '#c8884a', { noTex: true }), { r: [Math.PI / 2, 0, 0], p: [0, 0, .002], parent: g, outline: false });
    mk(G.box(.04, .62, .025), wd, { p: [0, .45, 0], parent: g }); mk(G.box(.07, .12, .03), wd, { p: [0, .8, -.01], parent: g });
    for (const x of [-.008, .008]) mk(G.cyl(.0015, .0015, .9, 3), M('ceramic', '#f0ead8'), { p: [x, .35, .03], parent: g, outline: false }); return g; };
  P.pot = () => { const g = group({ name: 'pot' }); mk(G.lathe([[0, 0], [.09, .01], [.12, .07], [.1, .13], [.08, .14], [0, .14]], 18), M('ceramic', '#6a4a32'), { parent: g });
    mk(G.sphere(.085, 14, 8, { thetaLength: Math.PI / 2 }), M('ceramic', '#f6f2e6'), { p: [0, .13, 0], s: [1, .55, 1], parent: g, outline: false }); return g; };
  P.wood = () => { const g = group({ name: 'woodBundle' }); for (let i = 0; i < 7; i++) mk(G.cyl(.03, .03, 1.0, 6), M('bark', '#7a5a3a'), { p: [(i % 3 - 1) * .06, Math.floor(i / 3) * .05, 0], r: [0, 0, Math.PI / 2], parent: g });
    mk(G.torus(.11, .01, 4, 12), M('cloth', '#b89a60'), { r: [0, Math.PI / 2, 0], parent: g, outline: false }); return g; };
  P.snakeHead = () => { const g = group({ name: 'snakeHead' }); mk(G.sphere(.075 * 3.2, 18, 12), M('skin', '#3a4a2a'), { s: [1, .7, 1.35], parent: g });
    for (const sx of [-1, 1]) { mk(G.sphere(.045, 10, 8), M('eye', '#d8402a'), { p: [sx * .14, .07, .17], parent: g, outline: false }); }
    mk(G.sphere(.06 * 3.2, 12, 8), M('skin', '#8a7a4a'), { s: [1, .35, 1.3], p: [0, -.06, .08], parent: g }); return g; };
  return P;
}

// bảng chữ Hán (hoành phi, câu đối) vẽ bằng canvas
export function textBoard(S, txt, w, h, vertical, bg = '#7a1a12', fg = '#e8c060') {
  const c = document.createElement('canvas'); c.width = vertical ? 96 : 96 * txt.length; c.height = vertical ? 96 * txt.length : 96; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(5, 5, c.width - 10, c.height - 10);
  g.fillStyle = fg; g.font = "bold 70px 'NotoSerifCJK','Noto Serif CJK SC','Noto Sans CJK SC',serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...txt].forEach((ch, i) => g.fillText(ch, vertical ? 48 : 48 + i * 96, vertical ? 48 + i * 96 : 50));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return S.mk(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }), { outline: false, cast: false });
}
function paperTex(stage) {   // giấy viết chữ Nhân 人: 0 trắng, 1 nét phẩy, 2 đủ hai nét
  const c = document.createElement('canvas'); c.width = 128; c.height = 176; const g = c.getContext('2d');
  g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 128, 176); g.strokeStyle = '#d8c8a8'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 176); g.stroke(); }
  g.strokeStyle = '#141010'; g.lineCap = 'round';
  if (stage >= 1) { g.lineWidth = 11; g.beginPath(); g.moveTo(66, 30); g.quadraticCurveTo(62, 100, 26, 146); g.stroke(); }
  if (stage >= 2) { g.lineWidth = 12; g.beginPath(); g.moveTo(64, 84); g.quadraticCurveTo(84, 124, 108, 146); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ———————— mặt đất tự do (ao, hội, vườn, quán) ————————
export function ground(S, { size = 200, seg = 120, h, col }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), C = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, h(x, z)); C.set(col(x, z)); c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return S.mk(g, S.M('ground', '#ffffff', { vertexColors: true, rep: 6 }), { cast: false, outline: false });
}
export const far = (x, z, r0 = 34) => { const r = Math.hypot(x, z); const k = clamp((r - r0) / 40); return (fbm3(x * .018, 0, z * .018, 3) - .4) * 10 * k * k + Math.max(0, r - 75) * .07; };
export function water(S, w, d, y, col = '#3f7f8a') { return S.mk(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2), S.M('water', col), { p: [0, y, 0], cast: false, outline: false }); }
export function mixc(a, b, k) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString(); }

export function arecaPalm(S, p, hgt = 4.2) {   // cây cau: thân mảnh đốt trắng, tán lá xòe
  const { M, G, mk, group } = S; const g = group({ p: [p[0], 0, p[1]] });
  const trunk = group({ parent: g });
  mk(G.cyl(.075, .1, hgt, 10), M('bark', '#9a9486'), { p: [0, hgt / 2, 0], parent: trunk });
  for (let i = 1; i < 12; i++) mk(G.torus(.085, .008, 4, 14), M('bark', '#c8c2b4'), { p: [0, i * hgt / 12, 0], r: [Math.PI / 2, 0, 0], parent: trunk, outline: false });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, fr = group({ p: [0, hgt, 0], r: [0, a, 0], parent: trunk });
    mk(G.cone(.16, 1.4, 4), M('leaf', i % 2 ? '#4f8a32' : '#5f9a3a'), { p: [0, .25, .6], r: [1.1 + (i % 3) * .15, 0, 0], s: [1.6, 1, .15], parent: fr }); }
  for (let i = 0; i < 6; i++) mk(G.sphere(.045, 8, 6), M('fruit', '#6a9a2a'), { p: [.12 * Math.cos(i), hgt - .25 - (i % 3) * .06, .12 * Math.sin(i)], parent: trunk, outline: false });
  return { group: g, trunk, h: hgt };
}
export function flagPole(S, p, col) { const { M, G, mk, group } = S; const g = group({ p: [p[0], 0, p[1]] });
  mk(G.cyl(.03, .04, 4.2, 6), M('wood', '#8a2a1a', { noTex: true }), { p: [0, 2.1, 0], parent: g });
  const f = group({ p: [0, 3.9, 0], parent: g }); mk(G.box(.03, .9, 1.2), M('cloth', col), { p: [0, -.35, .6], parent: f }); return { group: g, flag: f }; }
export function pavilion(S, p, ry, w = 6, d = 4, col = '#8e1e14') { const { M, G, mk, group } = S; const g = group({ p: [p[0], 0, p[1]], r: [0, ry, 0] });
  mk(G.box(w + .6, .35, d + .6, { round: .05 }), M('stone', '#a8a090'), { p: [0, .17, 0], parent: g });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(G.cyl(.13, .14, 2.6, 10), M('wood', col, { noTex: true }), { p: [sx * w / 2, 1.65, sz * d / 2], parent: g });
  for (const sz of [-1, 1]) mk(G.box(w + 1.6, .12, d / 2 + 1.2), M('thatch', '#5a3a2a'), { p: [0, 3.35, sz * (d / 4 + .3)], r: [sz * -.42, 0, 0], parent: g });
  mk(G.box(w + 1.2, .22, .3), M('ceramic', '#3a2a22'), { p: [0, 3.75, 0], parent: g });
  for (const sx of [-1, 1]) mk(G.cone(.12, .5, 6), M('ceramic', '#3a2a22'), { p: [sx * (w / 2 + .75), 3.9, 0], r: [0, 0, sx * -.9], parent: g });
  return { group: g }; }
export function stoneWall(S, x0, x1, z, h = 2.2) { const { M, G, mk, group } = S; const g = group({});
  mk(G.box(x1 - x0, h, .5), M('mud', '#c9b896', { rep: .4 }), { p: [(x0 + x1) / 2, h / 2, z], parent: g });
  mk(G.box(x1 - x0 + .6, .2, 1.0), M('ceramic', '#6a3a2a'), { p: [(x0 + x1) / 2, h + .08, z], parent: g }); return g; }

// ———————— nội thất (phòng Tấm, nhà bà cụ) ————————
export function room(S, o) {
  const { M, G, mk, group } = S; const g = group({ name: o.name });
  const W = 6, D = 5, H = 2.8;
  mk(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), M('mud', '#8a6a48', { rep: .8 }), { cast: false, outline: false, parent: g });
  const wallM = M('mud', o.wall || '#b89a72', { rep: .5 });
  mk(G.box(W, H, .2), wallM, { p: [0, H / 2, -D / 2], parent: g, outline: false });
  mk(G.box(.2, H, D), wallM, { p: [-W / 2, H / 2, 0], parent: g, outline: false });
  mk(G.box(.2, H, D), wallM, { p: [W / 2, H / 2, 0], parent: g, outline: false });
  mk(G.box(W * .62, H, .2), wallM, { p: [-W * .19, H / 2, D / 2], parent: g, outline: false });
  mk(G.box(W * .18, H, .2), wallM, { p: [W * .41, H / 2, D / 2], parent: g, outline: false });
  mk(G.box(W * .2, H * .3, .2), wallM, { p: [W * .22, H * .85, D / 2], parent: g, outline: false });
  mk(G.box(1.6, H, .05), M('emissive', o.night ? '#1c2a48' : '#f2ead2'), { p: [W * .22, H / 2, D / 2 + .5], parent: g, outline: false, cast: false });
  for (let i = 0; i < 5; i++) mk(G.cyl(.06, .06, D + .4, 6), M('wood', '#5a3a22', { noTex: true }), { p: [-W / 2 + .6 + i * 1.2, H - .1, 0], r: [Math.PI / 2, 0, 0], parent: g, outline: false });
  mk(G.box(W, .1, D), M('thatch', '#7a6040'), { p: [0, H + .05, 0], parent: g, outline: false, cast: false });
  // cửa sổ song tre
  const win = group({ p: [-W / 2 + .11, 1.5, -.4], parent: g });
  mk(G.box(.05, .9, 1.1), M('emissive', o.night ? '#28406a' : '#e8f0f0'), { parent: win, outline: false });
  for (let i = 0; i < 6; i++) mk(G.cyl(.02, .02, .9, 5), M('wood', '#6a4a2a', { noTex: true }), { p: [.03, 0, -.45 + i * .18], parent: win, outline: false });
  return { g, W, D, H };
}

