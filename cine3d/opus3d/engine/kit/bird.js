// Chim thần (phượng hoàng cổ tích) tham số hóa — dùng lại cho mọi phim (đổi màu spec.kind/colors, cỡ spec.scale). Nhìn về +z.
// Cánh 3 đốt gập kiểu chữ Z như chim thật; lông tự xoay về sau khi gập (không chĩa ngang). Mỏ mở theo khẩu hình.
import * as THREE from 'three';
import { clamp, lerp } from '../util.js';

export const BIRD_COLORS = {
  phuong: { body: '#e8962a', chest: '#f4c050', cov: '#f2b83a', sec: '#e0642a', pri: '#c8302c', tip: '#6a1838', tail: '#178a80', tail2: '#d8502a', tailEye: '#f2c24a', crest: '#d8342a', beak: '#f2c47a', legs: '#d88a3a', iris: '#d88a10', cheek: '#d8342a' },
  quaden: { body: '#2a2a32', chest: '#3a3a46', cov: '#30303a', sec: '#24242c', pri: '#16161c', tip: '#0c0c10', tail: '#1a1a22', tail2: '#24242c', tailEye: '#5a5a6a', crest: '#3a3a46', beak: '#3a3a3a', legs: '#2a2a2a', iris: '#d8a020', cheek: '#2a2a32' },
  hac: { body: '#f2f0ea', chest: '#ffffff', cov: '#f6f4ee', sec: '#e8e6e0', pri: '#1a1a1a', tip: '#101010', tail: '#1a1a1a', tail2: '#f2f0ea', tailEye: '#1a1a1a', crest: '#d8242a', beak: '#5a5a52', legs: '#2a2a2a', iris: '#1a0f08', cheek: '#d8242a' },
};

export function makeBird(S, spec = {}) {
  const { mk, group, M, G } = S;
  const C = { ...BIRD_COLORS.phuong, ...(BIRD_COLORS[spec.kind] || {}), ...(spec.colors || {}) };
  const root = group({ name: spec.name || 'bird' }); root.scale.setScalar(spec.scale ?? 1);
  const fe = c => M('feather', c);
  const J = {};
  J.body = group({ parent: root });
  mk(G.sphere(.42, 28, 20), fe(C.body), { s: [.66, .7, 1.45], parent: J.body });
  mk(G.sphere(.33, 24, 18), fe(C.chest), { p: [0, .04, .34], s: [.88, 1.02, .98], parent: J.body });
  mk(G.sphere(.3, 20, 14), fe(C.cov), { p: [0, .12, -.36], s: [.8, .55, 1.25], parent: J.body });
  // cổ 3 đốt + đầu
  J.neck = [];
  let parent = J.body, p0 = [0, .2, .4];
  for (let i = 0; i < 3; i++) {
    const n = group({ p: p0, parent }); mk(G.capsule(.135 - i * .015, .12), fe(i === 0 ? C.chest : C.body), { p: [0, .09, 0], parent: n });
    J.neck.push(n); parent = n; p0 = [0, .17, 0];
  }
  J.head = group({ p: [0, .2, 0], parent }); J.head.scale.setScalar(1.18);
  mk(G.sphere(.15, 24, 18), fe(C.body), { s: [.86, .95, 1.15], parent: J.head });
  for (const sx of [-1, 1]) {
    mk(G.sphere(.06, 12, 10), fe(C.cheek), { p: [sx * .085, -.01, .06], s: [.45, .9, 1.1], parent: J.head, outline: false });
    const e = group({ p: [sx * .092, .035, .068], r: [0, sx * .62, 0], parent: J.head });
    mk(G.sphere(.036, 16, 12), M('eye', '#fff6e2'), { s: [1, 1, .6], parent: e, outline: false, cast: false });
    mk(G.sphere(.024, 12, 10), M('pupil', C.iris), { p: [0, 0, .016], s: [1, 1, .45], parent: e, outline: false, cast: false });
    mk(G.sphere(.012, 10, 8), M('pupil', '#120a04'), { p: [0, 0, .024], s: [1, 1, .4], parent: e, outline: false, cast: false });
    mk(G.sphere(.007, 8, 6), M('emissive', '#ffffff'), { p: [.007, .01, .028], parent: e, outline: false, cast: false });
  }
  // mỏ: trên cong móc, dưới mở được
  const beakM = M('beak', C.beak);
  mk(G.tube([[0, .01, .12], [0, .015, .2], [0, -.01, .28], [0, -.05, .31]], .045, .008, { seg: 14, rs: 10 }), beakM, { parent: J.head, s: [1, 1, 1] });
  J.jaw = group({ p: [0, -.035, .12], parent: J.head });
  mk(G.tube([[0, 0, 0], [0, -.005, .08], [0, -.012, .15]], .034, .006, { seg: 8, rs: 8 }), beakM, { parent: J.jaw });
  J.crest = group({ p: [0, .12, -.04], parent: J.head });
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * .2, len = i % 2 ? .3 : .52 - Math.abs(i - 2) * .06;
    const f = group({ r: [-.45 + Math.abs(i - 2) * .08, a, 0], parent: J.crest });
    mk(G.tube([[0, 0, 0], [0, len * .55, -len * .15], [0, len * .9, -len * .55], [0, len * .95, -len * .9]], .018, .006, { seg: 14, rs: 6 }), fe(i % 2 ? C.pri : C.crest), { parent: f });
    mk(G.sphere(.028, 8, 6), fe(C.tailEye), { p: [0, len * .95, -len * .9], parent: f, outline: false });
  }
  // cánh: đốt (dài), lông thứ cấp/sơ cấp; mỗi lông có góc xòe β riêng
  J.wings = [];
  const SEG = [.55, .55, .42];
  for (const sx of [1, -1]) {
    const w = { sx, segs: [], feathers: [] };
    let par = J.body, pos = [sx * .24, .2, .14];
    for (let k = 0; k < 3; k++) {
      const g = group({ p: pos, parent: par });
      mk(G.sphere(.5, 16, 10), fe(k === 2 ? C.sec : C.cov), { p: [sx * SEG[k] / 2, .01, .02], s: [SEG[k] * 1.1, .07, k === 2 ? .12 : .17], parent: g });
      const n = k < 2 ? 4 : 7;
      for (let i = 0; i < n; i++) {
        const along = k < 2 ? (i + .5) / n * SEG[k] : SEG[k] * (.55 + .45 * i / (n - 1));
        const len = k === 0 ? .5 + i * .02 : k === 1 ? .58 + i * .03 : .7 + (n - 1 - Math.abs(i - 4)) * .05;
        const beta = k < 2 ? 0 : -sx * (.15 + i / (n - 1) * 1.15);
        const f = group({ p: [sx * along, -.01 - i * .003, 0], parent: g });
        const col = k === 2 ? (i > 3 ? C.tip : C.pri) : k === 1 ? C.sec : C.cov;
        mk(G.sphere(.5, 14, 8), fe(col), { p: [0, 0, -len / 2], s: [k === 2 ? .23 : .3, .045, len], parent: f });
        w.feathers.push({ f, k, beta });
      }
      w.segs.push(g); par = g; pos = [sx * SEG[k], 0, 0];
    }
    J.wings.push(w);
  }
  // đuôi lông dài
  J.tail = group({ p: [0, .1, -.5], parent: J.body });
  J.tailF = [];
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * .15, len = 1.75 - Math.abs(i - 3) * .17;
    const f = group({ r: [-.12, a, 0], parent: J.tail });
    const pts = [[0, 0, 0], [0, .14, -len * .3], [0, .1, -len * .65], [0, -.08, -len]];
    mk(G.tube(pts, .06, .018, { seg: 20, rs: 8 }), fe(i % 2 ? C.tail : C.tail2), { s: [1.7, .5, 1], parent: f });
    mk(G.sphere(.07, 12, 10), fe(C.tailEye), { p: [0, -.08, -len], s: [1.4, .45, 1.1], parent: f });
    mk(G.sphere(.032, 10, 8), fe(C.tail), { p: [0, -.06, -len - .02], s: [1.4, .6, 1.1], parent: f, outline: false });
    J.tailF.push({ f, a });
  }
  // chân
  J.legs = [];
  for (const sx of [-1, 1]) {
    const l = group({ p: [sx * .14, -.24, .1], parent: J.body });
    mk(G.cyl(.03, .026, .36, 10), M('beak', C.legs), { p: [0, -.18, 0], parent: l });
    const ft = group({ p: [0, -.36, 0], parent: l });
    for (const [ry, len] of [[-.45, .15], [0, .18], [.45, .15], [Math.PI, .1]]) mk(G.cone(.02, len, 8), M('beak', C.legs), { p: [Math.sin(ry) * len * .45, 0, Math.cos(ry) * len * .45], r: [Math.PI / 2, 0, -ry], s: [1, 1, .5], parent: ft, outline: false });
    J.legs.push(l);
  }
  // góc đốt cánh: xòe ↔ gập (chữ Z)
  const SPREAD = [.05, 0, -.08], FOLD = [1.5, -2.9, 2.75];
  // p: {flap, amp, fold 0..1, glide 0..1, neck:[cúi, xoay], head:[x,y,z], beak, tail, legs, pitch, roll, t}
  function pose(p) {
    const fold = clamp(p.fold ?? 0), amp = p.amp ?? .9, ph = p.flap ?? 0, gl = clamp(p.glide ?? 0), live = (1 - fold);
    for (const { sx, segs, feathers } of J.wings) {
      const fl = [Math.sin(ph) * amp, Math.sin(ph - .7) * amp * .55, Math.sin(ph - 1.3) * amp * .45].map((v, k) => v * (1 - gl) * live);
      const glide = [.1, -.05, -.04].map(v => v * gl * live);
      const net = [];
      let acc = 0;
      segs.forEach((g, k) => {
        const yaw = lerp(SPREAD[k], FOLD[k], fold); acc += yaw; net.push(acc);
        g.rotation.set(0, sx * yaw, sx * (fl[k] + glide[k] + (k === 0 ? lerp(0, -.22, fold) : 0)));
      });
      for (const { f, k, beta } of feathers) f.rotation.y = lerp(beta, -sx * net[k], fold);
    }
    const nk = p.neck || [0, 0], hd = p.head || [0, 0, 0];
    J.neck[0].rotation.set(.35 + nk[0] * .45, nk[1] * .35, 0);
    J.neck[1].rotation.set(-.15 + nk[0] * .35, nk[1] * .35, 0);
    J.neck[2].rotation.set(-.25 + nk[0] * .3, nk[1] * .3, 0);
    J.head.rotation.set(.05 + hd[0], hd[1], hd[2]);
    J.jaw.rotation.x = clamp(p.beak ?? 0) * .55;
    const ts = p.tail ?? .3, t = p.t ?? 0;
    for (const { f, a } of J.tailF) f.rotation.set(.26 + (p.tailLift ?? 0) + .04 * Math.sin(t * 2.1 + a * 3), a * (.5 + ts), .03 * Math.sin(t * 1.7 + a * 5));
    J.crest.rotation.x = .05 * Math.sin(t * 3.3) - (p.crestUp ?? 0);
    const lg = clamp(p.legs ?? 0);
    for (const l of J.legs) l.rotation.x = lerp(0, 1.3, lg);
    J.body.rotation.set(p.pitch ?? 0, 0, p.roll ?? 0);
  }
  pose({ fold: 1 });
  return { root, J, pose };
}
