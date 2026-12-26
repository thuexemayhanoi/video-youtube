// Nhân vật NGƯỜI LỚN bán hiện thực (tỉ lệ ~7.3 đầu) cho phim cổ trang Việt: đầu tạo hình (gò má, cằm, sống mũi, hốc mắt),
// mắt hạnh nhỏ có mí, ria/râu, áo thụng/viên lĩnh dài chấm gót, tay áo rộng, bàn tay có ngón, mũ ô sa (cánh chuồn) / mũ xung thiên.
// Dùng lại được cho phim dài: mọi phần là tham số (spec), pose/face là hàm thuần (không trạng thái).
// Đơn vị mét; nhân vật nhìn về +z, gót chân ở y = 0 (đứng) hoặc mông ở y = seatY (ngồi xếp bằng).
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';

export const ADULT_FACES = {
  neutral:   { brow: 0, raise: 0, lid: .22, smile: 0, open: 0, browL: 0, browR: 0 },
  impatient: { brow: -.55, raise: -.1, lid: .3, smile: -.45, open: 0 },
  hungry:    { brow: .5, raise: .25, lid: .25, smile: -.3, open: .1 },
  humble:    { brow: .15, raise: .1, lid: .28, smile: .25, open: 0 },
  sly:       { brow: -.1, raise: .15, lid: .16, smile: .6, open: 0, browL: .45, browR: -.25 },
  savor:     { brow: .2, raise: .1, lid: .5, smile: .7, open: .05 },
  curious:   { brow: .1, raise: .55, lid: .12, smile: .35, open: .1 },
  stunned:   { brow: .35, raise: 1, lid: -.1, smile: -.25, open: .55 },
  sheepish:  { brow: .6, raise: .4, lid: .3, smile: -.15, open: .1 },
};
export function mixFace(a, b, t) { const r = {}; for (const k of new Set([...Object.keys(ADULT_FACES.neutral), ...Object.keys(a), ...Object.keys(b)])) r[k] = lerp(a[k] ?? 0, b[k] ?? 0, t); return r; }

// —— đầu: hình cầu đơn vị nắn thành sọ người lớn ——
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gs = (x, s) => Math.exp(-(x * x) / (s * s));
export function headShape(x, y, z, o = {}) {        // (x,y,z) trên mặt cầu đơn vị → điểm trên đầu (mét)
  const W = o.w ?? .079, Hh = o.h ?? .118, D = o.d ?? .1;
  let X = x * W, Y = y * Hh, Z = z * D;
  const jaw = sm(.05, -1, y);                         // thu hàm dưới
  X *= 1 - (o.jaw ?? .3) * Math.pow(jaw, 1.15);
  if (z < 0) Z *= 1 + .07 * sm(-.2, .6, y);           // gáy tròn
  else {
    Z *= 1 - .035 * sm(.2, .8, y);                    // trán hơi dốc
    Z += .0075 * gs(y - .3, .09) * sm(.45, .9, z);    // gờ mày
    Z -= .009 * gs(Math.abs(x) - .37, .14) * gs(y - .16, .12) * sm(.5, .95, z);   // hốc mắt
    Z += .007 * gs(y + .42, .22) * sm(.6, .98, z) * gs(x, .45);                   // vùng miệng nhô
    Z += .006 * gs(y + .9, .16) * sm(.55, .95, z) * gs(x, .3);                     // cằm
    X += Math.sign(x) * .0045 * gs(y + .05, .16) * gs(Math.abs(x) - .7, .2) * sm(.1, .6, z);   // gò má
  }
  if (y < -.82) Y += (-.82 - y) * .025 * Hh / Hh;     // đáy cằm phẳng hơn
  return [X, Y, Z];
}
function makeHeadGeo(o, shading, LP) {
  const flat = shading === 'flat';
  let g = new THREE.SphereGeometry(1, flat ? 18 : LP?.lod ? 28 : LP?.lite ? 48 : 64, flat ? 14 : LP?.lod ? 20 : LP?.lite ? 34 : 48); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = headShape(p.getX(i), p.getY(i), p.getZ(i), o);
    if (shading === 'clay') { const k = 1 + .025 * Math.sin(v[0] * 90 + v[1] * 70) * Math.sin(v[2] * 80); v[0] *= k; v[2] *= k; }
    p.setXYZ(i, ...v); }
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals(); return g;
}
// điểm trên bề mặt đầu theo hướng (để đặt mắt/mũi/tai đúng chỗ)
function surf(o, x, y) { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return headShape(x, y, z, o); }

// —— vải có hoa văn (CanvasTexture) ——
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4; return t;
}
export function texMat(S, tex, o = {}) {           // vật liệu có ảnh, theo kiểu tô bóng của preset
  const sh = S.P.shading;
  if (sh === 'toon') return new THREE.MeshToonMaterial({ map: tex, gradientMap: S.M.grad, side: o.side ?? THREE.FrontSide });
  if (sh === 'flat') return new THREE.MeshStandardMaterial({ map: tex, flatShading: true, roughness: Math.max(.7, o.rough ?? .8), metalness: (o.metal ?? 0) * .5, side: o.side ?? THREE.FrontSide });
  if (sh === 'clay') return new THREE.MeshPhysicalMaterial({ map: tex, roughness: .62, sheen: .55, sheenRoughness: .45, sheenColor: new THREE.Color('#ffffff').multiplyScalar(.35),
    clearcoat: .06, clearcoatRoughness: .5, side: o.side ?? THREE.FrontSide });
  return new THREE.MeshPhysicalMaterial({ map: tex, roughness: o.rough ?? .8, metalness: o.metal ?? 0, sheen: o.sheen ?? .35, sheenRoughness: .5,
    sheenColor: new THREE.Color(o.sheenColor ?? '#ffffff').multiplyScalar(.5), clearcoat: o.clearcoat ?? 0, clearcoatRoughness: .3, side: o.side ?? THREE.FrontSide,
    envMapIntensity: S.P.light.env ?? 1 });
}
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const PATTERNS = {
  cloudsGold: (base, gold) => (g, w, h) => {      // gấm đỏ hoa văn mây vàng (áo bào chúa)
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = seeded(7); g.strokeStyle = gold; g.lineWidth = w / 170; g.globalAlpha = .55;
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = w * (.035 + r() * .03);
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.arc(x + dx, y + dy, s, Math.PI, 0); g.arc(x + dx + s * 1.6, y + dy, s * .6, Math.PI, 0); g.stroke();
        g.beginPath(); g.arc(x + dx + s * .4, y + dy + s * .05, s * .45, 0, Math.PI * 1.5); g.stroke(); } }
    g.globalAlpha = 1;
  },
  plainWeave: (base) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = seeded(3); g.globalAlpha = .06;
    for (let i = 0; i < h; i += 2) { g.fillStyle = r() > .5 ? '#ffffff' : '#000000'; g.fillRect(0, i, w, 1); } g.globalAlpha = 1; },
};
// bổ tử: hạc trắng trên nền lam (văn quan) — vẽ đơn giản bằng nét
export function buziCrane(base = '#1f3a66') {
  return (g, w, h) => {
    g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, h); g.fillStyle = base; g.fillRect(w * .05, h * .05, w * .9, h * .9);
    g.strokeStyle = '#e8eef0'; g.fillStyle = '#eef2f2'; g.lineCap = 'round';
    g.beginPath(); g.ellipse(w * .5, h * .5, w * .16, h * .09, -.5, 0, Math.PI * 2); g.fill();                    // thân
    g.lineWidth = w * .03; g.beginPath(); g.moveTo(w * .6, h * .44); g.quadraticCurveTo(w * .72, h * .25, w * .66, h * .17); g.stroke();   // cổ
    g.fillStyle = '#c43a2a'; g.beginPath(); g.arc(w * .66, h * .16, w * .025, 0, 7); g.fill();                     // đỉnh hồng
    g.strokeStyle = '#e8eef0'; g.lineWidth = w * .018; g.beginPath(); g.moveTo(w * .68, h * .17); g.lineTo(w * .8, h * .2); g.stroke();   // mỏ
    g.lineWidth = w * .05; g.strokeStyle = '#eef2f2'; g.beginPath(); g.moveTo(w * .46, h * .46); g.quadraticCurveTo(w * .2, h * .2, w * .1, h * .34); g.stroke();   // cánh
    g.strokeStyle = '#222'; g.lineWidth = w * .03; g.beginPath(); g.moveTo(w * .14, h * .34); g.lineTo(w * .1, h * .4); g.stroke();
    g.strokeStyle = '#d9d2c0'; g.lineWidth = w * .012; for (const k of [0, 1]) { g.beginPath(); g.moveTo(w * (.46 + k * .06), h * .57); g.lineTo(w * (.44 + k * .08), h * .82); g.stroke(); }
    g.strokeStyle = '#c9a24a'; g.lineWidth = w * .012; const r = seeded(11);
    for (let i = 0; i < 4; i++) { const x = w * (.18 + r() * .64), y = h * (.72 + r() * .14); g.beginPath(); g.arc(x, y, w * .04, Math.PI, 0); g.arc(x + w * .06, y, w * .025, Math.PI, 0); g.stroke(); }
  };
}
// viên long (rồng tròn) vàng cho chúa
export function roundDragon() {
  return (g, w, h) => {
    g.fillStyle = '#5a1410'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c99a3a'; g.beginPath(); g.arc(w / 2, h / 2, w * .47, 0, 7); g.fill();
    g.fillStyle = '#7a1a12'; g.beginPath(); g.arc(w / 2, h / 2, w * .42, 0, 7); g.fill();
    g.strokeStyle = '#e6be5a'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = w * .045; g.beginPath();
    for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 3.2 - .6, r = w * (.31 - i / 120 * .17); const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * .95; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.lineWidth = w * .012; g.strokeStyle = '#f3d98a';
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 3.2 - .6, r = w * (.31 - i / 40 * .17); const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * .95;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + 1.9) * w * .04, y + Math.sin(a + 1.9) * w * .04); g.stroke(); }
    g.fillStyle = '#e6be5a'; g.beginPath(); g.arc(w * .72, h * .3, w * .06, 0, 7); g.fill();   // đầu rồng
    g.fillStyle = '#c43a2a'; g.beginPath(); g.arc(w * .5, h * .5, w * .045, 0, 7); g.fill();   // ngọc
    g.strokeStyle = '#e6be5a'; g.lineWidth = w * .01; for (let i = 0; i < 12; i++) { const a = i / 12 * 7; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * .06, h / 2 + Math.sin(a) * w * .06); g.lineTo(w / 2 + Math.cos(a) * w * .1, h / 2 + Math.sin(a) * w * .1); g.stroke(); }
  };
}

export const ROLES = {
  quynh: { skin: '#d8a47e', hair: '#16110e', robe: '#24495e', robePattern: null, inner: '#e9e1cf', belt: '#4a1e16', beltPlaque: '#e8e2cc', hat: 'osa', hatCol: '#121010',
           buzi: 'crane', mustache: 'thin', beard: 'tuft', age: 0, shoe: '#151210', height: 1 },
  chua:  { skin: '#cf9d76', hair: '#15100d', robe: '#7c1d16', robePattern: 'cloudsGold', patternGold: '#c9973a', inner: '#efe5cf', belt: '#c9a24a', beltPlaque: '#3f8a6a', hat: 'xungthien', hatCol: '#121010',
           buzi: 'dragon', mustache: 'full', beard: 'long', age: .35, shoe: '#151210', height: 1.02, heavy: 1.08 },
  // vai bổ sung (v2.1) — dùng chung khung xương, đổi trang phục/mũ/tỉ lệ
  vuaLe:  { skin: '#dcaa82', hair: '#14100c', robe: '#c9962a', robePattern: 'cloudsGold', patternGold: '#7a1a12', inner: '#f2e8d2', belt: '#d8b04a', beltPlaque: '#2f7a5a', hat: 'binhthien', hatCol: '#141110',
           buzi: 'dragon', mustache: 'thin', beard: null, age: 0, shoe: '#2a1a10', height: 1.0 },
  quanVan: { skin: '#d2a07a', hair: '#15100d', robe: '#5a2a5a', robePattern: null, inner: '#ece2cc', belt: '#3a2a1a', beltPlaque: '#d8d0b8', hat: 'osa', hatCol: '#121010',
           buzi: 'crane', mustache: 'full', beard: 'long', age: .45, shoe: '#151210', height: .99, heavy: 1.04 },
  linh:   { skin: '#c9925f', hair: '#16110e', robe: '#7a2a1c', robePattern: null, inner: '#d8c8a8', belt: 'sash', sashCol: '#2a2622', hat: 'nondau', hatCol: '#d8b880',
           buzi: 'none', mustache: 'thin', beard: null, age: 0, shoe: '#2a2018', height: 1.0 },
  dan:    { skin: '#c48c62', hair: '#16110e', robe: '#6a5038', robePattern: null, inner: '#cbb89a', belt: 'sash', sashCol: '#3a2c20', hat: 'khan', hatCol: '#2a2420',
           buzi: 'none', mustache: null, beard: null, age: .2, shoe: '#3a2a1c', height: .97 },
  coDiem: { skin: '#e8b994', hair: '#100c0a', robe: '#a86a5a', robePattern: null, inner: '#efe2c8', belt: 'sash', sashCol: '#3f6a4a', hat: 'khanvan', hatCol: '#1a1412',
           buzi: 'none', mustache: null, beard: null, age: 0, shoe: '#2a1a12', height: .93, female: true, lip: '#c0645a' },
};

export function makeAdult(S, spec = {}) {
  const { mk, group, M, G } = S; const THREE_ = THREE;
  const R = { ...ROLES[spec.role || 'quynh'], ...(spec.colors || {}) };
  const seated = !!spec.seated, fem = !!R.female, hv = (R.heavy ?? 1) * (fem ? .86 : 1);
  const root = group({ name: spec.name || 'adult' }); root.scale.setScalar(R.height ?? 1);
  const skin = M('skin', R.skin), hairM = M('hair', R.hair);
  const robeTex = R.robePattern ? canvasTex(512, 512, PATTERNS[R.robePattern](R.robe, R.patternGold), [3, 2]) : canvasTex(256, 256, PATTERNS.plainWeave(R.robe), [4, 3]);
  const robe = texMat(S, robeTex, { sheen: .45, rough: .78, side: THREE.DoubleSide });
  robe.userData.kind = 'cloth';
  const inner = M('cloth', R.inner);
  const J = {};
  const hipY = seated ? (spec.seatY ?? .5) + .12 : .93;
  J.hips = group({ p: [0, hipY, 0], parent: root });
  // —— thân dưới ——
  if (!seated) {
    J.skirt = group({ parent: J.hips });
    const skirt = G.lathe([[0, 0], [.145 * hv, 0], [.175 * hv, -.1], [.2 * hv, -.32], [.225 * hv, -.6], [.255 * hv, -.86], [.258 * hv, -.875], [0, -.875]], 40);
    mk(skirt, robe, { s: [1, 1, .84], parent: J.skirt });
    for (const sx of [-1, 1]) {   // hia (ủng) mũi cong lộ dưới gấu áo — gắn vào khớp chân để bước
      const ft = group({ p: [sx * .085, -.885, .05], parent: J.hips }); J['foot' + (sx > 0 ? 'L' : 'R')] = ft;
      const sh = group({ parent: ft });
      mk(G.capsule(.04, .13), M('ceramic', R.shoe), { r: [Math.PI / 2, 0, 0], s: [1, 1, .7], parent: sh });
      mk(G.cone(.02, .05, 10), M('ceramic', R.shoe), { p: [0, .022, .11], r: [-.6, 0, 0], parent: sh });
    }
  } else {
    // ngồi xếp bằng: vạt áo trùm đùi, hai gối dạt sang bên
    mk(G.sphere(.3, 36, 20), robe, { p: [0, -.05, .1], s: [1.45 * hv, .4, 1.05], parent: J.hips });
    for (const sx of [-1, 1]) mk(G.sphere(.15, 24, 16), robe, { p: [sx * .33 * hv, -.06, .2], s: [1.2, .55, 1.1], parent: J.hips });
    mk(G.sphere(.2, 28, 16), robe, { p: [0, -.04, -.02], s: [1.1 * hv, .55, .9], parent: J.hips });
  }
  // —— thân trên ——
  J.spine = group({ parent: J.hips });
  mk(G.sphere(.16 * hv, 28, 16), robe, { p: [0, .02, 0], s: [1, .55, .82], parent: J.spine });
  J.chest = group({ p: [0, .2, 0], parent: J.spine });
  const torso = G.lathe([[0, -.22], [.155 * hv, -.22], [.168 * hv, -.12], [.182 * hv, .0], [.192 * hv, .1], [.19 * hv, .16], [.15, .22], [.08, .255], [0, .26]], 36);
  mk(torso, robe, { s: [1, 1, .74], parent: J.chest });
  mk(G.cyl(.068, .09, .08, 28, { open: true }), robe, { p: [0, .27, .004], parent: J.chest });   // cổ tròn viên lĩnh (đứng)
  mk(G.torus(.068, .01, 10, 32), inner, { p: [0, .31, .004], r: [Math.PI / 2, 0, 0], parent: J.chest, outline: false });
  // bổ tử
  if (R.buzi && R.buzi !== 'none') {
    const bz = R.buzi === 'dragon' ? canvasTex(256, 256, roundDragon()) : canvasTex(256, 256, buziCrane());
    const bzM = texMat(S, bz, { rough: .7, sheen: .3 });
    mk(new THREE.PlaneGeometry(.2 * hv, .2 * hv), bzM, { p: [0, .06, .146 * hv], r: [-.04, 0, 0], parent: J.chest, outline: false, cast: false });
  }
  // đai (vòng đai lỏng, trễ xuống phía trước)
  const belt = group({ p: [0, .0, .0], r: [R.belt === 'sash' ? 0 : .16, 0, 0], parent: J.spine });
  if (R.belt === 'sash') {   // thắt lưng vải buộc ngang eo, mối thắt rủ trước
    mk(G.torus(.168 * hv, .022, 8, 40), M('cloth', R.sashCol || '#3a2c20'), { s: [1, .76, 1], r: [Math.PI / 2, 0, 0], parent: belt });
    for (const sx of [-1, 1]) mk(G.box(.03, .2, .008, { round: .3 }), M('cloth', R.sashCol || '#3a2c20'), { p: [sx * .025, -.1, .13 * hv], r: [.08, 0, sx * .08], parent: belt, outline: false });
  } else if (R.belt) {
  mk(G.torus(.205 * hv, .016, 8, 40), M('cloth', R.belt), { s: [1, .84, 1], r: [Math.PI / 2, 0, 0], parent: belt });
  for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.1; mk(G.box(.045, .035, .012, { round: .2 }), M('ceramic', R.beltPlaque), { p: [Math.sin(a) * .205 * hv, 0, Math.cos(a) * .205 * hv * .84], r: [0, a, 0], parent: belt, outline: false }); }
  }
  // —— cổ, đầu ——
  J.neck = group({ p: [0, .235, -.01], parent: J.chest });
  mk(G.cyl(.054, .06, .1, 16), skin, { p: [0, .035, 0], parent: J.neck });
  J.head = group({ p: [0, .07, .012], parent: J.neck });
  const ho = fem ? { w: .072, h: .109, d: .094, jaw: .36 } : { w: .078, h: .116, d: .099, jaw: R.age > .2 ? .26 : .3 };
  const H = group({ p: [0, .1, .008], parent: J.head });
  mk(makeHeadGeo(ho, S.P.shading, S.P), skin, { parent: H });
  // tai
  for (const sx of [-1, 1]) { const e = surf(ho, sx * .985, .02); mk(G.sphere(.026, 14, 10), skin, { p: [e[0] - sx * .002, e[1] - .006, e[2] - .01], s: [.3, 1, .58], r: [0, sx * .2, 0], parent: H }); }
  // mũi: sống mũi + đầu mũi + cánh mũi
  const nb = surf(ho, 0, .13), nt = surf(ho, 0, -.24);
  const nose = group({ parent: H });
  mk(G.sphere(.02, 16, 12), skin, { p: [0, (nb[1] + nt[1]) / 2 + .0, (nb[2] + nt[2]) / 2 - .008], r: [-.3, 0, 0], s: [.4, 1.2, .62], parent: nose, outline: false });
  mk(G.sphere(.0112, 14, 10), skin, { p: [0, nt[1] + .002, nt[2] + .007], s: [1, .88, .9], parent: nose, outline: false });
  for (const sx of [-1, 1]) mk(G.sphere(.0075, 12, 8), skin, { p: [sx * .0105, nt[1] - .001, nt[2] - .002], s: [1, .8, .85], parent: nose, outline: false });
  { const sh = M('noseline', '#' + new THREE.Color(R.skin || '#d2a07a').multiplyScalar(.52).getHexString()); mk(G.tube([[-.0125, nt[1] - .0005, nt[2] + .002], [-.008, nt[1] - .0068, nt[2] + .0085], [0, nt[1] - .0085, nt[2] + .0115], [.008, nt[1] - .0068, nt[2] + .0085], [.0125, nt[1] - .0005, nt[2] + .002]], .0011, .0011, { seg: 14, rs: 6 }), sh, { parent: nose, outline: false, cast: false }); }
  // mắt hạnh nhỏ, mí trên, mày
  const F = { eyes: [], lids: [], lowers: [], brows: [] };
  const eyeW = M('eye', '#efe8dc'), iris = M('pupil', '#2a1a10');
  for (const sx of [-1, 1]) {
    const s0 = surf(ho, sx * .4, .15);
    const e = group({ p: [s0[0] - sx * .001, s0[1], s0[2] - .0045], r: [0, sx * .2, 0], parent: H });
    mk(G.sphere(.0128, 18, 12), eyeW, { s: [1.3, .74, .7], parent: e, outline: false, cast: false });
    const ir = group({ p: [0, -.0004, .0068], parent: e });
    mk(G.sphere(.0068, 16, 12), iris, { p: [0, .0007, 0], s: [1, 1, .45], parent: ir, outline: false, cast: false });
    mk(G.sphere(.0014, 6, 4), M('emissive', '#ffffff'), { p: [.002, .0022, .003], parent: ir, outline: false, cast: false });
    const lid = group({ parent: e });
    mk(G.sphere(.0142, 18, 8, { thetaLength: Math.PI / 2, uv: true }), skin, { s: [1.3, .78, .84], parent: lid, cast: false, outline: false });
    mk(G.torus(.0155, .0021, 6, 20, Math.PI), M('hair', '#1a120e'), { r: [0, 0, 0], s: [1.18, .64, .9], p: [0, .0006, .0036], parent: lid, outline: false, cast: false });   // hàng mi
    const low = group({ parent: e });
    mk(G.sphere(.0138, 16, 6, { thetaStart: Math.PI * .5, thetaLength: Math.PI * .5, uv: true }), skin, { s: [1.3, .72, .93], parent: low, cast: false, outline: false });
    const bs = surf(ho, sx * .4, .34);
    const brow = group({ p: [bs[0], bs[1], bs[2] + .0035], parent: H });
    mk(G.capsule(.0036, .03), hairM, { r: [0, 0, Math.PI / 2 + sx * .1], s: [1, 1, .7], parent: brow, cast: false, outline: false });
    F.eyes.push(ir); F.lids.push(lid); F.lowers.push(low); F.brows.push({ g: brow, sx, y0: bs[1] });
  }
  // miệng: môi trên/dưới chia hai nửa (khóe nâng/hạ), khoang miệng tối, hàm dưới hạ khi nói
  const ms = surf(ho, 0, -.47);
  const mouth = group({ p: [0, ms[1], ms[2] - .004], parent: H });
  const lipM = M('skin', spec.lip || R.lip || '#a8604e');
  const hole = mk(G.sphere(.012, 16, 10), M('beak', '#2a0c0a'), { s: [1.5, .2, .5], p: [0, -.001, -.003], parent: mouth, outline: false, cast: false });
  const half = (y, r) => { const L = []; for (const sx of [-1, 1]) { const pv = group({ p: [0, y, 0], parent: mouth }); mk(G.capsule(r, .0115), lipM, { p: [sx * .0072, 0, 0], r: [0, 0, Math.PI / 2], s: [1, 1, .7], parent: pv, cast: false, outline: false }); L.push({ g: pv, sx }); } return L; };
  F.upper = half(.0028, .0026); F.lower = half(-.0032, .0034);
  F.mouth = { g: mouth, hole };
  // tóc (trán–thái dương), ria, râu
  mk(G.sphere(1, 40, 20, { thetaLength: Math.PI * .5, uv: true }), hairM, { p: [0, .006, -.01], s: [ho.w * 1.03, ho.h * .97, ho.d * 1.02], r: [-1.05, 0, 0], parent: H });
  const beardM = M('hair', R.age > .2 ? '#2a2420' : R.hair);
  if (R.mustache) for (const sx of [-1, 1]) {
    const L = R.mustache === 'full' ? .034 : .026, r = R.mustache === 'full' ? .0048 : .003;
    mk(G.capsule(r, L), beardM, { p: [sx * .017, ms[1] + .006, ms[2] + .003], r: [0, sx * .25, sx * (Math.PI / 2 - .62)], parent: H, cast: false, outline: false });
  }
  const chin = surf(ho, 0, -.86);
  if (R.beard === 'long') { mk(G.cone(.017, .11, 12), beardM, { p: [0, chin[1] - .045, chin[2] - .006], r: [Math.PI + .18, 0, 0], s: [1.1, 1, .6], parent: H, cast: false }); }
  if (R.beard === 'tuft') mk(G.cone(.009, .04, 10), beardM, { p: [0, chin[1] - .015, chin[2] + .002], r: [Math.PI + .3, 0, 0], parent: H, cast: false, outline: false });
  // —— mũ ——
  const hatM = M('ceramic', R.hatCol), gold = M('gold', '#c9a24a');
  const cap = ['osa', 'xungthien', 'binhthien'].includes(R.hat);
  const hat = group({ p: [0, cap ? .068 : .056, cap ? -.01 : -.006], r: [cap ? -.03 : .04, 0, 0], parent: H });
  if (cap) {
    mk(G.lathe([[0, -.012], [.091, -.012], [.094, 0], [.092, .045], [.08, .078], [.05, .093], [0, .095]], 32), hatM, { p: [0, 0, -.006], s: [1, 1, 1.17], parent: hat });
    mk(G.sphere(.062, 24, 14), hatM, { p: [0, .085, -.05], s: [1.05, .95, .78], parent: hat });   // bướu sau
  } else {   // không mũ cứng: vòm tóc phủ đỉnh đầu + búi sau gáy (khăn, nón, khăn vấn)
    mk(G.sphere(1, 36, 16, { thetaLength: Math.PI * .37, uv: true }), hairM, { p: [0, -.05, -.008], s: [ho.w * 1.1, ho.h * 1.06, ho.d * 1.12], r: [-.12, 0, 0], parent: hat });
    mk(G.sphere(.04, 16, 12), hairM, { p: [0, -.01, -.105], s: [1, .9, .9], parent: hat });
  }
  if (R.hat === 'binhthien') {     // mũ bình thiên: tấm phẳng trên đỉnh, chuỗi ngọc rủ trước sau
    const top = group({ p: [0, .13, -.02], r: [-.06, 0, 0], parent: hat });
    mk(G.box(.17, .012, .3, { round: .2 }), hatM, { parent: top });
    mk(G.box(.172, .004, .302, { round: .2 }), gold, { p: [0, .007, 0], parent: top, outline: false });
    for (const sz of [-1, 1]) for (let i = 0; i < 9; i++) { const x = (i - 4) * .019;
      for (let k = 0; k < 6; k++) mk(G.sphere(.0042, 8, 6), M('ceramic', k % 2 ? '#c43a2a' : '#e8e0c8'), { p: [x, -.014 - k * .011, sz * .148], parent: top, outline: false, cast: false }); }
    mk(G.torus(.094, .007, 8, 36), gold, { p: [0, -.004, -.006], r: [Math.PI / 2, 0, 0], s: [1, 1.12, 1], parent: hat, outline: false });
    mk(G.cyl(.004, .004, .3, 8), gold, { p: [0, .06, -.006], r: [0, 0, Math.PI / 2], parent: hat, outline: false });   // trâm ngang
  }
  if (R.hat === 'nondau') {        // nón dấu lính: nón chóp thấp, núm đỏ
    const n = group({ p: [0, .055, -.01], parent: hat });
    mk(G.cone(.2, .11, 32, { open: true }), M('thatch', R.hatCol, { rep: .6, nor: .5 }), { p: [0, .02, 0], parent: n });
    mk(G.sphere(.014, 10, 8), M('ceramic', '#b2231a'), { p: [0, .085, 0], parent: n, outline: false });
    mk(G.torus(.2, .005, 4, 40), M('wood', '#8a6a3a', { noTex: true }), { p: [0, -.035, 0], r: [Math.PI / 2, 0, 0], parent: n, outline: false });
  }
  if (R.hat === 'khan') mk(G.torus(.083, .016, 10, 32), M('cloth', R.hatCol), { p: [0, .017, -.014], r: [Math.PI / 2 - .14, 0, 0], s: [1.02, 1.2, 1], parent: hat });
  if (R.hat === 'khanvan') {       // khăn vấn (mấn) quấn tròn quanh đầu
    for (let k = 0; k < 3; k++) mk(G.torus(.08 + k * .006, .018, 10, 36), M('cloth', R.hatCol), { p: [0, .012 + k * .02, -.015 - k * .007], r: [Math.PI / 2 - .13, 0, 0], s: [1.02, 1.2, 1], parent: hat });
  }
  if (R.hat === 'osa') {
    for (const sx of [-1, 1]) { const w = group({ p: [sx * .06, .1, -.095], parent: hat });
      mk(G.cyl(.004, .004, .08, 8), hatM, { r: [0, 0, Math.PI / 2], p: [sx * .04, 0, 0], parent: w });
      mk(G.cyl(.03, .03, .003, 28), hatM, { p: [sx * .1, .006, 0], r: [Math.PI / 2, 0, .12 * sx], s: [2.1, 1, 1], parent: w }); }
  } else if (R.hat === 'xungthien') {
    mk(G.torus(.094, .007, 8, 36), gold, { p: [0, -.004, -.006], r: [Math.PI / 2, 0, 0], s: [1, 1.12, 1], parent: hat, outline: false });
    mk(G.sphere(.012, 12, 8), M('ceramic', '#b2231a'), { p: [0, .03, .104], parent: hat, outline: false });
    mk(G.cyl(.006, .012, .03, 12), gold, { p: [0, .158, -.05], parent: hat, outline: false });
    mk(G.sphere(.014, 14, 10), gold, { p: [0, .178, -.05], parent: hat, outline: false });
    mk(G.torus(.064, .005, 6, 28), gold, { p: [0, .085, -.05], r: [Math.PI / 2, 0, 0], s: [1.05, .78, 1], parent: hat, outline: false });
  }
  // —— tay: tay áo rộng (thụng) + bàn tay có ngón ——
  const arm = side => {
    const sx = side === 'L' ? 1 : -1;
    const sh = group({ p: [sx * .19 * hv, .175, -.01], parent: J.chest });
    mk(G.sphere(.066, 18, 12), robe, { parent: sh });
    mk(G.cyl(.063, .066, .28, 18, { open: true }), robe, { p: [0, -.14, 0], parent: sh });
    const el = group({ p: [0, -.28, 0], parent: sh });
    mk(G.sphere(.066, 16, 10), robe, { parent: el });
    // tay áo loe, đáy võng xuống (vạt thụng)
    const slv = G.lathe([[.066, .02], [.074, -.06], [.08, -.15], [.084, -.22], [.084, -.235], [.05, -.235]], 22);
    mk(slv, robe, { p: [0, 0, .008], s: [1, 1, 1.0], parent: el });
    mk(G.sphere(.1, 20, 14), robe, { p: [0, -.15, -.045], s: [.55, 1.05, .8], parent: el });
    const wr = group({ p: [0, -.235, .01], parent: el });
    mk(G.cyl(.026, .03, .07, 12), skin, { p: [0, .01, 0], parent: wr });
    const hand = group({ p: [0, -.035, 0], parent: wr });
    mk(G.box(.072, .08, .027, { round: .35 }), skin, { p: [0, -.035, 0], parent: hand });
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = group({ p: [sx * (.024 - i * .016), -.074, 0], parent: hand });
      const L1 = [.034, .039, .036, .028][i];
      mk(G.capsule(.0085, L1), skin, { p: [0, -L1 / 2 - .004, 0], parent: f, outline: false });
      const f2 = group({ p: [0, -L1 - .006, 0], parent: f });
      mk(G.capsule(.0078, L1 * .7), skin, { p: [0, -L1 * .35 - .004, 0], parent: f2, outline: false });
      fingers.push([f, f2]);
    }
    const th = group({ p: [sx * .035, -.022, .012], r: [0, 0, sx * .7], parent: hand });
    mk(G.capsule(.0095, .04), skin, { p: [0, -.025, 0], parent: th, outline: false });
    J['sh' + side] = sh; J['el' + side] = el; J['wr' + side] = wr; J['hand' + side] = hand; J['fing' + side] = fingers; J['th' + side] = th;
  };
  arm('L'); arm('R');

  function pose(p) {
    const e = (g, v) => g.rotation.set(v?.[0] ?? 0, v?.[1] ?? 0, v?.[2] ?? 0);
    root.position.y = p.rootY ?? 0;
    for (const s of ['L', 'R']) { const f = J['foot' + s]; if (!f) continue; const st = p['step' + s] || [0, 0];
      f.position.z = .05 + st[0]; f.position.y = -.885 + st[1] - (p.rootY ?? 0); f.rotation.x = -(st[2] ?? 0); }
    if (J.skirt) J.skirt.rotation.set(p.skirt?.[0] ?? 0, 0, p.skirt?.[2] ?? 0);
    e(J.hips, p.hips); e(J.spine, p.spine); e(J.chest, p.chest); e(J.neck, p.neck); e(J.head, p.head);
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1, a = p['sh' + s] || [.05, 0, .12];
      if (p['ik' + s]) ik(s, p['ik' + s], p['pole' + s]);
      else {
      J['sh' + s].rotation.set(-a[0], sx * a[1], sx * a[2]);
      J['el' + s].rotation.set(-(p['el' + s]?.[0] ?? .3), sx * (p['el' + s]?.[1] ?? 0), 0); }
      const w = p['wr' + s] || [0, 0, 0]; J['wr' + s].rotation.set(-w[0], sx * w[1], sx * w[2]);
      const c = p['curl' + s] ?? .25;
      J['fing' + s].forEach(([f, f2], i) => { const k = c * (1 + i * .08); f.rotation.x = -k * 1.2; f2.rotation.x = -k * 1.3; f.rotation.z = sx * (i - 1.5) * .05 * (1 - c); });
      J['th' + s].rotation.x = -(p['thumb' + s] ?? c) * .8;
    }
  }
  // IK hai đốt: đích (lòng bàn tay) trong hệ ngực, pole = hướng khuỷu
  const _P = new THREE.Vector3(), _u = new THREE.Vector3(), _pl = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _z = new THREE.Vector3();
  const LA = .28, LB = .235 + .075;
  function ik(s, target, pole) {
    const sh = J['sh' + s], sx = s === 'L' ? 1 : -1;
    _P.set(...target).sub(sh.position); let d = _P.length(); d = clamp(d, .08, LA + LB - .002); _P.normalize();
    const cosE = (LA * LA + LB * LB - d * d) / (2 * LA * LB), flex = Math.PI - Math.acos(clamp(cosE, -1, 1));
    const A = Math.acos(clamp((LA * LA + d * d - LB * LB) / (2 * LA * d), -1, 1));
    _pl.set(...(pole || [sx * .4, -1, -.35])).normalize(); _pl.addScaledVector(_P, -_P.dot(_pl)).normalize();
    _u.copy(_P).multiplyScalar(Math.cos(A)).addScaledVector(_pl, Math.sin(A)).normalize();   // hướng cánh tay trên
    _q.setFromUnitVectors(new THREE.Vector3(0, -1, 0), _u);
    // xoay quanh trục cánh tay để mặt gập khuỷu (+z cục bộ) hướng về đích
    _z.set(0, 0, 1).applyQuaternion(_q); const want = _P.clone().addScaledVector(_u, -_P.dot(_u)).normalize();
    let ang = Math.acos(clamp(_z.dot(want), -1, 1)); if (_z.clone().cross(want).dot(_u) < 0) ang = -ang;
    _q2.setFromAxisAngle(_u, ang); sh.quaternion.copy(_q2.multiply(_q));
    J['el' + s].rotation.set(-flex, 0, 0);
  }
  function face(f) {
    const blink = clamp(f.blink ?? 0), lid = clamp(Math.max(f.lid ?? .2, blink), -.3, 1);
    for (const l of F.lids) l.rotation.x = -1.25 + (lid - Math.max(0, f.lookY ?? 0) * .2) * 2.6;
    for (const l of F.lowers) l.rotation.x = .25 - (f.smile ?? 0) * .15 * (1 - blink);
    for (const ir of F.eyes) { ir.position.x = (f.lookX ?? 0) * .0045; ir.position.y = (f.lookY ?? 0) * .0035; }
    for (const b of F.brows) { const own = b.sx > 0 ? (f.browL ?? 0) : (f.browR ?? 0);
      b.g.position.y = b.y0 + ((f.raise ?? 0) + own) * .0055; b.g.rotation.z = -b.sx * (f.brow ?? 0) * .3; }
    const open = clamp((f.open ?? 0) + (f.talk ?? 0) * .85, 0, 1.1), smile = f.smile ?? 0;
    F.mouth.hole.scale.set(1.5 - open * .3, .2 + open * 1.6, .5); F.mouth.hole.visible = open > .03;
    for (const u of F.upper) { u.g.rotation.z = u.sx * smile * .28; u.g.position.y = .0035 + open * .0012; }
    for (const u of F.lower) { u.g.rotation.z = u.sx * smile * .22; u.g.position.y = -.004 - open * .011; }
  }
  // gắn đạo cụ vào lòng bàn tay
  function hold(obj, side, o = {}) { const hnd = J['hand' + side]; hnd.add(obj); obj.position.set(...(o.p || [0, -.07, .025])); if (o.r) obj.rotation.set(...o.r); return obj; }
  pose({}); face(ADULT_FACES.neutral);
  return { root, J, F, pose, face, hold, role: R };
}

// —— thư viện tư thế người lớn (pose thuần) ——
export const AP = {
  stand: t => ({ spine: [.02 + .01 * Math.sin(t * 1.5), .015 * Math.sin(t * .4), 0], chest: [.01 * Math.sin(t * 1.5 + .4), 0, 0], head: [.02 * Math.sin(t * .6), .03 * Math.sin(t * .27), 0],
    shL: [.12, 0, .12], shR: [.12, 0, .12], elL: [.55], elR: [.55], wrL: [0, .3, 0], wrR: [0, .3, 0], curlL: .45, curlR: .45 }),
  // đi bộ trong áo dài: ph = pha (1 = hai bước), amt 0..1.2 — bước chân lộ dưới gấu, hông nhấp, vai đánh, vạt áo đung đưa
  walk: (ph, amt = 1) => { const T = Math.PI * 2, s = Math.sin(ph * T), c = Math.cos(ph * T), a = amt;
    const lift = x => Math.max(0, Math.sin(x * T)) * .06 * a;
    return { rootY: -.01 * a + .016 * a * Math.abs(c), hips: [0, .07 * a * s, .025 * a * c], spine: [.04 * a, -.1 * a * s, 0], chest: [0, -.05 * a * s, 0], head: [.04, .06 * a * s, 0],
      stepL: [.17 * a * s, lift(ph), .25 * a * s], stepR: [-.17 * a * s, lift(ph + .5), -.25 * a * s], skirt: [-.05 * a * s, 0, .02 * a * c],
      shL: [-.22 * a * s + .1, 0, .1], shR: [.22 * a * s + .1, 0, .1], elL: [.45 + .15 * Math.max(0, -s) * a], elR: [.45 + .15 * Math.max(0, s) * a], curlL: .45, curlR: .45 }; },
  // chắp tay trước bụng (vái)
  clasp: { shL: [.55, -.25, .2], shR: [.55, -.25, .2], elL: [1.35, -.3], elR: [1.35, -.3], wrL: [.1, .5, .3], wrR: [.1, .5, .3], curlL: .5, curlR: .5 },
  // mời: tay phải ngửa lòng đưa ra phía trước-ngang
  offerR: { shR: [.75, -.15, .25], elR: [.65], wrR: [-.2, -1.3, .0], curlR: .1, thumbR: .05 },
  // ngồi: tay đặt trên gối
  seatRest: { spine: [-.02, 0, 0], shL: [.35, 0, .28], shR: [.35, 0, .28], elL: [.9], elR: [.9], wrL: [.4, 0, 0], wrR: [.4, 0, 0], curlL: .35, curlR: .35 },
  merge: (...ps) => { const o = {}; for (const p of ps) for (const [k, v] of Object.entries(p || {})) o[k] = v; return o; },
  mix: (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k];
    if (Array.isArray(x) || Array.isArray(y)) { const X = x || [0, 0, 0], Y = y || [0, 0, 0]; o[k] = [0, 1, 2].map(i => lerp(X[i] ?? 0, Y[i] ?? 0, t)); }
    else o[k] = lerp(x ?? (k.startsWith('curl') ? .3 : 0), y ?? (k.startsWith('curl') ? .3 : 0), t); } return o; },
};
