// 12 con giáp + mèo: thú bốn chân tham số hoá (chuột, trâu, hổ, mèo, ngựa, dê, chó, lợn, khỉ), rắn, rồng, gà trống.
// Mọi con nhìn về +z, gốc ở mặt đất. Giao diện giống người lớn của kit: root, J.head, size (độ lớn để đặt máy), animate(t, o).
import * as THREE from 'three';
import { clamp, lerp } from '../../engine/util.js';
import { makeBird } from '../../engine/kit/bird.js';

// đơn vị chuẩn: thân dài 1.0; sc = cỡ thật (m) chiều dài thân
export const KINDS = {
  rat:    { sc: .26, body: [1, .42, .45], leg: [.24, .055], neck: [.12, 1.25], head: [.2, .62, .1], ears: 'round', tail: [1.1, .03, .012, 'thin'], whisk: 1,
            col: { body: '#8a8078', belly: '#d8cfc4', muzzle: '#d8cfc4', ear: '#e8a8a8', nose: '#e88a8a', paw: '#e8b0a8', iris: '#2a1a10' } },
  ox:     { sc: 2.0, body: [1, .5, .5], leg: [.36, .075], neck: [.16, 1.15], head: [.2, .42, .13], ears: 'side', horns: 'buffalo', tail: [.6, .025, .02, 'tuft'], hoof: 1,
            col: { body: '#4a4a52', belly: '#5a5a62', muzzle: '#7a7a82', ear: '#6a6a72', nose: '#2a2a2e', paw: '#2a2a2e', horn: '#d8d0bc', iris: '#2a1a10' } },
  tiger:  { sc: 1.7, body: [1, .38, .4], leg: [.3, .07], neck: [.12, .95], head: [.2, .3, .12], ears: 'round', tail: [.8, .045, .03, 'ring'], stripes: 1,
            col: { body: '#e8862a', belly: '#f6eedc', muzzle: '#f6eedc', ear: '#2a2420', nose: '#c86a6a', paw: '#f6eedc', stripe: '#1e1a18', iris: '#d8a020' } },
  cat:    { sc: .5, body: [1, .36, .38], leg: [.27, .05], neck: [.12, .8], head: [.2, .15, .1], ears: 'pointy', tail: [.95, .035, .025, 'thin'], stripes: 1, whisk: 1,
            col: { body: '#a8a29a', belly: '#f2ece2', muzzle: '#f2ece2', ear: '#e8a8a8', nose: '#e88a8a', paw: '#f2ece2', stripe: '#5a544e', iris: '#8ac030' } },
  horse:  { sc: 2.0, body: [1, .4, .45], leg: [.5, .065], neck: [.42, .55], head: [.16, .6, .1], ears: 'small', mane: 1, tail: [.7, .06, .07, 'hair'], hoof: 1,
            col: { body: '#8a4a26', belly: '#9a5a32', muzzle: '#6a3a1e', ear: '#6a3a1e', nose: '#2a1a12', paw: '#2a1a12', mane: '#2a1a12', iris: '#2a1a10' } },
  donkey: { sc: 1.35, body: [1, .43, .47], leg: [.4, .062], neck: [.3, .6], head: [.18, .52, .11], ears: 'side', mane: 1, tail: [.6, .03, .025, 'tuft'], hoof: 1,
            col: { body: '#9a9490', belly: '#e8e0d4', muzzle: '#f2ebe0', ear: '#8a8480', nose: '#4a4442', paw: '#4a4442', mane: '#5a5450', iris: '#2a1a10' } },
  sheep:  { sc: 1.05, body: [1, .42, .45], leg: [.31, .055], neck: [.13, .55], head: [.17, .46, .09], ears: 'side', tail: [.15, .04, .03, 'thin'], hoof: 1,
            col: { body: '#f2eee6', belly: '#e8e2d6', muzzle: '#e8dcd0', ear: '#e8c8c0', nose: '#8a6a6a', paw: '#5a4a40', horn: '#c8b898', iris: '#c88a20' } },
  goat:   { sc: 1.05, body: [1, .42, .45], leg: [.36, .055], neck: [.22, .45], head: [.17, .46, .09], ears: 'side', horns: 'goat', beard: 1, tail: [.15, .04, .03, 'thin'], hoof: 1,
            col: { body: '#f2eee6', belly: '#e8e2d6', muzzle: '#e8dcd0', ear: '#e8c8c0', nose: '#8a6a6a', paw: '#5a4a40', horn: '#c8b898', iris: '#c88a20' } },
  dog:    { sc: .85, body: [1, .38, .42], leg: [.32, .06], neck: [.16, .65], head: [.2, .42, .11], ears: 'pointy', tail: [.45, .045, .035, 'curl'],
            col: { body: '#d8a050', belly: '#f2e2c4', muzzle: '#f2e2c4', ear: '#a8702a', nose: '#2a2020', paw: '#f2e2c4', iris: '#3a2410' } },
  pig:    { sc: 1.0, body: [1, .55, .58], leg: [.18, .07], neck: [.06, 1.3], head: [.24, .22, .17], ears: 'flop', snout: 1, tail: [.18, .02, .015, 'curl'], hoof: 1,
            col: { body: '#f2b0aa', belly: '#f6c4be', muzzle: '#f6c4be', ear: '#e8988e', nose: '#e88a84', paw: '#c8786e', iris: '#2a1a10' } },
  monkey: { sc: .62, body: [1, .4, .42], leg: [.36, .045], arm: 1.35, neck: [.08, .25], head: [.24, .14, .14], ears: 'monkey', tail: [1.2, .03, .02, 'thin'], face: '#e8c0a0',
            col: { body: '#7a5030', belly: '#c8a07a', muzzle: '#e8c0a0', ear: '#e8c0a0', nose: '#8a5a4a', paw: '#e8c0a0', iris: '#2a1a10' } },
};

function eyes(S, head, x, y, z, r, iris, yaw = .5) {
  const { mk, group, M, G } = S; const out = [];
  for (const sx of [-1, 1]) {
    const e = group({ p: [sx * x, y, z], r: [0, sx * yaw, 0], parent: head });
    mk(G.sphere(r, 16, 12), M('eye', '#fffaf0'), { s: [1, 1, .62], parent: e, outline: false, cast: false });
    mk(G.sphere(r * .66, 12, 10), M('pupil', iris), { p: [0, 0, r * .44], s: [1, 1, .45], parent: e, outline: false, cast: false });
    mk(G.sphere(r * .34, 10, 8), M('pupil', '#0e0806'), { p: [0, 0, r * .66], s: [1, 1, .4], parent: e, outline: false, cast: false });
    mk(G.sphere(r * .18, 8, 6), M('emissive', '#ffffff'), { p: [r * .22, r * .26, r * .78], parent: e, outline: false, cast: false });
    out.push(e);
  }
  return out;
}

export function makeBeast(S, kind, o = {}) {
  const { mk, group, M, G } = S; const K = KINDS[kind]; const C = { ...K.col, ...(o.colors || {}) };
  const root = group({ name: kind }); const inner = group({ parent: root }); inner.scale.setScalar(K.sc);
  const [L, W, H] = K.body, [legL, legR] = K.leg; const fur = c => M(kind === 'pig' ? 'skin' : 'cloth', c);
  const J = { legs: [], tail: [] };
  const by = legL + H * .45;
  J.body = group({ p: [0, by, 0], parent: inner });
  mk(G.sphere(.5, 28, 18), fur(C.body), { s: [W, H, L], parent: J.body });
  mk(G.sphere(.5, 20, 14), fur(C.belly), { p: [0, -H * .14, .04], s: [W * .86, H * .78, L * .82], parent: J.body, outline: false });
  if (K.stripes) for (let i = 0; i < 7; i++) { const z = -.36 + i * .11; for (const sx of [-1, 1]) mk(G.sphere(.5, 10, 8), M('cloth', C.stripe), { p: [sx * W * .44, H * .12, z], r: [0, 0, sx * .5], s: [.03, H * .55, .035], parent: J.body, outline: false, cast: false }); }
  // chân: hông (xoay x) → gối → bàn/móng
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const hip = group({ p: [sx * W * .3, -H * .18, sz * L * .32], parent: J.body });
    const ak = sz > 0 ? (K.arm ?? 1) : 1, l1 = (legL + H * .27) * .52 * ak, l2 = (legL + H * .27) * .5 * ak;
    mk(G.capsule(legR * (sz < 0 ? 1.25 : 1.1), l1), fur(C.body), { p: [0, -l1 / 2, 0], parent: hip });
    const knee = group({ p: [0, -l1, 0], parent: hip });
    mk(G.capsule(legR * .85, l2), fur(K.hoof ? C.body : C.paw), { p: [0, -l2 / 2, 0], parent: knee });
    mk(K.hoof ? G.cyl(legR * .95, legR * 1.1, legR * 1.3, 10) : G.sphere(legR * 1.15, 10, 8), M(K.hoof ? 'ceramic' : 'cloth', C.paw), { p: [0, -l2 - legR * (K.hoof ? .2 : .3), legR * .3], s: K.hoof ? [1, 1, 1] : [1, .6, 1.4], parent: knee, outline: !!K.hoof });
    J.legs.push({ hip, knee, front: sz > 0, sx });
  }
  // cổ + đầu
  const [nL, nTilt] = K.neck, [hr, snL, snR] = K.head;
  J.neck = group({ p: [0, H * .22, L * .42], r: [nTilt, 0, 0], parent: J.body });
  if (nL > .05) mk(G.capsule(Math.min(W, H) * (kind === 'horse' ? .22 : .3), nL), fur(C.body), { p: [0, nL / 2, 0], parent: J.neck });
  J.head = group({ p: [0, nL + hr * .3, 0], r: [-nTilt, 0, 0], parent: J.neck });
  const head = group({ parent: J.head }); J.headMesh = head;
  mk(G.sphere(hr, 24, 18), fur(C.body), { s: [1, .95, kind === 'horse' ? 1.2 : 1.05], parent: head });
  // mõm
  if (K.snout) {   // lợn: đĩa mõm tròn
    mk(G.cyl(hr * .42, hr * .48, hr * .4, 18), fur(C.muzzle), { p: [0, -hr * .12, hr * .95], r: [Math.PI / 2, 0, 0], parent: head });
    mk(G.cyl(hr * .38, hr * .38, .01, 18), M('skin', C.nose), { p: [0, -hr * .12, hr * 1.16], r: [Math.PI / 2, 0, 0], parent: head, outline: false });
    for (const sx of [-1, 1]) mk(G.sphere(hr * .07, 8, 6), M('pupil', '#5a2a2a'), { p: [sx * hr * .14, -hr * .12, hr * 1.17], parent: head, outline: false });
  } else if (kind === 'monkey') {
    mk(G.sphere(hr * .78, 18, 12), M('skin', K.face), { p: [0, -hr * .05, hr * .38], s: [1, .95, .7], parent: head, outline: false });
    mk(G.sphere(hr * .4, 14, 10), M('skin', K.face), { p: [0, -hr * .38, hr * .72], s: [1.1, .7, .8], parent: head });
  } else {
    const mz = hr * .5 + snL * .2, mx = hr * .55 + snR * .3, my = hr * (kind === 'horse' || kind === 'ox' ? .5 : .4);
    mk(G.sphere(1, 20, 14), fur(kind === 'horse' || kind === 'ox' ? C.body : C.muzzle), { p: [0, -hr * .3, hr * .55 + mz * .55], s: [mx, my, mz], parent: head });
    if (kind === 'horse' || kind === 'ox') mk(G.sphere(1, 16, 12), fur(C.muzzle), { p: [0, -hr * .38, hr * .55 + mz * 1.15], s: [mx * .9, my * .85, mz * .45], parent: head });
    mk(G.sphere(1, 12, 8), M('ceramic', C.nose), { p: [0, -hr * .14 - (kind === 'horse' || kind === 'ox' ? hr * .2 : 0), hr * .55 + mz * 1.5], s: [mx * (kind === 'horse' || kind === 'ox' ? .6 : .38), my * .3, mz * .16], parent: head, outline: false });
    J.mz = mz;
  }
  // hàm dưới mở theo lời
  J.jaw = group({ p: [0, -hr * .45, hr * .45], parent: head });
  { const jz = J.mz ?? hr * .5, jx = hr * .45 + snR * .3;
    mk(G.sphere(1, 14, 10), fur(C.muzzle), { p: [0, -hr * .02, jz * .5 + hr * .1], s: [jx, hr * .14, jz * .85], parent: J.jaw });
    mk(G.sphere(1, 12, 8), M('skin', '#7a2a2a'), { p: [0, hr * .06, jz * .5 + hr * .1], s: [jx * .75, hr * .05, jz * .7], parent: J.jaw, outline: false, cast: false }); }
  // mắt
  const side = kind === 'horse' || kind === 'ox' || kind === 'goat' || kind === 'sheep';
  J.eyes = eyes(S, head, hr * (side ? .66 : .42), hr * .26, hr * (side ? .5 : .74), hr * (kind === 'rat' || kind === 'cat' || kind === 'monkey' ? .32 : side ? .24 : .28), C.iris, side ? .85 : .4);
  // tai
  J.ears = [];
  for (const sx of [-1, 1]) {
    const e = group({ p: [sx * hr * (K.ears === 'side' ? .95 : .55), hr * (K.ears === 'side' ? .25 : .72), -hr * .05], parent: head }); J.ears.push(e);
    if (K.ears === 'round') { mk(G.sphere(hr * .42, 14, 10), fur(C.body), { s: [1, 1, .35], parent: e }); mk(G.sphere(hr * .28, 10, 8), fur(C.ear), { p: [0, 0, hr * .06], s: [1, 1, .25], parent: e, outline: false }); e.scale.setScalar(kind === 'rat' ? 1.5 : 1); }
    if (K.ears === 'pointy') { const c = group({ r: [-.1, 0, -sx * .25], parent: e }); mk(G.cone(hr * .3, hr * .62, 4), fur(C.body), { p: [0, hr * .26, 0], s: [1, 1, .45], parent: c }); mk(G.cone(hr * .18, hr * .4, 4), fur(C.ear), { p: [0, hr * .22, hr * .06], s: [1, 1, .3], parent: c, outline: false }); }
    if (K.ears === 'small') { const c = group({ r: [-.15, 0, -sx * .2], parent: e }); mk(G.cone(hr * .2, hr * .6, 6), fur(C.body), { p: [0, hr * .3, 0], s: [1, 1, .6], parent: c }); }
    if (K.ears === 'side') { const c = group({ r: [0, 0, -sx * 1.25], parent: e }); mk(G.sphere(hr * .34, 12, 8), fur(C.ear), { p: [0, hr * .3, 0], s: [.55, 1.2, .3], parent: c }); }
    if (K.ears === 'flop') { const c = group({ r: [.9, 0, -sx * .45], parent: e }); mk(G.cone(hr * .36, hr * .55, 4), fur(C.ear), { p: [0, hr * .25, 0], s: [1, 1, .3], parent: c }); }
    if (K.ears === 'monkey') { e.position.set(sx * hr * .98, hr * .1, 0); mk(G.sphere(hr * .26, 12, 8), M('skin', K.face), { s: [.4, 1, 1], parent: e }); }
  }
  // sừng
  if (K.horns === 'buffalo') for (const sx of [-1, 1]) mk(G.tube([[sx * hr * .5, hr * .6, -hr * .1], [sx * hr * 1.4, hr * .85, -hr * .45], [sx * hr * 1.9, hr * .75, -hr * 1.15], [sx * hr * 1.6, hr * .6, -hr * 1.6]], hr * .2, hr * .05, { seg: 14, rs: 8 }), M('ceramic', C.horn), { parent: head });
  if (K.horns === 'goat') for (const sx of [-1, 1]) mk(G.tube([[sx * hr * .35, hr * .75, 0], [sx * hr * .5, hr * 1.25, -hr * .4], [sx * hr * .55, hr * 1.1, -hr * 1.0], [sx * hr * .55, hr * .6, -hr * 1.05]], hr * .16, hr * .05, { seg: 14, rs: 8 }), M('ceramic', C.horn), { parent: head });
  if (K.beard) mk(G.cone(hr * .14, hr * .55, 8), fur(C.body), { p: [0, -hr * .85, hr * .95], r: [Math.PI + .2, 0, 0], parent: head });
  if (K.whisk) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) mk(G.cyl(.004, .002, hr * 1.4, 4), M('cloth', '#f2ece2'), { p: [sx * hr * .55, -hr * .25 + k * hr * .06, hr * 1.0], r: [0, 0, sx * (Math.PI / 2 - .25 + k * .25)], parent: head, outline: false, cast: false });
  if (kind === 'tiger') for (let k = 0; k < 3; k++) mk(G.sphere(.5, 8, 6), M('cloth', C.stripe), { p: [0, hr * (.55 + k * .1), hr * (.55 - k * .12)], s: [hr * (.5 - k * .1), .012, hr * .1], parent: head, outline: false, cast: false });
  if (K.mane) for (let i = 0; i < 7; i++) mk(G.box(.03, .12, .1), M('cloth', C.mane), { p: [0, nL * (i / 7) + .05, -.08], r: [-.3, 0, 0], parent: J.neck });
  if (K.mane) mk(G.box(.03, .1, .14), M('cloth', C.mane), { p: [0, hr * .85, hr * .3], r: [.5, 0, 0], parent: head });
  // đuôi: chuỗi đốt
  const [tL, tr0, tr1, tk] = K.tail; let par = group({ p: [0, H * .18, -L * .48], r: [kind === 'monkey' || tk === 'curl' ? -1.0 : .9, 0, 0], parent: J.body });
  const n = 6;
  for (let i = 0; i < n; i++) {
    const seg = group({ parent: par }); if (i) seg.position.set(0, tL / n, 0); const r = lerp(tr0, tr1, i / n);
    mk(G.capsule(tk === 'hair' ? r * 1.4 : r, tL / n), M('cloth', tk === 'hair' ? C.mane : (tk === 'ring' && i % 2) ? C.stripe : C.body), { p: [0, tL / n / 2, 0], parent: seg, outline: tk !== 'thin' });
    J.tail.push(seg); par = seg;
  }
  if (tk === 'tuft') mk(G.sphere(tr0 * 2.2, 8, 6), M('cloth', '#1a1a1e'), { p: [0, tL / n, 0], s: [1, 1.6, 1], parent: par });
  // giao diện
  const a = { kind, root, inner, J, beast: true, size: K.sc, props: {}, headY: by * K.sc, backY: (by + H * .5) * K.sc, swimDepth: (by + H * .05) * K.sc, hr: hr * K.sc };
  a.animate = (t, s = {}) => {
    const ph = s.walk ?? 0, amt = s.amt ?? 0, run = s.run ? 1 : 0, swim = s.swim ?? 0, sit = s.sit ?? 0, lie = s.lie ?? 0;
    const A = amt * (run ? .9 : .5), bob = Math.abs(Math.sin(ph * 2)) * .03 * amt;
    J.body.position.set(0, by + bob - lie * legL * .8 - sit * legL * .25, 0);
    J.body.rotation.set(-sit * (kind === 'monkey' ? 1.15 : .32) + (run ? Math.sin(ph * 2) * .06 : 0), 0, 0);
    for (const l of J.legs) {
      let sw;
      if (swim) sw = Math.sin(t * 9 + (l.front ? 0 : 1.6) + (l.sx > 0 ? 0 : Math.PI)) * .55 * swim;
      else if (run) sw = Math.sin(ph + (l.front ? 0 : 2.1) + (l.sx > 0 ? 0 : .5)) * A;
      else sw = Math.sin(ph + ((l.front === (l.sx > 0)) ? 0 : Math.PI)) * A;
      const sitFold = !l.front ? sit : 0;
      l.hip.rotation.set(sw + sitFold * 1.1 - lie * (l.front ? 1.3 : -1.3) + (l.front && sit ? .55 : 0), 0, 0);
      l.knee.rotation.set((swim ? .6 : Math.max(0, -sw) * 1.2 * (l.front ? -1 : 1)) - sitFold * 1.9 + lie * (l.front ? .2 : -.2), 0, 0);
    }
    const talk = s.talk ?? 0; J.jaw.rotation.set(talk * .45, 0, 0);
    const hp = (s.head?.[0] ?? 0) - swim * .5 + sit * (kind === 'monkey' ? .9 : .45), hy = s.head?.[1] ?? 0;
    J.head.rotation.set(-nTilt + hp + talk * -.05 + Math.sin(t * 1.3) * .02, hy, Math.sin(t * .9) * .03);
    const bl = s.blink ?? 0; J.eyes.forEach(e => e.scale.set(1, Math.max(.08, 1 - bl) * (s.happy ? .6 : 1), 1));
    J.ears.forEach((e, i) => e.rotation.set(Math.sin(t * 2 + i) * .06 * (1 + talk), 0, 0));
    const wag = s.wag ?? (kind === 'dog' ? 1 : .35);
    J.tail.forEach((seg, i) => seg.rotation.set(i ? (swim ? -.05 : .12) : 0, 0, Math.sin(t * (kind === 'dog' ? 9 : 2.2) - i * .6) * .18 * wag));
    root.updateMatrixWorld(true);
  };
  a.headPos = (v = new THREE.Vector3()) => { root.updateMatrixWorld(true); return J.headMesh.getWorldPosition(v); };
  a.animate(0, {});
  return a;
}

// rắn: chuỗi đốt cầu trượt theo đường cong hình sin (bò) hoặc cuộn tròn
export function makeSnake(S, o = {}) {
  const { mk, group, M, G } = S; const C = { body: '#4a8a2a', belly: '#d8d08a', pattern: '#2a5a1a', iris: '#e8c020', ...(o.colors || {}) };
  const root = group({ name: 'snake' }); const N = 30, len = 2.2, segs = [];
  for (let i = 0; i < N; i++) { const r = Math.max(.055 * Math.sin(Math.PI * (i + 2) / (N + 3)) ** .6 + .012, i > N * .7 ? .05 : 0); const g = group({ parent: root });
    mk(G.sphere(r, 14, 10), M('skin', i % 4 === 1 ? C.pattern : C.body), { s: [1, .82, 1.6], parent: g, outline: i % 3 === 0 });
    segs.push({ g, r }); }
  const head = group({ parent: root }); const hm = group({ parent: head });
  mk(G.sphere(.075, 18, 12), M('skin', C.body), { s: [1, .7, 1.35], parent: hm });
  const ey = eyes(S, hm, .045, .03, .05, .022, C.iris, .5);
  const jaw = group({ p: [0, -.02, .02], parent: hm }); mk(G.sphere(.06, 12, 8), M('skin', C.belly), { s: [1, .35, 1.3], p: [0, -.01, .03], parent: jaw });
  const tongue = group({ p: [0, -.012, .1], parent: hm }); mk(G.cyl(.004, .003, .1, 4), M('skin', '#d82a3a'), { p: [0, 0, .05], r: [Math.PI / 2, 0, 0], parent: tongue, outline: false });
  const J = { head: head, headMesh: hm, jaw, eyes: ey };
  const a = { kind: 'snake', root, J, beast: true, size: .35, props: {} };
  a.animate = (t, s = {}) => {
    const coil = s.coil ?? 0, prog = s.slither ?? t * .8;
    const pts = [], cao = (s.rise ?? 0) * .25 + coil * .18;   // cổ vươn theo đầu, không để đầu rời thân
    for (let i = 0; i <= N; i++) { const u = i / N; let w = Math.min(1, Math.max(0, (u - .74) / .26)); w = w * w * (3 - 2 * w);
      const sl = [Math.sin(u * 9 - prog * 3) * .14 * (1 - u * .3), 0, (u - 1) * len];
      const ang = u * Math.PI * 3.4, rr = .32 - u * .18; const co = [Math.cos(ang) * rr, (1 - u) * .05, Math.sin(ang) * rr];
      const P0 = sl.map((v, k) => lerp(v, co[k], coil)); P0[1] += cao * w; P0[2] -= cao * .45 * w * (1 - coil); pts.push(P0); }
    for (let i = 0; i < N; i++) { const p = pts[i], q = pts[i + 1]; const sg = segs[i]; sg.g.position.set(p[0], p[1] + sg.r * .75, p[2]); sg.g.lookAt(q[0], q[1] + sg.r * .75, q[2]); }
    const p = pts[N]; const q = pts[N - 1]; const rise = (s.rise ?? 0) * .25 + coil * .18;
    head.position.set(p[0], .06 + rise, p[2]); head.rotation.set(0, Math.atan2(p[0] - q[0], p[2] - q[2]) * (1 - coil) + (s.head?.[1] ?? 0), 0);
    hm.rotation.set(-(s.head?.[0] ?? 0) - coil * .3, 0, 0);
    jaw.rotation.set((s.talk ?? 0) * .5, 0, 0); tongue.scale.setScalar((Math.sin(t * 7) > .6 || s.talk) ? 1 : .01);
    const bl = s.blink ?? 0; ey.forEach(e => e.scale.set(1, Math.max(.1, 1 - bl), 1));
    root.updateMatrixWorld(true);
  };
  a.headPos = (v = new THREE.Vector3()) => { root.updateMatrixWorld(true); return hm.getWorldPosition(v); };
  a.animate(0, {});
  return a;
}

// rồng Việt (dáng rồng Lý: thân rắn uốn khúc, không cánh, bờm lửa, sừng nai, râu dài, bốn chân nhỏ)
export function makeDragon(S, o = {}) {
  const { mk, group, M, G } = S; const C = { body: '#e8b830', belly: '#f6e2a0', mane: '#d8402a', horn: '#f2e8c8', iris: '#d82a20', scale: '#c88a1a', ...(o.colors || {}) };
  const root = group({ name: 'dragon' }); const N = 56, len = 8, segs = [];
  for (let i = 0; i < N; i++) { const u = i / N; const r = .24 * Math.min(1, (u + .04) * 3) * (1 - Math.max(0, u - .85) * 1.5) + .02; const g = group({ parent: root });
    mk(G.sphere(r, 18, 12), M('skin', C.body), { s: [1, .92, 1.6], parent: g, outline: i % 3 === 0 });
    mk(G.sphere(r * .8, 12, 8), M('skin', C.belly), { p: [0, -r * .38, 0], s: [1, .5, 1.7], parent: g, outline: false, cast: false });
    if (i % 2 === 0 && i < N - 3) mk(G.cone(r * .35, r * 1.0, 5), M('cloth', C.mane), { p: [0, r * .95, -r * .2], r: [-.7, 0, 0], parent: g, outline: false });
    segs.push({ g, r, u }); }
  const legs = [];
  for (const [i, sx] of [[38, 1], [38, -1], [16, 1], [16, -1]]) { const l = group({ parent: segs[i].g }); l.position.set(sx * segs[i].r * .8, -segs[i].r * .4, 0);
    mk(G.capsule(.05, .32), M('skin', C.body), { p: [sx * .08, -.16, .05], r: [.5, 0, sx * .5], parent: l });
    for (let k = 0; k < 3; k++) mk(G.cone(.02, .08, 5), M('ceramic', C.horn), { p: [sx * .16 + (k - 1) * .035, -.34, .14], r: [1.6, 0, 0], parent: l, outline: false });
    legs.push({ l, sx }); }
  const head = group({ parent: root }); const hm = group({ parent: head }); hm.scale.setScalar(1.45);
  mk(G.sphere(.28, 22, 16), M('skin', C.body), { s: [1, .85, 1.1], parent: hm });
  mk(G.capsule(.15, .36), M('skin', C.body), { p: [0, -.05, .36], r: [Math.PI / 2, 0, 0], s: [1.2, 1, .85], parent: hm });
  mk(G.sphere(.07, 10, 8), M('ceramic', C.mane), { p: [0, .02, .58], s: [1.6, .8, .7], parent: hm, outline: false });
  const ey = eyes(S, hm, .17, .1, .17, .07, C.iris, .55);
  for (const sx of [-1, 1]) { mk(G.tube([[sx * .12, .18, -.05], [sx * .22, .42, -.2], [sx * .3, .55, -.45], [sx * .22, .6, -.6]], .035, .012, { seg: 12, rs: 6 }), M('ceramic', C.horn), { parent: hm });
    mk(G.tube([[sx * .13, -.06, .52], [sx * .4, -.02, .6], [sx * .7, -.12, .45], [sx * .95, -.3, .2]], .012, .004, { seg: 14, rs: 5 }), M('cloth', C.mane), { parent: hm, outline: false });
    mk(G.sphere(.12, 10, 8), M('cloth', C.mane), { p: [sx * .22, .05, -.18], s: [.5, 1.2, 1.4], parent: hm, outline: false }); }
  const jaw = group({ p: [0, -.14, .2], parent: hm }); mk(G.capsule(.11, .3), M('skin', C.belly), { p: [0, -.02, .16], r: [Math.PI / 2, 0, 0], s: [1.2, .55, 1], parent: jaw });
  for (let k = 0; k < 4; k++) mk(G.cone(.015, .05, 4), M('ceramic', '#fffaf0'), { p: [(k - 1.5) * .05, .04, .3], parent: jaw, outline: false });
  const J = { head, headMesh: hm, jaw, eyes: ey };
  const a = { kind: 'dragon', root, J, beast: true, size: 1.6, props: {} };
  a.animate = (t, s = {}) => {
    const fly = s.fly ?? 1, pts = [];
    for (let i = 0; i <= N; i++) { const u = i / N; const w = t * 1.6 - u * 7;
      pts.push([Math.sin(w * .7) * .6 * (1 - u * .4), Math.sin(w) * .55 * fly, (u - 1) * len]); }
    for (let i = 0; i < N; i++) { const p = pts[i], q = pts[i + 1]; segs[i].g.position.set(...p); segs[i].g.lookAt(...q); }
    const p = pts[N], q = pts[N - 1]; head.position.set(...p); head.lookAt(2 * p[0] - q[0], 2 * p[1] - q[1], 2 * p[2] - q[2]);
    hm.rotation.set(-(s.head?.[0] ?? 0), s.head?.[1] ?? 0, 0);
    jaw.rotation.set((s.talk ?? 0) * .4 + (s.roar ?? 0) * .6, 0, 0);
    legs.forEach((l, i) => l.l.rotation.set(Math.sin(t * 2 + i) * .4, 0, 0));
    const bl = s.blink ?? 0; ey.forEach(e => e.scale.set(1, Math.max(.1, 1 - bl), 1));
    root.updateMatrixWorld(true);
  };
  a.headPos = (v = new THREE.Vector3()) => { root.updateMatrixWorld(true); return hm.getWorldPosition(v); };
  a.animate(0, {});
  return a;
}

// gà trống: chim của kit, đổi màu + mào răng cưa, tích đỏ, đuôi cong
export function makeRooster(S, o = {}) {
  const { mk, group, M, G } = S;
  const b = makeBird(S, { kind: 'quaden', scale: .34, colors: { body: '#c8481e', chest: '#2a2420', cov: '#e0782a', sec: '#8a2a14', pri: '#2a3a2a', tip: '#1a2a1a', tail: '#1a3a2a', tail2: '#2a5a3a', tailEye: '#3a6a4a', crest: '#d8242a', beak: '#e8b84a', legs: '#e8b84a', iris: '#d88a10', cheek: '#d8242a' } });
  b.J.crest.visible = false;
  for (let k = 0; k < 5; k++) mk(G.sphere(.05, 10, 8), M('fruit', '#d8242a'), { p: [0, .14 + Math.sin(k / 4 * Math.PI) * .04, .06 - k * .045], s: [.45, 1.2, .9], parent: b.J.head, outline: k % 2 === 0 });
  mk(G.sphere(.04, 10, 8), M('fruit', '#d8242a'), { p: [0, -.12, .16], s: [.5, 1.3, .8], parent: b.J.head, outline: false });
  const a = { kind: 'rooster', root: b.root, J: { head: b.J.head, headMesh: b.J.head }, beast: true, size: .38, props: {}, bird: b };
  a.animate = (t, s = {}) => {
    const amt = s.amt ?? 0, ph = s.walk ?? 0, crow = s.crow ?? 0, talk = s.talk ?? 0;
    b.pose({ fold: s.flap ? .2 : 1, flap: t * 16, amp: s.flap ? .9 : 0, neck: [crow * -.6 + Math.max(0, Math.sin(ph * 2)) * .2 * amt, s.head?.[1] ?? 0], head: [crow * -.5 + (s.head?.[0] ?? 0), 0, 0], beak: Math.max(talk, crow * .8), legs: amt ? Math.sin(ph * 2) * .5 : 0, tail: -.25, tailLift: .25, t });
    b.root.updateMatrixWorld(true);
  };
  a.headPos = (v = new THREE.Vector3()) => { b.root.updateMatrixWorld(true); return b.J.head.getWorldPosition(v); };
  a.animate(0, {});
  return a;
}
