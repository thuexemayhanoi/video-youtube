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

const BC007 = { name: 'Rừng núi Mỹ đêm mưa/tuyết', async build(K, o = {}) {
  const weather = o.weather || 'rain', snow = weather === 'snow'; const G = new THREE.Group(); G.add(night('#060a14', '#26324a', '#07090c', snow ? .2 : .1, [.3, .45, 1]));
  const road = z => Math.sin(z * .09) * 3.5 + Math.sin(z * .031) * 2; const hh = (x, z) => { const d = Math.abs(x - road(z)); return fbm2(x * .05, z * .05, 2) * 2.4 + Math.max(0, d - 2.4) * .16 - z * .05; }; const y0 = hh(0, 0), Y = (x, z) => hh(x, z) - y0;
  const groundCol = snow ? snowCol([.78, .82, .9]) : (x, z) => { const n = vnoise(x, z, 4) * .04; return [.16 + n, .17 + n, .11 + n]; };
  G.add(terrain(K, { size: 120, seg: 140, h: Y, cz: -30, mat: K.mat(snow ? 'stone' : 'ground', '#ffffff'), col: groundCol }));
  // mặt đường nhựa uốn lượn (dải lưới bám địa hình) + vạch vàng đứt giữa + lề sỏi
  const segs = 180, wR = 3.6, pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) { const z = 12 - i * .5; for (let k = 0; k <= 4; k++) { const x = road(z) + (k / 4 - .5) * wR; pos.push(x, Y(x, z) + .04, z); uv.push(k / 4, i * .25); } }
  for (let i = 0; i < segs; i++) for (let k = 0; k < 4; k++) { const a0 = i * 5 + k; idx.push(a0, a0 + 1, a0 + 5, a0 + 1, a0 + 6, a0 + 5); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
  const rd = new THREE.Mesh(rg, snow ? K.mat('stone', '#b8bcc4') : M.wet(K, '#3a3c40', T.noise(K, 'asph7', '#505256', 16, [1, 20]), .35)); rd.receiveShadow = true; G.add(rd);
  const dash = []; for (let i = 0; i < 40; i++) { const z = 10 - i * 2.2, z2 = z - .6; const ang = Math.atan2(road(z) - road(z2), .6); dash.push({ p: [road(z - .3), Y(road(z - .3), z - .3) + .055, z - .3], r: [0, ang, 0] }); }
  if (!snow) G.add(inst(K, new THREE.BoxGeometry(.1, .01, .9), M.glow('#c8a040', { tm: true }), dash, { cast: false }));
  const tr = scatter(380, 21, r => { const z = 4 - r() * 80, x = road(z) + (r() < .5 ? -1 : 1) * (5.5 + r() * 24); return [x, Y(x, z) - .1, z, 1.8 + r() * 2.2, r() * 6, .5]; }, v => Math.hypot(v[0] - road(7), v[2] - 7) > 9); G.add(pines(K, tr, { color: '#1a2c22', trunk: '#3a2a1e', snow }));
  G.add(rocks(K, scatter(40, 23, r => { const z = 4 - r() * 50, x = road(z) + (r() < .5 ? -1 : 1) * (2.4 + r() * 3); return [x, Y(x, z), z, .25 + r() * .45]; }), '#4a4a48'));
  G.add(bushes(K, scatter(80, 22, r => { const z = 6 - r() * 50, x = road(z) + (r() < .5 ? -1 : 1) * (2.6 + r() * 2); return [x, Y(x, z) - .15, z, .5 + r() * .6]; }), snow ? '#c8d0da' : '#24341f'));
  // biển báo khúc cua vàng + cột phản quang
  const sx0 = road(-4) + 2.5, sgn = new THREE.Group(); sgn.position.set(sx0, Y(sx0, -4), -4); sgn.add(K.box(.07, 2.1, .07, K.mat('metal', '#8a8a8a'), 0, 1.05, 0));
  const dia = K.box(.6, .6, .02, M.std(K, 'paint', '#ffffff', { map: S.tex(K, 'curve', 64, 64, (g, w, h) => { g.fillStyle = '#e8b820'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(22, 54); g.lineTo(22, 34); g.quadraticCurveTo(22, 20, 40, 18); g.stroke(); g.beginPath(); g.moveTo(36, 10); g.lineTo(48, 18); g.lineTo(36, 26); g.fillStyle = '#111'; g.fill(); g.strokeRect(3, 3, w - 6, h - 6); }) }), 0, 2.0, 0); dia.rotation.z = Math.PI / 4; sgn.add(dia); sgn.rotation.y = Math.atan2(road(7) - sx0, 11); G.add(sgn);
  const dl = []; for (let i = 0; i < 9; i++) { const z = 8 - i * 6; for (const sd of [-1, 1]) { const x = road(z) + sd * 2.15; dl.push({ p: [x, Y(x, z) + .45, z] }); } } G.add(inst(K, new THREE.BoxGeometry(.08, .9, .08), K.mat('paint', '#d8d8d0'), dl)); G.add(inst(K, new THREE.BoxGeometry(.085, .12, .085), M.glow('#ff9a3a', { tm: true }), dl.map(d => ({ p: [d.p[0], d.p[1] + .32, d.p[2]] })), { cast: false }));
  // xe đỗ bên lề, đèn pha còn bật rọi về phía trước — điểm nhấn sáng duy nhất
  const cz = -9, cx = road(cz) + 1.0, car = await vehicle(K, o.car, { style: 'mid', color: '#3a3a40' }); car.position.set(cx, Y(cx, cz) + .04, cz); car.rotation.y = Math.PI + .12; G.add(car);
  for (const sd of [-1, 1]) { const hx = cx + sd * .6 - .3, hz = cz - 2.4; addLight(G, spotL('#fff0cc', 30, 32, [hx, Y(hx, hz) + .7, hz], [road(cz - 22) + sd * .5, Y(road(cz - 22), cz - 22), cz - 22], .38, { pen: .5, shadow: sd < 0 })); }
  G.add(pointL('#ff3020', 1.2, 4, [cx, Y(cx, cz) + .8, cz + 2.5], { decay: 2 }));
  if (snow) G.add(snowfall(K, { n: 2800, area: [22, 10, 30], c: [0, -1, -8], speed: .9, wind: [1, 0], size: .05 }));
  else G.add(rainfall(K, { n: 2600, area: [18, 9, 26], c: [0, -1, -8], speed: 11, op: .22, len: .32 }));
  G.add(fogLayers(K, { n: 14, area: [30, 50], y: [.5, 3], size: [12, 3], color: snow ? '#8a94a8' : '#5a6676', op: .26, c: [0, -24] }));
  return finish(G, { view: { pos: [road(7) - .4, Y(road(7) - .4, 7) + 1.6, 7], aim: [road(-18), Y(road(-18), -18) + 1.0, -18], fov: 44 }, env: 'night', times: [0, 1.2], aper: 4,
    light: { sun: '#9aaccc', sunI: snow ? 1.1 : 1.0, sunDir: [6, 12, 10], fill: .5, sky: '#3a4864', ground: '#141820', rim: '#7a90b8', rimI: .8, rimDir: [-3, 6, -14], shadowExtent: 18, sunTarget: [0, 0, -6] }, atmo: atmo({ fog: [snow ? '#202838' : '#141a24', 10, 70], envI: .14 }) });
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
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#b0ac8a', [3, 2]) }), floor: M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#7a6a52', '#9a8a6a', [8, 8], '#3a3020') }), ceil: K.mat('stone', '#b8ac90'), z: -1.5 }));
  // ốp chân tường gỗ sẫm
  for (const [x, z, ry, l] of [[0, -4.48, 0, W], [-W / 2 + .02, -1.5, Math.PI / 2, D], [W / 2 - .02, -1.5, -Math.PI / 2, D]]) { const ws = K.box(l, 1.0, .03, K.mat('wood', '#4a301c'), x, .5, z); ws.rotation.y = ry; G.add(ws); }
  // quầy gỗ phía trước: ô pano, mặt quầy, lưới đồng, sổ ghi, chuông, lọ mực
  const ctr = new THREE.Group(); ctr.position.set(0, 0, -1.2); ctr.add(K.box(4.6, 1.05, .6, K.mat('wood', '#6a4226'), 0, .525, 0)); ctr.add(K.box(4.8, .06, .75, K.mat('wood', '#8a5a32'), 0, 1.08, 0));
  for (let i = 0; i < 6; i++) { ctr.add(K.box(.62, .74, .02, K.mat('wood', '#4e2e18'), -1.95 + i * .78, .52, .31)); ctr.add(K.box(.5, .6, .01, K.mat('wood', '#7a4c2a'), -1.95 + i * .78, .52, .325)); }
  ctr.add(K.box(4.7, .08, .05, K.mat('wood', '#3a2212'), 0, .04, .31));
  const brass = K.mat('metal', '#c8a050', { rough: .35 }); const gr = []; for (let i = 0; i < 19; i++) gr.push({ p: [-2.3 + i * .08, 1.45, -.2] }); ctr.add(inst(K, new THREE.CylinderGeometry(.008, .008, .7, 5), brass, gr));
  ctr.add(K.box(1.55, .04, .04, brass, -1.58, 1.8, -.2)); ctr.add(K.box(1.55, .04, .04, brass, -1.58, 1.12, -.2)); ctr.add(K.box(.5, .2, .04, K.mat('wood', '#8a5a32'), -1.58, 1.2, -.2));
  const book = new THREE.Group(); book.position.set(.3, 1.115, -.05); book.rotation.y = .15; book.add(K.box(.62, .03, .42, K.mat('cloth', '#3a1a14'), 0, 0, 0)); for (const sd of [-1, 1]) { const pg = K.box(.29, .02, .4, M.std(K, 'paper', '#ffffff', { map: T.paper(K, 'ledger', 22) }), sd * .15, .025, 0); pg.rotation.z = -sd * .04; book.add(pg); } ctr.add(book);
  ctr.add(K.cyl(.035, .04, .06, K.mat('glass', '#1a1a2a'), .8, 1.14, -.1, 10)); ctr.add(K.cyl(.004, .004, .2, K.mat('wood', '#2a1a10'), .82, 1.2, -.1, 4).rotateZ(.4)); G.add(ctr);
  const bell = K.sph(.05, brass, 1.4, 1.14, -1.1, 12); bell.scale.y = .7; G.add(bell); G.add(K.cyl(.06, .06, .01, K.mat('wood', '#3a2212'), 1.4, 1.115, -1.1, 12)); G.add(papers(K, 3, [.4, .2], 1.112, 7).translateX(-.9).translateZ(-1.05));
  // kệ vali phía sau: vali có tay xách, dây đai, góc bọc, thẻ số
  const shM = K.mat('wood', '#5a3a20'); const shelf = new THREE.Group(); shelf.position.set(0, 0, -4.1); for (let l = 0; l < 4; l++) shelf.add(K.box(6.4, .05, .7, shM, 0, .05 + l * .8, 0)); for (let i = 0; i <= 6; i++) shelf.add(K.box(.06, 3.2, .7, shM, -3.2 + i * 1.066, 1.6, 0)); G.add(shelf);
  const r = K.rng(8), vs = [], st = [], hd = [], tags = [[], [], []], cols = ['#8a5a34', '#3e3a34', '#9a6a40', '#2e3a4a', '#7a2e22', '#5a5a3a', '#a08060', '#4a2a1e'];
  for (let l = 0; l < 4; l++) { let x = -3.1; while (x < 2.9) { const w = .45 + r() * .3, h = .3 + r() * .35, d = .2 + r() * .2; if (r() < .85 && l * .8 + .075 + h < 3.1) { const cx = x + w / 2, cy = .075 + l * .8 + h / 2, cz = -4.1 + (r() - .5) * .1, c = cols[(r() * 8) | 0];
    vs.push({ p: [cx, cy, cz], s: [w, h, d], c }); st.push({ p: [cx - w * .28, cy, cz], s: [.035, h + .012, d + .012] }, { p: [cx + w * .28, cy, cz], s: [.035, h + .012, d + .012] });
    hd.push({ p: [cx, cy + h / 2 + .035, cz + d * .2], r: [0, 0, 0] }); tags[(r() * 3) | 0].push({ p: [cx + w * .15, cy + h * .1, cz + d / 2 + .02], r: [0, 0, .15 - r() * .3] }); } x += w + .05; } }
  G.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('cloth', '#ffffff'), vs)); G.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('cloth', '#2a1a10'), st));
  G.add(inst(K, new THREE.TorusGeometry(.06, .012, 6, 12, Math.PI), K.mat('cloth', '#2a1a10'), hd));
  ['47', '112', '305'].forEach((n, i) => G.add(inst(K, new THREE.PlaneGeometry(.09, .13), M.std(K, 'paper', '#ffffff', { map: S.tex(K, 'tag' + n, 64, 96, (g, w, h) => { g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1a14'; g.fillRect(0, 0, w, 14); g.beginPath(); g.arc(w / 2, 7, 4, 0, 7); g.fillStyle = '#e8dcb8'; g.fill(); g.fillStyle = '#1a1410'; g.font = 'bold 30px "DejaVu Sans"'; g.textAlign = 'center'; g.fillText(n, w / 2, 62); g.font = '11px "DejaVu Sans"'; g.fillText('LUGGAGE', w / 2, 84); }) }), tags[i], { cast: false })));
  // biển, đồng hồ tường, bảng giờ tàu
  const sg = plane(K, 2.8, .45, M.glow('#ffffff', { map: T.sign(K, 'lug', 'LEFT LUGGAGE', { bg: '#1a2a1e', fg: '#e8d8a8', glow: false, w: 768, h: 128, font: 'bold 64px "DejaVu Serif"', border: '#b89a58' }) }), 0, 2.9, -2.95); G.add(sg);
  const clk = new THREE.Group(); clk.position.set(-W / 2 + .06, 2.4, -2.4); clk.rotation.y = Math.PI / 2; clk.add(K.cyl(.32, .32, .06, K.mat('wood', '#3a2212'), 0, 0, 0, 32).rotateX(Math.PI / 2));
  clk.add(plane(K, .52, .52, M.std(K, 'paper', '#ffffff', { map: S.tex(K, 'clockface', 128, 128, (g, w, h) => { g.fillStyle = '#efe6cc'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#1a1410'; g.font = 'bold 14px "DejaVu Serif"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; g.fillText(String(k), 64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); } g.lineWidth = 4; g.strokeStyle = '#1a1410'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 22, 64 - 18); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 - 6, 64 - 44); g.stroke(); }) }), 0, 0, .035)); G.add(clk);
  const tt = plane(K, 1.4, 1.0, M.std(K, 'paper', '#ffffff', { map: S.tex(K, 'timetable', 256, 184, (g, w, h) => { g.fillStyle = '#1e2a22'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d8a8'; g.font = 'bold 18px "DejaVu Serif"'; g.textAlign = 'center'; g.fillText('DEPARTURES', w / 2, 24); g.font = '13px "DejaVu Sans Mono"'; g.textAlign = 'left';
    [['06.15', 'ADELAIDE'], ['07.40', 'GLENELG'], ['09.05', 'BRIGHTON'], ['11.30', 'MELBOURNE'], ['14.20', 'PORT PIRIE'], ['17.45', 'HENLEY BCH'], ['21.10', 'OVERLAND']].forEach(([t, d], k) => { g.fillText(t, 14, 52 + k * 18); g.fillText(d, 80, 52 + k * 18); }); g.strokeStyle = '#b89a58'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); }) }), W / 2 - .065, 1.9, -2.6); tt.rotation.y = -Math.PI / 2; G.add(tt);
  G.add(K.box(.04, 1.08, 1.48, K.mat('wood', '#4a301c'), W / 2 - .03, 1.9, -2.6));
  for (const x of [-1.8, 1.8]) G.add(hangingLamp(K, { y: H, len: .8, I: 9, dist: 8, color: '#ffc878', shade: '#3a4a3a', shadow: x < 0 }).translateX(x).translateZ(-2.2));
  G.add(pointL('#ffd8a0', 3.5, 7, [.5, 2.6, 1.2], { decay: 1.6 }));   // ánh đèn sảnh phía sau máy quay soi mặt quầy
  hemi(G, '#b0a080', '#4a3a28', .45); G.add(motes(K, { n: 200, area: [5, 2.5, 3], c: [0, 1.6, -2.4], size: .012, op: .4 }));
  return finish(G, { view: { pos: [1.4, 1.62, 2.9], aim: [-.2, 1.25, -3.2], fov: 46 }, ownLights: true, aper: 7, atmo: atmo({ bg: '#000', envI: .18 }) });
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
  const G = new THREE.Group(), L = 10, Wd = 6, Hr = 3.4; const plank = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#7a5a3a', [6, 1], { n: 14 }) });
  G.add(floorPlane(K, Wd, L, M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#6a4c30', [3, 5]) })).translateY(-(-3)));
  // hai mái nghiêng có khe ván (bên phải) để nắng chiều lọt vào
  const slope = Math.atan2(Hr, Wd / 2), len = Math.hypot(Hr, Wd / 2), gaps = [3, 6, 9];
  for (const sx of [-1, 1]) { const n = 16; for (let i = 0; i < n; i++) { if (sx > 0 && gaps.includes(i)) continue; const b = K.box(.6, .03, L / n - .015, plank, 0, 0, 0); b.position.set(sx * Wd / 4, Hr / 2, -3 - L / 2 + (i + .5) * L / n); b.scale.x = len / .6; b.rotation.z = -sx * slope; G.add(b); } }
  // vì kèo gỗ đẽo tay: vân thô, lệch nhẹ, chốt gỗ
  const beam = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#5a3e26', [1, 1], { n: 3 }) }), rr = K.rng(14);
  for (let i = 0; i < 5; i++) { const z = -3 - L / 2 + .5 + i * 1.8; for (const sx of [-1, 1]) { const b = K.box(.16, len, .16, beam, sx * Wd / 4 - sx * .08, Hr / 2 - .08, z); b.rotation.z = sx * (Math.PI / 2 - slope) + (rr() - .5) * .02; G.add(b); } G.add(K.box(Wd * .62, .16, .16, beam, 0, Hr * .45, z + (rr() - .5) * .04)); for (const sx of [-1, 1]) G.add(K.cyl(.03, .03, .2, K.mat('wood', '#3a2414'), sx * Wd * .29, Hr * .45, z, 6).rotateX(Math.PI / 2)); }
  G.add(K.box(.18, .18, L, beam, 0, Hr - .1, -3));
  const gw = gableWall(K, Wd, Hr, plank); gw.position.set(0, 0, -7.98); G.add(gw);
  // kiện rơm buộc dây + đống rơm rời + rơm vương trên sàn
  const hay = M.std(K, 'cloth', '#b8a070', { map: S.tex(K, 'hay2', 128, 128, (g, w, h) => { g.fillStyle = '#a08850'; g.fillRect(0, 0, w, h); const r = K.rng(5); for (let k = 0; k < 900; k++) { const x = r() * w, y = r() * h, l = 6 + r() * 16, a = (r() - .5) * .8; g.strokeStyle = `rgba(${200 + r() * 50 | 0},${170 + r() * 50 | 0},${90 + r() * 40 | 0},${.4 + r() * .5})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } for (let k = 0; k < 300; k++) { g.fillStyle = 'rgba(60,40,20,.3)'; g.fillRect(r() * w, r() * h, 2, 2); } }) });
  const bales = [[-1.6, -4.2, .2], [-1.65, -5.25, -.1], [-1.6, -4.7, .1, 1], [1.55, -6.6, .4], [1.5, -6.55, .3, 1]].map(([x, z, ry, up]) => ({ p: [x, .23 + (up ? .46 : 0), z], r: [0, ry, 0], s: [1.0, .45, .52] }));
  G.add(inst(K, new THREE.BoxGeometry(1, 1, 1, 3, 2, 2), hay, bales)); G.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('cloth', '#3a2c1c'), bales.flatMap(bb => [-.25, .25].map(dx => ({ p: [bb.p[0] + Math.cos(bb.r[1]) * dx, bb.p[1], bb.p[2] - Math.sin(bb.r[1]) * dx], r: bb.r, s: [.025, .46, .53] })))));
  const pileG = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); { const pp = pileG.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), n = vnoise(x * 3 + 7, z * 3, 2) * .25; pp.setXYZ(i, x * (1 + n), y * (.8 + n), z * (1 + n)); } pileG.computeVertexNormals(); }
  const pile = new THREE.Mesh(pileG, hay); pile.scale.set(1.1, .55, .9); pile.position.set(-.3, 0, -7.0); pile.castShadow = pile.receiveShadow = true; G.add(pile);
  const straw = []; const r2 = K.rng(9); for (let k = 0; k < 500; k++) { const near = r2() < .6, cx = near ? -1.5 : (r2() - .5) * 3, cz = near ? -4.7 : -3 - r2() * 4.8; straw.push({ p: [cx + (r2() - .5) * 1.6, .006, cz + (r2() - .5) * 1.8], r: [0, r2() * 6.3, 0], s: [.6 + r2() * .8, 1, 1] }); }
  G.add(inst(K, new THREE.BoxGeometry(.2, .006, .008), K.mat('cloth', '#c8a860'), straw, { cast: false }));
  // rương nắp vòm đai sắt + thùng gỗ ván + đèn bão đặt trên rương
  const chest = new THREE.Group(); chest.position.set(1.2, 0, -4.6); chest.rotation.y = -.3; const cw = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#6a3e22', [1, 1], { n: 4 }) }); chest.add(K.box(.9, .45, .5, cw, 0, .225, 0));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .9, 16, 1, false, 0, Math.PI), cw); lid.rotation.z = Math.PI / 2; lid.position.y = .45; chest.add(lid); for (const x of [-.3, .3]) { chest.add(K.box(.05, .46, .52, K.mat('metal', '#2a2a2a'), x, .23, 0)); const band = new THREE.Mesh(new THREE.TorusGeometry(.255, .018, 4, 16, Math.PI), K.mat('metal', '#2a2a2a')); band.rotation.y = Math.PI / 2; band.position.set(x, .45, 0); chest.add(band); } chest.add(K.box(.1, .12, .02, K.mat('metal', '#8a6a30'), 0, .4, .26)); G.add(chest);
  const crate = new THREE.Group(); crate.position.set(-.9, 0, -6.2); crate.rotation.y = .5; const cm = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#8a6a44', [1, 1], { n: 5 }) }); crate.add(K.box(.6, .55, .6, cm, 0, .275, 0)); for (const y of [.03, .52]) for (const z of [-.31, .31]) crate.add(K.box(.62, .06, .02, K.mat('wood', '#5a4028'), 0, y, z)); G.add(crate);
  const chair1 = chair(K, { color: '#5a4028' }); chair1.position.set(-1.3, 0, -6.4); chair1.rotation.set(0, .8, 0); G.add(chair1);
  const lant = new THREE.Group(); lant.position.set(1.3, .68, -4.55); lant.add(K.cyl(.07, .08, .03, K.mat('metal', '#3a3a3a'), 0, 0, 0, 10)); lant.add(K.cyl(.055, .055, .16, new THREE.MeshPhysicalMaterial({ color: '#fff0d0', roughness: .1, transmission: .6, transparent: true }), 0, .1, 0, 10)); lant.add(K.cyl(.06, .04, .05, K.mat('metal', '#3a3a3a'), 0, .2, 0, 10)); const lb = bulb(K, '#ffb050', .015, .3); lb.position.y = .09; lant.add(lb); lant.add(pointL('#ffb060', 3.5, 6, [0, .12, 0], { shadow: true, decay: 1.6 })); G.add(lant);
  // tia nắng qua khe ván: dải gradient rõ + vệt sáng trên sàn
  const rayTex = S.tex(K, 'rayGrad', 64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,190,.9)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const beamM = M.glow('#ffe2b0', { op: .3, map: rayTex, side: THREE.DoubleSide, fog: false });
  const spotTex = S.tex(K, 'floorSpot', 64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,220,170,.8)'); gr.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const i of gaps) { const z = -3 - L / 2 + (i + .5) * L / 16; const ray = plane(K, .5, 3.6, beamM, 0, 0, 0); ray.position.set(.4, 1.4, z); ray.rotation.set(0, Math.PI / 2, .62); ray.castShadow = false; G.add(ray);
    const fs = plane(K, 1.4, .5, M.glow('#ffe0b0', { op: .5, map: spotTex, fog: false }), -.75, .012, z, -Math.PI / 2); G.add(fs); }
  // ô cửa nhỏ ở đầu hồi
  const win = windowPane(K, .7, .55, { glow: '#c8d4e0', cols: 2, rows: 1 }); win.position.set(0, 1.55, -7.95); G.add(win);
  addLight(G, spotL('#c8d4ff', 8, 12, [0, 1.6, -8.4], [0, 0, -3], .6, { shadow: false }));
  dirL(G, '#ffd8a0', 4.5, [6, 8, -3], { target: [0, 0, -3], ext: 7 }); hemi(G, '#b0a080', '#4a3a24', 1); G.add(pointL('#ffd8a8', 5, 12, [0, 2.4, -1.2], { decay: 1.2 }), pointL('#ffc890', 4, 10, [0, 2.2, -5.5], { decay: 1.2 }));
  G.add(motes(K, { n: 500, area: [4, 2.6, 7], c: [0, 1.4, -3.5], size: .016, op: .55 }));
  return finish(G, { view: { pos: [-.6, 1.3, .4], aim: [.1, .9, -6], fov: 54 }, ownLights: true, aper: 6, atmo: atmo({ bg: '#000', fog: ['#3a2c1c', 14, 34], envI: .2 }) });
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

const BC017 = { name: 'Phố San Francisco đêm 1969', async build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#070a12', '#2a3242', '#08090c', .2, [.3, .3, 1]));
  const slope = .17, SY = z => -z * slope;   // phố dốc đi lên về phía -z
  const st = new THREE.Mesh(new THREE.PlaneGeometry(10, 80), M.wet(K, '#3a3a3e', T.noise(K, 'asph', '#4a4a4c', 20, [4, 30]), .3)); st.rotation.x = -Math.PI / 2 + Math.atan(slope); st.position.set(0, SY(-30), -30); st.receiveShadow = true; G.add(st);
  // vạch kẻ giữa đường + đường ray cáp treo (cable car)
  const lane = []; for (let i = 0; i < 14; i++) { const z = 6 - i * 5.5; lane.push({ p: [0, SY(z) + .012, z], r: [Math.atan(slope), 0, 0] }); } G.add(inst(K, new THREE.BoxGeometry(.12, .01, 2.4), K.mat('paint', '#c8b060'), lane, { cast: false }));
  for (const rx of [-1.7, -.9, .9, 1.7]) { const rl = K.box(.07, .02, 80, K.mat('metal', '#7a7a80', { rough: .3 }), rx, SY(-30) + .01, -30); rl.rotation.x = Math.atan(slope); G.add(rl); }
  for (const sx of [-1, 1]) { const sw = K.box(2.6, .2, 80, K.mat('stone', '#77736e'), sx * 6.3, SY(-30) + .1, -30); sw.rotation.x = Math.atan(slope); G.add(sw); }
  // dãy nhà Victorian "Painted Ladies": bay window ba mặt, mái đầu hồi dốc, phào chỉ trắng, bậc thềm
  const cols = ['#c0a0c0', '#90bcbc', '#d0b880', '#9a9ac8', '#c89484', '#a0c098'];
  const trim = K.mat('wood', '#c8c0b0'), roofM = K.mat('stone', '#2e2a2c'), brk = [], steps = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) { const z = 6 - i * 6.2, y = SY(z) - 1.2, x = sx * 7.8; const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = -sx * Math.PI / 2;
    const c = cols[(i + (sx > 0 ? 3 : 0)) % 6]; const bm = M.std(K, 'wood', '#ffffff', { map: T.planks(K, c, [1, 6], { n: 16 }) });
    h.add(K.box(6, 8.5, 6, bm, 0, 4.25, -3));
    const rf = gableRoof(K, 6.4, 6, 3.4, roofM, .35); rf.rotation.y = Math.PI / 2; rf.position.set(0, 8.5, -3); h.add(rf);
    const gw = gableWall(K, 6, 3.4, bm); gw.position.set(0, 8.5, .02); h.add(gw);
    const attic = ((i * 3 + (sx > 0 ? 1 : 0)) % 4) === 0; h.add(plane(K, .7, .9, M.glow(attic ? '#ffc070' : '#1a1e26', { tm: !attic }), 0, 9.6, .05)); h.add(K.box(.9, .08, .08, trim, 0, 9.1, .07));
    for (const yy of [2.6, 5.6]) { // bay window 3 mặt
      h.add(K.box(1.6, 2.3, .85, bm, -1.2, yy, .42)); for (const s2 of [-1, 1]) { const side = K.box(.75, 2.3, .06, bm, -1.2 + s2 * 1.0, yy, .3); side.rotation.y = s2 * .75; h.add(side); }
      const lit = ((i * 7 + yy * 3 + (sx > 0 ? 5 : 0)) % 5) < 2; h.add(plane(K, 1.2, 1.5, M.glow(lit ? '#ffbe72' : '#1a1e26', { tm: !lit }), -1.2, yy, .86));
      for (const k of [-.4, .4]) h.add(K.box(.05, 1.6, .05, trim, -1.2 + k, yy, .88)); h.add(K.box(2.5, .14, 1.05, trim, -1.2, yy + 1.22, .38)); h.add(K.box(2.3, .12, .95, trim, -1.2, yy - 1.2, .38));
      if (lit && yy < 4) h.add(pointL('#ffb060', 1.6, 5, [-1.2, yy, 1.6], { decay: 2 })); }
    h.add(K.box(6.4, .35, .7, trim, 0, 8.4, .2)); for (let k = 0; k < 4; k++) brk.push({ p: [x - sx * .35, y + 8.1, z + (-2.4 + k * 1.6)] });
    h.add(door(K, .95, 2.2, '#3a2a22').translateX(1.6).translateY(.9).translateZ(.02)); h.add(K.box(1.3, .1, .6, trim, 1.6, 3.25, .3));
    for (let k = 0; k < 4; k++) steps.push({ p: [x - sx * (.5 + k * .3), y + .8 - k * .22, z + 1.6], r: [0, -sx * Math.PI / 2, 0] });
    G.add(h); }
  G.add(inst(K, new THREE.BoxGeometry(.6, .35, .14), trim, brk)); G.add(inst(K, new THREE.BoxGeometry(1.2, .22, .3), K.mat('stone', '#8a8478'), steps));
  // đèn đường natri cam + trăng sau lưng tạo viền
  for (let i = 0; i < 5; i++) { const z = 4 - i * 11, sx = i % 2 ? 1 : -1; const l = sodiumLamp(K, { h: 6.5, arm: 1.8, I: 42, dist: 24, shadow: i < 2 }); l.position.set(sx * 5.4, SY(z), z); l.rotation.y = sx > 0 ? Math.PI : 0; G.add(l); }
  const c1 = await vehicle(K, o.car || 'PT005', { style: 'mid', color: '#4a3a30' }); c1.position.set(-3.6, SY(-8) + .02, -8); c1.rotation.x = Math.atan(slope); c1.rotation.y = Math.PI; G.add(c1);
  G.add(fogLayers(K, { n: 18, area: [24, 70], y: [2, 11], size: [14, 5], color: '#9a8e7c', op: .3, c: [0, -30], drift: .3 }));
  hemi(G, '#4a5468', '#1a140e', .42); dirL(G, '#8a9ac8', .55, [6, 14, 30], { target: [0, 4, -15], ext: 30, shadow: false });
  return finish(G, { view: { pos: [1.4, 1.7, 10], aim: [-.4, 5.6, -18], fov: 50 }, ownLights: true, times: [0, 3], aper: 4, atmo: atmo({ fog: ['#3e3830', 10, 85], envI: .16 }) });
} };

const BC018 = { name: 'Phố French Quarter 1919', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#070a12', '#2a2e3a', '#08080a', .4, [.3, .35, 1]));
  G.add(floorPlane(K, 9, 80, M.wet(K, '#6a6460', T.cobble(K, '#7a746c', [6, 50], 1), .28)).translateY(-(-25)));
  for (const sx of [-1, 1]) G.add(K.box(2, .18, 80, K.mat('stone', '#6a6660'), sx * 5.5, .09, -25));
  const cols = ['#c09070', '#88a898', '#d0b080', '#b07a70', '#e0c088', '#9090b0'];
  const railGeo = merge([tg(new THREE.BoxGeometry(5.6, .05, .05), 0, 1, 0), tg(new THREE.BoxGeometry(5.6, .05, .05), 0, .1, 0), ...Array.from({ length: 28 }, (_, i) => tg(new THREE.CylinderGeometry(.012, .012, .9, 4), -2.7 + i * .2, .55, 0)), ...Array.from({ length: 14 }, (_, i) => tg(new THREE.TorusGeometry(.08, .01, 4, 10), -2.6 + i * .4, .78, 0))]);
  const rails = [], posts = [], decks = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 4 - i * 6.2, x = sx * 6.5; const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = -sx * Math.PI / 2;
    const c = cols[(i + (sx > 0 ? 2 : 0)) % 6]; const wm = M.std(K, 'stone', '#ffffff', { map: T.plaster(K, c, [2, 2], i) }); const fl = 2 + (i % 2);
    h.add(K.box(6, fl * 3.6, 6, wm, 0, fl * 1.8, -3));
    for (let f = 0; f < fl; f++) for (let k = 0; k < 3; k++) { const lit = ((i * 5 + f * 3 + k + (sx > 0 ? 1 : 0)) % 4) === 0; const wx = -2 + k * 2;
      h.add(plane(K, .95, f === 0 ? 2.6 : 2.3, M.glow(lit ? '#ffb05a' : '#121416', { tm: !lit }), wx, f * 3.6 + (f === 0 ? 1.4 : 1.5), .01)); for (const s2 of [-1, 1]) h.add(K.box(.38, f === 0 ? 2.6 : 2.3, .04, K.mat('wood', '#2a4a3a'), wx + s2 * .68, f * 3.6 + (f === 0 ? 1.4 : 1.5), .03)); }
    for (let f = 1; f < fl; f++) { const y = f * 3.6; decks.push({ p: [x - sx * 1.05, y - .02, z], r: [0, -sx * Math.PI / 2, 0] }); rails.push({ p: [x - sx * 2.1, y, z], r: [0, Math.PI / 2, 0] });
      for (const k of [-2.7, 0, 2.7]) posts.push({ p: [x - sx * 2.1, y / 2 + (f - 1) * 0, z + k], s: [1, y, 1] }); }
    h.add(K.box(6.2, .3, .35, K.mat('stone', '#d8ccb4'), 0, fl * 3.6 + .15, .1)); h.add(K.box(6, (i % 3) * .3 + .4, .2, wm, 0, fl * 3.6 + .5 + (i % 3) * .15, -.1));
    if ((i + (sx > 0 ? 1 : 0)) % 2 === 0) h.add(pointL('#ffa850', 2.2, 6, [0, 1.6, 1.4], { decay: 2 }));
    G.add(h); }
  G.add(inst(K, new THREE.BoxGeometry(6, .1, 2.1), K.mat('wood', '#2a2420'), decks)); G.add(inst(K, railGeo, K.mat('metal', '#141414', { rough: .6 }), rails));
  G.add(inst(K, new THREE.CylinderGeometry(.05, .05, 1, 6), K.mat('metal', '#141414'), posts.map(p => ({ p: [p.p[0], p.s[1] / 2, p.p[2]], s: [1, p.s[1], 1] }))));
  for (let i = 0; i < 6; i++) { const z = 3 - i * 8, sx = i % 2 ? 1 : -1; const l = gasLamp(K, { h: 2.9, I: 22, dist: 15, shadow: i < 2 }); l.position.set(sx * 3.95, .18, z); G.add(l); }
  G.add(fogLayers(K, { n: 14, area: [14, 60], y: [.5, 5], size: [10, 4], color: '#8a8070', op: .2, c: [0, -20] }));
  hemi(G, '#4a5468', '#1a140e', .4); dirL(G, '#8a9ac8', .5, [5, 12, 30], { target: [0, 2, -12], ext: 30, shadow: false });
  return finish(G, { view: { pos: [2.2, 1.6, 9], aim: [-1.2, 2.8, -14], fov: 42 }, ownLights: true, aper: 4, atmo: atmo({ fog: ['#2a2620', 12, 70], envI: .16 }) });
} };

const BC019 = { name: 'Phòng khách nhà gỗ cổ', build(K, o = {}) {
  const G = new THREE.Group(), W = 5.4, D = 5, H = 3.1;
  // tường ván gỗ ghép ngang (nhà gỗ cuối TK19), nửa trên dán giấy hoa văn nhạt
  const plank = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#7a5a3a', [1, 6], { n: 14 }) });
  G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'paper', '#ffffff', { map: T.wallpaper(K, '#7a6248', '#a08460', [5, 3]) }), floor: M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#6a4426', [4, 4], { n: 12 }) }), ceil: plank, z: -1 }));
  for (const [x, z, ry, l] of [[0, -3.47, 0, W], [-W / 2 + .03, -1, Math.PI / 2, D], [W / 2 - .03, -1, -Math.PI / 2, D]]) { const ws = K.box(l, 1.1, .03, plank, x, .55, z); ws.rotation.y = ry; G.add(ws); const rl = K.box(l, .06, .06, K.mat('wood', '#3a2414'), x, 1.12, z); rl.rotation.y = ry; G.add(rl); const cr = K.box(l, .12, .08, K.mat('wood', '#3a2414'), x, H - .06, z); cr.rotation.y = ry; G.add(cr); }
  // xà gỗ trần lộ + cột góc
  G.add(inst(K, new THREE.BoxGeometry(W, .2, .18), K.mat('wood', '#3a2616'), [-.2, -1.6, -3.0].map(z => ({ p: [0, H - .1, z] }))));
  for (const x of [-W / 2 + .1, W / 2 - .1]) G.add(K.box(.18, H, .18, K.mat('wood', '#3a2616'), x, H / 2, -3.4));
  const rug = K.box(3, .01, 2.2, K.mat('cloth', '#7a2a22'), 0, .005, -.8); G.add(rug); G.add(K.box(2.7, .012, 1.9, K.mat('cloth', '#26263a'), 0, .006, -.8));
  // lò sưởi gạch, than hồng
  const fp = new THREE.Group(); fp.position.set(0, 0, -3.3); fp.add(K.box(1.8, 1.2, .35, M.std(K, 'stone', '#ffffff', { map: T.brick(K, '#7a4a38', [3, 3]) }), 0, .6, 0)); fp.add(K.box(.9, .75, .1, M.glow('#120806'), 0, .4, .14));
  fp.add(K.box(.6, .08, .12, M.glow('#ff6a20'), 0, .12, .16)); fp.add(pointL('#ff7a30', 2.4, 4, [0, .35, .6], { decay: 2 }));
  fp.add(K.box(2.1, .08, .48, K.mat('wood', '#4a2a16'), 0, 1.24, .05));
  fp.add(K.box(.7, .9, .04, new THREE.MeshPhysicalMaterial({ color: '#3a3a3e', roughness: .15, metalness: .8 }), 0, 1.85, -.1)); fp.add(K.box(.8, 1, .03, K.mat('metal', '#a8843a'), 0, 1.85, -.12));
  fp.add(K.box(.25, .32, .12, K.mat('wood', '#5a3420'), -.6, 1.44, .05)); fp.add(K.cyl(.08, .08, .01, K.mat('paper', '#e8e0c8'), -.6, 1.48, .115, 16).rotateX(Math.PI / 2));
  for (const x of [.55, .75]) fp.add(K.cyl(.03, .04, .22, K.mat('metal', '#a8843a'), x, 1.39, .05, 8)); G.add(fp);
  // ghế bành lưng cánh (wingback) bọc nhung, chân tiện
  const vel = K.mat('cloth', '#621a20'), leg = K.mat('wood', '#3a2010');
  const arm = (x, z, ry) => { const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry;
    a.add(K.box(.78, .2, .72, vel, 0, .32, 0)); a.add(K.box(.68, .1, .62, K.mat('cloth', '#6e2026'), 0, .46, .03));
    a.add(K.box(.78, .72, .16, vel, 0, .78, -.3)); const top = K.cyl(.09, .09, .78, vel, 0, 1.14, -.3, 12); top.rotation.z = Math.PI / 2; a.add(top);
    for (const sd of [-1, 1]) { a.add(K.box(.12, .24, .64, vel, sd * .39, .55, .02)); const rl = K.cyl(.07, .07, .64, vel, sd * .39, .67, .02, 10); rl.rotation.x = Math.PI / 2; a.add(rl); const wing = K.box(.08, .5, .26, vel, sd * .37, .98, -.2); wing.rotation.y = sd * .2; a.add(wing); }
    for (const [lx, lz] of [[-.32, -.28], [.32, -.28], [-.32, .28], [.32, .28]]) a.add(K.cyl(.03, .018, .22, leg, lx, .11, lz, 8)); G.add(a); };
  arm(-1.35, -1.7, .55); arm(1.15, -1.6, -.6);
  // bàn tròn + đèn dầu kiểu cổ (bình dầu tròn, ống thuỷ tinh phình)
  const rt = new THREE.Group(); rt.position.set(-.05, 0, -1.0); rt.add(K.cyl(.42, .42, .04, K.mat('wood', '#5a3218'), 0, .72, 0, 24)); rt.add(K.cyl(.04, .06, .7, K.mat('wood', '#5a3218'), 0, .35, 0, 8)); rt.add(K.cyl(.22, .26, .04, K.mat('wood', '#5a3218'), 0, .02, 0, 12));
  rt.add(K.box(.55, .005, .55, K.mat('cloth', '#e8e0d0'), 0, .743, 0));
  const brass = K.mat('metal', '#b8903a', { rough: .3 }); rt.add(K.cyl(.07, .09, .03, brass, 0, .76, 0, 16)); const font = K.sph(.08, new THREE.MeshPhysicalMaterial({ color: '#c88a3a', roughness: .2, transmission: .3, transparent: true }), 0, .84, 0, 16); font.scale.y = .8; rt.add(font); rt.add(K.cyl(.04, .05, .05, brass, 0, .91, 0, 12));
  const prof = [[.03, 0], [.045, .03], [.06, .08], [.055, .13], [.03, .18], [.026, .26]].map(([r, y]) => new THREE.Vector2(r, y));
  const chim = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), new THREE.MeshPhysicalMaterial({ color: '#fff0d0', roughness: .05, transmission: .7, transparent: true, opacity: .6, side: THREE.DoubleSide })); chim.position.y = .935; rt.add(chim);
  const fl = bulb(K, '#ffb050', .018, .4); fl.position.y = 1.0; rt.add(fl); rt.add(pointL('#ffa848', 7, 8, [0, 1.02, 0], { shadow: true, decay: 1.5 }));
  rt.add(K.box(.16, .03, .22, K.mat('paper', '#5a2a1a'), .22, .76, .1)); G.add(rt);
  // cửa sổ rèm (ánh trăng xanh lọt vào), khung ảnh chân dung
  const win = windowPane(K, 1, 1.7, { glow: '#5a7090', frame: '#e8e0d0', cols: 2, rows: 3 }); win.position.set(W / 2 - .05, 1.6, -1.0); win.rotation.y = -Math.PI / 2; G.add(win);
  for (const sz of [-1, 1]) { const c = new THREE.Mesh(curtainGeo(.5, 2.4), K.mat('cloth', '#6a4a2a')); c.position.set(W / 2 - .12, 1.5, -1.0 + sz * .8); c.rotation.y = -Math.PI / 2; G.add(c); }
  addLight(G, spotL('#8aa4d0', 6, 9, [W / 2 + 1.5, 2.4, -1.0], [-.6, 0, -1.6], .5, { pen: .5, shadow: true }));
  for (const [x, y, w, h] of [[-1.6, 1.9, .5, .65], [-.95, 2.05, .35, .45], [1.15, 1.95, .55, .4]]) { G.add(K.box(w, h, .03, K.mat('wood', '#8a6a28'), x, y, -3.47)); G.add(plane(K, w * .75, h * .75, K.mat('paper', '#6a5a48'), x, y, -3.45)); }
  hemi(G, '#8a7a68', '#2a1a10', .38);
  return finish(G, { view: { pos: [.5, 1.5, 1.9], aim: [-.1, 1.0, -2.4], fov: 50 }, ownLights: true, aper: 8, atmo: atmo({ bg: '#000', envI: .16 }) });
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


// ================================================================== LÔ 2 · BC021–BC040
// mặt đường nhựa ướt + vỉa hè, dùng cho phố Mỹ
function streetBase(K, G, { w = 10, len = 80, z = -25, walk = 2.4, asphalt = '#2a2a2c', wet = true } = {}) {
  const road = wet ? M.wet(K, asphalt, T.noise(K, 'asph', asphalt, 14, [6, 40]), .22) : M.std(K, 'stone', '#ffffff', { map: T.noise(K, 'asph', asphalt, 14, [6, 40]) });
  G.add(floorPlane(K, w, len, road).translateY(-(z)));
  for (const sx of [-1, 1]) { G.add(K.box(walk, .15, len, K.mat('stone', '#5a5856'), sx * (w / 2 + walk / 2), .075, z)); G.add(K.box(.18, .16, len, K.mat('stone', '#7a7874'), sx * (w / 2 + .09), .08, z)); } }
// khung thang thoát hiểm sắt (fire escape) gộp 1 geometry
function fireEscapeGeo(floors = 3, fh = 3.2) { const gs = []; for (let f = 1; f <= floors; f++) { const y = f * fh; gs.push(tg(new THREE.BoxGeometry(2.4, .05, .9), 0, y, .45)); gs.push(tg(new THREE.BoxGeometry(2.4, .04, .04), 0, y + .9, .9)); for (const x of [-1.2, 0, 1.2]) gs.push(tg(new THREE.BoxGeometry(.04, .9, .04), x, y + .45, .9));
  const st = new THREE.BoxGeometry(.05, .05, Math.hypot(fh, 1.8)); st.rotateX(Math.atan2(fh, 1.8)); gs.push(tg(st, .6, y - fh / 2, .45)); } return merge(gs); }
// vải buồm rách: canvas có lỗ (alphaTest)
function sailTex(K, key, holes = 7) { return S.tex(K, 'sail' + key, 512, 512, (g, w, h) => { const r = K.rng(holes * 13 + key.length); g.fillStyle = '#a89e88'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const x = i * w / 8; g.fillStyle = 'rgba(70,60,45,.25)'; g.fillRect(x - 1, 0, 3, h); g.fillStyle = 'rgba(255,250,235,.08)'; g.fillRect(x + 3, 0, 2, h); } // đường may dọc các khổ vải
  for (const y of [h * .18, h * .36]) for (let x = 12; x < w; x += 26) { g.fillStyle = 'rgba(60,50,35,.5)'; g.fillRect(x, y, 3, 10); } // dây cuốn buồm (reef points)
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${50 + r() * 30 | 0},${45 + r() * 25 | 0},30,${r() * .09})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 40, 3 + r() * 20, r() * 3, 0, 7); g.fill(); } // ố bẩn, nước muối
  g.strokeStyle = 'rgba(60,50,35,.6)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); // viền dây mép buồm
  const blob = (cx, cy, R) => { g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, rr = R * (.55 + r() * .5 + .35 * Math.sin(a * 3 + cx)); g.lineTo(cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * (k % 2 ? .8 : 1)); } g.closePath(); };
  const tears = []; for (let i = 0; i < holes; i++) tears.push([30 + r() * (w - 60), 60 + r() * (h - 120), 10 + r() * 26]);
  for (const [x, y, R] of tears) { blob(x, y, R * 1.35); g.fillStyle = 'rgba(70,58,40,.55)'; g.fill(); } // mép rách sờn sẫm
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (const [x, y, R] of tears) { blob(x, y, R); g.fill(); for (let k = 0; k < 14; k++) { const a = r() * 6.3; g.fillRect(x + Math.cos(a) * R * 1.1, y + Math.sin(a) * R, 2, 6 + r() * 10); } } // sợi tưa
  g.beginPath(); g.moveTo(w, h * .62); for (let k = 0; k <= 16; k++) g.lineTo(w - 8 - r() * 40 - (k % 3 === 0 ? 30 : 0), h * .62 + k * h * .024); g.lineTo(w, h); g.fill(); }); }
function sail(K, key, w, h, holes, billow = .35) { const geo = new THREE.PlaneGeometry(w, h, 28, 22); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w + .5, y = p.getY(i) / h + .5;
    const belly = Math.sin(x * Math.PI) * Math.sin(y * Math.PI * .9 + .2) * billow * w, folds = Math.sin(x * Math.PI * 9 + y * 1.5) * .05 * (1 - y) + Math.sin(y * Math.PI * 6) * .025, sag = (1 - y) * (1 - y) * Math.sin(x * Math.PI) * .25;
    p.setZ(i, belly + folds); p.setY(i, p.getY(i) - sag); } geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: sailTex(K, key, holes), alphaTest: .5, side: THREE.DoubleSide, roughness: .95 }); const mesh = K.mesh(geo, m); mesh.receiveShadow = true; return mesh; }

const BC021 = { name: 'Phố đô thị Mỹ 1930s–1940s đêm mưa', async build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#04050a', '#1a1c24', '#050506', 0)); streetBase(K, G, { w: 10, len: 90, z: -30 });
  const feGeo = fireEscapeGeo(3); const fe = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 6 - i * 13, h = 10 + ((i * 7 + (sx > 0 ? 3 : 0)) % 4) * 2.5, bw = 12.5; const b = building(K, { w: bw, h, d: 10, key: 'us40' + sx + i, base: ['#5a3428', '#4a3a30', '#6a4030', '#3e3430'][(i + (sx > 0 ? 1 : 0)) % 4], brick: true, lit: .28, x: sx * 12.4, z, ry: -sx * Math.PI / 2, seed: 30 + i + (sx > 0 ? 9 : 0), cols: 5, rows: Math.round(h / 3.2) });
    G.add(b); if (i % 2 === 0) fe.push({ p: [sx * 7.35, 0, z + 2], r: [0, -sx * Math.PI / 2, 0] }); }
  G.add(inst(K, feGeo, K.mat('metal', '#161616', { rough: .7 }), fe));
  // biển neon + mái hiên cửa hàng tầng trệt
  const neon = [['HOTEL', '#ff5a4a', -1, 0], ['DINER', '#5ad8ff', 1, -8], ['DRUGS', '#ffd85a', -1, -20], ['BAR', '#ff6ad0', 1, -31]];
  for (const [t, c, sx, z] of neon) { const sg = plane(K, 2.6, .7, M.glow('#ffffff', { tm: false, map: T.sign(K, 'neon' + t, t, { bg: '#0a0a0c', fg: c, font: 'bold 84px "DejaVu Sans"' }) }), 0, 0, 0); sg.position.set(sx * 7.1, 4.6, z); sg.rotation.y = -sx * Math.PI / 2; G.add(sg);
    G.add(pointL(c, 3.5, 9, [sx * 6.6, 4.4, z], {})); const aw = K.box(.06, .06, 4, K.mat('cloth', '#3a2a24'), sx * 6.8, 3.1, z - 3); G.add(aw); const awn = K.box(1.2, .05, 4, K.mat('cloth', ['#6a2a24', '#2a4a3a'][(z | 0) % 2 ? 1 : 0]), sx * 6.75, 3.05, z - 3); awn.rotation.z = sx * .35; G.add(awn); }
  for (let i = 0; i < 5; i++) { const sx = i % 2 ? 1 : -1, l = gasLamp(K, { h: 3.8, color: '#ffd8a8', I: 9, dist: 13, shadow: i === 0 }); l.position.set(sx * 5.4, .15, 4 - i * 11); G.add(l); }
  const car = await vehicle(K, o.car || 'PT011', { style: 'old', color: '#141416' }); car.position.set(-3.4, 0, -5); G.add(car);
  G.add(rainfall(K, { n: 2000, area: [16, 9, 26], c: [0, -.5, -6], speed: 10, op: .2, len: .3 }));
  G.add(fogLayers(K, { n: 12, area: [16, 60], y: [1, 6], size: [10, 4], color: '#4a4a52', op: .18, c: [0, -25] })); hemi(G, '#2a3040', '#0c0a0a', .14);
  return finish(G, { view: { pos: [2.3, 1.65, 10], aim: [-1, 2.6, -14], fov: 42 }, ownLights: true, times: [0, 1.2], aper: 4, atmo: atmo({ fog: ['#121216', 10, 70], envI: .08 }) });
} };

const BC022 = { name: 'Boong tàu buồm giữa biển sương', build(K, o = {}) {
  const G = new THREE.Group(), ship = new THREE.Group(); G.add(skyDome('#7a8286', '#a4aaac', '#6a7276', [.2, .25, -1], '#e8ecea', .0));
  G.add(sea(K, { size: 300, seg: 90, color: '#3c464a', amp: .4, rough: .6, y: -1.6 }));
  const deck = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#8a7458', [4, 30], { n: 8 }) }), hullM = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#4e3e2c', [30, 1], { n: 6 }) });
  const wood = K.mat('wood', '#5a4632'), dark = K.mat('wood', '#2e2218'), rope = K.mat('cloth', '#8a7a5a'), iron = K.mat('metal', '#2a2a2a');
  ship.add(K.box(6.4, .2, 28, deck, 0, -.1, -6));
  for (const sx of [-1, 1]) { const bw = K.box(.18, .9, 28, hullM, sx * 3.2, .35, -6); bw.rotation.y = 0; ship.add(bw); ship.add(K.box(.34, .1, 28, dark, sx * 3.2, .84, -6));
    ship.add(inst(K, new THREE.BoxGeometry(.12, .85, .12), dark, Array.from({ length: 14 }, (_, i) => ({ p: [sx * 3.05, .4, 7 - i * 2] }))));
    // giá chốt dây (pin rail) + chốt gỗ
    ship.add(K.box(.18, .08, 2.6, wood, sx * 3.0, .7, -1)); ship.add(inst(K, new THREE.CylinderGeometry(.02, .025, .3, 6), K.mat('wood', '#8a6a40'), Array.from({ length: 8 }, (_, i) => ({ p: [sx * 3.0, .76, -2.1 + i * .3] }))));
    // tăng-đơ + dây thừng chằng có bậc thang dây (shrouds + ratlines) cho cả hai cột
    for (const [mz, mh] of [[-1, 13], [-11, 12]]) { const top = [0, mh * .84, mz], legs = [-1.6, -.6, .4].map(dz => [sx * 3.25, .85, mz + dz]);
      for (const L of legs) ship.add(wire(K, top, L, .02, '#2a2218'));
      for (let k = 1; k < 14; k++) { const t = k / 15, A = legs[0].map((v, j) => v + (top[j] - v) * t), B = legs[2].map((v, j) => v + (top[j] - v) * t); ship.add(wire(K, A, B, .02, '#3a3022')); } } }
  ship.add(K.box(6.4, .9, .2, hullM, 0, .35, 7.9)); // lan can lái
  ship.add(K.box(1.8, .5, 2.2, dark, 0, .25, -3.2)); ship.add(K.box(2, .08, 2.4, wood, 0, .52, -3.2)); for (let i = 0; i < 6; i++) ship.add(K.box(1.8, .02, .04, K.mat('wood', '#1a140e'), 0, .57, -4.2 + i * .4)); // miệng hầm có song
  ship.add(K.box(2.6, 1.2, 2.4, hullM, 0, .6, 5.6)); ship.add(K.box(2.8, .1, 2.6, dark, 0, 1.25, 5.6)); ship.add(door(K, .7, 1.0, '#3a2a1c').translateY(.0).translateZ(4.39)); // ca-bin lái
  const wheel = new THREE.Group(); wheel.position.set(0, 1.2, 3.9); wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.42, .035, 6, 20), dark)); for (let i = 0; i < 8; i++) { const sp = K.box(.03, 1.05, .03, dark, 0, 0, 0); sp.rotation.z = i * Math.PI / 8; wheel.add(sp); } wheel.add(K.box(.1, 1.2, .1, wood, 0, -.6, -.1)); ship.add(wheel);
  // hai cột buồm (brigantine: cột mũi buồm vuông, cột lái) + trục ngang + buồm rách
  for (const [z, h, k] of [[-1, 13, 'a'], [-11, 12, 'b']]) { ship.add(K.cyl(.14, .2, h, wood, 0, h / 2, z, 10)); ship.add(K.box(.9, .08, .9, dark, 0, h * .84 - .1, z)); ship.add(K.cyl(.08, .1, 3, wood, 0, h + 1.2, z, 8));
    for (const [y, w] of [[h * .38, 6.6], [h * .62, 5.4], [h * .84, 4.2]]) { const yd = K.cyl(.07, .05, w, wood, 0, y, z, 6); yd.rotation.z = Math.PI / 2; ship.add(yd); for (const sx of [-1, 1]) ship.add(wire(K, [sx * w / 2, y, z], [0, y + 1.6, z], .02, '#2a2218')); }
    if (k === 'b') { const s1 = sail(K, k + '1', 6, h * .22, 3, .2); s1.position.set(0, h * .38 - h * .11 - .05, z - .1); ship.add(s1); } else { const fu = K.cyl(.22, .22, 6.2, K.mat('cloth', '#9a9080'), 0, h * .38 - .2, z + .05, 10); fu.rotation.z = Math.PI / 2; fu.scale.set(1, 1, .8); ship.add(fu); for (let q = 0; q < 7; q++) { const g2 = new THREE.Mesh(new THREE.TorusGeometry(.23, .02, 4, 10), rope); g2.rotation.y = Math.PI / 2; g2.position.set(-2.7 + q * .9, h * .38 - .2, z + .05); ship.add(g2); } } const s2 = sail(K, k + '2', 5, h * .2, k === 'a' ? 3 : 6, .16); s2.position.set(0, h * .62 - h * .1 - .05, z - .1); ship.add(s2);
    // dải vải rách thõng xuống bay phần phật
    for (let j = 0; j < (k === 'b' ? 3 : 0); j++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(.14, .6 + j * .25, 1, 6), new THREE.MeshStandardMaterial({ color: '#8a8070', side: THREE.DoubleSide, roughness: .95 })); st.position.set(1.5 + j * .5, h * .38 - h * .22 - .35 - j * .12, z - .05); st.userData.flap = j; ship.add(st); } }
  ship.add(wire(K, [0, 12.6, -1], [0, 11.6, -11], .4, '#2a2218')); ship.add(wire(K, [0, 11.6, -11], [0, 1.2, -21], .3, '#2a2218')); ship.add(wire(K, [0, 10.9, -11], [0, .9, -19.5], .2, '#2a2218'));
  // đồ trên boong: cuộn dây, thùng rượu, hòm, xô, xuồng úp
  for (const [x, z] of [[1.8, -4], [-2.4, 1.2], [2.3, -12]]) for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.3 - k * .06, .045, 6, 16), rope); c.rotation.x = -Math.PI / 2; c.position.set(x, .045 + k * .07, z); ship.add(c); }
  const barrel = new THREE.LatheGeometry([[.25, 0], [.31, .2], [.33, .4], [.31, .6], [.25, .8]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
  ship.add(inst(K, barrel, K.mat('wood', '#6a5034'), [[-2.2, -6], [-2.2, -6.7], [-1.6, -6.35], [-2.25, -7.4]].map(([x, z]) => ({ p: [x, 0, z] }))));
  ship.add(inst(K, new THREE.TorusGeometry(.32, .015, 4, 16), iron, [[-2.2, -6], [-2.2, -6.7], [-1.6, -6.35], [-2.25, -7.4]].flatMap(([x, z]) => [.15, .65].map(y => ({ p: [x, y, z], r: [Math.PI / 2, 0, 0] })))));
  ship.add(K.box(.9, .55, .6, hullM, 2.1, .275, 1.6)); ship.add(K.cyl(.14, .12, .25, K.mat('wood', '#5a4632'), 1.4, .125, 1.0, 10));
  const boat = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 3.2, 12, 1, false, Math.PI / 2, Math.PI), hullM); boat.rotation.set(Math.PI / 2, 0, 0); boat.scale.set(1, 1, .55); boat.position.set(1.3, .33, -8); boat.rotation.z = Math.PI; ship.add(boat);
  G.add(ship); G.add(fogLayers(K, { n: 26, area: [70, 70], y: [0, 8], size: [20, 7], color: '#b0b6b8', op: .34, c: [0, -12] }));
  // tia sáng mặt trời xuyên sương (dải gradient)
  const rayT = S.tex(K, 'sunray', 64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,250,235,.7)'); gr.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, '#000'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  for (let i = 0; i < 5; i++) { const ry = plane(K, 3 + i, 40, M.glow('#fff8e8', { op: .12, map: rayT, side: THREE.DoubleSide, fog: false }), -8 + i * 5, 10, -45, 0, 0); ry.rotation.z = -.35 + i * .06; G.add(ry); }
  return finish(G, { view: { pos: [2.7, 2.3, 7.4], aim: [-1.6, 5.6, -9], fov: 62 }, env: 'fog', times: [0, 2.5], aper: 4,
    light: { sun: '#e8e4d8', sunI: .9, sunDir: [-3, 8, -10], fill: .7, sky: '#b0b6b8', ground: '#5a5448', rim: '#fff4e0', rimI: .6, rimDir: [-2, 6, -12], shadowExtent: 18 }, atmo: atmo({ bg: '#9aa0a2', fog: ['#9aa0a2', 6, 38], envI: .3 }),
    extra: t => { ship.rotation.z = Math.sin(t * .7) * .035; ship.rotation.x = Math.sin(t * .5 + 1) * .02; ship.position.y = Math.sin(t * .9) * .08; ship.traverse(m => { if (m.userData.flap != null) m.rotation.y = Math.sin(t * 3 + m.userData.flap) * .5; }); } });
} };

const BC023 = { name: 'Khoang thuyền trưởng tàu buồm', build(K, o = {}) {
  const G = new THREE.Group(), W = 4.4, D = 4.2, H = 2.1; const pl = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#7a5a3a', [3, 1], { n: 12 }) });
  G.add(room(K, { w: W, d: D, h: H, wall: pl, floor: M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#4a3624', [2, 3]) }), ceil: K.mat('wood', '#3a2a1c') }));
  for (let i = 0; i < 5; i++) G.add(K.box(W, .12, .14, K.mat('wood', '#2e2014'), 0, H - .06, -D / 2 + .4 + i * .9)); // xà trần
  // cửa sổ lái (đuôi tàu) ánh sáng xám
  for (const x of [-1.1, 0, 1.1]) { const w = windowPane(K, .7, .5, { glow: '#9aa8b0', cols: 3, rows: 2 }); w.position.set(x, 1.35, -D / 2 + .02); G.add(w); }
  addLight(G, spotL('#b8c4cc', 7, 8, [0, 1.5, -D / 2 - .6], [0, 0, .6], .9, { shadow: true }));
  // bàn hải đồ + hải đồ + thước, la bàn
  const tb = table(K, { w: 1.5, d: .9, h: .78, color: '#3e2c1c' }); tb.position.set(.3, 0, -.6); G.add(tb);
  const chart = plane(K, 1.1, .75, new THREE.MeshStandardMaterial({ map: S.tex(K, 'chart', 256, 180, (g, w, h) => { g.fillStyle = '#cdbf98'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,50,30,.5)'; for (let i = 0; i < w; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 22) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.strokeStyle = '#5a4a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 150); for (let k = 0; k < 12; k++) g.lineTo(30 + k * 18, 150 - Math.sin(k) * 20 - k * 8); g.stroke(); g.fillStyle = 'rgba(80,70,50,.35)'; g.beginPath(); g.arc(200, 50, 30, 0, 6.3); g.fill(); }), roughness: .9 }), .3, .785, -.6, -Math.PI / 2); chart.rotation.z = .08; G.add(chart);
  G.add(K.box(.5, .015, .04, K.mat('wood', '#8a6a3a'), .45, .79, -.45).rotateY(.4)); G.add(K.cyl(.08, .09, .05, K.mat('metal', '#9a7a3a'), -.2, .81, -.8, 14));
  const ch = chair(K, { color: '#3a2a1a' }); ch.position.set(.4, 0, .15); ch.rotation.y = Math.PI + .2; G.add(ch);
  // giường tầng hai tầng gắn vách trái (gỗ sồi sáng, thành chắn, thang, rèm), đèn vách riêng
  const oak = K.mat('wood', '#8a6440'), oakD = K.mat('wood', '#5a3e24'), bk = new THREE.Group(); bk.position.set(-W / 2 + .45, 0, -.35);
  for (const y of [.35, 1.25]) { bk.add(K.box(.86, .1, 1.95, oakD, 0, y, 0)); bk.add(K.box(.76, .12, 1.85, K.mat('cloth', '#c8bca0'), -.02, y + .11, 0)); bk.add(K.box(.78, .06, 1.1, K.mat('cloth', '#6a3a30'), -.02, y + .2, .35)); bk.add(K.box(.5, .1, .3, K.mat('cloth', '#e0d8c4'), -.04, y + .22, -.7));
    bk.add(K.box(.05, .22, 1.95, oak, .42, y + .16, 0)); for (let k = 0; k < 6; k++) bk.add(K.box(.04, .05, .02, oakD, .43, y + .12, -.8 + k * .32)); }
  for (const z of [-.97, .97]) bk.add(K.box(.08, 1.85, .08, oak, .41, .925, z)); bk.add(K.box(.86, 1.85, .04, oakD, 0, .925, -.99)); bk.add(K.box(.86, 1.85, .04, oakD, 0, .925, .99));
  for (const z of [.55, .8]) bk.add(K.box(.03, 1.3, .03, oak, .47, .65, z)); for (let k = 0; k < 4; k++) bk.add(K.box(.03, .03, .28, oak, .47, .25 + k * .3, .675));
  const cur = new THREE.Mesh(curtainGeo(.55, 1.0), K.mat('cloth', '#5a6a5a')); cur.position.set(.46, 1.75, -.55); cur.rotation.y = Math.PI / 2; bk.add(cur); G.add(bk);
  const wl = new THREE.Group(); wl.position.set(-W / 2 + .06, 1.65, .75); wl.add(K.box(.04, .2, .12, K.mat('metal', '#8a6a30'), 0, 0, 0)); const wb = K.cyl(.05, .06, .14, new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 1.4 }), .1, .02, 0, 10); wl.add(wb); wl.add(pointL('#ffb060', 3.2, 4, [.25, 0, 0], { decay: 1.8, shadow: true })); G.add(wl);
  G.add(K.box(.9, .45, .5, K.mat('wood', '#4a3020'), 1.6, .225, 1.3)); G.add(K.box(.92, .04, .52, K.mat('metal', '#3a3a38'), 1.6, .3, 1.3));
  G.add(K.cyl(.11, .11, .03, K.mat('metal', '#a8843a'), 1.9, 1.5, -D / 2 + .03, 16).rotateX(Math.PI / 2)); // phong vũ biểu
  // đèn dầu treo đung đưa
  const lp = new THREE.Group(); lp.position.set(.3, H - .12, -.4); lp.add(K.cyl(.004, .004, .45, M.glow('#111'), 0, -.22, 0, 4)); const lb = new THREE.Group(); lb.position.y = -.5; lb.add(K.cyl(.07, .09, .2, new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 1.2, transparent: true, opacity: .85 }), 0, 0, 0, 10)); lb.add(K.cyl(.1, .1, .03, K.mat('metal', '#3a3020'), 0, .11, 0, 10)); lb.add(K.cyl(.1, .1, .03, K.mat('metal', '#3a3020'), 0, -.11, 0, 10)); lp.add(lb);
  const ll = pointL('#ffb860', 6, 7, [0, -.5, 0], { shadow: true }); lp.add(ll); G.add(lp);
  hemi(G, '#8a8070', '#3a2a1a', .42); G.add(motes(K, { n: 160, area: [3, 1.5, 3], c: [0, 1.2, -.3], size: .01, op: .4 }));
  return finish(G, { view: { pos: [1.55, 1.5, 1.8], aim: [-.7, .9, -1.0], fov: 54 }, ownLights: true, times: [0, 1.6], aper: 7, atmo: atmo({ bg: '#000', envI: .18 }),
    extra: t => { lp.rotation.z = Math.sin(t * 1.3) * .16; lp.rotation.x = Math.sin(t * .9) * .06; } });
} };

const BC024 = { name: 'Đảo Eilean Mòr và hải đăng Flannan', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#4a5460', '#8a9298', '#3a4248', [-.4, .15, -1], '#c8ccd0', 0));
  G.add(sea(K, { size: 400, seg: 120, color: '#24303a', amp: .7, rough: .5, y: 0, c: [0, -40] }));
  // đảo: vách đá dốc phân tầng (strata), nứt dọc, đỉnh phẳng cỏ
  const isl = (x, z) => { const dx = x / 62, dz = (z + 70) / 36, a = Math.atan2(dz, dx); const d = Math.hypot(dx, dz) * (1 + (fbm2(Math.cos(a) * 2 + 5, Math.sin(a) * 2, 2) - .5) * .35); const top = 30 + fbm2(x * .05, z * .05, 5) * 5;
    if (d < .6) return top - d * 10; const cl = top - 6 - (d - .6) * 140 + fbm2(x * .3, z * .3, 6) * 3; const tier = Math.round(cl / 3.2) * 3.2; return Math.max(-6, cl * .55 + tier * .45 + vnoise(x * 1.4, z * 1.4, 3) * .6); };
  G.add(terrain(K, { size: 200, sz: 130, seg: 230, cz: -70, h: isl, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x * .2, z * .2, 4) * .05; if (y > 22) return [.2 + n, .27 + n, .12];
    if (y < 1.5) return [.06, .06, .065]; const band = Math.sin(y * 1.9 + vnoise(x * .1, z * .1, 2) * 3) * .035, crack = vnoise(x * 2.3 + z * 1.7, y * .15, 11) < .18 ? -.07 : 0, lich = vnoise(x * .5, y * .5, 13) > .72 ? .05 : 0, guano = y > 8 && vnoise(x * .8, y * .9, 5) > .8 ? .1 : 0;
    const v = .15 + band + crack + n + guano; return [v + lich * .6, v + lich * .8, v - .01]; } }));
  G.add(rocks(K, scatter(60, 16, r => { const a = r() * 6.28, rr = .62 + r() * .2, x = Math.cos(a) * 62 * rr, z = -70 + Math.sin(a) * 36 * rr, y = isl(x, z); return y > 2 && y < 16 ? [x, y - .9, z, .8 + r() * 1.4, .6] : null; }), '#6a6a66'));
  // ngọn hải đăng (1899) + nhà giữ đèn + tường bao
  const lh = new THREE.Group(); lh.position.set(8, isl(8, -76) - .2, -76); lh.scale.setScalar(1.3); const white = K.mat('stone', '#e8e6e0'), blk = K.mat('metal', '#1e1e20');
  lh.add(K.cyl(1.3, 1.6, 14, white, 0, 7, 0, 20)); lh.add(K.cyl(1.9, 1.7, .25, white, 0, 13.95, 0, 20)); lh.add(K.cyl(1.85, 1.85, .08, blk, 0, 14.12, 0, 20));
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.82, .03, 4, 32), blk); rail.rotation.x = Math.PI / 2; rail.position.y = 14.9; lh.add(rail); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; lh.add(K.box(.03, .8, .03, blk, Math.cos(a) * 1.82, 14.5, Math.sin(a) * 1.82)); }
  lh.add(K.cyl(1.0, 1.0, 1.8, new THREE.MeshStandardMaterial({ color: '#4a5258', roughness: .1, metalness: .5 }), 0, 15.1, 0, 16)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; lh.add(K.box(.05, 1.8, .05, blk, Math.cos(a) * 1.01, 15.1, Math.sin(a) * 1.01)); }
  lh.add(K.cyl(.12, 1.15, .9, blk, 0, 16.45, 0, 16)); lh.add(K.sph(.18, blk, 0, 17, 0, 8)); lh.add(K.cyl(.02, .02, .8, blk, 0, 17.5, 0, 4));
  for (const y of [4, 7.5, 11]) lh.add(plane(K, .35, .6, M.glow('#202428'), 0, y, 1.49 - y * .018)); lh.add(door(K, .8, 1.7, '#2a2a2a').translateZ(1.6));
  const hs = K.mat('stone', '#bcb8ae'); lh.add(K.box(9, 3.2, 5, hs, -6, 1.6, 0)); const rf = gableRoof(K, 9, 5, 1.4, K.mat('stone', '#3e3e40')); rf.position.set(-6, 3.2, 0); lh.add(rf);
  for (const x of [-9.8, -2.2]) lh.add(K.box(.6, 1.2, .6, hs, x, 4.6, 0)); for (const x of [-9, -7, -5, -3]) { lh.add(plane(K, .6, .8, M.glow('#2a3036'), x, 1.8, 2.51)); lh.add(K.box(.75, .08, .1, white, x, 1.35, 2.55)); }
  const wl = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; wl.push({ p: [-3 + Math.cos(a) * 9, .45, Math.sin(a) * 5.2], r: [0, -a, 0] }); } lh.add(inst(K, new THREE.BoxGeometry(.3, .9, 2.3), hs, wl)); G.add(lh);
  // bến đổ bộ phía tây: bậc đá lên vách, lan can sắt, cột cẩu (nhìn rõ từ máy quay)
  const land = new THREE.Group(); land.position.set(-27, 0, -40); land.rotation.y = .35; const con = K.mat('stone', '#9a968c');
  land.add(K.box(6, 1.2, 4, con, 0, .4, 2)); for (let i = 0; i < 30; i++) land.add(K.box(1.8, .35, .8, con, -1 + i * .05, .9 + i * .38, -i * .62));
  const rl = []; for (let i = 0; i < 30; i += 2) rl.push({ p: [-.1 + i * .05, 1.6 + i * .38, -i * .62] }); land.add(inst(K, new THREE.BoxGeometry(.05, 1.1, .05), blk, rl)); land.add(wire(K, [-.1, 2.1, 0], [1.4, 13.5, -18], 0, '#1a1a1a'));
  land.add(K.box(.3, 7, .3, K.mat('metal', '#5a3a2a'), 2.2, 4.4, 1.5)); const jib = K.box(.2, .2, 4.5, K.mat('metal', '#5a3a2a'), 2.2, 7.6, 3.2); jib.rotation.x = .35; land.add(jib); land.add(wire(K, [2.2, 8.4, 5.3], [2.2, 2, 5.4], 0, '#1a1a1a')); G.add(land);
  G.add(rocks(K, scatter(50, 6, r => { const a = r() * 6.28, x = Math.cos(a) * 48, z = -70 + Math.sin(a) * 29; return [x, -.3, z, 1.5 + r() * 3, .5]; }), '#2a2a2a'));
  // sóng vỡ bọt trắng quanh chân đảo (động)
  const foamT = S.tex(K, 'foam', 256, 64, (g, w, h) => { const r = K.rng(3); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(240,244,246,${r() * .5})`; g.beginPath(); g.ellipse(r() * w, h * .5 + (r() - .5) * h * .7 * r(), 2 + r() * 10, 1 + r() * 4, 0, 0, 7); g.fill(); } });
  const foams = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.28, x = Math.cos(a) * 57, z = -70 + Math.sin(a) * 33.5; const f = plane(K, 15, 5, M.glow('#ffffff', { op: .8, map: foamT, side: THREE.DoubleSide }), x, .35, z, -Math.PI / 2 + .25, 0); f.rotation.order = 'YXZ'; f.rotation.y = -a + Math.PI / 2; f.userData.ph = i; foams.push(f); G.add(f); }
  // hải âu lượn
  const gull = new THREE.BufferGeometry(); gull.setAttribute('position', new THREE.Float32BufferAttribute([-.9, .15, 0, 0, 0, 0, 0, 0, .2, .9, .15, 0, 0, 0, 0, 0, 0, .2], 3)); const gm = new THREE.MeshBasicMaterial({ color: '#e8eaea', side: THREE.DoubleSide }); const gulls = [];
  for (let i = 0; i < 9; i++) { const gg = new THREE.Mesh(gull, gm); gg.userData.ph = i * .7; gulls.push(gg); G.add(gg); }
  G.add(fogLayers(K, { n: 14, area: [160, 60], y: [1, 10], size: [40, 6], color: '#9aa0a4', op: .22, c: [0, -10], drift: .6 }));
  return finish(G, { view: { pos: [-34, 4, 60], aim: [-6, 13, -70], fov: 36 }, env: 'fog', times: [0, 3], aper: 2,
    light: { sun: '#e0e2e4', sunI: 1.3, sunDir: [-12, 9, 8], fill: .45, sky: '#9aa2a8', ground: '#2a2e30', rim: '#c8d0d8', rimI: .6, rimDir: [10, 6, -10], shadowExtent: 70, sunTarget: [0, 20, -70] }, atmo: atmo({ bg: '#7a8288', fog: ['#7a8288', 50, 340], envI: .2 }),
    extra: t => { for (const f of foams) { f.material.opacity = .45 + .4 * Math.max(0, Math.sin(t * 1.3 + f.userData.ph * 1.7)); f.scale.y = .8 + .4 * Math.sin(t * 1.3 + f.userData.ph); }
      for (const gg of gulls) { const a = t * .35 + gg.userData.ph; gg.position.set(-10 + Math.cos(a) * (18 + gg.userData.ph * 3), 34 + Math.sin(a * 2) * 3 + gg.userData.ph, -55 + Math.sin(a) * 14); gg.rotation.set(0, -a, Math.sin(t * 6 + gg.userData.ph) * .4); } } });
} };

const BC025 = { name: 'Phòng trực hải đăng (bếp – phòng ăn)', build(K, o = {}) {
  const G = new THREE.Group(), W = 5, D = 4.6, H = 2.7; const stone = M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#c8c2b2', [2, 1], 14) });
  G.add(room(K, { w: W, d: D, h: H, wall: stone, floor: M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#7a7266', '#6a645a', [4, 4], '#3a3630') }), ceil: K.mat('wood', '#5a4632') }));
  for (let i = 0; i < 5; i++) G.add(K.box(W, .14, .16, K.mat('wood', '#4a3622'), 0, H - .07, -D / 2 + .5 + i * .9));
  G.add(K.box(W, .3, .04, K.mat('wood', '#5a4632'), 0, .15, -D / 2 + .02));
  // bếp lò gang (range) có cửa lò, mặt bếp, ấm nước, ống khói gấp khúc vào tường
  const st = new THREE.Group(); st.position.set(-1.5, 0, -D / 2 + .42); const iron = K.mat('metal', '#26262a', { rough: .55 }), brass = K.mat('metal', '#a8843a', { rough: .35 });
  st.add(K.box(1.2, .78, .62, iron, 0, .45, 0)); st.add(K.box(1.26, .05, .68, iron, 0, .86, 0)); for (const x of [-.35, .3]) st.add(K.cyl(.12, .12, .015, K.mat('metal', '#3a3a3e'), x, .89, .05, 16));
  for (const x of [-.32, .3]) { st.add(K.box(.42, .4, .02, K.mat('metal', '#1a1a1c'), x, .45, .32)); st.add(K.box(.12, .03, .03, brass, x, .6, .34)); } st.add(K.box(1.2, .06, .03, brass, 0, .76, .33));
  for (const x of [-.5, .5]) st.add(K.box(.06, .08, .06, iron, x, .04, .25)); st.add(plane(K, .22, .08, M.glow('#ff7a30', { tm: false }), -.32, .3, .335)); st.add(pointL('#ff8a40', 2, 3.5, [-.3, .35, .6], { decay: 2 }));
  st.add(K.cyl(.08, .08, 1.0, iron, .35, 1.4, -.1, 8)); const el = K.cyl(.08, .08, .45, iron, .35, 1.95, -.3, 8); el.rotation.x = Math.PI / 2; st.add(el);
  const ket = new THREE.Mesh(new THREE.LatheGeometry([[.0, 0], [.13, .01], [.15, .08], [.12, .16], [.04, .2], [.03, .23]].map(([x, y]) => new THREE.Vector2(x, y)), 16), K.mat('metal', '#5a5a5a', { rough: .3 })); ket.position.set(-.35, .9, .05); st.add(ket);
  G.add(st);
  // kệ chén trên tường
  G.add(K.box(1.3, .04, .22, K.mat('wood', '#5a4026'), -1.4, 1.7, -D / 2 + .12)); for (let i = 0; i < 5; i++) G.add(K.cyl(.09, .09, .02, K.mat('plastic', '#e8e4d8'), -1.9 + i * .25, 1.82, -D / 2 + .08, 14).rotateX(Math.PI / 2 - .2));
  // bàn ăn còn bày dở + ghế, một ghế đổ ngửa
  const tb = table(K, { w: 1.6, d: .9, color: '#6a5036' }); tb.position.set(.3, 0, -.2); G.add(tb);
  for (const [x, z, ry] of [[-.3, .45, Math.PI], [.9, .45, Math.PI], [.8, -.85, 0]]) { const c = chair(K, { color: '#5a4026' }); c.position.set(x, 0, z); c.rotation.y = ry; G.add(c); }
  const fc = chair(K, { color: '#5a4026' }); fc.rotation.set(-Math.PI / 2, 0, .4); fc.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(fc); fc.position.set(-.85, -bb.min.y, -1.0); G.add(fc);
  for (const [x, z] of [[0, -.3], [.6, -.1]]) G.add(K.cyl(.11, .1, .02, K.mat('plastic', '#e0dccc'), x, .775, z, 14)); G.add(K.cyl(.05, .04, .12, K.mat('metal', '#8a8a8a'), .3, .82, -.45, 10)); G.add(K.box(.22, .06, .14, K.mat('wood', '#8a6a40'), .75, .8, -.4));
  // móc áo trên tường sau: hai móc trống, một áo dầu vàng còn treo
  const hk = new THREE.Group(); hk.position.set(1.35, 1.75, -D / 2 + .04); hk.add(K.box(1.1, .1, .04, K.mat('wood', '#4a3422'), 0, 0, 0)); for (const x of [-.4, 0, .4]) { hk.add(K.cyl(.014, .014, .1, brass, x, -.02, .06, 6).rotateX(Math.PI / 2)); hk.add(K.sph(.022, brass, x, -.02, .11, 8)); }
  const coat = new THREE.Group(); coat.position.set(.4, -.08, .14); coat.add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .3, 1.05, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#c8a030', roughness: .45, side: THREE.DoubleSide })).translateY(-.55)); const sh = K.sph(.17, K.mat('cloth', '#c09028'), 0, -.06, 0, 12); sh.scale.set(1.25, .45, .7); coat.add(sh);
  hk.add(coat); G.add(hk);
  // cầu thang xoắn đá có trụ giữa, bậc hình nêm, tường cong ôm, lỗ lên trần
  const stair = new THREE.Group(); stair.position.set(1.65, 0, -1.25); const sm = M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#9a948a', [1, 1], 3) });
  stair.add(K.cyl(.16, .16, H, sm, 0, H / 2, 0, 12)); const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(.85, -.12); wedge.lineTo(.85, .32); wedge.closePath(); const wg = new THREE.ExtrudeGeometry(wedge, { depth: .18, bevelEnabled: false }); wg.rotateX(-Math.PI / 2);
  for (let i = 0; i < 10; i++) { const s2 = new THREE.Mesh(wg, sm); s2.castShadow = s2.receiveShadow = true; s2.position.y = i * .26; s2.rotation.y = -i * .55 + 1.2; stair.add(s2); }
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, H, 20, 1, true, Math.PI * .1, Math.PI * 1.1), new THREE.MeshStandardMaterial({ map: stone.map, color: '#d8d2c2', side: THREE.DoubleSide, roughness: .9 })); cw.position.y = H / 2; stair.add(cw);
  stair.add(K.box(1.9, .02, 1.9, K.mat('dark', '#0a0a0a'), 0, H - .005, 0)); G.add(stair);
  // cửa sổ sâu (ánh xám), đèn dầu bàn, fill
  const win = windowPane(K, .8, 1.0, { glow: '#b8c4cc', cols: 2, rows: 3 }); win.position.set(.2, 1.5, -D / 2 + .02); G.add(win); addLight(G, spotL('#c8d4dc', 10, 9, [.2, 1.6, -D / 2 - .5], [.4, 0, .6], .8, { shadow: true }));
  const lamp = new THREE.Group(); lamp.position.set(.7, .78, 0); lamp.add(K.cyl(.06, .07, .08, brass, 0, .04, 0, 10)); lamp.add(K.cyl(.035, .05, .16, new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb050', emissiveIntensity: .9, transparent: true, opacity: .8 }), 0, .16, 0, 10)); lamp.add(pointL('#ffb860', 4, 6, [0, .2, 0], { shadow: true })); G.add(lamp);
  hemi(G, '#9aa0a6', '#3a3028', .55); G.add(pointL('#d8dce0', 2.5, 8, [-.5, 2.3, 1.2], { decay: 1.4 }));
  return finish(G, { view: { pos: [-1.6, 1.55, 2.0], aim: [.6, 1.0, -1.4], fov: 52 }, ownLights: true, aper: 7, atmo: atmo({ bg: '#000', envI: .18 }) });
} };

const BC026 = { name: 'Khe đường sắt Cleveland 1930s', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#7a7c7a', '#a8a49a', '#5a5852', [.3, .25, -1], '#e8dcc0', .0));
  const cut = (x, z) => { const d = Math.abs(x); return d < 4 ? 0 : Math.min(9, (d - 4) * .9) + fbm2(x * .1, z * .1, 4) * 1.5 * Math.min(1, (d - 4) / 3); };
  G.add(terrain(K, { size: 90, seg: 140, cz: -30, h: cut, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x * .3, z * .3, 2) * .03, p = fbm2(x * .08, z * .08, 9); if (y < .2) return [.08 + n, .07 + n, .06]; const mud = Math.max(0, Math.min(1, p * 1.6 + .3)); return [.11 + n - mud * .04, .1 + n - mud * .03 + (1 - mud) * .02, .06 + n - mud * .02]; } }));
  // đá dăm + tà vẹt + ray (2 đường)
  for (const tx of [-1.6, 1.6]) { G.add(K.box(2.6, .2, 90, K.mat('stone', '#4a4640'), tx, .1, -30)); G.add(inst(K, new THREE.BoxGeometry(2.4, .12, .22), K.mat('wood', '#2e241c'), Array.from({ length: 150 }, (_, i) => ({ p: [tx, .24, 14 - i * .6] }))));
    for (const rx of [-.72, .72]) G.add(K.box(.07, .14, 90, K.mat('metal', '#5a4a3e', { rough: .5 }), tx + rx, .37, -30)); }
  // cột điện báo gỗ dọc tuyến
  const poles = []; for (let i = 0; i < 9; i++) poles.push({ p: [-3.6, 3.5, 10 - i * 10] }); G.add(inst(K, new THREE.CylinderGeometry(.1, .13, 7, 7), K.mat('wood', '#3a2e24'), poles)); G.add(inst(K, new THREE.BoxGeometry(1.4, .1, .1), K.mat('wood', '#3a2e24'), poles.map(p => ({ p: [p.p[0], 6.6, p.p[2]] }))));
  for (let i = 0; i < 8; i++) G.add(wire(K, [-3.6, 6.65, 10 - i * 10], [-3.6, 6.65, 0 - i * 10], .35, '#1a1a1a'));
  // bụi rậm + cỏ dại trên sườn
  G.add(bushes(K, scatter(160, 4, r => { const sx = r() < .5 ? -1 : 1, x = sx * (4.5 + r() * 10), z = 10 - r() * 70; return [x, cut(x, z) - .1, z, .6 + r() * 1.1, .7]; }), '#3e4228', 5));
  G.add(grass(K, scatter(1400, 6, r => { const sx = r() < .5 ? -1 : 1, x = sx * (3 + r() * 9), z = 12 - r() * 40; return [x, cut(x, z), z, .7 + r() * .6]; }), '#6a6640', .45));
  G.add(bareTrees(K, scatter(26, 7, r => { const sx = r() < .5 ? -1 : 1, x = sx * (7 + r() * 12), z = 6 - r() * 60; return [x, cut(x, z), z, 1 + r() * .7, r() * 6]; }), { color: '#3a3430', seed: 4 }));
  // nhà máy + ống khói gạch trên mép khe, khói công nghiệp
  const fac = []; for (let i = 0; i < 5; i++) { const sx = i % 2 ? 1 : -1, x = sx * (25 + i * 2), z = -26 - i * 9; G.add(building(K, { w: 16, h: 10 + i * 2, d: 12, key: 'fac' + i, base: '#4a3a30', brick: true, lit: 0, x, z, ry: sx * .2, seed: 50 + i }).translateY(8.4)); fac.push([x + sx * -4, 9 + 10 + i * 2, z]); }
  const smokeM = new THREE.MeshBasicMaterial({ map: T.fog(K), color: '#3a3632', transparent: true, opacity: .7, depthWrite: false }); const puffs = [];
  for (const [x, y, z] of fac.slice(0, 3)) { G.add(K.cyl(.7, 1, 14, M.std(K, 'stone', '#ffffff', { map: T.brick(K, '#5a3428', [1, 6]) }), x, y + 7 - 4, z, 12)); for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), smokeM); p.position.set(x + k * 2.2, y + 10 + k * 1.6, z); p.userData.k = k; p.userData.o = [x, y + 10, z]; puffs.push(p); G.add(p); } }
  G.add(fogLayers(K, { n: 10, area: [60, 60], y: [2, 10], size: [20, 6], color: '#7a766c', op: .22, c: [0, -30] }));
  return finish(G, { view: { pos: [.2, 1.65, 12], aim: [-.6, 7.5, -30], fov: 58 }, env: 'fog', times: [0, 4], aper: 3,
    light: { sun: '#e0d4b8', sunI: .8, sunDir: [6, 10, 4], fill: .35, sky: '#8a8a84', ground: '#2a2418', shadowExtent: 24 }, atmo: atmo({ bg: '#7e7c74', fog: ['#7e7c74', 18, 150], envI: .16 }),
    extra: (t, c) => { for (const p of puffs) { const u = (p.userData.k / 6 + t * .04) % 1; p.position.set(p.userData.o[0] + u * 14, p.userData.o[1] + u * 9, p.userData.o[2]); p.scale.setScalar(.6 + u * 1.8); p.material.opacity = .7 * (1 - u * .6); if (c && c.camera) p.quaternion.copy(c.camera.quaternion); } } });
} };

// biển giá viết tay (tiếng Nhật)
const jpCard = (K, key, text, sub, bg = '#fff8e0', fg = '#d01818') => S.tex(K, 'jp' + key, 256, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg; g.font = 'bold 54px "IPAGothic"'; g.textAlign = 'center'; g.fillText(text, w / 2, 70); g.fillStyle = '#202020'; g.font = 'bold 44px "IPAGothic"'; g.fillText(sub, w / 2, 130); });
const BC027 = { name: 'Siêu thị Nhật Bản 1984', build(K, o = {}) {
  const G = new THREE.Group(), W = 12, D = 16, H = 3; G.add(room(K, { w: W, d: D, h: H, wall: K.mat('stone', '#d8d4c8'), floor: M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#d8d2c0', '#a8b4a8', [10, 14], '#8a8a80'), rough: .35 }), ceil: K.mat('stone', '#e4e2dc'), z: -5 }));
  // kệ thấp nhiều màu
  const cols = ['#c83030', '#e8c040', '#3070c0', '#40a050', '#e88030', '#f0f0e8', '#8a3a8a'];
  for (let r = 0; r < 4; r++) { const x = -4.2 + r * 2.8; const sh = new THREE.Group(); sh.position.set(x, 0, -6); const m = K.mat('metal', '#d8d8d0', { rough: .5 });
    sh.add(K.box(.9, 1.45, 9, m, 0, .725, 0)); const items = [], rr = K.rng(r + 3);
    for (const sx of [-1, 1]) for (let l = 0; l < 4; l++) for (let k = 0; k < 30; k++) { const hh = .12 + rr() * .16, c = cols[(rr() * 7) | 0]; items.push({ p: [sx * .5, .12 + l * .34 + hh / 2, -4.35 + k * .3], s: [.08 + rr() * .06, hh, .2 + rr() * .06], c }); }
    sh.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('plastic', '#ffffff', { rough: .5 }), items));
    for (let l = 0; l < 4; l++) for (const sx of [-1, 1]) sh.add(K.box(.04, .02, 9, m, sx * .48, .1 + l * .34, 0));
    const card = plane(K, .42, .26, new THREE.MeshStandardMaterial({ map: jpCard(K, 'c' + r, ['特売', '本日限り', 'お買い得', '新発売'][r], ['98円', '150円', '200円', '88円'][r]), roughness: .8 }), .47, 1.62, 3.9, 0, Math.PI / 2); sh.add(card); sh.add(K.box(.01, .3, .01, m, .47, 1.5, 3.9));
    G.add(sh); }
  // quầy kẹo phía trước + máy tính tiền cũ
  const ct = new THREE.Group(); ct.position.set(3.2, 0, 1.2); ct.add(K.box(3, .9, .8, K.mat('plastic', '#c8b890'), 0, .45, 0)); ct.add(K.box(3.1, .05, .9, K.mat('plastic', '#8a7a5a'), 0, .92, 0));
  const cand = [], rc = K.rng(19); for (let i = 0; i < 40; i++) cand.push({ p: [-1.3 + (i % 10) * .28, 1.0, -.25 + ((i / 10) | 0) * .17], s: [.2, .08 + rc() * .06, .13], c: cols[(rc() * 7) | 0] }); ct.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('plastic', '#ffffff'), cand));
  ct.add(K.box(.45, .28, .4, K.mat('plastic', '#5a5a58'), 1.1, 1.08, .1)); ct.add(K.box(.3, .1, .02, M.glow('#40ff80', { tm: false }), 1.1, 1.18, -.11)); G.add(ct);
  const top = plane(K, 3.2, .5, M.glow('#ffffff', { map: S.tex(K, 'jpsign', 512, 80, (g, w, h) => { g.fillStyle = '#c82020'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 56px "IPAGothic"'; g.textAlign = 'center'; g.fillText('お菓子・食品', w / 2, 60); }) }), 0, 2.6, -12.9); G.add(top);
  // đèn huỳnh quang dãy
  for (let i = 0; i < 4; i++) for (const x of [-3, 1, 5]) { const tl = tubeLight(K, { len: 1.8, color: '#eef4ff', I: i % 2 ? 2.2 : 2.6, dist: 7 }); tl.position.set(x, H - .04, -1 - i * 3.6); G.add(tl); }
  hemi(G, '#e8ecf0', '#8a8a80', .35); G.add(K.box(1.2, 2.1, .06, M.glow('#1a2228'), -5, 1.05, 2.9)); // cửa kính ra ngoài đêm
  return finish(G, { view: { pos: [5.2, 1.75, 4.6], aim: [-1.5, 1.0, -8], fov: 48 }, ownLights: true, aper: 6, atmo: atmo({ bg: '#000', envI: .25 }) });
} };

const BC028 = { name: 'Phố dân cư Nhật Bản đêm', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05070c', '#1a2030', '#060608', .2, [.3, .4, 1]));
  G.add(floorPlane(K, 4.4, 70, M.wet(K, '#2c2c2e', T.noise(K, 'jpasph', '#2e2e30', 12, [3, 40]), .28)).translateY(-(-22))); G.add(K.box(.12, .02, 70, K.mat('stone', '#d8d8c8'), -1.9, .01, -22)); G.add(K.box(.12, .02, 70, K.mat('stone', '#d8d8c8'), 1.9, .01, -22));
  // tường rào gạch block + nhà 2 tầng mái ngói
  const blk = M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#8a8a84', '#7a7a74', [6, 1], '#5a5a56') }); const tile = K.mat('stone', '#2a2e34');
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const z = 4 - i * 8, x = sx * 6.2; G.add(K.box(.18, 1.4, 7.6, blk, sx * 2.45, .7, z));
    const h = new THREE.Group(); h.position.set(x, 0, z); h.add(K.box(6, 5.6, 7, K.mat('stone', ['#c8c0b0', '#b8b4a8', '#d0c8b8', '#a8a49a'][(i + (sx > 0 ? 1 : 0)) % 4]), 0, 2.8, 0)); const rf = gableRoof(K, 7, 6, 1.6, tile, .5); rf.rotation.y = Math.PI / 2; rf.position.y = 5.6; h.add(rf);
    h.add(K.box(6.4, .1, .8, tile, 0, 2.95, -sx * 3.5 * 0).translateX(0)); const lit = (i * 3 + (sx > 0 ? 2 : 0)) % 3 === 0;
    for (const [wy, wz] of [[1.5, -1.6], [4.2, 1.2]]) { const wp = plane(K, .01, 1, M.glow(lit && wy > 2 ? '#ffd9a0' : '#1a1e22'), -sx * 3.01, wy, wz); wp.geometry = new THREE.PlaneGeometry(1.6, 1); wp.rotation.y = -sx * Math.PI / 2; h.add(wp); }
    G.add(h); }
  // cột điện bê tông + dây chằng chịt
  const poleXs = []; for (let i = 0; i < 6; i++) { const z = 2 - i * 11, sx = i % 2 ? 1 : -1, p = utilityPole(K, 8.5); p.position.set(sx * 2.15, 0, z); p.rotation.y = Math.PI / 2; G.add(p); poleXs.push([sx * 2.15, z]); }
  for (let i = 0; i < 5; i++) for (const dx of [-.7, -.25, .25, .7]) G.add(wire(K, [poleXs[i][0], 7.95, poleXs[i][1] + dx], [poleXs[i + 1][0], 7.95, poleXs[i + 1][1] + dx], .45, '#0c0c0c'));
  for (let i = 0; i < 6; i++) { const [px, pz] = poleXs[i]; const lm = new THREE.Group(); lm.position.set(px, 5.2, pz); lm.add(K.box(.8, .06, .08, K.mat('metal', '#4a4a4a'), -Math.sign(px) * .4, 0, 0)); lm.add(K.box(.5, .06, .16, M.glow('#e8f4ff', { tm: false }), -Math.sign(px) * .8, -.05, 0)); lm.add(spotL('#d8ecff', 9, 12, [-Math.sign(px) * .8, -.1, 0], [-Math.sign(px) * .8, -5, 0], 1.1, { shadow: i === 1 })); G.add(lm); G.add(lm.children[2].target); }
  // máy bán hàng tự động phát sáng
  const vm = new THREE.Group(); vm.position.set(-1.6, 0, -5); vm.rotation.y = .75; vm.add(K.box(1.0, 1.8, .7, K.mat('plastic', '#d8dce0'), 0, .9, 0)); vm.add(plane(K, .86, .9, M.glow('#ffffff', { tm: false, map: S.tex(K, 'vend', 128, 128, (g, w, h) => { g.fillStyle = '#e8f0ff'; g.fillRect(0, 0, w, h); const c = ['#d03030', '#3060d0', '#30a050', '#e0a020', '#ffffff']; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { g.fillStyle = c[(i + j) % 5]; g.fillRect(6 + i * 20, 10 + j * 40, 14, 28); } }) }), 0, 1.25, .36));
  vm.add(K.box(.5, .12, .05, K.mat('plastic', '#222'), 0, .35, .36)); vm.add(pointL('#e8f0ff', 3, 5, [0, 1.2, .9])); G.add(vm);
  // biển hiệu nhỏ sáng
  const sg = plane(K, .5, 1.4, M.glow('#ffffff', { tm: false, map: S.tex(K, 'jpvert', 64, 192, (g, w, h) => { g.fillStyle = '#f8f0d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b01010'; g.font = 'bold 48px "IPAGothic"'; g.textAlign = 'center'; for (const [k, ch] of ['た', 'ば', 'こ'].entries()) g.fillText(ch, w / 2, 52 + k * 58); }) }), 0, 0, 0); sg.position.set(2.3, 2.6, -14); sg.rotation.y = -Math.PI / 2; G.add(sg); G.add(pointL('#fff0d0', 1.5, 4, [2.0, 2.6, -14]));
  G.add(bushes(K, [[-2.2, 1.4, -10, .5, .8], [2.2, 1.4, -18, .6, .8], [-2.2, 1.4, -26, .4, .8]], '#2a3a24'));
  hemi(G, '#3a4660', '#0a0a0c', .3);
  return finish(G, { view: { pos: [.7, 1.55, 6], aim: [-.4, 2.0, -16], fov: 46 }, ownLights: true, aper: 4, atmo: atmo({ fog: ['#0e1016', 10, 60], envI: .06 }) });
} };

const BC029 = { name: 'Cabin máy bay chở khách 1971', build(K, o = {}) {
  const G = new THREE.Group(), R = 1.95, L = 22; const beige = K.mat('plastic', '#d8ccb0', { rough: .6 });
  const tube = new THREE.CylinderGeometry(R, R, L, 32, 1, true, .32, Math.PI * 2 - .64); tube.rotateX(Math.PI / 2); const shell = K.mesh(tube, new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: .6, side: THREE.BackSide })); shell.position.set(0, 1.25, -L / 2 + 3); G.add(shell);
  G.add(floorPlane(K, 3.4, L, M.std(K, 'cloth', '#ffffff', { map: T.noise(K, 'carpet', '#6a4a30', 18, [4, 20]) })).translateY(-(-L / 2 + 3)));
  G.add(floorPlane(K, .55, L, K.mat('cloth', '#8a3a24'), .005).translateY(-(-L / 2 + 3)));
  // ghế nệm cam theo hàng 3–3
  const seatGeo = merge([tg(new THREE.BoxGeometry(.48, .14, .48), 0, .42, 0), tg(new THREE.BoxGeometry(.48, .7, .12), 0, .82, -.2), tg(new THREE.BoxGeometry(.3, .16, .08), 0, 1.22, -.22), tg(new THREE.BoxGeometry(.05, .2, .4), -.25, .55, 0)]);
  const seats = [], legs = []; for (let r = 0; r < 18; r++) { const z = 1.5 - r * .86; for (const x of [-1.4, -.9, -.4, .4, .9, 1.4]) { seats.push({ p: [x, 0, z], c: r % 9 === 4 ? '#c86a2a' : '#d8702a' }); legs.push({ p: [x, .18, z] }); } }
  G.add(inst(K, seatGeo, K.mat('cloth', '#ffffff', { rough: .9 }), seats)); G.add(inst(K, new THREE.BoxGeometry(.4, .36, .05), K.mat('metal', '#8a8a86'), legs));
  // khoang hành lý trên đầu + cửa sổ nhỏ
  for (const sx of [-1, 1]) { const bin = K.box(.7, .42, L, beige, sx * 1.4, 2.25, -L / 2 + 3); bin.rotation.z = sx * .35; G.add(bin); G.add(K.box(.05, .03, L, K.mat('plastic', '#a89a80'), sx * 1.1, 2.0, -L / 2 + 3)); }
  const wins = []; for (let r = 0; r < 18; r++) for (const sx of [-1, 1]) wins.push({ p: [sx * 1.86, 1.35, 1.5 - r * .86], r: [0, -sx * Math.PI / 2, 0] }); G.add(inst(K, new THREE.PlaneGeometry(.24, .34), M.glow('#0c1018'), wins, { cast: false }));
  // đèn trần dải + cửa sau (airstair) cuối lối đi
  G.add(K.box(.5, .02, L, M.glow('#fff0d8', { tm: false }), 0, 2.98, -L / 2 + 3)); for (let i = 0; i < 4; i++) G.add(pointL('#ffe8c8', 2.2, 7, [0, 2.7, 1 - i * 4.6]));
  const back = new THREE.Group(); back.position.set(0, 0, -L + 3.2); back.add(K.box(3.6, 3.2, .1, beige, 0, 1.6, 0)); back.add(K.box(.8, 1.9, .06, K.mat('metal', '#a8a49a'), 0, .95, .06)); back.add(K.box(.12, .04, .04, K.mat('metal', '#3a3a3a'), .25, 1.0, .1)); back.add(plane(K, .3, .12, M.glow('#ff3020', { tm: false, map: T.sign(K, 'exit', 'EXIT', { bg: '#200', fg: '#ff4030', w: 256, h: 96, font: 'bold 64px "DejaVu Sans"' }) }), 0, 2.15, .07)); G.add(back);
  hemi(G, '#f0e8d8', '#6a5a48', .3);
  return finish(G, { view: { pos: [.15, 1.6, 2.8], aim: [0, 1.25, -12], fov: 50 }, ownLights: true, aper: 6, atmo: atmo({ bg: '#000', envI: .2 }) });
} };

const BC030 = { name: 'Đường băng sân bay đêm mưa 1971', async build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05070c', '#1a2030', '#060709', 0, [.3, .3, 1]));
  const grass = floorPlane(K, 400, 400, M.std(K, 'ground', '#2a2e24'), -.25); G.add(grass); // thấp hơn mặt đường băng, trùng nhau sẽ nháy hình
  // đường băng bê tông nhựa ướt: vá sẫm, vệt lốp, phản chiếu đèn
  const rwyT = S.tex(K, 'rwy2', 256, 1024, (g, w, h) => { const r = K.rng(30); g.fillStyle = '#3e3e42'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3000; k++) { const v = 50 + r() * 30 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},.35)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(20,20,22,.35)'; g.fillRect(r() * w, r() * h, 20 + r() * 60, 30 + r() * 120); } for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(15,15,15,.25)'; g.fillRect(w * .5 + (r() < .5 ? -1 : 1) * (20 + r() * 30), r() * h, 6, 40 + r() * 200); } });
  const rw = floorPlane(K, 45, 600, M.wet(K, '#ffffff', rwyT, .22)); rw.material.map.repeat.set(1, 4); rw.material.map.wrapT = THREE.RepeatWrapping; rw.translateY(200); G.add(rw);
  const paint = K.mat('plastic', '#dcd8c4'); const marks = [];
  for (let i = 0; i < 26; i++) marks.push({ p: [0, .006, 20 - i * 18], s: [.9, 9, 1] }); // vạch tim
  for (let k = 0; k < 8; k++) for (const sx of [-1, 1]) marks.push({ p: [sx * (3.5 + k * 2.2), .006, 12], s: [1.4, 30, 1] }); // phím đàn ngưỡng
  for (const z of [-40, -80]) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) marks.push({ p: [sx * (7 + k * 1.6), .006, z], s: [.9, 22, 1] }); // vùng chạm bánh
  for (const sx of [-1, 1]) marks.push({ p: [sx * 21.8, .006, -200], s: [.6, 600, 1] }); // vạch biên
  G.add(inst(K, new THREE.PlaneGeometry(1, 1), paint, marks.map(m => ({ ...m, r: [-Math.PI / 2, 0, 0] })), { cast: false }));
  const num = plane(K, 8, 10, M.std(K, 'plastic', '#ffffff', { map: S.tex(K, 'rw27', 128, 160, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#dcd8c4'; g.font = 'bold 120px "DejaVu Sans Condensed"'; g.textAlign = 'center'; g.fillText('27', w / 2, 128); }) }), 0, .007, -8, -Math.PI / 2, Math.PI); num.material.transparent = true; num.material.alphaTest = .4; G.add(num);
  // đèn biên + vệt phản chiếu kéo dài trên mặt ướt
  const edge = []; for (let i = 0; i < 60; i++) for (const sx of [-1, 1]) edge.push({ p: [sx * 23, .25, 30 - i * 10] });
  const bulbM = new THREE.MeshBasicMaterial({ color: '#ffd070', toneMapped: false }); G.add(inst(K, new THREE.SphereGeometry(.18, 8, 6), bulbM, edge, { cast: false }));
  const pts = new THREE.BufferGeometry().setFromPoints(edge.map(e => new THREE.Vector3(e.p[0], .4, e.p[2]))); G.add(new THREE.Points(pts, new THREE.PointsMaterial({ color: '#ffb850', size: 2.2, map: T.dot(K), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const strT = S.tex(K, 'streak', 32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,190,100,0)'); gr.addColorStop(.85, 'rgba(255,190,100,.9)'); gr.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, '#000'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const strM = new THREE.MeshBasicMaterial({ map: strT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: .55 });
  for (const e of edge.filter(e => e.p[2] > -120)) { const d = 26 - e.p[2], L = Math.min(14, 2 + d * .12); const st = plane(K, .8, L, strM, e.p[0] - (e.p[0] - 6) * .08, .01, e.p[2] + L * .42, -Math.PI / 2); st.rotation.z = Math.atan2(e.p[0] - 6, d) * .9; G.add(st); }
  const blue = []; for (let i = 0; i < 20; i++) blue.push({ p: [-40 - (i % 2) * 6, .25, 10 - i * 14] }); G.add(inst(K, new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#4a7aff', toneMapped: false }), blue, { cast: false }));
  for (let i = 0; i < 6; i++) G.add(pointL('#ffc060', 8, 16, [i % 2 ? 23 : -23, 1, 14 - i * 14]));
  // xe bồn nhiên liệu đỗ gần, bật đèn pha + đèn xoay cam
  const tr = new THREE.Group(); tr.position.set(-17, 0, -22); tr.rotation.y = .9; const tankM = K.mat('metal', '#cfcfc6', { rough: .3 });
  tr.add(K.box(2.4, 1.6, 2.2, K.mat('metal', '#d8b828', { rough: .4 }), 0, 1.4, 3.6)); tr.add(K.box(2.3, .8, 1.2, new THREE.MeshStandardMaterial({ color: '#1a2228', roughness: .1, metalness: .5 }), 0, 2.4, 3.9)); tr.add(K.box(2.4, .3, 2.3, K.mat('metal', '#d8b828'), 0, 2.85, 3.6));
  tr.add(K.cyl(1.15, 1.15, 6, tankM, 0, 1.75, -.8, 20).rotateX(Math.PI / 2)); for (const z of [-3.8, 2.2]) tr.add(K.cyl(1.17, 1.17, .1, K.mat('metal', '#8a8a84'), 0, 1.75, z, 20).rotateX(Math.PI / 2)); tr.add(K.box(2.5, .3, 9.5, K.mat('metal', '#2a2a2a'), 0, .55, .2));
  tr.add(plane(K, 3, .5, M.std(K, 'paint', '#ffffff', { map: T.sign(K, 'fuel', 'JET A-1', { bg: '#cfcfc6', fg: '#a01818', glow: false, font: 'bold 72px "DejaVu Sans"' }) }), 1.16, 1.75, -.8, 0, Math.PI / 2));
  for (const z of [3.3, -1, -3.3]) for (const sx of [-1, 1]) tr.add(K.cyl(.48, .48, .35, K.mat('dark', '#111'), sx * 1.15, .48, z, 14).rotateZ(Math.PI / 2));
  for (const sx of [-1, 1]) tr.add(K.cyl(.14, .14, .06, M.glow('#fff4d8', { tm: false }), sx * .8, 1.1, 4.72, 12).rotateX(Math.PI / 2));
  addLight(tr, spotL('#ffe8c0', 30, 40, [0, 1.1, 4.9], [0, 0, 22], .45, {})); const bea = K.sph(.16, M.glow('#ff8a20', { tm: false }), 0, 3.1, 3.6, 10); tr.add(bea); const beL = pointL('#ff7a20', 4, 10, [0, 3.3, 3.6], { decay: 1.6 }); tr.add(beL); G.add(tr);
  if (o.plane !== false) { try { const pl = await K.get('PT007'); pl.object.position.set(12, -.03, -62); pl.object.rotation.y = -.55; G.add(pl.object); } catch (e) { } }
  // tháp điều khiển: cửa kính sáng xanh, đèn đỉnh đỏ, đèn pha chân tháp
  const tw = new THREE.Group(); tw.position.set(55, 0, -120); tw.add(K.box(4, 24, 4, K.mat('stone', '#8a8a86'), 0, 12, 0)); for (let y = 3; y < 22; y += 3) tw.add(plane(K, 1, .8, M.glow(y % 6 ? '#ffd890' : '#141820', { tm: !(y % 6) }), 0, y, 2.01));
  tw.add(K.cyl(5, 4, 4, new THREE.MeshStandardMaterial({ color: '#203040', emissive: '#6ab09a', emissiveIntensity: 1.2 }), 0, 26, 0, 8)); tw.add(K.cyl(5.3, 5.3, .5, K.mat('stone', '#6a6a68'), 0, 28.2, 0, 8)); tw.add(K.sph(.4, M.glow('#ff2020', { tm: false }), 0, 29.5, 0, 8));
  addLight(tw, spotL('#ffe0b0', 40, 50, [6, 1, 8], [0, 14, 0], .5, {})); G.add(tw);
  // mưa hai lớp (gần dày, xa mảnh) + văng nước trên mặt băng
  G.add(rainfall(K, { n: 1400, area: [16, 7, 16], c: [2, 0, 14], speed: 13, op: .22, len: .5, slant: .3 }));
  G.add(rainfall(K, { n: 2600, area: [60, 14, 80], c: [0, 0, -30], speed: 9, op: .07, len: .2, slant: .25, color: '#c8d4e4' }));
  const sN = 300, sp = new Float32Array(sN * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const spl = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#d8e0ec', size: .06, transparent: true, opacity: .6, depthWrite: false })); spl.frustumCulled = false; const rs = K.rng(77);
  const sseed = Array.from({ length: sN }, () => [rs() * 26 - 10, 22 - rs() * 40, rs()]); spl.userData.update = t => { for (let i = 0; i < sN; i++) { const [x, z, ph] = sseed[i], f = (t * 3 + ph) % 1; sp.set([x + Math.sin(i) * f * .1, f * .12 * (1 - f) * 4, z], i * 3); } sg.attributes.position.needsUpdate = true; }; G.add(spl);
  G.add(fogLayers(K, { n: 10, area: [120, 160], y: [1, 8], size: [40, 6], color: '#2a3038', op: .22, c: [0, -80] })); hemi(G, '#4a5670', '#101010', .6); G.add(pointL('#ffd8a0', 30, 50, [14, 7, 12], {})); addLight(G, spotL('#ffe6c0', 45, 120, [40, 18, -40], [12, 0, -62], .45, { shadow: false })); addLight(G, spotL('#c8d8ff', 25, 90, [-20, 14, 10], [-4, 0, -30], .7, {}));
  return finish(G, { view: { pos: [6, 1.7, 26], aim: [-2, 2.6, -60], fov: 44 }, env: 'night', light: { sun: '#9aaac8', sunI: .9, sunDir: [10, 14, 20], fill: .5, sky: '#3a4660', ground: '#141414', rim: '#ffc070', rimI: .5, rimDir: [0, 3, -20], shadowExtent: 40 }, times: [0, 1.2], aper: 3, atmo: atmo({ fog: ['#1a2028', 24, 240], envI: .1 }),
    extra: t => { bea.visible = Math.sin(t * 9) > 0; beL.intensity = bea.visible ? 4 : .5; } });
} };

const BC031 = { name: 'Bờ sông Hudson 1841 (sương sớm)', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#9aa6b0', '#e4dccc', '#8a9298', [.6, .12, 1], '#fff0d0', .05));
  const bank = (x, z) => { const t = Math.max(0, z + 2); return Math.min(1.6, t * .35) + fbm2(x * .15, z * .15, 3) * .5 - (z < -2 ? (-2 - z) * .4 : 0); };
  G.add(terrain(K, { size: 60, seg: 120, cz: 8, h: bank, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x * .4, z * .4, 3) * .04; return y < .2 ? [.32 + n, .3 + n, .26] : [.26 + n, .3 + n, .17]; } }));
  G.add(sea(K, { size: 600, seg: 60, color: '#5a6a6e', amp: .05, rough: .3, y: -.35, c: [0, -280] }));
  G.add(rocks(K, scatter(60, 8, r => { const x = (r() - .5) * 30, z = -2.5 + r() * 4; return [x, bank(x, z) - .2, z, .3 + r() * .9, .55]; }), '#6a665e'));
  // bến phà gỗ trên cọc
  const pier = new THREE.Group(); pier.position.set(2.5, 0, -1); const pw = M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#6a5640', [1, 6], { n: 6 }) }); pier.add(K.box(2.4, .12, 18, pw, 0, .55, -9));
  const piles = []; for (let k = 0; k < 7; k++) for (const sx of [-1.1, 1.1]) piles.push({ p: [sx, -.2, -k * 3] }); pier.add(inst(K, new THREE.CylinderGeometry(.13, .15, 1.8, 7), K.mat('wood', '#3e3226'), piles));
  for (const sx of [-1.15, 1.15]) pier.add(K.box(.08, .08, 18, K.mat('wood', '#4a3a2a'), sx, 1.05, -9)); for (let k = 0; k < 7; k++) for (const sx of [-1.15, 1.15]) pier.add(K.box(.08, .5, .08, K.mat('wood', '#4a3a2a'), sx, .8, -k * 3));
  pier.add(K.box(.5, .45, .4, K.mat('wood', '#5a4630'), -.6, .83, -2)); pier.add(K.cyl(.22, .22, .55, K.mat('wood', '#5a4630'), .6, .88, -3.2, 10)); G.add(pier);
  // thuyền chèo buộc cạnh bến
  const boat = new THREE.Group(); boat.position.set(4.6, -.3, -8); const hull = new THREE.Mesh(new THREE.CylinderGeometry(.6, .3, .45, 10, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: .8, side: THREE.DoubleSide })); hull.rotation.set(0, 0, Math.PI / 2); hull.rotateY(Math.PI / 2); hull.scale.set(1, 3.4, 1); boat.add(hull); G.add(boat);
  // đồi xanh Hoboken bên kia sông
  G.add(terrain(K, { size: 700, sz: 160, seg: 70, cz: -300, h: (x, z) => -1 + Math.exp(-Math.pow((z + 300) / 40, 2)) * (22 + fbm2(x * .01, 2, 1) * 22), mat: K.mat('foliage', '#4a6a44') }));
  G.add(roundTrees(K, scatter(50, 9, r => [(r() - .5) * 400, 8, -275 - r() * 20, 5 + r() * 3, r() * 6]), { color: '#3e5a3a' }));
  G.add(roundTrees(K, scatter(10, 4, r => { const x = -8 - r() * 14, z = 4 + r() * 10; return [x, bank(x, z), z, 1 + r() * .5, r() * 6]; }), { color: '#3a5434' }));
  G.add(grass(K, scatter(900, 3, r => { const x = (r() - .5) * 26, z = 1 + r() * 10; return [x, bank(x, z), z, .7 + r() * .5]; }, v => Math.hypot(v[0] + 1.6, v[2] - 3) > 2.2), '#5a6a3a', .4));
  G.add(fogLayers(K, { n: 14, area: [200, 300], y: [0, 5], size: [40, 5], color: '#e0dcd2', op: .22, c: [0, -170], drift: .2 }));
  return finish(G, { view: { pos: [-1.6, bank(-1.6, 3) + 1.7, 3], aim: [2.2, 1.0, -30], fov: 44 }, env: 'fog', times: [0, 4], aper: 3,
    light: { sun: '#ffe8c8', sunI: .9, sunDir: [14, 9, 10], fill: .7, sky: '#c8d0d8', ground: '#4a4a3a', rim: '#ffd8a0', rimI: .5, shadowExtent: 20 }, atmo: atmo({ bg: '#b8bab4', fog: ['#b8bab4', 25, 420], envI: .3 }) });
} };

const BC032 = { name: 'Nhà thi đấu đại học & bãi đỗ xe đêm 1978', async build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05070c', '#1e2430', '#060608', .3, [.3, .3, 1]));
  G.add(floorPlane(K, 160, 160, M.std(K, 'stone', '#ffffff', { map: T.noise(K, 'lot', '#3a3a3c', 12, [20, 20]), rough: .75 })).translateY(-(-30)));
  const lines = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) lines.push({ p: [-24 + i * 3, .006, -6 - r * 12], r: [-Math.PI / 2, 0, 0] }); G.add(inst(K, new THREE.PlaneGeometry(.12, 5), K.mat('plastic', '#d8d4b0'), lines, { cast: false }));
  // nhà thi đấu bê tông mái vòm thấp
  const ar = new THREE.Group(); ar.position.set(0, 0, -70); const con = K.mat('stone', '#8a8680'); ar.add(K.cyl(34, 34, 12, con, 0, 6, 0, 40)); const dome = new THREE.Mesh(new THREE.SphereGeometry(36, 40, 10, 0, 6.29, 0, .55), K.mat('stone', '#6a6864')); dome.position.y = 1.5; ar.add(dome);
  const ribs = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; ribs.push({ p: [Math.cos(a) * 34.2, 6, Math.sin(a) * 34.2], r: [0, -a, 0] }); } ar.add(inst(K, new THREE.BoxGeometry(.6, 12, 1), K.mat('stone', '#9a968e'), ribs));
  ar.add(K.box(14, 4, 2, M.glow('#2a3038'), 0, 2, 33.6)); for (let i = 0; i < 6; i++) ar.add(K.box(2, 3.4, .1, M.glow('#ffe0a8', { tm: false }), -5 + i * 2, 1.8, 34.7)); ar.add(pointL('#ffd8a0', 12, 26, [0, 3, 38]));
  const sg = plane(K, 12, 1.4, M.glow('#ffffff', { tm: false, map: T.sign(K, 'arena', 'FIELD HOUSE', { bg: '#202428', fg: '#f0e8d0', glow: false, w: 768, h: 96, font: 'bold 70px "DejaVu Sans"' }) }), 0, 9.5, 34.3); ar.add(sg); G.add(ar);
  // cột đèn cao áp natri
  for (const [x, z] of [[-16, -8], [8, -8], [-16, -32], [8, -32], [24, -20]]) { const l = sodiumLamp(K, { h: 11, arm: 1.2, I: 70, dist: 40, shadow: x === 8 && z === -8 }); l.position.set(x, 0, z); G.add(l); }
  // vài xe 1970s
  const cars = [[-12, -6, 0, 'PT006'], [-6, -6, 0, null], [-3, -18, Math.PI, null], [12, -30, Math.PI, null]];
  for (const [x, z, ry, id] of cars) { const c = await vehicle(K, id, { style: 'mid', color: ['#6a4a2a', '#2a3a4a', '#5a5a3a', '#7a2a24'][Math.abs(x) % 4] }); c.position.set(x, 0, z); c.rotation.y = ry; G.add(c); }
  G.add(roundTrees(K, scatter(20, 3, r => [(r() < .5 ? -1 : 1) * (40 + r() * 20), 0, -10 - r() * 70, 1.5 + r(), r() * 6]), { color: '#1e2a1e' }));
  G.add(fogLayers(K, { n: 8, area: [80, 80], y: [1, 6], size: [30, 5], color: '#3a3830', op: .15, c: [0, -30] }));
  return finish(G, { view: { pos: [4, 1.7, 8], aim: [-3, 4, -60], fov: 44 }, env: 'night', aper: 3,
    light: { sun: '#9aa6c0', sunI: .6, sunDir: [-10, 14, 12], fill: .45, sky: '#34405a', ground: '#141412', rim: '#ffb060', rimI: .4, rimDir: [0, 4, -20], shadowExtent: 40 }, atmo: atmo({ fog: ['#16181e', 30, 220], envI: .08 }) });
} };

// cây du (wych elm) già, thân rỗng: thân lathe uốn + hốc tối
function elm(K) { const g = new THREE.Group(); const prof = [[1.3, 0], [1.0, .5], [.85, 1.2], [.8, 2.2], [.9, 3.0], [.7, 3.6], [.5, 4.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const tg2 = jitter(new THREE.LatheGeometry(prof, 14), .12, 31); g.add(K.mesh(tg2, M.std(K, 'wood', '#ffffff', { map: T.noise(K, 'bark', '#7a6a58', 40, [3, 2]) })));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.42, 14), new THREE.MeshBasicMaterial({ color: '#050403' })); hole.scale.set(.8, 1.5, 1); hole.position.set(0, 1.3, .92); hole.rotation.x = -.08; g.add(hole);
  const br = S.bareTreeGeo(77, { h: 9, r0: .38, depth: 4, spread: .9 }); const bm = K.mesh(br, K.mat('wood', '#3a332c')); bm.position.y = 3.4; g.add(bm);
  for (const [a, l] of [[.4, 1.6], [2.4, 1.4], [4.3, 1.7]]) { const root = K.cyl(.08, .34, l, K.mat('wood', '#3e352e'), Math.cos(a) * l / 2.4, .1, Math.sin(a) * l / 2.4, 6); root.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35); g.add(root); } return g; }
const BC033 = { name: 'Rừng Hagley & cây du rỗng ruột', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#6a7078', '#b0a890', '#4a4a44', [-.6, .1, -1], '#ffd0a0', .02));
  const hh = (x, z) => fbm2(x * .06, z * .06, 3) * 1.6 + z * .03; const y0 = hh(0, 0), H = (x, z) => hh(x, z) - y0;
  G.add(terrain(K, { size: 90, seg: 120, cz: -20, h: H, mat: K.mat('ground', '#ffffff'), col: (x, z) => { const n = vnoise(x * .5, z * .5, 2) * .06; return [.3 + n, .2 + n * .7, .1]; } }));
  const e = elm(K); e.position.set(-.6, H(-.6, -5) - .1, -5); e.rotation.y = .3; G.add(e);
  G.add(bareTrees(K, scatter(60, 5, r => { const x = (r() - .5) * 60, z = 8 - r() * 60; return [x, H(x, z), z, 1.5 + r(), r() * 6]; }, v => Math.hypot(v[0], v[2] + 5) > 5 && Math.hypot(v[0] - 1.4, v[2] - 4) > 7), { color: '#3a3430', seed: 12, opt: { h: 7, r0: .2, depth: 4, spread: .7 } }));
  G.add(roundTrees(K, scatter(16, 6, r => { const x = (r() - .5) * 70, z = -25 - r() * 30; return [x, H(x, z), z, 1.6 + r(), r() * 6]; }), { color: '#4a4026' }));
  // lá rụng (instanced)
  const lf = scatter(2600, 7, r => { const x = (r() - .5) * 24, z = 6 - r() * 26; return { p: [x, H(x, z) + .02, z], r: [-Math.PI / 2, 0, r() * 6], s: .7 + r() * .6, c: ['#7a4a1e', '#8a5a24', '#5a3a1a', '#9a6a2a'][(r() * 4) | 0] }; });
  G.add(inst(K, new THREE.CircleGeometry(.07, 5), K.mat('foliage', '#ffffff'), lf, { cast: false }));
  G.add(bushes(K, scatter(40, 8, r => { const x = (r() - .5) * 30, z = 2 - r() * 30; return [x, H(x, z) - .1, z, .5 + r() * .7, .7]; }, v => Math.hypot(v[0] + .6, v[2] + 5) > 3), '#4a4a2a', 4));
  G.add(fogLayers(K, { n: 14, area: [50, 50], y: [.3, 3], size: [14, 3], color: '#a8a498', op: .28, c: [0, -15] }));
  return finish(G, { view: { pos: [1.4, H(1.4, 4) + 1.6, 4], aim: [-.8, H(-.8, -5) + 2.2, -5], fov: 46 }, env: 'fog', times: [0, 3], aper: 4,
    light: { sun: '#ffd8a8', sunI: 1.0, sunDir: [-14, 6, -10], fill: .65, sky: '#a8a8a0', ground: '#3a2a18', rim: '#ffc890', rimI: .7, rimDir: [-8, 4, -14], shadowExtent: 18 }, atmo: atmo({ bg: '#8a8678', fog: ['#8a8678', 10, 70], envI: .3 }) });
} };

const BC034 = { name: 'Tường gạch phố cổ ẩm ướt', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05060a', '#1a1c22', '#050506', 0, [.3, .3, 1]));
  const wall = M.std(K, 'stone', '#ffffff', { map: T.brick(K, '#5a2a22', [4, 3], { damp: 1 }), rough: .7 }); G.add(K.box(14, 6, .5, wall, 0, 3, -2.3));
  G.add(K.box(14, .3, .55, K.mat('stone', '#3a3432'), 0, .15, -2.28)); // chân tường
  G.add(floorPlane(K, 14, 8, M.wet(K, '#3a3836', T.cobble(K, '#4a4846', [5, 3], 1), .25)).translateY(-(1.6)));
  G.add(K.box(14, .16, 1.2, K.mat('stone', '#5a5652'), 0, .08, -1.45)); // vỉa hè
  // ống thoát nước + vệt ẩm, cửa gỗ cũ, cửa sổ chắn song
  G.add(K.cyl(.06, .06, 6, K.mat('metal', '#2a2a2a'), 3.6, 3, -2.0, 8)); G.add(K.cyl(.09, .06, .3, K.mat('metal', '#2a2a2a'), 3.6, .3, -1.95, 8));
  const dmp = plane(K, 1.4, 4, new THREE.MeshBasicMaterial({ map: T.fog(K), color: '#000', transparent: true, opacity: .5, depthWrite: false }), 3.6, 2.4, -2.04); G.add(dmp);
  const dr = door(K, 1.0, 2.2, '#2a2420'); dr.position.set(-4.4, .16, -2.02); G.add(dr);
  const wp = windowPane(K, .9, 1.1, { glow: '#0c0e10', cols: 1, rows: 1 }); wp.position.set(-1.6, 3.6, -2.02); G.add(wp); for (let i = 0; i < 5; i++) G.add(K.box(.025, 1.1, .03, K.mat('metal', '#1a1a1a'), -1.95 + i * .18, 3.6, -1.95));
  // đèn gas trên giá tường
  const br = new THREE.Group(); br.position.set(1.4, 3.3, -2.0); br.add(K.box(.04, .04, .6, K.mat('metal', '#1a1a1a'), 0, 0, .3)); const lp = gasLamp(K, { h: .02, I: 9, dist: 10, shadow: true, color: '#ffc070' }); lp.position.set(0, -.2, .6); br.add(lp); G.add(br);
  G.add(plane(K, 3, 1.6, new THREE.MeshBasicMaterial({ map: T.fog(K), color: '#c87a3a', transparent: true, opacity: .15, depthWrite: false, blending: THREE.AdditiveBlending }), 1.4, 2.8, -2.0)); // quầng sáng trên tường
  G.add(rainfall(K, { n: 900, area: [10, 6, 5], c: [0, 0, .5], speed: 9, op: .14, len: .25 })); hemi(G, '#4a5468', '#141010', .35);
  return finish(G, { view: { pos: [.6, 1.55, 4.2], aim: [-.2, 2.0, -2.3], fov: 46 }, ownLights: true, times: [0, 1.1], aper: 5, atmo: atmo({ fog: ['#121214', 8, 30], envI: .15 }) });
} };

const BC035 = { name: 'Hiệu thuốc Mỹ 1982', build(K, o = {}) {
  const G = new THREE.Group(), W = 10, D = 12, H = 3.1; G.add(room(K, { w: W, d: D, h: H, wall: K.mat('stone', '#d8d0bc'), floor: M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#e8e4d8', '#3a3a3a', [8, 10], '#8a8a84'), rough: .3 }), ceil: K.mat('stone', '#e8e6e0'), z: -3 }));
  const cols = ['#d83a3a', '#3a6ad8', '#f0f0ea', '#e8b030', '#3aa060', '#8a5ac8', '#e87a3a'];
  // kệ thuốc treo tường sau quầy
  const back = new THREE.Group(); back.position.set(0, 0, -8.7); const wm = K.mat('wood', '#c8b894'); back.add(K.box(8, 2.6, .4, wm, 0, 1.3, 0)); const it = [], rr = K.rng(5);
  for (let l = 0; l < 6; l++) { back.add(K.box(7.8, .03, .42, wm, 0, .3 + l * .4, .02)); for (let k = 0; k < 60; k++) { const h = .1 + rr() * .14; if (rr() < .85) it.push({ p: [-3.8 + k * .128, .315 + l * .4 + h / 2, .1], s: [.08 + rr() * .03, h, .1], c: cols[(rr() * 7) | 0] }); } }
  back.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('plastic', '#ffffff'), it)); G.add(back);
  G.add(plane(K, 3.4, .6, M.glow('#ffffff', { tm: false, map: T.sign(K, 'rx', 'PHARMACY  Rx', { bg: '#f4f0e4', fg: '#1a4a8a', glow: false, w: 768, h: 128, font: 'bold 76px "DejaVu Serif"' }) }), 0, 2.75, -8.48));
  // quầy dược sĩ + máy tính tiền, giá thuốc giữa phòng
  const ct = new THREE.Group(); ct.position.set(0, 0, -6.6); ct.add(K.box(6, 1.0, .7, K.mat('plastic', '#a89878'), 0, .5, 0)); ct.add(K.box(6.1, .05, .8, K.mat('plastic', '#e8e0cc'), 0, 1.02, 0)); ct.add(K.box(.45, .3, .4, K.mat('plastic', '#4a4a48'), 1.8, 1.2, 0)); ct.add(K.box(.3, .08, .02, M.glow('#40ff70', { tm: false }), 1.8, 1.3, .21)); G.add(ct);
  for (const x of [-3, 0, 3]) { const sh = new THREE.Group(); sh.position.set(x, 0, -2.6); sh.add(K.box(.8, 1.5, 3.6, K.mat('metal', '#d0d0c8'), 0, .75, 0)); const its = [], r2 = K.rng(x + 9);
    for (const sx of [-1, 1]) for (let l = 0; l < 4; l++) for (let k = 0; k < 14; k++) { const h = .1 + r2() * .15; its.push({ p: [sx * .44, .14 + l * .35 + h / 2, -1.7 + k * .25], s: [.06, h, .16], c: cols[(r2() * 7) | 0] }); }
    sh.add(inst(K, new THREE.BoxGeometry(1, 1, 1), K.mat('plastic', '#ffffff'), its)); G.add(sh); }
  for (let i = 0; i < 3; i++) for (const x of [-2.5, 2.5]) { const tl = tubeLight(K, { len: 1.8, color: '#f0f6ff', I: 2.6, dist: 7 }); tl.position.set(x, H - .04, -1 - i * 3); G.add(tl); }
  hemi(G, '#f0f0e8', '#8a8478', .45);
  return finish(G, { view: { pos: [3.6, 1.65, 2.6], aim: [-.6, 1.1, -7.6], fov: 50 }, ownLights: true, aper: 6, atmo: atmo({ bg: '#000', envI: .3 }) });
} };

const BC036 = { name: 'Ga tàu Dijon & toa hạng nhất đêm 1890', async build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#05060a', '#1a1c24', '#050506', .3, [.3, .4, 1]));
  G.add(floorPlane(K, 40, 120, M.std(K, 'stone', '#ffffff', { map: T.noise(K, 'ballast', '#3a3632', 16, [10, 30]) })).translateY(-(-30)));
  const pf = M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#6a645a', '#5a5650', [4, 40], '#3a3632') }); G.add(K.box(6, .9, 100, pf, -5.5, .45, -30)); G.add(K.box(.3, .92, 100, K.mat('stone', '#8a8478'), -2.6, .46, -30));
  for (const rx of [-.72, .72]) G.add(K.box(.07, .14, 120, K.mat('metal', '#5a5048', { rough: .4 }), rx, .2, -30)); G.add(inst(K, new THREE.BoxGeometry(2.4, .12, .22), K.mat('wood', '#2a2018'), Array.from({ length: 160 }, (_, i) => ({ p: [0, .07, 20 - i * .62] }))));
  // mái vòm khung sắt + kính
  const iron = K.mat('metal', '#4a4c52', { rough: .5 }); const arches = [];
  for (let i = 0; i < 12; i++) arches.push({ p: [-1.5, 7, 12 - i * 8] }); const archGeo = new THREE.TorusGeometry(11, .18, 6, 30, Math.PI); G.add(inst(K, archGeo, iron, arches));
  const cols2 = []; for (let i = 0; i < 12; i++) for (const sx of [-12.5, 9.5]) cols2.push({ p: [sx, 3.5, 12 - i * 8] }); G.add(inst(K, new THREE.CylinderGeometry(.14, .18, 7, 8), iron, cols2));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 96, 30, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#3a4658', emissive: '#0e121a', roughness: .35, metalness: .2, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })); roof.rotation.x = Math.PI / 2; roof.position.set(-1.5, 7, -32); G.add(roof);
  const purl = []; for (let k = 1; k < 10; k++) { const a = k / 10 * Math.PI; purl.push({ p: [-1.5 + Math.cos(a) * 11, 7 + Math.sin(a) * 11, -32] }); } G.add(inst(K, new THREE.BoxGeometry(.12, .12, 96), iron, purl));
  // đèn hồ quang treo dưới mái (ga lớn châu Âu 1880s–1890s) chiếu sáng khung sắt
  for (let i = 0; i < 5; i++) { const z = 4 - i * 12, lg = new THREE.Group(); lg.position.set(-2.5, 0, z); lg.add(K.cyl(.012, .012, 6.5, iron, 0, 14.6, 0, 4)); lg.add(K.cyl(.05, .35, .3, iron, 0, 11.3, 0, 10)); const gl = K.sph(.22, M.glow('#f4ecd8', { tm: false }), 0, 11.0, 0, 12); lg.add(gl); lg.add(bulb(K, '#f0e4c8', .02, 1.6).translateY(11)); lg.add(pointL('#f0e0c0', 26, 26, [0, 10.8, 0], { decay: 1.3, shadow: i === 1 })); G.add(lg); }
  dirL(G, '#7a8ab0', .5, [6, 20, 10], { target: [-2, 0, -20], ext: 30, shadow: false });
  // tường nhà ga đá bên trái, cửa sổ vòm sáng ấm
  const wallM = M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#8a8070', [6, 2]) }); G.add(K.box(.5, 7, 100, wallM, -8.6, 3.5, -30));
  for (let i = 0; i < 10; i++) { const z = 6 - i * 9; G.add(plane(K, 1.4, 2.6, M.glow(i % 3 === 1 ? '#1a1a1e' : '#ffc070', { tm: i % 3 === 1 }), -8.34, 2.4, z, 0, Math.PI / 2)); G.add(K.box(.12, .2, 1.7, K.mat('stone', '#b0a690'), -8.3, 3.8, z)); }
  // đèn gas sân ga + biển ga
  for (let i = 0; i < 6; i++) { const l = gasLamp(K, { h: 3.4, I: 14, dist: 14, shadow: i === 1, color: '#ffc070' }); l.position.set(-4.2, .9, 3 - i * 9); G.add(l); }
  const sg = plane(K, 2.6, .5, M.glow('#ffffff', { map: T.sign(K, 'dijon', 'DIJON', { bg: '#1a2a44', fg: '#f0e8d0', glow: false, font: 'bold 80px "DejaVu Serif"', border: '#c8b070' }) }), -5.5, 3.6, -2, 0, Math.PI / 2); G.add(sg); G.add(K.box(.06, 2.7, .06, iron, -5.5, 2.3, -3.2)); G.add(K.box(.06, 2.7, .06, iron, -5.5, 2.3, -.8));
  G.add(K.box(.5, .45, 1.8, K.mat('wood', '#4a3020'), -6.8, 1.12, 2)); // ghế băng
  // toa tàu (PT002 nếu có) + ánh cửa sổ toa
  try { const tr = await K.get('PT002'); tr.object.position.set(0, .26, -18); G.add(tr.object); } catch (e) { const c = new THREE.Group(); c.add(K.box(2.8, 3, 16, K.mat('wood', '#3a2418'), 0, 2.2, -16)); G.add(c); }
  for (let i = 0; i < 6; i++) G.add(pointL('#ffb860', 1.6, 4, [-1.8, 2.4, -6 - i * 3.5]));
  G.add(fogLayers(K, { n: 14, area: [20, 80], y: [1, 7], size: [12, 4], color: '#c8c0b0', op: .14, c: [0, -30] })); hemi(G, '#5a6070', '#181410', .6);
  return finish(G, { view: { pos: [-4.8, 2.55, 9], aim: [-1.4, 3.4, -20], fov: 52 }, ownLights: true, times: [0, 3], aper: 4, atmo: atmo({ fog: ['#22222a', 18, 100], envI: .18 }) });
} };

const BC037 = { name: 'Xưởng chế tạo máy quay phim 1888', build(K, o = {}) {
  const G = new THREE.Group(), W = 7, D = 6, H = 3.4; const brick = M.std(K, 'stone', '#ffffff', { map: T.brick(K, '#7a4a38', [3, 1.5]) });
  G.add(room(K, { w: W, d: D, h: H, wall: brick, floor: M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#5a4430', [3, 3]) }), ceil: K.mat('wood', '#4a3626') }));
  for (let i = 0; i < 4; i++) G.add(K.box(W, .16, .2, K.mat('wood', '#3a2a1c'), 0, H - .08, -D / 2 + .7 + i * 1.5));
  // cửa sổ lớn nhìn ra vườn (ánh ngày)
  const win = windowPane(K, 2.6, 2.0, { glow: '#d8ecd0', cols: 4, rows: 3 }); win.position.set(.3, 1.85, -D / 2 + .03); G.add(win);
  const garden = plane(K, 12, 6, M.glow('#ffffff', { map: S.tex(K, 'garden', 256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8f0f0'); gr.addColorStop(.55, '#c8d8c0'); gr.addColorStop(.56, '#6a8a4a'); gr.addColorStop(1, '#4a6a34'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = K.rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${40 + r() * 40},${80 + r() * 50},${40 + r() * 20},.9)`; g.beginPath(); g.arc(r() * w, h * .5 + r() * 14, 8 + r() * 16, 0, 6.3); g.fill(); } }) }), .3, 2, -D / 2 - 2.5); G.add(garden);
  G.add(new THREE.DirectionalLight('#fff4e0', 0)); const sunL = new THREE.DirectionalLight('#fff0d8', 3.2); sunL.position.set(1.5, 4.5, -8); sunL.target.position.set(-.5, 0, 1); sunL.castShadow = true; sunL.shadow.mapSize.set(1024, 1024); Object.assign(sunL.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 20 }); G.add(sunL); G.add(sunL.target);
  // bàn thợ + bánh răng, ống kính, hộp máy quay gỗ
  const wb = table(K, { w: 2.6, d: .9, h: .9, color: '#5a4028' }); wb.position.set(.3, 0, -1.6); G.add(wb); const brass = K.mat('metal', '#b8943a', { rough: .3 }), steel = K.mat('metal', '#8a8c90', { rough: .35 });
  for (const [x, z, r, n] of [[-.6, -1.4, .14, 18], [-.3, -1.75, .09, 14], [.1, -1.45, .2, 24], [-.85, -1.8, .06, 10]]) { const gear = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .025, n * 2), brass); gear.position.set(x, .915, z); const tth = []; for (let k = 0; k < n; k++) { const a = k / n * 6.28; tth.push({ p: [x + Math.cos(a) * r, .915, z + Math.sin(a) * r], r: [0, -a, 0] }); } G.add(gear); G.add(inst(K, new THREE.BoxGeometry(.025, .025, .02), brass, tth)); }
  const cam = new THREE.Group(); cam.position.set(.9, .9, -1.55); cam.rotation.y = -.5; cam.add(K.box(.36, .32, .5, K.mat('wood', '#7a5030'), 0, .16, 0)); cam.add(K.cyl(.07, .08, .14, brass, 0, .17, .31, 16).rotateX(Math.PI / 2)); cam.add(new THREE.Mesh(new THREE.CircleGeometry(.055, 16), new THREE.MeshPhysicalMaterial({ color: '#203040', roughness: .05, metalness: .5 })).translateY(.17).translateZ(.385)); cam.add(K.cyl(.012, .012, .12, steel, .2, .2, 0, 6).rotateZ(Math.PI / 2)); G.add(cam);
  for (let i = 0; i < 3; i++) G.add(K.sph(.04 + i * .012, new THREE.MeshPhysicalMaterial({ color: '#c8e0e8', roughness: .05, transmission: 0, transparent: true, opacity: .6 }), -.1 + i * .14, .93, -1.95, 14).scale.set(1, .5, 1) && G.children[G.children.length - 1] || G);
  G.add(K.cyl(.12, .14, .5, steel, 1.2, .25, -2.2, 12)); // máy tiện nhỏ chân
  // dụng cụ treo tường + bản vẽ
  const tools = []; for (let i = 0; i < 9; i++) tools.push({ p: [-1 + i * .22, 1.55 + (i % 3) * .05, -D / 2 + .04], s: [1, .8 + (i % 4) * .15, 1] }); G.add(inst(K, new THREE.BoxGeometry(.03, .35, .02), steel, tools));
  G.add(plane(K, .6, .45, new THREE.MeshStandardMaterial({ map: T.paper(K, 'draw', 8), roughness: .9 }), -2.6, 1.7, -D / 2 + .02)); G.add(plane(K, .5, .38, new THREE.MeshStandardMaterial({ map: T.paper(K, 'draw2', 6), roughness: .9 }), -2.0, 1.85, -D / 2 + .02));
  const st = chair(K, { color: '#4a3020', back: false }); st.position.set(.1, 0, -.9); G.add(st);
  G.add(motes(K, { n: 300, area: [3, 2, 3], c: [0, 1.4, -1], size: .012, op: .55 })); hemi(G, '#d8dcd0', '#4a3a2a', .45);
  return finish(G, { view: { pos: [2.4, 1.6, 1.6], aim: [-.3, 1.05, -1.9], fov: 50 }, ownLights: true, aper: 7, atmo: atmo({ bg: '#000', envI: .3 }) });
} };

const BC038 = { name: 'Phố đá lát sương mù thế kỷ 19 (London)', build(K, o = {}) {
  const G = new THREE.Group(); G.add(night('#0a0a08', '#3a3220', '#0a0906', 0, [.3, .3, 1]));
  G.add(floorPlane(K, 7, 70, M.wet(K, '#3a3834', T.cobble(K, '#4e4a44', [4, 40], 1), .3)).translateY(-(-25)));
  for (const sx of [-1, 1]) G.add(K.box(1.6, .14, 70, K.mat('stone', '#5a564e'), sx * 4.3, .07, -25));
  // dãy nhà gạch liền kề 3 tầng, cửa sổ khung trắng, ống khói
  for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) { const z = 6 - i * 6.5, x = sx * 8.1; const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = -sx * Math.PI / 2;
    const fl = 3; const bm = M.std(K, 'stone', '#ffffff', { map: T.brick(K, ['#5a3a2a', '#4a3424', '#6a4430'][(i + (sx > 0 ? 1 : 0)) % 3], [3, 3]) }); h.add(K.box(6.4, fl * 3.1, 6, bm, 0, fl * 1.55, -3));
    for (let f = 0; f < fl; f++) for (let k = 0; k < 2; k++) { const lit = ((i * 7 + f * 3 + k + (sx > 0 ? 2 : 0)) % 5) === 0; const w = windowPane(K, .9, 1.4, { glow: lit ? '#ffc070' : '#14161a', frame: '#c8c0b0', cols: 2, rows: 2 }); w.position.set(-1.4 + k * 2.8, f * 3.1 + (f === 0 ? 1.5 : 1.7), .02); h.add(w); }
    const dr = door(K, .95, 2.2, ['#1a2420', '#2a1a1a', '#1a1a24'][i % 3], { frame: '#c8c0b0' }); dr.position.set(0, .14, .02); h.add(dr); h.add(K.box(1.1, .5, .8, K.mat('stone', '#3a3632'), 1.6 * 0 + 2.6, fl * 3.1 + .9, -1)); for (let c = 0; c < 4; c++) h.add(K.cyl(.08, .08, .4, K.mat('stone', '#6a4a3a'), 2.3 + c * .2, fl * 3.1 + 1.35, -1, 6));
    h.add(K.box(6.6, .25, .3, K.mat('stone', '#3a3630'), 0, fl * 3.1 + .1, .1)); G.add(h); }
  for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1, l = gasLamp(K, { h: 3.2, I: 10, dist: 13, shadow: i < 2, color: '#ffb850' }); l.position.set(sx * 3.7, .14, 3 - i * 9); G.add(l); }
  G.add(fogLayers(K, { n: 22, area: [12, 60], y: [.3, 6], size: [10, 5], color: '#a89060', op: .3, c: [0, -22] })); hemi(G, '#6a6048', '#141008', .38);
  return finish(G, { view: { pos: [1.2, 1.6, 9], aim: [-.6, 2.3, -14], fov: 44 }, ownLights: true, times: [0, 3], aper: 4, atmo: atmo({ fog: ['#4a3e28', 4, 42], envI: .1 }) });
} };

// nhà gỗ ván ngang 2 tầng có hiên trước (Mỹ nông thôn)
function farmhouse(K, { color = '#e8e4d8', trim = '#f4f2ea', roofC = '#3a3a3a', lit = [true, false, false, true] } = {}) { const h = new THREE.Group(); const sid = M.std(K, 'wood', '#ffffff', { map: S.tex(K, 'clap' + color, 128, 128, (g, w, hh) => { g.fillStyle = color; g.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 10) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + 8, w, 2); } }, [3, 3]) });
  h.add(K.box(8, 6, 7, sid, 0, 3.4, 0)); const rf = gableRoof(K, 8, 7, 2.6, K.mat('stone', roofC), .4); rf.rotation.y = Math.PI / 2; rf.position.y = 6.4; h.add(rf); h.add(K.box(8, .4, 7, K.mat('stone', '#6a645a'), 0, .2, 0));
  const g1 = gableWall(K, 7, 2.6, sid); g1.position.set(0, 6.4, 3.5); h.add(g1); h.add(K.box(.6, 1.4, .6, K.mat('stone', '#6a3a2a'), 2.4, 8.4, -1));
  let k = 0; for (const [x, y] of [[-2.4, 2], [2.4, 2], [-2.4, 4.9], [2.4, 4.9]]) { const w = windowPane(K, 1.0, 1.5, { glow: lit[k++] ? '#ffc878' : '#1a2028', frame: trim, cols: 2, rows: 2 }); w.position.set(x, y, 3.52); h.add(w); for (const s of [-1, 1]) h.add(K.box(.35, 1.6, .04, K.mat('wood', '#2a3a30'), x + s * .72, y, 3.53)); }
  const d = door(K, 1, 2.2, '#5a3a2a', { frame: trim }); d.position.set(0, .4, 3.52); h.add(d);
  // hiên trước: sàn, cột, mái
  h.add(K.box(8.6, .2, 2.6, K.mat('wood', '#8a7a64'), 0, .5, 4.8)); for (const x of [-4, -1.4, 1.4, 4]) h.add(K.box(.18, 2.7, .18, K.mat('wood', trim), x, 1.95, 5.95)); h.add(K.box(8.8, .15, 2.9, K.mat('stone', roofC), 0, 3.35, 4.9).rotateX(.08));
  h.add(K.box(8.6, .08, .06, K.mat('wood', trim), 0, 1.3, 5.95)); for (let i = 0; i < 2; i++) h.add(K.box(1.4, .2, .6, K.mat('wood', '#8a7a64'), 0, .3 - i * .15, 6.2 + i * .4));
  return h; }
const BC039 = { name: 'Nhà gỗ nông thôn Mỹ (ngoại cảnh)', build(K, o = {}) {
  const dusk = o.time !== 'day'; const G = new THREE.Group(); G.add(dusk ? skyDome('#2a3450', '#c88a60', '#2a2a30', [-.8, .06, -1], '#ffb070', .04) : skyDome('#6a9ad0', '#d8e4ea', '#8aa0a8', [.5, .5, -1], '#fff4d8', .03));
  G.add(terrain(K, { size: 140, seg: 100, cz: -20, h: (x, z) => fbm2(x * .03, z * .03, 2) * 1.2 - 0.6, mat: K.mat('ground', '#ffffff'), col: (x, z) => { const n = vnoise(x * .3, z * .3, 2) * .05; return [.26 + n, .34 + n, .16]; } }));
  const fh = farmhouse(K); fh.position.set(0, -.15, -12); G.add(fh);
  G.add(fence(K, [-12, -2], [-2, -2], { h: .9, color: '#e8e4d8' })); G.add(fence(K, [2, -2], [12, -2], { h: .9, color: '#e8e4d8' }));
  G.add(K.box(1.2, .03, 9, K.mat('ground', '#7a6a50'), 0, -.12, -6.5)); // lối đi đất
  G.add(roundTrees(K, [[-10, 0, -14, 2.2, 0], [11, 0, -16, 2.6, 1], [-16, 0, -26, 2.8, 2], [18, 0, -30, 2.4, 3]], { color: '#3a4a28' }));
  G.add(bareTrees(K, [[8, 0, -4, 1.6, 1]], { color: '#3a3430', seed: 5 }));
  G.add(grass(K, scatter(900, 4, r => [(r() - .5) * 30, -.1, 4 - r() * 14, .6 + r() * .5]), '#5a6a34', .3));
  const mb = new THREE.Group(); mb.position.set(3, 0, -1.4); mb.add(K.box(.08, 1.1, .08, K.mat('wood', '#4a3a2a'), 0, .55, 0)); mb.add(K.box(.25, .25, .5, K.mat('metal', '#3a3a3a'), 0, 1.2, 0)); G.add(mb);
  if (dusk) { G.add(pointL('#ffc070', 4, 10, [0, 3, -6.6], {})); }
  return finish(G, { view: { pos: [4.5, 1.6, 6], aim: [0, 3.2, -12], fov: 44 }, env: dusk ? 'fog' : 'day', times: [0, 2], aper: 3,
    light: dusk ? { sun: '#ffb070', sunI: 1.4, sunDir: [-16, 4, -10], fill: .55, sky: '#7a7a9a', ground: '#3a3020', rim: '#ffa060', rimI: .8, rimDir: [-10, 3, -12], shadowExtent: 24 } : { sun: '#fff4e0', sunI: 2.4, sunDir: [10, 14, 8], fill: .8, sky: '#c8daf0', ground: '#5a6040', shadowExtent: 24 },
    atmo: atmo({ fog: dusk ? ['#7a6a6a', 30, 160] : ['#c8d4dc', 40, 220], envI: .3 }) });
} };

const BC040 = { name: 'Nội thất căn hộ Nhật Bản đêm 2000', build(K, o = {}) {
  const G = new THREE.Group(), W = 5, D = 5.4, H = 2.4; G.add(room(K, { w: W, d: D, h: H, wall: M.std(K, 'stone', '#ffffff', { map: T.plaster(K, '#cfc8b8', [2, 1], 22) }), floor: M.std(K, 'wood', '#ffffff', { map: T.planks(K, '#8a6a48', [2, 3], { n: 10 }) }), ceil: K.mat('stone', '#d8d4cc') }));
  // khu chiếu tatami + cửa kéo
  const tat = S.tex(K, 'tatami', 128, 256, (g, w, h) => { g.fillStyle = '#a8a468'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(80,80,40,${.1 + (x % 6) * .02})`; g.fillRect(x, 0, 1, h); } g.fillStyle = '#2a3a2a'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); });
  for (const [x, z, r] of [[-1.6, -1.7, 0], [-.7, -1.7, 0], [-1.15, -.3, Math.PI / 2]]) G.add(plane(K, .9, 1.8, new THREE.MeshStandardMaterial({ map: tat, roughness: .9 }), x, .015, z, -Math.PI / 2, 0).rotateZ(r));
  const shoji = S.tex(K, 'shoji', 128, 256, (g, w, h) => { g.fillStyle = '#e8e2d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a4630'; for (let x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 4, h); for (let y = 0; y <= h; y += 32) g.fillRect(0, y - 2, w, 4); });
  for (const x of [-1.7, -.8]) G.add(plane(K, .9, 1.9, new THREE.MeshStandardMaterial({ map: shoji, roughness: .9, emissive: '#404858', emissiveIntensity: .25 }), x, .95, -D / 2 + .03));
  // bàn máy tính + màn CRT phát sáng (nguồn sáng chính)
  const dk = table(K, { w: 1.2, d: .6, h: .72, color: '#c8c0b0' }); dk.position.set(1.4, 0, -2.2); G.add(dk);
  const crt = new THREE.Group(); crt.position.set(1.4, .72, -2.3); crt.add(K.box(.42, .38, .42, K.mat('plastic', '#d8d4c8'), 0, .21, 0)); crt.add(plane(K, .34, .27, M.glow('#9ac0ff', { tm: false }), 0, .23, .215)); crt.add(K.box(.4, .03, .14, K.mat('plastic', '#d8d4c8'), 0, .015, .34)); crt.add(K.box(.2, .32, .4, K.mat('plastic', '#d0ccc0'), .45, .16, -.05));
  const scr = spotL('#a8c8ff', 7, 6, [0, .23, .3], [0, -.6, 2.5], 1.1, { shadow: true, pen: .9 }); crt.add(scr); crt.add(scr.target); crt.add(pointL('#8ab0ff', 1.4, 3, [0, .3, .5])); G.add(crt);
  const ch = chair(K, { color: '#2a2a2c', metal: true }); ch.position.set(1.3, 0, -1.6); ch.rotation.y = Math.PI + .3; G.add(ch);
  // tủ lạnh nhỏ, bàn thấp kotatsu, rèm cửa sổ ban công
  G.add(K.box(.6, 1.4, .6, K.mat('plastic', '#e8e6e0'), W / 2 - .35, .7, .8)); G.add(K.box(.03, .5, .03, K.mat('metal', '#8a8a8a'), W / 2 - .67, .95, .65)); G.add(plane(K, .04, .04, M.glow('#40ff60', { tm: false }), W / 2 - .66, 1.25, .55));
  const kt = table(K, { w: .9, d: .9, h: .38, color: '#7a5a3a' }); kt.position.set(-.6, 0, .6); G.add(kt); G.add(K.box(1.3, .02, 1.3, K.mat('cloth', '#8a4a3a'), -.6, .34, .6));
  const win = windowPane(K, 1.6, 1.8, { glow: '#2a3448', cols: 2, rows: 1 }); win.position.set(-W / 2 + .02, 1.1, .8); win.rotation.y = Math.PI / 2; G.add(win);
  for (const z of [-.15, 1.75]) G.add(plane(K, .5, 2.0, K.mat('cloth', '#5a6a7a'), -W / 2 + .1, 1.05, z, 0, Math.PI / 2));
  hemi(G, '#3a4460', '#141210', .22);
  return finish(G, { view: { pos: [-1.2, 1.4, 2.4], aim: [1.0, .9, -2.2], fov: 50 }, ownLights: true, aper: 7, atmo: atmo({ bg: '#000', envI: .1 }) });
} };

// ================================================================== LÔ 3 · BC041–BC045
// dãy cửa hàng mặt phố thị trấn nhỏ (gạch/gỗ, mặt tiền giả, mái hiên)
function storefront(K, key, { w = 7, h = 7, wood = false, color = '#6a3a2c', name = 'GENERAL STORE', lit = true } = {}) { const g = new THREE.Group();
  const mat = wood ? M.std(K, 'wood', '#ffffff', { map: S.tex(K, 'clap' + color, 128, 128, (c, W, H) => { c.fillStyle = color; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 10) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, y + 8, W, 2); } }, [2, 3]) }) : M.std(K, 'stone', '#ffffff', { map: T.brick(K, color, [2, 2]) });
  g.add(K.box(w, h, 9, mat, 0, h / 2, -4.5)); g.add(K.box(w + .2, .5, .4, K.mat('wood', '#2a2420'), 0, h - .25, .1));
  g.add(plane(K, w * .7, .7, M.glow('#ffffff', { map: T.sign(K, 'sf' + key, name, { bg: '#e8dcc0', fg: '#2a1a10', glow: false, w: 768, h: 96, font: 'bold 62px "DejaVu Serif"' }) }), 0, h - 1.1, .03));
  g.add(plane(K, w * .62, 2.1, M.glow(lit ? '#ffcc80' : '#1a1e22', { tm: !lit }), -.3, 1.45, .02)); g.add(K.box(w * .64, .08, .1, K.mat('wood', '#2a2420'), -.3, 2.55, .05)); g.add(K.box(w * .64, .4, .1, K.mat('wood', '#3a2a20'), -.3, .2, .05));
  const d = door(K, .95, 2.3, '#3a2a20'); d.position.set(w * .38, 0, .03); g.add(d);
  const aw = K.box(w, .06, 1.8, K.mat('cloth', ['#6a2a24', '#2a4a3a', '#5a4a2a'][key.length % 3]), 0, 3.1, .9); aw.rotation.x = .25; g.add(aw);
  for (let k = 1; k <= 2; k++) for (const x of [-w / 3, 0, w / 3]) if (h > 5) { const wp = windowPane(K, .8, 1.2, { glow: (x + k) % 2 ? '#1a1e22' : '#ffc878', frame: '#d8d0c0', cols: 2, rows: 2 }); wp.position.set(x, 3.4 + k * 1.5 - 1.1, .03); g.add(wp); }
  return g; }
const BC041 = { name: 'Phố chính thị trấn nhỏ Mỹ (1880–1946)', async build(K, o = {}) {
  const era = o.era || 1930, dirt = era < 1915; const G = new THREE.Group(); G.add(skyDome('#3a4a6a', '#e0a878', '#2a2a2a', [.8, .06, -1], '#ffb878', .05));
  G.add(floorPlane(K, 12, 90, dirt ? M.std(K, 'ground', '#ffffff', { map: T.noise(K, 'dirt', '#6a5a44', 20, [6, 40]) }) : M.std(K, 'stone', '#ffffff', { map: T.noise(K, 'asph2', '#3a3a3a', 12, [6, 40]), rough: .7 })).translateY(-(-30)));
  G.add(floorPlane(K, 200, 200, K.mat('ground', '#4a4a32'), -.02));
  for (const sx of [-1, 1]) G.add(K.box(3, .25, 90, dirt ? K.mat('wood', '#6a5a44') : K.mat('stone', '#7a766e'), sx * 7.5, .125, -30));
  const names = [['GENERAL STORE', false, '#6a3a2c'], ['BANK', false, '#7a6a5a'], ['HARDWARE', true, '#8a7a5a'], ['DRUG STORE', false, '#5a3428'], ['HOTEL', true, '#c8c0a8'], ['BARBER', true, '#6a7a7a'], ['POST OFFICE', false, '#7a5040'], ['CAFE', true, '#a89878'], ['FEED & SEED', true, '#8a6a4a'], ['THEATER', false, '#6a2a2a']];
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const [n, wd, c] = names[(i * 2 + (sx > 0 ? 1 : 0)) % 10]; const h = 6 + ((i * 3 + (sx > 0 ? 1 : 0)) % 3) * 1.5; const sf = storefront(K, n + sx + i, { w: 7.6, h, wood: wd, color: c, name: n, lit: (i + (sx > 0 ? 1 : 0)) % 2 === 0 }); sf.position.set(sx * 9, .25, 2 - i * 8); sf.rotation.y = -sx * Math.PI / 2; G.add(sf); }
  for (let i = 0; i < 4; i++) { const l = gasLamp(K, { h: 3.6, I: 8, dist: 12, color: dirt ? '#ffb860' : '#ffd8a0', shadow: i === 0 }); l.position.set((i % 2 ? 1 : -1) * 6.3, .25, 1 - i * 10); G.add(l); }
  const poles = []; for (let i = 0; i < 6; i++) poles.push({ p: [6.6, 4, 4 - i * 9] }); if (!dirt) { G.add(inst(K, new THREE.CylinderGeometry(.11, .14, 8, 7), K.mat('wood', '#3a2e24'), poles)); for (let i = 0; i < 5; i++) G.add(wire(K, [6.6, 7.6, 4 - i * 9], [6.6, 7.6, -5 - i * 9], .3, '#111')); }
  if (dirt) { try { const wg = await K.get('PT010'); wg.object.position.set(-3, 0, -8); G.add(wg.object); } catch (e) { } }
  else { const car = await vehicle(K, 'PT011', { style: 'old', color: '#1a1a1c' }); car.position.set(-4.6, 0, -7); G.add(car); }
  G.add(fogLayers(K, { n: 8, area: [20, 60], y: [1, 5], size: [12, 4], color: '#c8a888', op: .14, c: [0, -30] }));
  return finish(G, { view: { pos: [2.2, 1.7, 10], aim: [-1, 3, -20], fov: 46 }, env: 'fog', times: [0, 2], aper: 3,
    light: { sun: '#ffc890', sunI: 1.6, sunDir: [14, 5, -10], fill: .6, sky: '#8a8aa8', ground: '#3a3020', rim: '#ffb070', rimI: .8, rimDir: [12, 4, -14], shadowExtent: 30 }, atmo: atmo({ fog: ['#9a8478', 30, 160], envI: .3 }) });
} };

const BC042 = { name: 'Bãi biển Rosses Point (Ireland)', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#8a949c', '#d8dcdc', '#7a8288', [.3, .25, 1], '#f0f0e8', .02));
  const beach = (x, z) => z * .025 + fbm2(x * .05, z * .05, 3) * .4 + Math.sin(x * .8 + z * .3) * .02; const y0 = beach(0, 0), H = (x, z) => beach(x, z) - y0;
  G.add(terrain(K, { size: 140, seg: 140, cz: -30, h: H, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x * .4, z * .4, 2) * .04, wet = z < -18 ? .7 : 1; return [(.42 + n) * wet, (.38 + n) * wet, (.3 + n) * wet]; } }));
  G.add(sea(K, { size: 500, seg: 90, color: '#5a6a70', amp: .15, rough: .35, y: H(0, -30) - .15, c: [0, -270] }));
  // núi đá Benbulben xa (đỉnh phẳng, vách gân)
  G.add(terrain(K, { size: 500, sz: 140, seg: 80, cz: -420, cx: 60, h: (x, z) => -2 + Math.max(0, Math.min(1, (60 - Math.abs(z + 420)) / 25)) * Math.max(0, Math.min(1, (180 - Math.abs(x - 60)) / 60)) * (60 + fbm2(x * .05, 1, 2) * 8 - Math.abs(Math.sin(x * .15)) * 1.2), mat: K.mat('ground', '#4a5a4a') }));
  // cồn cỏ marram phía sau + đá, rong biển dạt
  G.add(grass(K, scatter(1600, 5, r => { const x = (r() - .5) * 60, z = 6 + r() * 14; return [x, H(x, z), z, 1 + r() * .6]; }), '#8a8a5a', .55));
  G.add(rocks(K, scatter(30, 7, r => { const x = 8 + r() * 30, z = -4 - r() * 20; return [x, H(x, z) - .15, z, .4 + r() * 1.4, .5]; }), '#4a4a48'));
  G.add(inst(K, new THREE.TorusGeometry(.25, .04, 4, 8), K.mat('foliage', '#2a3020'), scatter(60, 9, r => { const x = (r() - .5) * 40, z = -14 - r() * 6; return { p: [x, H(x, z) + .02, z], r: [-Math.PI / 2, 0, r() * 6], s: .6 + r() }; }), { cast: false }));
  const mk = new THREE.Group(); mk.position.set(-14, H(-14, -24), -24); mk.add(K.cyl(.5, .7, 3.5, K.mat('stone', '#d8d8d0'), 0, 1.75, 0, 12)); mk.add(K.cyl(.1, .1, 2, K.mat('metal', '#3a3a3a'), 0, 4.5, 0, 6)); G.add(mk); // cột mốc hàng hải (Metal Man)
  G.add(fogLayers(K, { n: 10, area: [100, 100], y: [0, 6], size: [40, 6], color: '#d8dcdc', op: .2, c: [0, -60] }));
  return finish(G, { view: { pos: [2, H(2, 8) + 1.6, 8], aim: [-2, 1.2, -60], fov: 44 }, env: 'fog', times: [0, 3], aper: 2,
    light: { sun: '#f0f0e8', sunI: 1.0, sunDir: [-6, 10, 12], fill: .6, sky: '#c8d0d4', ground: '#6a6250', rim: '#f8f4e8', rimI: .5, shadowExtent: 24 }, atmo: atmo({ bg: '#a8b0b4', fog: ['#a8b0b4', 60, 600], envI: .3 }) });
} };

const BC043 = { name: 'Nhà ngoại ô Mỹ 2014 (không số nhà)', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#1a2440', '#6a6a88', '#1a1a20', [-.6, .05, -1], '#ffa070', .02));
  G.add(floorPlane(K, 200, 200, M.std(K, 'ground', '#ffffff', { map: T.noise(K, 'lawn', '#3a5a2a', 18, [40, 40]) })));
  G.add(K.box(5, .03, 14, K.mat('stone', '#6a6a66'), 6, .015, -4)); G.add(K.box(1.3, .04, 9, K.mat('stone', '#8a8680'), -1, .02, -4.5)); G.add(floorPlane(K, 200, 9, K.mat('stone', '#2e2e30'), .01).translateY(-(6.5)));
  // nhà 2 tầng hiện đại: khối trắng + ốp đá, cửa kính lớn, gara
  const h = new THREE.Group(); h.position.set(0, 0, -14); const wh = K.mat('stone', '#d8d6d0'), st = M.std(K, 'stone', '#ffffff', { map: T.tiles(K, '#7a7268', '#6a645a', [4, 3], '#4a4640') }), glass = new THREE.MeshStandardMaterial({ color: '#141a22', roughness: .08, metalness: .6, emissive: '#ffc880', emissiveIntensity: 0 });
  h.add(K.box(12, 3.2, 8, wh, -1, 1.6, 0)); h.add(K.box(9, 3, 7, wh, -2, 4.7, -.4)); h.add(K.box(6, 3.2, .3, st, 2.4, 1.6, 4.1)); h.add(K.box(12.6, .25, 8.6, K.mat('stone', '#3a3a3c'), -1, 3.25, 0)); h.add(K.box(9.6, .3, 7.6, K.mat('stone', '#3a3a3c'), -2, 6.3, -.4));
  const gl = new THREE.MeshStandardMaterial({ color: '#2a2418', emissive: '#ffc070', emissiveIntensity: .9, roughness: .2 });
  h.add(K.box(4.2, 2.6, .1, gl, -4.4, 1.5, 4.02)); h.add(K.box(3.4, 1.8, .1, glass, -3.5, 4.8, 3.12)); h.add(K.box(2, 1.6, .1, gl, .8, 4.8, 3.12)); h.add(K.box(4.8, 2.4, .1, K.mat('metal', '#5a5854'), 3.2, 1.2, 4.26)); for (let i = 0; i < 6; i++) h.add(K.box(4.8, .03, .02, K.mat('metal', '#3a3a3a'), 3.2, .3 + i * .4, 4.32));
  const dr = door(K, 1.05, 2.4, '#2a2420'); dr.position.set(-1.6, 0, 4.06); h.add(dr); h.add(pointL('#ffc880', 4, 8, [-1.6, 2.8, 4.8])); h.add(K.box(.2, .2, .06, M.glow('#ffe0b0', { tm: false }), -.8, 2.2, 4.1)); // đèn tường, không có số nhà
  h.add(pointL('#ffb870', 6, 10, [-4.4, 1.6, 5.5])); G.add(h);
  // hàng rào thấp, cây, bụi cắt tỉa, hộp thư trống số
  G.add(roundTrees(K, [[-11, 0, -10, 2.6, 0], [10, 0, -18, 3, 1], [-14, 0, -22, 3.2, 2], [14, 0, -6, 2.2, 3], [-20, 0, -4, 2.4, 1]], { color: '#2e4226' }));
  G.add(bushes(K, [[-6, 0, -9, .8, .8], [-4.5, 0, -9.2, .7, .8], [-7.5, 0, -9.1, .9, .8], [1.5, 0, -9.4, .6, .8], [3, 0, -9.4, .6, .8]], '#2a4022'));
  const mb = new THREE.Group(); mb.position.set(-2.4, 0, 1.6); mb.add(K.box(.1, 1.1, .1, K.mat('metal', '#2a2a2a'), 0, .55, 0)); mb.add(K.box(.24, .26, .5, K.mat('metal', '#1a1a1a'), 0, 1.2, 0)); G.add(mb);
  for (const x of [-16, 16]) { const l = sodiumLamp(K, { h: 7, arm: 1.2, I: 26, dist: 20, color: '#ffc890' }); l.position.set(x, 0, 2.2); l.rotation.y = Math.PI / 2; G.add(l); }
  return finish(G, { view: { pos: [7, 1.6, 9], aim: [-1.5, 3, -14], fov: 46 }, env: 'night', aper: 3,
    light: { sun: '#8a98c8', sunI: .8, sunDir: [-10, 12, 8], fill: .55, sky: '#3a4a70', ground: '#1a1c14', rim: '#ffa070', rimI: .5, rimDir: [-14, 3, -12], shadowExtent: 24 }, atmo: atmo({ fog: ['#1e2232', 30, 160], envI: .12 }) });
} };

const BC044 = { name: 'Ngôi nhà kiểu Dutch Colonial (cửa sổ "đôi mắt")', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#1a2034', '#5a5a74', '#141418', [.5, .3, -1], '#d8dcff', .02));
  G.add(floorPlane(K, 200, 200, M.std(K, 'ground', '#ffffff', { map: T.noise(K, 'lawn2', '#2e4024', 16, [40, 40]) })));
  const h = new THREE.Group(); h.position.set(0, 0, -12); const sid = M.std(K, 'wood', '#ffffff', { map: S.tex(K, 'shing', 128, 128, (g, w, hh) => { g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 12) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y + 10, w, 2); for (let x = (y % 24); x < w; x += 24) g.fillRect(x, y, 1, 12); } }, [3, 2]) });
  // tầng trệt + mái gambrel (mái gãy 2 độ dốc) mặt hồi hướng ra đường
  h.add(K.box(8, 3.4, 10, sid, 0, 1.7 + .5, 0)); h.add(K.box(8.4, .5, 10.4, K.mat('stone', '#5a5650'), 0, .25, 0));
  const gs = new THREE.Shape(); gs.moveTo(-4.4, 0); gs.lineTo(-3.5, 2.6); gs.lineTo(-1.6, 4.0); gs.lineTo(1.6, 4.0); gs.lineTo(3.5, 2.6); gs.lineTo(4.4, 0); gs.closePath();
  const gw = K.mesh(new THREE.ExtrudeGeometry(gs, { depth: 10.4, bevelEnabled: false }), K.mat('stone', '#2a2a2e')); gw.position.set(0, 3.9, -5.2); h.add(gw);
  const fg = new THREE.Shape(); fg.moveTo(-4.1, 0); fg.lineTo(-3.25, 2.45); fg.lineTo(-1.5, 3.75); fg.lineTo(1.5, 3.75); fg.lineTo(3.25, 2.45); fg.lineTo(4.1, 0); fg.closePath(); const face = K.mesh(new THREE.ShapeGeometry(fg), sid); face.position.set(0, 3.9, 5.21); h.add(face);
  // hai cửa sổ hình phần tư tròn như đôi mắt (phát sáng)
  for (const s2 of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(s2 * 1.1, 0); q.absarc(0, 0, 1.1, s2 > 0 ? 0 : Math.PI, Math.PI / 2, s2 < 0); q.lineTo(0, 0); const eye = K.mesh(new THREE.ShapeGeometry(q, 16), M.glow('#ffb060', { tm: false })); eye.position.set(s2 * .25, 5.3, 5.23); h.add(eye);
    const fr = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.22, 16, 1, s2 > 0 ? 0 : Math.PI / 2, Math.PI / 2), K.mat('wood', '#f0ece0')); fr.position.set(s2 * .25, 5.3, 5.24); h.add(fr); h.add(K.box(.08, 1.15, .04, K.mat('wood', '#f0ece0'), s2 * .25, 5.85, 5.25)); }
  h.add(pointL('#ffa050', 4, 9, [0, 5.6, 6.5]));
  for (const [x, y] of [[-2.6, 2.3], [2.6, 2.3]]) { const w = windowPane(K, 1.1, 1.6, { glow: '#1a1e26', frame: '#f0ece0', cols: 2, rows: 3 }); w.position.set(x, y, 5.22); h.add(w); for (const sd of [-1, 1]) h.add(K.box(.4, 1.7, .04, K.mat('wood', '#2a2a2a'), x + sd * .8, y, 5.24)); }
  const dr = door(K, 1.0, 2.2, '#3a2a20', { frame: '#f0ece0' }); dr.position.set(0, .5, 5.22); h.add(dr); h.add(K.box(2.4, .12, 1.4, K.mat('stone', '#2a2a2e'), 0, 3.0, 5.8)); h.add(K.box(2.6, .4, 1.8, K.mat('stone', '#6a6660'), 0, .2, 6.1));
  G.add(h);
  G.add(bareTrees(K, [[-9, 0, -8, 2.2, 0], [10, 0, -14, 2.6, 1], [-12, 0, -20, 2.8, 2]], { color: '#2a2622', seed: 9, opt: { h: 7, r0: .25, depth: 4, spread: .8 } }));
  G.add(bushes(K, [[-3.5, 0, -6.3, .9, .7], [3.5, 0, -6.3, .9, .7]], '#1e2e1a')); G.add(K.box(1.4, .03, 12, K.mat('stone', '#5a5852'), 0, .015, 0));
  G.add(fogLayers(K, { n: 10, area: [40, 30], y: [.2, 2], size: [14, 3], color: '#4a4e60', op: .25, c: [0, -6] }));
  return finish(G, { view: { pos: [2.4, 1.5, 10], aim: [0, 4, -7], fov: 44 }, env: 'night', times: [0, 3], aper: 3,
    light: { sun: '#a8b4e0', sunI: 1.0, sunDir: [10, 12, 10], fill: .5, sky: '#3a4466', ground: '#141612', rim: '#c8d0ff', rimI: .7, rimDir: [8, 6, -12], shadowExtent: 20 }, atmo: atmo({ fog: ['#1a1e2c', 20, 120], envI: .12 }) });
} };

const BC045 = { name: 'Đồi cát Provincetown hoàng hôn', build(K, o = {}) {
  const G = new THREE.Group(); G.add(skyDome('#3a4a7a', '#ff9a5a', '#6a5a5a', [-.5, .05, -1], '#d89060', .025));
  const dune = (x, z) => Math.max(0, Math.sin(x * .12 + 1) * 2.2 + Math.cos(z * .09 + x * .05) * 2.6 + fbm2(x * .05, z * .05, 4) * 2.5 - .5) * (z > -40 ? 1 : Math.max(0, 1 + (z + 40) / 20)) - (z < -40 ? (-40 - z) * .1 : 0);
  const y0 = dune(0, 0), H = (x, z) => dune(x, z) - y0;
  G.add(terrain(K, { size: 160, seg: 170, cz: -30, h: H, mat: K.mat('ground', '#ffffff'), col: (x, z, y) => { const n = vnoise(x * .3, z * .3, 2) * .05, rip = Math.sin(x * 3 + z * 1.2) * .015; return [.42 + n + rip, .32 + n + rip, .22 + n]; } }));
  const sw = sea(K, { size: 600, seg: 80, color: '#33344e', amp: .1, rough: .9, y: H(0, -60) - 1.5, c: [0, -320] }); sw.traverse(m => { if (m.material) { m.material.clearcoat = 0; m.material.roughness = .9; } }); G.add(sw);
  G.add(grass(K, scatter(2600, 3, r => { const x = (r() - .5) * 50, z = 8 - r() * 40; const y = H(x, z); return y > -1 ? [x, y, z, .8 + r() * .7] : null; }, v => Math.hypot(v[0] - 1, v[2] - 8) > 9 && Math.abs(v[0] + 1 + (8 - v[2]) * .1) > 2.5), '#8a8a4a', .6));
  // hàng rào chắn cát cọc gỗ
  const posts = []; for (let i = 0; i < 30; i++) { const x = -18 + i * 1.2, z = -6 + Math.sin(i * .3) * 2; posts.push({ p: [x, H(x, z) + .5, z], r: [0, 0, (i % 5 - 2) * .05] }); } G.add(inst(K, new THREE.BoxGeometry(.06, 1.1, .03), K.mat('wood', '#6a5a44'), posts));
  // cát bay (hạt nhỏ trôi ngang)
  const n = 700, r0 = K.rng(41), base = new Float32Array(n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) base.set([(r0() - .5) * 30, r0() * .8, 4 - r0() * 30], i * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const sand = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#e8c898', size: .03, transparent: true, opacity: .55, depthWrite: false })); sand.frustumCulled = false;
  sand.userData.update = t => { for (let i = 0; i < n; i++) { const x = ((base[i * 3] + t * 4 + 15) % 30 + 30) % 30 - 15, z = base[i * 3 + 2]; pos.set([x, H(x, z) + base[i * 3 + 1] * (1 + Math.sin(t * 3 + i) * .3), z], i * 3); } sg.attributes.position.needsUpdate = true; }; sand.userData.update(0); G.add(sand);
  return finish(G, { view: { pos: [1, H(1, 8) + 3.4, 8], aim: [-3, H(-3, -40) + 1, -60], fov: 46 }, env: 'fog', times: [0, 2], aper: 3,
    light: { sun: '#ffa060', sunI: 1.4, sunDir: [-10, 3, -20], fill: .38, sky: '#8a7a9a', ground: '#6a4a30', rim: '#ffb070', rimI: 1.0, rimDir: [-4, 3, -20], shadowExtent: 30, fill2: 0 }, atmo: atmo({ bg: '#c88a6a', fog: ['#b07a6a', 60, 340], envI: .22 }) });
} };

export const ASSETS = { BC001, BC002, BC003, BC004, BC005, BC006, BC007, BC008, BC009, BC010, BC011, BC012, BC013, BC014, BC015, BC016, BC017, BC018, BC019, BC020,
  BC021, BC022, BC023, BC024, BC025, BC026, BC027, BC028, BC029, BC030, BC031, BC032, BC033, BC034, BC035, BC036, BC037, BC038, BC039, BC040,
  BC041, BC042, BC043, BC044, BC045 };
