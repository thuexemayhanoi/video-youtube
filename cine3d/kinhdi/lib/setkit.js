// Bộ khối dựng bối cảnh dùng chung cho BC001–BC045 (procedural three.js, MIT mã dự án; không tải tài sản ngoài).
// Mọi hàm nhận K (kinhdi/lib/kit.js). Vật lặp dùng InstancedMesh / geometry chung để giữ < 400k tam giác.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skyDome } from '../../engine/sets.js';
export { skyDome };

// ------------------------------------------------------------------ nhiễu 2D (value noise + fbm)
const h2 = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export function vnoise(x, y, s = 0) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy, s), b = h2(ix + 1, iy, s), c = h2(ix, iy + 1, s), d = h2(ix + 1, iy + 1, s);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1; }
export const fbm2 = (x, y, s = 0, o = 4) => { let v = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { v += vnoise(x * f, y * f, s + i * 13) * a; a *= .5; f *= 2.03; } return v; };

// ------------------------------------------------------------------ texture canvas
export function tex(K, key, w, h, draw, rep = [1, 1], srgb = true) {
  const t = K.canvasTex(key, w, h, draw, { srgb }); const c = t.clone(); c.needsUpdate = true; c.repeat.set(rep[0], rep[1]); return c; }
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function grime(g, w, h, r, n = 60, col = [20, 16, 12], a = .12) { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 60;
  const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, rgba(...col, a * r())); gr.addColorStop(1, rgba(...col, 0)); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } }
function hex(c) { const k = new THREE.Color(c); return [k.r * 255, k.g * 255, k.b * 255]; }

export const T = {
  brick(K, base = '#6e3a2c', rep = [2, 2], o = {}) { return tex(K, 'brick' + base + (o.damp || 0), 512, 512, (g, w, h) => { const r = K.rng(3), [R, G, B] = hex(base);
    g.fillStyle = o.mortar || '#4a4540'; g.fillRect(0, 0, w, h); const bh = 32, bw = 96;
    for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) { const v = .75 + r() * .45; g.fillStyle = rgba(R * v, G * v, B * v * .95); g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      if (r() < .3) { g.fillStyle = rgba(0, 0, 0, .12); g.fillRect(x + 3, y + bh - 9, bw - 6, 6); } }
    grime(g, w, h, r, 40, [10, 8, 6], .25); if (o.damp) { const gr = g.createLinearGradient(0, h, 0, h * .4); gr.addColorStop(0, 'rgba(15,18,14,.55)'); gr.addColorStop(1, 'rgba(15,18,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }, rep); },
  plaster(K, base = '#7a7a72', rep = [1, 1], seed = 5) { return tex(K, 'plaster' + base + seed, 256, 256, (g, w, h) => { const r = K.rng(seed), [R, G, B] = hex(base);
    g.fillStyle = rgba(R, G, B); g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = (r() - .5) * 26; g.fillStyle = rgba(R + v, G + v, B + v, .35); g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
    grime(g, w, h, r, 30, [30, 26, 20], .2); }, rep); },
  wallpaper(K, bg = '#4a3a30', fg = '#6b5440', rep = [3, 2]) { return tex(K, 'wp' + bg + fg, 256, 256, (g, w, h) => { const r = K.rng(9);
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg; g.lineWidth = 3;
    for (const [cx, cy] of [[64, 64], [192, 192], [192, 64 - 128], [64 + 256, 192], [-64, 192]]) for (let k = 0; k < 2; k++) { const yy = cy + k * 256 * 0; g.save(); g.translate(cx, yy);
      for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, 18, 7, 18, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore(); }
    for (let x = 0; x < w; x += 128) { g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(x + 128 / 2 + Math.sin(y / 20) * 10, y); g.stroke(); }
    grime(g, w, h, r, 25, [10, 8, 5], .25); }, rep); },
  planks(K, base = '#5a3e2a', rep = [2, 2], o = {}) { return tex(K, 'pl' + base + (o.w || 0), 512, 512, (g, w, h) => { const r = K.rng(4), [R, G, B] = hex(base), n = o.n || 8, pw = w / n;
    for (let i = 0; i < n; i++) { const v = .8 + r() * .35; g.fillStyle = rgba(R * v, G * v, B * v); g.fillRect(i * pw, 0, pw, h);
      for (let k = 0; k < 40; k++) { g.strokeStyle = rgba(R * v * .7, G * v * .7, B * v * .7, .5); g.lineWidth = 1; g.beginPath(); const x = i * pw + r() * pw; g.moveTo(x, 0); g.bezierCurveTo(x + (r() - .5) * 8, h * .3, x + (r() - .5) * 8, h * .6, x, h); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(i * pw, 0, 2, h); for (let y = r() * 200; y < h; y += 180 + r() * 200) g.fillRect(i * pw, y, pw, 2); }
    grime(g, w, h, r, 30, [0, 0, 0], .2); }, rep); },
  cobble(K, base = '#4a4a4c', rep = [4, 4], wet = 0) { return tex(K, 'cob' + base + wet, 512, 512, (g, w, h) => { const r = K.rng(8), [R, G, B] = hex(base);
    g.fillStyle = '#1c1b1a'; g.fillRect(0, 0, w, h); const s = 42;
    for (let y = 0; y < h; y += s * .8) for (let x = ((y / (s * .8)) % 2) * s / 2 - s; x < w + s; x += s) { const v = .7 + r() * .5; g.fillStyle = rgba(R * v, G * v, B * v);
      g.beginPath(); g.ellipse(x + (r() - .5) * 4, y + (r() - .5) * 4, s * .45, s * .36, r() * .4, 0, 7); g.fill(); g.fillStyle = rgba(255, 255, 255, .06 + wet * .12); g.beginPath(); g.ellipse(x - 4, y - 5, s * .2, s * .12, 0, 0, 7); g.fill(); } }, rep); },
  tiles(K, a = '#d8d4c8', b = '#8a8a84', rep = [6, 6], grout = '#555') { return tex(K, 'tl' + a + b, 256, 256, (g, w, h) => { const r = K.rng(2), s = 64;
    g.fillStyle = grout; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const c = hex(((x + y) / s) % 2 ? b : a), v = .9 + r() * .15; g.fillStyle = rgba(c[0] * v, c[1] * v, c[2] * v); g.fillRect(x + 2, y + 2, s - 4, s - 4); }
    grime(g, w, h, r, 20, [0, 0, 0], .15); }, rep); },
  noise(K, key = 'n', base = '#777', amp = 30, rep = [8, 8], seed = 1) { return tex(K, 'nz' + key + base, 256, 256, (g, w, h) => { const r = K.rng(seed), [R, G, B] = hex(base);
    const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm2(x / 32, y / 32, seed) * amp + (r() - .5) * amp * .5, i = (y * w + x) * 4;
      im.data[i] = R + v; im.data[i + 1] = G + v; im.data[i + 2] = B + v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, rep); },
  fog(K) { return tex(K, 'fogblob', 256, 256, (g, w, h) => { const r = K.rng(21); g.clearRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = 40 + r() * 176, y = 70 + r() * 116, s = 30 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }, [1, 1]); },
  dot(K) { return tex(K, 'dot', 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); },
  // mặt tiền: cửa sổ lưới; trả {map, emi} (emi = cửa sổ sáng)
  facade(K, key, { base = '#5a4a40', cols = 4, rows = 4, lit = .3, glass = '#1a1e24', warm = '#ffc874', frame = '#2a2420', brick = false, seed = 7 } = {}) {
    const draw = emiPass => (g, w, h) => { const r = K.rng(seed), [R, G, B] = hex(base);
      if (!emiPass) { g.fillStyle = rgba(R, G, B); g.fillRect(0, 0, w, h); if (brick) for (let y = 0; y < h; y += 8) for (let x = ((y / 8) % 2) * 8; x < w; x += 16) { const v = .8 + r() * .35; g.fillStyle = rgba(R * v, G * v, B * v); g.fillRect(x + 1, y + 1, 14, 6); }
        grime(g, w, h, r, 30, [10, 8, 6], .3); } else { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
      const cw = w / cols, rh = h / rows; const rr = K.rng(seed + 1);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const on = rr() < lit, x = i * cw + cw * .28, y = j * rh + rh * .22, ww = cw * .44, hh = rh * .58;
        if (!emiPass) { g.fillStyle = frame; g.fillRect(x - 3, y - 3, ww + 6, hh + 6); g.fillStyle = on ? warm : glass; g.fillRect(x, y, ww, hh); g.fillStyle = frame; g.fillRect(x + ww / 2 - 1.5, y, 3, hh); g.fillRect(x, y + hh * .45, ww, 3); }
        else if (on) { g.fillStyle = warm; g.globalAlpha = .6 + rr() * .4; g.fillRect(x, y, ww, hh); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(x + ww / 2 - 1.5, y, 3, hh); g.fillRect(x, y + hh * .45, ww, 3); if (rr() < .5) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y, ww * .35, hh); } } } };
    return { map: tex(K, 'fac' + key, 256, 256, draw(false)), emi: tex(K, 'face' + key, 256, 256, draw(true)) }; },
  sign(K, key, text, { bg = '#111', fg = '#ff5050', w = 512, h = 128, font = 'bold 72px "DejaVu Sans"', glow = true, border } = {}) { return tex(K, 'sg' + key, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); }
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; if (glow) { g.shadowColor = fg; g.shadowBlur = 18; } g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 4); }); },
  paper(K, key = 'paper', lines = 14, rep = [1, 1]) { return tex(K, 'pp' + key, 128, 160, (g, w, h) => { const r = K.rng(key.length * 7); g.fillStyle = '#d8ceb4'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,34,28,.65)'; for (let i = 0; i < lines; i++) g.fillRect(12, 18 + i * 9, 30 + r() * 75, 2); grime(g, w, h, r, 6, [90, 70, 40], .2); }, rep); },
};

// ------------------------------------------------------------------ vật liệu nhanh
export const M = {
  std(K, kind, color, o = {}) { const m = K.mat(kind, color, o); if (o.map) { m.map = o.map; m.color.set(o.tint || '#ffffff'); } if (o.rough != null) m.roughness = o.rough; if (o.side) m.side = o.side; return m; },
  glow(color, o = {}) { return new THREE.MeshBasicMaterial({ color, toneMapped: o.tm ?? true, transparent: !!o.op, opacity: o.op ?? 1, depthWrite: o.op ? false : true, map: o.map || null, side: o.side || THREE.FrontSide, fog: o.fog ?? true }); },
  wet(K, color, map, rough = .18) { const m = new THREE.MeshPhysicalMaterial({ color: map ? '#ffffff' : color, map: map || null, roughness: rough, metalness: 0, clearcoat: .8, clearcoatRoughness: .12 }); if (map) m.color.set(color); return m; },
};

// ------------------------------------------------------------------ hình khối
export function inst(K, geo, mat, xf, o = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, xf.length)); const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  xf.forEach((x, i) => { p.set(...x.p); e.set(...(x.r || [0, 0, 0])); q.setFromEuler(e); const sc = x.s ?? 1; Array.isArray(sc) ? s.set(...sc) : s.setScalar(sc); Mx.compose(p, q, s); im.setMatrixAt(i, Mx); if (x.c) im.setColorAt(i, new THREE.Color(x.c)); });
  if (!xf.length) im.count = 0; im.castShadow = o.cast ?? true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; return im; }
export function merge(geos) { const gs = geos.map(g => g.index ? g.toNonIndexed() : g); gs.forEach(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); }); return mergeGeometries(gs); }
export const tg = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { geo.scale(...(Array.isArray(s) ? s : [s, s, s])); if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); if (rz) geo.rotateZ(rz); geo.translate(x, y, z); return geo; };
export function plane(K, w, h, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0) { const m = K.mesh(new THREE.PlaneGeometry(w, h), mat, { shadow: false }); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; return m; }
export function floorPlane(K, w, d, mat, y = 0) { return plane(K, w, d, mat, 0, y, 0, -Math.PI / 2); }

// địa hình: hàm h(x,z) → y; màu theo đỉnh tuỳ chọn col(x,z,y) → [r,g,b]
export function terrain(K, { size = 120, sz, seg = 120, h = () => 0, mat, col, cx = 0, cz = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(size, sz || size, seg, seg); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
  const p = geo.attributes.position, cols = col ? new Float32Array(p.count * 3) : null;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); if (cols) { const c = col(x, z, y); cols.set(c, i * 3); } }
  if (cols) geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const m = mat || K.mat('ground', '#555'); if (cols) m.vertexColors = true; const me = new THREE.Mesh(geo, m); me.receiveShadow = true; me.castShadow = false; me.userData.h = h; return me; }

// ------------------------------------------------------------------ cây
const geoCache = {};
function pineGeo(snow) { const k = 'pine' + snow; if (geoCache[k]) return geoCache[k];
  const f = [], s = [], rr = K0rng(17); for (let i = 0; i < 7; i++) { const r = 1.15 - i * .15, cy = .85 + i * .56;
    const c = new THREE.ConeGeometry(r, 1, 12, 1, false); const p = c.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const a = Math.atan2(p.getZ(j), p.getX(j)); p.setY(j, p.getY(j) - .12 * (Math.sin(a * 6 + i) * .5 + .5)); }
    c.computeVertexNormals(); f.push(tg(c, 0, cy, 0, 0, i * .7));
    if (snow) s.push(tg(new THREE.ConeGeometry(r * .62 * 1.07, .62, 12, 1, false), 0, cy + .5 - .31 + .02, 0, 0, i * .7)); }
  return (geoCache[k] = { trunk: tg(new THREE.CylinderGeometry(.06, .14, 1.6, 6), 0, .8, 0), fol: merge(f), snow: snow ? merge(s) : null }); }
export function pines(K, list, { color = '#203a28', trunk = '#3b2a1e', snow = false, snowCol = '#e8eef5' } = {}) {
  const G = new THREE.Group(), g = pineGeo(snow); const xf = list.map(([x, y, z, s, ry = 0, sx]) => ({ p: [x, y, z], r: [0, ry, 0], s: [s * (sx || 1), s, s * (sx || 1)] }));
  const fm = K.mat('foliage', color); G.add(inst(K, g.trunk, K.mat('wood', trunk), xf)); G.add(inst(K, g.fol, fm, xf)); if (snow) G.add(inst(K, g.snow, K.mat('stone', snowCol), xf)); return G; }
function roundGeo(seed) { const k = 'round' + seed; if (geoCache[k]) return geoCache[k]; const r = K0rng(seed), f = [];
  for (let i = 0; i < 6; i++) { const ico = new THREE.IcosahedronGeometry(.7 + r() * .5, 1); jitter(ico, .12, seed + i); f.push(tg(ico, (r() - .5) * 1.3, 2.4 + r() * 1.3, (r() - .5) * 1.3)); }
  return (geoCache[k] = { trunk: tg(new THREE.CylinderGeometry(.1, .2, 2.8, 7), 0, 1.4, 0), fol: merge(f) }); }
const K0rng = s => { let a = s >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export function jitter(geo, a, seed = 1) { const p = geo.attributes.position; const r = K0rng(seed); const map = new Map();
  for (let i = 0; i < p.count; i++) { const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!map.has(key)) map.set(key, [(r() - .5) * a, (r() - .5) * a, (r() - .5) * a]); const d = map.get(key); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]); }
  geo.computeVertexNormals(); return geo; }
export function roundTrees(K, list, { color = '#3a5230', trunk = '#4a3a2c', seed = 3, trunkMat } = {}) {
  const G = new THREE.Group(), g = roundGeo(seed); const xf = list.map(([x, y, z, s, ry = 0]) => ({ p: [x, y, z], r: [0, ry, 0], s }));
  G.add(inst(K, g.trunk, trunkMat || K.mat('wood', trunk), xf)); G.add(inst(K, g.fol, K.mat('foliage', color), xf)); return G; }
// cây trụi lá / bạch dương: cành nhánh đệ quy gộp thành 1 geometry
export function bareTreeGeo(seed = 1, { h = 4, r0 = .16, depth = 4, spread = .7, birch = false } = {}) { const k = 'bare' + seed + h + r0 + depth + spread; if (geoCache[k]) return geoCache[k];
  const rr = K0rng(seed), gs = []; const up = new THREE.Vector3(0, 1, 0);
  const branch = (start, dir, len, rad, d) => { const end = start.clone().addScaledVector(dir, len); const c = new THREE.CylinderGeometry(rad * .65, rad, len, d > 2 ? 6 : 4, 1); c.translate(0, len / 2, 0);
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir)); c.translate(start.x, start.y, start.z); gs.push(c);
    if (d <= 0) return; const n = d === depth ? 3 : 2 + (rr() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) { const nd = dir.clone().add(new THREE.Vector3((rr() - .5) * spread * 2, (rr() - .1) * spread, (rr() - .5) * spread * 2)).normalize(); branch(end.clone().addScaledVector(dir, -len * rr() * .3), nd, len * (.55 + rr() * .2), rad * .6, d - 1); } };
  branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), h * .45, r0, depth); return (geoCache[k] = merge(gs)); }
export function bareTrees(K, list, { color = '#3a3430', seed = 1, opt = {} } = {}) { return inst(K, bareTreeGeo(seed, opt), K.mat('wood', color), list.map(([x, y, z, s, ry = 0]) => ({ p: [x, y, z], r: [0, ry, 0], s }))); }
export function cypress(K, list, color = '#1f3324') { const g = merge([tg(new THREE.CylinderGeometry(.06, .1, 1, 5), 0, .5, 0), jitter(new THREE.LatheGeometry([[0, .4], [.3, .7], [.44, 1.6], [.43, 3], [.32, 4.3], [.14, 5.3], [0, 5.8]].map(([a, b]) => new THREE.Vector2(a, b)), 9), .07, 4)]);
  return inst(K, g, K.mat('foliage', color), list.map(([x, y, z, s]) => ({ p: [x, y, z], s }))); }
export function bushes(K, list, color = '#2f3a24', seed = 2) { const g = jitter(new THREE.IcosahedronGeometry(.5, 1), .2, seed); g.translate(0, .3, 0);
  return inst(K, g, K.mat('foliage', color), list.map(([x, y, z, s, sy = .7]) => ({ p: [x, y, z], r: [0, x * 3, 0], s: [s, s * sy, s] }))); }
export function rocks(K, list, color = '#5a5a58', seed = 3) { const g = jitter(new THREE.DodecahedronGeometry(.5, 1), .25, seed);
  return inst(K, g, K.mat('stone', color), list.map(([x, y, z, s, sy = .6, ry = 0]) => ({ p: [x, y, z], r: [0, ry || x * 1.7, 0], s: [s, s * sy, s * (.8 + ((x * 7) % 1 + 1) % 1 * .4)] }))); }
export function grass(K, list, color = '#5a6a3a', h = .35) { const k = 'grass' + h; if (!geoCache[k]) { const rr = K0rng(5), bl = [];
    for (let i = 0; i < 7; i++) { const hh = h * (.6 + rr() * .6), b = new THREE.ConeGeometry(.012, hh, 3, 1); b.translate(0, hh / 2, 0); b.rotateZ((rr() - .5) * .7); b.rotateY(rr() * 6.28); b.translate((rr() - .5) * .12, 0, (rr() - .5) * .12); bl.push(b); }
    geoCache[k] = merge(bl); }
  return inst(K, geoCache[k], K.mat('foliage', color), list.map(([x, y, z, s = 1]) => ({ p: [x, y, z], r: [0, x * 31 + z * 7, 0], s })), { cast: false }); }
// rải đều trong vùng, loại bỏ theo hàm keep
export function scatter(n, seed, fn, keep = () => true) { const r = K0rng(seed), out = []; let tries = 0; while (out.length < n && tries++ < n * 20) { const v = fn(r); if (v && keep(v)) out.push(v); } return out; }

// ------------------------------------------------------------------ hạt: tuyết, mưa, bụi, sương
function pointsMat(K, color, size, op = .9, add = false) { return new THREE.PointsMaterial({ color, size, map: T.dot(K), transparent: true, opacity: op, depthWrite: false, sizeAttenuation: true, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); }
export function snowfall(K, { n = 2500, area = [30, 12, 30], c = [0, 0, 0], speed = 1, wind = [1.2, 0], size = .06, color = '#f2f6ff', op = .9 } = {}) {
  const r = K.rng(77), seeds = new Float32Array(n * 4), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) seeds.set([r(), r(), r(), r() * 6.28], i * 4);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const P = new THREE.Points(geo, pointsMat(K, color, size, op)); P.frustumCulled = false;
  P.userData.update = t => { for (let i = 0; i < n; i++) { const [a, b, cc, ph] = seeds.subarray(i * 4, i * 4 + 4); const y = ((b - t * speed * (.08 + cc * .05)) % 1 + 1) % 1;
    pos[i * 3] = c[0] + (((a + t * wind[0] * .01 * (1 + cc)) % 1 + 1) % 1 - .5) * area[0] + Math.sin(t * 1.3 + ph) * .15; pos[i * 3 + 1] = c[1] + y * area[1]; pos[i * 3 + 2] = c[2] + (((cc + t * wind[1] * .01) % 1 + 1) % 1 - .5) * area[2]; }
    geo.attributes.position.needsUpdate = true; }; P.userData.update(0); return P; }
export function rainfall(K, { n = 2200, area = [24, 10, 24], c = [0, 0, 0], len = .35, speed = 9, color = '#a8b8cc', op = .45, slant = .08 } = {}) {
  const r = K.rng(91), seeds = new Float32Array(n * 3), pos = new Float32Array(n * 6); for (let i = 0; i < n; i++) seeds.set([r(), r(), r()], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const L = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); L.frustumCulled = false;
  L.userData.update = t => { for (let i = 0; i < n; i++) { const a = seeds[i * 3], b = seeds[i * 3 + 1], cc = seeds[i * 3 + 2]; const y = c[1] + (((b - t * speed / area[1] * (.8 + cc * .4)) % 1 + 1) % 1) * area[1];
    const x = c[0] + (a - .5) * area[0], z = c[2] + (cc - .5) * area[2]; pos.set([x, y, z, x - slant, y - len, z], i * 6); } geo.attributes.position.needsUpdate = true; }; L.userData.update(0); return L; }
export function motes(K, { n = 400, area = [6, 3, 6], c = [0, 1.5, 0], color = '#ffe8c0', size = .025, op = .6 } = {}) {
  const r = K.rng(55), base = new Float32Array(n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) base.set([(r() - .5) * area[0] + c[0], (r() - .5) * area[1] + c[1], (r() - .5) * area[2] + c[2]], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const P = new THREE.Points(geo, pointsMat(K, color, size, op, true)); P.frustumCulled = false;
  P.userData.update = t => { for (let i = 0; i < n; i++) { pos[i * 3] = base[i * 3] + Math.sin(t * .3 + i) * .08; pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * .2 + i * 1.7) * .1; pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * .25 + i * .7) * .08; } geo.attributes.position.needsUpdate = true; }; P.userData.update(0); return P; }
// sương dạng lớp: các tấm billboard mềm nằm ngang trôi chậm
export function fogLayers(K, { n = 14, area = [30, 30], y = [.2, 1.6], size = [8, 3], color = '#c8ccd2', op = .5, c = [0, 0], seed = 4, drift = .15 } = {}) {
  const G = new THREE.Group(), r = K.rng(seed), m = new THREE.MeshBasicMaterial({ map: T.fog(K), color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  const items = []; for (let i = 0; i < n; i++) { const p = plane(K, size[0] * (.7 + r() * .6), size[1] * (.7 + r() * .6), m); p.castShadow = false; p.receiveShadow = false; p.renderOrder = 5;
    const x0 = c[0] + (r() - .5) * area[0], z0 = c[1] + (r() - .5) * area[1]; p.position.set(x0, y[0] + r() * (y[1] - y[0]), z0); p.rotation.y = (r() - .5) * .6; G.add(p); items.push([p, x0, r() * 6.28]); }
  G.userData.update = (t, cam) => { for (const [p, x0, ph] of items) { p.position.x = x0 + Math.sin(t * drift + ph) * 1.2 + t * drift * .5; if (cam) p.quaternion.copy(cam.quaternion); } }; return G; }
// mặt biển sóng
export function sea(K, { size = 200, seg = 80, color = '#3a4a52', amp = .18, rough = .25, y = 0, c = [0, 0] } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2); geo.translate(c[0], y, c[1]); const p = geo.attributes.position, base = Float32Array.from(p.array);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: .6, clearcoatRoughness: .2 }); const me = new THREE.Mesh(geo, m); me.receiveShadow = true;
  me.userData.update = t => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.array[i * 3 + 1] = y + (Math.sin(x * .31 + t * 1.1) * .6 + Math.cos(z * .27 + t * .8) * .6 + Math.sin((x + z) * .9 + t * 2.1) * .2) * amp; }
    p.needsUpdate = true; geo.computeVertexNormals(); }; me.userData.update(0); return me; }

// ------------------------------------------------------------------ đèn
export function pointL(color, I, dist, pos, o = {}) { const l = new THREE.PointLight(color, I, dist, o.decay ?? 1.6); l.position.set(...pos); if (o.shadow) { l.castShadow = true; l.shadow.mapSize.set(o.map || 512, o.map || 512); l.shadow.radius = 4; l.shadow.bias = -.002; } return l; }
export function spotL(color, I, dist, pos, target, angle = .6, o = {}) { const l = new THREE.SpotLight(color, I, dist, angle, o.pen ?? .6, o.decay ?? 1.5); l.position.set(...pos); l.target.position.set(...target);
  if (o.shadow) { l.castShadow = true; l.shadow.mapSize.set(o.map || 1024, o.map || 1024); l.shadow.radius = 4; l.shadow.bias = -.0005; } l.userData.addTarget = true; return l; }
export function addLight(G, l) { G.add(l); if (l.target && l.userData.addTarget) G.add(l.target); return l; }
// quầng sáng (bóng đèn + halo cộng sáng)
export function bulb(K, color, r = .05, halo = .5) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), M.glow(color, { tm: false })));
  if (halo) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.dot(K), color, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(halo); g.add(s); } return g; }

// ------------------------------------------------------------------ đèn đường, cột
export function gasLamp(K, { h = 3.2, light = true, color = '#ffb35a', I = 6, dist = 9, shadow = false } = {}) {
  const g = new THREE.Group(), iron = K.mat('metal', '#1d1d1f', { rough: .6 });
  g.add(K.cyl(.05, .09, h, iron, 0, h / 2, 0, 8)); g.add(K.cyl(.14, .16, .3, iron, 0, .15, 0, 8)); g.add(K.box(.36, .04, .04, iron, 0, h - .12, 0));
  const cage = K.cyl(.17, .11, .42, M.glow(color, { tm: false }), 0, h + .15, 0, 6); g.add(cage); g.add(K.cyl(.02, .2, .18, iron, 0, h + .44, 0, 6));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const bar = K.box(.015, .44, .015, iron, Math.cos(a) * .15, h + .15, Math.sin(a) * .15); bar.rotation.z = Math.cos(a) * .15; g.add(bar); }
  const hb = bulb(K, color, .01, 1.1); hb.position.y = h + .15; g.add(hb);
  if (light) g.add(pointL(color, I, dist, [0, h + .1, 0], { shadow, decay: 1.4 })); return g; }
export function sodiumLamp(K, { h = 7, arm = 1.6, color = '#ffa24a', I = 30, dist = 22, shadow = false, wood = false } = {}) {
  const g = new THREE.Group(), m = wood ? K.mat('wood', '#3a2e24') : K.mat('metal', '#3a3c40', { rough: .5 });
  g.add(K.cyl(.08, .12, h, m, 0, h / 2, 0, 8)); g.add(K.box(arm, .08, .08, m, arm / 2, h - .1, 0)); const head = K.box(.55, .12, .26, K.mat('metal', '#2a2a2c'), arm, h - .16, 0); g.add(head);
  g.add(K.box(.46, .02, .2, M.glow(color, { tm: false }), arm, h - .23, 0)); const hb = bulb(K, color, .01, 1.6); hb.position.set(arm, h - .3, 0); g.add(hb);
  const sl = spotL(color, I, dist, [arm, h - .3, 0], [arm, 0, 0], 1.0, { shadow, pen: .7, decay: 1.3 }); addLight(g, sl); return g; }
export function utilityPole(K, h = 8) { const g = new THREE.Group(), w = K.mat('stone', '#6a6560');
  g.add(K.cyl(.11, .15, h, w, 0, h / 2, 0, 8)); for (const y of [h - .6, h - 1.3]) g.add(K.box(1.6, .08, .1, K.mat('metal', '#3a3a3a'), 0, y, 0));
  for (const x of [-.7, -.25, .25, .7]) g.add(K.cyl(.03, .03, .1, K.mat('plastic', '#d8d8d0'), x, h - .52, 0, 6)); g.add(K.cyl(.22, .22, .6, K.mat('metal', '#555a5e'), .3, h - 2.1, 0, 10)); return g; }
// dây điện võng giữa 2 điểm
export function wire(K, a, b, sag = .5, color = '#111') { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector3(K.lerp(a[0], b[0], u), K.lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, K.lerp(a[2], b[2], u))); }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color })); }

// ------------------------------------------------------------------ kiến trúc
// phòng: sàn + trần + tường sau/trái/phải; front=false bỏ tường trước (để máy quay)
export function room(K, { w = 6, d = 6, h = 3, wall, floor, ceil, front = false, left = true, right = true, back = true, x = 0, z = 0 } = {}) {
  const G = new THREE.Group(); G.position.set(x, 0, z); const wm = wall || K.mat('stone', '#6a6a66');
  G.add(floorPlane(K, w, d, floor || K.mat('wood', '#3a2a20'))); if (ceil !== false) G.add(plane(K, w, d, ceil || wm, 0, h, 0, Math.PI / 2));
  if (back) G.add(plane(K, w, h, wm, 0, h / 2, -d / 2)); if (left) G.add(plane(K, d, h, wm, -w / 2, h / 2, 0, 0, Math.PI / 2)); if (right) G.add(plane(K, d, h, wm, w / 2, h / 2, 0, 0, -Math.PI / 2));
  if (front) G.add(plane(K, w, h, wm, 0, h / 2, d / 2, 0, Math.PI)); return G; }
// khung cửa sổ có kính phát sáng (ánh trăng/đèn ngoài), đặt mặt +z
export function windowPane(K, w = 1.2, h = 1.5, { glow = '#9fb4d8', frame = '#2a2420', cols = 2, rows = 3, depth = .08, op } = {}) {
  const g = new THREE.Group(), fm = K.mat('wood', frame); const gl = plane(K, w, h, M.glow(glow, { op })); gl.position.z = -.01; g.add(gl);
  const t = .06; g.add(K.box(w + t * 2, t, depth, fm, 0, h / 2, 0)); g.add(K.box(w + t * 2, t, depth, fm, 0, -h / 2, 0)); g.add(K.box(t, h, depth, fm, -w / 2, 0, 0)); g.add(K.box(t, h, depth, fm, w / 2, 0, 0));
  for (let i = 1; i < cols; i++) g.add(K.box(.03, h, depth * .7, fm, -w / 2 + i * w / cols, 0, 0)); for (let j = 1; j < rows; j++) g.add(K.box(w, .03, depth * .7, fm, 0, -h / 2 + j * h / rows, 0));
  g.add(K.box(w + .2, .05, .16, fm, 0, -h / 2 - .04, .05)); return g; }
export function door(K, w = .9, h = 2.05, color = '#3a2a20', o = {}) { const g = new THREE.Group(), m = K.mat('wood', color);
  g.add(K.box(w, h, .05, m, 0, h / 2, 0)); for (const [y, hh] of [[h * .72, h * .38], [h * .27, h * .38]]) g.add(K.box(w * .7, hh, .02, K.mat('wood', o.panel || color), 0, y, .03));
  g.add(K.sph(.03, K.mat('metal', '#b08a40'), w * .38, h * .48, .06, 8)); const fr = K.mat('wood', o.frame || '#2a1e16'); g.add(K.box(w + .16, .08, .08, fr, 0, h + .04, 0)); g.add(K.box(.08, h, .08, fr, -w / 2 - .04, h / 2, 0)); g.add(K.box(.08, h, .08, fr, w / 2 + .04, h / 2, 0)); return g; }
// mái dốc 2 mái (lăng trụ tam giác) dọc trục x
export function gableRoof(K, w, d, h, mat, over = .3) { const s = new THREE.Shape(); s.moveTo(-d / 2 - over, 0); s.lineTo(0, h); s.lineTo(d / 2 + over, 0); s.lineTo(d / 2 + over, -.12); s.lineTo(0, h - .14); s.lineTo(-d / 2 - over, -.12); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + over * 2, bevelEnabled: false }); geo.translate(0, 0, -(w + over * 2) / 2); geo.rotateY(Math.PI / 2); const m = K.mesh(geo, mat); return m; }
export function gableWall(K, w, h, mat) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const m = K.mesh(new THREE.ShapeGeometry(s), mat); return m; }
// toà nhà khối có mặt tiền texture (cửa sổ sáng emissive)
export function building(K, { w = 8, h = 12, d = 8, key = 'b', base = '#5a4a40', cols, rows, lit = .3, brick = false, warm = '#ffc874', x = 0, z = 0, ry = 0, cornice = true, seed = 7 } = {}) {
  const F = T.facade(K, key, { base, cols: cols || Math.max(2, Math.round(w / 2)), rows: rows || Math.max(1, Math.round(h / 3)), lit, brick, warm, seed });
  const m = new THREE.MeshStandardMaterial({ map: F.map, emissiveMap: F.emi, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.1, roughness: .9 });
  const side = new THREE.MeshStandardMaterial({ color: base, roughness: .95 }); const top = new THREE.MeshStandardMaterial({ color: '#2a2826', roughness: .9 });
  const b = K.mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, m, side]); b.position.set(x, h / 2, z); b.rotation.y = ry;
  if (cornice) { const c = K.box(w + .3, .3, d + .3, K.mat('stone', '#3a3632'), 0, h / 2 - .15, 0); b.add(c); } return b; }

// ------------------------------------------------------------------ đồ nội thất chung
export function table(K, { w = 1.4, d = .8, h = .76, color = '#4a3424', metal = false, legs = true } = {}) { const g = new THREE.Group(), m = metal ? K.mat('metal', color, { rough: .45 }) : K.mat('wood', color);
  g.add(K.box(w, .05, d, m, 0, h - .025, 0)); if (legs) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(K.box(.05, h - .05, .05, m, x * (w / 2 - .06), (h - .05) / 2, z * (d / 2 - .06))); return g; }
export function chair(K, { color = '#3a2a1e', metal = false, back = true } = {}) { const g = new THREE.Group(), m = metal ? K.mat('metal', color, { rough: .5 }) : K.mat('wood', color);
  g.add(K.box(.44, .04, .42, m, 0, .46, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(K.box(.035, .46, .035, m, x * .19, .23, z * .18));
  if (back) { g.add(K.box(.035, .5, .035, m, -.19, .7, -.19)); g.add(K.box(.035, .5, .035, m, .19, .7, -.19)); g.add(K.box(.42, .12, .025, m, 0, .86, -.19)); g.add(K.box(.42, .05, .025, m, 0, .66, -.19)); } return g; }
// kệ thép xếp hộp hồ sơ (InstancedMesh cho hộp)
export function shelfRow(K, { len = 6, h = 2.4, d = .45, levels = 5, color = '#6a6e72', box = '#a48a62', seed = 1, labels = true } = {}) {
  const G = new THREE.Group(), m = K.mat('metal', color, { rough: .55 }), r = K.rng(seed), bays = Math.round(len / 1.2);
  for (let i = 0; i <= bays; i++) for (const z of [-d / 2, d / 2]) G.add(K.box(.04, h, .04, m, -len / 2 + i * len / bays, h / 2, z));
  const sh = []; for (let l = 0; l < levels; l++) sh.push({ p: [0, .12 + l * (h - .2) / (levels - 1), 0], s: [len, 1, 1] }); G.add(inst(K, new THREE.BoxGeometry(1, .025, d), m, sh));
  const bx = []; for (let l = 0; l < levels - 1; l++) { let x = -len / 2 + .05; const y0 = .12 + l * (h - .2) / (levels - 1) + .0125; while (x < len / 2 - .4) { const bw = .32 + r() * .08, bh = .26 + r() * .06; if (r() < .9) { const v = .75 + r() * .4, c = new THREE.Color(box).multiplyScalar(v);
    bx.push({ p: [x + bw / 2, y0 + bh / 2, (r() - .5) * .04], r: [0, (r() - .5) * .06, 0], s: [bw, bh, d * .85], c: '#' + c.getHexString() }); } x += bw + .02 + r() * .03; } }
  const boxMat = K.mat('paper', '#ffffff'); if (labels) { boxMat.map = tex(K, 'boxlabel', 64, 64, (g) => { g.fillStyle = '#c8b28a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#efe8d8'; g.fillRect(16, 18, 32, 20); g.fillStyle = '#333'; g.fillRect(20, 24, 22, 3); g.fillRect(20, 30, 14, 3); }); }
  G.add(inst(K, new THREE.BoxGeometry(1, 1, 1), boxMat, bx)); return G; }
export function bed(K, { w = .95, l = 2, color = '#3a2a20', sheet = '#c8c0b0', blanket = '#5a3a34' } = {}) { const g = new THREE.Group(), m = K.mat('wood', color);
  g.add(K.box(w, .3, l, m, 0, .2, 0)); g.add(K.box(w, .9, .06, m, 0, .45, -l / 2)); g.add(K.box(w, .55, .06, m, 0, .3, l / 2));
  g.add(K.box(w - .06, .16, l - .1, K.mat('cloth', sheet), 0, .43, 0)); g.add(K.box(w - .02, .06, l * .62, K.mat('cloth', blanket), 0, .53, l * .17)); g.add(K.box(w * .6, .1, .35, K.mat('cloth', '#e4ddd0'), 0, .55, -l / 2 + .28)); return g; }
// đèn bàn kiểu cổ (chụp xanh/vàng) có SpotLight chiếu xuống
export function deskLamp(K, { color = '#2d5a3a', light = '#ffcf8a', I = 6, shadow = true, dist = 5 } = {}) { const g = new THREE.Group(), br = K.mat('metal', '#a8843a', { rough: .35 });
  g.add(K.cyl(.09, .1, .02, br, 0, .01, 0, 16)); g.add(K.cyl(.012, .012, .38, br, 0, .2, 0, 8)); const sh = K.cyl(.09, .14, .12, K.mat('plastic', color), 0, .4, .04, 16); sh.material.side = THREE.DoubleSide; sh.rotation.x = -.3; g.add(sh);
  const b = bulb(K, light, .025, .25); b.position.set(0, .35, .06); g.add(b); addLight(g, spotL(light, I, dist, [0, .36, .06], [0, -1, .45], .95, { shadow, pen: .65, decay: 1.6 })); return g; }
export function hangingLamp(K, { y = 2.9, len = .7, color = '#ffd9a0', I = 8, dist = 8, shade = '#2a2a2a', shadow = true, cone = true } = {}) { const g = new THREE.Group();
  g.add(K.cyl(.006, .006, len, M.glow('#111'), 0, y - len / 2, 0, 4)); if (cone) { const s = K.cyl(.04, .24, .2, K.mat('metal', shade, { rough: .5 }), 0, y - len - .05, 0, 16); s.material.side = THREE.DoubleSide; s.geometry = new THREE.CylinderGeometry(.04, .24, .2, 16, 1, true); g.add(s); }
  const b = bulb(K, color, .045, .22); b.position.y = y - len - .12; g.add(b); g.add(pointL(color, I, dist, [0, y - len - .16, 0], { shadow, decay: 1.5 })); return g; }
// đèn huỳnh quang trần (ống phát sáng + RectAreaLight giả bằng PointLight dịu)
export function tubeLight(K, { len = 1.2, color = '#e6f2ff', I = 3, dist = 7, on = 1 } = {}) { const g = new THREE.Group();
  g.add(K.box(len + .1, .06, .18, K.mat('metal', '#cfcfc8'), 0, .03, 0)); const tb = K.box(len, .035, .05, M.glow(color, { tm: false }), 0, -.015, 0); g.add(tb); g.userData.tube = tb;
  const l = pointL(color, I * on, dist, [0, -.12, 0], { decay: 1.4 }); g.add(l); g.userData.light = l; return g; }
// giấy rải trên bàn
export function papers(K, n, area, y, seed = 1) { const r = K.rng(seed), xf = []; for (let i = 0; i < n; i++) xf.push({ p: [(r() - .5) * area[0], y + i * .0015, (r() - .5) * area[1]], r: [-Math.PI / 2, 0, (r() - .5) * 1.2], s: 1 });
  const m = new THREE.MeshStandardMaterial({ map: T.paper(K), roughness: .9, side: THREE.DoubleSide }); return inst(K, new THREE.PlaneGeometry(.21, .28), m, xf, { cast: false }); }
// hàng rào gỗ
export function fence(K, a, b, { h = .9, gap = .18, color = '#d8d4c8', picket = true } = {}) { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)), xf = [];
  for (let i = 0; i <= n; i++) { const u = i / n; xf.push({ p: [K.lerp(a[0], b[0], u), h / 2, K.lerp(a[1], b[1], u)], s: [1, 1, 1] }); }
  const G = new THREE.Group(), m = K.mat('wood', color); G.add(inst(K, picket ? merge([new THREE.BoxGeometry(.07, h, .025), tg(new THREE.ConeGeometry(.05, .08, 4), 0, h / 2 + .04, 0, 0, Math.PI / 4)]) : new THREE.BoxGeometry(.08, h, .08), m, xf));
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const y of [h * .25, h * .75]) { const rail = K.box(len, .06, .03, m, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2 - .03); rail.rotation.y = -ang; G.add(rail); } return G; }

// ------------------------------------------------------------------ không khí: áp nền/sương/môi trường mỗi khung (update nhận {scene})
export function atmo({ bg, fog, exp, envI } = {}) { let done = false; return (scene) => { if (!scene || done) return; done = true;
  if (bg) scene.background = new THREE.Color(bg); if (exp) scene.fog = new THREE.FogExp2(exp[0], exp[1]); else if (fog) scene.fog = new THREE.Fog(...fog); if (envI != null) scene.environmentIntensity = envI; }; }
// gom update con (snowfall, rain, fogLayers, sea...) + atmo
export function finish(G, { view, env = 'night', light, ownLights, times, aper, atmo: A, extra } = {}) {
  const ups = []; G.traverse(o => { if (o.userData && o.userData.update) ups.push(o.userData.update); });
  return { object: G, view, env, light, ownLights, times, aper, update: (t, ctx = {}) => { if (A) A(ctx.scene); for (const u of ups) u(t, ctx.camera); if (extra) extra(t, ctx); } };
}
