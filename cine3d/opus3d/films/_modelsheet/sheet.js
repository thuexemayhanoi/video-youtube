// Bảng mẫu nhân vật (model sheet) cho từng phong cách: ?style=…&view=human|faces|poses|bird
import * as THREE from 'three';
import { createStudio } from './_kit/engine/studio.js';
import { makeHuman, FACES, blendFace } from './_kit/engine/kit/human.js';
import * as MO from './_kit/engine/kit/motion.js';
import { makeBird } from './_kit/engine/kit/bird.js';
import { makeAdult, ADULT_FACES, AP } from './_kit/engine/kit/adult.js';
const q = new URLSearchParams(location.search), view = q.get('view') || 'human';
const S = await createStudio({ style: q.get('style') || 'stylized', kit: '_kit/' });
const { scene, M, G, mk } = S;
const floor = mk(G.cyl(30, 30, .2, 64), M('mud', '#d8cdb8', { rep: 2 }), { p: [0, -.1, 0], cast: false, outline: false }); scene.add(floor);
S.light({ sunDir: new THREE.Vector3(.5, .8, .6), sunColor: '#fff2dc', sunI: .9, hemiSky: '#cfe0ff', hemiGround: '#8a7a60', hemiI: 1.1, fillDir: new THREE.Vector3(-.6, .4, .8), fillColor: '#ffe8d0', fillI: 1,
  rimDir: new THREE.Vector3(-.3, .5, -1), rimColor: '#ffe0b0', rimI: 1, fog: { color: '#e8e0d4', near: 60, far: 200 }, zenith: '#a8c4e8', horizon: '#f2e6d4', glow: .2, shadow: { center: new THREE.Vector3(0, 0, 0), radius: 8 } });
let C;
const people = [];
if (view === 'human' || view === 'poses' || view === 'faces') {
  const n = view === 'faces' ? 6 : view === 'poses' ? 6 : 4;
  for (let i = 0; i < n; i++) { const h = makeHuman(S, { outfit: view === 'poses' && i === 5 ? 'nongdanNonLa' : 'nongdan' }); h.root.position.x = (i - (n - 1) / 2) * (view === 'faces' ? .5 : 1.25); scene.add(h.root); people.push(h); }
  if (view === 'human') { people.forEach((h, i) => { h.root.rotation.y = [0, -.8, -1.57, 3.14][i]; h.pose(MO.idle(1)); h.face(FACES.neutral); }); C = { pos: [0, 1.0, 7.2], target: [0, .8, 0], fov: 32, aper: 0 }; }
  if (view === 'faces') { const ex = ['neutral', 'happy', 'sad', 'worried', 'surprised', 'angry']; people.forEach((h, i) => { h.pose(MO.idle(2)); h.face({ ...FACES[ex[i]], lookY: 0 }); }); C = { pos: [0, 1.38, 2.6], target: [0, 1.36, 0], fov: 30, aper: 0 }; }
  if (view === 'poses') { const P = [MO.sweep(1), MO.plead(1), MO.add(MO.idle(1), MO.lookUp(1), 1), MO.walk(.2, 1), MO.cheer(.3), MO.ride(0)];
    people.forEach((h, i) => { h.pose(P[i]); h.face(i === 4 ? FACES.joy : i === 1 ? FACES.worried : FACES.neutral); if (i === 5) h.root.position.y = .55; }); C = { pos: [0, 1.3, 9.5], target: [0, .8, 0], fov: 32, aper: 0 }; }
}
if (view === 'cast' || view === 'castfaces') {   // dàn vai người lớn (ROLES) đứng thành hàng; castfaces = cận mặt
  const roles = ['vuaLe', 'chua', 'quanVan', 'quynh', 'coDiem', 'linh', 'dan'], fc = view === 'castfaces';
  roles.forEach((r, i) => { const h = makeAdult(S, { role: r }); h.root.position.x = (i - 3) * (fc ? .36 : .78); h.pose(AP.stand(i)); h.face(ADULT_FACES[['neutral', 'impatient', 'neutral', 'sly', 'humble', 'neutral', 'humble'][i]]); scene.add(h.root); });
  C = fc ? { pos: [0, 1.55, 3.1], target: [0, 1.5, 0], fov: 30, aper: 0 } : { pos: [0, 1.1, 7.2], target: [0, .95, 0], fov: 34, aper: 0 };
}
if (view === 'adult' || view === 'adultfaces') {   // nhân vật người lớn (kit/adult.js): Quỳnh đứng (3 góc) + chúa ngồi; adultfaces = cận 4 biểu cảm
  const F = ['neutral', 'sly', 'stunned', 'impatient'];
  if (view === 'adult') { [0, -.7, 3.14].forEach((ry, i) => { const h = makeAdult(S, { role: 'quynh' }); h.root.position.x = -1.6 + i * .9; h.root.rotation.y = ry; h.pose(AP.stand(1)); h.face(ADULT_FACES.neutral); scene.add(h.root); });
    const c = makeAdult(S, { role: 'chua', seated: true, seatY: .45 }); c.root.position.x = 1.5; c.pose(AP.seatRest); c.face(ADULT_FACES.impatient); scene.add(c.root);
    mk(G.box(1.2, .45, .9), M('wood', '#3a1a10'), { p: [1.5, .225, -.05], parent: scene });
    C = { pos: [0, 1.15, 5.6], target: [0, .9, 0], fov: 34, aper: 0 }; }
  else { F.forEach((f, i) => { const h = makeAdult(S, { role: i % 2 ? 'chua' : 'quynh', seated: false }); h.root.position.x = (i - 1.5) * .42; h.pose(AP.stand(0)); h.face(ADULT_FACES[f]); scene.add(h.root); });
    C = { pos: [0, 1.6, 1.9], target: [0, 1.58, 0], fov: 32, aper: 0 }; }
}
if (view === 'bird') {
  const B = [];
  const cfg = [{ fold: 1 }, { fold: 0, glide: 1, legs: 0 }, { fold: 0, flap: 1.2, amp: .9, legs: 1 }, { fold: .5, glide: .5 }, { fold: 1, neck: [.6, 0], head: [.3, 0, 0], beak: 1 }];
  cfg.forEach((c, i) => { const b = makeBird(S, { scale: 1 }); b.root.position.set((i - 2) * 3.1, 1.0, 0); b.root.rotation.y = i === 1 || i === 2 ? 0 : -.6; b.pose({ t: 1, ...c }); scene.add(b.root); B.push(b); });
  C = { pos: [0, 2.6, 12], target: [0, .9, 0], fov: 38, aper: 0 };
}
window.DUR = 1; window.render = t => { S.cam({ ...C, focus: 8 }); S.frame(); };
await S.ready(); window.READY = true;
