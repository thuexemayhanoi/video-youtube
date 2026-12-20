// DC001–DC075 · Đạo cụ, đồ vật cho kênh phim tài liệu bí ẩn (procedural three.js, chữ/ký hiệu tự sáng tác, không logo thật).
// build(K, opts): opts.bare = true → chỉ trả { object } (đơn vị mét, đáy ở y=0) để BC/HC đặt vào cảnh; mặc định có bề mặt + đèn + camera preview.
import { makePK } from './lib/propkit.js';

let _P; const pk = K => _P || (_P = makePK(K));
const A = {};
const def = (id, name, fn) => { A[id] = { name, build: (K, opts = {}) => { const P = pk(K); const r = fn(K, P, opts); const [obj, pres] = Array.isArray(r) ? r : [r, {}];
  if (opts.bare) return { object: obj, update: pres.update }; return P.present(obj, pres); } }; };
export const ASSETS = A;
const TAU = Math.PI * 2;

// ======================================================================= LÔ 1 · DC001–DC020
def('DC001', 'Bảng ghim manh mối', (K, P) => {
  const { THREE } = K, r = K.rng(101), G = P.g();
  const W = 1.2, H = .8;
  const cork = P.tex('cork', 512, 384, (g, w, h) => { g.fillStyle = '#a77d4f'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 9000, 'rgba(70,40,15,.35)', 2.4, 3); P.speck(g, w, h, 4000, 'rgba(230,190,140,.3)', 2, 4); P.blotch(g, w, h, 20, 'rgba(60,35,10,A)', 20, 80, .2, 5); });
  const frame = P.tm('wood', P.woodTex('frame1', '#4a2e1a', '#2a180c'), { rough: .6 });
  G.add(P.box(W, H, .03, P.tm('cloth', cork, { rough: .95 }), 0, H / 2, 0));
  [[0, H + .02, W + .08, .04], [0, -.02, W + .08, .04]].forEach(([x, y, w, h]) => G.add(P.box(w, h, .05, frame, x, y, .005)));
  [[-W / 2 - .02, H / 2], [W / 2 + .02, H / 2]].forEach(([x, y]) => G.add(P.box(.04, H + .08, .05, frame, x, y, .005)));
  // giấy ghim: ảnh phong cảnh, thẻ, giấy note, mẩu bản đồ
  const items = [], pinM = P.m('plastic', '#c0262b'), needle = P.m('metal', '#cfcfcf');
  const card = (kind, w, h, x, y, rot, seed) => {
    const t = P.tex('board_' + seed, 256, Math.round(256 * h / w), (g, cw, ch) => {
      if (kind === 'photo') { g.fillStyle = '#ece6d6'; g.fillRect(0, 0, cw, ch); P.photo(g, cw * .07, cw * .07, cw * .86, ch - cw * .2, seed % 5, seed); }
      else if (kind === 'note') { g.fillStyle = '#e9d36a'; g.fillRect(0, 0, cw, ch); P.scribble(g, 18, 50, cw - 36, 4, 34, 'rgba(30,30,60,.85)', seed, 1.4); P.edgeBurn(g, cw, ch, 'rgba(120,90,10,A)', .3); }
      else if (kind === 'card') { P.paperBase(g, cw, ch, { color: '#efe8d6', seed }); P.ruled(g, cw, ch, 22, 44, 'rgba(80,110,170,.4)'); P.typed(g, 'HỒ SƠ ' + (10 + seed), 14, 30, 18, '20,20,25', seed); P.scribble(g, 14, 64, cw - 28, 4, 22, 'rgba(30,30,70,.8)', seed + 1); }
      else { g.fillStyle = '#d9cfae'; g.fillRect(0, 0, cw, ch); g.strokeStyle = 'rgba(60,90,140,.6)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, r() * ch); g.bezierCurveTo(cw * .3, r() * ch, cw * .6, r() * ch, cw, r() * ch); g.stroke(); }
        g.strokeStyle = 'rgba(40,40,40,.3)'; for (let i = 0; i < cw; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, ch); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(cw, i); g.stroke(); }
        g.strokeStyle = '#b02020'; g.lineWidth = 3; g.beginPath(); g.arc(cw * .6, ch * .45, 16, 0, 7); g.stroke(); P.edgeBurn(g, cw, ch); }
    });
    const m = P.mesh(new THREE.PlaneGeometry(w, h), P.paperMat(t), x, y, .018 + items.length * .0007); m.rotation.z = rot; G.add(m);
    const py = y + Math.cos(rot) * h * .42, px = x - Math.sin(rot) * h * .42;
    const pin = P.g(P.mesh(new THREE.SphereGeometry(.011, 10, 8), pinM, 0, 0, .022), P.cyl(.0015, .0015, .02, needle, 0, 0, .01, 6)); pin.children[1].rotation.x = Math.PI / 2; pin.position.set(px, py, .016); G.add(pin);
    items.push(new THREE.Vector3(px, py, .04)); return m;
  };
  card('photo', .2, .24, -.42, .56, .06, 1); card('photo', .18, .22, .05, .6, -.05, 2); card('photo', .2, .24, .42, .5, .08, 3);
  card('note', .12, .12, -.15, .3, -.1, 4); card('card', .2, .13, -.42, .2, .04, 5); card('map', .26, .2, .2, .22, -.03, 6); card('note', .11, .11, .47, .2, .12, 7); card('photo', .16, .2, -.12, .66, .1, 8);
  const strM = P.m('cloth', '#b81d1d');
  [[0, 3], [0, 1], [1, 5], [2, 5], [3, 4], [1, 7], [5, 6], [7, 0]].forEach(([a, b]) => { const A0 = items[a], B0 = items[b], mid = A0.clone().lerp(B0, .5); mid.y -= .02; G.add(P.tube([A0.toArray(), mid.toArray(), B0.toArray()], .0018, strM, 12, 4)); });
  return [G, { surface: 'floor', wall: 'plaster', az: .28, el: .12, fit: .92, aimY: 1 }];
});

def('DC002', 'Tập hồ sơ giấy kraft', (K, P) => {
  const { THREE } = K, G = P.g(), W = .24, H = .32;
  const cover = P.tex('kraft_cover', 512, 683, (g, w, h) => { const k = P.kraftTex('kraft0'); g.fillStyle = '#a3794a'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 6000, 'rgba(60,35,10,.22)', 1.6, 2); P.blotch(g, w, h, 14, 'rgba(70,40,10,A)', 30, 140, .25, 3);
    g.fillStyle = '#efe6cf'; g.fillRect(w * .18, h * .1, w * .64, h * .14); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.strokeRect(w * .18, h * .1, w * .64, h * .14);
    P.typed(g, 'HỒ SƠ VỤ VIỆC', w * .24, h * .16, 30, '25,20,15', 4); P.typed(g, 'Số: KA-' + '0417', w * .24, h * .215, 24, '25,20,15', 5);
    P.stamp(g, 'LƯU TRỮ', w * .62, h * .62, 44, 'rgba(160,25,25,.75)', -.2); P.edgeBurn(g, w, h, 'rgba(50,30,10,A)', .45); });
  const inner = P.tex('kraft_paper', 512, 683, (g, w, h) => { P.paperBase(g, w, h, { color: '#e6d9b5', age: .7, seed: 6 }); P.typed(g, 'BIÊN BẢN', 40, 70, 30, '20,20,20', 7); for (let i = 0; i < 14; i++) P.typed(g, '— — —  ' + '.'.repeat(4 + (i * 7) % 20), 40, 120 + i * 34, 20, '30,30,30', 8 + i); });
  const coverM = P.paperMat(cover, { rough: .85 }), back = P.paperMat(P.kraftTex('kraft0'));
  G.add(P.sheet(W, H, back, { seed: 1, lift: .001 }));
  for (let i = 0; i < 4; i++) { const s = P.sheet(W * .97, H * .97, P.paperMat(inner), { seed: 10 + i, lift: .002 + i * .0012, wave: .2 }); s.position.set(.012 + i * .004, 0, -.006 + i * .003); s.rotation.y = .03 * (i - 1.5); G.add(s); }
  const fr = P.g(P.sheet(W, H, coverM, { seed: 2, lift: 0 })); fr.children[0].position.x = W / 2; fr.position.set(-W / 2, .009, 0); fr.rotation.z = .12; G.add(fr);
  // nút & dây buộc
  const bm = P.m('plastic', '#6b4a2c');
  const b1 = P.cyl(.012, .012, .003, bm, W * .42, .02, .02, 16); fr.add(P.at(b1, W * .92, .002, .02)); G.add(P.cyl(.012, .012, .003, bm, W * .44, .004, .05, 16));
  G.add(P.tube([[W * .44, .006, .05], [W * .3, .007, .1], [W * .1, .006, .12], [-.02, .005, .16]], .0012, P.m('cloth', '#d8cbb0'), 16, 4));
  return [G, { surface: 'desk', el: .85, az: .2, fit: .9 }];
});

def('DC003', 'Kính lúp', (K, P) => {
  const { THREE } = K, G = P.g();
  const doc = P.tex('lup_doc', 512, 512, (g, w, h) => { P.paperBase(g, w, h, { seed: 31, age: .6 }); for (let i = 0; i < 12; i++) P.hand(g, i % 3 ? 'ngày 14 tháng 3 — không ai thấy' : 'Ghi chép lúc 21 giờ', 30, 60 + i * 36, 22, '#1d2545', 30 + i); });
  G.add(P.sheet(.26, .26, P.paperMat(doc), { seed: 3, wave: .3 }));
  const brass = P.m('metal', '#b08a4a', { rough: .38 });
  const lens = P.g(); lens.add(P.torus(.045, .005, brass, 0, 0, 0, TAU, 10, 48));
  const gl = new THREE.MeshPhysicalMaterial({ color: '#eef4f4', roughness: .02, transmission: .9, thickness: .01, ior: 1.5, transparent: true, opacity: .55 });
  const disk = P.mesh(new THREE.SphereGeometry(.12, 32, 8, 0, TAU, 0, .38), gl); disk.scale.set(1, .25, 1); disk.rotation.x = Math.PI / 2; disk.position.z = -.011; lens.add(disk);
  const d2 = disk.clone(); d2.rotation.x = -Math.PI / 2; d2.position.z = .011; lens.add(d2);
  const neck = P.cyl(.007, .009, .02, brass, .053, 0, 0, 12); neck.rotation.z = Math.PI / 2; lens.add(neck);
  const handle = P.lathe([[0, 0], [.009, 0], [.011, .02], [.010, .06], [.012, .085], [.008, .095], [0, .097]], P.tm('wood', P.woodTex('handle1', '#5a2e18', '#2a1008', { w: 128, h: 128 }), { rough: .4 }), 16);
  handle.rotation.z = -Math.PI / 2; handle.position.x = .062; lens.add(handle);
  lens.rotation.x = -Math.PI / 2 + .06; lens.rotation.z = -.5; lens.position.set(-.02, .012, .01); G.add(lens);
  return [G, { surface: 'desk', el: .75, az: .5, fit: .8 }];
});

def('DC004', 'Đèn bàn cổ (banker)', (K, P) => {
  const { THREE } = K, G = P.g();
  const brass = P.m('metal', '#b8924e', { rough: .3 });
  G.add(P.lathe([[0, 0], [.09, 0], [.095, .008], [.085, .018], [.03, .028], [.018, .04], [0, .04]], brass, 40));
  G.add(P.cyl(.009, .009, .26, brass, 0, .17, 0, 12));
  const arm = P.cyl(.007, .007, .12, brass, 0, .3, 0, 10); arm.rotation.x = Math.PI / 2; arm.position.set(0, .3, .02); G.add(arm);
  // chao thủy tinh xanh lục: nửa ống hình elip
  const shGeo = new THREE.CylinderGeometry(.06, .06, .26, K.seg(28), 1, true, 0, Math.PI); shGeo.rotateZ(Math.PI / 2);
  const shade = new THREE.MeshPhysicalMaterial({ color: '#0c4a22', roughness: .12, clearcoat: 1, side: THREE.FrontSide, emissive: '#1a7a3a', emissiveIntensity: .35 });
  const sh = P.mesh(shGeo, shade, 0, .33, .02); sh.scale.set(1, .75, 1.15); G.add(sh);
  const inside = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ color: '#f2d9a0', side: THREE.BackSide })); inside.position.copy(sh.position); inside.scale.copy(sh.scale).multiplyScalar(.98); G.add(inside);
  [-1, 1].forEach(s => { const cap = P.mesh(new THREE.CircleGeometry(.06, 20, 0, Math.PI), brass, s * .13, .33, .02); cap.rotation.y = s * Math.PI / 2; cap.scale.set(1.15, .75, 1); G.add(cap); });
  G.add(P.cyl(.004, .004, .06, brass, .07, .26, .05, 6)); G.add(P.mesh(new THREE.SphereGeometry(.007, 10, 8), brass, .07, .227, .05));
  const bulb = P.mesh(new THREE.CapsuleGeometry(.014, .14, 4, 10), new THREE.MeshBasicMaterial({ color: '#fff4d6' }), 0, .315, .02); bulb.rotation.z = Math.PI / 2; bulb.castShadow = false; G.add(bulb);
  const L = new THREE.PointLight('#ffcf8a', .5, 2, 1.8); L.position.set(0, .29, .05); L.castShadow = true; L.shadow.mapSize.set(512, 512); G.add(L);
  // vài tờ giấy dưới đèn
  const t = P.tex('banker_paper', 256, 340, (g, w, h) => { P.paperBase(g, w, h, { seed: 41 }); P.scribble(g, 20, 40, w - 40, 9, 26, 'rgba(25,30,60,.8)', 41); });
  const s1 = P.sheet(.15, .2, P.paperMat(t), { seed: 4 }); s1.position.set(.03, 0, .16); s1.rotation.y = .3; G.add(s1);
  return [G, { surface: 'desk', el: .32, az: .55, fit: .82, keyI: 2.5 }];
});

def('DC005', 'Đèn pin kim loại', (K, P) => {
  const { THREE } = K, G = P.g(), L = P.g();
  const chrome = P.m('metal', '#c9c9c4', { rough: .22 }), dark = P.m('metal', '#2b2b2b', { rough: .45 });
  L.add(P.lathe([[0, 0], [.017, 0], [.018, .005], [.018, .15], [.02, .16], [.031, .2], [.033, .225], [.028, .228], [0, .228]], chrome, 32));
  for (let i = 0; i < 6; i++) L.add(P.torus(.0185, .0016, dark, 0, .02 + i * .006, 0, TAU, 6, 24)).children;
  L.children.slice(1).forEach(t => t.rotation.x = Math.PI / 2);
  L.add(P.box(.008, .02, .006, dark, 0, .13, .019));
  const lens = P.cyl(.029, .029, .002, new THREE.MeshBasicMaterial({ color: '#fff3d0' }), 0, .227, 0, 24); lens.castShadow = false; L.add(lens);
  // chùm sáng thể tích (nón cộng màu)
  const grad = P.tex('beamgrad', 4, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#000'); gr.addColorStop(.7, '#4a3a20'); gr.addColorStop(1, '#fff0c8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const beam = P.cone(.3, 1.4, new THREE.MeshBasicMaterial({ map: grad, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, .227 + .7, 0, 24, true);
  beam.rotation.x = Math.PI; beam.castShadow = false; beam.userData.noFit = true; L.add(beam);
  const sp = new THREE.SpotLight('#ffe6b0', 30, 4, .22, .5, 1.5); sp.position.set(0, .23, 0); const tg = new THREE.Object3D(); tg.position.set(0, 2, 0); L.add(sp, tg); sp.target = tg;
  L.rotation.z = -Math.PI / 2 + .04; L.rotation.y = .5; L.position.y = .034; G.add(L);
  return [G, { surface: 'floor', el: .4, az: -.9, fit: .8, keyI: 1.5 }];
});

def('DC006', 'Đèn bão dầu', (K, P) => {
  const { THREE } = K, G = P.g();
  const tin = P.tm('metal', P.rustTex('lantern', '#5a2a1e', .4), { rough: .5, metal: .7 }), wire = P.m('metal', '#3a3a38', { rough: .5 });
  G.add(P.lathe([[0, 0], [.07, 0], [.075, .01], [.075, .05], [.06, .065], [.03, .07], [0, .07]], tin, 32));
  const glass = new THREE.MeshPhysicalMaterial({ color: '#f4efe0', roughness: .05, transmission: .85, thickness: .004, transparent: true, opacity: .5, side: THREE.DoubleSide });
  const globe = P.lathe([[.032, .07], [.05, .1], [.058, .14], [.05, .18], [.035, .205]], glass, 32); globe.castShadow = false; G.add(globe);
  G.add(P.lathe([[0, .2], [.045, .2], [.05, .215], [.04, .235], [.02, .25], [.022, .265], [0, .265]], tin, 32));
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; G.add(P.tube([[Math.cos(a) * .045, .07, Math.sin(a) * .045], [Math.cos(a) * .066, .14, Math.sin(a) * .066], [Math.cos(a) * .047, .205, Math.sin(a) * .047]], .0022, wire, 12, 5)); }
  [.1, .17].forEach(y => { const t = P.torus(y === .1 ? .057 : .06, .0022, wire, 0, y, 0, TAU, 5, 32); t.rotation.x = Math.PI / 2; G.add(t); });
  const bail = P.torus(.075, .0028, wire, 0, .265, 0, Math.PI, 6, 24); G.add(bail);
  [-1, 1].forEach(s => { const t = P.tube([[s * .075, .265, 0], [s * .07, .12, 0], [s * .062, .05, 0]], .0025, wire, 8, 5); G.add(t); });
  G.add(P.cyl(.006, .008, .02, P.m('metal', '#8a7a50'), 0, .08, 0, 10));
  const fl = P.flame(.035); fl.position.set(0, .09, 0); G.add(fl);
  const L = new THREE.PointLight('#ffb35a', .9, 3, 1.6); L.position.set(0, .125, 0); L.castShadow = true; L.shadow.mapSize.set(512, 512); L.shadow.camera.near = .06; G.add(L);
  const update = t => { const f = .85 + Math.sin(t * 13) * .08 + Math.sin(t * 31) * .05; L.intensity = .9 * f; fl.scale.set(1, f, 1); };
  return [G, { surface: 'floor', el: .28, az: .5, fit: .85, keyI: 1.2, update }];
});

def('DC007', 'Máy đánh chữ cơ', (K, P) => {
  const { THREE } = K, G = P.g();
  const black = P.m('dark', '#121212'), chrome = P.m('metal', '#c8c8c8', { rough: .25 }), rub = P.m('plastic', '#1a1a1a', { rough: .7 });
  // thân hình thang
  const sh = new THREE.Shape(); sh.moveTo(-.16, 0); sh.lineTo(.16, 0); sh.lineTo(.16, .05); sh.lineTo(.1, .12); sh.lineTo(-.12, .12); sh.lineTo(-.16, .06); sh.closePath();
  const body = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); body.rotateY(-Math.PI / 2); body.translate(.15, 0, 0);
  G.add(P.mesh(body, black));
  // phím tròn 4 hàng
  const keyTex = P.tex('keycaps', 512, 64, (g, w, h) => { g.fillStyle = '#101010'; g.fillRect(0, 0, w, h); g.fillStyle = '#eee'; g.font = 'bold 40px "Liberation Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    'QWERTYUI'.split('').forEach((c, i) => g.fillText(c, i * 64 + 32, 34)); });
  const capGeo = new THREE.CylinderGeometry(.0085, .0085, .004, K.seg(14)), rimGeo = new THREE.TorusGeometry(.009, .0012, 4, K.seg(14)), stemGeo = new THREE.CylinderGeometry(.0015, .0015, .03, 4);
  const capM = []; for (let i = 0; i < 8; i++) { const t = keyTex.clone(); t.needsUpdate = true; t.repeat.set(1 / 8, 1); t.offset.set(i / 8, 0); t.wrapS = THREE.ClampToEdgeWrapping; capM.push(new THREE.MeshStandardMaterial({ color: '#fff', map: t, roughness: .3 })); }
  for (let row = 0; row < 4; row++) for (let k = 0; k < 11 - (row === 3 ? 2 : 0); k++) {
    const x = -.11 + k * .022 + row * .006, z = .2 - row * .025, y = .03 + row * .014;
    const cap = P.mesh(capGeo, [rub, capM[(row * 11 + k) % 8], rub], x, y + .02, z); cap.rotation.y = -Math.PI / 2; G.add(cap);
    const rim = P.mesh(rimGeo, chrome, x, y + .02, z); rim.rotation.x = Math.PI / 2; G.add(rim); G.add(P.mesh(stemGeo, chrome, x, y + .005, z - .005));
  }
  G.add(P.rbox(.14, .01, .02, .004, rub, 0, .035, .235));
  // trục cuốn + giấy
  const platen = P.cyl(.022, .022, .34, rub, 0, .145, -.07, 24); platen.rotation.z = Math.PI / 2; G.add(platen);
  [-1, 1].forEach(s => { const k = P.cyl(.016, .016, .02, chrome, s * .18, .145, -.07, 16); k.rotation.z = Math.PI / 2; G.add(k); });
  G.add(P.box(.36, .015, .04, chrome, 0, .125, -.04));
  const lever = P.tube([[-.17, .15, -.06], [-.2, .16, -.02], [-.21, .155, .02]], .003, chrome, 10, 5); G.add(lever);
  const paperT = P.tex('tw_paper', 512, 600, (g, w, h) => { P.paperBase(g, w, h, { color: '#efe8d2', age: .35, seed: 71 });
    ['Kính gửi Ban điều tra,', '', 'Tôi viết thư này vào đêm', 'ngày 2 tháng 11.', 'Những gì tôi thấy không thể', 'giải thích bằng lời thường.'].forEach((l, i) => P.typed(g, l, 40, 260 + i * 40, 24, '20,20,22', 72 + i)); });
  const pg = new THREE.PlaneGeometry(.2, .24, 1, 10); const pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) + .12; const a = Math.min(y / .03, 1) * 1.1; pp.setXYZ(i, pp.getX(i), Math.sin(a) * .03 + Math.max(0, y - .03) * .95, -Math.cos(a) * .03 + .03 - Math.max(0, y - .03) * .3); }
  pg.computeVertexNormals(); const paper = P.mesh(pg, P.paperMat(paperT), 0, .13, -.095); paper.rotation.x = -.05; G.add(paper);
  // rổ cần chữ
  for (let i = 0; i < 25; i++) { const a = Math.PI * (.12 + i * .76 / 24); const b = P.box(.002, .002, .06, chrome, Math.cos(a) * .06, .09, .07 - Math.sin(a) * .02); b.rotation.y = a - Math.PI / 2; b.rotation.x = -.6; G.add(b); }
  return [G, { surface: 'desk', el: .5, az: .55, fit: .95 }];
});

def('DC008', 'Điện thoại quay số bakelite', (K, P) => {
  const { THREE } = K, G = P.g(), bak = new THREE.MeshStandardMaterial({ color: '#0d0c0b', roughness: .42, metalness: 0, envMapIntensity: .35 }), chrome = P.m('metal', '#d0d0d0', { rough: .2 });
  const sh = new THREE.Shape(); sh.moveTo(-.1, 0); sh.lineTo(.11, 0); sh.quadraticCurveTo(.115, .01, .105, .02); sh.lineTo(.06, .085); sh.quadraticCurveTo(.045, .1, .02, .1); sh.lineTo(-.08, .1); sh.quadraticCurveTo(-.1, .1, -.1, .08); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelSize: .01, bevelThickness: .012, bevelSegments: 3, curveSegments: 8 }); geo.rotateY(-Math.PI / 2); geo.translate(.1, 0, 0);
  G.add(P.mesh(geo, bak));
  // mặt số + đĩa quay có lỗ (alphaMap)
  const face = P.tex('dialface', 256, 256, (g, w, h) => { g.fillStyle = '#b8ae94'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 28px "Liberation Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) { const a = -Math.PI * .3 - i * .5; g.fillText(String((i + 1) % 10), 128 + Math.cos(a) * 96, 128 - Math.sin(a) * 96); } g.fillStyle = '#c9c1aa'; g.beginPath(); g.arc(128, 128, 50, 0, 7); g.fill(); });
  const holes = P.tex('dialholes', 256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#000';
    for (let i = 0; i < 10; i++) { const a = -Math.PI * .3 - i * .5; g.beginPath(); g.arc(128 + Math.cos(a) * 96, 128 - Math.sin(a) * 96, 17, 0, 7); g.fill(); } g.beginPath(); g.arc(128, 128, 50, 0, 7); g.fill(); }, { srgb: false });
  const dial = P.g(); const f = P.mesh(new THREE.CircleGeometry(.055, 40), new THREE.MeshStandardMaterial({ map: face, roughness: .5 })); dial.add(f);
  const ring = P.mesh(new THREE.CylinderGeometry(.056, .056, .006, 40), new THREE.MeshStandardMaterial({ color: '#141414', metalness: 0, roughness: .4, envMapIntensity: .4, alphaMap: holes, alphaTest: .5 })); ring.rotation.x = Math.PI / 2; ring.position.z = .004; dial.add(ring);
  const stop = P.box(.004, .02, .006, chrome, .045, -.035, .008); stop.rotation.z = .6; dial.add(stop);
  dial.position.set(0, .062, .108); dial.rotation.x = -.6; G.add(dial);
  // giá đỡ và tổ hợp
  [-1, 1].forEach(s => { G.add(P.rbox(.03, .035, .05, .008, bak, s * .07, .115, -.03)); });
  const hs = P.g(); hs.add(P.tube([[-.1, 0, 0], [-.06, .022, 0], [.06, .022, 0], [.1, 0, 0]], .015, bak, 20, 10));
  [-1, 1].forEach(s => { const c = P.lathe([[0, 0], [.03, 0], [.033, .012], [.022, .03], [.01, .038]], bak, 20); c.rotation.x = Math.PI; c.position.set(s * .1, .005, 0); hs.add(c); });
  hs.position.set(0, .145, -.03); G.add(hs);
  // dây xoắn: từ đầu tổ hợp vòng xuống hông máy
  const curve = new THREE.CatmullRomCurve3([[-.1, .14, -.03], [-.15, .1, .02], [-.17, .03, .06], [-.13, .012, .1], [-.09, .02, .04]].map(p => new THREE.Vector3(...p)));
  const pts = []; for (let i = 0; i <= 260; i++) { const t = i / 260, c = curve.getPointAt(t), T = curve.getTangentAt(t), N = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 1, 0)).normalize(), B = new THREE.Vector3().crossVectors(N, T); const a = t * 70;
    pts.push([c.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * .007, c.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * .007, c.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * .007]); }
  const coil = P.tube(pts, .0022, bak, 520, 5); G.add(coil);
  const line = P.tube([[.1, .02, -.1], [.15, .006, -.16], [.3, .004, -.2]], .003, P.m('cloth', '#2a2622'), 16, 5); line.userData.noFit = true; G.add(line);
  return [G, { surface: 'desk', el: .5, az: .2, fit: .9, keyDir: [-.7, .8, .3] }];
});

def('DC009', 'Đồng hồ treo tường quả lắc', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('clock', '#4a2412', '#220e05', { seed: 9 }), { rough: .4 }), brass = P.m('metal', '#c09a50', { rough: .3 });
  G.add(P.box(.34, .9, .12, wood, 0, .45, 0)); G.add(P.box(.4, .05, .15, wood, 0, .93, 0)); G.add(P.box(.38, .04, .14, wood, 0, -.01, 0));
  const crown = new THREE.Shape(); crown.moveTo(-.2, 0); crown.lineTo(.2, 0); crown.quadraticCurveTo(.12, .08, 0, .1); crown.quadraticCurveTo(-.12, .08, -.2, 0);
  const cg = new THREE.ExtrudeGeometry(crown, { depth: .1, bevelEnabled: false }); cg.translate(0, .955, -.05); G.add(P.mesh(cg, wood));
  const face = P.tex('clockface', 512, 512, (g, w, h) => { g.fillStyle = '#e9e0c8'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); P.blotch(g, w, h, 8, 'rgba(140,110,60,A)', 30, 120, .2, 3);
    g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke(); g.beginPath(); g.arc(256, 256, 190, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60, l = i % 5 ? 8 : 18; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); g.lineTo(256 + Math.sin(a) * (236 - l), 256 - Math.cos(a) * (236 - l)); g.stroke(); }
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; g.fillStyle = '#1a1a1a'; g.font = 'bold 40px "DejaVu Serif"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    R.forEach((t, i) => { const a = i * TAU / 12; g.save(); g.translate(256 + Math.sin(a) * 160, 256 - Math.cos(a) * 160); g.rotate(a); g.fillText(t, 0, 0); g.restore(); }); });
  G.add(P.torus(.13, .012, brass, 0, .74, .064, TAU, 10, 48));
  G.add(P.mesh(new THREE.CircleGeometry(.13, 48), new THREE.MeshStandardMaterial({ map: face, roughness: .6 }), 0, .74, .061));
  const hand = (l, w, a) => { const h = P.box(w, l, .002, P.m('metal', '#111', { rough: .4 }), 0, l / 2 - .01, 0); const gg = P.g(h); gg.position.set(0, .74, .067); gg.rotation.z = a; G.add(gg); };
  hand(.085, .007, -2.1); hand(.11, .005, .5); G.add(P.mesh(new THREE.SphereGeometry(.007, 10, 8), brass, 0, .74, .068));
  // cửa kính dưới + quả lắc
  const glass = new THREE.MeshBasicMaterial({ color: '#9aa4b8', transparent: true, opacity: .07, depthWrite: false });
  G.add(P.box(.24, .46, .004, glass, 0, .3, .062)); [[0, .54, .27, .02], [0, .06, .27, .02]].forEach(([x, y, w, h]) => G.add(P.box(w, h, .01, wood, x, y, .064)));
  [-1, 1].forEach(s => G.add(P.box(.02, .48, .01, wood, s * .125, .3, .064)));
  G.add(P.box(.3, .5, .005, P.m('cloth', '#2a1408'), 0, .3, -.02));
  const pend = P.g(P.box(.006, .34, .003, brass, 0, -.17, 0), P.cyl(.045, .045, .006, brass, 0, -.34, 0, 32)); pend.children[1].rotation.x = Math.PI / 2; pend.position.set(0, .56, .02); G.add(pend);
  const update = t => { pend.rotation.z = Math.sin(t * Math.PI) * .12; };
  return [G, { surface: 'floor', wall: 'paper', sink: -.9, az: .38, el: .05, fit: .9, update }];
});

def('DC010', 'Phong bì & thư nặc danh', (K, P) => {
  const { THREE } = K, G = P.g();
  const env = P.tex('envelope', 512, 340, (g, w, h) => { P.paperBase(g, w, h, { color: '#ddd0ae', age: .6, seed: 101 });
    g.fillStyle = '#efe7d3'; g.fillRect(w * .78, h * .08, w * .14, h * .26); g.strokeStyle = 'rgba(130,40,40,.7)'; g.setLineDash([3, 3]); g.strokeRect(w * .785, h * .09, w * .13, h * .24); g.setLineDash([]);
    g.fillStyle = 'rgba(120,40,40,.6)'; g.fillRect(w * .80, h * .12, w * .1, h * .17);
    g.strokeStyle = 'rgba(30,30,30,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(w * .74, h * .22, 34, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * .5, h * .14 + i * 9); g.bezierCurveTo(w * .58, h * .1 + i * 9, w * .62, h * .2 + i * 9, w * .7, h * .16 + i * 9); g.stroke(); }
    P.hand(g, 'Gửi người nhận', w * .28, h * .55, 30, '#1a1a2a', 103); P.scribble(g, w * .28, h * .67, w * .45, 2, 30, 'rgba(25,25,40,.85)', 104, 1.3); });
  const letter = P.tex('anon_letter', 512, 680, (g, w, h) => { P.paperBase(g, w, h, { color: '#eee6d0', age: .4, seed: 105 }); P.fold(g, w, h, false, .34); P.fold(g, w, h, false, .67);
    P.scribble(g, 40, 70, w - 80, 16, 34, 'rgba(25,25,45,.85)', 106, 1.25); });
  const e = P.sheet(.22, .145, P.paperMat(env), { seed: 5, lift: .006 }); e.rotation.y = -.25; e.position.set(.03, 0, .05); G.add(e);
  const back = P.box(.22, .006, .145, P.paperMat(P.kraftTex('envb', '#cdbf9c')), 0, .003, 0); back.rotation.y = -.25; back.position.set(.03, .003, .05); G.add(back);
  const l = P.sheet(.2, .265, P.paperMat(letter), { seed: 6, wave: .25, crumple: .1 }); l.rotation.y = .35; l.position.set(-.07, 0, -.06); G.add(l);
  return [G, { surface: 'desk', el: .9, az: .15, fit: .9 }];
});

def('DC011', 'Tờ mật mã viết tay', (K, P) => {
  const G = P.g();
  const t = P.tex('cipher', 640, 820, (g, w, h) => { P.paperBase(g, w, h, { color: '#e9e2cc', age: .5, seed: 111 }); P.fold(g, w, h, true, .5); P.fold(g, w, h, false, .5);
    const r = K.rng(112); g.strokeStyle = 'rgba(20,30,70,.88)'; g.fillStyle = 'rgba(20,30,70,.88)'; g.lineWidth = 2.6; g.lineCap = 'round';
    for (let row = 0; row < 17; row++) for (let col = 0; col < 13; col++) {
      const x = 52 + col * 44 + (r() - .5) * 4, y = 70 + row * 42 + (r() - .5) * 4;
      if (r() < .3) { g.font = `italic ${26 + r() * 6}px "DejaVu Serif"`; g.save(); g.translate(x - 10, y + 10); g.rotate((r() - .5) * .3); if (r() < .5) g.scale(-1, 1); g.fillText('ABDEFGHKLMNPRSTVWZ'[Math.floor(r() * 18)], -8, 0); g.restore(); }
      else P.glyph(g, x, y, 24 + r() * 4, Math.floor(r() * 35));
    } });
  G.add(P.sheet(.215, .275, P.paperMat(t), { seed: 7, wave: .3, crumple: .05 }));
  const pen = P.g(P.cyl(.005, .005, .13, P.m('dark', '#1d1d24'), 0, 0, 0, 12), P.cone(.005, .02, P.m('metal', '#c9b07a'), 0, -.075, 0, 12)); pen.children[1].rotation.x = Math.PI;
  pen.rotation.set(Math.PI / 2, 0, .7); pen.position.set(.12, .005, .05); G.add(pen);
  return [G, { surface: 'desk', el: 1.05, az: .1, fit: .92 }];
});

def('DC012', 'Hộp chứng cứ niêm phong', (K, P) => {
  const { THREE } = K, G = P.g();
  const card = P.tm('cloth', P.kraftTex('evbox', '#b48d5c'), { rough: .9 });
  G.add(P.box(.4, .26, .3, card, 0, .13, 0)); G.add(P.box(.412, .07, .312, card, 0, .235, 0));
  const tape = P.tex('evtape', 1024, 64, (g, w, h) => { g.fillStyle = '#b3181c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px "Liberation Sans"'; g.textBaseline = 'middle'; for (let x = 0; x < w; x += 512) g.fillText('VẬT CHỨNG · NIÊM PHONG ·', x + 20, 34); });
  tape.wrapS = THREE.RepeatWrapping; const tm = new THREE.MeshStandardMaterial({ color: '#b3181c', roughness: .35 });
  const t1 = P.box(.07, .002, .32, tm, 0, .271, 0); G.add(t1);
  const tf = P.box(.07, .2, .002, tm, 0, .17, .157); G.add(tf);
  const tapeT2 = tape.clone(); tapeT2.needsUpdate = true; tapeT2.repeat.set(.82, 1);
  const t2 = P.box(.42, .05, .002, new THREE.MeshStandardMaterial({ map: tapeT2, roughness: .35 }), 0, .235, .1575); G.add(t2);
  const label = P.tex('evlabel', 400, 260, (g, w, h) => { g.fillStyle = '#f1ecdd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#111'; g.font = 'bold 30px "Liberation Sans"'; g.fillText('VẬT CHỨNG SỐ', 24, 52); g.font = 'bold 64px "Liberation Mono"'; g.fillText('27-B', 24, 130);
    g.lineWidth = 1.5; [170, 210].forEach(y => { g.beginPath(); g.moveTo(24, y); g.lineTo(w - 24, y); g.stroke(); }); P.hand(g, 'Kho lưu · kệ 4', 30, 200, 26, '#22305a', 121); });
  const lb = P.mesh(new THREE.PlaneGeometry(.13, .085), P.paperMat(label), -.12, .12, .1515); G.add(lb);
  // thẻ treo có dây
  const tag = P.mesh(new THREE.PlaneGeometry(.06, .035), P.paperMat(P.tex('evtag', 128, 76, (g, w, h) => { g.fillStyle = '#e7d9a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 30px "Liberation Mono"'; g.fillText('#0419', 10, 48); })), .23, .17, .1);
  tag.rotation.y = .9; tag.rotation.z = -.3; G.add(tag); G.add(P.tube([[.2, .24, .15], [.215, .2, .14], [.225, .185, .11]], .001, P.m('cloth', '#e8e0c8'), 8, 4));
  return [G, { surface: 'stone', el: .35, az: .45, fit: .85, keyI: 1.8 }];
});

def('DC013', 'Tờ báo cũ', (K, P) => {
  const { THREE } = K, G = P.g();
  const W = ['thành phố', 'cảnh sát', 'nhân chứng', 'cho biết', 'đêm qua', 'tại khu', 'phố cũ', 'vẫn chưa', 'xác định', 'nguyên nhân', 'người dân', 'lo ngại', 'điều tra', 'tiếp tục', 'sáng nay', 'theo nguồn tin', 'gần bến cảng', 'không ai', 'nhìn thấy', 'lúc', 'giờ', 'văn phòng', 'báo chí', 'được biết'];
  const col = (g, x, y, w, lines, seed, size = 12) => { const r = K.rng(seed); g.font = `${size}px "DejaVu Serif"`; g.fillStyle = 'rgba(25,22,18,.8)';
    for (let i = 0; i < lines; i++) { let t = ''; while (g.measureText(t).width < w - 30) t += W[Math.floor(r() * W.length)] + ' '; if (r() < .08) { i++; continue; } g.fillText(t.trim(), x, y + i * (size + 3), w); } };
  const t = P.tex('newspaper2', 800, 1040, (g, w, h) => { P.paperBase(g, w, h, { color: '#d3c39a', age: .9, seed: 131 });
    g.fillStyle = '#151515'; g.font = 'bold 44px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('THE GREYHAVEN COURIER', w / 2, 80); g.font = '17px "DejaVu Serif"'; g.fillText('— Ấn bản buổi sáng · Giá 5 xu —', w / 2, 108);
    g.fillRect(30, 122, w - 60, 3); g.fillRect(30, 128, w - 60, 1);
    g.filter = 'blur(1.6px)'; g.globalAlpha = .8; g.font = 'bold 56px "Liberation Serif"'; g.fillText('BÍ ẨN CHƯA CÓ LỜI GIẢI', w / 2, 200); g.filter = 'none'; g.globalAlpha = 1; g.textAlign = 'left';
    g.font = 'italic 23px "DejaVu Serif"'; g.fillStyle = '#333'; g.fillText('Cảnh sát vẫn chưa tìm ra manh mối mới', 40, 246);
    g.fillStyle = '#555'; g.fillRect(40, 270, 340, 240); P.photo(g, 44, 274, 332, 232, 3, 132);
    col(g, 400, 284, 180, 15, 133); col(g, 590, 284, 180, 15, 134); col(g, 40, 534, 340, 30, 135); col(g, 400, 534, 180, 30, 136); col(g, 590, 534, 180, 30, 137);
    for (let i = 0; i < 3; i++) g.fillRect(390 + i * 0 + (i ? 195 : 0), 270, 1, 740);
    P.blotch(g, w, h, 6, 'rgba(120,85,30,A)', 30, 110, .18, 138); P.fold(g, w, h, false, .5); P.edgeBurn(g, w, h, 'rgba(110,80,30,A)', .5); });
  // gấp đôi: nửa trên (có măng-sét) nằm trên, mép gấp tròn ở dưới
  const top = t.clone(); top.needsUpdate = true; top.repeat.set(1, .5); top.offset.set(0, .5);
  const bot = t.clone(); bot.needsUpdate = true; bot.repeat.set(1, .5); bot.offset.set(0, 0);
  const Wd = .36, Hd = .235;
  const under = P.sheet(Wd, Hd, P.paperMat(bot), { seed: 12, wave: .2, seg: 10, lift: .0008 }); under.position.set(.006, 0, .004); under.rotation.y = .02; G.add(under);
  const over = P.sheet(Wd, Hd, P.paperMat(top), { seed: 13, wave: .25, crumple: .04, seg: 16, lift: .006 }); G.add(over);
  const fold = P.mesh(new THREE.CylinderGeometry(.0032, .0032, Wd, 16, 1, true, 0, Math.PI), P.paperMat(bot), 0, .0035, Hd / 2); fold.rotation.set(0, 0, Math.PI / 2); fold.rotation.x = Math.PI / 2; fold.rotation.order = 'YXZ'; G.add(fold);
  G.rotation.y = .12;
  return [G, { surface: 'desk', el: .85, az: .15, fit: .9 }];
});

def('DC014', 'Ảnh đen trắng mờ', (K, P) => {
  const G = P.g();
  [[0, .1, -.03, -.15, .17], [1, -.07, .05, .2, .133], [2, .03, .08, -.05, .17], [4, -.1, -.08, .1, .133]].forEach(([k, x, z, ry, w], i) => {
    const t = P.tex('bwphoto' + i, 360, 300, (g, cw, ch) => { g.fillStyle = '#e8e3d4'; g.fillRect(0, 0, cw, ch); P.photo(g, 18, 18, cw - 36, ch - 60, k, 140 + i); P.edgeBurn(g, cw, ch, 'rgba(120,100,60,A)', .35); if (i === 1) P.hand(g, '1959', 24, ch - 16, 22, '#333', 9); });
    const s = P.sheet(w, w * .833, P.paperMat(t, { rough: .55 }), { seed: 20 + i, curl: .012, lift: .004 + i * .004, seg: 4 }); s.position.set(x, 0, z); s.rotation.y = ry; G.add(s); });
  return [G, { surface: 'desk', el: .95, az: .2, fit: .92 }];
});

def('DC015', 'Lều bạt rách 1959', (K, P) => {
  const { THREE } = K, G = P.g(), Lh = 3.6, Wd = 1.9, Hh = 1.25;
  const canvasT = P.fabricTex('tentgrey', '#6a6a5e', 151, 4); canvasT.repeat.set(5, 2);
  // vết rách: lỗ thật trên sườn trước (alphaMap) — u dọc chiều dài, v từ nóc xuống
  const slits = [[.22, .35, .5], [.36, .3, .55], [.5, .4, .45]];
  const alpha = P.tex('tentalpha', 512, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000';
    slits.forEach(([u, v0, l], i) => { g.beginPath(); const x = u * w, y0 = v0 * h, y1 = (v0 + l) * h; g.moveTo(x, y0);
      for (let y = y0; y <= y1; y += 6) g.lineTo(x + 7 * Math.sin((y - y0) / (y1 - y0) * Math.PI) + (i % 2 ? 2 : -2) * Math.sin(y * .5), y);
      for (let y = y1; y >= y0; y -= 6) g.lineTo(x - 9 * Math.sin((y - y0) / (y1 - y0) * Math.PI) + Math.sin(y * .7) * 2, y); g.closePath(); g.fill(); }); }, { srgb: false });
  const front = new THREE.MeshStandardMaterial({ map: canvasT, alphaMap: alpha, alphaTest: .5, roughness: .95, side: THREE.DoubleSide, color: '#a8a8a0' });
  const back = P.tm('cloth', canvasT, { rough: .95, side: THREE.DoubleSide, color: '#a8a8a0' });
  const ridgeY = u => Hh - Math.sin(u * Math.PI) * .12 - (u > .55 ? (u - .55) * .55 : 0);
  const panel = (s, mat) => { const nx = 36, ny = 12, geo = new THREE.PlaneGeometry(1, 1, nx, ny), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = 1 - uv.getY(i); const rY = ridgeY(u);
      let y = rY * (1 - v) - Math.sin(v * Math.PI) * .07 * (1 + Math.sin(u * 17) * .4), z = s * (v * Wd / 2 + Math.sin(v * Math.PI) * .05);
      y += Math.sin(u * 31 + v * 7) * .012 * v; if (s < 0 && u > .5) { y -= Math.sin(v * Math.PI) * .18 * (u - .5) * 2; }
      p.setXYZ(i, (u - .5) * Lh, Math.max(.005, y), z); uv.setXY(i, u, 1 - v); }
    geo.computeVertexNormals(); return K.mesh(geo, mat); };
  G.add(panel(1, front), panel(-1, back));
  // bên trong tối (nhìn qua vết rách)
  const inner = P.mesh(new THREE.BoxGeometry(Lh * .96, Hh * .4, Wd * .5), P.basic('#060606'), 0, .25, 0); inner.castShadow = false; G.add(inner);
  // mép vải rách lật ra ngoài
  slits.forEach(([u, v0, l], i) => { const x = (u - .5) * Lh, v = v0 + l / 2, rY = ridgeY(u), y = rY * (1 - v), z = v * Wd / 2 + .02;
    const fl = P.sheet(.05, l * Wd / 2 * 1.05, back, { seed: 150 + i, curl: .3, seg: 4, lift: 0 }); fl.rotation.set(-Math.atan2(rY, Wd / 2) + Math.PI / 2 - .1, .5 + i * .1, 0); fl.rotation.x = Math.atan2(Wd / 2, rY) - Math.PI / 2 + .25; fl.position.set(x + .04, y, z); G.add(fl); });
  // vách đầu (tam giác, kín)
  [-1, 1].forEach(e => { const tri = new THREE.Shape(); tri.moveTo(-Wd / 2, 0); tri.lineTo(Wd / 2, 0); tri.lineTo(0, ridgeY(e < 0 ? 0 : 1)); tri.closePath();
    const end = P.mesh(new THREE.ShapeGeometry(tri), back, e * Lh / 2, 0, 0); end.rotation.y = Math.PI / 2; G.add(end); });
  // cột dựng hai đầu (gậy trượt tuyết buộc chéo) + cây nóc
  const wood = P.m('wood', '#7a5a32', { rough: .7 });
  [-1, 1].forEach(e => { const x = e * (Lh / 2 + .03), top = ridgeY(e < 0 ? 0 : 1); [-1, 1].forEach(s => { const pole = P.cyl(.014, .016, top + .35, wood, x, (top + .35) / 2 - .05, s * .12, 8); pole.rotation.x = -s * .2; G.add(pole); }); });
  G.add(P.tube([...Array(9)].map((_, i) => { const u = i / 8; return [(u - .5) * (Lh + .1), ridgeY(u) + .012, 0]; }), .013, wood, 24, 6));
  // dây néo + cọc gỗ cắm tuyết
  const rope = P.m('cloth', '#9a927e');
  [[-1, 1], [-1, -1], [1, 1], [1, -1]].forEach(([e, s]) => { const x = e * (Lh / 2 + .03), top = ridgeY(e < 0 ? 0 : 1), sx = x + e * .9, sz = s * .9;
    G.add(P.tube([[x, top + .2, 0], [x + e * .45, top * .55, s * .45], [sx, .1, sz]], .006, rope, 10, 4)); const st = P.cyl(.02, .012, .3, wood, sx, .05, sz, 6); st.rotation.z = -e * .3; G.add(st); });
  // tuyết: vun dọc hai mép đáy (lều lún vào tuyết) + phủ dày nửa sau mái
  const r = K.rng(152), bumps = [];
  for (let i = 0; i < 18; i++) { const x = (i / 17 - .5) * Lh * 1.05; bumps.push([x, Wd / 2 + .08, .35, .25, .1 + r() * .06]); bumps.push([x, -Wd / 2 - .08, .35, .3, .16 + r() * .1 + (x > 0 ? .1 : 0)]); }
  for (let i = 0; i < 8; i++) bumps.push([(r() - .5) * Lh * 1.6, (r() - .5) * 4, .6, .5, .08 + r() * .12]);
  G.add(P.drift(Lh + 4, Wd + 4.5, bumps, P.snowMat(), 72, 5));
  // lớp tuyết trên mái (ôm theo mái, dày dần về phía sau/phải)
  const capA = P.tex('snowcapA', 256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const rr = K.rng(77); for (let i = 0; i < 220; i++) { const x = w * Math.sqrt(rr()), y = h * (1 - Math.pow(rr(), 2) * .9), rad = 4 + rr() * 12 * (x / w); const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); } }, { srgb: false });
  const sm = new THREE.MeshStandardMaterial({ color: '#b4bcc9', roughness: .9, alphaMap: capA, transparent: true, depthWrite: false, opacity: .9, side: THREE.DoubleSide }); const cap = (s) => { const nx = 24, ny = 8, geo = new THREE.PlaneGeometry(1, 1, nx, ny), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = .45 + uv.getX(i) * .55, v = .03 + (1 - uv.getY(i)) * .9, rY = ridgeY(u);
      let y = rY * (1 - v) - Math.sin(v * Math.PI) * .07 * (1 + Math.sin(u * 17) * .4); if (s < 0) y -= Math.sin(v * Math.PI) * .18 * Math.max(0, u - .5) * 2;
      const th = .02 * Math.min(1, (u - .45) * 8) * (s < 0 ? 1.4 : .6) + .006; p.setXYZ(i, (u - .5) * Lh, y + th, s * (v * Wd / 2 + Math.sin(v * Math.PI) * .05 + th * .6)); }
    geo.computeVertexNormals(); const m = K.mesh(geo, sm); return m; };
  G.add(cap(1), cap(-1));
  return [G, { ...P.SNOW, el: .32, az: .75, fit: .95, keyDir: [-.6, .8, .55], keyI: 2.2 }];
});

def('DC016', 'Ván trượt tuyết gỗ', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('ski', '#8a5a30', '#4a2a10', { seed: 16 }), { rough: .45 });
  const ski = (seed) => { const geo = new THREE.BoxGeometry(.085, .026, 2, 2, 1, 40); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const t = (z + 1) / 2; let y = p.getY(i); if (t > .88) { const k = (t - .88) / .12; y += k * k * .14; p.setZ(i, z - k * k * .05); }
      const w = t > .9 ? 1 - (t - .9) * 4 : 1; p.setX(i, p.getX(i) * Math.max(.6, w)); p.setY(i, y + Math.sin(t * Math.PI) * .01); }
    geo.computeVertexNormals(); const s = P.g(K.mesh(geo, wood));
    const leather = P.m('cloth', '#3a2416'); s.add(P.box(.1, .016, .11, leather, 0, .02, -.05)); const loop = P.torus(.05, .009, leather, 0, .02, -.04, Math.PI, 6, 16); loop.rotation.y = Math.PI / 2; s.add(loop); s.add(P.box(.012, .05, .02, leather, .05, .04, -.13)); s.add(P.box(.012, .05, .02, leather, -.05, .04, -.13)); s.add(P.tube([[.05, .06, -.13], [0, .075, -.17], [-.05, .06, -.13]], .006, leather, 8, 5));
    s.add(P.box(.08, .004, .05, P.m('metal', '#4a4a48'), 0, .012, .03)); return s; };
  const a = ski(1), b = ski(2); a.rotation.set(-1.2, .45, 0); a.position.set(-.25, .62, 0); b.rotation.set(-1.15, -.4, 0); b.position.set(.22, .64, .06); G.add(a, b);
  const snowM = P.m('ground', '#b9c3d2'); G.add(P.drift(3, 3, [[.08, .38, .3, .2, .13], [-.1, .45, .25, .2, .1], [0, .3, .5, .4, .05], [.5, -.4, .5, .4, .08]], P.snowMat(), 48, 6));
  return [G, { ...P.SNOW, el: .22, az: .75, fit: .98, keyI: 2.2, keyDir: [-.5, .7, .7] }];
});

def('DC017', 'Ủng nỉ valenki & tất len', (K, P) => {
  const { THREE } = K, G = P.g();
  const felt = P.tm('cloth', P.tex('feltboot', 256, 256, (g, w, h) => { g.fillStyle = '#4e4b46'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 6000, 'rgba(160,150,135,.18)', 1.4, 3); P.speck(g, w, h, 4000, 'rgba(0,0,0,.22)', 1.4, 4); P.blotch(g, w, h, 10, 'rgba(120,110,95,A)', 20, 60, .2, 5); }), { rough: 1 });
  // một khối liền: ống cao thẳng đứng -> gót -> bàn chân dài, mũi tròn; mặt cắt bàn chân dẹt
  const path = [[0, .47, -.02], [0, .3, -.012], [0, .16, -.005], [0, .09, .005], [0, .055, .04], [0, .048, .1], [0, .046, .17], [0, .045, .23], [0, .044, .27]];
  const boot = (seed) => { const rf = t => t < .5 ? .056 + t * .01 : t < .9 ? .061 : .061 * Math.sqrt(Math.max(.0004, 1 - ((t - .9) / .1) ** 2));
    const sx = t => t < .55 ? 1 : 1 - (t - .55) / .45 * .38, sy = t => t < .55 ? 1 : 1 + (t - .55) * .1;
    const m = P.sweep(path, t => rf(t) * (1 + Math.sin(t * 40 + seed) * .01), felt, { n: 64, rs: 22, sx, sy, caps: false, up: [1, 0, 0] });
    const b = P.g(m); // miệng ủng: viền dày + lòng tối
    const rim = P.torus(.057, .007, felt, 0, .47, -.02, TAU, 6, 24); rim.rotation.x = Math.PI / 2; b.add(rim);
    const hole = P.mesh(new THREE.CircleGeometry(.052, 24), P.basic('#0d0c0b'), 0, .474, -.02); hole.rotation.x = -Math.PI / 2; b.add(hole);
    // đế mòn sẫm (vết bẩn) + nếp nhăn cổ chân
    const sole = P.rbox(.11, .01, .28, .02, P.m('cloth', '#2e2a26', { rough: 1 }), 0, .005, .085); sole.scale.x = .92; sole.position.z = .1; b.add(sole);
    return b; };
  const b1 = boot(1); b1.position.set(-.1, 0, .06); b1.rotation.y = 1.5; G.add(b1);
  const b2 = boot(2); b2.position.set(-.04, 0, -.1); b2.rotation.y = 1.25; G.add(b2);
  // tất len gấp nằm cạnh: dẹt, có gót và cổ bo đỏ
  const wool = P.tm('cloth', P.tex('wool2', 128, 128, (g, w, h) => { g.fillStyle = '#9c9282'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,45,30,.4)'; g.lineWidth = 2; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 8); g.lineTo(x + 8, y); g.stroke(); } }), { rough: 1 });
  const red = P.m('cloth', '#8a2a20', { rough: 1 });
  const sock = (x, z, ry, seed) => { const s = P.g(); const pts = [[0, .009, -.09], [0, .009, 0], [.01, .009, .05], [.06, .009, .09], [.14, .009, .1]];
    s.add(P.sweep(pts, t => .036 * (t > .9 ? 1 - (t - .9) * 3 : 1) * (1 + Math.sin(t * 50 + seed) * .03), wool, { n: 36, rs: 14, sy: () => .28, caps: true, up: [0, 1, 0] }));
    const cuff = P.sweep([[0, .01, -.095], [0, .01, -.06]], () => .038, red, { n: 2, rs: 14, sy: () => .3, caps: true }); s.add(cuff);
    s.position.set(x, 0, z); s.rotation.y = ry; return s; };
  G.add(sock(.2, .16, -.6, 1), sock(.3, .08, -.4, 2));
  // nếp vải lều phía sau (ngữ cảnh lều)
  const tentT = P.fabricTex('tentgrey', '#6a6a5e', 151, 4); const wallM = P.tm('cloth', tentT, { rough: .95, side: THREE.DoubleSide, color: '#a8a8a0' });
  const wg = new THREE.PlaneGeometry(1.4, .7, 30, 6); { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * .025 + Math.sin(p.getX(i) * 5) * .03); wg.computeVertexNormals(); }
  const wall = K.mesh(wg, wallM); wall.position.set(.05, .35, -.28); wall.rotation.x = -.25; wall.userData.noFit = true; G.add(wall);
  return [G, { surface: 'canvas', backdrop: false, el: .3, az: .2, fit: .82, key: '#ffcf96', keyI: 3.2, keyDir: [-.7, .8, .6] }];
});

def('DC018', 'Nhật ký & máy ảnh Liên Xô 1950s', (K, P) => {
  const { THREE } = K, G = P.g();
  const clothT = P.fabricTex('diarycloth', '#3c4a3a', 181, 3);
  const nb = P.g(P.rbox(.15, .02, .21, .003, P.tm('cloth', clothT, { rough: .9 }), 0, .01, 0), P.box(.142, .016, .2, P.m('cloth', '#e6dcc0'), .004, .01, 0));
  nb.add(P.mesh(new THREE.PlaneGeometry(.07, .03).rotateX(-Math.PI / 2), P.paperMat(P.tex('diarylabel', 210, 90, (g, w, h) => { g.fillStyle = '#e4d8b4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.strokeRect(5, 5, w - 10, h - 10); P.hand(g, 'Nhật ký', 30, 58, 34, '#222', 182); })), 0, .0205, -.04));
  nb.position.set(-.06, 0, .02); nb.rotation.y = .25; G.add(nb);
  const cam = P.g(), chrome = P.m('metal', '#c8c8c4', { rough: .25 }), skin = P.tm('cloth', P.leatherTex('camskin', '#161616'), { rough: .7 });
  cam.add(P.rbox(.14, .056, .03, .008, skin, 0, .028, 0)); cam.add(P.rbox(.142, .012, .032, .004, chrome, 0, .061, 0)); cam.add(P.rbox(.142, .006, .032, .003, chrome, 0, .003, 0));
  cam.add(P.cyl(.02, .02, .008, chrome, .008, .03, .019, 28).rotateX(Math.PI / 2));
  const barrel = P.cyl(.014, .015, .022, P.m('metal', '#1c1c1c', { rough: .4 }), .008, .03, .034, 28); barrel.rotation.x = Math.PI / 2; cam.add(barrel);
  const ring = P.cyl(.0155, .0155, .006, chrome, .008, .03, .04, 28); ring.rotation.x = Math.PI / 2; cam.add(ring);
  const lensGlass = P.mesh(new THREE.CircleGeometry(.011, 20), new THREE.MeshPhysicalMaterial({ color: '#1a2030', roughness: .02, metalness: .4, clearcoat: 1 }), .008, .03, .0452); cam.add(lensGlass);
  [-.05, .052].forEach(x => cam.add(P.box(.011, .008, .002, P.m('dark', '#3a4050'), x, .06, .0165)));
  [[-.045, .07], [.04, .07]].forEach(([x, y]) => cam.add(P.cyl(.008, .008, .007, chrome, x, y, 0, 16))); cam.add(P.cyl(.005, .005, .004, chrome, .022, .069, 0, 12));
  cam.position.set(.07, 0, -.03); cam.rotation.y = -.4; G.add(cam);
  return [G, { surface: 'canvas', el: .5, az: .35, fit: .85, key: '#ffd0a0', keyI: 2 }];
});

def('DC019', 'Ba lô vải & gậy trượt tre', (K, P) => {
  const { THREE } = K, G = P.g();
  const can = P.tm('cloth', P.fabricTex('ruck', '#4a5034', 191, 3), { rough: .95 }), leather = P.m('cloth', '#3a2618');
  const body = P.rbox(.34, .44, .2, .08, can, 0, .22, 0, 4); { const p = body.geometry.attributes.position, r = K.rng(7);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); p.setZ(i, z * (1 + .25 * Math.cos(y * 6)) + (z > 0 ? Math.sin(p.getX(i) * 9) * .006 : 0)); p.setX(i, p.getX(i) * (1 - .12 * (y / .22 + 1) * .5)); } body.geometry.computeVertexNormals(); }
  G.add(body);
  const flap = P.rbox(.3, .05, .24, .025, can, 0, .44, .01, 3); flap.rotation.x = .12; G.add(flap); G.add(P.rbox(.28, .16, .03, .02, can, 0, .37, .125, 3));
  [-1, 1].forEach(s => { const p = P.rbox(.07, .16, .12, .03, can, s * .19, .16, .01, 3); G.add(p); G.add(P.box(.022, .2, .006, leather, s * .075, .33, .143)); G.add(P.rbox(.03, .022, .01, .003, P.m('metal', '#7a7a74'), s * .075, .25, .147)); });
  G.add(P.tube([[-.08, .42, -.1], [-.12, .3, -.15], [-.1, .1, -.13]], .016, leather, 12, 6)); G.add(P.tube([[.08, .42, -.1], [.12, .3, -.15], [.1, .1, -.13]], .016, leather, 12, 6));
  const bamboo = P.tm('wood', P.tex('bamboo', 64, 256, (g, w, h) => { g.fillStyle = '#b89a5e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = '#6a5228'; g.fillRect(0, y, w, 5); } P.speck(g, w, h, 200, 'rgba(60,40,10,.3)'); }), { rough: .5 });
  [[.28, -.1, .12], [.34, .05, -.08]].forEach(([x, z, rz]) => { const pole = P.g(P.cyl(.009, .007, 1.3, bamboo, 0, .65, 0, 10));
    const ring = P.torus(.05, .004, leather, 0, .1, 0, TAU, 6, 24); ring.rotation.x = Math.PI / 2; pole.add(ring); [0, 1].forEach(k => { const c = P.box(.1, .003, .006, leather, 0, .1, 0); c.rotation.y = k * Math.PI / 2; pole.add(c); });
    pole.add(P.tube([[0, 1.25, 0], [.03, 1.15, .01], [0, 1.1, 0]], .004, leather, 8, 4)); pole.position.set(x, 0, z); pole.rotation.z = rz; G.add(pole); });
  return [G, { ...P.SNOW, el: .25, az: .5, fit: .9 }];
});

def('DC020', 'Vali da cổ', (K, P) => {
  const { THREE } = K, G = P.g(), lt = P.leatherTex('suitcase', '#6a3e22'), lm = P.tm('wood', lt, { rough: .5 }), brass = P.m('metal', '#b9944c', { rough: .3 }), dk = P.tm('wood', P.leatherTex('strap', '#3a2012', 44), { rough: .6 });
  G.add(P.rbox(.6, .19, .38, .03, lm, 0, .095, 0, 3));
  G.add(P.box(.604, .012, .384, dk, 0, .13, 0));
  [-1, 1].forEach(s => { G.add(P.box(.035, .193, .386, dk, s * .17, .096, 0)); const b = P.box(.025, .03, .006, brass, s * .17, .13, .194); G.add(b); });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const c = P.mesh(new THREE.SphereGeometry(.035, 10, 8, 0, Math.PI / 2, 0, Math.PI / 2), brass, sx * .27, .16, sz * .16); c.rotation.y = sx > 0 ? (sz > 0 ? 0 : Math.PI / 2) : (sz > 0 ? -Math.PI / 2 : Math.PI); c.scale.set(1, .9, 1); G.add(c); });
  [-1, 1].forEach(s => { G.add(P.rbox(.04, .028, .014, .004, brass, s * .1, .13, .192)); });
  G.add(P.tube([[-.07, .19, 0], [-.06, .22, 0], [.06, .22, 0], [.07, .19, 0]], .012, dk, 16, 8));
  [-.075, .075].forEach(x => G.add(P.box(.025, .01, .04, brass, x, .192, 0)));
  const tag = P.mesh(new THREE.PlaneGeometry(.06, .035), P.paperMat(P.tex('lugtag', 128, 76, (g, w, h) => { g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, w, h); P.hand(g, 'Hành lý', 10, 46, 24, '#222', 201); })), .12, .17, .21); tag.rotation.set(-.2, .3, .25); G.add(tag);
  return [G, { surface: 'floor', el: .3, az: .55, fit: .85 }];
});
