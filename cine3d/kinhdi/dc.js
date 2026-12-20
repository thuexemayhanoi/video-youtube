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
  const felt = P.tm('cloth', P.tex('feltboot3', 256, 256, (g, w, h) => { g.fillStyle = '#625c52'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 16000, 'rgba(210,200,180,.15)', 1, 2); P.speck(g, w, h, 10000, 'rgba(20,15,10,.22)', 1, 2.5); P.blotch(g, w, h, 14, 'rgba(160,150,130,A)', 15, 50, .2, 6); P.blotch(g, w, h, 6, 'rgba(30,25,20,A)', 20, 50, .25, 7); }), { rough: 1 });
  // một khối liền: ống dày hơi loe -> gót -> bàn chân mũi tròn hơi vểnh; mặt cắt bàn chân dẹt
  const path = [[0, .38, -.022], [0, .27, -.016], [0, .16, -.006], [0, .095, .006], [0, .066, .045], [0, .06, .1], [0, .058, .16], [0, .056, .21], [0, .058, .25]];
  const boot = (seed) => { const rf = t => t < .5 ? .072 - t * .014 : t < .88 ? .066 : .066 * Math.sqrt(Math.max(.0004, 1 - ((t - .88) / .12) ** 2));
    const sx = t => t < .55 ? 1 : 1 - (t - .55) / .45 * .36, sy = t => t < .55 ? 1 : 1 + (t - .55) * .12;
    const b = P.g(P.sweep(path, t => rf(t) * (1 + Math.sin(t * 23 + seed) * .018 + Math.sin(t * 61 + seed * 2) * .006 + (t > .3 && t < .52 ? Math.max(0, Math.sin(t * 95 + seed)) * .05 : 0)), felt, { n: 64, rs: 24, sx, sy, caps: false, up: [1, 0, 0] }));
    const rim = P.torus(.07, .011, felt, 0, .38, -.022, TAU, 8, 28); rim.rotation.x = Math.PI / 2; b.add(rim);
    const hole = P.mesh(new THREE.CircleGeometry(.064, 24), P.basic('#0d0c0b'), 0, .384, -.022); hole.rotation.x = -Math.PI / 2; b.add(hole);
    const sole = P.rbox(.1, .012, .29, .02, P.m('cloth', '#2b2622', { rough: 1 }), 0, .006, .11); b.add(sole);
    return b; };
  const b1 = boot(1); b1.position.set(-.08, 0, .02); b1.rotation.y = 1.3; G.add(b1);
  const b2 = boot(2); b2.position.set(.08, 0, -.1); b2.rotation.y = 1.05; b2.rotation.z = .04; G.add(b2);
  // tất len kem gân dọc, phồng, gấp chữ L (không màu đỏ)
  const wool = P.tm('cloth', P.tex('wool3', 128, 128, (g, w, h) => { g.fillStyle = '#c4b89e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(80,65,45,.28)'; g.fillRect(x, 0, 3, h); } P.speck(g, w, h, 1500, 'rgba(60,45,30,.2)', 1, 3); }), { rough: 1 });
  const band = P.m('cloth', '#5a5a5e', { rough: 1 });
  const sock = (x, z, ry, seed) => { const s = P.g(); const pts = [[0, .014, -.11], [0, .014, -.02], [.012, .014, .04], [.06, .014, .08], [.15, .014, .09]];
    s.add(P.sweep(pts, t => .04 * (t > .9 ? 1 - (t - .9) * 4 : 1) * (1 + Math.sin(t * 50 + seed) * .03), wool, { n: 40, rs: 16, sy: () => .42, caps: true, up: [0, 1, 0] }));
    s.add(P.sweep([[0, .015, -.112], [0, .015, -.085]], () => .042, band, { n: 2, rs: 16, sy: () => .44, caps: true }));
    s.position.set(x, 0, z); s.rotation.y = ry; return s; };
  G.add(sock(-.02, .2, -.5, 1), sock(.09, .17, -.25, 2));
  // ngữ cảnh lều: hai vách vải dốc + đường may
  const wallM = P.tm('cloth', P.fabricTex('tentgrey', '#6a6a5e', 151, 4), { rough: .95, side: THREE.DoubleSide, color: '#707068' });
  [-1, 1].forEach(s => { const wg = new THREE.PlaneGeometry(1.2, 1.0, 30, 10), p = wg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 13 + s) * .02 + Math.sin(p.getY(i) * 6) * .015); wg.computeVertexNormals();
    const w = K.mesh(wg, wallM); w.position.set(s * .5, .45, -.55); w.rotation.set(0, s * .4, s * .55); w.userData.noFit = true; G.add(w); });
  const lamp = new THREE.PointLight('#ffb060', .9, 2.5, 2); lamp.position.set(.4, .5, .3); G.add(lamp);
  return [G, { surface: 'canvas', backdrop: false, el: .28, az: .35, fit: .95, key: '#ffcf96', keyI: 3, keyDir: [-.6, .75, .6], rimI: 1.4 }];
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

// ======================================================================= LÔ 2 · DC021–DC040
// mép giấy rách: alphaMap răng cưa
const tornAlpha = (P, key, seed = 1) => P.tex('torn_' + key, 256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath();
  let rr = seed * 9301 % 233280; const rnd = () => (rr = (rr * 9301 + 49297) % 233280) / 233280;
  g.moveTo(6, 8 + rnd() * 6); for (let x = 6; x < w - 6; x += 6) g.lineTo(x, 4 + rnd() * 10); for (let y = 8; y < h - 8; y += 6) g.lineTo(w - 4 - rnd() * 10, y);
  for (let x = w - 6; x > 6; x -= 6) g.lineTo(x, h - 4 - rnd() * 10); for (let y = h - 8; y > 8; y -= 6) g.lineTo(4 + rnd() * 10, y); g.closePath(); g.fill(); }, { srgb: false });

def('DC021', "Sách thơ & mẩu giấy 'Tamám Shud'", (K, P) => {
  const { THREE } = K, G = P.g();
  const cover = P.tex('poetcover', 360, 512, (g, w, h) => { g.fillStyle = '#2b3a2c'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 3000, 'rgba(0,0,0,.25)', 2, 3); P.blotch(g, w, h, 12, 'rgba(200,190,150,A)', 30, 120, .12, 4);
    g.strokeStyle = '#b8964e'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48); g.strokeRect(32, 32, w - 64, h - 64);
    g.fillStyle = '#c9a75a'; g.textAlign = 'center'; g.font = 'bold 34px "DejaVu Serif"'; g.fillText('THƠ CỔ', w / 2, 170); g.fillText('BA TƯ', w / 2, 214); g.font = 'italic 20px "DejaVu Serif"'; g.fillText('tuyển tập', w / 2, 260);
    g.beginPath(); g.arc(w / 2, 340, 34, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 14, 340 + Math.sin(a) * 14); g.lineTo(w / 2 + Math.cos(a) * 30, 340 + Math.sin(a) * 30); g.stroke(); }
    P.edgeBurn(g, w, h, 'rgba(0,0,0,A)', .55); });
  const bk = P.g(); const cm = new THREE.MeshStandardMaterial({ map: cover, roughness: .8 }), cloth = P.m('wood', '#26332a'), pages = P.tm('wood', P.tex('pageedge', 64, 64, (g, w, h) => { g.fillStyle = '#d9cba4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,90,50,${.1 + (y * 37 % 10) / 60})`; g.fillRect(0, y, w, 1); } }), { rough: .9 });
  bk.add(P.box(.14, .004, .2, [cloth, cloth, cm, cloth, cloth, cloth], 0, .026, 0)); bk.add(P.box(.14, .004, .2, cloth, 0, .002, 0)); bk.add(P.box(.134, .02, .194, pages, .002, .014, 0)); bk.add(P.cyl(.012, .012, .2, cloth, -.068, .014, 0, 12).rotateX(Math.PI / 2));
  bk.rotation.y = .3; bk.position.set(-.04, 0, 0); G.add(bk);
  const scrap = P.tex('tamamshud', 256, 128, (g, w, h) => { P.paperBase(g, w, h, { color: '#e4dcc4', age: .4, seed: 211, fibers: false }); g.fillStyle = '#1a1a1a'; g.font = 'italic 46px "Liberation Serif"'; g.textAlign = 'center'; g.fillText('Tamám Shud', w / 2, 80); });
  const sm = new THREE.MeshStandardMaterial({ map: scrap, alphaMap: tornAlpha(P, 'ts', 3), alphaTest: .5, roughness: .9, side: THREE.DoubleSide, color: '#d6cfbf' });
  const s = P.sheet(.07, .035, sm, { seed: 9, curl: .05, lift: .002, seg: 6 }); s.position.set(.1, 0, .07); s.rotation.y = -.25; G.add(s);
  return [G, { surface: 'desk', el: .8, az: .35, fit: .85 }];
});

def('DC022', 'Bao thuốc & hộp diêm 1940s', (K, P) => {
  const { THREE } = K, G = P.g();
  const pack = P.tex('cigpack', 256, 360, (g, w, h) => { g.fillStyle = '#b9a77a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a1e1a'; g.fillRect(0, h * .3, w, h * .32); g.fillStyle = '#e8dcb8'; g.textAlign = 'center'; g.font = 'bold 38px "DejaVu Serif"'; g.fillText('No. 20', w / 2, h * .44);
    g.font = '17px "DejaVu Serif"'; g.fillText('THUỐC LÁ THƯỢNG HẠNG', w / 2, h * .55); g.fillStyle = '#3a2a18'; g.font = 'italic 20px "DejaVu Serif"'; g.fillText('hai mươi điếu', w / 2, h * .8); g.strokeStyle = '#6a1e1a'; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20); P.edgeBurn(g, w, h, 'rgba(60,40,10,A)', .35); });
  const pm = new THREE.MeshStandardMaterial({ map: pack, roughness: .7 }), side = P.m('wood', '#a8966c');
  // bao nằm ngửa, nắp mở lộ giấy bạc và 2 điếu
  const pk = P.g(P.box(.055, .022, .085, [side, side, pm, side, side, side], 0, .011, 0)); pk.rotation.y = .3; pk.position.set(-.04, 0, 0); G.add(pk);
  pk.add(P.box(.05, .004, .02, P.m('metal', '#c9c9c0', { rough: .35 }), 0, .023, -.033));
  [-1, 1].forEach((s, i) => { const c = P.g(P.cyl(.0042, .0042, .07, P.m('cloth', '#efe9dc'), 0, 0, 0, 10), P.cyl(.0043, .0043, .02, P.m('cloth', '#c9a56a'), 0, -.025, 0, 10)); c.rotation.x = Math.PI / 2; c.position.set(s * .01, .027, -.035 - i * .012); pk.add(c); });
  const mb = P.tex('matchbox', 256, 160, (g, w, h) => { g.fillStyle = '#d7c48a'; g.fillRect(0, 0, w, h); g.fillStyle = '#20304a'; g.beginPath(); g.arc(w * .5, h * .5, 46, 0, 7); g.fill(); g.fillStyle = '#d7c48a'; g.font = 'bold 30px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('DIÊM', w / 2, h * .56); P.edgeBurn(g, w, h, 'rgba(60,40,10,A)', .3); });
  const strike = P.noiseTex('strike', '#5a3020', .35), mbm = new THREE.MeshStandardMaterial({ map: mb, roughness: .8 }), sm = new THREE.MeshStandardMaterial({ map: strike, roughness: 1 }), wm = P.m('wood', '#c9b089');
  const box = P.g(); box.add(P.box(.036, .014, .052, [sm, sm, mbm, wm, wm, wm], 0, .007, 0));
  const tray = P.g(P.box(.034, .002, .05, wm, 0, -.005, 0), P.box(.034, .012, .002, wm, 0, 0, .024), P.box(.034, .012, .002, wm, 0, 0, -.024), P.box(.002, .012, .05, wm, .016, 0, 0), P.box(.002, .012, .05, wm, -.016, 0, 0));
  for (let i = 0; i < 9; i++) { const m = P.g(P.box(.002, .002, .042, P.m('wood', '#e0cfa8'), 0, 0, 0), P.mesh(new THREE.SphereGeometry(.0022, 6, 5), P.m('plastic', '#7a1a12'), 0, 0, .021)); m.scale.set(1, 1.3, 1); m.position.set(-.013 + i * .0032, .001 + (i % 2) * .002, 0); tray.add(m); }
  tray.position.set(0, .008, .035); box.add(tray); box.position.set(.07, 0, .01); box.rotation.y = -.4; G.add(box);
  const lone = P.g(P.box(.002, .002, .042, P.m('wood', '#e0cfa8')), P.mesh(new THREE.SphereGeometry(.0024, 6, 5), P.m('plastic', '#2a2018'), 0, 0, .021)); lone.position.set(.01, .0012, .07); lone.rotation.y = 1.1; G.add(lone);
  return [G, { surface: 'desk', el: .7, az: .4, fit: .82 }];
});

def('DC023', 'Quần áo cắt nhãn & kéo nhỏ', (K, P) => {
  const { THREE } = K, G = P.g();
  const fab = P.tm('cloth', P.fabricTex('shirt2', '#8a96a6', 232, 2), { rough: .95, color: '#9aa8ba' });
  // áo gấp: khối có độ dày, nếp gấp ngang, nếp nhăn mặt trên
  const body = P.rbox(.3, .045, .36, .014, fab, 0, .0225, 0, 4); { const p = body.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (p.getY(i) > .01) p.setY(i, p.getY(i) + Math.sin(x * 34 + z * 6) * .0022 + Math.sin(z * 25) * .0018 - Math.exp(-((z - .07) ** 2) / .0002) * .004); } body.geometry.computeVertexNormals(); } G.add(body);
  G.add(P.box(.024, .003, .3, fab, 0, .046, .02));
  for (let i = 0; i < 5; i++) G.add(P.cyl(.0055, .0055, .003, P.m('plastic', '#e2ddd0'), 0, .048, -.09 + i * .055, 14));
  const pocket = P.box(.07, .002, .075, fab, -.075, .0465, -.06); G.add(pocket); G.add(P.box(.07, .003, .004, P.m('cloth', '#6e7a8a'), -.075, .047, -.097));
  // cổ áo: đai đứng + hai vạt, lòng cổ tối
  const bandC = P.torus(.058, .013, fab, 0, .056, -.125, Math.PI, 8, 22); bandC.rotation.x = Math.PI / 2; bandC.scale.set(1, .7, .9); G.add(bandC);
  const inner = P.mesh(new THREE.CircleGeometry(.05, 20, 0, Math.PI), P.m('cloth', '#3a4250'), 0, .05, -.125); inner.rotation.x = -Math.PI / 2; G.add(inner);
  [-1, 1].forEach(s => { const fl = P.rbox(.08, .008, .055, .004, fab, s * .036, .054, -.098, 2); fl.rotation.y = s * .55; fl.rotation.z = -s * .08; G.add(fl); });
  // gốc nhãn bị cắt: dải vải trắng ngắn tua sợi + chỉ thừa
  const stub = P.tex('labelstub', 128, 48, (g, w, h) => { g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, 24); g.strokeStyle = '#efe9dc'; g.lineWidth = 2; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(4 + i * 6, 24); g.lineTo(4 + i * 6 + (i % 3) - 1, 30 + (i % 5) * 3); g.stroke(); } }, { srgb: true });
  const st = P.mesh(new THREE.PlaneGeometry(.04, .015), new THREE.MeshStandardMaterial({ map: stub, transparent: true, alphaTest: .1, roughness: 1, side: THREE.DoubleSide }), 0, .062, -.15); st.rotation.x = -.6; G.add(st);
  const thread = P.m('cloth', '#f2eee4'); G.add(P.tube([[.005, .062, -.148], [.02, .05, -.17], [.03, .047, -.19]], .0008, thread, 8, 3), P.tube([[-.01, .062, -.148], [-.025, .049, -.175]], .0008, thread, 6, 3));
  // kéo may: lưỡi ép đùn, vòng cầm, đinh tán
  const steel = new THREE.MeshPhysicalMaterial({ color: '#c8ccd0', metalness: 1, roughness: .22 }), sc = P.g();
  const bs = new THREE.Shape(); bs.moveTo(0, -.004); bs.lineTo(.085, -.0005); bs.quadraticCurveTo(.088, .001, .084, .0025); bs.lineTo(0, .0065); bs.lineTo(-.014, .005); bs.lineTo(-.014, -.004);
  const bg = new THREE.ExtrudeGeometry(bs, { depth: .002, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 1 }); bg.rotateX(-Math.PI / 2);
  [-1, 1].forEach(s => { const half = P.g(K.mesh(bg, steel)); half.add(P.tube([[-.012, 0, 0], [-.024, 0, s * .006], [-.03, 0, s * .012]], .0025, steel, 8, 6)); const ring = P.torus(.012, .0028, steel, -.042, 0, s * .016, TAU, 8, 22); ring.rotation.x = Math.PI / 2; half.add(ring);
    half.scale.z = s; half.rotation.y = s * .12; half.position.y = .0035 + (s > 0 ? .0024 : 0); sc.add(half); });
  sc.add(P.cyl(.0035, .0035, .007, steel, 0, .006, 0, 12));
  sc.scale.setScalar(1.7); sc.position.set(.06, 0, .28); sc.rotation.y = .5; G.add(sc);
  [[-.04, .25, .4], [.0, .31, -.3], [.17, .2, 1]].forEach(([x, z, r]) => { const c = P.box(.012, .0008, .007, P.m('cloth', '#efe9dc'), x, .0006, z); c.rotation.y = r; G.add(c); });
  return [G, { surface: 'desk', el: .6, az: .3, fit: .95, keyI: 2.6, keyDir: [-.6, .7, .5], rimI: 1.3 }];
});

def('DC024', 'Hộ chiếu không ảnh & tóc giả', (K, P) => {
  const { THREE } = K, G = P.g();
  const pp = (col, seed, label) => P.tex('passport70_' + seed, 256, 360, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); P.speck(g, w, h, 2500, 'rgba(0,0,0,.22)', 1.6, seed); g.fillStyle = 'rgba(214,190,120,.95)'; g.strokeStyle = 'rgba(214,190,120,.95)'; g.textAlign = 'center';
    g.font = 'bold 22px "DejaVu Serif"'; g.fillText(label, w / 2, 64); g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 170, 44, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, 170, 34, 0, 7); g.stroke(); g.font = 'bold 34px "DejaVu Serif"'; g.fillText('✦', w / 2, 182);
    g.font = 'bold 26px "DejaVu Serif"'; g.fillText('PASSEPORT', w / 2, 278); g.font = '20px "DejaVu Serif"'; g.fillText('PASSPORT', w / 2, 306); P.edgeBurn(g, w, h, 'rgba(0,0,0,A)', .45); });
  [['#5a1a22', 1, 'RÉPUBLIQUE'], ['#1a2a4a', 2, 'ÉTAT FÉDÉRAL'], ['#1f3a2a', 3, 'ROYAUME']].forEach(([c, sd, lb], i) => {
    const m = new THREE.MeshStandardMaterial({ map: pp(c, sd, lb), roughness: .55 }), sideM = P.m('wood', c), pg = P.m('wood', '#e6dfcc');
    const b = P.g(P.box(.088, .002, .125, [sideM, sideM, m, sideM, sideM, sideM], 0, .008, 0), P.box(.086, .006, .122, pg, .001, .004, 0), P.box(.088, .002, .125, sideM, 0, .001, 0));
    b.scale.setScalar(1.35); b.position.set(-.15 + i * .085, i * .0005, .12 - i * .01); b.rotation.y = .35 - i * .3; G.add(b); });
  const info = P.tex('ppinfo2', 360, 256, (g, w, h) => { g.fillStyle = '#e4dccb'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,140,160,.25)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(w / 2, h / 2, 10 + i * 6, 0, 7); g.stroke(); }
    g.strokeStyle = '#666'; g.setLineDash([4, 3]); g.strokeRect(20, 40, 100, 130); g.setLineDash([]); g.fillStyle = '#888'; g.font = '12px "DejaVu Sans"'; g.fillText('PHOTO', 46, 110);
    g.fillStyle = '#333'; g.font = '13px "DejaVu Sans Mono"'; ['Nom / Surname: ———', 'Prénoms: ———', 'Né le / Born: 19——', 'Lieu / Place: ———'].forEach((t, i) => g.fillText(t, 140, 60 + i * 30)); });
  const op = P.sheet(.17, .12, P.paperMat(info), { seed: 24, curl: .02, lift: .006 }); op.scale.setScalar(1.2); op.position.set(-.02, 0, .29); op.rotation.y = -.15; G.add(op); G.add(P.box(.204, .004, .146, P.m('wood', '#1a2a4a'), -.02, .002, .29).rotateY(-.15));
  // giá tóc giả gỗ tiện + mái tóc rủ (lưới tham số, sợi bằng texture)
  const wood = P.tm('wood', P.woodTex('wigstand', '#8a6a44', '#3a2814', { seed: 241, w: 128, h: 256 }), { rough: .5 });
  const stand = P.g(P.lathe([[0, 0], [.07, 0], [.072, .012], [.04, .02], [.012, .03], [.01, .12], [0, .12]], wood, 24)); const head = P.mesh(new THREE.SphereGeometry(.065, 24, 18), wood, 0, .17, 0); head.scale.set(.9, 1.2, 1); stand.add(head);
  const hairT = P.tex('wighair2', 512, 256, (g, w, h) => { g.fillStyle = '#3a2214'; g.fillRect(0, 0, w, h); const r = K.rng(5); for (let i = 0; i < 3000; i++) { const x = r() * w; g.strokeStyle = `rgba(${80 + r() * 60},${48 + r() * 30},${24 + r() * 18},${.25 + r() * .5})`; g.lineWidth = .8 + r(); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * .4, x - 6, h * .7, x + (r() - .5) * 14, h); g.stroke(); } });
  const hm = new THREE.MeshPhysicalMaterial({ map: hairT, roughness: .55, sheen: .5, sheenColor: new THREE.Color('#8a6040'), side: THREE.DoubleSide, color: '#b89880' });
  const nu = 72, nv = 24, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * TAU, v = j / nv; const front = Math.max(0, Math.cos(u)); const L = 1 - front ** 4 * .5; const vv = v * L;
    const el = Math.PI / 2 * (1 - Math.min(1, vv * 1.6)); const R0 = .066 + .006 * Math.sin(u * 3); let r = Math.cos(el) * R0, y = .17 + Math.sin(el) * .086;
    if (vv > .62) { r = R0 + (vv - .62) * .09; y = .17 - (vv - .62) * .3; } r += Math.sin(u * 38) * .0016 * vv + Math.sin(u * 9 + vv * 6) * .004 * vv + .004;
    pos.push(Math.sin(u) * r * .95, y, Math.cos(u) * r * 1.02); uv.push(i / nu * 3, 1 - v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
  stand.add(K.mesh(hg, hm)); stand.position.set(.13, 0, -.04); stand.rotation.y = .5; G.add(stand);
  return [G, { surface: 'desk', el: .5, az: .3, fit: .98, aimY: .06, keyI: 2.6, keyDir: [-.6, .7, .6], rimI: 1.5 }];
});

def('DC025', 'Phiếu đăng ký khách sạn', (K, P) => {
  const { THREE } = K, G = P.g();
  const t = P.tex('hotelcard', 512, 340, (g, w, h) => { P.paperBase(g, w, h, { color: '#ece6d4', age: .35, seed: 251 }); g.fillStyle = '#2a2a2a'; g.font = 'bold 26px "DejaVu Serif"'; g.fillText('GUEST REGISTRATION', 24, 40); g.font = '14px "DejaVu Sans"'; g.fillText('Phiếu đăng ký lưu trú · No. 0117', 24, 62);
    g.strokeStyle = 'rgba(40,40,40,.7)'; g.lineWidth = 1.2; [['Họ tên / Name', 110], ['Quốc tịch / Nationality', 160], ['Ngày đến / Arrival', 210], ['Phòng / Room', 260], ['Chữ ký / Signature', 310]].forEach(([l, y], i) => {
      g.fillStyle = '#444'; g.font = '13px "DejaVu Sans"'; g.fillText(l, 24, y - 22); g.beginPath(); g.moveTo(24, y); g.lineTo(w - 24, y); g.stroke();
      P.scribble(g, 40, y - 4, i === 3 ? 60 : 230 + i * 20, 1, 20, 'rgba(25,35,80,.75)', 252 + i); });
    P.blotch(g, w, h, 4, 'rgba(25,35,80,A)', 20, 60, .2, 9); });
  const c = P.sheet(.2, .133, P.paperMat(t), { seed: 25, wave: .1 }); c.rotation.y = .15; G.add(c);
  const pen = P.g(P.cyl(.005, .006, .13, P.m('dark', '#1a1a1a'), 0, 0, 0, 12), P.cyl(.0055, .0055, .02, P.m('metal', '#c9b07a'), 0, .03, 0, 12), P.cone(.005, .015, P.m('metal', '#c9b07a'), 0, -.072, 0, 12)); pen.children[2].rotation.x = Math.PI;
  pen.rotation.set(Math.PI / 2, 0, .9); pen.position.set(.09, .006, .07); G.add(pen);
  const bell = P.g(P.lathe([[0, 0], [.03, 0], [.03, .004], [.026, .012], [.018, .026], [.006, .03], [0, .031]], P.m('metal', '#c8c2b0', { rough: .2 }), 24), P.cyl(.003, .003, .01, P.m('metal', '#999'), 0, .035, 0, 8));
  bell.position.set(-.13, 0, -.07); G.add(bell);
  const key = P.g(P.cyl(.003, .003, .05, P.m('metal', '#a8854a'), 0, 0, 0, 8).rotateZ(Math.PI / 2), P.rbox(.03, .006, .045, .01, P.m('wood', '#6a1e1a'), .04, 0, 0)); key.position.set(-.06, .004, .09); key.rotation.y = .5; G.add(key);
  return [G, { surface: 'desk', el: .8, az: .2, fit: .9 }];
});

def('DC026', 'Chùm chìa khóa cũ', (K, P) => {
  const { THREE } = K, G = P.g(), iron = P.tm('metal', P.rustTex('keys', '#45403a', .7), { rough: .7, metal: .8 }), brass = P.m('metal', '#a8854a', { rough: .4 });
  const ring = P.torus(.035, .003, brass, 0, .003, 0, TAU, 8, 40); ring.rotation.x = Math.PI / 2; G.add(ring);
  for (let i = 0; i < 5; i++) { const a = -.9 + i * .45, L = .07 + (i % 3) * .015, k = P.g();
    const bow = P.torus(.011, .0028, iron, 0, 0, 0, TAU, 6, 16); bow.rotation.x = Math.PI / 2; k.add(bow);
    k.add(P.cyl(.0028, .0028, L, iron, 0, 0, -.011 - L / 2, 8).rotateX(Math.PI / 2));
    k.add(P.box(.004, .003, .003, iron, 0, 0, -.015)); k.add(P.box(.012 + (i % 2) * .004, .003, .008, iron, .007, 0, -.011 - L + .006)); k.add(P.box(.006, .003, .003, iron, .01, 0, -.011 - L + .012));
    k.position.set(Math.cos(a) * .035, .004 + i * .0035, Math.sin(a) * .035); k.rotation.y = -a - Math.PI / 2 + (i - 2) * .08; G.add(k); }
  return [G, { surface: 'desk', el: .85, az: .4, fit: .85 }];
});

def('DC027', 'Cửa sập gác mái & thang gỗ', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('attic', '#6a4a2c', '#2e1e10', { seed: 27, planks: 6 }), { rough: .8 }), iron = P.tm('metal', P.rustTex('hatch', '#2a2826', .5), { rough: .6, metal: .8 });
  const H = 2.4, nf = m => { m.traverse(o => o.userData.noFit = true); return m; };
  const plaster = P.tm('stone', P.wallTex('plaster'), { rough: 1, color: '#8a8478' });
  // trần lớn có ô mở 0,6 × 1,0 (không tính vào khung)
  const ceil = P.g(P.box(4, .06, 9, wood, -2.3, 0, 0), P.box(4, .06, 9, wood, 2.3, 0, 0), P.box(.6, .06, 4, wood, 0, 0, -2.5), P.box(.6, .06, 4, wood, 0, 0, 2.5));
  ceil.position.y = H; G.add(nf(ceil));
  // khung ô cửa + bên trong gác tối, có ánh lạnh hắt xuống
  const frame = P.g(P.box(.68, .1, .06, wood, 0, -.02, -.53), P.box(.68, .1, .06, wood, 0, -.02, .53), P.box(.06, .1, 1.12, wood, -.33, -.02, 0), P.box(.06, .1, 1.12, wood, .33, -.02, 0)); frame.position.y = H; G.add(frame);
  const attic = P.g(P.box(1.6, .02, 2, P.basic('#08080a'), 0, H + .7, 0)); [[-.8, 0], [.8, 0]].forEach(([x]) => attic.add(P.box(.02, .7, 2, P.m('wood', '#1c140c'), x, H + .35, 0))); attic.add(P.box(.08, .08, 2, P.m('wood', '#2a1c10'), 0, H + .55, 0)); G.add(nf(attic));
  const shaft = new THREE.SpotLight('#9fb0d0', 6, 5, .7, .6, 1.5); shaft.position.set(.3, H + .65, -.4); shaft.target.position.set(0, 0, .4); G.add(shaft, shaft.target);
  // nắp gỗ đai sắt, then cài, treo bản lề, mở rủ xuống
  const door = P.g(P.box(.56, .035, .98, wood, .28, 0, 0)); door.add(P.box(.5, .012, .05, iron, .28, -.023, -.35)); door.add(P.box(.5, .012, .05, iron, .28, -.023, .35));
  door.add(P.cyl(.008, .008, .12, iron, .5, -.03, .1, 8).rotateZ(Math.PI / 2)); door.add(P.box(.04, .02, .03, iron, .44, -.03, .1)); [-.35, .35].forEach(z => door.add(P.cyl(.012, .012, .06, iron, 0, 0, z, 8).rotateX(Math.PI / 2)));
  door.scale.x = -1; door.position.set(.31, H - .03, 0); door.rotation.z = 1.42; G.add(door);
  const bolt = P.g(P.box(.05, .012, .18, iron, 0, 0, 0), P.cyl(.011, .011, .24, iron, 0, -.014, .02, 10).rotateX(Math.PI / 2), P.box(.012, .03, .012, iron, .012, -.03, -.03), P.box(.05, .02, .03, iron, 0, -.01, .17)); bolt.position.set(-.3, H - .08, .15); G.add(bolt);
  // tường góc
  const bw = P.mesh(new THREE.PlaneGeometry(9, H), plaster, 0, H / 2, -1.6); G.add(nf(bw)); const rw = P.mesh(new THREE.PlaneGeometry(9, H), plaster, 3.2, H / 2, 0); rw.rotation.y = -Math.PI / 2; G.add(nf(rw)); const lw = P.mesh(new THREE.PlaneGeometry(4, H), plaster, -1.9, H / 2, 0); lw.rotation.y = Math.PI / 2; G.add(nf(lw));
  G.add(nf(P.box(6, .1, .02, wood, 0, .05, -1.59)));
  // thang tựa mép ô cửa
  const lad = P.g(); [-.21, .21].forEach(x => lad.add(P.box(.075, 2.55, .045, wood, x, 1.275, 0))); for (let i = 0; i < 8; i++) lad.add(P.box(.42, .04, .07, wood, 0, .28 + i * .29, .0));
  lad.position.set(.05, 0, 1.0); lad.rotation.x = -.2; G.add(lad);
  const bulb = new THREE.PointLight('#ffb870', 8, 8, 2); bulb.position.set(-.9, 1.8, .4); G.add(bulb); G.add(nf(P.mesh(new THREE.SphereGeometry(.04, 10, 8), P.glow('#ffcf90', 3), -.9, 1.8, .4))); G.add(nf(P.cyl(.003, .003, .58, P.m('dark', '#111'), -.9, 2.11, .4, 4)));
  return [G, { surface: 'floor', backdrop: false, el: -.28, aimY: 1.12, az: .35, fit: .98, light: { sunI: .4, fill: .3 }, keyI: 3, keyDir: [.5, .6, .7], rimI: 1.2 }];
});

def('DC028', 'Máy hát quay tay 1919', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('gramo', '#5a2a14', '#2a1006', { seed: 28 }), { rough: .35 }), brass = P.m('metal', '#c29a4e', { rough: .25 });
  G.add(P.rbox(.32, .14, .32, .01, wood, 0, .07, 0)); G.add(P.box(.34, .02, .34, wood, 0, .145, 0)); G.add(P.box(.34, .015, .34, wood, 0, .007, 0));
  const rec = P.tex('shellac', 256, 256, (g, w, h) => { g.fillStyle = '#0c0c0c'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.06)'; for (let r = 50; r < 126; r += 2) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
    g.fillStyle = '#7a2a1e'; g.beginPath(); g.arc(128, 128, 42, 0, 7); g.fill(); g.fillStyle = '#e8d8a8'; g.font = 'bold 13px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('BẢN THU 1919', 128, 120); g.font = '10px "DejaVu Serif"'; g.fillText('78 vòng/phút', 128, 142); });
  G.add(P.cyl(.13, .13, .012, P.m('cloth', '#3a1a12'), 0, .158, 0, 40)); const disc = P.mesh(new THREE.CircleGeometry(.125, 48), new THREE.MeshPhysicalMaterial({ map: rec, roughness: .25, clearcoat: .8 }), 0, .1655, 0); disc.rotation.x = -Math.PI / 2; G.add(disc);
  G.add(P.cyl(.004, .004, .02, brass, 0, .17, 0, 8));
  G.add(P.tube([[.14, .2, -.12], [.13, .22, -.05], [.07, .2, .03], [.05, .18, .05]], .006, brass, 16, 8)); G.add(P.cyl(.014, .014, .02, brass, .05, .175, .05, 16));
  G.add(P.cyl(.015, .02, .06, brass, .14, .18, -.12, 12));
  const horn = P.lathe([[.008, 0], [.012, .1], [.02, .2], [.04, .3], [.08, .38], [.15, .44], [.2, .46]], new THREE.MeshPhysicalMaterial({ color: '#c29a4e', metalness: 1, roughness: .25, side: THREE.DoubleSide }), 40);
  horn.rotation.set(-1.2, 0, -.4); horn.position.set(.14, .2, -.12); G.add(horn);
  const crank = P.g(P.cyl(.005, .005, .08, brass, 0, 0, 0, 8).rotateZ(Math.PI / 2), P.box(.01, .06, .01, brass, .04, -.03, 0), P.cyl(.008, .008, .03, wood, .055, -.06, 0, 8).rotateZ(Math.PI / 2)); crank.position.set(.2, .08, .05); G.add(crank);
  return [G, { surface: 'desk', el: .3, az: .7, fit: .9 }];
});

def('DC029', 'Kèn trumpet & clarinet cũ trong hộp đàn', (K, P) => {
  const { THREE } = K, G = P.g();
  const brassT = P.tex('brassold', 256, 256, (g, w, h) => { g.fillStyle = '#a8843e'; g.fillRect(0, 0, w, h); P.blotch(g, w, h, 26, 'rgba(70,52,20,A)', 6, 30, .35, 291); P.blotch(g, w, h, 10, 'rgba(60,90,70,A)', 4, 14, .3, 292); P.speck(g, w, h, 1500, 'rgba(255,240,200,.12)', 1, 3); });
  const brass = P.tm('metal', brassT, { rough: .42, metal: .9 }), silver = new THREE.MeshPhysicalMaterial({ color: '#b8bcc0', metalness: 1, roughness: .3 });
  const wood = P.tm('wood', P.leatherTex('case', '#2a1a12'), { rough: .6 }), velvet = P.tm('cloth', P.fabricTex('velvet', '#5a1418', 293, 2), { rough: 1, color: '#c05058' });
  // hộp đàn mở, lòng nhung đỏ
  const CW = .72, CD = .36;
  G.add(P.rbox(CW, .07, CD, .015, wood, 0, .035, 0)); G.add(P.box(CW - .04, .006, CD - .04, velvet, 0, .067, 0));
  [[0, CD / 2 - .01, CW, .02], [0, -CD / 2 + .01, CW, .02]].forEach(([x, z, w, d]) => G.add(P.box(w, .012, d, P.m('metal', '#7a6a4a', { rough: .4 }), x, .072, z)));
  const lid = P.g(P.rbox(CW, .05, CD, .015, wood, 0, .025, -CD / 2), P.box(CW - .04, .006, CD - .04, velvet, 0, .052, -CD / 2)); lid.position.set(0, .07, -CD / 2); lid.rotation.x = Math.PI - 1.95; G.add(lid);
  [-.25, .25].forEach(x => G.add(P.box(.04, .03, .01, P.m('metal', '#8a7a50', { rough: .35 }), x, .05, CD / 2 + .004)));
  // trumpet dựng trong mặt XY rồi đặt nằm nghiêng
  const T = P.g(), r = .0062;
  const bell = P.lathe([[.0065, 0], [.008, .06], [.011, .11], [.016, .15], [.026, .18], [.045, .2], [.06, .207], [.062, .21], [.056, .208]], brass, 32); bell.rotation.z = -Math.PI / 2; bell.position.set(.06, 0, 0); T.add(bell);
  T.add(P.tube([[.06, 0, 0], [-.06, 0, 0], [-.1, -.005, 0], [-.122, -.035, 0], [-.1, -.066, 0], [-.06, -.07, 0], [-.04, -.07, 0]], r, brass, 30, 10));
  T.add(P.tube([[-.27, -.03, .0], [-.15, -.03, .0], [-.06, -.03, .0], [-.04, -.03, 0]], r * .9, brass, 12, 10));
  T.add(P.lathe([[0, 0], [.008, 0], [.01, .01], [.005, .03], [.004, .045], [.012, .055], [.011, .062], [0, .06]], silver, 18, -.27, -.03, 0).rotateZ(Math.PI / 2));
  [-.03, -.005, .02].forEach((x, i) => { T.add(P.cyl(.0105, .0105, .085, brass, x, -.05, 0, 18)); T.add(P.cyl(.0125, .0125, .008, brass, x, -.008, 0, 18)); T.add(P.cyl(.0125, .0125, .008, brass, x, -.093, 0, 18)); T.add(P.cyl(.003, .003, .03, silver, x, .01, 0, 8)); T.add(P.cyl(.0095, .0095, .005, P.m('plastic', '#e8e0cc'), x, .027, 0, 16)); });
  T.add(P.tube([[.03, -.07, 0], [.09, -.07, 0], [.12, -.08, 0], [.125, -.1, 0], [.11, -.115, 0], [.03, -.115, 0]], r, brass, 24, 10));
  T.add(P.tube([[-.03, -.093, 0], [-.04, -.13, 0], [.0, -.135, 0], [.01, -.1, 0]], r * .85, brass, 14, 8));
  T.rotation.set(-Math.PI / 2, 0, 0); T.position.set(-.08, .085, -.02); T.scale.setScalar(1.15); G.add(T);
  // clarinet: thân gỗ đen, khâu bạc, phím
  const ebony = P.m('plastic', '#121010', { rough: .35 }), C = P.g(); const Lc = .58;
  C.add(P.cyl(.0115, .0115, Lc - .1, ebony, 0, 0, 0, 18)); C.add(P.lathe([[.0115, 0], [.013, .02], [.02, .05], [.034, .075], [.036, .08], [0, .08]], ebony, 24, 0, (Lc - .1) / 2, 0));
  C.add(P.cyl(.0135, .0125, .055, ebony, 0, -(Lc - .1) / 2 - .027, 0, 18)); C.add(P.lathe([[.0125, 0], [.012, .02], [.009, .045], [.004, .055], [0, .056]], ebony, 18, 0, -(Lc - .1) / 2 - .055, 0).rotateX(Math.PI));
  [-.2, -.08, .05, .2].forEach(y => C.add(P.torus(.012, .0018, silver, 0, y, 0, TAU, 6, 20).rotateX(Math.PI / 2)));
  for (let i = 0; i < 11; i++) { const y = -.18 + i * .036; C.add(P.box(.004, .022, .006, silver, .011, y, 0)); if (i % 2) C.add(P.torus(.0055, .0012, silver, .0115, y + .012, 0, TAU, 4, 12).rotateY(Math.PI / 2)); }
  C.add(P.cyl(.0015, .0015, .34, silver, .0135, -.02, .004, 6));
  C.rotation.set(0, .02, Math.PI / 2); C.position.set(.02, .085, .1); G.add(C);
  return [G, { surface: 'desk', el: .62, az: .2, fit: .95, keyI: 2.5, keyDir: [-.6, .75, .4], rimI: 1.4 }];
});

def('DC030', 'Bản nhạc in 1919', (K, P) => {
  const G = P.g();
  const cover = P.tex('sheetcover', 420, 560, (g, w, h) => { P.paperBase(g, w, h, { color: '#e2d6b6', age: .6, seed: 301 }); const cols = ['#b8442e', '#2e4a6a', '#d8a83a', '#1a1a1a'];
    for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 4]; g.globalAlpha = .75; g.beginPath(); g.arc(w * (.2 + (i * .37) % .7), h * (.25 + (i * .23) % .45), 30 + (i * 17) % 60, 0, 7); g.fill(); }
    g.globalAlpha = 1; for (let i = 0; i < 6; i++) { g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, h * .15 + i * 40); g.lineTo(w, h * .1 + i * 52); g.stroke(); }
    g.filter = 'blur(3px)'; g.fillStyle = '#1a1a1a'; g.font = 'bold 40px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('KHÚC CA CUỐI', w / 2, h * .82); g.filter = 'none'; g.font = '18px "DejaVu Serif"'; g.fillText('dành cho dương cầm · 1919', w / 2, h * .9); });
  const inner = P.tex('sheetinner', 420, 560, (g, w, h) => { P.paperBase(g, w, h, { color: '#e6dcc0', age: .5, seed: 302 }); const r = K.rng(303); g.strokeStyle = '#222'; g.fillStyle = '#111';
    for (let s = 0; s < 8; s++) { const y0 = 60 + s * 62; g.lineWidth = 1; for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(30, y0 + l * 7); g.lineTo(w - 30, y0 + l * 7); g.stroke(); }
      for (let x = 60; x < w - 40; x += 22 + r() * 8) { const y = y0 + Math.floor(r() * 9) * 3.5; g.beginPath(); g.ellipse(x, y, 4.5, 3.2, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 4, y); g.lineTo(x + 4, y - 22); g.stroke(); }
      g.beginPath(); g.moveTo(w - 30, y0); g.lineTo(w - 30, y0 + 28); g.stroke(); } });
  const b = P.sheet(.21, .28, P.paperMat(inner), { seed: 32, wave: .2 }); b.position.set(.09, 0, .02); b.rotation.y = -.1; G.add(b);
  const a = P.sheet(.21, .28, P.paperMat(cover), { seed: 31, wave: .2, lift: .004 }); a.position.set(-.06, 0, 0); a.rotation.y = .12; G.add(a);
  return [G, { surface: 'desk', el: 1.0, az: .1, fit: .92 }];
});

def('DC031', 'Mặt nạ chì thô', (K, P) => {
  const { THREE } = K, G = P.g();
  const leadT = P.tex('leadsheet2', 512, 256, (g, w, h) => { g.fillStyle = '#707274'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 5000, 'rgba(0,0,0,.2)', 2, 4); P.speck(g, w, h, 2000, 'rgba(255,255,255,.12)', 2, 5); P.blotch(g, w, h, 18, 'rgba(40,40,42,A)', 10, 50, .35, 6); P.blotch(g, w, h, 8, 'rgba(200,200,190,A)', 10, 40, .12, 7);
    const r = K.rng(8); g.strokeStyle = 'rgba(25,25,25,.45)'; for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 20); g.stroke(); } });
  // hình mặt nạ: dải che mắt, khuyết sống mũi, 2 lỗ mắt, mép cắt răng cưa
  const shape = P.tex('leadmaskA', 512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; const r = K.rng(31); g.beginPath(); g.moveTo(20, 60);
    for (let x = 20; x <= w - 20; x += 14) g.lineTo(x, 40 + Math.sin(x / w * Math.PI) * -18 + r() * 8);
    g.lineTo(w - 14, 120); g.lineTo(w - 30, 200); for (let x = w - 30; x >= w / 2 + 40; x -= 14) g.lineTo(x, 206 + r() * 8); g.lineTo(w / 2 + 26, 150); g.lineTo(w / 2, 128); g.lineTo(w / 2 - 26, 150);
    for (let x = w / 2 - 40; x >= 30; x -= 14) g.lineTo(x, 206 + r() * 8); g.lineTo(14, 120); g.closePath(); g.fill();
    g.fillStyle = '#000'; [[w * .29, 112], [w * .71, 112]].forEach(([cx, cy]) => { g.beginPath(); g.moveTo(cx - 52, cy - 18 + r() * 4); g.lineTo(cx + 50, cy - 20 + r() * 4); g.lineTo(cx + 46, cy + 22); g.lineTo(cx - 48, cy + 24); g.closePath(); g.fill(); });
    [[34, 90], [w - 34, 90]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }); }, { srgb: false });
  const mat = new THREE.MeshStandardMaterial({ map: leadT, alphaMap: shape, alphaTest: .5, metalness: .45, roughness: .55, side: THREE.DoubleSide, color: '#e0e0e0' });
  const mask = (seed, cords = true) => { const W = .19, H = .095, Rc = .085, geo = new THREE.PlaneGeometry(W, H, 48, 24), p = geo.attributes.position, r = K.rng(seed);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = x / Rc; // uốn quanh trụ đứng như ôm mặt, sống mũi nhô
      let z = Rc * Math.cos(a) - Rc + Math.exp(-(x * x) / .0004) * .012 * (y < 0 ? 1 : .4) - y * y * .8; z += Math.sin(x * 140 + seed) * Math.cos(y * 120) * .0012 + (r() - .5) * .0006;
      p.setXYZ(i, Rc * Math.sin(a), y, z); }
    geo.computeVertexNormals(); const g = P.g(K.mesh(geo, mat));
    const cord = P.m('cloth', '#7a6a4a'); if (cords) [-1, 1].forEach(s => { const ax = (W / 2 - .016) / Rc; const ex = Rc * Math.sin(ax) * s, ez = Rc * Math.cos(ax) - Rc; g.add(P.tube([[ex, .022, ez], [ex * 1.12, .0, ez - .01], [ex * 1.15, -.04, ez - .005], [ex * 1.1, -.075, ez + .005]], .0018, cord, 14, 4)); });
    return g; };
  // một mặt nạ chì nằm trên khăn nỉ sẫm: hai lớp tạo độ dày, dây vải mềm buông dài
  mat.color = new THREE.Color('#a4a4a6'); mat.metalness = .6; mat.roughness = .45; const back = mat.clone(); back.color = new THREE.Color('#5e5e60');
  const cloth = P.tm('cloth', P.fabricTex('evfelt', '#2a2622', 312, 3), { rough: 1, side: THREE.DoubleSide });
  const cg = new THREE.PlaneGeometry(.42, .3, 30, 20); cg.rotateX(-Math.PI / 2); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .002 + Math.sin(p.getX(i) * 22 + p.getZ(i) * 5) * .003 + Math.sin(p.getZ(i) * 17) * .002); cg.computeVertexNormals(); } G.add(K.mesh(cg, cloth));
  const m1 = mask(1, false); const m1b = m1.children[0].clone(); m1b.material = back; m1b.position.z = -.0035; m1.add(m1b);
  m1.rotation.set(-.42, .15, 0); m1.position.set(0, .085, -.02); m1.scale.setScalar(1.5); G.add(m1);
  G.add(P.rbox(.2, .03, .06, .012, P.tm('cloth', P.fabricTex('evfelt', '#2a2622', 312, 3), { rough: 1 }), 0, .015, -.07).rotateY(.15));
  const cord = P.m('cloth', '#5a4a34', { rough: 1 });
  G.add(P.tube([[-.155, .03, -.03], [-.17, .012, .0], [-.18, .006, .05], [-.19, .006, .09], [-.2, .006, .12]], .002, cord, 24, 5));
  G.add(P.tube([[.155, .03, .0], [.17, .012, .03], [.18, .006, .08], [.17, .006, .12], [.19, .006, .14]], .002, cord, 24, 5));
  return [G, { surface: 'desk', el: .22, az: .25, fit: .95, keyI: 2.6, keyDir: [-.6, .5, .7], rimI: 2, rimCol: '#cfd8e0' }];
});

def('DC032', 'Sổ tay nhỏ viết bút chì', (K, P) => {
  const { THREE } = K, G = P.g();
  const pg = (seed, words) => P.tex('pnote' + seed, 300, 420, (g, w, h) => { P.paperBase(g, w, h, { color: '#ece4cc', age: .35, seed }); P.ruled(g, w, h, 24, 50, 'rgba(90,120,170,.35)');
    words.forEach((t, i) => P.hand(g, t, 34, 70 + i * 24, 18, 'rgba(70,70,70,.88)', seed + i, { font: '"DejaVu Sans"', slant: -.1 })); P.scribble(g, 34, 70 + words.length * 24, w - 70, 6, 24, 'rgba(70,70,70,.7)', seed + 50); });
  G.add(P.box(.205, .006, .145, P.m('wood', '#2a3a4a'), 0, .003, 0));
  const L = P.sheet(.1, .14, P.paperMat(pg(321, ['16/8', 'Hẹn 16:30', 'mang theo …', 'đợi tín hiệu'])), { seed: 32, curl: .02, lift: .0065 }); L.position.x = -.051; G.add(L);
  const Rr = P.sheet(.1, .14, P.paperMat(pg(331, ['ghi nhớ:', '— không nói với ai'])), { seed: 33, curl: .02, lift: .0065 }); Rr.position.x = .051; G.add(Rr);
  for (let i = 0; i < 9; i++) { const sp = P.torus(.005, .001, P.m('metal', '#999'), 0, .009, -.06 + i * .015, TAU, 4, 10); sp.rotation.y = Math.PI / 2; G.add(sp); }
  const pencil = P.g(P.cyl(.0045, .0045, .12, P.m('plastic', '#c8a23a'), 0, 0, 0, 6), P.cone(.0045, .015, P.m('wood', '#d8b88a'), 0, -.0675, 0, 6), P.cone(.0015, .005, P.m('dark', '#222'), 0, -.073, 0, 6), P.cyl(.0047, .0047, .01, P.m('metal', '#b0a080'), 0, .065, 0, 8), P.cyl(.0045, .0045, .008, P.m('plastic', '#c26a6a'), 0, .074, 0, 8));
  pencil.children[1].rotation.x = Math.PI; pencil.children[2].rotation.x = Math.PI; pencil.rotation.set(Math.PI / 2, 0, -.6); pencil.position.set(.12, .006, .09); G.add(pencil);
  return [G, { surface: 'desk', el: .95, az: .15, fit: .9 }];
});

def('DC033', 'Chai rỗng & khăn tay gấp', (K, P) => {
  const { THREE } = K, G = P.g();
  const glass = new THREE.MeshPhysicalMaterial({ color: '#8fc0a0', roughness: .03, transmission: .92, thickness: .004, ior: 1.5, transparent: true, opacity: .55, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  const b = P.lathe([[0, .002], [.024, .002], [.034, .006], [.036, .014], [.036, .15], [.031, .175], [.015, .2], [.0125, .245], [.0155, .25], [.0155, .258], [.0115, .261], [.0105, .245], [.033, .16], [.033, .014], [0, .01]], glass, 36);
  b.rotation.z = Math.PI / 2; b.castShadow = false; const bg = P.g(b); bg.position.set(.1, .036, .1); bg.rotation.y = .5; G.add(bg);
  
  // khăn tay vải: gấp làm tư, góc vén, nếp mềm, đường viền thêu
  const hkT = P.tex('hanky2', 256, 256, (g, w, h) => { g.fillStyle = '#ece8de'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,110,90,.5)'; g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28); g.strokeRect(20, 20, w - 40, h - 40); P.speck(g, w, h, 1500, 'rgba(0,0,0,.05)', 1.5, 3); g.fillStyle = 'rgba(70,80,120,.75)'; g.font = 'italic bold 34px "DejaVu Serif"'; g.fillText('M', w - 70, h - 40); });
  const hk = P.tm('cloth', hkT, { rough: 1, side: THREE.DoubleSide, color: '#cfc6b4' });
  const hg = new THREE.PlaneGeometry(.15, .15, 30, 30); hg.rotateX(-Math.PI / 2); { const p = hg.attributes.position, rn = K.rng(33); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = .006 + Math.sin(x * 40 + z * 9) * .0015 + Math.sin(z * 31) * .001 + rn() * .0004;
    const cx = x, cz = z; y += [[.02, .01, .022], [-.03, -.02, .016], [.03, -.035, .012], [-.02, .035, .014], [0, 0, .01]].reduce((a, [bx, bz, bh]) => a + bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / .0012), 0) * (1 - Math.max(Math.abs(x), Math.abs(z)) / .085) + Math.sin(x * 50 + z * 20) * .0018; p.setXYZ(i, cx, y, cz); if (Math.abs(x) > .07 || Math.abs(z) > .07) p.setY(i, y - .002); } hg.computeVertexNormals(); }
  const hm = K.mesh(hg, hk); hm.position.set(-.09, 0, -.04); hm.rotation.y = .2; G.add(hm);
  
  return [G, { surface: 'desk', el: .5, az: .35, fit: .95, key: '#ffe0b0', keyI: 2.6, keyDir: [-.6, .7, .5], rimI: 1.6 }];
});

def('DC034', 'La bàn trong hộp gỗ & hải đồ', (K, P) => {
  const { THREE } = K, G = P.g();
  const chart = P.tex('seachart', 800, 600, (g, w, h) => { P.paperBase(g, w, h, { color: '#dccf9e', age: .7, seed: 341 }); const r = K.rng(342);
    g.fillStyle = 'rgba(160,140,90,.5)'; g.strokeStyle = '#4a3a20'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * .2); for (let x = 0; x <= w * .45; x += 10) g.lineTo(x, h * .2 + Math.sin(x * .05) * 20 + r() * 12 + x * .4); g.lineTo(0, h); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(60,60,100,.35)'; g.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; g.beginPath(); g.moveTo(w * .65, h * .5); g.lineTo(w * .65 + Math.cos(a) * 600, h * .5 + Math.sin(a) * 600); g.stroke(); }
    g.beginPath(); g.arc(w * .65, h * .5, 70, 0, 7); g.stroke(); g.fillStyle = 'rgba(40,40,70,.7)'; g.font = '13px "DejaVu Serif"'; for (let i = 0; i < 40; i++) g.fillText(String(5 + Math.floor(r() * 60)), w * .45 + r() * w * .5, r() * h);
    g.font = 'italic 26px "DejaVu Serif"'; g.fillStyle = '#3a2a18'; g.fillText('Hải đồ vùng biển phía Bắc', 30, 50); g.strokeStyle = '#3a2a18'; g.strokeRect(10, 10, w - 20, h - 20); });
  G.add(P.sheet(.48, .36, P.paperMat(chart), { seed: 34, wave: .3, crumple: .05, seg: 16 }));
  const wood = P.tm('wood', P.woodTex('compbox', '#6a3a1c', '#2a1408', { seed: 34, w: 256, h: 256 }), { rough: .35 }), brass = P.m('metal', '#c09a50', { rough: .3 });
  const bx = P.g(); bx.add(P.box(.12, .02, .12, wood, 0, .01, 0)); [.055, -.055].forEach(z => bx.add(P.box(.12, .02, .01, wood, 0, .03, z))); [.055, -.055].forEach(x => bx.add(P.box(.01, .02, .12, wood, x, .03, 0)));
  const lid = P.g(P.box(.12, .008, .12, wood, 0, 0, -.06)); lid.position.set(0, .04, -.06); lid.rotation.x = 1.9; bx.add(lid);
  bx.add(P.cyl(.045, .045, .018, brass, 0, .028, 0, 32));
  const rose = P.tex('compassrose', 256, 256, (g, w, h) => { g.fillStyle = '#efe6cc'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#222'; for (let i = 0; i < 32; i++) { const a = i * TAU / 32, l = i % 4 ? 118 : 100; g.beginPath(); g.moveTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); g.lineTo(128 + Math.cos(a) * l, 128 + Math.sin(a) * l); g.stroke(); }
    [['#8a1a1a', -Math.PI / 2], ['#222', Math.PI / 2]].forEach(([c, a0]) => { g.fillStyle = c; g.beginPath(); g.moveTo(128 - 10, 128); g.lineTo(128 + Math.cos(a0) * 95, 128 + Math.sin(a0) * 95); g.lineTo(128 + 10, 128); g.closePath(); g.fill(); });
    g.fillStyle = '#222'; g.font = 'bold 24px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('N', 128, 30); g.fillText('S', 128, 244); g.fillText('E', 236, 136); g.fillText('W', 20, 136); });
  const face = P.mesh(new THREE.CircleGeometry(.04, 40), new THREE.MeshStandardMaterial({ map: rose, roughness: .5 }), 0, .0375, 0); face.rotation.x = -Math.PI / 2; face.rotation.z = .4; bx.add(face);
  const gl = P.mesh(new THREE.SphereGeometry(.041, 24, 6, 0, TAU, 0, .4), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0, transparent: true, opacity: .12 }), 0, .02, 0); gl.castShadow = false; bx.add(gl);
  bx.position.set(.06, 0, .03); bx.rotation.y = -.3; G.add(bx);
  const div = P.g(P.box(.003, .003, .11, brass, -.006, 0, 0), P.box(.003, .003, .11, brass, .006, 0, 0)); div.children[0].rotation.y = .06; div.children[1].rotation.y = -.06; div.position.set(-.12, .004, -.04); div.rotation.y = .9; G.add(div);
  return [G, { surface: 'deck', el: .85, az: .3, fit: .9 }];
});

def('DC035', 'Bánh lái tàu & dây thừng', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('wheel', '#6a4220', '#2e1a08', { seed: 35, w: 256, h: 256 }), { rough: .45 }), brass = P.m('metal', '#b8924a', { rough: .35 });
  const wh = P.g(); wh.add(P.torus(.36, .028, wood, 0, 0, 0, TAU, 10, 48)); wh.add(P.torus(.2, .018, wood, 0, 0, 0, TAU, 8, 40)); wh.add(P.cyl(.07, .07, .09, wood, 0, 0, 0, 24).rotateX(Math.PI / 2)); wh.add(P.cyl(.045, .045, .1, brass, 0, 0, 0, 24).rotateX(Math.PI / 2));
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8, sp = P.g(P.lathe([[0, 0], [.018, 0], [.016, .3], [.022, .36], [.025, .4], [.02, .46], [.024, .5], [.016, .56], [0, .57]], wood, 12)); sp.rotation.z = a - Math.PI / 2; wh.add(sp); }
  wh.position.set(0, .7, 0); wh.rotation.y = .5; G.add(wh);
  G.add(P.box(.12, .7, .12, wood, -Math.sin(.5) * .1, .35, -Math.cos(.5) * .1));
  const ropeT = P.tm('cloth', P.tex('ropetex', 64, 64, (g, w, h) => { g.fillStyle = '#a08a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,45,20,.6)'; g.lineWidth = 3; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, h); g.stroke(); } }), { rough: 1 }); ropeT.map.repeat.set(60, 1);
  const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200, a = t * TAU * 4, rr = .06 + t * .1; pts.push([Math.cos(a) * rr + .42, .015 + (t * 7 % 1) * .002, Math.sin(a) * rr + .25]); }
  pts.push([.62, .012, .32], [.78, .012, .5]); G.add(P.tube(pts, .012, ropeT, 400, 8));
  return [G, { surface: 'deck', el: .3, az: .5, fit: .92, env: 'fog', key: '#ffd9a8', keyI: 2, bokeh: false }];
});

def('DC036', 'Nhật ký hải đăng bìa da 1900', (K, P) => {
  const { THREE } = K, G = P.g();
  const leather = P.tm('wood', P.leatherTex('logcover', '#3a2414'), { rough: .55 });
  const lines = [['Date', 'Wind', 'Weather', 'Remarks'], ['Dec 10', 'S.W.', 'fresh', 'Lamp lit 3.55. All well.'], ['Dec 11', 'W.S.W.', 'gale', 'Sea very heavy on west landing.'], ['Dec 12', 'N.W.', 'strong', 'Oil store checked. Glass falling.'], ['Dec 13', 'W.', 'rain', 'Crane rope renewed.'], ['Dec 14', 'N.', 'clear', 'Lamp trimmed at midnight.']];
  const page = (k, rows, seed) => P.tex('logpage' + k, 360, 512, (g, w, h) => { P.paperBase(g, w, h, { color: '#e2d4ae', age: .75, seed }); g.strokeStyle = 'rgba(120,90,60,.35)'; g.lineWidth = 1; for (let y = 70; y < h - 20; y += 34) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); } [80, 150, 220].forEach(x => { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, h - 20); g.stroke(); });
    rows.forEach((r, i) => { const y = 62 + i * 68, c = i ? 'rgba(52,32,20,.9)' : 'rgba(40,30,25,.95)'; P.hand(g, r[0], 18, y, 16, c, seed + i, { font: '"DejaVu Serif"', slant: -.25 }); P.hand(g, r[1], 86, y, 15, c, seed + 9 + i, { font: '"DejaVu Serif"', slant: -.25 }); P.hand(g, r[2], 156, y, 15, c, seed + 19 + i, { font: '"DejaVu Serif"', slant: -.25 });
      if (r[3]) { const words = r[3]; P.hand(g, words.slice(0, 18), 226, y, 13, c, seed + 29 + i, { font: '"DejaVu Serif"', slant: -.25 }); if (words.length > 18) P.hand(g, words.slice(18), 226, y + 26, 13, c, seed + 39 + i, { font: '"DejaVu Serif"', slant: -.25 }); } });
    P.blotch(g, w, h, 3, 'rgba(50,30,20,A)', 3, 9, .5, seed + 77); P.edgeBurn(g, w, h, 'rgba(100,70,30,A)', .5); });
  const PW = .19, PH = .27;
  [-1, 1].forEach(s => {
    const cv = P.rbox(PW + .014, .007, PH + .016, .004, leather, s * (PW / 2 + .005), .0035, 0); cv.rotation.z = -s * .04; G.add(cv);
    const blk = P.box(PW - .004, .016, PH - .004, P.m('cloth', '#d8caa2', { rough: 1 }), s * (PW / 2 + .002), .015, 0); blk.rotation.z = -s * .05; G.add(blk);
    const pg = new THREE.PlaneGeometry(PW, PH, 24, 4); pg.rotateX(-Math.PI / 2); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + PW / 2; const d = x / PW; p.setX(i, s * x); p.setY(i, .024 + .02 * (1 - Math.exp(-d * 9)) - d * .012 + Math.sin(d * 3.1) * .004); }
    if (s < 0) { const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } pg.computeVertexNormals();
    G.add(K.mesh(pg, P.paperMat(page(s < 0 ? 'L' : 'R', s < 0 ? lines.slice(0, 3) : [['', '', '', '']].concat(lines.slice(3)), s < 0 ? 361 : 371), { rough: .9 }))); });
  G.add(P.cyl(.012, .012, PH + .016, leather, 0, .006, 0, 16, false).rotateX(Math.PI / 2));
  const band = P.tube([[.0, .03, -.02], [.03, .036, .04], [.06, .035, .1], [.07, .03, .16]], .0016, P.m('cloth', '#7a1a1a'), 10, 4); G.add(band);
  return [G, { surface: 'desk', el: .75, az: .15, fit: .95, key: '#ffd8a0', keyI: 2.5, keyDir: [-.6, .75, .3], rimI: 1.2 }];
});

def('DC037', 'Thùng gỗ sồi đai sắt', (K, P) => {
  const { THREE } = K, G = P.g(), staves = P.tm('wood', P.tex('staves', 512, 256, (g, w, h) => { const r = K.rng(37); for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(28,${35 + r() * 10}%,${22 + r() * 8}%)`; g.fillRect(x, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, 0, 2, h);
    for (let i = 0; i < 20; i++) { g.strokeStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.moveTo(x + r() * 32, 0); g.lineTo(x + r() * 32, h); g.stroke(); } } P.blotch(g, w, h, 20, 'rgba(0,0,0,A)', 20, 80, .3, 3); }), { rough: .8 });
  const iron = P.tm('metal', P.rustTex('hoop', '#2e2a26', .7), { rough: .6, metal: .7 }), top = P.tm('wood', P.woodTex('caplid', '#5a3a1e', '#2a180a', { w: 256, h: 256, seed: 37 }), { rough: .8 });
  const barrel = () => { const b = P.g(), prof = [[0, 0]]; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push([.25 + Math.sin(t * Math.PI) * .05, t * .8]); } prof.push([0, .8]);
    b.add(P.lathe(prof, staves, 32)); [.06, .2, .6, .74].forEach(y => { const rr = .25 + Math.sin(y / .8 * Math.PI) * .05 + .004; b.add(P.cyl(rr, rr, .035, iron, 0, y, 0, 32, true)); });
    const c = P.mesh(new THREE.CircleGeometry(.245, 32), top, 0, .795, 0); c.rotation.x = -Math.PI / 2; b.add(c); return b; };
  const b1 = barrel(); b1.position.set(-.31, 0, 0); const b2 = barrel(); b2.position.set(.31, 0, .02); const b4 = barrel(); b4.position.set(0, .8, -.04); G.add(b1, b2, b4);
  const b3 = barrel(); b3.rotation.z = Math.PI / 2; b3.position.set(1.15, .3, .25); b3.rotation.y = .4; G.add(b3);
  return [G, { surface: 'deck', el: .25, az: .55, fit: .9, keyI: 2.4 }];
});

def('DC038', 'Áo mưa dầu treo móc', (K, P) => {
  const { THREE } = K, G = P.g();
  const oilT = P.tex('oilskin', 256, 512, (g, w, h) => { g.fillStyle = '#b89030'; g.fillRect(0, 0, w, h); P.blotch(g, w, h, 30, 'rgba(90,60,10,A)', 8, 40, .22, 381); P.blotch(g, w, h, 20, 'rgba(240,210,120,A)', 4, 20, .15, 382); const r = K.rng(383); g.strokeStyle = 'rgba(70,45,10,.25)'; for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 30, y + r() * 50); g.stroke(); } });
  const oil = new THREE.MeshPhysicalMaterial({ map: oilT, roughness: .38, clearcoat: .9, clearcoatRoughness: .25, side: THREE.DoubleSide });
  const wood = P.tm('wood', P.woodTex('hookrack', '#5a3c22', '#2a1a0c', { seed: 381, w: 256, h: 64 }), { rough: .6 }), iron = P.m('metal', '#2a2826', { rough: .5 });
  const TOP = 1.7, LEN = 1.0;
  // tường ván + giá móc
  const wall = P.box(2.4, 2.4, .04, P.tm('wood', P.woodTex('wallplank', '#4a3a2a', '#1e160e', { seed: 382, planks: 7 }), { rough: .85 }), 0, 1.2, -.14); wall.userData.noFit = true; G.add(wall);
  G.add(P.box(.9, .09, .025, wood, 0, TOP + .08, -.105));
  [-.32, 0, .32].forEach(x => G.add(P.tube([[x, TOP + .08, -.095], [x, TOP + .07, -.04], [x, TOP + .1, -.015]], .007, iron, 10, 6)));
  // thân áo: lưới tham số rủ từ móc, vai dốc, nếp dọc, vạt trước hở, gấu mở
  const nu = 64, nv = 40, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = .07 + (i / nu) * (TAU - .14); // khe hở trước ở u≈0
    const sh = Math.min(1, v / .1); const halfW = .05 + sh * .17 + v * .07, halfD = .04 + sh * .1 + v * .04;
    const fold = 1 + Math.sin(u * 7 + v * 2) * .08 * v + Math.sin(u * 13 + 1) * .04 * v + Math.sin(u * 3) * .03 * v;
    const x = Math.sin(u) * halfW * fold, z = Math.cos(u) * halfD * fold - .06; const y = TOP - .02 - v * LEN - (sh < 1 ? 0 : 0) + (1 - sh) * .0 - Math.abs(Math.sin(u)) * (1 - sh) * .05;
    pos.push(x, y, z); uv.push(i / nu, 1 - v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.setIndex(idx); cg.computeVertexNormals(); G.add(K.mesh(cg, oil));
  // cổ áo bẻ + quai treo
  const collar = P.torus(.06, .018, oil, 0, TOP - .03, -.06, TAU * .85, 8, 24); collar.rotation.set(Math.PI / 2, 0, Math.PI * .58); collar.scale.set(1, 1.3, 1); G.add(collar);
  G.add(P.tube([[-.012, TOP - .02, -.07], [0, TOP + .085, -.03], [.012, TOP - .02, -.07]], .003, P.m('cloth', '#3a2a14'), 10, 4));
  // tay áo rủ hai bên, cổ tay loe
  [-1, 1].forEach(s => { G.add(P.sweep([[s * .2, TOP - .1, -.06], [s * .235, TOP - .3, -.045], [s * .24, TOP - .5, -.035], [s * .228, TOP - .68, -.03]], t => .046 + t * .014 + Math.sin(t * 17) * .003, oil, { n: 24, rs: 16, caps: false }));
    const cuff = P.mesh(new THREE.CircleGeometry(.056, 16), P.basic('#2a1c08'), s * .228, TOP - .681, -.03); cuff.rotation.x = Math.PI / 2; G.add(cuff); });
  // khuy cài gỗ (toggle) dọc vạt trước
  for (let i = 0; i < 5; i++) { const y = TOP - .16 - i * .16, t = P.cyl(.006, .006, .04, P.m('wood', '#3a2410'), .018, y, -.06 + .03 + .07 * Math.min(1, (TOP - .02 - y) / .1) + .005, 8); t.rotation.z = Math.PI / 2; G.add(t); }
  G.add(P.mesh(new THREE.PlaneGeometry(.04, .02), P.basic('#1a1206'), 0, TOP - LEN - .05, -.06).rotateX(-Math.PI / 2));
  return [G, { surface: 'floor', backdrop: false, el: .08, az: .35, fit: .95, aimY: 1.2, key: '#ffcf90', keyI: 3, keyDir: [-.6, .5, .7], rimI: 1.6 }];
});

def('DC039', 'Ghế đổ cạnh bàn ăn', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('chairwood', '#5a3a1e', '#2a180a', { w: 256, h: 256, seed: 39 }), { rough: .6 });
  const t = P.g(P.box(1.4, .05, .8, wood, 0, .75, 0)); [[-.62, -.32], [.62, -.32], [-.62, .32], [.62, .32]].forEach(([x, z]) => t.add(P.box(.06, .73, .06, wood, x, .365, z))); G.add(t);
  const plate = (x, z) => { const p = P.g(P.lathe([[0, 0], [.1, 0], [.12, .012], [.125, .016], [0, .006]], P.m('plastic', '#ece8de'), 24)); const rim = P.torus(.115, .003, P.m('plastic', '#2e4a7a'), 0, .0145, 0, TAU, 4, 32); rim.rotation.x = Math.PI / 2; p.add(rim); p.position.set(x, .776, z); t.add(p); };
  plate(-.35, .15); plate(.35, .15); plate(0, -.2);
  const cup = P.g(P.cyl(.035, .03, .08, P.m('metal', '#8a8a88', { rough: .5 }), 0, .04, 0, 16), P.torus(.022, .005, P.m('metal', '#8a8a88', { rough: .5 }), .04, .04, 0, TAU, 6, 12)); cup.position.set(-.2, .775, .2); t.add(cup);
  const ch = P.g(P.box(.44, .04, .42, wood, 0, .45, 0)); [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]].forEach(([x, z]) => ch.add(P.box(.04, .45, .04, wood, x, .225, z)));
  [-.19, .19].forEach(x => ch.add(P.box(.04, .5, .04, wood, x, .72, -.18))); [.6, .78, .92].forEach(y => ch.add(P.box(.38, .05, .02, wood, 0, y, -.18)));
  ch.rotation.set(-Math.PI / 2, 0, .4); ch.position.set(.35, .2, .75); G.add(ch);
  return [G, { surface: 'floor', el: .35, az: .65, fit: .92, keyI: 2.4 }];
});

def('DC040', 'Thấu kính Fresnel hải đăng', (K, P) => {
  const { THREE } = K, G = P.g(), brass = P.m('metal', '#a88a4a', { rough: .35 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff0ea', roughness: .03, metalness: 0, transmission: .7, thickness: .03, ior: 1.5, transparent: true, opacity: .55, clearcoat: 1, side: THREE.DoubleSide });
  const R = .5; for (let i = 0; i < 13; i++) { const y = -.62 + i * .1, rr = R * Math.sqrt(1 - (y / .9) ** 2) * (i > 4 && i < 8 ? .9 : 1); const ring = P.torus(rr, .035, glass, 0, .75 + y, 0, TAU, 6, 48); ring.rotation.x = Math.PI / 2; ring.scale.z = 1.8; ring.castShadow = false; G.add(ring); }
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; G.add(P.tube([[Math.cos(a) * .4, .1, Math.sin(a) * .4], [Math.cos(a) * .53, .5, Math.sin(a) * .53], [Math.cos(a) * .53, .9, Math.sin(a) * .53], [Math.cos(a) * .38, 1.35, Math.sin(a) * .38]], .012, brass, 16, 6)); }
  [.1, 1.35].forEach(y => { const t = P.torus(y < .5 ? .4 : .38, .025, brass, 0, y, 0, TAU, 8, 40); t.rotation.x = Math.PI / 2; G.add(t); });
  G.add(P.cyl(.45, .5, .1, brass, 0, .05, 0, 32)); G.add(P.cone(.38, .2, brass, 0, 1.45, 0, 24));
  const lamp = P.mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff2c8' }), 0, .75, 0); lamp.castShadow = false; G.add(lamp);
  const L = new THREE.PointLight('#ffe2a0', 3, 6, 2); L.position.set(0, .75, 0); G.add(L);
  return [G, { surface: 'steel', el: .15, az: .5, fit: .92, keyI: 1.5 }];
});

// ======================================================================= LÔ 3 · DC041–DC060
// khay chứng cứ inox nông + thẻ ghi số (dùng chung)
const evTray = (K, P, w = .3, d = .22, label = 'VẬT CHỨNG') => { const { THREE } = K, st = P.m('metal', '#b8bcc0', { rough: .35 }), T = P.g();
  T.add(P.rbox(w, .006, d, .003, st, 0, .003, 0)); [[0, d / 2], [0, -d / 2]].forEach(([x, z]) => T.add(P.rbox(w, .02, .006, .003, st, x, .01, z))); [[w / 2, 0], [-w / 2, 0]].forEach(([x, z]) => T.add(P.rbox(.006, .02, d, .003, st, x, .01, z)));
  const lt = P.tex('evlabel_' + label, 256, 96, (g, cw, ch) => { g.fillStyle = '#f0ece0'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#b02a20'; g.fillRect(0, 0, cw, 22); g.fillStyle = '#fff'; g.font = 'bold 15px "DejaVu Sans"'; g.fillText(label, 8, 16); g.fillStyle = '#222'; g.font = '14px "DejaVu Sans Mono"'; g.fillText('Số: ___-___', 8, 48); g.fillText('Ngày: __/__/__', 8, 72); });
  const tag = P.mesh(new THREE.PlaneGeometry(.08, .03), P.paperMat(lt), w / 2 - .05, .0075, d / 2 - .025); tag.rotation.x = -Math.PI / 2; T.add(tag); return T; };

def('DC041', 'Hộp kẹo đỏ-vàng 1984', (K, P) => {
  const { THREE } = K, G = P.g();
  const front = P.tex('candyfront', 512, 256, (g, w, h) => { g.fillStyle = '#c8241c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(0, h * .62); g.bezierCurveTo(w * .3, h * .45, w * .6, h * .8, w, h * .55); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 64px "IPAGothic"'; g.fillText('キャラメル', 34, 104); g.font = 'bold 26px "DejaVu Sans"'; g.fillStyle = '#f2c230'; g.fillText('CARAMEL · 12 viên', 38, 146);
    g.fillStyle = '#c8241c'; g.beginPath(); g.arc(w * .82, h * .72, 38, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 22px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('¥100', w * .82, h * .74); P.speck(g, w, h, 600, 'rgba(0,0,0,.06)', 1.5, 4); });
  const side = P.tex('candyside', 128, 256, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8241c'; g.fillRect(0, 0, w, 50); g.fillStyle = '#333'; g.font = '11px "IPAGothic"'; ['原材料', '砂糖・水あめ', '練乳・バター', '内容量 12粒'].forEach((t, i) => g.fillText(t, 10, 80 + i * 18)); g.fillStyle = '#111'; for (let i = 0; i < 26; i++) g.fillRect(14 + i * 3.6, 190, i % 3 ? 1.5 : 2.5, 40); });
  const fm = new THREE.MeshStandardMaterial({ map: front, roughness: .5 }), sm = new THREE.MeshStandardMaterial({ map: side, roughness: .5 }), red = P.m('plastic', '#c8241c', { rough: .5 });
  const box = (x, z, ry, y = 0, rx = 0) => { const b = P.box(.16, .08, .035, [sm, sm, red, red, fm, fm], x, y + .04, z); b.rotation.set(rx, ry, 0); G.add(b); return b; };
  box(-.04, 0, .2); const b2 = box(.12, .06, -.4, 0); const b3 = box(.04, -.02, .35, .0); b3.rotation.set(-Math.PI / 2, .35, 0); b3.position.set(.03, .0175, .12);
  return [G, { surface: 'steel', el: .45, az: .3, fit: .85, keyI: 2.2 }];
});

def('DC042', 'Nhãn cảnh báo chữ đỏ (tiếng Nhật)', (K, P) => {
  const { THREE } = K, G = P.g();
  const lab = P.tex('jpwarn', 512, 320, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c01818'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#c01818'; g.font = 'bold 76px "IPAGothic"'; g.textAlign = 'center'; g.fillText('注意', w / 2, 100); g.font = 'bold 34px "IPAGothic"'; g.fillText('開封された商品です', w / 2, 170); g.fillText('買わないでください', w / 2, 220);
    g.font = '18px "DejaVu Sans"'; g.fillText('(Cẩn thận: hàng đã bị mở)', w / 2, 270); P.speck(g, w, h, 300, 'rgba(0,0,0,.05)', 1.5, 3); });
  const m = new THREE.MeshStandardMaterial({ map: lab, roughness: .6, side: THREE.DoubleSide, color: '#bdb9b0' });
  const s1 = P.sheet(.12, .075, m, { seed: 42, curl: .04, lift: .0015, seg: 8 }); s1.rotation.y = .15; G.add(s1);
  const s2 = P.sheet(.12, .075, m, { seed: 43, curl: .06, lift: .004, seg: 8 }); s2.position.set(.08, 0, .06); s2.rotation.y = -.3; G.add(s2);
  // cuộn băng dính + kéo? → chỉ cuộn băng dính trong
  const tape = P.g(P.cyl(.035, .035, .02, new THREE.MeshPhysicalMaterial({ color: '#d8d0b0', roughness: .2, transmission: .4, transparent: true, opacity: .8 }), 0, .01, 0, 32), P.cyl(.025, .025, .021, P.m('wood', '#a68a5a'), 0, .01, 0, 32)); tape.position.set(-.1, 0, .06); G.add(tape);
  return [G, { surface: 'desk', el: .8, az: .2, fit: .85, keyI: 1.6 }];
});

def('DC043', 'Máy ghi âm cassette 1980s', (K, P) => {
  const { THREE } = K, G = P.g(), silver = P.m('metal', '#b6b8bb', { rough: .38 }), dark = P.m('plastic', '#1c1c1e'), black = P.m('plastic', '#0e0e0f', { rough: .5 });
  G.add(P.rbox(.26, .055, .15, .008, silver, 0, .0275, 0));
  // loa lưới
  const grille = P.tex('grille', 128, 128, (g, w, h) => { g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a0a0a'; for (let y = 4; y < h; y += 6) for (let x = 4; x < w; x += 6) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); } });
  const gr = P.mesh(new THREE.CircleGeometry(.032, 32), new THREE.MeshStandardMaterial({ map: grille, roughness: .7 }), -.075, .0275, .0752); G.add(gr); G.add(P.torus(.033, .002, silver, -.075, .0275, .075, TAU, 6, 32));
  // cửa băng trong suốt + băng
  G.add(P.box(.11, .045, .004, dark, .055, .03, .0752));
  const cas = P.tex('cassette', 256, 160, (g, w, h) => { g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8301e'; g.fillRect(0, 0, w, 26); g.fillStyle = '#333'; g.font = '16px "DejaVu Sans Mono"'; g.fillText('C-60   A', 10, 52); g.fillStyle = '#222'; g.fillRect(40, 70, w - 80, 50); g.fillStyle = '#ece6d8'; [90, 166].forEach(x => { g.beginPath(); g.arc(x, 95, 18, 0, 7); g.fill(); }); g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(90, 95, 14, 0, 7); g.fill(); });
  G.add(P.mesh(new THREE.PlaneGeometry(.1, .062), new THREE.MeshStandardMaterial({ map: cas, roughness: .5 }), .055, .03, .0775));
  G.add(P.mesh(new THREE.PlaneGeometry(.104, .042), new THREE.MeshPhysicalMaterial({ color: '#cfd8e0', roughness: .05, transparent: true, opacity: .25 }), .055, .03, .079));
  // phím bấm trên đỉnh
  ['#222', '#222', '#c02020', '#222', '#222', '#222'].forEach((c, i) => G.add(P.rbox(.022, .012, .03, .003, P.m('plastic', c), .0 + i * .025 - .01, .058, .045)));
  G.add(P.box(.02, .004, .07, black, -.1, .056, .02)); G.add(P.cyl(.008, .008, .012, black, .1, .06, -.03, 16));
  const handle = P.tube([[-.11, .055, -.06], [-.1, .085, -.065], [.1, .085, -.065], [.11, .055, -.06]], .006, black, 20, 8); G.add(handle);
  // băng cassette trong rời
  const cg = P.g(P.box(.1, .007, .064, new THREE.MeshPhysicalMaterial({ color: '#dfe6ea', roughness: .08, transmission: .5, transparent: true, opacity: .55 }), 0, .0035, 0)); [-.02, .02].forEach(x => cg.add(P.cyl(.011, .011, .0072, P.m('plastic', '#f2f2f2'), x, .0036, 0, 18)));
  cg.add(P.cyl(.016, .016, .006, P.m('plastic', '#3a2414'), -.02, .0035, 0, 24)); cg.position.set(.08, 0, .16); cg.rotation.y = -.3; G.add(cg);
  return [G, { surface: 'desk', el: .45, az: .35, fit: .86 }];
});

def('DC044', 'Túi dù quân dụng trên ghế máy bay', (K, P) => {
  const { THREE } = K, G = P.g();
  const seatT = P.tex('seatfab', 128, 128, (g, w, h) => { g.fillStyle = '#3a4a6a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,190,150,.18)'; for (let i = 0; i < w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } P.speck(g, w, h, 800, 'rgba(0,0,0,.2)', 1.5, 4); });
  const sf = P.tm('cloth', seatT, { rough: 1 }), frame = P.m('metal', '#8a8c90', { rough: .45 }), olive = P.tm('cloth', P.fabricTex('chute', '#4f5634', 441, 3), { rough: 1 }), web = P.m('cloth', '#3e4228', { rough: 1 }), metal = P.m('metal', '#9a9a96', { rough: .3 });
  const seat = (x) => { const g = P.g(P.rbox(.48, .14, .5, .05, sf, 0, .42, 0)); const back = P.rbox(.48, .78, .14, .06, sf, 0, .86, -.25); back.rotation.x = -.14; g.add(back);
    const head = P.rbox(.3, .14, .02, .01, P.m('cloth', '#e6e2d6'), 0, 1.15, -.17); head.rotation.x = -.14; g.add(head);
    g.add(P.rbox(.5, .06, .52, .02, P.m('metal', '#6a6c70'), 0, .32, 0)); [-1, 1].forEach(s => { g.add(P.box(.04, .3, .04, frame, s * .2, .15, .18)); g.add(P.box(.04, .3, .04, frame, s * .2, .15, -.18)); });
    g.position.x = x; return g; };
  G.add(seat(0), seat(.52)); [-.27, .26, .79].forEach(x => G.add(P.rbox(.05, .05, .44, .02, P.m('plastic', '#2a2a2c'), x, .62, -.02)));
  const wallT = P.tex('cabinwall', 512, 256, (g, w, h) => { g.fillStyle = '#cfc8b4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2030'; [[150, 110], [400, 110]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 40, 56, 0, 0, 7); g.fill(); }); g.strokeStyle = '#a8a090'; g.lineWidth = 6; [[150, 110], [400, 110]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 46, 62, 0, 0, 7); g.stroke(); }); });
  const wall = P.mesh(new THREE.PlaneGeometry(1.6, .8), P.tm('plastic', wallT, { rough: .6 }), -.55, .9, 0); wall.rotation.y = Math.PI / 2; wall.userData.noFit = true; G.add(wall);
  const pack = P.rbox(.34, .1, .3, .035, olive, 0, .54, .02); { const p = pack.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + Math.cos(p.getX(i) * 8) * Math.cos(p.getZ(i) * 9) * .012); pack.geometry.computeVertexNormals(); } G.add(pack);
  [-.08, .08].forEach(x => { G.add(P.box(.035, .118, .31, web, x, .54, .02)); G.add(P.rbox(.05, .012, .03, .004, metal, x, .6, .12)); });
  G.add(P.box(.35, .118, .035, web, 0, .54, -.05)); G.add(P.torus(.02, .004, metal, .1, .595, -.05, TAU, 6, 16).rotateX(Math.PI / 2));
  G.add(P.tube([[.12, .59, .1], [.22, .52, .22], [.2, .5, .3]], .012, web, 16, 4)); G.add(P.tube([[-.12, .59, .1], [-.2, .52, .2], [-.22, .49, .26]], .012, web, 16, 4));
  G.add(P.tube([[.0, .595, .12], [.02, .605, .17], [.05, .6, .2]], .003, metal, 10, 5)); G.add(P.torus(.012, .003, metal, .055, .6, .205, TAU, 6, 14));
  return [G, { surface: 'floor', backdrop: false, el: .35, az: .45, fit: .95, keyI: 2.2 }];
});

def('DC045', 'Túi tiền vải & xấp tiền cách điệu', (K, P) => {
  const { THREE } = K, G = P.g();
  const bagT = P.tm('cloth', P.fabricTex('moneybag', '#d9d4c4', 451, 2), { rough: 1 });
  const prof = [[0, 0], [.07, 0], [.11, .03], [.12, .08], [.1, .14], [.05, .19], [.035, .21], [.05, .25], [.04, .26], [0, .26]];
  const bag = P.lathe(prof, bagT, 24); { const p = bag.geometry.attributes.position, r = K.rng(4); for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 7 + y * 30) * .04 * (y > .18 ? 2 : 1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * .85); } bag.geometry.computeVertexNormals(); }
  bag.position.set(-.08, 0, -.02); G.add(bag); const tie = P.torus(.04, .005, P.m('cloth', '#8a7a5a'), -.08, .205, -.02, TAU, 6, 20); tie.rotation.x = Math.PI / 2; tie.scale.z = .85; G.add(tie);
  const stamp = P.tex('bagstamp', 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(40,60,110,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke(); g.fillStyle = 'rgba(40,60,110,.7)'; g.font = 'bold 22px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('BANK', 64, 60); g.font = '14px "DejaVu Sans"'; g.fillText('No. 07', 64, 82); });
  const st = P.mesh(new THREE.PlaneGeometry(.08, .08), new THREE.MeshStandardMaterial({ map: stamp, transparent: true, depthWrite: false }), -.08, .1, -.02 + .108); st.rotation.x = -.15; G.add(st);
  // tiền cách điệu (không sao chép tiền thật: không chân dung, không hoa văn thật, số seri mờ)
  const note = P.tex('stylnote', 256, 110, (g, w, h) => { g.fillStyle = '#c9cfb2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a5a3a'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.lineWidth = 1; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#3a5a3a'; g.font = 'bold 36px "DejaVu Serif"'; g.fillText('20', 18, 50); g.textAlign = 'right'; g.fillText('20', w - 18, h - 18); g.textAlign = 'center'; g.font = '13px "DejaVu Serif"'; g.fillText('TỜ TIỀN MINH HỌA', w / 2, h / 2 + 4);
    g.beginPath(); g.ellipse(w / 2, h / 2, 34, 26, 0, 0, 7); g.stroke(); g.filter = 'blur(2px)'; g.fillText('X 0000 0000 X', w / 2, 26); g.filter = 'none'; });
  const nm = new THREE.MeshStandardMaterial({ map: note, roughness: .8 }), edge = P.m('wood', '#bcc2a6');
  for (let s = 0; s < 3; s++) { const stk = P.g(); stk.add(P.box(.156, .02, .066, [edge, edge, nm, edge, edge, edge], 0, .01, 0)); stk.add(P.box(.03, .021, .067, P.m('cloth', '#e8e0c8'), 0, .0105, 0)); stk.position.set(.1 + (s % 2) * .02, s * .02, .03 + s * .01); stk.rotation.y = .3 - s * .2; G.add(stk); }
  return [G, { surface: 'desk', el: .5, az: .35, fit: .86 }];
});

def('DC046', 'Cà vạt kẹp đen trên khay chứng cứ', (K, P) => {
  const { THREE } = K, G = P.g(); G.add(evTray(K, P, .34, .22, 'VẬT CHỨNG · 1971'));
  const silk = new THREE.MeshPhysicalMaterial({ color: '#0e0e10', roughness: .45, sheen: .6, sheenColor: new THREE.Color('#444') });
  const sh = new THREE.Shape(); sh.moveTo(-.014, 0); sh.lineTo(.014, 0); sh.lineTo(.042, .36); sh.lineTo(0, .41); sh.lineTo(-.042, .36); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .004, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 }); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getY(i) * 12) * .003);
  geo.computeVertexNormals(); const tie = K.mesh(geo, silk); tie.rotation.set(-Math.PI / 2, 0, -1.45); tie.position.set(-.14, .012, .042); G.add(tie);
  const knot = P.rbox(.045, .018, .04, .008, silk, -.15, .016, .045); knot.rotation.y = -1.35 + Math.PI / 2; G.add(knot);
  G.add(P.box(.03, .004, .006, P.m('metal', '#9a9a98'), -.15, .02, .045));
  const clip = P.g(P.rbox(.05, .003, .008, .0015, P.m('metal', '#c9a24a', { rough: .25 }), 0, 0, 0), P.mesh(new THREE.SphereGeometry(.0055, 14, 10), new THREE.MeshPhysicalMaterial({ color: '#f2eee4', roughness: .2, clearcoat: 1, sheen: .5 }), .012, .004, 0));
  clip.position.set(.0, .02, .02); clip.rotation.y = .2; G.add(clip);
  return [G, { surface: 'steel', el: .75, az: .25, fit: .88, keyI: 2.4 }];
});

def('DC047', 'Vé xem bóng rổ 1978', (K, P) => {
  const { THREE } = K, G = P.g();
  const t = P.tex('bballticket', 512, 220, (g, w, h) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b0261c'; g.fillRect(0, 0, w, 40); g.fillRect(w * .74, 0, 3, h);
    g.fillStyle = '#fff'; g.font = 'bold 22px "DejaVu Sans"'; g.fillText('ADMIT ONE · VÉ VÀO CỬA', 16, 28); g.fillStyle = '#b0261c'; g.font = 'bold 24px "DejaVu Sans"'; g.filter = 'blur(2.2px)'; g.fillText('— — — —  vs  — — — —', 16, 84); g.filter = 'none';
    g.font = '18px "DejaVu Sans Mono"'; g.fillText('SEC 112  ROW K  SEAT 7', 16, 124); g.fillText('FRI 1978 · 7:30 PM', 16, 152); g.font = 'bold 30px "DejaVu Sans"'; g.fillText('$4.50', 16, 196);
    g.save(); g.translate(w * .87, h / 2); g.rotate(-Math.PI / 2); g.font = 'bold 18px "DejaVu Sans Mono"'; g.textAlign = 'center'; g.fillText('No 004127', 0, 0); g.restore();
    g.strokeStyle = 'rgba(80,40,20,.4)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(w * .74, 0); g.lineTo(w * .74, h); g.stroke(); P.edgeBurn(g, w, h, 'rgba(110,80,30,A)', .4); });
  const s = P.sheet(.15, .064, P.paperMat(t, { rough: .7, color: '#e0d8c6' }), { seed: 47, curl: .03, lift: .002, seg: 8 }); s.rotation.y = .2; G.add(s);
  const s2 = P.sheet(.15, .064, P.paperMat(t, { rough: .7, color: '#d0c8b6' }), { seed: 48, curl: .02, lift: .0015, seg: 8 }); s2.position.set(-.03, 0, -.05); s2.rotation.y = .45; G.add(s2);
  return [G, { surface: 'desk', el: .85, az: .2, fit: .82 }];
});

def('DC048', 'Vỏ kẹo & hộp sữa trên ghế ô tô', (K, P) => {
  const { THREE } = K, G = P.g();
  const vinyl = new THREE.MeshPhysicalMaterial({ color: '#5a3a26', roughness: .45, clearcoat: .3 });
  const seat = P.rbox(.8, .12, .5, .05, vinyl, 0, .06, 0, 3); G.add(seat); for (let i = -3; i <= 3; i++) G.add(P.box(.004, .121, .48, P.m('plastic', '#3a2416'), i * .11, .061, 0));
  const back = P.rbox(.8, .5, .12, .05, vinyl, 0, .3, -.3, 3); back.rotation.x = -.2; back.userData.noFit = true; G.add(back);
  const milk = P.tex('milkcarton', 256, 256, (g, w, h) => { g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a5aa8'; g.fillRect(0, h * .55, w, h * .45); g.fillStyle = '#2a5aa8'; g.font = 'bold 40px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('SỮA', w / 2, 70); g.fillText('TƯƠI', w / 2, 112); g.fillStyle = '#fff'; g.font = 'bold 22px "DejaVu Sans"'; g.fillText('1/2 PINT', w / 2, h * .75); });
  const mm = new THREE.MeshStandardMaterial({ map: milk, roughness: .6 });
  const carton = P.g(P.box(.07, .1, .07, mm, 0, .05, 0)); const roof = new THREE.Shape(); roof.moveTo(-.035, 0); roof.lineTo(.035, 0); roof.lineTo(0, .03); roof.closePath();
  const rg = new THREE.ExtrudeGeometry(roof, { depth: .07, bevelEnabled: false }); rg.translate(0, 0, -.035); const r1 = K.mesh(rg, P.m('plastic', '#f4f2ea')); r1.position.y = .1; carton.add(r1); carton.add(P.box(.004, .012, .07, P.m('plastic', '#f4f2ea'), 0, .136, 0));
  carton.scale.setScalar(1.5); carton.rotation.set(Math.PI / 2 - .1, 0, .6); carton.position.set(.15, .175, .05); G.add(carton);
  const wrap = P.tex('candywrap', 256, 128, (g, w, h) => { g.fillStyle = '#d82a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6d24a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(20 + i * 32, h / 2, 9, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.font = 'bold 26px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('KẸO BƠ', w / 2, h / 2 + 9); });
  const wm = new THREE.MeshPhysicalMaterial({ map: wrap, roughness: .25, metalness: .3, side: THREE.DoubleSide });
  const w1 = P.sheet(.13, .065, wm, { seed: 48, crumple: .5, seg: 10, lift: .002 }); w1.position.set(-.12, .12, .08); w1.rotation.y = .5; G.add(w1);
  const w2 = P.sheet(.1, .05, wm, { seed: 49, crumple: .7, seg: 10, lift: .002 }); w2.position.set(-.02, .12, .16); w2.rotation.y = -.7; G.add(w2);
  return [G, { surface: 'floor', backWall: 'plaster', el: .6, az: .35, fit: .95, keyI: 2.2 }];
});

def('DC049', 'Giày nữ đế crepe & nhẫn vàng (khay chứng cứ)', (K, P) => {
  const { THREE } = K, G = P.g(); G.add(evTray(K, P, .36, .24, 'VẬT CHỨNG'));
  const leather = new THREE.MeshPhysicalMaterial({ color: '#5a3422', roughness: .5, clearcoat: .3, map: P.leatherTex('shoeleather', '#7a4a30') }), crepe = P.tm('ground', P.noiseTex('crepe', '#b88a52', .18), { rough: 1 });
  const sole = new THREE.Shape(); sole.moveTo(-.11, 0); sole.bezierCurveTo(-.115, .03, -.08, .04, -.04, .035); sole.bezierCurveTo(0, .03, .06, .045, .1, .03); sole.bezierCurveTo(.12, .015, .12, -.02, .1, -.03); sole.bezierCurveTo(.05, -.04, -.02, -.025, -.06, -.03); sole.bezierCurveTo(-.1, -.035, -.115, -.02, -.11, 0);
  const sg = new THREE.ExtrudeGeometry(sole, { depth: .014, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 }); sg.rotateX(-Math.PI / 2); const sm = K.mesh(sg, crepe);
  leather.color.set('#6e4028'); leather.clearcoat = .15;
  const ug = new THREE.ExtrudeGeometry(sole, { depth: .06, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, steps: 6, curveSegments: 16 }); ug.rotateX(-Math.PI / 2); { const p = ug.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.max(0, Math.min(1, y / .066)); const toeH = x > -.03 ? 1 - (x + .03) / .14 * .62 : 1; const ny = y * toeH;
      const shrink = 1 - .8 * Math.pow(t, 1.6); p.setXYZ(i, x * (1 - t * .05), ny, z * shrink); } ug.computeVertexNormals(); }
  const upper = K.mesh(ug, leather); upper.position.y = .014;
  const open = P.mesh(new THREE.CircleGeometry(1, 24), P.basic('#140a05'), -.05, .0735, 0); open.rotation.x = -Math.PI / 2; open.scale.set(.045, .016, 1);
  const shoe = P.g(sm, upper, open); [-.005, .01].forEach(x => shoe.add(P.tube([[x, .062, -.016], [x + .003, .068, 0], [x, .062, .016]], .0025, P.m('cloth', '#3a2214'), 8, 5)));
  shoe.position.set(-.04, .007, 0); shoe.rotation.y = .35; G.add(shoe);
  const ring = P.torus(.009, .0016, new THREE.MeshPhysicalMaterial({ color: '#e2b84a', metalness: 1, roughness: .15 }), .12, .009, .05, TAU, 10, 40); ring.rotation.x = Math.PI / 2 - .2; G.add(ring);
  return [G, { surface: 'steel', el: .6, az: .3, fit: .88, keyI: 2.4 }];
});

def('DC050', 'Viên phấn mòn trên gờ tường', (K, P) => {
  const { THREE } = K, G = P.g();
  const brick = P.tex('brickwall', 512, 512, (g, w, h) => { const r = K.rng(50); g.fillStyle = '#6a6258'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 40) for (let x = (y / 40 % 2) * -60; x < w; x += 120) { g.fillStyle = `hsl(18,${20 + r() * 15}%,${26 + r() * 10}%)`; g.fillRect(x + 3, y + 3, 114, 34); } P.speck(g, w, h, 4000, 'rgba(0,0,0,.2)', 2, 51); P.blotch(g, w, h, 12, 'rgba(240,240,230,A)', 30, 90, .06, 52); });
  const wall = P.mesh(new THREE.PlaneGeometry(.8, .5), P.tm('stone', brick, { rough: 1 }), 0, .25, -.06); wall.userData.noFit = true; G.add(wall);
  const ledge = P.tm('stone', P.noiseTex('ledgestone', '#8a857a', .2), { rough: 1 }); const lg = P.box(.8, .03, .12, ledge, 0, .015, 0); lg.userData.noFit = true; G.add(lg); G.add(P.box(.3, .03, .12, ledge, 0, .015, 0));
  // chữ phấn mờ trên tường (ký hiệu tự đặt)
  const chalkW = P.tex('chalkmarks', 512, 320, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(235,235,225,.55)'; g.lineWidth = 5; g.lineCap = 'round'; [[60, 80, 140, 120], [140, 80, 60, 120]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }); g.beginPath(); g.arc(260, 100, 34, 0, 5.6); g.stroke(); g.beginPath(); g.moveTo(330, 140); g.lineTo(420, 70); g.lineTo(440, 150); g.stroke(); });
  const cw = P.mesh(new THREE.PlaneGeometry(.5, .31), new THREE.MeshStandardMaterial({ map: chalkW, transparent: true, depthWrite: false, roughness: 1 }), 0, .17, -.058); cw.userData.noFit = true; G.add(cw);
  const chalk = P.g(P.cyl(.0055, .006, .06, P.m('stone', '#efede6'), 0, 0, 0, 14)); chalk.children[0].geometry.translate(0, 0, 0); chalk.rotation.set(0, .5, Math.PI / 2); chalk.position.set(.04, .036, .02); G.add(chalk);
  const stub = P.cyl(.0055, .0058, .018, P.m('stone', '#e8e6de'), -.07, .039, .03, 14); stub.rotation.set(Math.PI / 2, 0, .3); G.add(stub);
  G.add(P.mesh(new THREE.CircleGeometry(.03, 16), new THREE.MeshStandardMaterial({ color: '#d8d6ce', transparent: true, opacity: .35, depthWrite: false }), -.02, .0305, .02).rotateX(-Math.PI / 2));
  return [G, { surface: 'stone', el: .3, az: .3, fit: .6, aimY: 5, keyI: 2.2 }];
});

def('DC051', 'Lọ thuốc nhựa trắng 1982', (K, P) => {
  const { THREE } = K, G = P.g();
  const lab = P.tex('pilllabel', 256, 128, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8261e'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18); g.fillStyle = '#999'; g.fillRect(20, 40, 120, 10); g.fillRect(20, 60, 180, 6); g.fillRect(20, 74, 160, 6); g.fillRect(20, 88, 90, 6); });
  const body = P.lathe([[0, 0], [.024, 0], [.026, .004], [.026, .075], [.022, .08], [.02, .082], [.02, .09]], P.m('plastic', '#f0eee8', { rough: .35 }), 32); G.add(body);
  const lb = P.mesh(new THREE.CylinderGeometry(.0262, .0262, .05, 32, 1, true), new THREE.MeshStandardMaterial({ map: lab, roughness: .6 }), 0, .04, 0); G.add(lb);
  const cap = P.cyl(.024, .024, .02, P.m('plastic', '#ffffff', { rough: .4 }), 0, .095, 0, 32); G.add(cap); for (let i = 0; i < 30; i++) { const a = i * TAU / 30; G.add(P.box(.002, .018, .002, P.m('plastic', '#e8e6e0'), Math.cos(a) * .0242, .095, Math.sin(a) * .0242)); }
  const b2 = P.g(body.clone(), lb.clone()); b2.rotation.z = Math.PI / 2; b2.position.set(.09, .026, .04); b2.rotation.y = .5; G.add(b2);
  return [G, { surface: 'steel', el: .4, az: .3, fit: .8, keyI: 2.2 }];
});

def('DC052', 'Nắp màng nhôm & vòng co nhựa', (K, P) => {
  const { THREE } = K, G = P.g();
  const foil = P.tex('foilseal', 256, 256, (g, w, h) => { g.fillStyle = '#c8c8c6'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; for (let r = 10; r < 126; r += 8) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.fillStyle = '#555'; g.font = 'bold 22px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText('NIÊM PHONG', 128, 120); g.font = '14px "DejaVu Sans"'; g.fillText('không dùng nếu rách', 128, 146); });
  const disc = P.mesh(new THREE.CircleGeometry(.03, 40), new THREE.MeshStandardMaterial({ map: foil, metalness: .85, roughness: .3, side: THREE.DoubleSide }), -.04, .001, 0); disc.rotation.x = -Math.PI / 2; G.add(disc);
  const d2 = P.sheet(.06, .06, new THREE.MeshStandardMaterial({ map: foil, metalness: .85, roughness: .3, side: THREE.DoubleSide, alphaMap: P.tex('circA', 64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); }, { srgb: false }), alphaTest: .5 }), { seed: 52, crumple: .4, seg: 10, lift: .003 }); d2.position.set(.03, 0, .04); G.add(d2);
  const band = P.mesh(new THREE.CylinderGeometry(.027, .027, .022, 32, 3, true), new THREE.MeshPhysicalMaterial({ color: '#e8eef2', roughness: .1, transmission: .6, transparent: true, opacity: .5, side: THREE.DoubleSide }), .06, .011, -.04); { const p = band.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setX(i, p.getX(i) * (1 + Math.sin(a * 3) * .08)); } band.geometry.computeVertexNormals(); } band.rotation.z = .3; G.add(band);
  G.add(P.box(.002, .022, .004, P.m('plastic', '#cfd6da'), .087, .011, -.04));
  return [G, { surface: 'steel', el: .7, az: .3, fit: .82, keyI: 2.2 }];
});

def('DC053', 'Viên nang hai màu trên khay inox', (K, P) => {
  const { THREE } = K, G = P.g(); G.add(evTray(K, P, .26, .18, 'MẪU KIỂM NGHIỆM'));
  const a = P.m('plastic', '#c8261e', { rough: .25 }), b = P.m('plastic', '#f2f0ea', { rough: .25 }), r = K.rng(53);
  const capsule = () => { const c = P.g(); const h1 = P.cyl(.0035, .0035, .009, a, 0, .0045, 0, 14), h2 = P.cyl(.0036, .0036, .009, b, 0, -.0045, 0, 14); c.add(h1, h2); c.add(P.mesh(new THREE.SphereGeometry(.0035, 14, 8, 0, TAU, 0, Math.PI / 2), a, 0, .009, 0)); const e = P.mesh(new THREE.SphereGeometry(.0036, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), b, 0, -.009, 0); c.add(e); return c; };
  for (let i = 0; i < 14; i++) { const c = capsule(); c.rotation.set(Math.PI / 2, 0, r() * TAU); c.position.set((r() - .5) * .16, .0095, (r() - .5) * .1); G.add(c); }
  return [G, { surface: 'steel', el: .7, az: .25, fit: .82, keyI: 2.2 }];
});

def('DC054', 'Máy quay phim hộp gỗ 1888 & chân gỗ', (K, P) => {
  const { THREE } = K, G = P.g(), mah = P.tm('wood', P.woodTex('mahog', '#6a2a16', '#2a0e06', { seed: 54, w: 256, h: 256 }), { rough: .4 }), brass = P.m('metal', '#c09a4e', { rough: .3 }), ash = P.tm('wood', P.woodTex('tripod', '#8a6a40', '#4a3218', { seed: 55, w: 256, h: 256 }), { rough: .6 });
  const cam = P.g(); cam.add(P.rbox(.22, .24, .3, .008, mah, 0, 0, 0));
  [[.11, .12, .15], [-.11, .12, .15], [.11, -.12, .15], [-.11, -.12, .15], [.11, .12, -.15], [-.11, .12, -.15]].forEach(([x, y, z]) => cam.add(P.box(.02, .02, .02, brass, x * .98, y * .98, z * .98)));
  cam.add(P.cyl(.04, .045, .04, brass, 0, .02, .17, 24).rotateX(Math.PI / 2)); cam.add(P.cyl(.032, .032, .06, P.m('dark', '#111'), 0, .02, .2, 24).rotateX(Math.PI / 2));
  cam.add(P.mesh(new THREE.CircleGeometry(.028, 24), new THREE.MeshPhysicalMaterial({ color: '#223', roughness: 0, metalness: .2, clearcoat: 1 }), 0, .02, .2301));
  const crank = P.g(P.cyl(.006, .006, .03, brass, 0, 0, 0, 8).rotateZ(Math.PI / 2), P.box(.008, .07, .008, brass, .02, -.03, 0), P.cyl(.008, .008, .04, mah, .03, -.065, 0, 10).rotateZ(Math.PI / 2)); crank.position.set(.125, 0, -.02); cam.add(crank);
  cam.add(P.cyl(.06, .06, .02, mah, 0, .18, -.05, 24).rotateZ(Math.PI / 2)); cam.add(P.cyl(.06, .06, .02, mah, 0, .18, .08, 24).rotateZ(Math.PI / 2));
  cam.add(P.box(.008, .06, .02, brass, -.115, .02, .05)); cam.position.y = 1.32; G.add(cam);
  G.add(P.cyl(.09, .09, .03, ash, 0, 1.19, 0, 20));
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5, fx = Math.cos(a) * .42, fz = Math.sin(a) * .42; G.add(P.tube([[Math.cos(a) * .06, 1.18, Math.sin(a) * .06], [fx, .03, fz]], .016, ash, 2, 6)); G.add(P.cone(.02, .04, brass, fx, .02, fz, 8)); G.children[G.children.length - 1].rotation.x = Math.PI; }
  G.add(P.cyl(.02, .02, .25, ash, 0, 1.05, 0, 8));
  return [G, { surface: 'floor', backWall: 'plaster', el: .2, az: .55, fit: .9, keyI: 2.4 }];
});

def('DC055', 'Cuộn phim giấy & dải khung hình', (K, P) => {
  const { THREE } = K, G = P.g();
  const strip = P.tex('filmstrip', 1024, 128, (g, w, h) => { g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2018'; for (let x = 6; x < w; x += 22) { g.fillRect(x, 6, 10, 12); g.fillRect(x, h - 18, 10, 12); }
    for (let i = 0; i < 7; i++) { const x = 14 + i * 145; g.fillStyle = '#3a3028'; g.fillRect(x, 26, 132, 76); P.photo(g, x + 4, 30, 124, 68, (i + 2) % 6, 550 + i, [200, 190, 165]); } });
  const sm = new THREE.MeshStandardMaterial({ map: strip, roughness: .6, side: THREE.DoubleSide, transparent: true, opacity: .95 });
  const geo = new THREE.PlaneGeometry(.55, .07, 60, 1); geo.rotateX(-Math.PI / 2); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, .002 + Math.max(0, Math.sin((x + .27) * 6)) * .02); p.setZ(i, p.getZ(i) + Math.sin(x * 4) * .03); } geo.computeVertexNormals(); }
  const st = K.mesh(geo, sm); st.position.set(.08, 0, .05); G.add(st);
  const reel = P.g(); const side = P.m('metal', '#6a6a66', { rough: .45 }); [-1, 1].forEach(s => { const d = P.cyl(.07, .07, .003, side, 0, s * .022, 0, 32); reel.add(d); for (let i = 0; i < 4; i++) { const hole = P.cyl(.016, .016, .0035, P.basic('#111'), Math.cos(i * TAU / 4) * .04, s * .022, Math.sin(i * TAU / 4) * .04, 16); reel.add(hole); } });
  reel.add(P.cyl(.055, .055, .04, P.tm('cloth', P.tex('rollside', 64, 64, (g, w, h) => { g.fillStyle = '#7a6a48'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,20,10,.5)'; for (let i = 0; i < w; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } })), 0, 0, 0, 32));
  reel.add(P.cyl(.01, .01, .05, P.m('metal', '#999'), 0, 0, 0, 12)); reel.position.set(-.2, .024, -.02); G.add(reel);
  return [G, { surface: 'desk', el: .55, az: .35, fit: .86 }];
});

def('DC056', 'Gương đứng khung chạm phủ vải trắng', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('mirrorframe', '#6a4422', '#2a1808', { seed: 56, w: 256, h: 256 }), { rough: .4 }), gilt = P.m('metal', '#a88a48', { rough: .4 });
  const W = .66, H = 1.3, bw = .07, cy = .98, fr = P.g();
  // khung chữ nhật: thanh gỗ + gờ trong mạ + hạt chạm + hoa hồng góc
  [[0, H / 2 - bw / 2, W, bw], [0, -H / 2 + bw / 2, W, bw], [-W / 2 + bw / 2, 0, bw, H], [W / 2 - bw / 2, 0, bw, H]].forEach(([x, y, w, h]) => fr.add(P.rbox(w, h, .05, .012, wood, x, y, 0)));
  const iw = W - bw * 2, ih = H - bw * 2;
  [[0, ih / 2, iw + .02, .012], [0, -ih / 2, iw + .02, .012], [-iw / 2, 0, .012, ih + .02], [iw / 2, 0, .012, ih + .02]].forEach(([x, y, w, h]) => fr.add(P.box(w, h, .014, gilt, x, y, .026)));
  const bead = new THREE.SphereGeometry(.009, 8, 6);
  for (let i = 0; i < 13; i++) { const y = -H / 2 + bw + .03 + i * (H - bw * 2 - .06) / 12; [-1, 1].forEach(s => fr.add(P.mesh(bead, gilt, s * (W / 2 - bw / 2), y, .028))); }
  for (let i = 0; i < 6; i++) { const x = -W / 2 + bw + .03 + i * (W - bw * 2 - .06) / 5; [-1, 1].forEach(s => fr.add(P.mesh(bead, gilt, x, s * (H / 2 - bw / 2), .028))); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { const ro = P.lathe([[0, 0], [.03, 0], [.032, .006], [.022, .012], [.026, .016], [.012, .022], [0, .026]], gilt, 16); ro.rotation.x = Math.PI / 2; ro.position.set(sx * (W / 2 - bw / 2), sy * (H / 2 - bw / 2), .022); fr.add(ro); });
  // mái chạm trên đỉnh: hai cuộn xoắn + vỏ sò
  [-1, 1].forEach(s => fr.add(P.tube([[0, H / 2, .0], [s * .08, H / 2 + .07, 0], [s * .18, H / 2 + .05, 0], [s * .2, H / 2 + .01, 0], [s * .17, H / 2 + .02, 0]], .014, wood, 20, 8)));
  const shell = P.lathe([[0, 0], [.07, 0], [.06, .02], [.035, .04], [0, .045]], wood, 12, 0, H / 2 + .02, 0); shell.rotation.x = Math.PI / 2; shell.scale.set(1, 1, .4); fr.add(shell);
  // mặt gương: phản chiếu giả bằng texture + kim loại
  const mt = P.tex('mirrorface', 256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a4048'); gr.addColorStop(.45, '#8a96a2'); gr.addColorStop(.5, '#c8d2da'); gr.addColorStop(.56, '#7a8692'); gr.addColorStop(1, '#262a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); P.blotch(g, w, h, 10, 'rgba(60,50,30,A)', 10, 40, .18, 561); });
  fr.add(P.mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshPhysicalMaterial({ map: mt, metalness: .7, roughness: .08, clearcoat: 1 }), 0, 0, .006));
  fr.add(P.box(W, H, .01, wood, 0, 0, -.022));
  // vải rủ: lưới vắt qua thanh trên, rủ trước gương, có nếp + một góc vén lên
  const r = .045, CW = .8, CH = 1.24, nx = 44, ny = 64, wrap = Math.PI * r + .1;
  const cg = new THREE.PlaneGeometry(CW, wrap + CH, nx, ny), p = cg.attributes.position, rn = K.rng(562), top = H / 2 - bw / 2;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); const s = (wrap + CH) / 2 - p.getY(i) - wrap; let X = x, Y, Z;
    if (s < 0) { const ph = Math.min(Math.PI, -s / r); Y = top + r * Math.sin(ph) - Math.max(0, -s - Math.PI * r); Z = r * Math.cos(ph) - (ph >= Math.PI ? .0 : 0); }
    else { const hem = 1 - .07 * Math.sin(x * 9 + 1) - .04 * Math.sin(x * 23); const ss = Math.min(s, CH * hem); const A = .004 + ss * .035;
      Y = top - ss; Z = r + Math.sin(x * 28 + Math.sin(ss * 4) * 1.5) * A + Math.sin(x * 11 + ss * 3) * A * .7 + rn() * .0015;
      const out = Math.max(0, Math.abs(x) - W / 2 + .02); Z -= out * 1.1 * Math.min(1, ss * 6); X = x - Math.sign(x) * out * .35;
      // góc dưới phải vén lên, gấp ra trước
      const k = THREE.MathUtils.smoothstep(x - .06 + (ss - CH * .62) * .9, 0, .3);
      if (k > 0) { Y += k * .26; Z += k * .07 + Math.sin(k * Math.PI) * .05; X -= k * .05; }
      if (s > CH * hem) { Y -= (s - CH * hem) * .02; } }
    p.setXYZ(i, X, Y, Z); }
  cg.computeVertexNormals();
  const cloth = P.tm('cloth', P.fabricTex('sheetw', '#e6e2d8', 561, 2), { rough: .95, side: THREE.DoubleSide, color: '#d0ccc2' });
  fr.add(K.mesh(cg, cloth));
  fr.rotation.x = -.06; fr.position.y = cy; G.add(fr);
  // chân đứng: hai trụ tiện + chân cong
  [-1, 1].forEach(s => { const x = s * (W / 2 + .045);
    G.add(P.lathe([[0, 0], [.022, 0], [.022, .1], [.03, .14], [.018, .2], [.02, .7], [.028, .76], [.016, .8], [.016, 1.4], [.026, 1.44], [.012, 1.5], [0, 1.52]], wood, 14, x, .06, 0));
    G.add(P.mesh(new THREE.SphereGeometry(.022, 10, 8), gilt, x, cy, 0)).children;
    G.add(P.sweep([[x, .06, -.24], [x, .1, -.12], [x, .07, 0], [x, .1, .12], [x, .06, .24]], () => .022, wood, { n: 16, rs: 8 }));
    [-.24, .24].forEach(z => G.add(P.mesh(new THREE.SphereGeometry(.028, 10, 8), wood, x, .03, z))); });
  G.add(P.cyl(.014, .014, W + .09, wood, 0, .2, 0, 10).rotateZ(Math.PI / 2));
  { const wl = P.box(4, 2.6, .05, P.tm('wood', P.wallTex('paper'), { rough: .95 }), 0, 1.3, -.7); wl.userData.noFit = true; G.add(wl); }
  return [G, { surface: 'floor', backdrop: false, el: .08, az: .4, fit: .98, aimY: .95, keyI: 2.8, keyDir: [-.6, .7, .7], rimI: 1.2 }];
});

def('DC057', 'Đĩa sứ viền xanh & cốc thiếc', (K, P) => {
  const { THREE } = K, G = P.g(), wood = P.tm('wood', P.woodTex('farmtable', '#6a4a2a', '#2e1e0e', { seed: 57, planks: 4 }), { rough: .7 });
  const plate = (x, z, s = 1) => { const p = P.g(P.lathe([[0, 0], [.1 * s, 0], [.11 * s, .004], [.13 * s, .016], [.135 * s, .019], [.13 * s, .02], [0, .008]], new THREE.MeshPhysicalMaterial({ color: '#cfcbc0', roughness: .3, clearcoat: .4 }), 32)); const rim = P.torus(.127 * s, .0035, P.m('plastic', '#2a4a8a'), 0, .019, 0, TAU, 4, 40); rim.rotation.x = Math.PI / 2; p.add(rim); const rim2 = P.torus(.1 * s, .0015, P.m('plastic', '#2a4a8a'), 0, .0045, 0, TAU, 4, 40); rim2.rotation.x = Math.PI / 2; p.add(rim2); p.position.set(x, 0, z); G.add(p); return p; };
  plate(-.2, .02); const st = plate(.08, -.06); plate(.08, -.06, .96).position.y = .02; plate(.08, -.06, .92).position.y = .04;
  const pew = P.m('metal', '#8a8c88', { rough: .55 }); const cup = P.g(P.lathe([[0, 0], [.035, 0], [.038, .01], [.036, .05], [.04, .09], [.041, .095], [.038, .095], [.034, .05], [.035, .012], [0, .012]], pew, 24), P.tube([[.038, .075, 0], [.065, .07, 0], [.065, .03, 0], [.037, .025, 0]], .005, pew, 12, 6));
  cup.position.set(.27, 0, .1); cup.rotation.y = -.5; G.add(cup);
  return [G, { surface: 'desk', el: .5, az: .3, fit: .86 }];
});

def('DC058', 'Thư nhàu chữ nguệch ngoạc (giấy)', (K, P) => {
  const { THREE } = K, G = P.g();
  const t = P.tex('scrawl', 420, 560, (g, w, h) => { P.paperBase(g, w, h, { color: '#d9cba6', age: .9, seed: 581 }); const r = K.rng(582); g.strokeStyle = 'rgba(52,32,18,.85)'; g.lineCap = 'round';
    for (let l = 0; l < 11; l++) { let x = 30 + r() * 20, y = 60 + l * 42 + r() * 8; g.lineWidth = 2 + r() * 1.5; g.beginPath(); g.moveTo(x, y);
      while (x < w - 40 - r() * 80) { const dx = 6 + r() * 12; g.quadraticCurveTo(x + dx / 2, y - 8 - r() * 16, x + dx, y + (r() - .5) * 8); x += dx; if (r() < .12) { x += 10; g.moveTo(x, y); } } g.stroke(); }
    P.blotch(g, w, h, 5, 'rgba(52,32,18,A)', 4, 12, .5, 583); P.blotch(g, w, h, 8, 'rgba(120,85,40,A)', 20, 70, .18, 584); P.edgeBurn(g, w, h, 'rgba(90,60,20,A)', .6); });
  const s = P.sheet(.21, .28, P.paperMat(t), { seed: 58, crumple: .5, wave: .3, seg: 24 }); s.rotation.y = .15; G.add(s);
  const env = P.tex('scrawlenv', 300, 160, (g, w, h) => { P.paperBase(g, w, h, { color: '#cdbb94', age: .8, seed: 585 }); P.scribble(g, 80, 70, 160, 3, 22, 'rgba(52,32,18,.8)', 586); });
  const e = P.sheet(.15, .08, P.paperMat(env), { seed: 59, crumple: .2, lift: .002 }); e.position.set(.16, 0, .1); e.rotation.y = -.4; G.add(e);
  return [G, { surface: 'desk', el: .9, az: .15, fit: .9 }];
});

def('DC059', 'Còi cảnh sát đồng & đèn bão thiếc', (K, P) => {
  const { THREE } = K, G = P.g(), brass = P.m('metal', '#b8924a', { rough: .3 }), tin = P.tm('metal', P.rustTex('tinlamp', '#4a4a46', .35), { rough: .55, metal: .8 });
  const wh = P.g(P.cyl(.009, .009, .05, brass, 0, 0, 0, 16).rotateZ(Math.PI / 2), P.cyl(.012, .012, .02, brass, .02, -.005, 0, 16)); wh.children[1].rotation.x = Math.PI / 2; wh.add(P.box(.014, .004, .016, P.basic('#0a0a0a'), -.005, .009, 0)); wh.add(P.torus(.008, .0018, brass, -.03, 0, 0, TAU, 6, 14));
  wh.add(P.tube([[-.038, 0, 0], [-.07, -.008, .02], [-.1, -.01, .05], [-.12, -.01, .03]], .0015, brass, 16, 4)); wh.position.set(.13, .012, .08); wh.rotation.y = -.6; G.add(wh);
  // đèn mắt bò: thân trụ, mũ có chụp thông khói, thấu kính lồi phía trước
  const lamp = P.g(P.cyl(.06, .062, .16, tin, 0, .08, 0, 28), P.cyl(.065, .065, .01, tin, 0, .005, 0, 28), P.cone(.06, .05, tin, 0, .185, 0, 28), P.cyl(.02, .02, .03, tin, 0, .22, 0, 12), P.cone(.03, .02, tin, 0, .245, 0, 12));
  lamp.add(P.cyl(.035, .038, .03, brass, 0, .09, .07, 24).rotateX(Math.PI / 2)); const lens = P.mesh(new THREE.SphereGeometry(.032, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#ffe8b0', emissive: '#ff9a40', emissiveIntensity: 1.2, roughness: .05, clearcoat: 1 }), 0, .09, .085); lens.rotation.x = Math.PI / 2; lamp.add(lens);
  lamp.add(P.tube([[-.06, .2, 0], [0, .27, 0], [.06, .2, 0]], .004, tin, 12, 6)); lamp.add(P.box(.012, .06, .02, tin, -.065, .09, 0));
  const L = new THREE.SpotLight('#ffb060', 3, 2, .5, .6, 2); L.position.set(0, .09, .1); L.target.position.set(0, 0, .8); lamp.add(L, L.target); lamp.position.set(-.06, 0, -.04); lamp.rotation.y = .4; G.add(lamp);
  return [G, { surface: 'cobble', backdrop: false, el: .35, az: .35, fit: .85, keyI: 2 }];
});

def('DC060', 'Máy tính bàn 2000 (CRT be, bàn phím, chuột bi)', (K, P) => {
  const { THREE } = K, G = P.g(), beige = P.m('plastic', '#d8d0bc', { rough: .5 }), dk = P.m('plastic', '#3a3a3a');
  const mon = P.g(P.rbox(.4, .36, .12, .02, beige, 0, .22, .05), P.cone(.18, .3, beige, 0, .22, -.15, 4)); mon.children[1].rotation.set(-Math.PI / 2, Math.PI / 4, 0); mon.children[1].scale.set(1, 1, .9);
  const scr = P.tex('crtscreen', 256, 192, (g, w, h) => { g.fillStyle = '#0c1a30'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a6aa8'; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#ddd'; for (let i = 0; i < 5; i++) { g.fillRect(10, 12 + i * 30, 16, 14); g.fillRect(8, 30 + i * 30, 20, 3); } g.fillStyle = '#c8c8c8'; g.fillRect(70, 40, 140, 90); g.fillStyle = '#1a3a8a'; g.fillRect(70, 40, 140, 12); g.fillStyle = '#333'; g.font = '10px "DejaVu Sans Mono"'; ['C:\\>dir', 'GHICHU.TXT', 'THU_01.DOC'].forEach((t, i) => g.fillText(t, 76, 66 + i * 14)); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, y, w, 1); } });
  const sc = P.mesh(new THREE.PlaneGeometry(.31, .24), new THREE.MeshStandardMaterial({ map: scr, emissive: '#ffffff', emissiveMap: scr, emissiveIntensity: .8, roughness: .2 }), 0, .23, .111); mon.add(sc);
  mon.add(P.rbox(.2, .03, .18, .01, beige, 0, .015, -.02)); mon.add(P.cyl(.004, .004, .002, P.m('plastic', '#3c3'), .17, .06, .111, 8).rotateX(Math.PI / 2));
  G.add(mon);
  const kb = P.g(P.rbox(.44, .025, .16, .008, beige, 0, .0125, 0)); for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) kb.add(P.rbox(.022, .01, .022, .003, P.m('plastic', '#e6dfcc'), -.19 + c * .027, .028, -.055 + r * .027));
  kb.add(P.rbox(.16, .01, .022, .003, P.m('plastic', '#e6dfcc'), 0, .028, .08)); kb.position.set(0, 0, .3); kb.rotation.x = -.05; G.add(kb);
  const mouse = P.g(P.mesh(new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2), beige)); mouse.children[0].scale.set(.03, .022, .05); mouse.add(P.box(.001, .006, .03, dk, 0, .02, .02)); mouse.position.set(.32, 0, .3); G.add(mouse);
  G.add(P.tube([[.32, .01, .25], [.3, .01, .15], [.22, .01, .1], [.15, .02, .0]], .0025, P.m('plastic', '#cfc8b4'), 20, 5));
  G.add(P.rbox(.22, .003, .19, .01, P.m('cloth', '#2a3a6a'), .32, .0015, .3));
  return [G, { surface: 'desk', el: .3, az: .35, fit: .9 }];
});

// ======================================================================= LÔ 4 · DC061–DC075
def('DC061', 'Túi chứng cứ DNA niêm phong', (K, P) => {
  const { THREE } = K, G = P.g();
  const bagT = P.tex('dnabag', 512, 700, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(235,240,245,.18)'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ec'; g.fillRect(30, 90, w - 60, 230);
    g.fillStyle = '#b81e1e'; g.fillRect(30, 90, w - 60, 40); g.fillStyle = '#fff'; g.font = 'bold 26px "DejaVu Sans"'; g.fillText('TÚI CHỨNG CỨ · MẪU SINH HỌC', 44, 120);
    g.fillStyle = '#222'; g.font = '20px "DejaVu Sans Mono"'; ['Vụ số: ____________', 'Mẫu: ____  Ngày: __/__/__', 'Người thu: __________'].forEach((t, i) => g.fillText(t, 44, 170 + i * 36));
    g.fillStyle = '#111'; for (let i = 0; i < 60; i++) g.fillRect(60 + i * 6.5, 280, i % 3 ? 2 : 4, 30);
    g.fillStyle = '#b81e1e'; g.fillRect(0, 20, w, 44); g.fillStyle = '#fff'; g.font = 'bold 20px "DejaVu Sans"'; for (let x = 10; x < w; x += 240) g.fillText('NIÊM PHONG · KHÔNG MỞ', x, 50);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); });
  const bm = new THREE.MeshPhysicalMaterial({ map: bagT, transparent: true, roughness: .15, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const bag = P.sheet(.2, .27, bm, { seed: 61, crumple: .15, wave: .2, seg: 16, lift: .012 }); bag.rotation.y = .2; G.add(bag);
  // vật bên trong: tăm bông trong ống
  const tube = P.g(P.cyl(.007, .007, .11, new THREE.MeshPhysicalMaterial({ color: '#e8eef2', roughness: .1, transmission: .5, transparent: true, opacity: .7 }), 0, 0, 0, 14), P.cyl(.0075, .0075, .02, P.m('plastic', '#2a5ab0'), 0, .06, 0, 14), P.cyl(.0015, .0015, .09, P.m('wood', '#e8dcc0'), 0, -.005, 0, 6));
  tube.rotation.set(Math.PI / 2, 0, 1.2); tube.position.set(.01, .008, .06); G.add(tube);
  const tag = P.tex('barcodetag', 256, 96, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = 0; i < 50; i++) g.fillRect(14 + i * 4.4, 10, i % 4 ? 1.5 : 3, 50); g.font = '14px "DejaVu Sans Mono"'; g.fillText('KA-2009-0412-B', 30, 84); });
  const tg = P.sheet(.07, .026, P.paperMat(tag, { color: '#e8e8e8' }), { seed: 62, lift: .018, seg: 2 }); tg.position.set(.05, 0, -.1); tg.rotation.y = -.2; G.add(tg);
  return [G, { surface: 'steel', el: .8, az: .2, fit: .95, keyI: 1.3 }];
});

def('DC062', 'Biển giờ giới nghiêm viết tay & chốt cửa mới', (K, P) => {
  const { THREE } = K, G = P.g(), door = P.tm('wood', P.woodTex('doorpaint', '#5a5a52', '#2e2e28', { seed: 62, planks: 5 }), { rough: .8 });
  G.add(P.box(.9, 1.0, .04, door, 0, .5, -.02));
  const sign = P.tex('curfew', 400, 300, (g, w, h) => { g.fillStyle = '#b89a6a'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 1500, 'rgba(60,40,20,.2)', 2, 3); g.strokeStyle = 'rgba(90,60,30,.4)'; g.lineWidth = 1; for (let y = 0; y < h; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 2); g.stroke(); }
    const c = '#111'; P.hand(g, 'GIỜ GIỚI NGHIÊM', 26, 80, 40, c, 621, { font: '"DejaVu Sans"', slant: -.05, jit: 2 }); P.hand(g, 'Sau 21:00', 60, 150, 44, '#8a1a12', 622, { font: '"DejaVu Sans"', slant: -.05, jit: 2 }); P.hand(g, 'KHÓA CỬA - Ở TRONG NHÀ', 22, 220, 28, c, 623, { font: '"DejaVu Sans"', slant: -.05, jit: 2 }); });
  const sm = P.sheet(.36, .27, P.paperMat(sign, { color: '#c8c0b0' }), { seed: 62, wave: .3, seg: 8 }); sm.rotation.x = Math.PI / 2; sm.position.set(-.1, .66, .002); G.add(sm);
  [[-.26, .78], [.06, .78], [-.26, .54], [.06, .54]].forEach(([x, y]) => G.add(P.mesh(new THREE.SphereGeometry(.007, 8, 6), P.m('metal', '#888'), x, y, .006)));
  const steel = P.m('metal', '#8e9092', { rough: .4 });
  const bolt = P.g(P.box(.16, .04, .012, steel, 0, 0, 0), P.cyl(.009, .009, .2, steel, .02, 0, .012, 14).rotateZ(Math.PI / 2), P.box(.012, .035, .012, steel, -.04, .015, .022), P.box(.05, .04, .03, steel, .16, 0, .008));
  [[-.06, 0], [.06, 0], [.16, .012], [.16, -.012]].forEach(([x, y]) => bolt.add(P.cyl(.004, .004, .004, P.m('metal', '#999'), x, y, .008, 8).rotateX(Math.PI / 2)));
  bolt.scale.setScalar(1.7); bolt.position.set(.12, .42, .01); G.add(bolt);
  const wall = P.box(2.4, 1.6, .05, P.tm('wood', P.wallTex('plaster'), { rough: .95 }), 0, .8, -.07); wall.userData.noFit = true; G.add(wall);
  return [G, { surface: 'floor', backdrop: false, el: .12, az: .3, fit: .98, aimY: .55, keyI: 2.4, keyDir: [-.6, .7, .7] }];
});

def('DC063', 'Lều cắm trại nhỏ bị sập', (K, P) => {
  const { THREE } = K, G = P.g();
  const fab = P.tm('cloth', P.fabricTex('nyltent', '#a88a3a', 631, 3), { rough: .7, side: THREE.DoubleSide, color: '#c8b070' });
  const geo = new THREE.PlaneGeometry(1.6, 1.3, 40, 32), p = geo.attributes.position, r = K.rng(63); geo.rotateX(-Math.PI / 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = .02 + Math.max(0, .5 - Math.hypot((x + .25) * 1.1, z * 1.3) * .9) * (x < .25 ? 1 : .35); y += Math.sin(x * 9 + z * 4) * .025 + Math.sin(x * 3 - z * 7) * .02 + r() * .006; p.setY(i, Math.max(.008, y)); }
  geo.computeVertexNormals(); G.add(K.mesh(geo, fab));
  const pole = P.m('metal', '#4a4a4a', { rough: .4 }); G.add(P.tube([[-.7, .02, -.45], [-.45, .3, -.2], [-.25, .45, 0], [-.05, .3, .22], [.05, .03, .4]], .006, pole, 20, 6)); G.add(P.tube([[.3, .02, -.55], [.45, .12, -.2], [.55, .2, .1], [.8, .015, .4]], .006, pole, 16, 6));
  const stake = (x, z, ry, out) => { const s = P.g(P.cyl(.004, .003, .18, P.m('metal', '#b8b8b8'), 0, 0, 0, 6), P.torus(.012, .003, P.m('metal', '#b8b8b8'), 0, .095, 0, Math.PI, 4, 8)); s.rotation.set(Math.PI / 2 - (out ? .1 : 1.2), ry, 0); s.position.set(x, out ? .006 : .05, z); G.add(s); };
  stake(.95, .6, .4, true); stake(-.95, -.7, 2, true); stake(.9, -.6, -.8, false); stake(-.85, .7, 3, false);
  G.add(P.tube([[.8, .02, -.62], [.9, .04, -.6]], .002, P.m('cloth', '#ddd'), 4, 4)); G.add(P.tube([[-.78, .01, .65], [-.84, .05, .7]], .002, P.m('cloth', '#ddd'), 4, 4));
  return [G, { surface: 'grass', el: .38, az: .4, fit: .95, keyI: 2.4, keyDir: [-.6, .7, .5] }];
});

def('DC064', 'Túi nilon tím đựng quần áo & thùng rác kim loại', (K, P) => {
  const { THREE } = K, G = P.g();
  const purple = new THREE.MeshPhysicalMaterial({ color: '#5a2a78', roughness: .35, clearcoat: .6, side: THREE.DoubleSide });
  const prof = [[0, 0], [.12, 0], [.16, .05], [.17, .18], [.15, .3], [.09, .38], [.03, .42], [.025, .45], [0, .45]]; const bag = P.lathe(prof, purple, 28);
  { const p = bag.geometry.attributes.position, r = K.rng(64); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i); const k = 1 + Math.sin(a * 5 + y * 20) * .06 + Math.sin(a * 11) * .03 + (r() - .5) * .02; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * .8); } bag.geometry.computeVertexNormals(); }
  bag.position.set(-.18, 0, .05); G.add(bag); [-1, 1].forEach(s => { const h = P.torus(.04, .012, purple, -.18 + s * .025, .47, .05, Math.PI * 1.3, 6, 12); h.rotation.set(0, s * .5, s * .6 - Math.PI * .15); G.add(h); }); G.add(P.mesh(new THREE.SphereGeometry(.03, 10, 8), purple, -.18, .455, .05));
  
  const zinc = P.tm('metal', P.tex('zinccan', 256, 256, (g, w, h) => { g.fillStyle = '#8a8e90'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, 0, 6, h); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x + 8, 0, 6, h); } P.blotch(g, w, h, 12, 'rgba(60,50,40,A)', 10, 40, .3, 3); }), { rough: .45, metal: .85 });
  const can = P.g(P.cyl(.24, .21, .62, zinc, 0, .31, 0, 32, true), P.cyl(.21, .21, .01, zinc, 0, .005, 0, 32), P.torus(.24, .01, zinc, 0, .62, 0, TAU, 6, 32).rotateX(Math.PI / 2));
  const lid = P.g(P.cyl(.255, .255, .03, zinc, 0, 0, 0, 32), P.cone(.25, .06, zinc, 0, .045, 0, 32), P.tube([[-.06, .08, 0], [0, .11, 0], [.06, .08, 0]], .008, zinc, 8, 6)); lid.position.set(.0, .66, 0); lid.rotation.z = .08; can.add(lid);
  [-1, 1].forEach(s => can.add(P.tube([[s * .24, .5, -.05], [s * .27, .52, 0], [s * .24, .5, .05]], .007, zinc, 8, 5)));
  can.position.set(.28, 0, -.1); G.add(can);
  return [G, { surface: 'cobble', backWall: 'plaster', el: .3, az: .4, fit: .9, keyI: 2.2 }];
});

def('DC065', 'Vé xe buýt Ireland 2009 & tem ÉIRE (hư cấu)', (K, P) => {
  const { THREE } = K, G = P.g();
  // vé: giấy cũ, song ngữ Anh/Ireland, hãng hư cấu, không logo thật
  const t = P.tex('busticket_ie', 640, 280, (g, w, h) => { P.paperBase(g, w, h, { color: '#e8e4d2', age: .6, seed: 651 });
    g.fillStyle = '#1e6a48'; g.fillRect(0, 0, w, 44); g.fillStyle = '#f2eee0'; g.font = 'bold 24px "DejaVu Sans"'; g.fillText('RIVERLINE COUNTY BUS', 16, 30); g.font = '16px "DejaVu Sans"'; g.fillText('Bus an Chontae', 440, 30);
    g.fillStyle = '#1a1a1a'; g.font = 'bold 26px "DejaVu Sans"'; g.fillText('SINGLE / AONTURAS', 16, 82);
    g.font = '19px "DejaVu Sans Mono"'; ['ROUTE / BEALACH   17A', 'FROM / Ó    EYRE SQUARE', 'TO / GO     SALTHILL PROM', '31 JAN 2009    23:47', 'ADULT  €2.20   No 004181'].forEach((s, i) => g.fillText(s, 16, 116 + i * 30));
    g.strokeStyle = 'rgba(30,106,72,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 420; x < w - 14; x += 4) g.lineTo(x, 120 + i * 14 + Math.sin(x * .08 + i) * 5); g.stroke(); }
    g.fillStyle = 'rgba(160,40,30,.75)'; g.font = 'bold 15px "DejaVu Sans Mono"'; g.save(); g.translate(470, 250); g.rotate(-.08); g.fillText('VALIDATED 23:48', 0, 0); g.restore();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(w / 2, 50); g.lineTo(w / 2, h); g.stroke(); g.setLineDash([]);
    P.blotch(g, w, h, 6, 'rgba(120,90,40,A)', 20, 60, .12, 652); P.edgeBurn(g, w, h, 'rgba(110,80,30,A)', .5); });
  t.wrapS = THREE.ClampToEdgeWrapping;
  const TW = .14, TD = .06, th = .0012, edge = P.m('cloth', '#d6d0bc', { rough: .95 });
  const half = (off) => { const m = t.clone(); m.needsUpdate = true; m.repeat.set(.5, 1); m.offset.set(off, 0); return new THREE.MeshStandardMaterial({ map: m, roughness: .95, envMapIntensity: .4 }); };
  const back = P.m('cloth', '#ddd8c4', { rough: .95 });
  const L = P.box(TW / 2, th, TD, [edge, edge, half(0), back, edge, edge], -TW / 4, th / 2, 0);
  const hinge = P.g(); hinge.position.set(0, th, 0); hinge.rotation.z = .32; // nếp gấp giữa, nửa phải hơi dựng
  hinge.add(P.box(TW / 2, th, TD, [edge, edge, half(.5), back, edge, edge], TW / 4, -th / 2, 0));
  hinge.add(P.cyl(th * .6, th * .6, TD, edge, 0, -th / 2, 0, 6).rotateX(Math.PI / 2));
  const ticket = P.g(L, hinge); ticket.add(P.cyl(.0035, .0035, th * 1.5, P.basic('#3a2a1a'), -.062, th / 2, -.02, 12)); // lỗ bấm
  ticket.rotation.y = .18; ticket.position.set(-.035, 0, .012); G.add(ticket);
  // tem ÉIRE hư cấu: răng cưa bằng alpha, hình minh họa nhỏ, mệnh giá €
  const stamp = (k, col, val, draw) => P.tex('eire_stamp' + k, 200, 240, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f3efe2'; g.fillRect(8, 8, w - 16, h - 16);
    g.globalCompositeOperation = 'destination-out'; for (let x = 8; x <= w - 8; x += 15) { g.beginPath(); g.arc(x, 8, 6, 0, 7); g.arc(x, h - 8, 6, 0, 7); g.fill(); } for (let y = 8; y <= h - 8; y += 15) { g.beginPath(); g.arc(8, y, 6, 0, 7); g.arc(w - 8, y, 6, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
    g.fillStyle = col; g.fillRect(22, 22, w - 44, h - 44); g.save(); g.beginPath(); g.rect(30, 30, w - 60, h - 92); g.clip(); draw(g, w, h); g.restore();
    g.fillStyle = '#f3efe2'; g.font = 'bold 22px "DejaVu Serif"'; g.textAlign = 'left'; g.fillText('ÉIRE', 30, h - 34); g.textAlign = 'right'; g.font = 'bold 22px "DejaVu Sans"'; g.fillText(val, w - 28, h - 34); });
  const lighthouse = (g, w, h) => { g.fillStyle = '#cfe0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a6a80'; g.fillRect(0, h - 90, w, 60); g.fillStyle = '#f6f2e6'; g.beginPath(); g.moveTo(88, 150); g.lineTo(112, 150); g.lineTo(106, 60); g.lineTo(94, 60); g.fill(); g.fillStyle = '#a33'; g.fillRect(94, 90, 12, 14); g.fillRect(92, 50, 16, 12); g.fillStyle = '#ffd860'; g.beginPath(); g.moveTo(108, 56); g.lineTo(190, 36); g.lineTo(190, 70); g.fill(); };
  const swan = (g, w, h) => { g.fillStyle = '#dfe9d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a8a6a'; g.fillRect(0, 120, w, 40); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(100, 118, 40, 16, 0, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(70, 112); g.quadraticCurveTo(52, 60, 76, 58); g.stroke(); g.fillStyle = '#e08a20'; g.fillRect(76, 56, 12, 5); };
  const spiral = (g, w, h) => { g.fillStyle = '#ead8b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a3a1a'; g.lineWidth = 5; [[70, 80], [130, 80], [100, 130]].forEach(([cx, cy]) => { g.beginPath(); for (let a = 0; a < 14; a += .2) g.lineTo(cx + Math.cos(a) * a * 2.3, cy + Math.sin(a) * a * 2.3); g.stroke(); }); };
  [['#2a5a8a', '€0.82', lighthouse, .062, -.022, -.25], ['#3a7a3a', '€0.55', swan, .092, .006, .18], ['#9a3a26', '€1.00', spiral, .05, .036, -.05]].forEach(([c, v, d, x, z, ry], i) => {
    const mat = new THREE.MeshStandardMaterial({ map: stamp(i, c, v, d), alphaTest: .5, roughness: .8, side: THREE.DoubleSide });
    const st = P.sheet(.032, .038, mat, { seed: 66 + i, curl: .01, lift: .0006 + i * .0004, seg: 4 }); st.position.set(x, 0, z); st.rotation.y = ry; G.add(st); });
  // dấu hủy tem gợn sóng
  const pm = P.tex('postmark', 256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(25,25,30,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(60, 64, 38, 0, 7); g.stroke(); g.font = 'bold 13px "DejaVu Sans"'; g.fillStyle = 'rgba(25,25,30,.7)'; g.fillText('GAILLIMH', 28, 60); g.fillText('02 II 09', 34, 78); for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 105; x < w; x += 4) g.lineTo(x, 34 + i * 15 + Math.sin(x * .1) * 5); g.stroke(); } });
  const pmm = P.mesh(new THREE.PlaneGeometry(.05, .025), new THREE.MeshBasicMaterial({ map: pm, transparent: true, depthWrite: false }), .074, .0025, -.024); pmm.rotation.set(-Math.PI / 2, 0, -.15); G.add(pmm);
  return [G, { surface: 'desk', el: .62, az: .25, fit: .98, key: '#ffd6a0', keyI: 2.1, keyDir: [-.7, .75, .35], rimI: 1 }];
});

def('DC066', 'Hộp thư đen trên cột gỗ', (K, P) => {
  const { THREE } = K, G = P.g(), black = new THREE.MeshPhysicalMaterial({ color: '#141516', roughness: .4, metalness: .6, clearcoat: .3 }), post = P.tm('wood', P.woodTex('mailpost', '#6a5a44', '#3a2e20', { seed: 66, w: 256, h: 256 }), { rough: .9 });
  G.add(P.box(.1, 1.0, .1, post, 0, .5, 0)); G.add(P.box(.3, .04, .1, post, 0, 1.02, 0)); { const br = P.box(.04, .22, .04, post, 0, .92, .1); br.rotation.x = .6; G.add(br); }
  const sh = new THREE.Shape(); sh.moveTo(-.09, 0); sh.lineTo(.09, 0); sh.lineTo(.09, .13); sh.absarc(0, .13, .09, 0, Math.PI, false); sh.lineTo(-.09, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .45, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 24 }); geo.translate(0, 0, -.225);
  const box = K.mesh(geo, black); box.position.y = 1.04; G.add(box);
  const door = P.mesh(new THREE.ShapeGeometry(sh, 24), black, 0, 1.04, .232); G.add(door); G.add(P.box(.03, .01, .015, P.m('metal', '#888'), 0, 1.2, .24));
  const flag = P.g(P.box(.012, .2, .02, P.m('metal', '#b81e1e', { rough: .4 }), 0, .1, 0), P.box(.012, .05, .07, P.m('metal', '#b81e1e', { rough: .4 }), 0, .2, .025)); flag.position.set(.1, 1.12, .05); G.add(flag); G.add(P.cyl(.01, .01, .02, P.m('metal', '#555'), .095, 1.12, .05, 8).rotateZ(Math.PI / 2));
  return [G, { surface: 'grass', el: .15, az: .7, fit: .9, keyI: 2.2 }];
});

def('DC067', 'Chân nến đồng ba nhánh', (K, P) => {
  const { THREE } = K, G = P.g(), brass = P.m('metal', '#b8903e', { rough: .28 }), wax = new THREE.MeshPhysicalMaterial({ color: '#efe9da', roughness: .5, sheen: .3, transmission: .1 });
  G.add(P.lathe([[0, 0], [.08, 0], [.085, .01], [.05, .025], [.02, .05], [.018, .2], [.03, .21], [.016, .23], [.016, .3], [.02, .32], [.012, .34], [.012, .43], [0, .43]], brass, 32));
  [-1, 1].forEach(s => G.add(P.tube([[0, .26, 0], [s * .05, .27, 0], [s * .1, .32, 0], [s * .12, .38, 0]], .008, brass, 16, 8)));
  const flames = []; [[-.12, .38], [0, .44], [.12, .38]].forEach(([x, y], i) => { G.add(P.lathe([[0, 0], [.022, 0], [.025, .015], [.014, .025], [0, .026]], brass, 20, x, y - .02, 0)); G.add(P.cyl(.011, .011, .1, wax, x, y + .045, 0, 16));
    const d = P.tube([[x + .01, y + .095, .005], [x + .012, y + .07, .008], [x + .011, y + .05, .01]], .004, wax, 8, 6); G.add(d);
    G.add(P.cyl(.0008, .0008, .012, P.m('dark', '#111'), x, y + .1, 0, 4)); const f = P.flame(.03, '#ffb54a'); f.position.set(x, y + .103, 0); G.add(f); flames.push(f);
    const L = new THREE.PointLight('#ffa040', .25, 1.5, 2); L.position.set(x, y + .12, 0); G.add(L); flames.push(L); });
  return [G, { surface: 'desk', el: .25, az: .4, fit: .88, keyI: 1, update: (t) => flames.forEach((f, i) => { if (f.isLight) f.intensity = .22 + Math.sin(t * 13 + i) * .04; else f.scale.y = 1 + Math.sin(t * 17 + i * 2) * .08; }) }];
});

def('DC068', 'Bếp lò gang 1890s', (K, P) => {
  const { THREE } = K, G = P.g(), iron = P.tm('metal', P.rustTex('stoveiron', '#262422', .4), { rough: .65, metal: .7 });
  G.add(P.rbox(.5, .5, .4, .02, iron, 0, .37, 0)); G.add(P.box(.56, .03, .46, iron, 0, .635, 0)); G.add(P.box(.56, .03, .46, iron, 0, .12, 0));
  [[-.23, -.18], [.23, -.18], [-.23, .18], [.23, .18]].forEach(([x, z]) => { const l = P.lathe([[0, 0], [.025, 0], [.02, .04], [.03, .08], [.02, .11], [0, .11]], iron, 10, x, 0, z); G.add(l); });
  [-.12, .12].forEach(x => { G.add(P.torus(.08, .01, iron, x, .652, 0, TAU, 6, 24).rotateX(Math.PI / 2)); G.add(P.cyl(.075, .075, .012, iron, x, .652, 0, 24)); });
  const pipe = P.cyl(.06, .06, 1.0, iron, .1, 1.15, -.12, 20); pipe.userData.noFit = true; G.add(pipe); G.add(P.torus(.065, .01, iron, .1, .9, -.12, TAU, 6, 20).rotateX(Math.PI / 2));
  const fireT = P.tex('fire', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 90, 5, 64, 80, 70); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(.3, '#ff9a20'); gr.addColorStop(.7, '#b02a08'); gr.addColorStop(1, '#200000'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const fire = P.mesh(new THREE.PlaneGeometry(.22, .14), new THREE.MeshBasicMaterial({ map: fireT }), 0, .33, .19); G.add(fire);
  const door = P.g(P.box(.24, .17, .015, iron, .12, 0, 0)); for (let i = 0; i < 6; i++) door.add(P.box(.018, .12, .02, P.basic('#0a0605'), .03 + i * .036, 0, .003)); door.add(P.cyl(.01, .01, .05, P.m('metal', '#8a7a5a'), .21, 0, .03, 8).rotateX(Math.PI / 2));
  door.position.set(-.12, .33, .205); door.rotation.y = -.6; G.add(door); G.add(P.box(.3, .04, .02, iron, 0, .2, .205));
  const L = new THREE.PointLight('#ff7a20', 1.2, 3, 2); L.position.set(0, .33, .35); G.add(L);
  { const wl = P.box(3, 2.2, .05, P.tm('wood', P.wallTex('plaster'), { rough: .95 }), 0, 1.1, -.5); wl.userData.noFit = true; G.add(wl); }
  return [G, { surface: 'floor', backWall: 'plaster', el: .25, az: .35, fit: .95, keyI: 1.4, update: (t) => { L.intensity = 1.1 + Math.sin(t * 9) * .15 + Math.sin(t * 23) * .08; } }];
});

def('DC069', 'Bộ thiết bị phòng thí nghiệm DNA', (K, P) => {
  const { THREE } = K, G = P.g(), white = P.m('plastic', '#eceef0', { rough: .35 }), grey = P.m('plastic', '#8a9098', { rough: .4 });
  const seq = P.g(P.rbox(.5, .32, .4, .02, white, 0, .16, 0)); seq.add(P.box(.3, .1, .01, new THREE.MeshPhysicalMaterial({ color: '#2a4a6a', roughness: .05, transparent: true, opacity: .7 }), -.05, .23, .2));
  const scr = P.tex('seqscreen', 256, 160, (g, w, h) => { g.fillStyle = '#0a1420'; g.fillRect(0, 0, w, h); const c = ['#3ad46a', '#3a8ad4', '#e8c23a', '#d43a3a']; for (let k = 0; k < 4; k++) { g.strokeStyle = c[k]; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < w; x += 2) g.lineTo(x, 120 - Math.max(0, Math.sin(x * .2 + k * 1.6)) ** 6 * 80); g.stroke(); } g.fillStyle = '#9ab'; g.font = '12px "DejaVu Sans Mono"'; g.fillText('MẪU 04 · CHẠY 2/8', 8, 16); });
  seq.add(P.mesh(new THREE.PlaneGeometry(.14, .09), new THREE.MeshStandardMaterial({ map: scr, emissive: '#fff', emissiveMap: scr, emissiveIntensity: .9 }), .17, .23, .201)); seq.add(P.box(.5, .02, .4, grey, 0, .33, 0));
  seq.position.set(-.15, 0, -.1); G.add(seq);
  const rack = P.g(P.box(.2, .01, .1, P.m('plastic', '#3a7ad4'), 0, .005, 0), P.box(.2, .01, .1, P.m('plastic', '#3a7ad4'), 0, .04, 0)); for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const tb = P.g(P.cyl(.006, .004, .05, new THREE.MeshPhysicalMaterial({ color: '#f0f4f6', roughness: .1, transmission: .4, transparent: true, opacity: .8 }), 0, .03, 0, 10), P.cyl(.0065, .0065, .006, P.m('plastic', ['#e83a3a', '#3ad46a', '#f2c23a'][r]), 0, .058, 0, 10)); tb.position.set(-.085 + c * .024, 0, -.03 + r * .03); rack.add(tb); }
  rack.position.set(.25, 0, .12); G.add(rack);
  const pip = (x, z, ry) => { const p = P.g(P.cyl(.012, .01, .12, white, 0, .08, 0, 14), P.cone(.006, .07, P.m('plastic', '#f6f6f6'), 0, .005, 0, 10), P.cyl(.008, .008, .02, P.m('plastic', '#3a7ad4'), 0, .15, 0, 10)); p.children[1].rotation.x = Math.PI; p.rotation.set(Math.PI / 2 - .05, ry, 0); p.position.set(x, .013, z); G.add(p); };
  pip(.06, .2, .3); pip(.13, .24, .5); G.children.slice(-2).forEach(c => c.scale.setScalar(1.5));
  const box = P.rbox(.12, .04, .08, .006, P.m('plastic', '#e8eaec'), .32, .02, -.12); G.add(box);
  return [G, { surface: 'steel', el: .4, az: .35, fit: .95, keyI: 1.5, key: '#eef2ff' }];
});

def('DC070', 'Bưu kiện giấy nâu chữ báo cắt dán', (K, P) => {
  const { THREE } = K, G = P.g();
  const kraft = P.kraftTex('parcel', '#a57c4c', 701);
  const top = P.tex('parceltop', 512, 384, (g, w, h) => { g.drawImage(kraft.image, 0, 0, w, h); const words = ['GỬI', 'TÒA', 'SOẠN', 'BÁO', 'Đ ỪNG', 'MỞ', 'CÔNG KHAI'], r = K.rng(702); let x = 40, y = 120;
    words.forEach((wd, i) => { for (const ch of P.chars(wd)) { const fs = 26 + r() * 20, f = ['"DejaVu Serif"', '"Liberation Sans"', '"DejaVu Sans"', '"Liberation Serif"'][Math.floor(r() * 4)]; g.font = `${r() < .5 ? 'bold ' : ''}${fs}px ${f}`; const cw = g.measureText(ch).width + 10;
      g.save(); g.translate(x, y); g.rotate((r() - .5) * .25); g.fillStyle = ['#f2eee4', '#e8e0c8', '#fff8e8'][Math.floor(r() * 3)]; g.fillRect(-4, -fs, cw, fs + 8); g.fillStyle = '#111'; g.fillText(ch, 1, 0); g.restore(); x += cw + 2; if (x > w - 80) { x = 40; y += 60; } } x += 18; if (x > w - 80) { x = 40; y += 60; } });
    g.strokeStyle = 'rgba(60,40,20,.5)'; g.strokeRect(20, 20, w - 40, h - 40); });
  const tm = new THREE.MeshStandardMaterial({ map: top, roughness: .9 }), side = P.tm('cloth', kraft, { rough: .9 });
  const box = P.box(.3, .12, .22, [side, side, tm, side, side, side], 0, .06, 0); G.add(box);
  const str = P.m('cloth', '#d8c8a0'); G.add(P.box(.302, .123, .004, str, 0, .06, 0)); G.add(P.box(.004, .123, .222, str, 0, .06, 0)); G.add(P.torus(.015, .003, str, .0, .123, .0, TAU, 6, 12).rotateX(Math.PI / 2)); G.add(P.tube([[0, .123, 0], [.03, .124, .03], [.05, .123, .07]], .002, str, 8, 4));
  return [G, { surface: 'desk', el: .7, az: .3, fit: .9, keyI: 2.2 }];
});

def('DC071', 'Huy hiệu cảnh sát 1930s trong ví da', (K, P) => {
  const { THREE } = K, G = P.g();
  const leather = P.tm('wood', P.leatherTex('badgewallet', '#2e1a10'), { rough: .55 });
  G.add(P.rbox(.1, .008, .14, .006, leather, -.052, .004, 0)); G.add(P.rbox(.1, .008, .14, .006, leather, .052, .004, 0));
  const idT = P.tex('badgeid', 256, 360, (g, w, h) => { g.fillStyle = '#e6dcc4'; g.fillRect(0, 0, w, h); g.fillStyle = '#333'; g.font = 'bold 20px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('THẺ NGÀNH', w / 2, 40); g.strokeStyle = '#555'; g.strokeRect(80, 60, 96, 120); g.fillStyle = '#888'; g.font = '13px "DejaVu Sans"'; g.fillText('(ảnh)', w / 2, 125); g.textAlign = 'left'; g.fillStyle = '#333'; g.font = '15px "DejaVu Sans Mono"'; g.filter = 'blur(1.5px)'; ['Số: ####', 'Hạng: Thanh tra'].forEach((t, i) => g.fillText(t, 30, 220 + i * 28)); g.filter = 'none'; P.edgeBurn(g, w, h, 'rgba(90,60,20,A)', .4); });
  const id = P.mesh(new THREE.PlaneGeometry(.085, .12), P.paperMat(idT, { color: '#d0c8b8' }), -.052, .0085, 0); id.rotation.x = -Math.PI / 2; G.add(id);
  // khiên: viền răng + ngôi sao, số mờ, không tên cơ quan thật
  const sh = new THREE.Shape(); sh.moveTo(0, .055); sh.bezierCurveTo(.025, .06, .04, .05, .042, .04); sh.lineTo(.04, -.01); sh.bezierCurveTo(.035, -.04, .015, -.055, 0, -.065); sh.bezierCurveTo(-.015, -.055, -.035, -.04, -.04, -.01); sh.lineTo(-.042, .04); sh.bezierCurveTo(-.04, .05, -.025, .06, 0, .055);
  const gold = new THREE.MeshPhysicalMaterial({ color: '#c9a24a', metalness: 1, roughness: .3 });
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: true, bevelSize: .002, bevelThickness: .0015, bevelSegments: 2, curveSegments: 16 }); bg.rotateX(-Math.PI / 2);
  const badge = P.g(K.mesh(bg, gold)); const faceT = P.tex('badgeface', 256, 300, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#7a1e1a'; g.beginPath(); g.arc(w / 2, h * .45, 62, 0, 7); g.fill(); g.fillStyle = '#e8c86a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 22 : 52; g.lineTo(w / 2 + Math.cos(a) * rr, h * .45 + Math.sin(a) * rr); } g.fill();
    g.fillStyle = '#3a2a10'; g.font = 'bold 22px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('CẢNH SÁT', w / 2, 46); g.filter = 'blur(3px)'; g.font = 'bold 30px "DejaVu Sans"'; g.fillText('0 0 0', w / 2, h * .86); g.filter = 'none'; });
  const face = P.mesh(new THREE.PlaneGeometry(.07, .082), new THREE.MeshStandardMaterial({ map: faceT, transparent: true, metalness: .3, roughness: .5 }), 0, .0052, -.004); face.rotation.x = -Math.PI / 2; badge.add(face);
  badge.position.set(.052, .008, 0); G.add(badge);
  return [G, { surface: 'desk', el: .75, az: .25, fit: .85 }];
});

def('DC072', 'Máy ảnh báo chí & đèn flash đĩa bạc', (K, P) => {
  const { THREE } = K, G = P.g(), blk = P.tm('wood', P.leatherTex('presscam', '#1a1a1a'), { rough: .6 }), chrome = P.m('metal', '#9a9c9e', { rough: .38 }), dark = P.m('dark', '#0c0c0c');
  G.add(P.rbox(.16, .16, .09, .01, blk, 0, .08, 0)); G.add(P.box(.15, .01, .14, chrome, 0, .02, .1));
  [-1, 1].forEach(s => G.add(P.box(.005, .07, .1, chrome, s * .06, .05, .1)));
  // ống xếp
  for (let i = 0; i < 6; i++) G.add(P.box(.11 - i * .006, .11 - i * .006, .012, dark, 0, .09, .05 + i * .012));
  G.add(P.box(.1, .1, .012, chrome, 0, .09, .13)); G.add(P.cyl(.032, .034, .03, dark, 0, .09, .15, 24).rotateX(Math.PI / 2)); G.add(P.mesh(new THREE.CircleGeometry(.025, 24), new THREE.MeshPhysicalMaterial({ color: '#223', roughness: 0, clearcoat: 1 }), 0, .09, .1651));
  G.add(P.box(.05, .03, .03, chrome, 0, .175, .02)); G.add(P.tube([[-.08, .14, -.02], [-.1, .1, -.02], [-.08, .04, -.02]], .006, P.m('cloth', '#2a1a10'), 10, 6));
  // tay cầm + đèn flash đĩa
  const fl = P.g(P.cyl(.014, .014, .14, chrome, 0, 0, 0, 16), P.lathe([[.01, 0], [.03, .01], [.07, .035], [.09, .05], [.092, .055]], new THREE.MeshPhysicalMaterial({ color: '#dcdee0', metalness: 1, roughness: .12, side: THREE.DoubleSide }), 32, 0, .07, 0)); fl.children[1].rotation.x = Math.PI / 2; fl.children[1].position.set(0, .1, .02);
  fl.add(P.mesh(new THREE.SphereGeometry(.014, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#f6f6f0', roughness: .1, transmission: .3 }), 0, .1, .03)); fl.position.set(.11, .12, .0); G.add(fl);
  return [G, { surface: 'desk', el: .25, az: .95, fit: .92, keyI: 1.8, keyDir: [-.7, .7, .3] }];
});

def('DC073', 'Bút lông ngỗng, lọ mực & giấy thấm', (K, P) => {
  const { THREE } = K, G = P.g();
  const glass = new THREE.MeshPhysicalMaterial({ color: '#c8d8d4', roughness: .03, transmission: .7, thickness: .01, transparent: true, opacity: .55 });
  G.add(P.lathe([[0, 0], [.035, 0], [.036, .005], [.036, .045], [.02, .055], [.016, .06], [.018, .062], [.0, .062]], glass, 28)); G.add(P.cyl(.032, .032, .035, P.m('dark', '#0a0a18'), 0, .02, 0, 24));
  const feather = P.tex('feather', 64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#e8e2d2'; g.beginPath(); g.moveTo(w / 2, 4); g.bezierCurveTo(w - 4, 40, w - 6, 170, w / 2 + 2, h - 50); g.bezierCurveTo(6, 170, 4, 40, w / 2, 4); g.fill(); g.strokeStyle = 'rgba(120,110,90,.5)'; for (let y = 10; y < h - 50; y += 4) { g.beginPath(); g.moveTo(w / 2, y + 8); g.lineTo(4, y); g.moveTo(w / 2, y + 8); g.lineTo(w - 4, y); g.stroke(); } g.fillStyle = '#9a8a6a'; g.fillRect(w / 2 - 1, 0, 2, h); });
  const q = P.mesh(new THREE.PlaneGeometry(.04, .2), new THREE.MeshStandardMaterial({ map: feather, transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .8 }), 0, 0, 0); const quill = P.g(q, P.cyl(.0015, .001, .06, P.m('plastic', '#d8cca8'), 0, -.12, 0, 6)); quill.position.set(.02, .14, .0); quill.rotation.set(0, .6, -.35); G.add(quill);
  const blot = P.tex('blotter', 400, 300, (g, w, h) => { g.fillStyle = '#c8b8c0'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 1500, 'rgba(0,0,0,.05)', 1.5, 3); g.save(); g.scale(-1, 1); g.globalAlpha = .35; P.scribble(g, -w + 40, 80, 300, 6, 26, 'rgba(20,20,60,.8)', 731); g.restore(); P.blotch(g, w, h, 5, 'rgba(20,20,60,A)', 6, 20, .4, 732); });
  const bl = P.sheet(.2, .15, P.paperMat(blot, { color: '#d8d0d4' }), { seed: 73, seg: 4, lift: .001 }); bl.position.set(-.08, 0, .06); bl.rotation.y = .1; G.add(bl);
  return [G, { surface: 'desk', el: .35, az: .35, fit: .95 }];
});

def('DC074', 'Tạp chí văn học 1842 & bản thảo viết tay', (K, P) => {
  const { THREE } = K, G = P.g();
  const cover = P.tex('mag1842', 360, 500, (g, w, h) => { P.paperBase(g, w, h, { color: '#d8c8a0', age: .8, seed: 741 }); g.fillStyle = '#2a1a10'; g.textAlign = 'center'; g.font = 'italic 18px "DejaVu Serif"'; g.fillText('Tập IV · Số 3', w / 2, 50);
    g.font = 'bold 38px "Liberation Serif"'; g.fillText('THE', w / 2, 110); g.fillText('LANTERN', w / 2, 150); g.fillText('REVIEW', w / 2, 190); g.font = 'italic 16px "DejaVu Serif"'; g.fillText('tạp chí văn chương & phê bình', w / 2, 220);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40); g.beginPath(); g.moveTo(60, 240); g.lineTo(w - 60, 240); g.stroke(); g.font = 'bold 30px "Liberation Serif"'; g.fillText('MDCCCXLII', w / 2, h - 60); P.edgeBurn(g, w, h, 'rgba(80,50,20,A)', .6); });
  const cm = new THREE.MeshStandardMaterial({ map: cover, roughness: .9 }), pg = P.m('wood', '#cdb98c');
  const mag = P.box(.18, .012, .25, [pg, pg, cm, pg, pg, pg], -.08, .006, 0); mag.rotation.y = .1; G.add(mag);
  const ms = P.tex('manuscript', 360, 480, (g, w, h) => { P.paperBase(g, w, h, { color: '#e0d2ae', age: .7, seed: 742 }); P.hand(g, 'Chương I', 30, 50, 24, 'rgba(40,25,15,.9)', 743); P.scribble(g, 30, 90, w - 60, 15, 24, 'rgba(40,25,15,.8)', 744); g.strokeStyle = 'rgba(40,25,15,.8)'; g.beginPath(); g.moveTo(60, 200); g.lineTo(200, 196); g.stroke(); });
  for (let i = 0; i < 5; i++) { const s = P.sheet(.17, .23, P.paperMat(ms), { seed: 745 + i, wave: .2, lift: .002 + i * .0018, seg: 6 }); s.position.set(.12 + (i % 2) * .005, 0, .02 - i * .003); s.rotation.y = -.15 + i * .04; G.add(s); }
  return [G, { surface: 'desk', el: .8, az: .2, fit: .88 }];
});

def('DC075', 'Đèn đường gas gang trong sương', (K, P) => {
  const { THREE } = K, G = P.g(), iron = P.tm('metal', P.rustTex('lampiron', '#1e2022', .3), { rough: .55, metal: .8 });
  G.add(P.lathe([[0, 0], [.16, 0], [.16, .05], [.12, .1], [.09, .3], [.06, .35], [.05, .5], [0, .5]], iron, 24)); G.add(P.cyl(.035, .045, 2.4, iron, 0, 1.7, 0, 16));
  [.8, 1.6, 2.6].forEach(y => G.add(P.torus(.05, .012, iron, 0, y, 0, TAU, 6, 16).rotateX(Math.PI / 2))); G.add(P.box(.5, .025, .025, iron, 0, 2.7, 0));
  const lan = P.g(); lan.add(P.cyl(.1, .07, .04, iron, 0, 0, 0, 4)); const glass = new THREE.MeshPhysicalMaterial({ color: '#fff0c8', roughness: .1, transparent: true, opacity: .35, emissive: '#ffb050', emissiveIntensity: .35, side: THREE.DoubleSide });
  lan.add(P.cyl(.16, .1, .34, glass, 0, .19, 0, 4, true)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; lan.add(P.tube([[Math.cos(a) * .1, .02, Math.sin(a) * .1], [Math.cos(a) * .16, .36, Math.sin(a) * .16]], .008, iron, 2, 5)); }
  lan.add(P.cone(.2, .15, iron, 0, .44, 0, 4)); lan.add(P.mesh(new THREE.SphereGeometry(.03, 10, 8), iron, 0, .53, 0)); lan.children.forEach(c => { if (c.geometry && c.geometry.type.includes('Cylinder') || c.geometry?.type === 'ConeGeometry') c.rotation.y = Math.PI / 4; });
  const f = P.flame(.06, '#ffc060'); f.position.set(0, .12, 0); lan.add(f); lan.position.y = 2.92; G.add(lan);
  const L = new THREE.PointLight('#ffb060', 3, 8, 2); L.position.set(0, 3.1, 0); G.add(L);
  return [G, { surface: 'cobble', env: 'fog', backdrop: false, el: .1, az: .5, fit: .98, keyI: 1, bokeh: true, update: (t) => { L.intensity = 2.8 + Math.sin(t * 7) * .2; f.scale.y = 1 + Math.sin(t * 11) * .06; } }];
});
