// BC001–BC045 · Bối cảnh 3D cho kênh phim tài liệu bí ẩn (procedural three.js; BC001 dùng lại set "desk" + model Poly Haven CC0).
// Quy ước: sàn y=0 gần gốc toạ độ, chỗ đặt nhân vật ≈ (0,0,0); mỗi bối cảnh có view điện ảnh đặt sẵn.
// Không dựng thi thể, máu, hiện trường gây án — rợn bằng không gian trống, ánh sáng, sương.
import * as THREE from 'three';
import { buildSet } from '../engine/sets.js';
import * as S from './lib/setkit.js';
const { T, M, inst, merge, tg, plane, floorPlane, terrain, pines, roundTrees, bareTrees, cypress, bushes, rocks, grass, scatter, snowfall, rainfall, motes, fogLayers, sea,
  pointL, spotL, addLight, bulb, gasLamp, sodiumLamp, utilityPole, wire, room, windowPane, door, gableRoof, gableWall, building, table, chair, shelfRow, bed, deskLamp,
  hangingLamp, tubeLight, papers, fence, atmo, finish, skyDome, fbm2, vnoise, jitter } = S;

// ------------------------------------------------------------------ trợ giúp riêng
const hemi = (G, sky, ground, I) => { const h = new THREE.HemisphereLight(sky, ground, I); G.add(h); return h; };
function dirL(G, color, I, pos, { target = [0, 0, 0], ext = 12, shadow = true, map = 2048 } = {}) { const d = new THREE.DirectionalLight(color, I); d.position.set(...pos); d.target.position.set(...target);
  if (shadow) { d.castShadow = true; d.shadow.mapSize.set(map, map); d.shadow.radius = 4; d.shadow.bias = -.0004; d.shadow.normalBias = .02; Object.assign(d.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: .5, far: 120 }); }
  G.add(d); G.add(d.target); return d; }
const night = (top = '#04060d', hor = '#1a2236', bot = '#05070a', stars = .8, moonDir = [-.4, .35, -1], moonCol = '#c8d4ff') => { const s = skyDome(top, hor, bot, moonDir, moonCol, .02); s.userData.u.stars.value = stars; return s; };
const col = c => new THREE.Color(c);
// xe sedan giản lược (bóng xe), dùng khi chưa nạp PT; kiểu 'old' (1930s–40s) / 'mid' (1950s–70s)
function carShape(K, { color = '#2a2c30', style = 'mid', lights = true } = {}) { const g = new THREE.Group(), body = K.mat('metal', color, { rough: .35 }), dark = M.glow('#0b0d10'), chrome = K.mat('metal', '#b8bcc0', { rough: .2 });
  if (style === 'old') { g.add(K.box(1.7, .5, 4.2, body, 0, .65, 0)); g.add(K.box(1.5, .62, 2.0, body, 0, 1.2, -.35)); for (const sx of [-1, 1]) { const f = K.box(.32, .35, 1.1, body, sx * .86, .62, 1.35); g.add(f); const r = K.box(.32, .35, 1.0, body, sx * .86, .62, -1.45); g.add(r); }
    g.add(K.box(1.38, .44, .02, dark, 0, 1.24, .66)); g.add(K.box(.9, .5, .08, chrome, 0, .78, 2.12)); }
  else { g.add(K.box(1.85, .55, 4.8, body, 0, .6, 0)); const cab = K.box(1.6, .5, 2.3, body, 0, 1.12, -.25); g.add(cab); g.add(K.box(1.5, .4, .02, dark, 0, 1.12, .91)); g.add(K.box(1.5, .38, .02, dark, 0, 1.12, -1.41));
    for (const sx of [-1, 1]) g.add(K.box(.02, .36, 2.0, dark, sx * .81, 1.12, -.25)); g.add(K.box(1.9, .12, .1, chrome, 0, .42, 2.42)); g.add(K.box(1.9, .12, .1, chrome, 0, .42, -2.42)); }
  const wg = new THREE.CylinderGeometry(.33, .33, .22, 14); wg.rotateZ(Math.PI / 2); const wm = K.mat('dark', '#111');
  for (const [x, z] of [[-.86, 1.45], [.86, 1.45], [-.86, -1.45], [.86, -1.45]]) { const w = K.mesh(wg, wm); w.position.set(x * (style === 'old' ? .98 : 1), .33, z * (style === 'old' ? .95 : 1.05)); g.add(w); }
  const zf = style === 'old' ? 2.0 : 2.41; for (const sx of [-1, 1]) { const hl = K.cyl(.11, .11, .06, M.glow(lights ? '#fff2cc' : '#888', { tm: false }), sx * .62, style === 'old' ? 1.0 : .66, zf + .02, 12); hl.rotation.x = Math.PI / 2; g.add(hl);
    const tl = K.box(.18, .1, .03, M.glow(lights ? '#ff2a1a' : '#401010', { tm: false }), sx * .7, .7, style === 'old' ? -2.12 : -2.43); g.add(tl); }
  if (lights) for (const sx of [-1, 1]) addLight(g, spotL('#fff0c8', 18, 26, [sx * .62, .7, zf + .1], [sx * .9, 0, zf + 12], .45, { pen: .5, decay: 1.2, shadow: sx < 0 }));
  return g; }
async function vehicle(K, id, fallback) { if (id) { try { const v = await K.get(id); return v.object; } catch (e) { /* PT chưa có → dùng bóng xe */ } } return carShape(K, fallback); }
// mép tuyết: màu đỉnh từ độ cao/độ dốc
const snowCol = (base = [.86, .9, .97]) => (x, z, y) => { const n = vnoise(x * .4, z * .4, 3) * .04; return [base[0] + n, base[1] + n, base[2] + n * .5]; };

// ================================================================== LÔ 1 · BC001–BC020
const BC001 = { name: 'Bàn điều tra hồ sơ', async build(K, o = {}) {
  // tái sử dụng set "desk" của Cine3D (gỗ óc chó + đèn bàn Poly Haven CC0), nâng sàn về y=0 và bổ sung đạo cụ hồ sơ
  const D = await buildSet('desk', K.LOOK, {}); D.update(0, { lampOn: [[0, 1]] }); const G = new THREE.Group(), dg = D.group; dg.position.y = .75; G.add(dg);
  dg.children.filter(m => m.isMesh && m.geometry.type === 'SphereGeometry' && m.material.isMeshBasicMaterial && m.geometry.parameters.radius > .028).forEach(m => dg.remove(m)); // bỏ bokeh thành phố
  dg.children.filter(m => m.isMesh && m.geometry.type === 'BoxGeometry' && Math.abs(m.geometry.parameters.width - .32) < .01).forEach((m, i) => m.material.color.set(['#3a2a20', '#2a2620', '#4a3a28'][i % 3])); // gáy sách tối màu
  for (const [x, z] of [[-1.1, -.5], [1.1, -.5], [-1.1, .5], [1.1, .5]]) G.add(K.box(.07, .73, .07, K.mat('wood', '#2a1c12'), x, .365, z));
  G.add(K.box(2.3, .14, .04, K.mat('wood', '#2a1c12'), 0, .66, -.56));
  G.add(papers(K, 9, [1.0, .5], .752, 3).translateX(.15));
  const fm = K.mat('paper', '#b8955a'); for (let i = 0; i < 4; i++) { const f = K.box(.32, .012, .24, fm, .62 + i * .01, .757 + i * .013, .28 - i * .02); f.rotation.y = .2 - i * .1; G.add(f); }
  const bx = K.box(.42, .26, .32, K.mat('paper', '#9c7f56'), -.85, .88, .05); bx.rotation.y = .3; G.add(bx); G.add(K.box(.44, .03, .34, K.mat('paper', '#a88a60'), -.85, 1.02, .05).rotateY(.3));
  // bảng ghim ảnh/ghi chú trên tường
  const cork = K.box(1.6, .95, .03, K.mat('cloth', '#6b4a30'), .1, 1.75, -1.82); G.add(cork); G.add(K.box(1.68, 1.03, .02, K.mat('wood', '#2a1c12'), .1, 1.75, -1.835));
  const pm = new THREE.MeshStandardMaterial({ map: T.paper(K, 'note', 10), roughness: .9 }), r = K.rng(11); const notes = [];
  for (let i = 0; i < 11; i++) notes.push({ p: [.1 + (r() - .5) * 1.35, 1.75 + (r() - .5) * .7, -1.8], r: [0, 0, (r() - .5) * .25], s: [.8 + r() * .5, .8 + r() * .4, 1] }); G.add(inst(K, new THREE.PlaneGeometry(.16, .2), pm, notes, { cast: false }));
  G.add(K.box(2.2, 3.5, .05, K.mat('stone', '#221d19'), 0, 1.75, -1.86).translateZ(-.04));
  const ch = chair(K, { color: '#2a1c12' }); ch.position.set(.05, 0, .85); ch.rotation.y = Math.PI + .25; G.add(ch);
  G.add(motes(K, { n: 160, area: [2.4, 1.6, 1.6], c: [-.3, 1.3, 0], size: .012, op: .5 }));
  return finish(G, { view: { pos: [1.55, 1.45, 1.85], aim: [-.05, .85, -.2], fov: 38 }, env: 'none', light: { ...D.light, fill: .1, sunI: .25, shadowExtent: 3 }, aper: 10, atmo: atmo({ bg: '#0a0807', envI: .12 }) });
} };

const BC002 = { name: 'Phòng lưu trữ hồ sơ', build(K, o = {}) {
  const G = new THREE.Group(), W = 7, D = 16, H = 3.2;
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#5e605a', [4, 1]) }), floor: M.std(K, 'stone', '#ffffff', { map: T.noise(K, 'conc', '#4a4844', 18, [6, 12]), rough: .7 }), ceil: K.mat('stone', '#3a3a38'), z: -4 }));
  for (const x of [-2.55, -.75, 1.05, 2.85]) for (const side of [0]) { const s = shelfRow(K, { len: 11, h: 2.5, levels: 6, seed: Math.round(x * 10 + 40) }); s.rotation.y = Math.PI / 2; s.position.set(x, 0, -5.2); G.add(s); }
  const tubes = []; for (let i = 0; i < 4; i++) { const t = tubeLight(K, { len: 1.2, I: 2.4, dist: 6.5 }); t.position.set(.15, H - .04, 1 - i * 3.3); t.rotation.y = Math.PI / 2; G.add(t); tubes.push(t); }
  hemi(G, '#8a96a8', '#1a1814', .12); G.add(motes(K, { n: 500, area: [2, 2.6, 12], c: [.15, 1.4, -4], size: .014, op: .45, color: '#dfe8f0' }));
  const tag = plane(K, .5, .18, M.glow('#2a2a2a'), .15, 2.75, 1.9); G.add(tag);
  return finish(G, { view: { pos: [.15, 1.55, 3.4], aim: [.15, 1.25, -6], fov: 42 }, ownLights: true, times: [0, 1.15], aper: 6, atmo: atmo({ bg: '#050505', fog: ['#0d0f12', 4, 22], envI: .08 }),
    extra: t => { const f = tubes[1], on = (Math.sin(t * 37) > .3 || t < .5) ? 1 : .08; f.userData.light.intensity = 2.4 * on; f.userData.tube.material.color.set(on > .5 ? '#e6f2ff' : '#3a4048'); } });
} };

const BC003 = { name: 'Phòng thẩm vấn', build(K, o = {}) {
  const G = new THREE.Group(), W = 4.6, D = 5, H = 3;
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#6a6c68', [2, 1], 9) }), floor: M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#5a5a56', '#4a4a46', [6, 6], '#2a2a28'), rough: .6 }), ceil: K.mat('stone', '#4a4a48'), z: -.8 }));
  G.add(K.box(W, .12, .02, K.mat('stone', '#3a3a38'), 0, .06, -3.29));
  const tb = table(K, { w: 1.3, d: .8, metal: true, color: '#6a6e70' }); G.add(tb); const c1 = chair(K, { metal: true, color: '#4a4c4e' }); c1.position.set(0, 0, .7); c1.rotation.y = Math.PI; G.add(c1);
  const c2 = chair(K, { metal: true, color: '#4a4c4e' }); c2.position.set(.15, 0, -.72); c2.rotation.y = .15; G.add(c2);
  // gương một chiều bên tường phải, cửa thép bên trái
  const mir = new THREE.MeshPhysicalMaterial({ color: '#0c0e10', roughness: .05, metalness: .9 }); const mm = plane(K, 2.0, 1.1, mir, W / 2 - .01, 1.55, -.6, 0, -Math.PI / 2); G.add(mm); G.add(K.box(.05, 1.2, 2.1, K.mat('metal', '#3a3c3e'), W / 2 - .02, 1.55, -.6));
  const dr = door(K, .95, 2.1, '#4a4e50', { frame: '#3a3c3e', panel: '#55595b' }); dr.position.set(-W / 2 + .03, 0, -1.6); dr.rotation.y = Math.PI / 2; G.add(dr);
  const fol = K.box(.24, .015, .32, K.mat('paper', '#b8955a'), -.2, .768, .05); fol.rotation.y = .25; G.add(fol); G.add(K.cyl(.04, .035, .09, K.mat('stone', '#d8d4cc'), .35, .805, -.12, 12));
  G.add(hangingLamp(K, { y: H, len: .9, I: 16, dist: 8, color: '#ffe0b0', shade: '#2e3032' }));
  hemi(G, '#6a7280', '#151412', .16); G.add(motes(K, { n: 180, area: [1.6, 1.4, 1.6], c: [0, 1.4, 0], size: .012, op: .5 }));
  return finish(G, { view: { pos: [-1.9, 1.6, 2.55], aim: [.2, .95, -.4], fov: 40 }, ownLights: true, aper: 8, atmo: atmo({ bg: '#000', envI: .05 }) });
} };

const BC004 = { name: 'Tòa soạn báo', build(K, o = {}) {
  const G = new THREE.Group(), W = 14, D = 12, H = 3.8;
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#6e6450', [5, 1], 3) }), floor: M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#4a3626', [6, 6], { n: 10 }) }), ceil: K.mat('stone', '#4a443c'), z: -3 }));
  // cửa sổ cao ở tường sau, trời xanh chạng vạng
  for (let i = 0; i < 5; i++) { const w = windowPane(K, 1.5, 2.1, { glow: '#41506a', frame: '#2a241c', cols: 2, rows: 4 }); w.position.set(-5.2 + i * 2.6, 2.05, -8.97); G.add(w); }
  for (const x of [-3.5, 3.5]) for (const z of [-1.5, -5.5]) G.add(K.box(.36, H, .36, K.mat('stone', '#5a5040'), x, H / 2, z));
  // bàn làm việc + máy đánh chữ (instanced)
  const desks = [], tws = [], stacks = [], lamps = []; const r = K.rng(4);
  for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) { const x = -4.8 + c * 3.2, z = .6 - row * 2.6; desks.push({ p: [x, 0, z], r: [0, (r() - .5) * .08, 0] }); tws.push({ p: [x - .15 + (r() - .5) * .2, .76, z + .05], r: [0, (r() - .5) * .4, 0] });
    for (let k = 0; k < 2; k++) stacks.push({ p: [x + .45, .76 + k * .012, z - .15 + k * .03], r: [0, r() - .5, 0], s: [1, .6 + r() * 1.4, 1] }); lamps.push([x + .1, z]); }
  const deskGeo = merge([tg(new THREE.BoxGeometry(1.5, .05, .8), 0, .735, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => tg(new THREE.BoxGeometry(.05, .71, .05), a * .69, .355, b * .34)), tg(new THREE.BoxGeometry(.45, .55, .7), .5, .45, 0)]);
  G.add(inst(K, deskGeo, K.mat('wood', '#3a281a'), desks));
  const twGeo = merge([tg(new THREE.BoxGeometry(.36, .1, .3), 0, .05, 0), tg(new THREE.BoxGeometry(.4, .07, .1), 0, .14, -.08), tg(new THREE.BoxGeometry(.3, .04, .16), 0, .1, .08, -.35), tg(new THREE.CylinderGeometry(.025, .025, .44, 8), 0, .18, -.12, 0, 0, Math.PI / 2), tg(new THREE.PlaneGeometry(.2, .2), 0, .25, -.13, -.2)]);
  G.add(inst(K, twGeo, K.mat('metal', '#1c1c1e', { rough: .4 }), tws));
  G.add(inst(K, new THREE.BoxGeometry(.32, .05, .42), new THREE.MeshStandardMaterial({ map: T.paper(K, 'news', 20), roughness: .95 }), stacks));
  const chs = desks.map(d => ({ p: [d.p[0] - .1, 0, d.p[2] + .62], r: [0, Math.PI + (r() - .5) * .6, 0] })); const ch = chair(K, { color: '#2e2016' }); const cg = []; ch.children.forEach(m => { if (m.isMesh) { const g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().compose(m.position, m.quaternion, m.scale)); cg.push(g); } });
  G.add(inst(K, merge(cg), K.mat('wood', '#2e2016'), chs));
  for (const [x, z] of lamps.filter((_, i) => i % 2 === 0)) G.add(hangingLamp(K, { y: H, len: 1.3, I: 3.2, dist: 5.5, color: '#ffd29a', shade: '#2f4a36', shadow: false }).translateX(x).translateZ(z));
  G.add(hangingLamp(K, { y: H, len: 1.3, I: 6, dist: 7, color: '#ffd29a', shade: '#2f4a36', shadow: true }).translateX(-1.6).translateZ(-2));
  hemi(G, '#5a6a88', '#1c1610', .2); G.add(motes(K, { n: 300, area: [10, 2.5, 8], c: [0, 1.8, -1.5], size: .014, op: .35 }));
  return finish(G, { view: { pos: [5.6, 1.75, 3.6], aim: [-1.2, 1.0, -3.2], fov: 44 }, ownLights: true, aper: 6, atmo: atmo({ bg: '#05060a', fog: ['#14141a', 8, 26], envI: .1 }) });
} };

const BC005 = { name: 'Sườn đèo tuyết Ural đêm', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#03050c', '#1c2840', '#0a0e16', 1, [.5, .3, -1]));
  // sườn trọc dốc lên phía -z, thung rừng tuyết tùng phía +z (xa, dưới thấp)
  const h = (x, z) => -z * .3 + Math.max(0, -z - 20) * .35 + fbm2(x * .05, z * .05, 1) * 2.2 + fbm2(x * .35, z * .35, 2) * .18 - Math.max(0, z - 25) * .15;
  const hh = (x, z) => h(x, z) - h(0, 0);
  G.add(terrain(K, { size: 160, seg: 170, h: hh, cz: 0, mat: K.mat('stone', '#ffffff'), col: (x, z) => { const n = fbm2(x * .7, z * 2.2, 5) * .07, m = vnoise(x * .1, z * .1, 6) * .04; return [.78 + n + m, .83 + n + m, .94 + n * .6]; } }));
  // đá nhô (kurumnik) lộ trên sườn, mũ tuyết
  const rk = scatter(55, 5, r => { const x = (r() - .5) * 46, z = 12 - r() * 50; return [x, hh(x, z) - .12, z, .25 + r() * .9, .5]; }, v => Math.hypot(v[0], v[2]) > 2.5); G.add(rocks(K, rk, '#24262b', 7));
  G.add(rocks(K, rk.map(v => [v[0], v[1] + v[3] * .26, v[2], v[3] * .88, .22]), '#d6deea', 8));
  // vài cây lùn rải rác + bìa rừng xa dưới thung
  G.add(pines(K, scatter(14, 3, r => { const x = (r() - .5) * 40, z = 8 + r() * 14; return [x, hh(x, z) - .1, z, .5 + r() * .5, r() * 6]; }), { color: '#16241c', snow: true }));
  const tr = scatter(360, 6, r => { const x = (r() - .5) * 150, z = 30 + r() * 45; return [x, hh(x, z) - .2, z, 1.8 + r() * 1.5, r() * 6]; }); G.add(pines(K, tr, { color: '#121e18', snow: true }));
  G.add(snowfall(K, { n: 3200, area: [26, 9, 26], c: [0, -1, 4], speed: 1.6, wind: [7, 1], size: .04, op: .7 }));
  G.add(fogLayers(K, { n: 22, area: [50, 40], y: [-.5, 1.4], size: [12, 3], color: '#a8b8d4', op: .14, c: [0, 6], drift: .7 }));
  return finish(G, { view: { pos: [2.6, hh(2.6, -6) + 1.7, -6], aim: [-2.5, hh(-2.5, 26) + 2.5, 26], fov: 42 }, env: 'night', times: [0, 2], aper: 3,
    light: { sun: '#a8bcf0', sunI: 1.0, sunDir: [-12, 10, 14], fill: .3, sky: '#3a4a70', ground: '#1a2030', rim: '#6a88c8', rimI: .6, rimDir: [8, 6, -10], shadowExtent: 18 }, atmo: atmo({ fog: ['#18223a', 14, 95], envI: .08 }) });
} };

const BC006 = { name: 'Bìa rừng tuyết tùng & lửa trại tàn', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#02040a', '#121a2a', '#06080c', .7));
  const hh = (x, z) => fbm2(x * .08, z * .08, 4) * .9 + Math.max(0, -z - 6) * .05;
  G.add(terrain(K, { size: 90, seg: 110, h: (x, z) => hh(x, z) - hh(0, 0), mat: K.mat('stone', '#ffffff'), col: snowCol([.8, .85, .94]) })); const y0 = hh(0, 0);
  const tr = scatter(170, 12, r => { const a = r() * 6.28, d = 7 + Math.sqrt(r()) * 34, x = Math.cos(a) * d, z = Math.sin(a) * d - 6; return [x, hh(x, z) - y0 - .1, z, 1.4 + r() * 1.4, r() * 6, .75]; }, v => !(v[2] > -3 && Math.abs(v[0]) < 8) && Math.hypot(v[0], v[2] - 3) > 7);
  G.add(pines(K, tr, { color: '#14221a', snow: true })); G.add(pines(K, [[-3.2, -.1, -4.8, 2.2, .4, .9]], { color: '#18281c', trunk: '#2a1e16', snow: true })); // cây tuyết tùng lớn
  // đống lửa tàn: vòng đá + củi cháy đen + than hồng
  const ring = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28; ring.push([Math.cos(a) * .5 - .6, 0, Math.sin(a) * .5 - 1.4, .17, .7]); } G.add(rocks(K, ring, '#3a3a3e', 2));
  const logM = K.mat('wood', '#151210'); for (let i = 0; i < 5; i++) { const pv = new THREE.Group(); pv.position.set(-.6, .1, -1.4); pv.rotation.y = i * 1.25; const l = K.cyl(.05, .06, .8, logM, 0, 0, .12, 7); l.rotation.x = Math.PI / 2 - .25; pv.add(l); G.add(pv); }
  const ash = K.cyl(.38, .42, .03, K.mat('stone', '#2a2826'), -.6, .015, -1.4, 18); G.add(ash);
  const emb = []; const r = K.rng(3); for (let i = 0; i < 26; i++) emb.push({ p: [-.6 + (r() - .5) * .45, .04, -1.4 + (r() - .5) * .45], s: .4 + r() * .7 }); G.add(inst(K, new THREE.SphereGeometry(.025, 6, 4), M.glow('#ff5a18', { tm: false }), emb, { cast: false }));
  const ember = pointL('#ff6a28', 1.6, 3.2, [-.6, .25, -1.4], { decay: 2 }); G.add(ember);
  const smokeM = new THREE.MeshBasicMaterial({ map: T.fog(K), color: '#5a6070', transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide }); const sm = plane(K, 1.2, 2.6, smokeM, -.55, 1.4, -1.4); G.add(sm);
  G.add(snowfall(K, { n: 1500, area: [18, 8, 18], c: [0, 0, -2], speed: .6, wind: [.6, 0], size: .04, op: .7 }));
  G.add(fogLayers(K, { n: 10, area: [30, 20], y: [.3, 2], size: [10, 2.5], color: '#6a7898', op: .22, c: [0, -10] }));
  return finish(G, { view: { pos: [2.4, 1.35, 3.2], aim: [-.9, .7, -2.2], fov: 42 }, env: 'night', times: [0, 1.5], aper: 7,
    light: { sun: '#8aa0d8', sunI: .75, sunDir: [-6, 12, 4], fill: .25, sky: '#2a3a5a', ground: '#0a0c12', rim: '#4a6aa8', rimI: .4, shadowExtent: 10, sunTarget: [-.5, 0, -1.5] }, atmo: atmo({ fog: ['#0c1220', 10, 46], envI: .06 }),
    extra: t => { ember.intensity = 1.4 + Math.sin(t * 7) * .25 + Math.sin(t * 13.3) * .15; sm.position.y = 1.4 + (t * .1 % .3); } });
} };

const BC007 = { name: 'Rừng núi Mỹ đêm mưa/tuyết', build(K, o = {}) {
  const weather = o.weather || 'rain', snow = weather === 'snow'; const G = new THREE.Group(); G.add(night('#03050a', '#141a24', '#05070a', snow ? .2 : 0, [6, 10, 14]));
  const road = z => Math.sin(z * .09) * 3.5; const hh = (x, z) => { const d = Math.abs(x - road(z)); return fbm2(x * .05, z * .05, 2) * 2.4 + Math.max(0, d - 2.2) * .12 - z * .05; }; const y0 = hh(0, 0);
  const groundCol = snow ? snowCol([.78, .82, .9]) : (x, z) => { const d = Math.abs(x - road(z)); const t = Math.min(1, Math.max(0, (d - 1.4) / 1.2)); const n = vnoise(x, z, 4) * .03; return [.3 * (1 - t) + .1 * t + n, .25 * (1 - t) + .13 * t + n, .2 * (1 - t) + .08 * t + n]; };
  G.add(terrain(K, { size: 120, seg: 140, h: (x, z) => hh(x, z) - y0, cz: -30, mat: K.mat(snow ? 'stone' : 'ground', '#ffffff'), col: groundCol }));
  const tr = scatter(320, 21, r => { const z = 4 - r() * 80, x = road(z) + (r() < .5 ? -1 : 1) * (4.2 + r() * 24); return [x, hh(x, z) - y0 - .1, z, 2.4 + r() * 2.4, r() * 6, .5]; }); G.add(pines(K, tr, { color: '#13201a', trunk: '#2a1e16', snow }));
  G.add(bushes(K, scatter(80, 22, r => { const z = 6 - r() * 50, x = road(z) + (r() < .5 ? -1 : 1) * (2.3 + r() * 2); return [x, hh(x, z) - y0 - .15, z, .5 + r() * .6]; }), snow ? '#c8d0da' : '#1c2a1c'));
  // cột mốc gỗ + biển báo ven đường
  const post = K.box(.1, 1.2, .1, K.mat('wood', '#4a3a2a'), road(-6) + 2.4, hh(road(-6) + 2.4, -6) - y0 + .5, -6); G.add(post);
  if (snow) G.add(snowfall(K, { n: 2800, area: [22, 10, 30], c: [0, -1, -8], speed: .9, wind: [1, 0], size: .05 }));
  else G.add(rainfall(K, { n: 1800, area: [18, 9, 26], c: [0, -1, -6], speed: 10, op: .18, len: .28 }));
  G.add(fogLayers(K, { n: 14, area: [30, 50], y: [.5, 3], size: [12, 3], color: snow ? '#8a94a8' : '#4a5462', op: .3, c: [0, -20] }));
  return finish(G, { view: { pos: [road(7) + .3, hh(road(7), 7) - y0 + 1.6, 7], aim: [road(-20), hh(road(-20), -20) - y0 + 1.0, -20], fov: 42 }, env: 'night', times: [0, 1.2], aper: 4,
    light: { sun: '#8a9ab8', sunI: snow ? 1.0 : .8, sunDir: [-8, 12, -6], fill: .32, sky: '#2a3448', ground: '#0a0c10', rim: '#5a7090', rimI: .5, shadowExtent: 16, sunTarget: [0, 0, -6] }, atmo: atmo({ fog: [snow ? '#1a2030' : '#0c1016', 8, 60], envI: .06 }) });
} };

const BC008 = { name: 'Bãi biển Somerton 1948', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#6e767c', '#a9aeb0', '#6a6e70', [.6, .15, -1], '#d8d4c8', .12));
  const sand = (x, z) => -Math.max(0, z - 2) * .06 + vnoise(x * .3, z * .3, 2) * .05 - (z < -3 ? (-3 - z) * 0 : 0);
  G.add(terrain(K, { size: 140, seg: 160, h: (x, z) => sand(x, z) + Math.sin(x * 2.2 + vnoise(x * .2, z * .2, 4) * 3) * .015, cz: 20, mat: K.mat('ground', '#ffffff'), col: (x, z) => { const wet = Math.min(1, Math.max(0, (z - 9) / 6)); const n = vnoise(x * 2, z * 2, 1) * .04 + fbm2(x * .15, z * .6, 2) * .05; return [.44 - wet * .2 + n, .4 - wet * .18 + n, .33 - wet * .13 + n]; } }));
  G.add(sea(K, { size: 220, seg: 90, color: '#3a474c', amp: .12, y: -.85, c: [0, 125], rough: .15 }));
  // bờ kè đá có bậc thang chạy dài theo trục x ở phía sau (z≈-3)
  const wallM = M.std(K, 'stone', '#ffffff', { map: T.noise(K, 'seawall', '#8a857a', 22, [30, 1.2], 3) }); const wl = K.box(120, 1.6, 1.2, wallM, 0, .8, -3.6); G.add(wl);
  G.add(K.box(120, .2, 1.6, K.mat('stone', '#9a948a'), 0, 1.7, -3.7));
  for (const sx of [-14, 9]) for (let i = 0; i < 6; i++) { const hgt = (i + 1) * .27; G.add(K.box(2.2, hgt, .32, K.mat('stone', '#928c80'), sx, hgt / 2, -3.0 + (5 - i) * .32 + .16)); }
  // lối đi + hàng đèn esplanade + rào sắt trên kè
  G.add(K.box(120, .05, 5, K.mat('stone', '#77726a'), 0, 1.62, -6.5));
  const rails = []; for (let x = -60; x <= 60; x += 2.2) rails.push({ p: [x, 2.15, -3.25] }); G.add(inst(K, new THREE.BoxGeometry(.05, .9, .05), K.mat('metal', '#2a2a2a'), rails)); G.add(K.box(120, .05, .05, K.mat('metal', '#2a2a2a'), 0, 2.55, -3.25));
  for (const x of [-22, -8, 6, 20]) { const l = gasLamp(K, { h: 3.6, light: false, color: '#c8c0a8' }); l.position.set(x, 1.65, -3.9); G.add(l); }
  // dãy nhà/hàng cây esplanade phía sau
  for (let i = 0; i < 10; i++) G.add(building(K, { w: 7 + (i % 3), h: 4 + (i % 4), d: 6, key: 'som' + (i % 4), base: ['#b8ab92', '#a39a88', '#c2b49a', '#8f8a80'][i % 4], lit: 0, x: -50 + i * 11, z: -13, cornice: true, seed: i }).translateY(1.6));
  G.add(roundTrees(K, scatter(18, 4, r => [-50 + r() * 100, 1.6, -9.5 - r(), .9 + r() * .4, r() * 6]), { color: '#3a4630' }));
  G.add(rocks(K, scatter(20, 2, r => [(r() - .5) * 60, .05, -2.6 + r() * .8, .25 + r() * .4, .6]), '#6a665e'));
  G.add(fogLayers(K, { n: 12, area: [60, 40], y: [.3, 3], size: [16, 4], color: '#b4b8ba', op: .32, c: [0, 14] }));
  return finish(G, { view: { pos: [5, 1.45, 4.5], aim: [-18, 1.4, -.5], fov: 40 }, env: 'fog', times: [0, 3], aper: 3,
    light: { sun: '#d8dcdc', sunI: .7, sunDir: [8, 10, 12], fill: .6, sky: '#c0c6ca', ground: '#5a5246', shadowExtent: 18 }, atmo: atmo({ bg: '#8a9094', fog: ['#8a9094', 25, 170], envI: .25 }) });
} };

const BC009 = { name: 'Đồi Tuscany đêm', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#060a18', '#22304c', '#0a0c10', 1, [-.3, .45, -1], '#6a78a0'));
  const hh = (x, z) => Math.sin(x * .05) * 2.4 + Math.cos(z * .03 + 1) * 1.5 + fbm2(x * .04, z * .04, 7) * 2 + z * .09; const y0 = hh(0, 0), H = (x, z) => hh(x, z) - y0;
  const path = z => Math.sin(z * .07) * 2;
  G.add(terrain(K, { size: 200, seg: 160, h: H, cz: -40, mat: K.mat('ground', '#ffffff'), col: (x, z) => { const d = Math.abs(x - path(z)), p = d < .9 && z < 6; const n = vnoise(x * .5, z * .5, 3) * .03; return p ? [.3 + n, .26 + n, .2] : [.15 + n, .17 + n, .1]; } }));
  // vườn nho: hàng cọc + giàn nho liền theo hàng
  const posts = [], vines = []; const vrow = (x, z0, n) => { for (let i = 0; i < n; i++) { const z = z0 - i * .55, y = H(x, z); if (i % 8 === 0) posts.push({ p: [x, y + .55, z] }); vines.push({ p: [x, y + .45, z], r: [0, (i * 1.7) % 6, 0], s: [.42, .7 + ((i * 7) % 5) * .06, .5] }); } };
  for (let row = 0; row < 14; row++) vrow(4 + row * 1.7, 2, 70); for (let row = 0; row < 10; row++) vrow(-4.5 - row * 1.7, 0, 66);
  G.add(inst(K, new THREE.BoxGeometry(.06, 1.1, .06), K.mat('wood', '#4a3e30'), posts)); G.add(inst(K, jitter(new THREE.IcosahedronGeometry(.5, 1), .25, 3), K.mat('foliage', '#26331c'), vines));
  // hàng bách thẳng tắp dọc lối + trên đỉnh đồi
  const cy = []; for (let i = 0; i < 12; i++) { const z = -14 - i * 4.5, x = path(z) + 2.6; cy.push([x, H(x, z), z, 1 + (i % 3) * .1]); } for (let i = 0; i < 9; i++) { const x = -25 + i * 3, z = -60; cy.push([x, H(x, z), z, 1.3]); }
  G.add(cypress(K, cy)); G.add(roundTrees(K, scatter(30, 8, r => { const x = (r() - .5) * 120, z = -40 - r() * 50; return [x, H(x, z), z, 1 + r(), r() * 6]; }), { color: '#1e2a1a' }));
  // trang trại xa có một ô cửa sáng
  const fh = new THREE.Group(); const fx = -18, fz = -48; fh.position.set(fx, H(fx, fz), fz); fh.add(K.box(7, 4, 5, K.mat('stone', '#8a7a62'), 0, 2, 0)); const rf = gableRoof(K, 7, 5, 1.4, K.mat('stone', '#6a3a2a')); rf.position.y = 4; fh.add(rf);
  fh.add(plane(K, .6, .8, M.glow('#ffb860', { tm: false }), 1.2, 2.2, 2.51)); fh.add(pointL('#ffb060', 6, 10, [1.2, 2.2, 3.2])); G.add(fh);
  return finish(G, { view: { pos: [.6, H(.6, 8) + 2.4, 8], aim: [-4, H(-4, -30) + 1.5, -30], fov: 42 }, env: 'night', aper: 3,
    light: { sun: '#b8c8f0', sunI: 1.1, sunDir: [-14, 16, -18], fill: .4, sky: '#3a4a7a', ground: '#141410', rim: '#8aa0e0', rimI: .5, shadowExtent: 22, sunTarget: [0, 0, -8] }, atmo: atmo({ fog: ['#1a2234', 25, 130], envI: .1 }) });
} };

const BC010 = { name: 'Thung lũng Isdal', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#5a646c', '#8a9298', '#4a5056', [.3, .2, -1], '#c8ccd0', .2));
  const hh = (x, z) => Math.pow(Math.abs(x) * .28, 1.6) * 1.2 + fbm2(x * .1, z * .1, 3) * 1.4 + fbm2(x * .5, z * .5, 4) * .2 - z * .08; const y0 = hh(0, 0), H = (x, z) => hh(x, z) - y0;
  G.add(terrain(K, { size: 110, seg: 150, h: H, cz: -25, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x * .8, z * .8, 5) * .04 + fbm2(x * .2, z * .2, 6) * .04, rock = Math.min(1, Math.max(0, (Math.abs(x) - 6) / 4)); return [.2 + n + rock * .06, .22 + n + rock * .05, .16 + n + rock * .08]; } }));
  // đá tảng phủ rêu xám, vách đá
  const bould = scatter(70, 3, r => { const x = (r() - .5) * 36, z = 6 - r() * 50; return [x, H(x, z) - .15, z, .4 + r() * 1.5, .6]; }, v => Math.abs(v[0]) > 1.2); G.add(rocks(K, bould, '#5a5e5a', 4));
  const cliff = scatter(30, 5, r => { const s = r() < .5 ? -1 : 1, x = s * (11 + r() * 8), z = 6 - r() * 55; return [x, H(x, z) - 1, z, 3 + r() * 4, 1.1]; }); G.add(rocks(K, cliff, '#4a4c4a', 9));
  // bạch dương trơ lá (cuối thu) + cỏ khô
  const birchM = K.mat('wood', '#b8b4a8'); const br = scatter(70, 7, r => { const x = (r() - .5) * 30, z = 5 - r() * 48; return [x, H(x, z) - .05, z, 1 + r() * .7, r() * 6]; }, v => Math.abs(v[0]) > 1.6);
  G.add(inst(K, bareTreeGeo2(), birchM, br.map(v => ({ p: v.slice(0, 3), r: [0, v[4], 0], s: v[3] }))));
  G.add(grass(K, scatter(2200, 9, r => { const x = (r() - .5) * 20, z = 6 - r() * 30; return [x, H(x, z), z, .8 + r() * .7]; }), '#6a6448', .35));
  G.add(fogLayers(K, { n: 20, area: [26, 50], y: [.2, 1.6], size: [10, 2.2], color: '#c4c8cc', op: .42, c: [0, -16], drift: .2 }));
  return finish(G, { view: { pos: [1.2, H(1.2, 7.2) + 1.6, 7.2], aim: [-.5, H(-.5, -12) + 1.6, -12], fov: 40 }, env: 'fog', times: [0, 3], aper: 4,
    light: { sun: '#dfe2e4', sunI: .7, sunDir: [4, 12, 6], fill: .55, sky: '#b8bec4', ground: '#3a3a32', shadowExtent: 16 }, atmo: atmo({ bg: '#8a9096', fog: ['#8a9096', 8, 70], envI: .25 }) });
} };
function bareTreeGeo2() { return S.bareTreeGeo(13, { h: 6, r0: .09, depth: 4, spread: .45 }); }

const BC011 = { name: 'Phòng khách sạn châu Âu (1970)', build(K, o = {}) {
  const era = o.era || 1970; const G = new THREE.Group(), W = 3.6, D = 4.6, H = 2.7;
  const wall = era >= 2000 ? M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#b8b0a2', [2, 1], 4) }) : M.std(K, 'paper', '#ffffff', { map: T.wallpaper(K, '#6a4a2e', '#8a6438', [4, 2]) });
  G.add(room(K, { w: W, d: D, h: H, wall, floor: M.std(K, 'cloth', '#ffffff', { map: T.noise(K, 'carpet' + era, era >= 2000 ? '#5a5a60' : '#5a3a26', 14, [6, 6], 8) }), ceil: K.mat('stone', '#c8c0b0'), z: -.6 }));
  const b = bed(K, { w: .95, l: 2, blanket: era >= 2000 ? '#4a5a6a' : '#7a4a2a', color: '#3a2618' }); b.position.set(-1.1, 0, -1.4); G.add(b);
  const ns = K.box(.45, .55, .4, K.mat('wood', '#3a2618'), -.35, .275, -2.6); G.add(ns);
  const lamp = new THREE.Group(); lamp.position.set(-.35, .55, -2.6); lamp.add(K.cyl(.06, .08, .3, K.mat('stone', '#a8783a'), 0, .15, 0, 12)); const sh = K.cyl(.12, .17, .2, K.mat('cloth', '#e8d8b0'), 0, .4, 0, 16); sh.material.side = THREE.DoubleSide; sh.material.emissive = col('#ffb860'); sh.material.emissiveIntensity = .5; lamp.add(sh);
  lamp.add(pointL('#ffc27a', 5, 6, [0, .38, 0], { shadow: true, decay: 1.6 })); G.add(lamp);
  // cửa sổ rèm dày
  const win = windowPane(K, 1.1, 1.4, { glow: '#2a3a5a', frame: '#e0d8c8' }); win.position.set(.6, 1.45, -2.88); G.add(win);
  const cm = K.mat('cloth', era >= 2000 ? '#3a3a44' : '#6a2a20'); for (const sx of [-1, 1]) { const c = new THREE.Mesh(curtainGeo(.55, 2.3), cm); c.position.set(.6 + sx * .75, 1.2, -2.8); c.castShadow = c.receiveShadow = true; G.add(c); }
  G.add(K.box(2.2, .04, .04, K.mat('metal', '#8a7a5a'), .6, 2.38, -2.8));
  const wr = K.box(1, 2.1, .58, K.mat('wood', '#4a3020'), 1.3, 1.05, -.2); G.add(wr); G.add(K.box(.02, 1.9, .01, K.mat('wood', '#1a100a'), 1.3, 1.05, .1));
  const dk = table(K, { w: .9, d: .5, color: '#4a3020' }); dk.position.set(1.4, 0, -2.4); G.add(dk); const ch = chair(K, { color: '#4a3020' }); ch.position.set(1.35, 0, -1.9); ch.rotation.y = Math.PI + .3; G.add(ch);
  const vali = K.box(.6, .2, .4, K.mat('cloth', '#3a3028'), .2, .1, -.6); vali.rotation.y = .4; G.add(vali);
  const dr = door(K, .85, 2.05, '#5a3a26'); dr.position.set(-.6, 0, 1.69); dr.rotation.y = Math.PI; G.add(dr);
  hemi(G, '#5a6688', '#2a1a10', .1);
  return finish(G, { view: { pos: [.45, 1.55, 1.35], aim: [-1.0, .95, -2.2], fov: 48 }, ownLights: true, aper: 8, atmo: atmo({ bg: '#000', envI: .08 }) });
} };
function curtainGeo(w, h) { const g = new THREE.PlaneGeometry(w, h, 24, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 28) * .04); g.computeVertexNormals(); return g; }

const BC012 = { name: 'Phòng gửi hành lý ga tàu', build(K, o = {}) {
  const G = new THREE.Group(), W = 7, D = 6, H = 3.4;
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#9a9a78', [3, 2]) }), floor: M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#5a4a3a', '#7a6a52', [8, 8], '#2a2018') }), ceil: K.mat('stone', '#a89c80'), z: -1.5 }));
  // quầy gỗ phía trước
  const ctr = new THREE.Group(); ctr.position.set(0, 0, -1.2); ctr.add(K.box(4.6, 1.05, .6, K.mat('wood', '#4a2e1a'), 0, .525, 0)); ctr.add(K.box(4.8, .06, .75, K.mat('wood', '#6a4226'), 0, 1.08, 0));
  for (let i = 0; i < 6; i++) ctr.add(K.box(.62, .8, .02, K.mat('wood', '#3a2212'), -1.95 + i * .78, .5, .31)); G.add(ctr);
  const bell = K.sph(.05, K.mat('metal', '#c8a850'), .9, 1.14, -1.1, 12); G.add(bell); G.add(papers(K, 3, [.4, .2], 1.112, 7).translateX(-.6).translateZ(-1.15));
  // kệ vali phía sau, vali có thẻ số
  const shM = K.mat('wood', '#3a2414'); const shelf = new THREE.Group(); shelf.position.set(0, 0, -4.1); for (let l = 0; l < 4; l++) shelf.add(K.box(6.4, .05, .7, shM, 0, .05 + l * .8, 0)); for (let i = 0; i <= 6; i++) shelf.add(K.box(.06, 3.2, .7, shM, -3.2 + i * 1.066, 1.6, 0)); G.add(shelf);
  const r = K.rng(8), vs = [], tags = [], cols = ['#5a3a24', '#2e2a26', '#6a4a30', '#3a2e24', '#7a5a3a', '#4a2a1e'];
  for (let l = 0; l < 4; l++) { let x = -3.1; while (x < 2.9) { const w = .45 + r() * .3, h = .3 + r() * .35; if (r() < .85 && l * .8 + .075 + h < 3.1) { vs.push({ p: [x + w / 2, .075 + l * .8 + h / 2, -4.1 + (r() - .5) * .1], s: [w, h, .2 + r() * .2], c: cols[(r() * 6) | 0] }); tags.push({ p: [x + w / 2 + .1, .075 + l * .8 + h * .7, -3.87], r: [0, 0, .2], s: 1 }); } x += w + .05; } }
  G.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('cloth', '#ffffff'), vs)); G.add(inst(K, new THREE.PlaneGeometry(.05, .08), K.mat('paper', '#e8e0c8'), tags, { cast: false }));
  const sg = plane(K, 2.8, .45, M.glow('#ffffff', { map: T.sign(K, 'lug', 'LEFT LUGGAGE', { bg: '#1a2a1e', fg: '#e8d8a8', glow: false, w: 768, h: 128, font: 'bold 64px "DejaVu Serif"', border: '#b89a58' }) }), 0, 2.9, -2.95); G.add(sg);
  for (const x of [-1.8, 1.8]) G.add(hangingLamp(K, { y: H, len: .8, I: 4.5, dist: 6, color: '#ffc878', shade: '#3a4a3a', shadow: x < 0 }).translateX(x).translateZ(-2.2));
  hemi(G, '#8a7a60', '#2a1e14', .18); G.add(motes(K, { n: 200, area: [5, 2.5, 3], c: [0, 1.6, -2.4], size: .012, op: .4 }));
  return finish(G, { view: { pos: [1.4, 1.62, 2.9], aim: [-.2, 1.25, -3.2], fov: 44 }, ownLights: true, aper: 7, atmo: atmo({ bg: '#000', envI: .1 }) });
} };

const BC013 = { name: 'Trang trại Bavaria 1920s', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#2a3038', '#5a6068', '#2a2e32', [.6, .05, -1], '#8a8a90', .2));
  const hh = (x, z) => fbm2(x * .05, z * .05, 6) * 1.2 + Math.max(0, -z - 14) * .08; const y0 = hh(0, 0), H = (x, z) => hh(x, z) - y0;
  G.add(terrain(K, { size: 140, seg: 120, h: H, cz: -20, mat: K.mat('stone', '#ffffff'), col: snowCol([.72, .75, .8]) }));
  // nhà ở + chuồng nối liền một khối, mái dốc phủ tuyết
  const F = new THREE.Group(); F.position.set(-1, 0, -9); F.rotation.y = .12;
  const wallW = M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#b8b0a0', [3, 1], 2) }), wood = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#3a2a1e', [6, 1], { n: 12 }) });
  F.add(K.box(8, 3.4, 7, wallW, -4.5, 1.7, 0)); F.add(K.box(11, 3.2, 7, wood, 5, 1.6, 0)); F.add(K.box(11, .9, 7.02, K.mat('stone', '#6a6660'), 5, .45, 0));
  const roofM = K.mat('stone', '#3a302a'), snowM = K.mat('stone', '#d8dde4'); const rf = gableRoof(K, 19.2, 7, 3.6, roofM, .5); rf.position.set(.6, 3.3, 0); F.add(rf);
  const rs = gableRoof(K, 19.2, 7.1, 3.66, snowM, .45); rs.position.set(.6, 3.36, 0); rs.scale.set(1, 1, 1); F.add(rs);
  for (const x of [-8.5, 10.5]) { const gw = gableWall(K, 7, 3.6, x < 0 ? wallW : wood); gw.position.set(x, 3.3, 0); gw.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; F.add(gw); }
  for (let i = 0; i < 3; i++) { const w = windowPane(K, .6, .8, { glow: i === 1 ? '#c88a40' : '#1a1e24', frame: '#e8e0d0', cols: 2, rows: 2 }); w.position.set(-7 + i * 2, 1.9, 3.53); F.add(w); }
  F.add(pointL('#ffa848', 3, 7, [-5, 1.9, 4.3])); const bd = K.box(2.4, 2.4, .1, K.mat('wood', '#2a1e14'), 4, 1.2, 3.52); F.add(bd); F.add(K.box(2.6, .14, .14, K.mat('wood', '#1a120c'), 4, 2.45, 3.56));
  const dr = door(K, .9, 2, '#3a2a1e'); dr.position.set(-2.2, 0, 3.53); F.add(dr); F.add(K.box(.6, 1.6, .6, K.mat('stone', '#5a5450'), -6, 6.2, -1));
  G.add(F);
  // cọc gỗ, đống củi, xe cút kít; rừng sát sau nhà
  G.add(fence(K, [-12, -2], [12, -1], { picket: false, color: '#3a3028', h: 1.1, gap: 2.2 }));
  const wp = K.box(2, 1, .9, K.mat('wood', '#4a3424'), -9.5, .5, -5); G.add(wp); G.add(K.box(2.1, .12, 1, snowM, -9.5, 1.04, -5));
  const tr = scatter(260, 31, r => { const x = (r() - .5) * 110, z = -18 - r() * 40; return [x, H(x, z) - .1, z, 2 + r() * 2, r() * 6]; }); G.add(pines(K, tr, { color: '#16221a', snow: true }));
  G.add(bareTrees(K, [[6, H(6, -2), -2, 1.1], [-14, H(-14, 3), 3, 1.3]], { color: '#2a2622', seed: 4, opt: { h: 6, depth: 4 } }));
  G.add(snowfall(K, { n: 1800, area: [30, 10, 30], c: [0, 0, -4], speed: .8, wind: [1.5, 0], size: .05, op: .7 }));
  G.add(fogLayers(K, { n: 10, area: [60, 30], y: [.5, 4], size: [18, 4], color: '#8a9098', op: .3, c: [0, -20] }));
  return finish(G, { view: { pos: [9, 1.7, 10], aim: [-1, 2.4, -9], fov: 40 }, env: 'fog', times: [0, 1.5], aper: 4,
    light: { sun: '#b8c0d0', sunI: .7, sunDir: [-10, 10, 8], fill: .55, sky: '#7a8494', ground: '#3a3c40', shadowExtent: 18, sunTarget: [0, 0, -6] }, atmo: atmo({ bg: '#4a5058', fog: ['#4e545c', 14, 80], envI: .15 }) });
} };

const BC014 = { name: 'Gác mái gỗ', build(K, o = {}) {
  const G = new THREE.Group(), L = 10, Wd = 6, Hr = 3.4; const plank = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#4a3624', [6, 1], { n: 14 }) });
  G.add(floorPlane(K, Wd, L, M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#3e2c1e', [3, 5]) })).translateZ(-3));
  // hai mái nghiêng có khe ván để tia sáng lọt vào
  const slope = Math.atan2(Hr, Wd / 2), len = Math.hypot(Hr, Wd / 2);
  for (const sx of [-1, 1]) { const n = 16; for (let i = 0; i < n; i++) { if (sx > 0 && (i === 5 || i === 9 || i === 12)) continue; const b = K.box(.6, .03, L / n - .015, plank, 0, 0, 0); b.position.set(sx * Wd / 4, Hr / 2, -3 - L / 2 + (i + .5) * L / n); b.scale.x = len / .6; b.rotation.z = -sx * slope; G.add(b); } }
  // xà gỗ thô (vì kèo)
  const beam = K.mat('wood', '#3a2818'); for (let i = 0; i < 6; i++) { const z = -3 - L / 2 + .5 + i * 1.8; for (const sx of [-1, 1]) { const b = K.box(.14, len, .14, beam, sx * Wd / 4 - sx * .08, Hr / 2 - .08, z); b.rotation.z = sx * (Math.PI / 2 - slope); G.add(b); } G.add(K.box(Wd * .62, .14, .14, beam, 0, Hr * .45, z)); }
  G.add(K.box(.16, .16, L, beam, 0, Hr - .1, -3));
  const gw = gableWall(K, Wd, Hr, plank); gw.position.set(0, 0, -7.98); G.add(gw);
  // rơm khô + rương + đồ cũ
  const bales = [[-1.6, -4.2, .2], [-1.65, -5.2, -.1], [-1.6, -4.7, .1, 1], [1.5, -6.6, .4], [-.2, -7.2, 1.2]].map(([x, z, ry, up]) => ({ p: [x, .21 + (up ? .42 : 0), z], r: [0, ry, 0], s: [1.0, .42, .5] }));
  G.add(inst(K, new THREE.BoxGeometry(1, 1, 1), M.std(K, 'cloth', '#ffffff', { map: T.noise(K, 'hay', '#8a7448', 40, [2, 1]) }), bales));
  G.add(grass(K, scatter(260, 3, r => [(r() - .5) * 4, 0, -1.5 - r() * 6.5, .5 + r() * .4]), '#6a5a34', .14));
  const chest = K.box(.9, .55, .5, K.mat('wood', '#4a2e1c'), 1.2, .275, -4.6); chest.rotation.y = -.3; G.add(chest);
  const chair1 = chair(K, { color: '#3a2a1a' }); chair1.position.set(-1.3, 0, -6); chair1.rotation.set(0, .8, 0); G.add(chair1);
  // tia sáng qua khe ván: dải mờ dần (gradient alpha), không cộng sáng
  const rayTex = S.tex(K, 'rayGrad', 64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,190,.9)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const beamM = M.glow('#ffe2b0', { op: .16, map: rayTex, side: THREE.DoubleSide, fog: false });
  for (const i of [5, 9]) { const z = -3 - L / 2 + (i + .5) * L / 16; const ray = plane(K, .35, 3.4, beamM, 0, 0, 0); ray.position.set(.55, 1.35, z); ray.rotation.set(0, Math.PI / 2, .62); ray.castShadow = false; G.add(ray); }
  // ô cửa nhỏ ở đầu hồi + bóng đèn trần treo dây
  const win = windowPane(K, .7, .55, { glow: '#c8d4e0', cols: 2, rows: 1 }); win.position.set(0, 1.55, -7.95); win.rotation.y = 0; G.add(win);
  G.add(spotL('#c8d4ff', 6, 12, [0, 1.6, -8.4], [0, 0, -3], .6, { shadow: false }));
  const bl = bulb(K, '#ffd090', .035, .25); bl.position.set(-.4, Hr * .45 - .55, -2.6); G.add(bl); G.add(K.cyl(.004, .004, .55, K.mat('dark', '#111'), -.4, Hr * .45 - .27, -2.6, 4));
  G.add(pointL('#ffc880', 3.2, 7, [-.4, Hr * .45 - .62, -2.6], { shadow: true }));
  dirL(G, '#ffd8a0', 3.2, [6, 8, -3], { target: [0, 0, -3], ext: 7 }); hemi(G, '#6a5a44', '#1a120a', .2);
  G.add(motes(K, { n: 500, area: [4, 2.6, 7], c: [0, 1.4, -3.5], size: .016, op: .55 }));
  return finish(G, { view: { pos: [-.7, 1.5, 1.4], aim: [.3, 1.05, -6], fov: 50 }, ownLights: true, aper: 6, atmo: atmo({ bg: '#000', fog: ['#0e0a06', 7, 18], envI: .1 }) });
} };

const BC015 = { name: 'Rừng ven hồ Phần Lan (đêm hè trắng)', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#5a6a8a', '#d8c8b0', '#3a4250', [.9, .02, -1], '#ffd8a8', .06));
  const shore = (x, z) => -z * .08 + fbm2(x * .06, z * .06, 3) * .8; const H = (x, z) => shore(x, z) - shore(0, 0);
  G.add(terrain(K, { size: 80, seg: 110, h: (x, z) => Math.max(H(x, z), -1.2), cz: 22, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x, z, 2) * .03; return y < -.6 ? [.32, .28, .22] : [.22 + n, .24 + n, .14]; } }));
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#2a3442', roughness: .85, metalness: 0 })); lake.rotation.x = -Math.PI / 2; lake.position.set(0, -.75, 155); lake.receiveShadow = true; G.add(lake);
  // bờ bên kia: dải rừng thấp đen
  const far = scatter(260, 8, r => [(r() - .5) * 260, -.75, 120 + r() * 15, 3 + r() * 2.5, r() * 6]); G.add(pines(K, far, { color: '#141a18' }));
  // rừng thông Scots quanh chỗ đứng
  const near = scatter(150, 3, r => { const x = (r() - .5) * 60, z = -2 - r() * 30; return [x, H(x, z) - .05, z, 2 + r() * 1.8, r() * 6, .75]; }, v => Math.hypot(v[0] + 1, v[2] + 4) > 4.5 && Math.abs(v[0]) > 1.5); G.add(pines(K, near, { color: '#1e2e22', trunk: '#6a4a34' }));
  G.add(pines(K, [[-6, H(-6, 4), 4, 2.3, 0, .55], [6.5, H(6.5, 3), 3, 2.5, 1, .55]], { color: '#1e2e22', trunk: '#6a4a34' }));
  G.add(rocks(K, scatter(20, 4, r => { const x = (r() - .5) * 20, z = 4 + r() * 4; return [x, H(x, z) - .1, z, .3 + r() * .8, .5]; }), '#5a5a56'));
  G.add(grass(K, scatter(700, 5, r => { const x = (r() - .5) * 16, z = -3 + r() * 8; return [x, H(x, z), z, .7 + r() * .6]; }), '#4a5a34', .3));
  G.add(fogLayers(K, { n: 12, area: [60, 20], y: [-.6, .3], size: [16, 2], color: '#c8c4c0', op: .35, c: [0, 24], drift: .1 }));
  return finish(G, { view: { pos: [-1, 1.6, -4], aim: [1.5, .4, 20], fov: 42 }, env: 'fog', aper: 3,
    light: { sun: '#ffd8b0', sunI: .9, sunDir: [20, 3, 30], fill: .6, sky: '#8a9ab8', ground: '#2a2a22', rim: '#ffc890', rimI: .4, shadowExtent: 20 }, atmo: atmo({ bg: '#7a7c84', fog: ['#7e7e86', 20, 150], envI: .2 }) });
} };

const BC016 = { name: 'Con đường đất vắng có xe đậu', async build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#03050a', '#141c2a', '#050608', .9));
  const road = z => Math.sin(z * .04) * 4; const hh = (x, z) => { const d = Math.abs(x - road(z)); return Math.max(0, d - 3) * .18 + fbm2(x * .05, z * .05, 8) * 1.5 * Math.min(1, d / 6); }; const H = hh;
  G.add(terrain(K, { size: 160, seg: 150, h: H, cz: -40, mat: K.mat('ground', '#ffffff'), col: (x, z) => { const d = Math.abs(x - road(z)), t = Math.min(1, Math.max(0, (d - 2.2) / 1.2)), n = vnoise(x * 2, z * 2, 3) * .03; return [.34 * (1 - t) + .14 * t + n, .3 * (1 - t) + .17 * t + n, .24 * (1 - t) + .1 * t]; } }));
  G.add(grass(K, scatter(1600, 4, r => { const z = 10 - r() * 60, s = r() < .5 ? -1 : 1, x = road(z) + s * (2.4 + r() * 10); return [x, H(x, z), z, .7 + r() * .7]; }), '#3a4228', .45));
  G.add(roundTrees(K, scatter(40, 5, r => { const z = -10 - r() * 60, s = r() < .5 ? -1 : 1, x = road(z) + s * (8 + r() * 30); return [x, H(x, z), z, 1 + r() * .8, r() * 6]; }), { color: '#1a2418' }));
  for (let i = 0; i < 10; i++) { const z = 6 - i * 7, x = road(z) - 3; G.add(K.box(.1, 1.3, .1, K.mat('wood', '#3a3026'), x, H(x, z) + .5, z)); }
  const car = await vehicle(K, o.car, { style: o.style || 'mid', color: '#3a3e40' }); car.position.set(road(-6) + 1.1, 0, -6); car.rotation.y = Math.PI + .05; G.add(car);
  G.add(fogLayers(K, { n: 10, area: [40, 40], y: [.2, 1.4], size: [12, 2], color: '#4a5464', op: .25, c: [0, -20] }));
  return finish(G, { view: { pos: [-2.6, 1.5, 6], aim: [road(-8) + .5, .9, -8], fov: 40 }, env: 'night', aper: 4,
    light: { sun: '#8a9cc8', sunI: .6, sunDir: [-10, 14, -6], fill: .22, sky: '#2a3450', ground: '#0a0a0c', rim: '#5a70a0', rimI: .4, shadowExtent: 16, sunTarget: [0, 0, -6] }, atmo: atmo({ fog: ['#0a0e16', 10, 80], envI: .06 }) });
} };

const BC017 = { name: 'Phố San Francisco đêm 1969', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05070c', '#1c2430', '#06070a', 0));
  const slope = .17, SY = z => -z * slope;   // phố dốc đi lên về phía -z
  const st = new THREE.Mesh(new THREE.PlaneGeometry(10, 80), M.wet(K, '#2a2a2c', T.noise(K, 'asph', '#3a3a3c', 20, [4, 30]), .3)); st.rotation.x = -Math.PI / 2 + Math.atan(slope); st.position.set(0, SY(-30), -30); st.receiveShadow = true; G.add(st);
  for (const sx of [-1, 1]) { const sw = K.box(2.6, .2, 80, K.mat('stone', '#5a5856'), sx * 6.3, SY(-30) + .1, -30); sw.rotation.x = Math.atan(slope); G.add(sw); }
  // dãy nhà Victorian bước bậc theo dốc, cửa sổ lồi (bay window)
  const cols = ['#6a5a6a', '#5a6a6a', '#7a6a52', '#5a5a70', '#6a5248', '#62705a'];
  for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) { const z = 6 - i * 6.2, y = SY(z) - 1.2, x = sx * 7.8; const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = -sx * Math.PI / 2;
    const c = cols[(i + (sx > 0 ? 3 : 0)) % 6]; const bm = M.std(K, 'wood', '#ffffff', { map: T.planks(K, c, [1, 6], { n: 16 }) });
    h.add(K.box(6, 8.5, 6, bm, 0, 4.25, -3)); for (const yy of [2.6, 5.6]) { const bw = K.box(2.2, 2.2, .8, bm, -1.2, yy, .35); h.add(bw); const lit = ((i * 7 + yy * 3 + (sx > 0 ? 5 : 0)) % 5) < 2;
      h.add(plane(K, 1.6, 1.5, M.glow(lit ? '#ffb868' : '#14181e', { tm: !lit }), -1.2, yy, .76)); for (const k of [-.55, .55]) h.add(K.box(.06, 1.6, .06, K.mat('wood', '#e8e0d0'), -1.2 + k, yy, .8)); }
    h.add(K.box(6.3, .5, 1, K.mat('wood', '#e0d8c8'), 0, 8.6, .2)); h.add(door(K, .95, 2.2, '#3a2a22').translateX(1.6).translateY(.9).translateZ(.02)); G.add(h); }
  // đèn đường natri cam
  for (let i = 0; i < 5; i++) { const z = 4 - i * 11, sx = i % 2 ? 1 : -1; const l = sodiumLamp(K, { h: 6.5, arm: 1.8, I: 24, dist: 18, shadow: i === 0 }); l.position.set(sx * 5.4, SY(z), z); l.rotation.y = sx > 0 ? Math.PI : 0; G.add(l); }
  const c1 = carShape(K, { color: '#4a3a30', lights: false }); c1.position.set(-3.6, SY(-8) + .02, -8); c1.rotation.x = Math.atan(slope); G.add(c1);
  G.add(fogLayers(K, { n: 18, area: [24, 70], y: [1, 9], size: [14, 5], color: '#8a8478', op: .35, c: [0, -28], drift: .3 }));
  hemi(G, '#2a3240', '#0a0806', .15);
  return finish(G, { view: { pos: [1.6, 1.6, 9], aim: [-.4, 4.2, -18], fov: 42 }, ownLights: true, times: [0, 3], aper: 4, atmo: atmo({ fog: ['#2a2826', 6, 60], envI: .06 }) });
} };

const BC018 = { name: 'Phố French Quarter 1919', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05060a', '#1c1e26', '#050506', .4));
  G.add(floorPlane(K, 9, 80, M.wet(K, '#3a3836', T.cobble(K, '#545250', [6, 50], 1), .2)).translateZ(-25));
  for (const sx of [-1, 1]) G.add(K.box(2, .18, 80, K.mat('stone', '#4a4846'), sx * 5.5, .09, -25));
  const cols = ['#8a6a50', '#6a7a70', '#9a8060', '#7a5a5a', '#c0a070', '#6a6a80'];
  const railGeo = merge([tg(new THREE.BoxGeometry(5.6, .05, .05), 0, 1, 0), tg(new THREE.BoxGeometry(5.6, .05, .05), 0, .1, 0), ...Array.from({ length: 28 }, (_, i) => tg(new THREE.CylinderGeometry(.012, .012, .9, 4), -2.7 + i * .2, .55, 0)), ...Array.from({ length: 14 }, (_, i) => tg(new THREE.TorusGeometry(.08, .01, 4, 10), -2.6 + i * .4, .78, 0))]);
  const rails = [], posts = [], decks = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 4 - i * 6.2, x = sx * 6.5; const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = -sx * Math.PI / 2;
    const c = cols[(i + (sx > 0 ? 2 : 0)) % 6]; const wm = M.std(K, 'stone', '#ffffff', { map: T.plaster(K, c, [2, 2], i) }); const fl = 2 + (i % 2);
    h.add(K.box(6, fl * 3.6, 6, wm, 0, fl * 1.8, -3));
    for (let f = 0; f < fl; f++) for (let k = 0; k < 3; k++) { const lit = ((i * 5 + f * 3 + k + (sx > 0 ? 1 : 0)) % 4) === 0; const wx = -2 + k * 2;
      h.add(plane(K, .95, f === 0 ? 2.6 : 2.3, M.glow(lit ? '#ffb05a' : '#121416', { tm: !lit }), wx, f * 3.6 + (f === 0 ? 1.4 : 1.5), .01)); for (const s2 of [-1, 1]) h.add(K.box(.38, f === 0 ? 2.6 : 2.3, .04, K.mat('wood', '#2a4a3a'), wx + s2 * .68, f * 3.6 + (f === 0 ? 1.4 : 1.5), .03)); }
    for (let f = 1; f < fl; f++) { const y = f * 3.6; decks.push({ p: [x - sx * 1.05, y - .02, z], r: [0, -sx * Math.PI / 2, 0] }); rails.push({ p: [x - sx * 2.1, y, z], r: [0, Math.PI / 2, 0] });
      for (const k of [-2.7, 0, 2.7]) posts.push({ p: [x - sx * 2.1, y / 2 + (f - 1) * 0, z + k], s: [1, y, 1] }); }
    G.add(h); }
  G.add(inst(K, new THREE.BoxGeometry(6, .1, 2.1), K.mat('wood', '#2a2420'), decks)); G.add(inst(K, railGeo, K.mat('metal', '#141414', { rough: .6 }), rails));
  G.add(inst(K, new THREE.CylinderGeometry(.05, .05, 1, 6), K.mat('metal', '#141414'), posts.map(p => ({ p: [p.p[0], p.s[1] / 2, p.p[2]], s: [1, p.s[1], 1] }))));
  for (let i = 0; i < 4; i++) { const z = 3 - i * 12, sx = i % 2 ? 1 : -1; const l = gasLamp(K, { h: 3.4, I: 7, dist: 11, shadow: i === 0 }); l.position.set(sx * 5.2, .18, z); G.add(l); }
  G.add(fogLayers(K, { n: 14, area: [14, 60], y: [.5, 5], size: [10, 4], color: '#6a6458', op: .22, c: [0, -20] }));
  hemi(G, '#2a3040', '#0c0a08', .14);
  return finish(G, { view: { pos: [2.2, 1.6, 9], aim: [-1.2, 2.8, -14], fov: 42 }, ownLights: true, aper: 4, atmo: atmo({ fog: ['#141210', 8, 55], envI: .06 }) });
} };

const BC019 = { name: 'Phòng khách nhà gỗ cổ', build(K, o = {}) {
  const G = new THREE.Group(), W = 5.4, D = 5, H = 3.1;
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'paper', '#ffffff', { map: T.wallpaper(K, '#3a2a28', '#6a4a3a', [5, 3]) }), floor: M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#3a2416', [4, 4], { n: 12 }) }), ceil: K.mat('stone', '#b0a490'), z: -1 }));
  for (const [x, z, ry, l] of [[0, -3.48, 0, W], [-W / 2 + .02, -1, Math.PI / 2, D], [W / 2 - .02, -1, -Math.PI / 2, D]]) { const ws = K.box(l, .9, .03, K.mat('wood', '#2e1c12'), x, .45, z); ws.rotation.y = ry; G.add(ws); const rl = K.box(l, .05, .05, K.mat('wood', '#2e1c12'), x, .92, z); rl.rotation.y = ry; G.add(rl); }
  const rug = K.box(3, .01, 2.2, K.mat('cloth', '#5a1e1a'), 0, .005, -.8); G.add(rug); G.add(K.box(2.7, .012, 1.9, K.mat('cloth', '#2a2a40'), 0, .006, -.8));
  // lò sưởi
  const fp = new THREE.Group(); fp.position.set(0, 0, -3.3); fp.add(K.box(1.8, 1.2, .35, K.mat('stone', '#5a4a40'), 0, .6, 0)); fp.add(K.box(.9, .75, .1, M.glow('#0a0604'), 0, .4, .14)); fp.add(K.box(2.1, .08, .48, K.mat('wood', '#2a1810'), 0, 1.24, .05));
  fp.add(K.box(.7, .9, .04, new THREE.MeshPhysicalMaterial({ color: '#1a1a1c', roughness: .08, metalness: .8 }), 0, 1.85, -.1)); fp.add(K.box(.8, 1, .03, K.mat('metal', '#8a6a30'), 0, 1.85, -.12));
  const clock = K.box(.25, .32, .12, K.mat('wood', '#3a2418'), -.6, 1.44, .05); fp.add(clock); G.add(fp);
  // ghế bọc nhung + bàn tròn đèn dầu
  const vel = K.mat('cloth', '#5a1a20'); const arm = (x, z, ry) => { const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; a.add(K.box(.8, .42, .75, vel, 0, .3, 0)); a.add(K.box(.8, .75, .18, vel, 0, .75, -.3)); for (const s of [-1, 1]) a.add(K.box(.14, .25, .7, vel, s * .38, .6, .02));
    for (const [lx, lz] of [[-.33, -.3], [.33, -.3], [-.33, .3], [.33, .3]]) a.add(K.cyl(.025, .02, .12, K.mat('wood', '#2a1810'), lx, .06, lz, 6)); G.add(a); };
  arm(-1.3, -1.6, .6); arm(1.4, -1.3, -.7);
  const rt = new THREE.Group(); rt.position.set(.1, 0, -.6); rt.add(K.cyl(.42, .42, .04, K.mat('wood', '#3a2214'), 0, .72, 0, 24)); rt.add(K.cyl(.04, .06, .7, K.mat('wood', '#3a2214'), 0, .35, 0, 8)); rt.add(K.cyl(.22, .26, .04, K.mat('wood', '#3a2214'), 0, .02, 0, 12));
  rt.add(K.cyl(.07, .09, .12, K.mat('metal', '#9a7a3a'), 0, .8, 0, 12)); const chim = K.cyl(.035, .05, .22, new THREE.MeshPhysicalMaterial({ color: '#ffe8c0', roughness: .1, transmission: .6, transparent: true }), 0, .97, 0, 12); rt.add(chim);
  const fl = bulb(K, '#ffb050', .02, .35); fl.position.y = .92; rt.add(fl); rt.add(pointL('#ffa848', 4.5, 7, [0, .98, 0], { shadow: true, decay: 1.6 })); G.add(rt);
  // cửa sổ rèm, khung ảnh
  const win = windowPane(K, 1, 1.7, { glow: '#1a2436', frame: '#e8e0d0', cols: 2, rows: 3 }); win.position.set(W / 2 - .05, 1.5, -1.4); win.rotation.y = -Math.PI / 2; G.add(win);
  for (const sz of [-1, 1]) { const c = new THREE.Mesh(curtainGeo(.5, 2.4), K.mat('cloth', '#3a2a1a')); c.position.set(W / 2 - .12, 1.4, -1.4 + sz * .8); c.rotation.y = -Math.PI / 2; G.add(c); }
  for (const [x, y, w, h] of [[-1.6, 1.8, .5, .65], [-.9, 2.0, .35, .45], [1.1, 1.9, .55, .4]]) { G.add(K.box(w, h, .03, K.mat('wood', '#5a3a18'), x, y, -3.47)); G.add(plane(K, w * .75, h * .75, K.mat('paper', '#4a4038'), x, y, -3.45)); }
  hemi(G, '#3a3a50', '#1a100a', .1);
  return finish(G, { view: { pos: [1.7, 1.5, 1.6], aim: [-.4, 1.0, -2.4], fov: 46 }, ownLights: true, aper: 8, atmo: atmo({ bg: '#000', envI: .07 }) });
} };

const BC020 = { name: 'Đồi Vintém đêm', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#04070e', '#1c2436', '#05070a', .7, [-.6, .4, -1]));
  const hh = (x, z) => -Math.max(0, -z - 4) * .45 + fbm2(x * .07, z * .07, 9) * 1.4 + Math.max(0, z) * .06; const y0 = hh(0, 0), H = (x, z) => hh(x, z) - y0;
  G.add(terrain(K, { size: 60, seg: 120, h: H, cz: -10, mat: K.mat('ground', '#ffffff'), col: (x, z) => { const n = vnoise(x, z, 4) * .03; return [.2 + n, .22 + n, .12]; } }));
  G.add(grass(K, scatter(1800, 7, r => { const x = (r() - .5) * 26, z = 5 - r() * 22; return [x, H(x, z), z, .8 + r() * .9]; }), '#4a5230', .5));
  G.add(bushes(K, scatter(70, 3, r => { const x = (r() - .5) * 40, z = 6 - r() * 30; return [x, H(x, z) - .1, z, .5 + r() * 1.2, .8]; }, v => Math.hypot(v[0], v[2]) > 2), '#1e2c18', 6));
  // cây bụi nhiệt đới (thân mảnh, tán dẹt)
  G.add(roundTrees(K, scatter(16, 5, r => { const x = (r() - .5) * 40, z = -2 - r() * 18; return [x, H(x, z), z, .7 + r() * .4, r() * 6]; }, v => Math.abs(v[0]) > 3), { color: '#1a2616', seed: 8 }));
  // vịnh + thành phố Niterói xa xa: mặt nước + đèn thành phố (points)
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), new THREE.MeshStandardMaterial({ color: '#0c141e', roughness: .9, metalness: 0 })); bay.rotation.x = -Math.PI / 2; bay.position.set(0, -26, -260); G.add(bay);
  const cityG = new THREE.BufferGeometry(), r = K.rng(4), N = 2600, pp = new Float32Array(N * 3), cc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const x = (r() - .5) * 340, z = -70 - Math.pow(r(), .7) * 150; const shore = -150 + Math.sin(x * .02) * 30; if (z < shore) { i--; continue; } pp.set([x, -25.5 + r() * 2, z], i * 3); const c = col(r() < .7 ? '#ffb060' : r() < .5 ? '#fff0d0' : '#c8e0ff'); cc.set([c.r, c.g, c.b], i * 3); }
  cityG.setAttribute('position', new THREE.BufferAttribute(pp, 3)); cityG.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const city = new THREE.Points(cityG, new THREE.PointsMaterial({ size: .9, vertexColors: true, map: T.dot(K), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); G.add(city);
  const land = terrain(K, { size: 360, sz: 160, seg: 60, cz: -150, h: (x, z) => -26.2 + (z > -150 + Math.sin(x * .02) * 30 ? 0 : -4) + fbm2(x * .02, z * .02, 2) * 2, mat: K.mat('ground', '#0a0c0e') }); G.add(land);
  const morro = terrain(K, { size: 500, sz: 120, seg: 80, cz: -360, h: (x, z) => -27 + Math.exp(-Math.pow((z + 365) / 22, 2)) * (22 + fbm2(x * .012, 3, 1) * 30), mat: K.mat('ground', '#070a0e') }); G.add(morro);
  return finish(G, { view: { pos: [.8, 1.6, 6], aim: [-2, -2.5, -40], fov: 40 }, env: 'night', aper: 3,
    light: { sun: '#9aaad8', sunI: .7, sunDir: [-10, 12, -4], fill: .25, sky: '#2a3450', ground: '#0a0a0c', rim: '#e89a5a', rimI: .25, rimDir: [0, 2, -10], shadowExtent: 14 }, atmo: atmo({ fog: ['#101624', 30, 380], envI: .06 }) });
} };

export const ASSETS = { BC001, BC002, BC003, BC004, BC005, BC006, BC007, BC008, BC009, BC010, BC011, BC012, BC013, BC014, BC015, BC016, BC017, BC018, BC019, BC020 };
