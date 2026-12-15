import {makeCourtSet} from './opus-adapter.js';
// Reusable procedural sets. Each set is built once per film from code (no image generation) and reused by every shot;
// the look decides its materials. A set returns { group, light, fog, props, anchors, update(T) }.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeMat, segs, addOutline } from './looks.js';
import { rng, noise1, lerp, clamp, keys } from './util.js';

const mesh = (look, geo, mat, { cast = true, recv = true, outline = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; if (outline && look.outline) addOutline(m, look.outline * 1.4); return m; };

export function skyDome(top, horizon, bottom, sunDir = [0, .2, -1], sunCol = '#ffd9a0', sunSize = .04) {
  const u = { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(horizon) }, bot: { value: new THREE.Color(bottom) },
    sunDir: { value: new THREE.Vector3(...sunDir).normalize() }, sunCol: { value: new THREE.Color(sunCol) }, sunSize: { value: sunSize }, stars: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform vec3 top, hor, bot, sunCol, sunDir; uniform float sunSize, stars;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = vD.y; vec3 c = y > 0. ? mix(hor, top, pow(clamp(y,0.,1.), .55)) : mix(hor, bot, pow(clamp(-y*3.,0.,1.), .7));
        float s = max(dot(normalize(vD), normalize(sunDir)), 0.); c += sunCol * (pow(s, 600.) * 2.5 + pow(s, 12.) * .35) * step(0., y + .05);
        if (stars > 0.) { vec3 q = floor(vD * 420.); float st = step(.9965, h(q)) * smoothstep(.05, .35, y); c += vec3(st) * stars * (.6 + .4 * h(q + 3.)); }
        gl_FragColor = vec4(c, 1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), m); s.frustumCulled = false; s.renderOrder = -1; s.userData.u = u; return s;
}

function tree(look, r, x, z, s = 1, kind = 'round', colors = ['#4f7f3a', '#6d9b48', '#3d6b30']) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const trunk = mesh(look, new THREE.CylinderGeometry(.08, .14, 1.4, segs(look, 8)), makeMat(look, 'wood', '#6b4a32')); trunk.position.y = .7; g.add(trunk);
  if (kind === 'pine') for (let i = 0; i < 3; i++) { const c = mesh(look, new THREE.ConeGeometry(.9 - i * .22, 1.1, segs(look, 10)), makeMat(look, 'foliage', colors[i % 3])); c.position.y = 1.3 + i * .55; g.add(c); }
  else for (let i = 0; i < 4; i++) { const b = mesh(look, new THREE.IcosahedronGeometry(.55 + r() * .3, look.id === 'lowpoly' ? 0 : 2), makeMat(look, 'foliage', colors[i % 3]));
    b.position.set((r() - .5) * .7, 1.6 + r() * .6, (r() - .5) * .7); g.add(b); }
  return g;
}

// ------------------------------------------------------------------ meadow at dusk (stylized cinematic)
function meadow(look, o) {
  const G = new THREE.Group(), r = rng(31), props = {};
  const sky = skyDome('#2b3a6b', '#f2a65a', '#3a2c2a', [-.6, .08, -1], '#ffcf8a', .05); G.add(sky);
  const geo = new THREE.PlaneGeometry(120, 120, segs(look, 120), segs(look, 120)); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
    p.setY(i, clamp((d - 8) / 30) * (noise1(x * .08, 1) * 2.2 + noise1(z * .07, 2) * 2.4 + 1.2) + noise1(x * .5 + z * .3, 3) * .06); }
  geo.computeVertexNormals(); G.add(mesh(look, geo, makeMat(look, 'ground', '#5d7a3a'), { cast: false, outline: false }));
  // grass tufts + flowers (instanced)
  const tuft = new THREE.ConeGeometry(.025, .28, 3); const tm = makeMat(look, 'foliage', '#6f9440'); const N = 2600;
  const im = new THREE.InstancedMesh(tuft, tm, N); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const a = r() * 6.28, d = 1 + Math.sqrt(r()) * 14; const x = Math.cos(a) * d, z = Math.sin(a) * d;
    q.setFromEuler(new THREE.Euler((r() - .5) * .5, r() * 6, (r() - .5) * .5)); sc.setScalar(.6 + r() * .9); M.compose(new THREE.Vector3(x, .1, z), q, sc); im.setMatrixAt(i, M); }
  im.receiveShadow = true; G.add(im);
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 4), makeMat(look, 'cloth', '#ffffff'), 500); const fc = ['#f7d154', '#f28fb0', '#ffffff', '#b38cf0'];
  for (let i = 0; i < 500; i++) { const a = r() * 6.28, d = 1.5 + Math.sqrt(r()) * 12; M.compose(new THREE.Vector3(Math.cos(a) * d, .2 + r() * .08, Math.sin(a) * d), q.identity(), sc.setScalar(1)); fl.setMatrixAt(i, M); fl.setColorAt(i, new THREE.Color(fc[i % 4])); }
  G.add(fl);
  if (!o.noTrees) for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 9 + r() * 22; if (Math.sin(a) * d > 1.5 && Math.abs(Math.cos(a) * d + 1) < 10) continue; G.add(tree(look, r, Math.cos(a) * d, Math.sin(a) * d, .9 + r() * .9, r() < .4 ? 'pine' : 'round', ['#3f6b35', '#557f3c', '#2f5530'])); }
  // the old lantern post: the film's hero prop
  const post = new THREE.Group(); post.position.set(0, 0, -1.5);
  const pole = mesh(look, new THREE.CylinderGeometry(.05, .07, 2.1, segs(look, 10)), makeMat(look, 'metal', '#3a3a3e', { rough: .5 })); pole.position.y = 1.05; post.add(pole);
  const arm = mesh(look, new THREE.BoxGeometry(.5, .04, .04), makeMat(look, 'metal', '#3a3a3e')); arm.position.set(.22, 2.05, 0); post.add(arm);
  const cage = mesh(look, new THREE.CylinderGeometry(.11, .14, .3, 6, 1, true), makeMat(look, 'metal', '#2c2c30')); cage.position.set(.45, 1.85, 0); cage.material.side = THREE.DoubleSide; post.add(cage);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); glass.position.copy(cage.position); glass.position.y -= .1;
  const lid = mesh(look, new THREE.ConeGeometry(.17, .12, 6), makeMat(look, 'metal', '#2c2c30')); lid.position.set(.45, 2.04, 0); post.add(lid); post.add(glass);
  const pl = new THREE.PointLight('#ffb65c', 0, 7, 1.5); pl.position.copy(cage.position); post.add(pl);
  G.add(post); props.lantern = { group: post, glass, light: pl, at: new THREE.Vector3(.45, 1.85, -1.5) };
  // fireflies: points that rise once the light comes back (u driven by film time)
  const FN = 420, fp = new Float32Array(FN * 3), seeds = []; for (let i = 0; i < FN; i++) seeds.push([r() * 6.28, 1 + Math.sqrt(r()) * 13, r(), r() * 6.28]);
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const fmat = new THREE.PointsMaterial({ color: '#ffe68a', size: .15, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTex() });
  const flies = new THREE.Points(fgeo, fmat); flies.frustumCulled = false; G.add(flies);
  const update = (T, film) => {
    const glow = keys(film.glow || [[0, .15]], T), rise = keys(film.rise || [[0, 0]], T);
    glass.material.color.setRGB(1, .82, .48).multiplyScalar(.25 + glow * 1.6); pl.intensity = glow * 9;
    for (let i = 0; i < FN; i++) { const [a, d, h, w] = seeds[i]; const y = .3 + h * .6 + rise * (1 + h * 5) + Math.sin(T * 1.3 + w) * .15;
      fp[i * 3] = Math.cos(a + T * .05 * (h - .5)) * d + Math.sin(T * .7 + w) * .2; fp[i * 3 + 1] = y; fp[i * 3 + 2] = Math.sin(a + T * .05 * (h - .5)) * d; }
    fgeo.attributes.position.needsUpdate = true; fmat.opacity = clamp(rise * 3) * (.75 + .25 * Math.sin(T * 9));
    const night = clamp(keys(film.night || [[0, 0]], T)); sky.userData.u.stars.value = night;
    const su = sky.userData.u; su.top.value.set('#2b3a6b').lerp(new THREE.Color('#0b1330'), night); su.hor.value.set('#f2a65a').lerp(new THREE.Color('#5a4a7a'), night); su.sunCol.value.set('#ffcf8a').multiplyScalar(1 - night * .8);
    if (film._rig) { film._rig.sun.intensity = 2.2 * (1 - night * .75); film._rig.hemi.intensity = .55 * (1 - night * .5); }
    if (film._scene && film._scene.fog) film._scene.fog.color.set('#d99a6a').lerp(new THREE.Color('#3a3050'), night);
  };
  return { group: G, props, update, fog: { color: '#d99a6a', near: 14, far: 70 },
    light: { sky: '#8aa2d8', ground: '#6a4a3a', fill: .55, sun: '#ffb070', sunI: 2.2, sunDir: [-9, 4, -10], rim: '#ffcf9a', rimI: 1.6, rimDir: [-6, 3, -9], shadowExtent: 12 } };
}

let _dot; function dotTex() { if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (_dot = new THREE.CanvasTexture(c)); }

// ------------------------------------------------------------------ low-poly island with a lighthouse
function island(look, o) {
  const G = new THREE.Group(), r = rng(57), props = {};
  const sky = skyDome('#5f9fe0', '#ffe2b8', '#8fc8e8', [.8, .35, -1], '#fff1c4', .03); G.add(sky);
  const sea = new THREE.PlaneGeometry(220, 220, 70, 70); sea.rotateX(-Math.PI / 2); const seaM = makeMat(look, 'water', '#2f9fc4');
  const seaMesh = mesh(look, sea, seaM, { cast: false, outline: false }); G.add(seaMesh); const sp = sea.attributes.position, base = Float32Array.from(sp.array);
  // island: noisy cone
  const ig = new THREE.CylinderGeometry(6, 11, 3, 28, 6); const ip = ig.attributes.position;
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i), a = Math.atan2(z, x);
    const k = 1 + noise1(a * 3, 4) * .18 + noise1(a * 7, 5) * .06; ip.setXYZ(i, x * k, y + (y > 1.4 ? noise1(x * .6 + z * .4, 6) * .25 : 0), z * k); }
  ig.computeVertexNormals(); const isl = mesh(look, ig, makeMat(look, 'ground', '#7fb24c'), { outline: false }); isl.position.y = -1.2; G.add(isl);
  const beach = mesh(look, new THREE.CylinderGeometry(11.5, 13, .6, 28, 1), makeMat(look, 'ground', '#ead08f'), { outline: false }); beach.position.y = -.55; G.add(beach);
  // path stones from the jetty (front) up to the lighthouse (back)
  for (let i = 0; i < 14; i++) { const u = i / 13; const s = mesh(look, new THREE.CylinderGeometry(.35, .38, .08, 6), makeMat(look, 'stone', '#c9b99a'), { outline: false });
    s.position.set(Math.sin(u * 3) * 1.2 + .5, .32, lerp(7.5, -2.6, u)); s.rotation.y = r() * 3; G.add(s); }
  // jetty + boat
  const jetty = mesh(look, new THREE.BoxGeometry(1.2, .12, 5), makeMat(look, 'wood', '#a0714a')); jetty.position.set(.5, .05, 10.5); G.add(jetty);
  for (let i = 0; i < 4; i++) { const pst = mesh(look, new THREE.CylinderGeometry(.07, .07, 1.2, 6), makeMat(look, 'wood', '#7a5238')); pst.position.set(i % 2 ? 1.1 : -.1, -.4, 8.6 + (i >> 1) * 3.6); G.add(pst); }
  const boat = new THREE.Group(); const hull = mesh(look, new THREE.CylinderGeometry(.6, .35, .45, 8, 1, false, 0, Math.PI), makeMat(look, 'wood', '#d2553f'));
  hull.rotation.z = Math.PI / 2; hull.rotation.y = Math.PI / 2; hull.scale.set(1, 3.2, 1); boat.add(hull);
  const seat = mesh(look, new THREE.BoxGeometry(1, .06, .35), makeMat(look, 'wood', '#f2e2c4')); seat.position.y = .05; boat.add(seat);
  boat.position.set(2.2, 0, 11); G.add(boat); props.boat = { group: boat };
  // cottage
  const cot = new THREE.Group(); cot.position.set(-3.2, .3, 1.5); cot.rotation.y = .5;
  const walls = mesh(look, new THREE.BoxGeometry(2.2, 1.5, 1.8), makeMat(look, 'stone', '#f3ead8')); walls.position.y = .75; cot.add(walls);
  const roof = mesh(look, new THREE.ConeGeometry(1.75, 1.1, 4), makeMat(look, 'wood', '#c8553d')); roof.position.y = 2.05; roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 1); cot.add(roof);
  const door = mesh(look, new THREE.BoxGeometry(.45, .8, .05), makeMat(look, 'wood', '#6a4630')); door.position.set(0, .4, .92); cot.add(door);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.4, .35), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); win.position.set(.65, .9, .91); cot.add(win); props.window = win;
  G.add(cot);
  // lighthouse
  const lh = new THREE.Group(); lh.position.set(.8, .3, -4.2);
  for (let i = 0; i < 5; i++) { const seg = mesh(look, new THREE.CylinderGeometry(.85 - (i + 1) * .08, .85 - i * .08, 1, segs(look, 16)), makeMat(look, 'stone', i % 2 ? '#d64545' : '#f5f1e8')); seg.position.y = .5 + i; lh.add(seg); }
  const gal = mesh(look, new THREE.CylinderGeometry(.75, .75, .1, segs(look, 16)), makeMat(look, 'metal', '#333')); gal.position.y = 5.05; lh.add(gal);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .6, 12), new THREE.MeshBasicMaterial({ color: '#555' })); lamp.position.y = 5.4; lh.add(lamp);
  const cap = mesh(look, new THREE.ConeGeometry(.5, .55, segs(look, 16)), makeMat(look, 'metal', '#2b2b2b')); cap.position.y = 5.98; lh.add(cap);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 16, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.geometry.translate(0, -8, 0); beam.geometry.rotateZ(Math.PI / 2); const beamPivot = new THREE.Group(); beamPivot.position.y = 5.4; beamPivot.add(beam); lh.add(beamPivot);
  const lhl = new THREE.PointLight('#ffe9a8', 0, 30, 1.2); lhl.position.y = 5.4; lh.add(lhl);
  G.add(lh); props.lighthouse = { group: lh, lamp, beam, pivot: beamPivot, light: lhl, top: new THREE.Vector3(.8, 5.7, -4.2) };
  // palms, rocks, gulls
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 4 + r() * 5; if (Math.abs(Math.cos(a)) < .2 && Math.sin(a) > 0) continue;
    const pm = new THREE.Group(); pm.position.set(Math.cos(a) * d, .3, Math.sin(a) * d);
    for (let k = 0; k < 6; k++) { const s = mesh(look, new THREE.CylinderGeometry(.09, .11, .45, 6), makeMat(look, 'wood', '#9a7550')); s.position.set(k * .06, .22 + k * .42, 0); s.rotation.z = -.1; pm.add(s); }
    for (let k = 0; k < 6; k++) { const lf = mesh(look, new THREE.ConeGeometry(.22, 1.5, 4), makeMat(look, 'foliage', k % 2 ? '#3f9a4a' : '#56b55a')); lf.position.set(.36, 2.65, 0);
      lf.rotation.set(0, k * 1.05, 1.9); lf.geometry.translate(0, .75, 0); pm.add(lf); }
    G.add(pm); }
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 10 + r() * 4; const rk = mesh(look, new THREE.DodecahedronGeometry(.3 + r() * .7, 0), makeMat(look, 'stone', '#8a8f96'), { outline: false }); rk.position.set(Math.cos(a) * d, -.2, Math.sin(a) * d); rk.rotation.set(r(), r(), r()); G.add(rk); }
  for (let i = 0; i < 6; i++) G.add(tree(look, r, -6 + r() * 3, -3 + r() * 4, .7 + r() * .3, 'pine', ['#2f7d46', '#3d9152', '#2a6b3c']));
  const update = (T, film) => {
    for (let i = 0; i < sp.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; sp.array[i * 3 + 1] = Math.sin(x * .35 + T * 1.1) * .12 + Math.cos(z * .3 + T * .9) * .12 - .15; }
    sp.needsUpdate = true; sea.computeVertexNormals();
    const dusk = clamp(keys(film.dusk || [[0, 0]], T)), on = clamp(keys(film.beam || [[0, 0]], T));
    const U = sky.userData.u; U.top.value.set('#5f9fe0').lerp(new THREE.Color('#1d2357'), dusk); U.hor.value.set('#ffe2b8').lerp(new THREE.Color('#f08a5d'), dusk);
    U.bot.value.set('#8fc8e8').lerp(new THREE.Color('#2a3f6a'), dusk); U.stars.value = clamp(dusk * 1.6 - .6); U.sunDir.value.set(.8, .35 - dusk * .33, -1).normalize();
    seaM.color.set('#2f9fc4').lerp(new THREE.Color('#1c3d66'), dusk);
    beam.material.opacity = on * .22; lamp.material.color.set('#555').lerp(new THREE.Color('#fff2b3'), on); lhl.intensity = on * 40; beamPivot.rotation.y = T * 1.2;
    win.material.color.set('#c9b48a').lerp(new THREE.Color('#ffd27a'), dusk);
    if (film.boat) { const b = keys(film.boat, T); boat.position.set(b[0], Math.sin(T * 1.4) * .06 - .05, b[1]); boat.rotation.z = Math.sin(T * 1.1) * .05; }
    if (film._rig) { const L = film._rig; L.sun.color.set('#fff0d0').lerp(new THREE.Color('#ff9a62'), dusk); L.sun.intensity = 2.6 - dusk * 1.7; L.hemi.intensity = .7 - dusk * .35;
      L.sun.position.set(8, 9 - dusk * 6.5, 6); L.hemi.color.set('#bfd6ff').lerp(new THREE.Color('#6a74b8'), dusk); }
    if (film._scene && film._scene.fog) film._scene.fog.color.set('#cfe4f2').lerp(new THREE.Color('#5a5a8a'), dusk);
  };
  return { group: G, props, update, fog: { color: '#cfe4f2', near: 30, far: 140 },
    light: { sky: '#bfd6ff', ground: '#7a8a5a', fill: .7, sun: '#fff0d0', sunI: 2.6, sunDir: [8, 9, 6], shadowExtent: 16 } };
}

// ------------------------------------------------------------------ rooftops (cel-shaded)
function rooftops(look, o) {
  const G = new THREE.Group(), r = rng(91), props = {};
  const sky = skyDome('#2f7fe0', '#bfe6ff', '#9ac4e8', [-.4, .5, -1], '#fff7d6', .02); G.add(sky);
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#6d8fb3'; for (let y = 12; y < 256; y += 32) for (let x = 10; x < 128; x += 30) g.fillRect(x, y, 18, 20); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const bld = (x, z, w, d, h, color) => { const m = makeMat(look, 'stone', color); const t = winTex.clone(); t.needsUpdate = true; t.repeat.set(w / 2, h / 4); m.map = t;
    const b = mesh(look, new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2 - 12, z); G.add(b);
    const ledge = mesh(look, new THREE.BoxGeometry(w + .2, .25, d + .2), makeMat(look, 'stone', '#e9e3d6')); ledge.position.set(x, h - 12 + .12, z); G.add(ledge); return b; };
  // hero roofs: A (start, z 0..-10) and B (beyond a 2.2 m gap) at y=0
  bld(0, -4, 8, 14, 12, '#f2a15f'); bld(0, -16.4, 8, 8, 12, '#7fc1a7');
  const roofA = mesh(look, new THREE.BoxGeometry(8, .1, 14), makeMat(look, 'ground', '#9a9a9a'), { outline: false }); roofA.position.set(0, .0, -4); G.add(roofA);
  const roofB = mesh(look, new THREE.BoxGeometry(8, .1, 8), makeMat(look, 'ground', '#8c8c8c'), { outline: false }); roofB.position.set(0, .0, -16.4); G.add(roofB);
  for (const [x, z] of [[-3.2, 0], [3.2, -6], [-3, -18]]) { const tank = new THREE.Group(); tank.position.set(x, 0, z);
    const body = mesh(look, new THREE.CylinderGeometry(.8, .8, 1.4, segs(look, 16)), makeMat(look, 'wood', '#b5774a')); body.position.y = 1.6; tank.add(body);
    const top = mesh(look, new THREE.ConeGeometry(.9, .5, segs(look, 16)), makeMat(look, 'wood', '#6b4630')); top.position.y = 2.55; tank.add(top);
    for (let k = 0; k < 4; k++) { const l = mesh(look, new THREE.CylinderGeometry(.05, .05, 1, 6), makeMat(look, 'metal', '#444')); l.position.set(Math.cos(k * 1.57) * .6, .5, Math.sin(k * 1.57) * .6); tank.add(l); }
    G.add(tank); }
  for (const [x, z] of [[2.5, -1.5], [-2.6, -8], [2.4, -14.5]]) { const ac = mesh(look, new THREE.BoxGeometry(1, .7, .8), makeMat(look, 'metal', '#cfd6dc')); ac.position.set(x, .35, z); G.add(ac); }
  for (let side of [-1, 1]) for (const [z0, len] of [[-4, 14], [-16.4, 8]]) { const rail = mesh(look, new THREE.BoxGeometry(.06, .06, len), makeMat(look, 'metal', '#3b3b3b')); rail.position.set(side * 3.95, .9, z0); G.add(rail); }
  // city around
  const cols = ['#f6d0a1', '#c9d7f0', '#e88d7a', '#a9d18e', '#f3e7c9', '#9fb6d9', '#e6b8d1'];
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 14 + r() * 50; const x = Math.cos(a) * d, z = Math.sin(a) * d - 8; if (Math.abs(x) < 6 && z > -24 && z < 6) continue;
    bld(x, z, 4 + r() * 6, 4 + r() * 6, 6 + r() * 26, cols[i % cols.length]); }
  // puffy clouds
  for (let i = 0; i < 12; i++) { const c = new THREE.Group(); c.position.set(-60 + r() * 120, 18 + r() * 18, -60 - r() * 60);
    for (let k = 0; k < 6; k++) { const s = mesh(look, new THREE.IcosahedronGeometry(3 + r() * 3, 2), makeMat(look, 'cloth', '#ffffff'), { cast: false, outline: false }); s.position.set(k * 3 - 8 + r() * 2, r() * 2, r() * 3); c.add(s); }
    G.add(c); }
  // the runaway kite
  const kite = new THREE.Group(); const sail = mesh(look, new THREE.ConeGeometry(.55, .9, 4, 1), makeMat(look, 'cloth', '#ff4d6d')); sail.rotation.x = Math.PI / 2; sail.scale.set(1, 1, .12); kite.add(sail);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map(i => new THREE.Vector3(Math.sin(i) * .2, -i * .4, .3 * i))), 24, .015, 4), makeMat(look, 'cloth', '#ffd23f'));
  kite.add(tail); kite.scale.setScalar(1.6); G.add(kite); props.kite = { group: kite };
  // speed lines overlay (screen space, driven by film key "speed")
  const update = (T, film) => { if (film.kite) { const k = keys(film.kite, T); kite.position.set(k[0], k[1], k[2]); kite.rotation.z = Math.sin(T * 3) * .3; kite.rotation.y = Math.sin(T * 1.7) * .4; } };
  return { group: G, props, update, fog: { color: '#cfe8ff', near: 40, far: 160 },
    light: { sky: '#cfe6ff', ground: '#8a7a6a', fill: .9, sun: '#fff6e0', sunI: 2.4, sunDir: [-6, 10, 5], shadowExtent: 14, sunTarget: [0, 0, -8] } };
}

// ------------------------------------------------------------------ cosy kitchen (claymation)
function kitchen(look, o) {
  const G = new THREE.Group(), props = {}, r = rng(17);
  const floor = mesh(look, new THREE.BoxGeometry(8, .1, 6), makeMat(look, 'wood', '#a8774f'), { outline: false }); floor.position.y = -.05; G.add(floor);
  const wallM = makeMat(look, 'paper', '#e9d7a8'); const back = mesh(look, new THREE.BoxGeometry(8, 3.4, .1), wallM, { outline: false }); back.position.set(0, 1.7, -3); G.add(back);
  for (let i = 0; i < 14; i++) { const st = mesh(look, new THREE.BoxGeometry(.12, 3.4, .02), makeMat(look, 'paper', '#d9b98a'), { outline: false, cast: false }); st.position.set(-3.6 + i * .56, 1.7, -2.94); G.add(st); }
  const side = mesh(look, new THREE.BoxGeometry(.1, 3.4, 6), wallM, { outline: false }); side.position.set(-4, 1.7, 0); G.add(side);
  const winF = mesh(look, new THREE.BoxGeometry(.12, 1.3, 1.6), makeMat(look, 'wood', '#fdfdf6')); winF.position.set(-3.93, 1.9, -.6); G.add(winF);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ color: '#bfe3ff' })); pane.rotation.y = Math.PI / 2; pane.position.set(-3.86, 1.9, -.6); G.add(pane);
  // table
  const top = mesh(look, new THREE.CylinderGeometry(1.1, 1.1, .1, segs(look, 32)), makeMat(look, 'wood', '#c98b5a')); top.position.y = .78; G.add(top);
  const cloth = mesh(look, new THREE.CylinderGeometry(1.16, 1.28, .14, segs(look, 32), 1, true), makeMat(look, 'cloth', '#d94f4f')); cloth.position.y = .74; cloth.material.side = THREE.DoubleSide; G.add(cloth);
  const leg = mesh(look, new THREE.CylinderGeometry(.09, .14, .75, segs(look, 12)), makeMat(look, 'wood', '#8a5a36')); leg.position.y = .37; G.add(leg);
  // teapot
  const pot = new THREE.Group(); pot.position.set(.2, .83, -.1);
  const pb = mesh(look, new THREE.SphereGeometry(.17, segs(look, 24), segs(look, 16)), makeMat(look, 'plastic', '#3f86c9')); pb.scale.set(1, .85, 1); pb.position.y = .14; pot.add(pb);
  const spout = mesh(look, new THREE.CylinderGeometry(.025, .045, .2, 10), makeMat(look, 'plastic', '#3f86c9')); spout.position.set(.2, .18, 0); spout.rotation.z = -.9; pot.add(spout);
  const handle = mesh(look, new THREE.TorusGeometry(.08, .022, 8, 16), makeMat(look, 'plastic', '#3f86c9')); handle.position.set(-.18, .16, 0); pot.add(handle);
  const lid = mesh(look, new THREE.SphereGeometry(.09, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(look, 'plastic', '#f4d35e')); lid.position.y = .27; pot.add(lid);
  G.add(pot); props.teapot = { group: pot, lid };
  const cup = (x, z, c) => { const g = new THREE.Group(); g.position.set(x, .83, z);
    const b = mesh(look, new THREE.CylinderGeometry(.065, .05, .1, segs(look, 16)), makeMat(look, 'plastic', c)); b.position.y = .05; g.add(b);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(.058, 16), makeMat(look, 'water', '#8a4b1f')); tea.rotation.x = -Math.PI / 2; tea.position.y = .085; g.add(tea);
    const h = mesh(look, new THREE.TorusGeometry(.035, .01, 6, 12), makeMat(look, 'plastic', c)); h.position.set(.075, .05, 0); g.add(h);
    const plate = mesh(look, new THREE.CylinderGeometry(.1, .09, .015, segs(look, 20)), makeMat(look, 'plastic', '#fff6e8')); g.add(plate); G.add(g); return g; };
  props.cupA = { group: cup(-.45, .35, '#f6f1e7') }; props.cupB = { group: cup(.55, .45, '#f2b880') };
  // shelf with jars, hanging lamp, stove
  const shelf = mesh(look, new THREE.BoxGeometry(2.2, .08, .35), makeMat(look, 'wood', '#9a6a44')); shelf.position.set(1.4, 2.1, -2.8); G.add(shelf);
  ['#e8a23b', '#7bb662', '#d9534f', '#6f9fd8', '#f1d17a'].forEach((c, i) => { const j = mesh(look, new THREE.CylinderGeometry(.11, .11, .26 + r() * .1, segs(look, 14)), makeMat(look, 'glass', c)); j.position.set(.55 + i * .42, 2.27, -2.8); G.add(j); });
  const stove = mesh(look, new THREE.BoxGeometry(1.2, .95, .7), makeMat(look, 'metal', '#e8e1d0')); stove.position.set(2.8, .475, -2.5); G.add(stove);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1.2, 4), new THREE.MeshBasicMaterial({ color: '#222' })); cord.position.set(0, 2.8, 0); G.add(cord);
  const shade = mesh(look, new THREE.ConeGeometry(.32, .3, segs(look, 20), 1, true), makeMat(look, 'cloth', '#f5c242')); shade.position.set(0, 2.15, 0); shade.material.side = THREE.DoubleSide; G.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c8' })); bulb.position.set(0, 2.06, 0); G.add(bulb);
  const lampL = new THREE.PointLight('#ffd9a0', 6, 7, 1.6); lampL.position.set(0, 1.95, 0); lampL.castShadow = true; lampL.shadow.mapSize.set(1024, 1024); lampL.shadow.radius = 5; G.add(lampL);
  const chair = (x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; const s = mesh(look, new THREE.BoxGeometry(.5, .06, .5), makeMat(look, 'wood', '#b07a4d')); s.position.y = .46; c.add(s);
    const bk = mesh(look, new THREE.BoxGeometry(.5, .6, .06), makeMat(look, 'wood', '#b07a4d')); bk.position.set(0, .78, -.22); c.add(bk);
    for (const [lx, lz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const l = mesh(look, new THREE.CylinderGeometry(.025, .025, .46, 6), makeMat(look, 'wood', '#8a5a36')); l.position.set(lx, .23, lz); c.add(l); } G.add(c); return c; };
  chair(-1.45, .2, Math.PI / 2 - .2);
  // steam puffs (driven by film key "steam")
  const puffs = []; for (let i = 0; i < 10; i++) { const p = mesh(look, new THREE.SphereGeometry(.05, 10, 8), makeMat(look, 'cloth', '#ffffff'), { cast: false, outline: false }); p.material.transparent = true; G.add(p); puffs.push(p); }
  // tea stream from the spout tip down to cup A (film key "pour" 0..1)
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, 1, 8), makeMat(look, 'water', '#9a5a26')); stream.visible = false; G.add(stream);
  const tip = new THREE.Object3D(); tip.position.set(.29, .25, 0); spout.parent.add(tip);
  const update = (T, film) => { const s = clamp(keys(film.steam || [[0, 0]], T));
    if (film.pot) { const k = keys(film.pot.map(x => [x[0], x.slice(1)]), T); pot.position.set(k[0], k[1], k[2]); pot.rotation.set(0, k[4] || 0, k[3] || 0); }
    pot.updateMatrixWorld(true);
    const pr = clamp(keys(film.pour || [[0, 0]], T)); stream.visible = pr > .02;
    if (stream.visible) { const a = new THREE.Vector3(); tip.getWorldPosition(a); const cA = props.cupA.group, b = new THREE.Vector3(cA.position.x, .92, cA.position.z);
      const len = Math.max(.02, a.y - b.y) * pr; stream.scale.set(1, len, 1); stream.position.set(a.x, a.y - len / 2, a.z); }
    const sp = new THREE.Vector3(); pot.localToWorld(sp.set(.3, .3, 0));
    puffs.forEach((p, i) => { const ph = ((T * .5 + i / puffs.length) % 1); p.position.set(sp.x + Math.sin(ph * 6 + i) * .06 + ph * .15, sp.y + ph * .7, sp.z); p.scale.setScalar(.6 + ph * 2.2); p.material.opacity = s * (1 - ph) * .85; p.visible = s > .01; });
    if (film.lidPop) lid.position.y = .27 + clamp(keys(film.lidPop, T)) * .22; };
  return { group: G, props, update, fog: null, bg: '#3a2a22',
    light: { sky: '#fff1d6', ground: '#7a5a40', fill: .55, sun: '#cfe6ff', sunI: 1.5, sunDir: [-8, 4, -1], shadowExtent: 6, sunTarget: [0, .8, 0] } };
}

// ------------------------------------------------------------------ night desk with Poly Haven models (photoreal)
async function desk(look, o) {
  const G = new THREE.Group(), props = {}, base = '/lemo/core/assets/polyhaven/';
  const tl = new THREE.TextureLoader(); const tx = async (f, srgb) => { const t = await tl.loadAsync(base + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [dMap, nMap, rMap] = await Promise.all([tx('walnut_diff.jpg', true), tx('walnut_nor.jpg'), tx('walnut_rough.jpg')]);
  const deskM = new THREE.MeshPhysicalMaterial({ map: dMap, normalMap: nMap, roughnessMap: rMap, roughness: 1, clearcoat: .35, clearcoatRoughness: .25 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, .05, 1.2), deskM); top.position.y = -.025; top.receiveShadow = true; top.castShadow = true; G.add(top);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: .95 })); wall.position.set(0, 1.5, -2.6); wall.receiveShadow = true; G.add(wall);
  const flr = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: '#1b1714', roughness: .9 })); flr.rotation.x = -Math.PI / 2; flr.position.y = -.75; G.add(flr);
  // far window with city bokeh
  const r = rng(5); for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.03 + r() * .03, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(.08 + r() * .1, .7, .55 + r() * .3) }));
    b.position.set(-3 + r() * 6, .2 + r() * 2, -2.5); G.add(b); }
  const loader = new GLTFLoader(); const load = f => new Promise((res, rej) => loader.load(base + f, g => res(g.scene), undefined, rej));
  const [tea, lamp] = await Promise.all([load('tea_set_01/tea_set_01.gltf'), load('desk_lamp_arm_01/desk_lamp_arm_01.gltf')]);
  for (const s of [tea, lamp]) s.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material) m.material.envMapIntensity = 1; } });
  tea.position.set(.35, 0, -.1); tea.rotation.y = -.5; G.add(tea); props.tea = { group: tea };
  lamp.position.set(-.75, 0, -.3); lamp.rotation.y = .7; G.add(lamp); props.lamp = { group: lamp };
  const box = new THREE.Box3().setFromObject(lamp); const head = new THREE.Vector3(box.max.x - .05, box.max.y - .06, box.max.z - .12);
  const spot = new THREE.SpotLight('#ffcf8f', 0, 4, .75, .55, 1.5); spot.position.copy(head); spot.target.position.set(.1, 0, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.radius = 4; spot.shadow.bias = -.0002;
  G.add(spot); G.add(spot.target); props.lamp.spot = spot;
  const glowB = new THREE.Mesh(new THREE.SphereGeometry(.025, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe3b0' })); glowB.position.copy(head).add(new THREE.Vector3(0, -.03, 0)); G.add(glowB);
  // books + pencil
  [['#6b2d2d', .06], ['#2d4a6b', .05], ['#d9c9a3', .04]].forEach(([c, h], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.32, h, .22), new THREE.MeshStandardMaterial({ color: c, roughness: .8 }));
    b.position.set(-.35, .02 + i * .055 + h / 2 - .02, .3); b.rotation.y = .15 * i; b.castShadow = b.receiveShadow = true; G.add(b); });
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .19, 6), new THREE.MeshStandardMaterial({ color: '#e8b923', roughness: .5 })); pencil.rotation.set(0, .4, Math.PI / 2); pencil.position.set(.05, .006, .35); pencil.castShadow = true; G.add(pencil);
  const update = (T, film) => { const on = clamp(keys(film.lampOn || [[0, 0]], T)); spot.intensity = on * 7; glowB.material.color.set('#3a3026').lerp(new THREE.Color('#fff0cc'), on);
    if (film._rig) { film._rig.hemi.intensity = .05 + .1 * (1 - on); film._rig.sun.intensity = .35 + .2 * (1 - on); }
    if (film._scene) film._scene.environmentIntensity = .06 + .16 * on; };
  return { group: G, props, update, fog: null, bg: '#0c0a09',
    light: { sky: '#9fb4d8', ground: '#2a2018', fill: .08, sun: '#9fb8ff', sunI: .5, sunDir: [3, 4, 3], shadowExtent: 2, sunTarget: [0, 0, 0] } };
}

// ------------------------------------------------------------------ fairy-tale forest clearing with a small cottage (v2)
// Built on the meadow (terrain, grass, flowers, fireflies, dusk→night sky); the lantern post is removed and a deep wood,
// a storybook cottage with seven little windows, a stone path and red-cap mushrooms are added. film.fx: night, rise, windows.
function forest(look, o) {
  const M0 = meadow(look, o), G = M0.group, r = rng(77), props = {};
  M0.props.lantern.group.visible = false;
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 7 + r() * 26; const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > -2 && Math.abs(x) < 7) continue; if (Math.abs(x) < 3.2 && z > -9 && z < -2) continue;
    G.add(tree(look, r, x, z, 1.3 + r() * 1.3, r() < .55 ? 'pine' : 'round', ['#2b5530', '#3c6a38', '#24472a'])); }
  const cot = new THREE.Group(); cot.position.set(0, 0, -5.2);
  const walls = mesh(look, new THREE.BoxGeometry(3.4, 1.7, 2.4), makeMat(look, 'stone', '#e9dcc0')); walls.position.y = .85; cot.add(walls);
  for (let i = 0; i < 5; i++) { const b = mesh(look, new THREE.BoxGeometry(3.5, .12, .12), makeMat(look, 'wood', '#6b4a32')); b.position.set(0, .3 + i * .35, 1.22); cot.add(b); }
  const roof = mesh(look, new THREE.CylinderGeometry(.05, 2.05, 1.5, 4, 1), makeMat(look, 'wood', '#7a3f2a')); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, .95); roof.position.y = 2.45; cot.add(roof);
  const chim = mesh(look, new THREE.BoxGeometry(.35, .9, .35), makeMat(look, 'stone', '#8a7a6a')); chim.position.set(.9, 2.7, -.3); cot.add(chim);
  const door = mesh(look, new THREE.BoxGeometry(.6, 1.05, .06), makeMat(look, 'wood', '#5a3a26')); door.position.set(0, .53, 1.23); cot.add(door);
  const wins = []; const wm = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  for (let i = 0; i < 7; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), wm); const k = i < 3 ? i : i < 4 ? 3 : i;
    if (i < 3) w.position.set(-1.45 + i * .38, 1.1, 1.24); else if (i < 6) w.position.set(.65 + (i - 3) * .38, 1.1, 1.24); else w.position.set(0, 2.15, .9);
    cot.add(w); wins.push(w); }
  const wl = new THREE.PointLight('#ffb65c', 0, 8, 1.4); wl.position.set(0, 1.1, 2); cot.add(wl);
  G.add(cot); props.cottage = { group: cot, at: new THREE.Vector3(0, 1, -5.2) };
  for (let i = 0; i < 12; i++) { const u = i / 11; const s = mesh(look, new THREE.CylinderGeometry(.28, .3, .06, 7), makeMat(look, 'stone', '#b8aa90'), { outline: false });
    s.position.set(Math.sin(u * 4) * .5, .05, lerp(4, -3.9, u)); s.rotation.y = r() * 3; G.add(s); }
  for (let i = 0; i < 14; i++) { const m = new THREE.Group(); const a = r() * 6.28, d = 2.5 + r() * 5; m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 1); if (Math.abs(m.position.x) < 1) continue;
    const st = mesh(look, new THREE.CylinderGeometry(.04, .05, .18, 8), makeMat(look, 'cloth', '#f3ead8')); st.position.y = .09; m.add(st);
    const cp = mesh(look, new THREE.SphereGeometry(.11, segs(look, 14), segs(look, 8), 0, Math.PI * 2, 0, Math.PI * .5), makeMat(look, 'plastic', '#c8342c')); cp.position.y = .17; m.add(cp);
    m.scale.setScalar(.8 + r() * .9); G.add(m); }
  const update = (T, film) => { M0.update(T, { ...film, glow: [[0, 0]] }); const on = clamp(keys(film.windows || [[0, .6]], T));
    wm.color.setRGB(1, .82, .48).multiplyScalar(.3 + on * 1.4); wl.intensity = on * 6; };
  return { ...M0, group: G, props: { ...M0.props, ...props }, update, fog: { color: '#c98f6a', near: 12, far: 60 } };
}

// ------------------------------------------------------------------ bamboo plain at dawn (Vietnamese legend: Thánh Gióng)
function bambooStalk(look, h, r0, col, leafM) {
  const g = new THREE.Group(), n = Math.max(4, Math.round(h / .45));
  const st = mesh(look, new THREE.CylinderGeometry(r0 * .7, r0, h, segs(look, 8)), makeMat(look, 'wood', col), { outline: false }); st.position.y = h / 2; g.add(st);
  for (let i = 1; i < n; i++) { const k = mesh(look, new THREE.TorusGeometry(r0 * (1 - i / n * .3), r0 * .18, 4, segs(look, 10)), makeMat(look, 'wood', '#6f8a3a'), { outline: false, cast: false }); k.rotation.x = Math.PI / 2; k.position.y = i * h / n; g.add(k); }
  for (let i = 0; i < 9; i++) { const lf = mesh(look, new THREE.ConeGeometry(.06, .42, 4), leafM, { outline: false }); const a = i * 2.4, y = h * (.55 + (i / 9) * .45);
    lf.position.set(Math.cos(a) * .16, y, Math.sin(a) * .16); lf.rotation.set(Math.sin(a) * 1.2, 0, Math.cos(a) * 1.2 + .4); g.add(lf); }
  return g;
}
function bambooClump(look, r, n, h, leafM) { const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const b = bambooStalk(look, h * (.75 + r() * .4), .045 + r() * .02, r() < .5 ? '#8fae4a' : '#a7b85a', leafM); const a = r() * 6.28, d = r() * .35;
    b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); b.rotation.set((r() - .5) * .18, r() * 6, (r() - .5) * .18); g.add(b); }
  return g; }
function bamboo(look, o) {
  const M0 = meadow(look, { ...o, noTrees: true }), G = M0.group, r = rng(91), props = {};
  M0.props.lantern.group.visible = false;
  const leafM = makeMat(look, 'foliage', '#5f8f3a');
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 9 + r() * 34; const x = Math.cos(a) * d + 10, z = Math.sin(a) * d;
    if (z > -6 && z < 11 && x > -22 && x < 34) continue;
    const c = bambooClump(look, r, 5 + Math.floor(r() * 6), 4 + r() * 3, leafM); c.position.set(x, 0, z); G.add(c); }
  // Núi Sóc: distant mountain range
  const mm = makeMat(look, 'stone', '#6f7f8a');
  for (let i = 0; i < 9; i++) { const m = mesh(look, new THREE.ConeGeometry(14 + r() * 10, 22 + r() * 16, segs(look, 9)), mm, { outline: false, cast: false });
    m.position.set(-60 + i * 16 + r() * 6, 6, -85 - r() * 20); m.rotation.y = r() * 3; G.add(m); }
  // the uprooted bamboo clump Gióng swings (attach target)
  const club = bambooClump(look, rng(5), 5, 3.2, leafM); const roots = mesh(look, new THREE.SphereGeometry(.28, segs(look, 10), segs(look, 8)), makeMat(look, 'ground', '#5a4030'));
  roots.scale.set(1, .6, 1); club.add(roots); club.position.set(0, -60, 0); G.add(club); props.bamboo = { group: club };
  const update = (T, film) => { M0.update(T, { ...film, glow: [[0, 0]] }); };
  return { ...M0, group: G, props: { ...M0.props, ...props }, update, fog: { color: '#e0a878', near: 22, far: 150 },
    light: { ...M0.light, sun: '#ffc080', sunI: 2.6, sunDir: [10, 5, -14], shadowExtent: 24 } };
}

export const SETS = { meadow, island, rooftops, kitchen, desk, forest, bamboo, historical_court:makeCourtSet };
export async function buildSet(name, look, o = {}) { if (!SETS[name]) throw new Error('unknown set ' + name); return await SETS[name](look, o); }
