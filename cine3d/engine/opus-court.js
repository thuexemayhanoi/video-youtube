// Ported from cine3d-opus3d @ bfde1b048ee81c57ff95ad6377adb84b4f2aa3a0. Original geometry retained.
// Bối cảnh: gian giữa nhà Trạng (nhà gỗ lim ba gian, thời Lê Trung Hưng) — cột lim chân tảng đá, xà, hoành phi, câu đối,
// sập gụ, bình phong sơn son thếp vàng, mâm cơm (cơm, rau muống, lọ tương "大風"), đèn lồng, đỉnh trầm, hiên mở ra sân gạch.
// Trả về { root, key[], lanterns[], smoke(t), mam, riceBowl, handBowl, chopsticks, chopsTray, grains[], jar, label, sky, yard } — key[] là vật giữ màu (look hamlet/inkwash).
// Tùy chọn: makeSet(S, { skyCol, railGap }).
import * as THREE from 'three';
import { texMat } from './opus-adult.js';

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const CJK = "'Noto Serif CJK TC','Noto Serif CJK SC','Noto Serif CJK JP',serif";

// chữ Hán thếp vàng / mực trên nền sơn
function boardTex(text, { w = 1024, h = 300, bg = '#1a0f0a', fg = '#d9ad4a', vertical = false, border = '#8a6a2a' } = {}) {
  return tex(canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const r = rnd(5); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(255,220,160,${r() * .025})`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 1); }
    g.strokeStyle = border; g.lineWidth = Math.min(w, h) * .03; g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ch = [...text];
    if (!vertical) { const fs = Math.min(h * .62, w / ch.length * .78); g.font = `700 ${fs}px ${CJK}`; ch.forEach((c, i) => g.fillText(c, w * (i + .5) / ch.length, h * .53)); }
    else { const fs = Math.min(w * .62, h / ch.length * .78); g.font = `700 ${fs}px ${CJK}`; ch.forEach((c, i) => g.fillText(c, w / 2, h * (i + .5) / ch.length + fs * .03)); }
  }));
}
// gạch Bát Tràng (đất nung vuông)
function tileTex() {
  return tex(canvas(1024, 1024, (g, w, h) => {
    const r = rnd(9), n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = r(); g.fillStyle = `rgb(${150 + v * 30},${82 + v * 20},${54 + v * 14})`; g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${r() > .5 ? '60,30,20' : '230,170,120'},${r() * .08})`; g.beginPath(); g.arc(i * s + r() * s, j * s + r() * s, 1 + r() * 7, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(40,24,16,.55)'; g.lineWidth = 5; g.strokeRect(i * s + 2, j * s + 2, s - 4, s - 4);
    }
  }), [3, 3]);
}
// vân gỗ lim / gụ
function woodTex(base = '#4a2618', seed = 2) {
  return tex(canvas(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rnd(seed);
    for (let i = 0; i < 160; i++) { const y = r() * h, a = .04 + r() * .1; g.strokeStyle = r() > .5 ? `rgba(20,8,4,${a})` : `rgba(160,90,50,${a * .7})`; g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i) * 4 + (r() - .5) * 2); g.stroke(); }
  }), [1, 2]);
}
// bình phong: sơn mài đen-son, cảnh tùng hạc vàng
function screenTex(seed) {
  return tex(canvas(512, 1024, (g, w, h) => {
    g.fillStyle = '#2a0b07'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(120,30,18,.5)'); gr.addColorStop(1, 'rgba(10,4,3,.6)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rnd(seed); g.strokeStyle = '#c99a3a'; g.fillStyle = '#c99a3a'; g.lineCap = 'round';
    // núi
    g.globalAlpha = .75; g.beginPath(); g.moveTo(0, h * .78); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (.7 - .12 * Math.sin(x / w * 3 + seed) - .05 * r())); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.globalAlpha = 1; g.lineWidth = 9; g.beginPath(); g.moveTo(w * .3, h * .95); g.bezierCurveTo(w * .35, h * .7, w * .2, h * .5, w * .4, h * .3); g.stroke();   // thân tùng
    for (let i = 0; i < 7; i++) { const y = h * (.3 + i * .07), x = w * (.38 - i * .02); g.beginPath(); g.ellipse(x + (i % 2 ? 60 : -40), y, 70, 16, (r() - .5) * .3, 0, 7); g.fill(); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(w * .62, h * .26); g.quadraticCurveTo(w * .7, h * .18, w * .78, h * .22); g.stroke();       // hạc bay
    g.beginPath(); g.moveTo(w * .7, h * .21); g.lineTo(w * .62, h * .12); g.moveTo(w * .7, h * .21); g.lineTo(w * .82, h * .13); g.stroke();
    g.strokeStyle = '#8a6a2a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  }));
}
// nhãn hồng điều "大風" (dán quanh thân lọ)
function labelTex() {
  return tex(canvas(512, 256, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h);
    g.fillStyle = '#c4231c'; g.fillRect(0, h * .04, w, h * .92);
    const r = rnd(4); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,200,170,${r() * .12})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = '#140a06'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${h * .36}px ${CJK}`; g.save(); g.scale(.72, 1); g.translate(w * .5 / .72 - w * .5, 0);
    g.fillText('大', w / 2, h * .3); g.fillText('風', w / 2, h * .72); g.restore();
  }));
}

export function makeSet(S, o = {}) {
  const { mk, group, M, G, scene } = S;
  const root = group({ name: 'set' }); scene.add(root);
  const key = [];
  const lim = texMat(S, woodTex('#4a2014', 2), { rough: .55, clearcoat: .35, sheen: 0 });
  const gu = texMat(S, woodTex('#3a1a10', 5), { rough: .35, clearcoat: .7, sheen: 0 });
  const plank = texMat(S, woodTex('#5a3420', 8), { rough: .7, sheen: 0 });
  const son = M('ceramic', '#8e1e14'), gold = M('gold', '#c9a24a'), stone = M('stone', '#8f8a80');
  // nền gạch
  const floor = mk(new THREE.PlaneGeometry(9, 8), texMat(S, tileTex(), { rough: .62, sheen: 0, clearcoat: .15 }), { r: [-Math.PI / 2, 0, 0], p: [0, 0, .7], cast: false, outline: false, parent: root });
  floor.material.map.repeat.set(4.5, 4);
  // cột lim + chân tảng
  const cols = [[-2, -1.7], [2, -1.7], [-2, 1.5], [2, 1.5], [3.6, -1.7], [3.6, 1.5], [-3.8, -1.7], [-3.8, 1.5]];
  for (const [x, z] of cols) {
    mk(G.cyl(.15, .17, 3.9, 28), lim, { p: [x, 1.95, z], parent: root });
    mk(G.cyl(.25, .27, .14, 24), stone, { p: [x, .07, z], parent: root });
  }
  // xà, kèo, trần
  for (const z of [-1.7, 1.5]) mk(G.box(8.6, .3, .26), lim, { p: [-.1, 3.75, z], parent: root });
  for (const x of [-3.8, -2, 2, 3.6]) mk(G.box(.24, .3, 3.6), lim, { p: [x, 3.8, -.1], parent: root });
  mk(G.box(9.2, .08, 8), plank, { p: [0, 4.0, .4], parent: root, cast: false });
  for (let i = 0; i < 16; i++) mk(G.box(.09, .1, 8), lim, { p: [-4 + i * .55, 3.93, .4], parent: root, cast: false, outline: false });
  // vách sau: cửa bức bàn (pa-nô + song gỗ phía trên)
  const back = group({ p: [0, 0, -2.6], parent: root });
  mk(G.box(8.6, 3.9, .08), plank, { p: [-.1, 1.95, -.06], parent: back });
  for (let i = 0; i < 8; i++) { const x = -3.7 + i * 1.04;
    mk(G.box(.94, 1.2, .05), lim, { p: [x + .47, .75, .02], parent: back });
    for (let k = 0; k < 7; k++) mk(G.box(.03, 1.3, .05), lim, { p: [x + .1 + k * .125, 2.3, .03], parent: back, outline: false });
    mk(G.box(.94, .06, .06), lim, { p: [x + .47, 1.62, .04], parent: back, outline: false }); mk(G.box(.94, .06, .06), lim, { p: [x + .47, 2.98, .04], parent: back, outline: false }); }
  // vách trái + vách trước (máy quay ở trong nhà)
  mk(G.box(.08, 3.9, 8), plank, { p: [-4.2, 1.95, .5], parent: root });
  mk(G.box(8.6, 3.9, .08), plank, { p: [-.1, 1.95, 4.6], parent: root });
  // hiên phải mở ra sân: lan can thấp + sân gạch + tường bao mái ngói + cây thế
  const yard = group({ name: 'yard', parent: root });
  // lan can hiên phải; o.railGap = chừa lối vào ở z ∈ [0.55, 1.45] (nhân vật đi từ sân vào nhà)
  for (const z of o.railGap ? [-1.1, .1] : [-1.1, .2, 1.0]) mk(G.box(.08, .45, .9), lim, { p: [3.6, .3, z], parent: yard });
  if (o.railGap) mk(G.box(.12, .08, 2.2), lim, { p: [3.6, .55, -.6], parent: yard });
  else mk(G.box(.12, .08, 3.2), lim, { p: [3.6, .55, -.1], parent: yard });
  mk(new THREE.PlaneGeometry(20, 14), M('stone', '#9a8f80', { rep: 3 }), { r: [-Math.PI / 2, 0, 0], p: [13, -.02, .3], cast: false, outline: false, parent: yard });
  mk(G.box(.5, 2.3, 14), M('mud', '#b9ab95', { rep: .5 }), { p: [11, 1.15, .3], parent: yard, cast: false });
  const roofM = M('ceramic', '#5e4a3c');
  mk(G.box(1.4, .14, 14.4), roofM, { p: [11, 2.36, .3], r: [0, 0, .0], parent: yard, cast: false });
  for (let i = 0; i < 40; i++) mk(G.cyl(.05, .05, 1.4, 8), roofM, { p: [11, 2.45, -6.6 + i * .35], r: [0, 0, Math.PI / 2], parent: yard, outline: false, cast: false });
  // cây thế trong chậu
  const pot = group({ p: [7.2, 0, -1.6], parent: yard });
  mk(G.cyl(.55, .4, .7, 24), M('ceramic', '#3c5a66'), { p: [0, .35, 0], parent: pot });
  mk(G.capsule(.09, 1.1), M('bark', '#5a4232'), { p: [.1, 1.25, 0], r: [0, 0, -.35], parent: pot });
  for (const [x, y, z, s] of [[.5, 1.95, 0, .55], [-.25, 1.6, .2, .45], [.15, 2.25, -.15, .4], [.7, 1.55, .3, .35]]) mk(G.sphere(s, 18, 12), M('leaf', '#2f4a2a'), { p: [x, y, z], s: [1.4, .55, 1.1], parent: pot });
  // nền ngoài trời (bầu trời nhìn qua hiên)
  const sky = mk(new THREE.PlaneGeometry(60, 26), M('emissive', o.skyCol || '#cfd6d4', { fog: false }), { p: [20, 8, 0], r: [0, -Math.PI / 2, 0], cast: false, recv: false, outline: false, parent: root });
  // hoành phi + câu đối
  mk(new THREE.PlaneGeometry(2.4, .66), texMat(S, boardTex('狀元第', { w: 1024, h: 280 }), { rough: .35, clearcoat: .8, sheen: 0 }), { p: [0, 3.15, -2.5], parent: root, outline: false, cast: false });
  mk(G.box(2.5, .76, .06), son, { p: [0, 3.15, -2.54], parent: root });
  const dui = [['文章華國', -1], ['詩禮傳家', 1]];
  for (const [t, sx] of dui) {
    mk(new THREE.PlaneGeometry(.26, 1.75), texMat(S, boardTex(t, { w: 180, h: 1100, bg: '#7e1a12', fg: '#e0b450', vertical: true }), { rough: .4, clearcoat: .7, sheen: 0 }),
      { p: [sx * 2, 2.25, -1.7 + .175], parent: root, outline: false, cast: false });
  }
  // bình phong 3 tấm sau sập
  const scr = group({ p: [0, 0, -2.3], parent: root });
  [-1, 0, 1].forEach((i, k) => { const pnl = group({ p: [i * 1.0, 0, Math.abs(i) * .18], r: [0, -i * .32, 0], parent: scr });
    mk(G.box(1.0, 2.35, .06), son, { p: [0, 1.38, 0], parent: pnl });
    mk(new THREE.PlaneGeometry(.84, 1.9), texMat(S, screenTex(k + 1), { rough: .3, clearcoat: .9, sheen: 0 }), { p: [0, 1.44, .032], parent: pnl, outline: false, cast: false });
    for (const sx of [-1, 1]) mk(G.box(.1, .2, .3), son, { p: [sx * .4, .1, 0], parent: pnl }); });
  // sập gụ
  const sap = group({ name: 'sap', p: [0, 0, -1.25], parent: root });
  mk(G.box(2.2, .1, 1.5, { round: .08 }), gu, { p: [0, .45, 0], parent: sap });
  mk(G.box(2.1, .22, 1.4), gu, { p: [0, .3, 0], parent: sap });
  for (const [x, z] of [[-1, -.65], [1, -.65], [-1, .65], [1, .65]]) mk(G.box(.13, .3, .13), gu, { p: [x, .14, z], parent: sap });
  mk(G.box(1.9, .06, .02), gold, { p: [0, .3, .71], parent: sap, outline: false });
  // chiếu cạp điều trên sập
  mk(G.box(1.5, .015, 1.1), M('cloth', '#c9b27a'), { p: [0, .507, -.05], parent: sap, outline: false });
  // mâm son trên kỷ thấp
  const mam = group({ name: 'mam', p: [0, .5, -.6], parent: root });
  mk(G.cyl(.34, .34, .035, 40), son, { p: [0, .13, 0], parent: mam });
  mk(G.torus(.34, .012, 6, 48), gold, { p: [0, .148, 0], r: [Math.PI / 2, 0, 0], parent: mam, outline: false });
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; mk(G.box(.05, .11, .05), son, { p: [Math.cos(a) * .25, .055, Math.sin(a) * .25], parent: mam }); }
  const top = .148;
  const bowlM = M('ceramic', '#e8e2d2'), blueM = M('ceramic', '#3d5a8a');
  const bowl = (p, r = .065) => { const b = group({ p, parent: mam });
    mk(G.lathe([[0, 0], [r * .45, 0], [r * .5, .006], [r * .92, r * .55], [r, r * .8], [r * .97, r * .82], [r * .88, r * .58], [0, r * .25]], 28), bowlM, { parent: b });
    mk(G.torus(r * .985, .0025, 5, 28), blueM, { p: [0, r * .8, 0], r: [Math.PI / 2, 0, 0], parent: b, outline: false });
    return b; };
  const riceBowl = bowl([-.06, top, .12]);
  const riceTop = mk(G.sphere(.058, 20, 10, { thetaLength: Math.PI / 2, uv: true }), M('cloth', '#f4f1e8'), { p: [0, .045, 0], s: [1, .5, 1], parent: riceBowl, outline: false });
  const plate = group({ p: [.14, top, -.06], parent: mam });
  mk(G.cyl(.1, .07, .02, 28), bowlM, { parent: plate });
  const veg = M('leaf', '#4f7a2a');
  for (let i = 0; i < 26; i++) { const a = i * 2.39, r = .07 * Math.sqrt(i / 26); mk(G.capsule(.006, .09), veg, { p: [Math.cos(a) * r, .02 + (i % 3) * .006, Math.sin(a) * r], r: [Math.PI / 2, a, .2], parent: plate, outline: false, cast: false }); }
  // lọ tương sành + nhãn 大風
  const jar = group({ name: 'jar', p: [-.02, top, -.14], r: [0, -2.2, 0], parent: mam });
  const jarM = M('ceramic', '#5a3a22');
  mk(G.lathe([[0, 0], [.05, 0], [.068, .03], [.074, .07], [.066, .11], [.04, .135], [.036, .15], [.042, .16], [0, .16]], 32), jarM, { parent: jar });
  mk(G.sphere(.04, 16, 8, { thetaLength: Math.PI / 2, uv: true }), M('ceramic', '#3a2414'), { p: [0, .16, 0], s: [1, .4, 1], parent: jar });
  const lab = new THREE.CylinderGeometry(.0745, .0745, .07, 48, 1, true, -Math.PI * .7, Math.PI * 1.4);
  const labMat = texMat(S, labelTex(), { rough: .85, sheen: 0 }); labMat.transparent = true; labMat.alphaTest = .5;
  const label = mk(lab, labMat, { p: [0, .072, 0], r: [0, 0, 0], parent: jar, outline: false, cast: false }); key.push(label);
  // đôi đũa + bát cơm trong tay chúa (ẩn/hiện theo cảnh)
  const chop = M('wood', '#2a1a10', { noTex: true });
  const chopsticks = group({ name: 'chopsticks' });
  for (const sx of [-1, 1]) mk(G.cyl(.0035, .0022, .24, 8), chop, { p: [sx * .006, -.06, 0], r: [0, 0, sx * .02], parent: chopsticks, outline: false });
  const chopsTray = chopsticks.clone(); chopsTray.position.set(.1, top + .01, .2); chopsTray.rotation.set(Math.PI / 2, 0, 1.2); mam.add(chopsTray);
  const handBowl = bowl([0, 0, 0]); mam.remove(handBowl);
  mk(G.sphere(.058, 20, 10, { thetaLength: Math.PI / 2, uv: true }), M('cloth', '#f4f1e8'), { p: [0, .045, 0], s: [1, .5, 1], parent: handBowl, outline: false });
  // hạt cơm rơi (shot cuối)
  const grains = []; for (let i = 0; i < 9; i++) { const gm = mk(G.capsule(.0028, .005), M('cloth', '#fbf8ef'), { outline: false, cast: false }); grains.push(gm); scene.add(gm); gm.visible = false; }
  // đèn lồng lụa đỏ
  const lanterns = [];
  for (const x of [-1.45, 1.45]) {
    const lg = group({ p: [x, 2.85, -1.2], parent: root });
    mk(G.cyl(.004, .004, .9, 6), chop, { p: [0, .6, 0], parent: lg, outline: false });
    mk(G.sphere(.17, 24, 16), M('cloth', '#b8291c', { emissive: .9 }), { s: [1, 1.25, 1], parent: lg, cast: false });
    mk(G.cyl(.09, .09, .05, 16), gold, { p: [0, .22, 0], parent: lg, outline: false }); mk(G.cyl(.09, .09, .05, 16), gold, { p: [0, -.22, 0], parent: lg, outline: false });
    mk(G.cyl(.004, .002, .22, 6), M('cloth', '#c9a24a'), { p: [0, -.36, 0], parent: lg, outline: false });
    const pl = new THREE.PointLight('#ff9a50', 0, 6, 1.6); lg.add(pl); lanterns.push({ g: lg, light: pl });
  }
  // đỉnh trầm đồng + khói
  const dinh = group({ p: [-1.35, 0, -.55], parent: root });
  mk(G.box(.45, .7, .45, { round: .05 }), gu, { p: [0, .35, 0], parent: dinh });
  mk(G.sphere(.13, 20, 14), M('gold', '#7a5a2a'), { p: [0, .82, 0], s: [1, .85, 1], parent: dinh });
  mk(G.cyl(.08, .1, .08, 16), M('gold', '#7a5a2a'), { p: [0, .96, 0], parent: dinh });
  for (const a of [0, 2.1, 4.2]) mk(G.cyl(.012, .008, .14, 6), M('gold', '#7a5a2a'), { p: [Math.cos(a) * .08, .7, Math.sin(a) * .08], parent: dinh, outline: false });
  const sc = canvas(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const smokeM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), color: '#e8e4dc', transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide });
  const puffs = []; for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), smokeM); p.userData.fx = true; dinh.add(p); puffs.push(p); }
  function smoke(t, cam) {
    puffs.forEach((p, i) => { const u = ((t * .16 + i / puffs.length) % 1);
      p.position.set(Math.sin(u * 7 + i) * .06 * u * 3, 1.02 + u * 1.5, Math.cos(u * 5 + i * 2) * .05 * u * 3);
      p.scale.set(.25 + u * 1.6, .5 + u * 2.4, 1); if (cam) p.quaternion.copy(cam.quaternion); p.visible = true; });
  }
  return { root, key, lanterns, smoke, mam, riceBowl, chopsTray, chopsticks, handBowl, grains, jar, label, sky, yard };
}
