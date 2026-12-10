// Nhân vật người tham số hóa (dùng lại cho mọi phim): khung xương nhóm-khớp, mặt có mắt/mi/mày/miệng điều khiển được,
// trang phục (áo, quần, khăn/nón) đổi bằng spec. Đơn vị mét, nhìn về +z, chân ở y=0.
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';

export const OUTFITS = {
  nongdan: { skin: '#e0a77e', hair: '#1d1612', shirt: '#8a5a32', pants: '#3a2f2a', sash: '#a8432b', head: 'khan', headCol: '#2f3a5c', buttons: '#2a1e16' },
  nongdanNonLa: { skin: '#e0a77e', hair: '#1d1612', shirt: '#6f7f5a', pants: '#2c2622', sash: '#7a3e22', head: 'nonla', headCol: '#d8c08a', buttons: '#2a1e16' },
  phuNu: { skin: '#eab38c', hair: '#120d0b', shirt: '#b8483a', pants: '#1f1b1a', sash: '#d8a23a', head: 'bun', headCol: '#120d0b', buttons: '#efe3c8' },
  quanQuan: { skin: '#dba07a', hair: '#1a1410', shirt: '#2d4a8a', pants: '#1e2238', sash: '#d4a82c', head: 'mu', headCol: '#121212', buttons: '#d4a82c' },
  ongLao: { skin: '#d49a74', hair: '#e8e4dc', shirt: '#d8cfba', pants: '#8a7e6a', sash: '#6a5a46', head: 'bald', headCol: '#e8e4dc', buttons: '#5a4a36', beard: true },
};

// biểu cảm: brow (âm = cau/giận, dương = lo/buồn: đầu trong nhướng), raise, lid (mí khép sẵn), smile (-1..1), open, w (độ rộng miệng)
export const FACES = {
  neutral:   { brow: 0, raise: 0, lid: .12, smile: .15, open: 0, w: 1 },
  happy:     { brow: .05, raise: .2, lid: .18, smile: .9, open: .25, w: 1.15 },
  joy:       { brow: .1, raise: .5, lid: .35, smile: 1, open: .7, w: 1.25 },
  sad:       { brow: .9, raise: .3, lid: .35, smile: -.7, open: 0, w: .85 },
  worried:   { brow: .75, raise: .55, lid: .1, smile: -.35, open: .12, w: .8 },
  surprised: { brow: .2, raise: 1, lid: -.15, smile: 0, open: .85, w: .7 },
  angry:     { brow: -.9, raise: -.2, lid: .3, smile: -.6, open: .2, w: 1.05 },
  determined:{ brow: -.4, raise: 0, lid: .22, smile: .2, open: 0, w: .95 },
  sleepy:    { brow: .2, raise: -.1, lid: .65, smile: .1, open: 0, w: .9 },
  awe:       { brow: .35, raise: .8, lid: -.05, smile: .35, open: .45, w: .85 },
};
export function blendFace(a, b, t) { const r = {}; for (const k of Object.keys(FACES.neutral)) r[k] = lerp(a[k] ?? FACES.neutral[k], b[k] ?? FACES.neutral[k], t); return r; }

export function makeHuman(S, spec = {}) {
  const { mk, group, M, G } = S;
  const O = { ...OUTFITS.nongdan, ...(OUTFITS[spec.outfit] || {}), ...(spec.colors || {}) };
  const sc = spec.scale ?? 1;
  const root = group({ name: spec.name || 'human' }); root.scale.setScalar(sc);
  const skin = M('skin', O.skin), shirt = M('cloth', O.shirt), pants = M('cloth', O.pants), hair = M('hair', O.hair);
  const J = {};
  J.hips = group({ p: [0, .7, 0], parent: root });
  mk(G.sphere(.15, 24, 16), pants, { p: [0, -.02, 0], s: [1.12, .72, .86], parent: J.hips });
  J.spine = group({ parent: J.hips });
  mk(G.sphere(.15, 24, 16), shirt, { p: [0, .09, 0], s: [1.05, .95, .78], parent: J.spine });
  mk(G.torus(.148, .026, 8, 28), M('cloth', O.sash), { p: [0, .03, 0], r: [Math.PI / 2, 0, 0], s: [1.02, .8, 1], parent: J.spine });
  J.chest = group({ p: [0, .16, 0], parent: J.spine });
  const torso = G.lathe([[0, -.13], [.14, -.12], [.148, -.02], [.155, .08], [.168, .17], [.16, .23], [.115, .27], [.055, .285], [0, .285]], 28);
  mk(torso, shirt, { s: [1, 1, .74], parent: J.chest });
  for (let i = 0; i < 4; i++) mk(G.sphere(.011, 8, 6), M('ceramic', O.buttons), { p: [0, .2 - i * .07, .118 - i * .004], parent: J.chest, outline: false });
  J.neck = group({ p: [0, .26, 0], parent: J.chest });
  mk(G.cyl(.058, .064, .1, 14), skin, { p: [0, .03, 0], parent: J.neck });
  J.head = group({ p: [0, .07, 0], parent: J.neck });
  const H = group({ p: [0, .16, 0], parent: J.head });   // tâm đầu
  mk(G.sphere(.165, 32, 24), skin, { s: [1, 1.04, .97], parent: H });
  for (const sx of [-1, 1]) mk(G.sphere(.035, 12, 10), skin, { p: [sx * .162, -.01, -.005], s: [.5, 1, .75], parent: H });
  mk(G.sphere(.026, 12, 10), skin, { p: [0, -.025, .158], s: [1, .9, 1], parent: H });
  // tóc + mũ
  if (O.head !== 'bald') mk(G.sphere(.174, 28, 16, { thetaLength: Math.PI * .52, uv: true }), hair, { p: [0, .005, -.012], r: [-.68, 0, 0], parent: H });
  else mk(G.sphere(.17, 24, 12, { thetaStart: Math.PI * .42, thetaLength: Math.PI * .2, uv: true }), hair, { r: [-.2, 0, 0], parent: H });
  if (O.head === 'khan') mk(G.torus(.128, .027, 10, 32), M('cloth', O.headCol), { p: [0, .118, -.02], r: [Math.PI / 2 - .32, 0, 0], parent: H });
  if (O.head === 'nonla') {
    const hat = group({ p: [0, .12, -.005], r: [-.08, 0, 0], parent: H });
    mk(G.cone(.36, .17, 36, { open: true }), M('thatch', O.headCol, { rep: .6, nor: .5 }), { p: [0, .05, 0], parent: hat });
    mk(G.torus(.36, .006, 4, 40), M('wood', '#b89660', { noTex: true }), { p: [0, -.035, 0], r: [Math.PI / 2, 0, 0], parent: hat });
  }
  if (O.head === 'bun') mk(G.sphere(.07, 16, 12), hair, { p: [0, .06, -.16], parent: H });
  if (O.head === 'mu') mk(G.cyl(.15, .17, .12, 24), M('cloth', O.headCol), { p: [0, .13, -.01], parent: H });
  if (O.beard) mk(G.cone(.07, .16, 14), M('hair', O.hair), { p: [0, -.16, .11], r: [Math.PI - .35, 0, 0], parent: H });
  // —— mặt ——
  const F = {};
  const eyeW = M('eye', '#fbf8f2'), iris = M('pupil', spec.iris || '#3a2414'), pup = M('pupil', '#0c0806');
  F.eyes = []; F.lids = []; F.brows = [];
  for (const sx of [-1, 1]) {
    const e = group({ p: [sx * .063, .022, .128], r: [0, sx * .22, 0], parent: H });
    mk(G.sphere(.041, 20, 16), eyeW, { s: [1, 1.18, .6], parent: e, outline: false, cast: false });
    const ir = group({ p: [0, 0, .021], parent: e });
    mk(G.sphere(.026, 16, 12), iris, { s: [1, 1.12, .35], parent: ir, outline: false, cast: false });
    mk(G.sphere(.0145, 12, 10), pup, { p: [0, 0, .005], s: [1, 1.1, .4], parent: ir, outline: false, cast: false });
    mk(G.sphere(.0068, 8, 6), M('emissive', '#ffffff'), { p: [.009, .012, .01], parent: ir, outline: false, cast: false });
    const lid = group({ parent: e });
    mk(G.sphere(.045, 20, 10, { thetaLength: Math.PI / 2, uv: true }), skin, { s: [1.05, 1.22, .93], parent: lid, cast: false, ow: .6 });
    const brow = group({ p: [sx * .064, .078, .133], parent: H });
    mk(G.capsule(.0095, .052), M('hair', O.hair), { r: [0, 0, Math.PI / 2], parent: brow, cast: false, outline: false });
    F.eyes.push(ir); F.lids.push(lid); F.brows.push({ g: brow, sx });
  }
  for (const sx of [-1, 1]) mk(G.sphere(.03, 12, 8), M('skin', spec.blush || '#e8907e'), { p: [sx * .1, -.045, .125], s: [1, .7, .25], parent: H, outline: false, cast: false });
  const mouth = group({ p: [0, -.078, .148], r: [-.25, 0, 0], parent: H });
  const hole = mk(G.sphere(.03, 16, 12), M('beak', '#5a1c1c'), { s: [1.3, .1, .4], parent: mouth, outline: false, cast: false });
  const lip = mk(G.torus(.026, .0055, 6, 20, Math.PI), M('beak', '#7a3a30'), { p: [0, 0, .006], parent: mouth, outline: false, cast: false });
  F.mouth = { g: mouth, hole, lip };

  // —— tay chân ——
  const limb = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const sh = group({ p: [sx * .168, .17, -.005], parent: J.chest });
    mk(G.sphere(.06, 16, 12), shirt, { parent: sh });
    mk(G.capsule(.05, .17), shirt, { p: [0, -.12, 0], parent: sh });
    const el = group({ p: [0, -.245, 0], parent: sh });
    mk(G.capsule(.046, .13), shirt, { p: [0, -.09, 0], parent: el });
    const wr = group({ p: [0, -.215, 0], parent: el });
    mk(G.sphere(.05, 16, 12), skin, { p: [0, -.045, .005], s: [.82, 1.08, .58], parent: wr });
    mk(G.capsule(.016, .035), skin, { p: [sx * -.035, -.03, .028], r: [.5, 0, sx * .6], parent: wr });
    const hp = group({ p: [sx * .085, -.04, 0], parent: J.hips });
    mk(G.capsule(.072, .2), pants, { p: [0, -.15, 0], parent: hp });
    const kn = group({ p: [0, -.315, 0], parent: hp });
    mk(G.capsule(.06, .1), pants, { p: [0, -.06, 0], parent: kn });
    mk(G.capsule(.046, .13), skin, { p: [0, -.19, 0], parent: kn });
    const an = group({ p: [0, -.3, 0], parent: kn });
    mk(G.sphere(.06, 16, 10), skin, { p: [0, -.022, .045], s: [.78, .42, 1.55], parent: an });
    J['sh' + side] = sh; J['el' + side] = el; J['wr' + side] = wr; J['hp' + side] = hp; J['kn' + side] = kn; J['an' + side] = an;
  };
  limb('L'); limb('R');

  // —— áp tư thế: giá trị "giải phẫu" → góc Euler ——
  function pose(p) {
    const r = (g, v, f) => { if (g && v) f(g.rotation, v); };
    root.position.y = (p.rootY ?? 0) * sc;
    J.hips.rotation.set(p.hips?.[0] ?? 0, p.hips?.[1] ?? 0, p.hips?.[2] ?? 0);
    for (const k of ['spine', 'chest', 'neck', 'head']) J[k].rotation.set(p[k]?.[0] ?? 0, p[k]?.[1] ?? 0, p[k]?.[2] ?? 0);
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1, a = p['sh' + s] || [0, 0, 0];   // [gập trước, xoay, dạng ngang]
      J['sh' + s].rotation.set(-a[0], sx * a[1], sx * (a[2] + .06));
      J['el' + s].rotation.set(-(p['el' + s]?.[0] ?? .15), 0, 0);
      const w = p['wr' + s] || [0, 0, 0]; J['wr' + s].rotation.set(-w[0], sx * w[1], sx * w[2]);
      const h = p['hp' + s] || [0, 0, 0]; J['hp' + s].rotation.set(-h[0], sx * h[1], sx * h[2]);
      J['kn' + s].rotation.set(p['kn' + s]?.[0] ?? 0, 0, 0);
      J['an' + s].rotation.set(-(p['an' + s]?.[0] ?? 0), 0, 0);
    }
  }
  // —— mặt: f = blendFace(...) + {blink, lookX, lookY, talk} ——
  function face(f) {
    const blink = clamp(f.blink ?? 0), lidc = clamp(Math.max(f.lid ?? .12, blink), -.3, 1);
    const lc = lidc - Math.max(0, f.lookY ?? 0) * .18;
    for (const l of F.lids) l.rotation.x = -1.0 + lc * 2.5;
    for (const e of F.eyes) { e.position.x = (f.lookX ?? 0) * .012; e.position.y = (f.lookY ?? 0) * .011; }
    for (const b of F.brows) {
      b.g.position.y = .078 + (f.raise ?? 0) * .016; b.g.rotation.z = -b.sx * (f.brow ?? 0) * .32;
    }
    const open = clamp((f.open ?? 0) + (f.talk ?? 0) * .9, 0, 1.2), w = f.w ?? 1, sm = f.smile ?? 0;
    F.mouth.hole.scale.set(1.25 * w * (1 - open * .15), .08 + open * .95, .4);
    F.mouth.hole.visible = open > .04;
    F.mouth.lip.scale.set(w * 1.05, -Math.sign(sm || 1) * Math.max(.18, Math.abs(sm)) * (1 - open * .6), 1);
    F.mouth.lip.position.y = open * -.004 + (sm < 0 ? -.012 : .004);
  }
  pose({}); face(FACES.neutral);
  return { root, J, F, pose, face, outfit: O };
}
