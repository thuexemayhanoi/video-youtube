// Reusable puppets. One rig per character kind ("kid" human, "bot" hover robot); a character is the rig + a spec
// (colours, hair, outfit, accessories). Every film, look and shot reuses the same rigs, so a 10–15 min film never needs
// per-shot drawings: poses, expressions and walk cycles are code. Pivots are Groups; meshes hang under them.
import * as THREE from 'three';
import { makeMat, segs, addOutline } from './looks.js';
import { clamp, noise1, lerp } from './util.js';
import {makeAdultCharacter,poseAdultCharacter} from './opus-adapter.js';

function part(look, geo, mat, { shadow = true, outline = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true;
  if (outline && look.outline) addOutline(m, look.outline);
  return m;
}
const cap = (look, r, len) => new THREE.CapsuleGeometry(r, len, segs(look, 6), segs(look, 14));
const sph = (look, r, w = 24, h = 16, ...rest) => new THREE.SphereGeometry(r, segs(look, w), segs(look, h), ...rest);
const piv = (parent, x = 0, y = 0, z = 0, name = '') => { const g = new THREE.Group(); g.position.set(x, y, z); g.name = name; parent.add(g); return g; };

// expression → face parameters. brow: [inner raise, tilt]; mouth: smile -1..1, open 0..1; eye: lid openness; pupil scale
export const EXPR = {
  neutral:    { brow: [0, 0],     smile: .15, open: 0,   eye: 1,   pupil: 1 },
  happy:      { brow: [.25, .1],  smile: 1,   open: .35, eye: .8,  pupil: 1 },
  joy:        { brow: [.35, .15], smile: 1,   open: .8,  eye: .55, pupil: 1 },
  sad:        { brow: [.3, -.45], smile: -.8, open: 0,   eye: .7,  pupil: 1.1 },
  angry:      { brow: [-.3, .5],  smile: -.5, open: .15, eye: .75, pupil: .9 },
  surprised:  { brow: [.6, 0],    smile: 0,   open: .9,  eye: 1.25, pupil: .8 },
  scared:     { brow: [.5, -.3],  smile: -.6, open: .5,  eye: 1.2, pupil: .7 },
  determined: { brow: [-.15, .35], smile: .1, open: 0,   eye: .85, pupil: 1 },
  curious:    { brow: [.35, -.1], smile: .3,  open: .1,  eye: 1.05, pupil: 1.1 },
};
export const exprMix = (a, b, u) => { const A = EXPR[a] || EXPR.neutral, B = EXPR[b] || EXPR.neutral, r = {};
  for (const k in A) r[k] = Array.isArray(A[k]) ? A[k].map((v, i) => lerp(v, B[k][i], u)) : lerp(A[k], B[k], u); return r; };

// ---------------------------------------------------------------------------------------------------------------- kid
export function makeKid(look, spec) {
  const S = Object.assign({ skin: '#f2c3a0', hair: '#3a2418', hairStyle: 'bob', top: '#e8b923', bottom: '#2f4c7a', shoes: '#7a3b22',
    eye: '#3b2a1e', sleeves: true, scale: 1, scarf: null, hat: null, backpack: null, cheeks: '#ff8a80' }, spec);
  const M = k => makeMat(look, k[0], k[1]);
  const skin = M(['skin', S.skin]), top = M(['cloth', S.top]), bottom = M(['cloth', S.bottom]), shoes = M(['plastic', S.shoes]), hair = M(['hair', S.hair]);
  const root = new THREE.Group(); root.name = S.id; root.scale.setScalar(S.scale);
  const J = {}; J.root = root;
  J.hips = piv(root, 0, .55, 0, 'hips');
  const pelvis = part(look, sph(look, .14, 20, 12), bottom); pelvis.scale.set(1, .7, .85); J.hips.add(pelvis);
  J.spine = piv(J.hips, 0, .05, 0, 'spine');
  const torso = part(look, cap(look, .145, .2), top); torso.position.y = .14; torso.scale.set(1, 1, .82); J.spine.add(torso);
  J.chest = piv(J.spine, 0, .27, 0, 'chest');
  J.neck = piv(J.chest, 0, .06, 0, 'neck');
  const neck = part(look, new THREE.CylinderGeometry(.045, .05, .08, segs(look, 12)), skin); neck.position.y = .02; J.neck.add(neck);
  J.head = piv(J.neck, 0, .07, 0, 'head');
  const head = part(look, sph(look, .2, 32, 24), skin); head.position.y = .15; head.scale.set(1, 1.02, .97); J.head.add(head);
  const face = piv(J.head, 0, .15, 0, 'face'); J.face = face;
  // eyes (white + pupil + highlight), lids by y-scale, brows, nose, mouth (smile arc + open cavity)
  J.eyes = [];
  for (const sx of [-1, 1]) {
    const e = piv(face, sx * .072, .018, .158, 'eye'); const w = part(look, sph(look, .048, 20, 14), makeMat(look, 'eye', '#fbfbf7'), { outline: false });
    w.scale.set(1, 1.12, .62); e.add(w);
    const p = part(look, sph(look, .028, 16, 12), makeMat(look, 'pupil', S.eye), { outline: false, shadow: false }); p.position.set(0, 0, .024); p.scale.set(1, 1.1, .5); e.add(p);
    const hl = new THREE.Mesh(sph(look, .008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(.01, .013, .04); e.add(hl);
    const brow = part(look, new THREE.CapsuleGeometry(.009, .05, 2, 6), hair, { outline: false }); brow.rotation.z = Math.PI / 2; brow.position.set(sx * .072, .082, .175); face.add(brow);
    J.eyes.push({ g: e, p, hl, brow, sx });
  }
  const nose = part(look, sph(look, .022, 12, 8), skin, { outline: false }); nose.position.set(0, -.025, .195); face.add(nose);
  const mouthMat = makeMat(look, 'dark', '#5a1f1c');
  J.smile = part(look, new THREE.TorusGeometry(.042, .008, 6, segs(look, 20), Math.PI), mouthMat, { outline: false, shadow: false });
  J.smile.position.set(0, -.078, .182); face.add(J.smile);
  J.mouth = part(look, sph(look, .032, 16, 10), mouthMat, { outline: false, shadow: false }); J.mouth.position.set(0, -.083, .172); J.mouth.scale.set(1, .1, .5); face.add(J.mouth);
  if (S.cheeks && look.id !== 'photoreal') for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(.025, 12), new THREE.MeshBasicMaterial({ color: S.cheeks, transparent: true, opacity: .35, depthWrite: false })); c.position.set(sx * .115, -.045, .168); c.rotation.y = sx * .5; face.add(c); }
  // hair
  if (S.hairStyle !== 'none') {
    if (!S.hat) { const cap1 = part(look, sph(look, .214, 32, 20, 0, Math.PI * 2, 0, Math.PI * .4), hair); cap1.position.set(0, .165, -.012); cap1.rotation.x = -.32; J.head.add(cap1); }
    const fringe = part(look, sph(look, .207, 24, 10, Math.PI * .12, Math.PI * .76, Math.PI * .2, Math.PI * .16), hair); fringe.position.set(0, .168, .004); J.head.add(fringe);
    if (S.hairStyle === 'bob') { const back = part(look, sph(look, .22, 24, 16, Math.PI * .92, Math.PI * 1.16, Math.PI * .28, Math.PI * .45), hair); back.position.set(0, .15, -.02); back.scale.set(1.02, 1, 1); J.head.add(back); }
    if (S.hairStyle === 'bun') { const bun = part(look, sph(look, .085, 16, 12), hair); bun.position.set(0, .36, -.08); J.head.add(bun); }
    if (S.hairStyle === 'spiky') for (let i = 0; i < 7; i++) { const c = part(look, new THREE.ConeGeometry(.05, .14, segs(look, 8)), hair); const a = -1.2 + i * .4; c.position.set(Math.sin(a) * .13, .31, Math.cos(a) * .05 - .04); c.rotation.set(-.4, 0, -a * .6); J.head.add(c); }
  }
  if (S.hat === 'beanie') { const b = part(look, sph(look, .222, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), M(['cloth', S.hatColor || '#c0392b'])); b.position.y = .19; J.head.add(b); const pom = part(look, sph(look, .05, 12, 8), M(['cloth', '#f5f0e6'])); pom.position.y = .42; J.head.add(pom); }
  if (S.hat === 'cap') { const m = M(['cloth', S.hatColor || '#2e86de']); const b = part(look, sph(look, .218, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), m); b.position.y = .18; J.head.add(b);
    const brim = part(look, new THREE.CylinderGeometry(.16, .16, .015, segs(look, 20), 1, false, -Math.PI / 2, Math.PI), m); brim.position.set(0, .2, .14); brim.rotation.x = .12; J.head.add(brim); }
  // arms
  for (const sx of [-1, 1]) {
    const sh = piv(J.chest, sx * .175, .0, 0, 'shoulder'); sh.rotation.z = sx * .12;
    const ua = part(look, cap(look, .05, .13), S.sleeves ? top : skin); ua.position.y = -.1; sh.add(ua);
    const el = piv(sh, 0, -.2, 0, 'elbow');
    const fa = part(look, cap(look, .043, .11), skin); fa.position.y = -.085; el.add(fa);
    const hand = part(look, sph(look, .052, 16, 12), skin); hand.position.y = -.19; hand.scale.set(.9, 1, .8); el.add(hand);
    const hold = piv(el, 0, -.21, .02, 'hold');
    J[sx < 0 ? 'shL' : 'shR'] = sh; J[sx < 0 ? 'elL' : 'elR'] = el; J[sx < 0 ? 'holdL' : 'holdR'] = hold;
  }
  // legs
  for (const sx of [-1, 1]) {
    const hp = piv(J.hips, sx * .075, -.02, 0, 'hip');
    const th = part(look, cap(look, .062, .16), bottom); th.position.y = -.12; hp.add(th);
    const kn = piv(hp, 0, -.26, 0, 'knee');
    const sn = part(look, cap(look, .05, .14), S.shorts ? skin : bottom); sn.position.y = -.1; kn.add(sn);
    const an = piv(kn, 0, -.24, 0, 'ankle');
    const ft = part(look, new THREE.BoxGeometry(.1, .07, .17, 1, 1, 1), shoes); ft.position.set(0, -.01, .035); an.add(ft);
    if (look.id !== 'lowpoly') ft.geometry = roundedBox(.1, .07, .17, .03, look);
    J[sx < 0 ? 'hipL' : 'hipR'] = hp; J[sx < 0 ? 'knL' : 'knR'] = kn; J[sx < 0 ? 'anL' : 'anR'] = an;
  }
  // fairy-tale wardrobe (v2): long hair, hair flower, dress + cape, beard + moustache, pointed hood, big nose
  if (S.hairStyle === 'long') { const back = part(look, sph(look, .222, 24, 16, Math.PI * 1.0, Math.PI * 1.0, Math.PI * .22, Math.PI * .5), hair); back.position.set(0, .15, -.02); J.head.add(back);
    const fall = part(look, cap(look, .12, .24), hair); fall.position.set(0, -.06, -.13); fall.scale.set(1.15, 1, .5); J.head.add(fall); }
  if (S.flower) { const fm = M(['cloth', S.flower]); for (let i = 0; i < 5; i++) { const pt = part(look, sph(look, .028, 10, 8), fm, { outline: false }); const a = i * 1.257;
      pt.position.set(.15 + Math.cos(a) * .03, .3 + Math.sin(a) * .03, .06); J.head.add(pt); }
    const ctr = part(look, sph(look, .02, 8, 6), M(['cloth', '#f7d154']), { outline: false }); ctr.position.set(.155, .3, .075); J.head.add(ctr); }
  if (S.dress) { const dm = M(['cloth', S.dress]); const sk = part(look, new THREE.CylinderGeometry(.15, .36, .58, segs(look, 22), 1, true), dm); sk.position.y = -.25; sk.material.side = THREE.DoubleSide; J.hips.add(sk);
    const hem = part(look, new THREE.TorusGeometry(.355, .018, 6, segs(look, 24)), M(['cloth', S.trim || '#f5efe2']), { outline: false }); hem.rotation.x = Math.PI / 2; hem.position.y = -.54; J.hips.add(hem); }
  if (S.cape) { const cp = part(look, new THREE.CylinderGeometry(.17, .27, .5, segs(look, 18), 1, true, Math.PI * .6, Math.PI * .8), M(['cloth', S.cape])); cp.material.side = THREE.DoubleSide;
    cp.position.set(0, -.08, -.03); J.chest.add(cp); }
  if (S.beard) { const bm = M(['hair', S.beard]); const bd = part(look, new THREE.ConeGeometry(.15, .34, segs(look, 14)), bm); bd.rotation.x = Math.PI; bd.position.set(0, -.2, .1); bd.scale.set(1, 1, .6); face.add(bd);
    for (const sx of [-1, 1]) { const mu = part(look, cap(look, .018, .06), bm, { outline: false }); mu.rotation.z = sx * 1.2; mu.position.set(sx * .045, -.06, .19); face.add(mu); } }
  if (S.bigNose) { nose.scale.setScalar(2); nose.position.z = .2; }
  if (S.hat === 'hood') { const hm = M(['cloth', S.hatColor || '#a33a2c']); const hd = part(look, new THREE.ConeGeometry(.235, .5, segs(look, 18)), hm); hd.position.set(0, .48, -.05); hd.rotation.x = -.35; J.head.add(hd);
    const band = part(look, new THREE.TorusGeometry(.215, .03, 8, segs(look, 22)), hm); band.rotation.x = Math.PI / 2 - .3; band.position.set(0, .27, -.01); J.head.add(band); }
  if (S.scarf) { const sc = part(look, new THREE.TorusGeometry(.085, .035, segs(look, 8), segs(look, 18)), M(['cloth', S.scarf])); sc.rotation.x = Math.PI / 2; sc.position.y = .03; J.neck.add(sc);
    const tail = part(look, new THREE.BoxGeometry(.07, .2, .03), M(['cloth', S.scarf])); tail.position.set(.06, -.08, .09); tail.rotation.z = .2; J.neck.add(tail); J.scarfTail = tail; }
  if (S.backpack) { const bp = part(look, roundedBox(.24, .26, .12, .04, look), M(['cloth', S.backpack])); bp.position.set(0, .16, -.15); J.spine.add(bp); }
  if (S.coat) { const c = part(look, new THREE.CylinderGeometry(.16, .22, .3, segs(look, 18), 1, true), top); c.position.y = -.02; c.material.side = THREE.DoubleSide; J.hips.add(c); }
  if (S.build === 'hero') { heroBuild(look, S, J, { head, nose, neck, torso, skin, M }); root.userData = { kind: 'kid', J, S, height: 1.55 * S.scale }; return root; }
  if (S.build === 'lady') { ladyBuild(look, S, J, { head, nose, neck, torso, skin, top, hair, M }); root.userData = { kind: 'kid', J, S, height: 1.5 * S.scale }; return root; }
  root.userData = { kind: 'kid', J, S, height: 1.3 * S.scale };
  return root;
}

// ------------------------------------------------------------------------------------------------- lady (v3)
// Natural-proportion heroine on the kid rig: smaller oval head, long neck, slim bodice, puffed sleeves, longer legs,
// almond eyes with lashes, lips, hair of individual tube locks + side-swept fringe + ribbon, pleated floor-length skirt
// and cape with a woven-cloth bump texture. Spec: { build:'lady', hairStyle:'none', skin, hair, top, skirt, trim, cape, ribbon, lip }
const TEX = {};
function canvasTex(key, w, h, draw, rep) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return (TEX[key] = t);
}
let _sd = 7; const rnd = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;
const weave = () => canvasTex('weave', 128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const o = ((x + y) / 4) % 2; g.fillStyle = o ? '#9a9a9a' : '#6a6a6a'; g.fillRect(x, y, 4, 2); g.fillStyle = o ? '#707070' : '#a0a0a0'; g.fillRect(x, y + 2, 4, 2); } }, [10, 10]);
const strands = () => canvasTex('strands', 256, 16, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x++) { const v = 90 + rnd() * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } }, [1, 1]);
function withBump(mat, tex, s) { const m = mat.clone(); if ('bumpMap' in m) { m.bumpMap = tex; m.bumpScale = s; } return m; }

function ladyBuild(look, S, J, R) {
  const { head, nose, neck, torso, skin, M } = R;
  const lip = M(['skin', S.lip || '#b8454c']), lash = makeMat(look, 'dark', '#1a1210');
  const cloth = (c) => withBump(M(['cloth', c]), weave(), look.id === 'celshaded' ? 0 : .5);
  const hairM = withBump(M(['hair', S.hair]), strands(), .35); if ('sheen' in hairM) { hairM.sheen = .25; hairM.clearcoat = 0; hairM.roughness = .55; }
  // proportions: higher hips, longer legs, longer torso + neck, smaller head (≈ 6.5 heads tall)
  J.hips.position.y = J.hipsY = .66; J.chest.position.y = .33; J.neck.position.y = .07; neck.scale.set(.95, 1.55, .95); neck.position.y = .04;
  J.head.position.y = .13; J.head.scale.setScalar(.8);
  torso.scale.set(.8, 1.15, .7); torso.position.y = .16;
  for (const k of ['knL', 'knR']) J[k].position.y = -.31; for (const k of ['anL', 'anR']) J[k].position.y = -.28;
  for (const k of ['hipL', 'hipR']) { const th = J[k].children[0]; th.scale.set(.85, 1.2, .85); th.position.y = -.14; th.visible = false; }
  for (const k of ['knL', 'knR']) J[k].children[0].visible = false;   // legs live under the floor-length skirt
  for (const k of ['shL', 'shR']) { const sh = J[k]; sh.position.x = Math.sign(sh.position.x) * .15; sh.position.y = .03;
    sh.children[0].scale.set(.78, 1.05, .78);
    const puff = part(look, sph(look, .078, 18, 14), cloth(S.top)); puff.position.y = -.035; puff.scale.set(1, .9, 1); sh.add(puff);
    const el = sh.children.find(c => c.name === 'elbow'); el.children[0].scale.set(.8, 1.05, .8); el.children[1].scale.set(.7, .85, .6); }
  // face: oval head + soft jaw, almond eyes + lashes, slimmer nose with bridge, lips
  head.scale.set(.88, 1.1, .95);
  const jaw = part(look, sph(look, .15, 28, 20), skin); jaw.position.set(0, .085, .03); jaw.scale.set(.95, .82, .9); J.head.add(jaw);
  for (const e of J.eyes) {
    e.g.position.set(e.sx * .068, .012, .158);
    const w = e.g.children[0]; w.scale.set(.86, .74, .55); e.p.geometry = sph(look, .022, 16, 12); e.hl.position.set(.008, .01, .035);
    const lid = part(look, new THREE.TorusGeometry(.04, .0055, 5, segs(look, 18), Math.PI), lash, { outline: false, shadow: false });
    lid.position.set(0, .002, .012); lid.scale.set(1.02, .8, 1); e.g.add(lid);
    for (let i = 0; i < 3; i++) { const l = part(look, new THREE.ConeGeometry(.004, .02, 4), lash, { outline: false, shadow: false });
      l.position.set(e.sx * (.02 + i * .011), .03 - i * .004, .014); l.rotation.z = -e.sx * (.5 + i * .35); e.g.add(l); }
    e.brow.scale.set(.55, 1.15, 1);
  }
  nose.scale.set(.6, 1.0, .85); nose.position.set(0, -.03, .19);
  const bridge = part(look, cap(look, .008, .035), skin, { outline: false }); bridge.position.set(0, -.008, .183); bridge.rotation.x = -.25; J.face.add(bridge);
  J.smile.geometry = new THREE.TorusGeometry(.03, .0085, 8, segs(look, 24), Math.PI); J.smile.material = lip;
  for (const c of J.face.children) if (c.geometry && c.geometry.type === 'CircleGeometry') c.material.opacity = .14;
  const upper = part(look, sph(look, .02, 14, 10), lip, { outline: false }); upper.position.set(0, -.069, .181); upper.scale.set(1.05, .34, .5); J.face.add(upper);
  // neckline trim, waist sash
  const col = part(look, new THREE.TorusGeometry(.1, .016, 8, segs(look, 24)), cloth(S.trim || '#f3ead6'), { outline: false }); col.rotation.x = Math.PI / 2 - .12; col.position.set(0, -.005, .005); J.neck.add(col);
  const sash = part(look, new THREE.TorusGeometry(.118, .022, 8, segs(look, 24)), cloth(S.ribbon || '#a8323c'), { outline: false }); sash.rotation.x = Math.PI / 2; sash.position.y = .03; sash.scale.set(1, .82, 1); J.spine.add(sash);
  // pleated floor-length skirt (lathe + radial pleats)
  const prof = []; for (let i = 0; i <= 12; i++) { const u = i / 12; prof.push(new THREE.Vector2(.125 + .3 * Math.pow(u, 1.35), -u * .7)); }
  const sk = new THREE.LatheGeometry(prof, segs(look, 48)); const P = sk.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), k = 1 + .07 * Math.sin(a * 12) * (-y / .7);
    P.setXYZ(i, Math.cos(a) * r * k, y, Math.sin(a) * r * k); }
  sk.computeVertexNormals();
  const skM = cloth(S.skirt || '#efe3c8'); skM.side = THREE.DoubleSide; const skirt = part(look, sk, skM); skirt.position.y = .06; J.hips.add(skirt);
  const hem = part(look, new THREE.TorusGeometry(.43, .014, 6, segs(look, 48)), cloth(S.trim || '#a8323c'), { outline: false }); hem.rotation.x = Math.PI / 2; hem.position.y = -.63; J.hips.add(hem);
  // cape from the shoulders
  if (S.cape) { const cg = new THREE.CylinderGeometry(.17, .42, 1.0, segs(look, 28), 6, true, Math.PI * .58, Math.PI * .84); const cM = cloth(S.cape); cM.side = THREE.DoubleSide;
    const cp = part(look, cg, cM); cp.position.set(0, -.47, -.035); J.chest.add(cp); }
  // hair: crown shell, side part, ~26 tube locks to mid-back, side-swept fringe, ribbon + bow
  const crown = part(look, sph(look, .212, 32, 18, 0, Math.PI * 2, 0, Math.PI * .47), hairM); crown.position.set(0, .16, -.012); crown.scale.set(.92, 1.08, .99); crown.rotation.x = -.18; J.head.add(crown);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const lock = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts); const g = new THREE.TubeGeometry(c, segs(look, 24), r, segs(look, 7), false);
    const P2 = g.attributes.position, n = segs(look, 24) + 1, m = segs(look, 7) + 1;            // taper towards the tip
    for (let i = 0; i < n; i++) { const t = i / (n - 1), q = 1 - .6 * t * t, ctr = c.getPoint(t);
      for (let j = 0; j < m; j++) { const k = i * m + j; P2.setXYZ(k, ctr.x + (P2.getX(k) - ctr.x) * q, ctr.y + (P2.getY(k) - ctr.y) * q, ctr.z + (P2.getZ(k) - ctr.z) * q); } }
    g.computeVertexNormals(); const h = part(look, g, hairM, { outline: false }); J.head.add(h); return h; };
  _sd = 11;
  const cM = hairM.clone(); cM.side = THREE.DoubleSide;
  const curtain = part(look, new THREE.CylinderGeometry(.205, .25, .78, segs(look, 32), 4, true, Math.PI * .42, Math.PI * 1.16), cM, { outline: false }); curtain.position.set(0, -.2, -.035); J.head.add(curtain);
  for (let i = 0; i < 34; i++) { const f = i / 33, phi = (f - .5) * Math.PI * 1.36, w = rnd(), sx = Math.sin(phi) * .9, cz = -Math.cos(phi);
    const front = Math.abs(phi) > Math.PI * .5, len = front ? .52 + w * .08 : .74 + w * .1;
    const r0 = .17, r1 = (front ? .2 : .222) + w * .012;
    lock([V3(sx * r0 * .9, .31, cz * r0 - .02), V3(sx * r1 * .96, .17, cz * r1 - .01), V3(sx * (r1 + .018), .0, cz * (r1 + .012) - .02),
      V3(sx * (r1 + .028) + Math.sin(i * 1.7) * .015, .17 - len * .55, cz * (r1 + .026) - .03), V3(sx * (r1 + .02), .17 - len, cz * (r1 + .015) - .045 + (front ? .03 : 0))], .05 + w * .012); }
  for (let i = 0; i < 7; i++) { const u = i / 6;                                                      // fringe sweeping from the part to the left temple
    lock([V3(.07 - u * .02, .345 - u * .01, .06 + u * .04), V3(.02 - u * .05, .305 - u * .02, .19), V3(-.07 - u * .05, .255 - u * .04, .2 - u * .02), V3(-.16 - u * .02, .19 - u * .05, .15 - u * .04)], .032); }
  const rib = part(look, new THREE.TorusGeometry(.222, .014, 8, segs(look, 40), Math.PI), cloth(S.ribbon || '#a8323c'), { outline: false }); rib.position.set(0, .15, -.03); rib.rotation.x = -.42; J.head.add(rib);
  for (const sx of [-1, 1]) { const bw = part(look, new THREE.ConeGeometry(.032, .06, segs(look, 10)), cloth(S.ribbon || '#a8323c'), { outline: false }); bw.position.set(.19 + sx * .03, .3, -.03); bw.rotation.set(0, 0, sx * Math.PI / 2 - .5); bw.scale.set(1, 1, .45); J.head.add(bw); }
}

function roundedBox(w, h, d, r, look) {
  if (look.id === 'lowpoly') return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, v = new THREE.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd));
    const n = v.clone().sub(c); if (n.lengthSq() > 0) n.setLength(r); v.copy(c.add(n)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------------------------------------------------------- bot
export function makeBot(look, spec) {
  const S = Object.assign({ body: '#e9edf0', trim: '#ff8a3d', screen: '#10161c', glow: '#7ff3ff', lamp: '#ffc864', scale: 1, metal: false }, spec);
  const shell = makeMat(look, S.metal ? 'metal' : 'plastic', S.body, { rough: S.metal ? .22 : .3 }), trim = makeMat(look, 'plastic', S.trim), dark = makeMat(look, 'dark', S.screen);
  const root = new THREE.Group(); root.name = S.id; root.scale.setScalar(S.scale); const J = { root };
  J.hover = piv(root, 0, .42, 0, 'hover');
  const body = part(look, sph(look, .2, 32, 24), shell); body.scale.set(1, 1.08, .95); J.hover.add(body);
  const belt = part(look, new THREE.TorusGeometry(.198, .022, segs(look, 8), segs(look, 32)), trim); belt.rotation.x = Math.PI / 2; J.hover.add(belt);
  const jet = part(look, new THREE.CylinderGeometry(.08, .11, .07, segs(look, 20)), dark); jet.position.y = -.22; J.hover.add(jet);
  J.flame = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, segs(look, 16), 1, true), new THREE.MeshBasicMaterial({ color: S.glow, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  J.flame.rotation.x = Math.PI; J.flame.position.y = -.33; J.hover.add(J.flame);
  J.neck = piv(J.hover, 0, .2, 0, 'neck');
  J.head = piv(J.neck, 0, .02, 0, 'head');
  const hd = part(look, roundedBox(.36, .26, .28, .09, look), shell); hd.position.y = .13; J.head.add(hd);
  const scrMat = look.id === 'celshaded' ? dark : new THREE.MeshPhysicalMaterial({ color: '#05080c', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .15, specularIntensity: .4 });
  const scr = part(look, roundedBox(.29, .18, .02, .05, look), scrMat, { outline: false }); scr.position.set(0, .135, .135); J.head.add(scr);
  J.face = piv(J.head, 0, .135, .15, 'face');
  const glow = makeMat(look, 'screen', S.glow); J.eyes = [];
  for (const sx of [-1, 1]) {
    const e = piv(J.face, sx * .065, .005, 0, 'eye');
    const pill = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .035, 4, 12), glow); e.add(pill);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(.03, .011, 6, 16, Math.PI), glow); arc.visible = false; e.add(arc);
    J.eyes.push({ g: e, pill, arc, sx });
  }
  J.mouth = new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 6, 16, Math.PI), glow); J.mouth.rotation.z = Math.PI; J.mouth.position.set(0, -.045, 0); J.face.add(J.mouth);
  // antenna lantern
  J.ant = piv(J.head, .1, .26, 0, 'antenna');
  const stem = part(look, new THREE.CylinderGeometry(.008, .008, .14, 6), trim); stem.position.y = .07; J.ant.add(stem);
  J.bulbMat = makeMat(look, 'emissive', S.lamp); J.bulb = new THREE.Mesh(sph(look, .032, 16, 12), J.bulbMat); J.bulb.position.y = .155; J.ant.add(J.bulb);
  J.halo = new THREE.Mesh(sph(look, .09, 16, 12), new THREE.MeshBasicMaterial({ color: S.lamp, transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending }));
  J.halo.position.y = .155; J.ant.add(J.halo);
  if (spec.light) { J.lamp = new THREE.PointLight(S.lamp, 0, 6, 1.6); J.lamp.position.y = .16; J.ant.add(J.lamp); }
  // arms
  for (const sx of [-1, 1]) {
    const sh = piv(J.hover, sx * .2, .03, 0, 'shoulder');
    const a = part(look, cap(look, .028, .1), trim); a.position.y = -.07; sh.add(a);
    const h = part(look, sph(look, .04, 12, 10), shell); h.position.y = -.15; sh.add(h);
    const hold = piv(sh, 0, -.16, .03, 'hold');
    J[sx < 0 ? 'shL' : 'shR'] = sh; J[sx < 0 ? 'holdL' : 'holdR'] = hold;
  }
  root.userData = { kind: 'bot', J, S, height: .9 * S.scale };
  return root;
}

export function makeCharacter(look, spec) { if(spec.kind==='adult')return makeAdultCharacter(look,spec);return spec.kind === 'bot' ? makeBot(look, spec) : spec.kind === 'horse' ? makeHorse(look, spec) : makeKid(look, spec); }

// ---------------------------------------------------------------------------------------------------------------- pose
// st = { t (shot-local s), T (film s), action, speed (m/s while moving), dist (m walked), u (0..1 progress of a one-shot action),
//        expr {face params}, talk 0..1, look {yaw, pitch} (rad, relative to body), blink seed }
export function pose(ch, st) {
  const { kind, J } = ch.userData; const T = st.T, a = st.action || 'idle';
  if(kind==='adult'){poseAdultCharacter(ch,st);return;}
  if (kind === 'horse') { horsePose(J, a, st, T); return; }
  // reset
  for (const k of ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'hipL', 'hipR', 'knL', 'knR', 'anL', 'anR', 'hover', 'ant'])
    if (J[k]) J[k].rotation.set(0, 0, 0);
  if (kind === 'kid') { J.hips.position.y = .55; J.shL.rotation.z = -.12; J.shR.rotation.z = .12; }
  else { J.hover.position.y = .42; }
  const br = Math.sin(T * 1.7) * .5 + .5;   // breathing
  if (kind === 'kid') { kidPose(J, a, st, T, br); if (J.hipsY) J.hips.position.y += J.hipsY - .55; } else botPose(J, a, st, T, br);
  // head look
  if (st.look) { J.head.rotation.y += st.look.yaw * .7; J.neck.rotation.y += st.look.yaw * .3; J.head.rotation.x += st.look.pitch * .8; }
  face(ch, st);
}

function kidPose(J, a, st, T, br) {
  const lean = (x) => { J.spine.rotation.x += x; };
  J.chest.rotation.x = -.02 * br; J.head.rotation.z = noise1(T * .4, 3) * .04; J.spine.rotation.y = noise1(T * .3, 5) * .03;
  J.elL.rotation.x = -.15; J.elR.rotation.x = -.15;
  const moving = a === 'walk' || a === 'run';
  if (moving) {
    const run = a === 'run', stride = run ? 1.1 : .62, ph = (st.dist || 0) / stride * Math.PI;
    const s = Math.sin(ph), c = Math.cos(ph), amp = run ? .85 : .5;
    J.hipL.rotation.x = s * amp; J.hipR.rotation.x = -s * amp;
    J.knL.rotation.x = Math.max(0, -c) * (run ? 1.4 : .75) + .05; J.knR.rotation.x = Math.max(0, c) * (run ? 1.4 : .75) + .05;
    J.anL.rotation.x = -J.hipL.rotation.x * .3; J.anR.rotation.x = -J.hipR.rotation.x * .3;
    J.shL.rotation.x = -s * amp * .8; J.shR.rotation.x = s * amp * .8;
    J.elL.rotation.x = -(run ? 1.3 : .35); J.elR.rotation.x = -(run ? 1.3 : .35);
    J.hips.position.y = .55 - (run ? .05 : .02) + Math.abs(Math.cos(ph)) * (run ? .07 : .03);
    J.hips.rotation.y = s * .12; J.chest.rotation.y = -s * .18; lean(run ? .28 : .05);
    if (J.scarfTail) J.scarfTail.rotation.x = -(run ? .9 : .3) + Math.sin(ph * 2) * .1;
  } else {
    J.hips.position.y = .55 + br * .006; J.shL.rotation.x = .03 * br; J.shR.rotation.x = .03 * br;
    J.hipL.rotation.z = .03; J.hipR.rotation.z = -.03;
  }
  const u = st.u ?? 0, osc = Math.sin(T * 9);
  switch (a) {
    case 'wave': J.shR.rotation.z = 2.5; J.shR.rotation.x = -.2; J.elR.rotation.z = .4 + osc * .45; J.elR.rotation.x = -.2; J.head.rotation.z += .08; break;
    case 'point': J.shR.rotation.x = -1.45; J.shR.rotation.z = .1; J.elR.rotation.x = -.05; J.spine.rotation.y -= .15; break;
    case 'hold': J.shL.rotation.x = J.shR.rotation.x = -.95; J.elL.rotation.x = J.elR.rotation.x = -.75; J.shL.rotation.z = -.25; J.shR.rotation.z = .25; break;
    case 'holdup': J.shL.rotation.x = J.shR.rotation.x = -2.2; J.elL.rotation.x = J.elR.rotation.x = -.3; J.shL.rotation.z = -.2; J.shR.rotation.z = .2; J.head.rotation.x -= .25; break;
    case 'cheer': case 'celebrate': { const b = Math.abs(Math.sin(T * 6)); J.shL.rotation.z = -2.6; J.shR.rotation.z = 2.6; J.elL.rotation.z = -.3; J.elR.rotation.z = .3;
      J.hips.position.y = .55 + b * .12; J.knL.rotation.x = J.knR.rotation.x = (1 - b) * .4; J.hipL.rotation.x = J.hipR.rotation.x = -(1 - b) * .2; break; }
    case 'surprised': lean(-.15); J.shL.rotation.z = -.9; J.shR.rotation.z = .9; J.elL.rotation.x = J.elR.rotation.x = -.9; J.head.rotation.x -= .1; break;
    case 'think': J.shR.rotation.x = -1.6; J.elR.rotation.x = -2.2; J.shR.rotation.z = .5; J.head.rotation.z += .12; J.head.rotation.x += .08; break;
    case 'crouch': J.hips.position.y = .36; J.hipL.rotation.x = J.hipR.rotation.x = -1.2; J.knL.rotation.x = J.knR.rotation.x = 1.9; J.anL.rotation.x = J.anR.rotation.x = -.7; lean(.5); J.head.rotation.x -= .4; J.shL.rotation.x = J.shR.rotation.x = -.8; break;
    case 'sit': J.hips.position.y = .34; J.hipL.rotation.x = J.hipR.rotation.x = -1.5; J.knL.rotation.x = J.knR.rotation.x = 1.5; J.shL.rotation.x = J.shR.rotation.x = -.5; J.elL.rotation.x = J.elR.rotation.x = -.6; break;
    case 'jump': { // u: 0 crouch .25 launch .75 land 1
      const crouch = u < .2 ? u / .2 : u > .82 ? 1 - (u - .82) / .18 : 0, air = u > .2 && u < .82 ? Math.sin((u - .2) / .62 * Math.PI) : 0;
      J.hips.position.y = .55 - crouch * .16 + air * (st.height ?? .9);
      J.hipL.rotation.x = -crouch * 1 - air * .5; J.hipR.rotation.x = -crouch * 1 + air * .3; J.knL.rotation.x = crouch * 1.6 + air * 1.2; J.knR.rotation.x = crouch * 1.6 + air * .5;
      J.shL.rotation.z = -.4 - air * 2.0; J.shR.rotation.z = .4 + air * 2.0; lean(crouch * .4 - air * .1); break; }
    case 'ride': case 'rideRaise': {   // astride a horse saddle (hips at the saddle pivot)
      J.hips.position.y = .55; J.hipL.rotation.set(-1.25, 0, -.5); J.hipR.rotation.set(-1.25, 0, .5); J.knL.rotation.x = J.knR.rotation.x = 1.45; J.anL.rotation.x = J.anR.rotation.x = -.3;
      lean(.22); J.shL.rotation.x = -.9; J.elL.rotation.x = -.9; J.shL.rotation.z = -.15;
      if (a === 'rideRaise') { const sw = Math.sin(T * 5) * .25; J.shR.rotation.x = -2.2 + sw; J.shR.rotation.z = 1.0; J.elR.rotation.x = -.25; lean(-.18); J.head.rotation.x -= .15; }
      else { J.shR.rotation.x = -.9; J.elR.rotation.x = -.9; J.shR.rotation.z = .15; }
      break; }
    case 'reach': J.shR.rotation.x = -2.0; J.elR.rotation.x = -.2; J.shL.rotation.x = -.6; J.head.rotation.x -= .3; lean(-.08); break;
    case 'laugh': J.head.rotation.x -= .15 + Math.abs(Math.sin(T * 10)) * .08; lean(-.06 + Math.abs(Math.sin(T * 10)) * .05); J.shL.rotation.x = J.shR.rotation.x = -.5; J.elL.rotation.x = J.elR.rotation.x = -1.4; break;
  }
  if (st.talk > 0 && a !== 'laugh') J.head.rotation.x += Math.sin(T * 7.3) * .025 * st.talk;
}

function botPose(J, a, st, T, br) {
  const u = st.u ?? 0;
  J.hover.position.y = .42 + Math.sin(T * 2.2) * .03; J.hover.rotation.z = Math.sin(T * 1.3) * .04; J.hover.rotation.x = Math.sin(T * 1.7 + 1) * .03;
  J.shL.rotation.z = -.25 + Math.sin(T * 2.2) * .06; J.shR.rotation.z = .25 - Math.sin(T * 2.2 + .5) * .06;
  J.ant.rotation.z = Math.sin(T * 3.1) * .12; J.ant.rotation.x = Math.sin(T * 2.3) * .08;
  J.flame.scale.set(1, .8 + Math.sin(T * 31) * .15 + noise1(T * 12, 2) * .15, 1);
  if (a === 'walk' || a === 'run' || a === 'fly') { J.hover.rotation.x += a === 'run' || a === 'fly' ? .3 : .15; J.flame.scale.y *= 1.5; J.ant.rotation.x -= .4; }
  switch (a) {
    case 'wave': J.shR.rotation.z = 2.4 + Math.sin(T * 10) * .35; break;
    case 'nod': J.head.rotation.x = Math.max(0, Math.sin(T * 8)) * .25; break;
    case 'shake': J.head.rotation.y = Math.sin(T * 12) * .3; break;
    case 'droop': case 'sad': J.head.rotation.x = .35; J.ant.rotation.x = .9; J.hover.position.y -= .06; J.shL.rotation.z = -.05; J.shR.rotation.z = .05; break;
    case 'bounce': case 'cheer': case 'celebrate': J.hover.position.y += Math.abs(Math.sin(T * 7)) * .14; J.shL.rotation.z = -2.4; J.shR.rotation.z = 2.4; J.hover.rotation.y = Math.sin(T * 7) * .15; break;
    case 'spin': J.hover.rotation.y = u * Math.PI * 2; break;
    case 'hold': J.shL.rotation.x = J.shR.rotation.x = -1.2; J.shL.rotation.z = -.5; J.shR.rotation.z = .5; break;
    case 'holdup': J.shL.rotation.z = -2.7; J.shR.rotation.z = 2.7; J.ant.rotation.x = -.2; break;
    case 'scan': J.head.rotation.y = Math.sin(T * 1.6) * .6; J.head.rotation.x = .15; break;
    case 'surprised': J.hover.position.y += .08; J.head.rotation.x = -.2; J.shL.rotation.z = -1.4; J.shR.rotation.z = 1.4; break;
    case 'sleep': J.head.rotation.x = .45; J.ant.rotation.x = 1.1; J.hover.position.y = .3 + br * .01; J.flame.scale.set(.6, .3, .6); break;
    case 'wake': { const w = u; J.head.rotation.x = .45 * (1 - w); J.ant.rotation.x = 1.1 * (1 - w); J.hover.position.y = .3 + .12 * w + Math.sin(T * 2.2) * .03 * w; break; }
    case 'tilt': J.head.rotation.z = .35; J.ant.rotation.z = -.4; break;
    case 'wobble': J.hover.rotation.z = Math.sin(T * 14) * .25; J.shL.rotation.z = -1 + Math.sin(T * 14) * .5; J.shR.rotation.z = 1 + Math.sin(T * 14 + 1) * .5; break;
  }
}

// face: blinks (deterministic per character), brows, mouth (smile arc + open), pupils, talk flap
function face(ch, st) {
  const { kind, J } = ch.userData, T = st.T, E = st.expr || EXPR.neutral, seed = st.seed || 1;
  const period = 3.3 + (seed % 5) * .37, ph = (T + seed * .71) % period, blink = ph < .14 ? Math.sin(ph / .14 * Math.PI) : 0;
  const M=st.mouth, talk=M?clamp(M.open*1.25):st.talk > 0 ? clamp(.25 + .75 * Math.abs(noise1(T * 11, seed) + noise1(T * 23, seed + 3) * .5)) * st.talk : 0;
  const bl=M?Math.max(M.blink,blink):blink;
  if (kind === 'kid') {
    for (const e of J.eyes) {
      const open = clamp(E.eye * (1 - bl), .05, 1.3); e.g.scale.set(1, open, 1);
      e.p.scale.set(E.pupil, E.pupil * 1.1, .5);
      if (st.look) { e.p.position.x = clamp(st.look.yaw * .02, -.012, .012); e.p.position.y = clamp(-st.look.pitch * .02, -.01, .01); }
      e.brow.position.y = .082 + E.brow[0] * .02 + (e.sx * 0);
      e.brow.rotation.z = Math.PI / 2 + e.sx * E.brow[1] * .6;
    }
    const sm = E.smile, op = Math.max(E.open, talk);
    J.smile.rotation.z = sm >= 0 ? Math.PI : 0; J.smile.position.y = sm >= 0 ? -.078 : -.1; J.smile.scale.set(.6 + Math.abs(sm) * .5, Math.max(.15, Math.abs(sm)), 1);
    J.smile.visible = op < .45; J.mouth.scale.set((.75 + op * .25)*(1+(M?M.wide*.35:0)), Math.max(.08, op * .9), .5); J.mouth.visible = op > .06;
  } else {
    const shape = st.exprName || 'neutral';
    for (const e of J.eyes) {
      const arc = shape === 'happy' || shape === 'joy';
      e.pill.visible = !arc; e.arc.visible = arc; e.arc.rotation.z = 0;
      const open = clamp((shape === 'surprised' ? 1.4 : shape === 'sad' ? .6 : 1) * (1 - bl), .08, 1.5);
      e.g.scale.set(shape === 'surprised' ? 1.35 : 1, open, 1);
      e.g.rotation.z = shape === 'sad' ? e.sx * .5 : shape === 'angry' || shape === 'determined' ? -e.sx * .5 : 0;
      if (st.look) { e.g.position.x = e.sx * .065 + clamp(st.look.yaw * .03, -.02, .02); }
    }
    J.mouth.visible = shape !== 'neutral' || talk > 0; J.mouth.rotation.z = E.smile >= 0 ? Math.PI : 0;
    J.mouth.scale.set(1 + talk * .3, Math.max(.3, Math.abs(E.smile)) + talk * .8, 1);
  }
}

// ------------------------------------------------------------------------------------------------- hero (v3)
// Armoured warrior on the adult proportions of 'lady': iron cuirass + pauldrons + tassets, helmet, cape, topknot, strong brows.
function heroBuild(look, S, J, R) {
  const { head, nose, neck, torso, skin, M } = R;
  const iron = makeMat(look, 'metal', S.armor || '#4a4f57', { rough: .38 }), gold = makeMat(look, 'metal', S.trimMetal || '#b8903a', { rough: .3 });
  const cloth = (c) => withBump(M(['cloth', c]), weave(), look.id === 'celshaded' ? 0 : .5);
  J.hips.position.y = J.hipsY = .68; J.chest.position.y = .34; J.neck.position.y = .07; neck.scale.set(1.25, 1.2, 1.25); neck.position.y = .03;
  J.head.position.y = .1; J.head.scale.setScalar(.78);
  torso.scale.set(1.02, 1.18, .85); torso.position.y = .16; torso.material = iron;
  for (const k of ['knL', 'knR']) J[k].position.y = -.31; for (const k of ['anL', 'anR']) J[k].position.y = -.28;
  for (const k of ['hipL', 'hipR']) { const th = J[k].children[0]; th.scale.set(1, 1.2, 1); th.position.y = -.14; }
  for (const k of ['shL', 'shR']) { const sh = J[k], sx = Math.sign(sh.position.x); sh.position.x = sx * .19; sh.position.y = .04;
    const pd = part(look, sph(look, .1, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55), iron); pd.position.y = .0; pd.scale.set(1.1, .9, 1.05); sh.add(pd);
    const el = sh.children.find(c => c.name === 'elbow'); const br = part(look, new THREE.CylinderGeometry(.052, .06, .12, segs(look, 12)), iron); br.position.y = -.1; el.add(br); }
  // cuirass plates + belt + tassets
  for (let i = 0; i < 4; i++) { const b = part(look, new THREE.TorusGeometry(.13 - i * .004, .012, 6, segs(look, 24)), gold, { outline: false }); b.rotation.x = Math.PI / 2; b.position.y = .05 + i * .08; b.scale.set(1.02, .82, 1); J.spine.add(b); }
  const belt = part(look, new THREE.TorusGeometry(.14, .026, 8, segs(look, 24)), cloth(S.sash || '#a8323c'), { outline: false }); belt.rotation.x = Math.PI / 2; belt.position.y = .0; belt.scale.set(1.02, .85, 1); J.spine.add(belt);
  const tas = part(look, new THREE.CylinderGeometry(.15, .24, .3, segs(look, 16), 1, true), iron); tas.material = iron.clone(); tas.material.side = THREE.DoubleSide; tas.position.y = -.12; J.hips.add(tas);
  // face: strong brows, straight mouth line, no blush
  head.scale.set(.92, 1.08, .96);
  const jaw = part(look, sph(look, .16, 28, 20), skin); jaw.position.set(0, .08, .025); jaw.scale.set(1, .82, .9); J.head.add(jaw);
  for (const c of [...J.face.children]) if (c.geometry && c.geometry.type === 'CircleGeometry') c.visible = false;
  for (const e of J.eyes) { e.g.position.set(e.sx * .068, .012, .158); e.g.children[0].scale.set(.85, .7, .55); e.p.geometry = sph(look, .022, 16, 12); e.brow.scale.set(1.5, 1.25, 1); }
  nose.scale.set(.8, 1.15, 1); nose.position.set(0, -.03, .195);
  // hair topknot + helmet
  const hm = M(['hair', S.hair || '#17110f']);
  const capH = part(look, sph(look, .212, 28, 16, 0, Math.PI * 2, 0, Math.PI * .5), hm); capH.position.set(0, .16, -.01); capH.rotation.x = -.25; J.head.add(capH);
  if (S.helmet !== false) {
    const hel = part(look, sph(look, .235, 28, 16, 0, Math.PI * 2, 0, Math.PI * .48), iron); hel.position.set(0, .17, -.01); hel.rotation.x = -.1; J.head.add(hel);
    const rim = part(look, new THREE.TorusGeometry(.232, .018, 8, segs(look, 32)), gold, { outline: false }); rim.rotation.x = Math.PI / 2 - .1; rim.position.set(0, .18, -.01); J.head.add(rim);
    const spike = part(look, new THREE.ConeGeometry(.04, .2, segs(look, 10)), gold); spike.position.set(0, .48, -.03); J.head.add(spike);
    const plume = part(look, new THREE.ConeGeometry(.05, .22, segs(look, 10)), cloth(S.sash || '#a8323c')); plume.position.set(0, .56, -.07); plume.rotation.x = -.6; J.head.add(plume);
    for (const sx of [-1, 1]) { const fl = part(look, new THREE.BoxGeometry(.03, .16, .14), iron); fl.position.set(sx * .2, .07, -.02); fl.rotation.z = sx * .15; J.head.add(fl); }
  } else { const knot = part(look, sph(look, .075, 14, 10), hm); knot.position.set(0, .4, -.04); J.head.add(knot); }
  if (S.cape) { const cg = new THREE.CylinderGeometry(.2, .46, 1.0, segs(look, 28), 6, true, Math.PI * .58, Math.PI * .84); const cM = cloth(S.cape); cM.side = THREE.DoubleSide;
    const cp = part(look, cg, cM); cp.position.set(0, -.47, -.05); J.chest.add(cp); J.cape = cp; }
}

// ------------------------------------------------------------------------------------------------- horse (v3)
// Quadruped rig, faces +z. Joints: body, neck, head, legs (lfFL..), tail, saddle (rider mount), fire (nostril flames).
// spec: { kind:'horse', color, mane:'fire'|color, fire:true, scale }
export function makeHorse(look, spec) {
  const S = Object.assign({ color: '#3d4248', scale: 1, mane: 'fire', fire: true }, spec);
  const body = makeMat(look, S.metal === false ? 'cloth' : 'metal', S.color, { rough: .42 }), dark = makeMat(look, 'metal', '#24272b', { rough: .5 });
  const flameM = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: .92, blending: THREE.AdditiveBlending, depthWrite: false });
  const flameC = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  const root = new THREE.Group(); root.name = S.id; root.scale.setScalar(S.scale); const J = { root };
  J.body = piv(root, 0, 1.22, 0, 'body');
  const barrel = part(look, cap(look, .3, .85), body); barrel.rotation.x = Math.PI / 2; barrel.scale.set(.95, 1, 1.05); J.body.add(barrel);
  const chest = part(look, sph(look, .33, 22, 16), body); chest.position.set(0, .03, .5); chest.scale.set(.9, 1, .85); J.body.add(chest);
  const rump = part(look, sph(look, .34, 22, 16), body); rump.position.set(0, .05, -.52); rump.scale.set(.95, .95, .9); J.body.add(rump);
  for (let i = 0; i < 3; i++) { const b = part(look, new THREE.TorusGeometry(.3, .014, 6, segs(look, 24)), dark, { outline: false }); b.position.z = -.2 + i * .2; J.body.add(b); }   // iron hoops
  J.neck = piv(J.body, 0, .22, .62, 'neck'); J.neck.rotation.x = .75;
  const nk = part(look, cap(look, .16, .5), body); nk.position.y = .3; nk.scale.set(.85, 1, 1.05); J.neck.add(nk);
  J.head = piv(J.neck, 0, .62, 0, 'head'); J.head.rotation.x = -1.55;
  const hd = part(look, cap(look, .12, .38), body); hd.position.set(0, -.22, .04); J.head.add(hd);
  const muz = part(look, sph(look, .12, 16, 12), body); muz.position.set(0, -.44, .07); muz.scale.set(1, .9, 1.05); J.head.add(muz);
  for (const sx of [-1, 1]) { const ear = part(look, new THREE.ConeGeometry(.04, .14, segs(look, 8)), body); ear.position.set(sx * .07, .02, -.02); ear.rotation.set(-.3, 0, -sx * .2); J.head.add(ear);
    const eye = part(look, sph(look, .028, 10, 8), makeMat(look, 'emissive', '#ffb040', { emissive: '#ff7a1a' }), { outline: false }); eye.position.set(sx * .105, -.12, .05); J.head.add(eye); }
  // fire breath from the nostrils (points along the muzzle, -y of head)
  J.fire = new THREE.Group(); J.fire.position.set(0, -.56, .08); J.fire.rotation.x = Math.PI; J.head.add(J.fire); J.flames = [];
  if (S.fire) for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.05 + i * .012, .35 + i * .07, 10, 1, true), i % 2 ? flameC : flameM);
    f.position.set((i - 2) * .02, .18 + i * .04, 0); J.fire.add(f); J.flames.push(f); }
  // mane: flame tongues along the neck
  J.mane = [];
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 8), S.mane === 'fire' ? (i % 2 ? flameC : flameM) : makeMat(look, 'hair', S.mane));
    m.position.set(0, .06 + i * .065, -.13); m.rotation.x = -1.3; J.neck.add(m); J.mane.push(m); }
  // legs: hip/shoulder → knee → hoof
  const legs = [['FL', -.17, .5], ['FR', .17, .5], ['BL', -.17, -.5], ['BR', .17, -.5]];
  for (const [n, x, z] of legs) { const hp = piv(J.body, x, -.12, z, 'leg' + n);
    const up = part(look, cap(look, .085, .38), body); up.position.y = -.27; hp.add(up);
    const kn = piv(hp, 0, -.55, 0, 'knee' + n); const lo = part(look, cap(look, .055, .4), body); lo.position.y = -.24; kn.add(lo);
    const hoof = part(look, new THREE.CylinderGeometry(.07, .085, .09, segs(look, 12)), dark); hoof.position.y = -.5; kn.add(hoof);
    J['leg' + n] = hp; J['knee' + n] = kn; }
  J.tail = piv(J.body, 0, .2, -.78, 'tail'); J.tailF = [];
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.07 - i * .008, .5, 8), S.mane === 'fire' ? (i % 2 ? flameC : flameM) : makeMat(look, 'hair', S.mane)); t.position.set((i - 2) * .02, -.25, -.08); t.rotation.x = Math.PI - .5; J.tail.add(t); J.tailF.push(t); }
  J.saddle = piv(J.body, 0, .3, .02, 'saddle');
  const sd = part(look, new THREE.CylinderGeometry(.24, .24, .08, segs(look, 18), 1, false, -Math.PI / 2, Math.PI), makeMat(look, 'cloth', S.saddle || '#8a2b2b')); sd.rotation.z = Math.PI / 2; sd.position.y = -.02; sd.scale.set(1, 1.3, 1); J.saddle.add(sd);
  root.userData = { kind: 'horse', J, S, height: 1.7 * S.scale };
  return root;
}

function horsePose(J, a, st, T) {
  const leap = a === 'leap', move = a === 'gallop' || a === 'run' || a === 'walk' || (a !== 'idle' && st.sp > .5) || leap;
  const ph = (st.dist || 0) / 2.6 * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
  J.body.position.y = 1.22; J.body.rotation.set(0, 0, 0); J.neck.rotation.x = .75; J.head.rotation.x = -1.55; J.tail.rotation.set(0, 0, 0);
  const L = (n, hip, knee) => { J['leg' + n].rotation.x = hip; J['knee' + n].rotation.x = knee; };
  if (leap) { const u = st.u ?? 0, k = Math.sin(Math.min(1, u * 3) * Math.PI / 2);
    J.body.rotation.x = -.38 * k; L('FL', -1.1 * k, 1.6 * k); L('FR', -.9 * k, 1.4 * k); L('BL', .9 * k, -.3 * k); L('BR', 1.0 * k, -.2 * k);
    J.neck.rotation.x = .95; J.head.rotation.x = -1.35; J.tail.rotation.x = .6; }
  else if (move) { // transverse gallop: hinds then fores, half-cycle apart, with body rock
    L('BL', s * .7, Math.max(0, -c) * 1.1); L('BR', Math.sin(ph + .5) * .7, Math.max(0, -Math.cos(ph + .5)) * 1.1);
    L('FL', Math.sin(ph + Math.PI) * .75, -Math.max(0, Math.cos(ph + Math.PI)) * -1.3); L('FR', Math.sin(ph + Math.PI + .5) * .75, -Math.max(0, Math.cos(ph + Math.PI + .5)) * -1.3);
    J.body.position.y = 1.22 + Math.abs(Math.sin(ph)) * .1; J.body.rotation.x = Math.sin(ph) * .08;
    J.neck.rotation.x = .75 + Math.sin(ph + 1) * .12; J.head.rotation.x = -1.55 - Math.sin(ph + 1) * .08; J.tail.rotation.x = .45 + Math.sin(ph * 2) * .1; }
  else { L('FL', 0, 0); L('FR', 0, 0); L('BL', 0, 0); L('BR', 0, 0); J.neck.rotation.x = .75 + Math.sin(T * 1.5) * .03; J.tail.rotation.z = Math.sin(T * 2) * .15; }
  // flames flicker (deterministic)
  const fire = a === 'idle' ? .45 : 1;
  J.flames.forEach((f, i) => { const k = (.7 + .5 * Math.abs(noise1(T * 9 + i, i + 3))) * fire; f.scale.set(.8 + .4 * k, k * (1 + i * .1), .8 + .4 * k); });
  J.mane.forEach((m, i) => { const k = .75 + .45 * Math.abs(noise1(T * 7 + i * .7, i + 11)); m.scale.set(1, k, 1); m.rotation.x = -1.3 - (move ? .4 : 0) + noise1(T * 5 + i, i) * .15; });
  J.tailF.forEach((t, i) => { t.scale.set(1, .8 + .4 * Math.abs(noise1(T * 6 + i, i + 21)), 1); });
}
