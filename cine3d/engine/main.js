// Cine3D film page. Loads films/<id>/film.json, builds look + set + cast once, then exposes the Lemo-Opuscar page contract:
//   window.READY (bool), window.DUR (s), window.FPS, window.render(t) (draws the frame at film time t), window.EV (sound events),
//   window.TEXTS (spoken lines for captions/VO). tools/render.mjs drives it headless; open index.html?film=... to scrub in a browser.
import * as THREE from 'three';
import { LOOKS, setupRenderer, lightRig } from './looks.js';
import { buildSet } from './sets.js';
import { makeCharacter, pose, EXPR, exprMix } from './rig.js';
import {validateMouth,mouthAt} from './mouth-curves.js';
import { makePost } from './post.js';
import { profileOf } from './profiles.js';
import { makePostX } from './postx.js';
import { shotAt, evalShot, applyCam } from './cams.js';
import { keys, clamp, noise1, ease } from './util.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080);
const FILM = Q.get('film') || 'films/stylized/film.json';
// V2: ?profile=FAST|BALANCED|HIGH|CINEMATIC (default HIGH = v1), ?fps=24 (override film fps), ?hold=1 (reuse repeated steps)
const PROF = profileOf(Q.get('profile'));
const base = FILM.replace(/[^/]*$/, '');
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const angLerp = (a, b, u) => { let d = ((b - a) % TAU + TAU * 1.5) % TAU - TAU / 2; return a + d * u; };

const V = (x, y, z) => [x, y, z];
// Cinematic looks ported from cine3d/opus3d/engine/looks.js (OPUSCAR 98 #45 #60 #21 #80 + Lemo ink-wash), tuned for outdoor sets.
const CINE = {
  rembrandt: { tone: 'ACES', exposure: 1.0, env: .015, sky: '#2a160a', fog: ['#2a160a', 10, 34],
    light: { sun: 0xffb060, sunI: 2.4, sunDir: V(7, 4, 2), fill: .12, sky: 0x3a2414, ground: 0x120a05, rim: 0xffb060, rimI: .5 },
    post: { stylize: 'oil', oilR: 5, oilStep: 1.9, dof: 1, taps: 28, bloom: [.18, .45, 1.1], grade: { sat: .84, contrast: .26, warm: .55, vignette: .72, lift: [.006, .003, 0], tint: [1.02, .98, .9] } } },
  gongbi: { tone: 'none', exposure: 1.0, env: 0, shadows: false, sky: '#d9c49a', fog: ['#d8c49a', 9, 30], step: 0,
    light: { sun: 0xffffff, sunI: .55, sunDir: V(3, 10, 6), fill: 1.55, sky: 0xfff6e6, ground: 0xd8c8a8, rim: 0xffffff, rimI: 0 },
    post: { stylize: 'silk', dof: .15, taps: 16, bloom: [0, 0, 1], grade: { sat: .9, contrast: .02, warm: .12, vignette: 0, lift: [.02, .015, .005] } } },
  hamlet: { tone: 'ACES', exposure: 1.05, env: .35, sky: '#f0f0ec', fog: ['#b4b5b1', 4, 22],
    light: { sun: 0xf2f4f6, sunI: 2.1, sunDir: V(10, 5.5, 1.5), fill: .7, sky: 0xd8dce0, ground: 0x4a4844, rim: 0xffffff, rimI: .9 },
    post: { stylize: 'bwkey', dof: .35, taps: 20, bloom: [.32, .5, .85], grade: { sat: 1, contrast: .32, warm: 0, vignette: .45, lift: [0, 0, 0] } } },
  deakins: { tone: 'Neutral', exposure: 1.0, env: .18, sky: '#e0aa6a', fog: ['#8a6a50', 6, 40],
    light: { sun: 0xffa860, sunI: 5.2, sunDir: V(10, .45, 3.2), fill: .32, sky: 0x8a98a8, ground: 0x3a2a20, rim: 0xffb070, rimI: .6 },
    post: { stylize: 'none', dof: 1, taps: 28, bloom: [.22, .5, .95], grade: { sat: .74, contrast: .16, warm: .32, vignette: .38, lift: [.006, .004, 0] } } },
  inkwash: { tone: 'none', exposure: 1.0, env: 0, shadows: false, sky: '#ffffff', fog: ['#ffffff', 7, 22], step: 12,
    light: { sun: 0xffffff, sunI: .9, sunDir: V(4, 9, 7), fill: 1.25, sky: 0xffffff, ground: 0xc8c8c8, rim: 0xffffff, rimI: 0 },
    post: { stylize: 'ink', dof: 0, taps: 8, bloom: [0, 0, 1], mist: [3.2, 12], grade: { sat: 1, contrast: .05, warm: 0, vignette: 0, lift: [0, 0, 0] } } },
};

async function main() {
  const F = await (await fetch(FILM)).json();
  const look = { ...LOOKS[F.look] }; if (F.lookOverride) Object.assign(look, F.lookOverride);
  const fps = +Q.get('fps') || F.fps || 30, DUR = F.dur;
  // optional voice timings written by tools/audio.py (vo.json: [{i, who, start, end}]) so mouths flap on the real takes
  let vo = null; try { const r = await fetch(base + 'build/vo.json'); if (r.ok) vo = await r.json(); } catch (e) {}
  let MOUTH=null;
  if(F.measuredMouth===true){const r=await fetch(base+'build/mouth.json');if(!r.ok)throw Error('measuredMouth requires build/mouth.json');MOUTH=validateMouth(await r.json(),DUR,F.cast||{});}
  const lines = (F.lines || []).map((l, i) => { const v = vo && vo.find(x => x.i === i);
    return { ...l, i, start: v ? v.start : l.t, end: v ? v.end : l.t + Math.max(1, l.text.split(/\s+/).length / 2.6) }; });

  const stage=document.getElementById('stage');stage.style.width=W+'px';stage.style.height=H+'px';
  if(H>W)document.body.classList.add('vertical');
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;stage.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const scene = new THREE.Scene(); setupRenderer(renderer, scene, look);
  const camera = new THREE.PerspectiveCamera(35, W / H, .05, 600); scene.add(camera);

  const set = await buildSet(F.set, look, F.setOptions || {}); scene.add(set.group);
  if (set.fog) scene.fog = new THREE.Fog(set.fog.color, set.fog.near, set.fog.far);
  if (set.bg) scene.background = new THREE.Color(set.bg);
  const CL = F.cine ? CINE[F.cine] : null;   // optional OPUSCAR cinematic look (stylize pass from postx.js) on top of the base look
  if (CL && CL.step) look.fps = CL.step;
  if (PROF.shadowScale !== 1) look.shadow = { ...look.shadow, size: Math.min(8192, Math.round(look.shadow.size * PROF.shadowScale)) };
  const rig = lightRig(scene, look, { ...set.light, ...(CL ? CL.light : {}), ...(F.light || {}) });
  if (CL) {
    renderer.toneMapping = { ACES: THREE.ACESFilmicToneMapping, Neutral: THREE.NeutralToneMapping, none: THREE.NoToneMapping }[CL.tone];
    renderer.toneMappingExposure = CL.exposure; scene.environmentIntensity = CL.env;
    if (CL.shadows === false) renderer.shadowMap.enabled = false;
    if (CL.sky) scene.background = new THREE.Color(CL.sky);
    if (CL.fog) scene.fog = new THREE.Fog(CL.fog[0], CL.fog[1], CL.fog[2]);
  }
  const fx = { ...(F.fx || {}), _rig: rig, _scene: scene };

  // ---- cast: rigs + per-frame blocking table (position, heading, distance walked, speed)
  const chars = {}, table = {}, N = Math.ceil(DUR * fps) + 2;
  for (const [id, spec] of Object.entries(F.cast || {})) {
    const ch = makeCharacter(look, { id, ...spec }); chars[id] = ch; scene.add(ch);
    const B = (F.blocking || {})[id] || {}, path = B.path || [[0, 0, 0, 0]];
    const P = t => { const k = keys(path.map(p => [p[0], [p[1], p[2], p[3]]]), t, ease[B.ease || 'smooth']); return k; };
    const rows = []; let dist = 0, ry = (B.face ? keys(B.face, 0) : (B.ry ?? 0)) * D2R, prev = P(0);
    for (let i = 0; i < N; i++) {
      const t = i / fps, p = P(t), dx = p[0] - prev[0], dz = p[2] - prev[2], step = Math.hypot(dx, dz), sp = step * fps;
      dist += step;
      let target = ry; if (sp > .12) target = Math.atan2(dx, dz); else if (B.face) target = keys(B.face, t) * D2R;
      ry = angLerp(ry, target, i === 0 ? 1 : clamp(10 / fps)); rows.push({ p, ry, dist, sp }); prev = p;
    }
    table[id] = rows;
  }
  const charState = (id, t) => table[id][clamp(Math.round(t * fps), 0, table[id].length - 1)];
  const ctx = { chars, charState };

  // ---- sound events: authored sfx + automatic footsteps from the blocking table
  const EV = (F.sfx || []).map(e => ({ ...e }));
  for (const [id, rows] of Object.entries(table)) {
    if (!['kid','adult'].includes(chars[id].userData.kind)) continue; let last = 0;
    for (let i = 1; i < rows.length; i++) { const r = rows[i]; if (r.sp < .3) { last = r.dist; continue; }
      const stride = r.sp > 2.2 ? 1.1 : .62; if (r.dist - last >= stride) { last = r.dist; EV.push({ t: i / fps, name: F.stepSound || 'step', who: id, gain: r.sp > 2.2 ? .5 : .3 }); } }
  }
  EV.sort((a, b) => a.t - b.t);

  // ---- attachments (props carried by characters): remember home transforms
  const attach = (F.attach || []).map(a => { const g = set.props[a.prop].group; return { ...a, g, home: { parent: g.parent, pos: g.position.clone(), rot: g.rotation.clone(), scale: g.scale.clone() } }; });

  const HOLD = Q.get('hold') === '1' && !!look.fps && !CL;   // only stepped looks repeat pictures; the CINE stylize path is not held
  const { comp, sp, grade, setFresh } = makePost(renderer, scene, camera, W, H, look, PROF, HOLD);
  let lastT = null, held = 0;
  const gu = grade.uniforms, G0 = look.post.grade;
  const PX = CL ? makePostX(renderer, scene, camera, W, H, CL.post) : null;
  if (PX) for (const id of (F.cineKey || [])) chars[id] && chars[id].traverse(o => o.layers.enable(2));
  const titleEl = document.getElementById('title');

  function render(t, dry = false) {   // dry: update the scene state only (V2 fingerprints), draw nothing
    const T = look.fps ? Math.floor(t * look.fps + 1e-6) / look.fps : t, frame = Math.round(t * fps);
    if (HOLD && !dry) { const fresh = T !== lastT; setFresh(fresh); if (!fresh) held++; lastT = T; }
    set.update && set.update(T, fx);
    if (CL && CL.fog && scene.fog) scene.fog.color.set(CL.fog[0]);
    for (const [id, ch] of Object.entries(chars)) {
      const B = (F.blocking || {})[id] || {}, st = charState(id, T);
      const hidden = (B.hide || []).some(([a, b]) => T >= a && T < b); ch.visible = !hidden; if (hidden) continue;
      ch.position.set(st.p[0], st.p[1], st.p[2]); ch.rotation.y = st.ry;
      if (look.boil) { const f = Math.floor(T * (look.fps || 12)); ch.position.x += noise1(f * 1.7, 3) * look.boil; ch.position.z += noise1(f * 1.3, 5) * look.boil; ch.rotation.y += noise1(f * 2.1, 7) * look.boil * 4; }
      // act at T (+ previous act for expression blending)
      let act = null, prevAct = null; for (const a of (B.acts || [])) { if (T >= a[0] && T < a[1]) act = a; else if (a[1] <= T) prevAct = a; }
      const moving = st.sp > .12, action = act && act[2] !== 'auto' ? act[2] : moving ? (st.sp > 2.2 ? 'run' : 'walk') : (B.idle || 'idle');
      const exName = act && act[3] ? act[3] : B.expr || 'neutral', prevName = prevAct && prevAct[3] ? prevAct[3] : B.expr || 'neutral';
      const eu = act ? clamp((T - act[0]) / .3) : 1;
      const lk = B.look ? keys(B.look.map(x => [x[0], [x[1], x[2]]]), T) : null;
      const talk = lines.some(l => l.who === id && T >= l.start && T < l.end) ? 1 : 0;
      pose(ch, { T, t: T, action, dist: st.dist, u: act ? clamp((T - act[0]) / Math.max(.01, act[1] - act[0])) : 0, height: act && act[4] && act[4].height,
        expr: exprMix(prevName, exName, eu), exprName: exName, talk, mouth:mouthAt(MOUTH,id,T), look: lk ? { yaw: lk[0] * D2R, pitch: lk[1] * D2R } : null, seed: id.length * 7 + id.charCodeAt(0) });
      if (ch.userData.J.lamp && B.lamp) ch.userData.J.lamp.intensity = keys(B.lamp, T);
    }
    for (const [id, ch] of Object.entries(chars)) {   // riders sit on their mount's saddle pivot
      const B = (F.blocking || {})[id] || {}; if (!B.ride || !ch.visible || !chars[B.ride]) continue;
      const h = chars[B.ride]; h.updateMatrixWorld(true); const sd = h.userData.J.saddle, v = new THREE.Vector3(), q = new THREE.Quaternion();
      sd.getWorldPosition(v); sd.getWorldQuaternion(q); ch.quaternion.copy(q);
      ch.position.copy(v).add(new THREE.Vector3(0, -(ch.userData.J.hipsY || .55) * ch.scale.y + (B.rideY || 0), B.rideZ || 0).applyQuaternion(q));
    }
    for (const a of attach) {
      const on = T >= a.t0 && T < (a.t1 ?? 1e9);
      if (on) { const [cid, joint] = a.to.split('.'), j = chars[cid].userData.J[joint];
        if (a.g.parent !== j) j.add(a.g); a.g.position.set(...(a.off || [0, 0, 0])); a.g.rotation.set(...(a.rot || [0, 0, 0]).map(x => x * D2R)); a.g.scale.setScalar(a.scale ?? 1); }
      else if (a.g.parent !== a.home.parent) { a.home.parent.add(a.g); a.g.position.copy(a.home.pos); a.g.rotation.copy(a.home.rot); a.g.scale.copy(a.home.scale); }
    }
    const shot = shotAt(F.shots, T), c = evalShot(shot, T, ctx); applyCam(camera, c);
    sp.focus = c.focusDist; if (shot.aper != null) sp.aper = shot.aper; else sp.aper = look.post.dof.aper;
    const k = F.grade || {};
    gu.fade.value = k.fade ? clamp(keys(k.fade, t)) : 0; gu.speed.value = k.speed ? clamp(keys(k.speed, t)) : (shot.speed || 0);
    gu.flash.value = k.flash ? clamp(keys(k.flash, t)) : 0; gu.seed.value = frame % 97;
    gu.letterbox.value = k.letterbox ? keys(k.letterbox, t) : G0.letterbox; gu.warm.value = k.warm ? keys(k.warm, t) : G0.warm;
    if (dry) {}
    else if (PX) { PX.st.focus = sp.focus; PX.st.aper = sp.aper * .25; PX.st.maxCoc = look.post.dof.max; PX.grade.fade.value = 1 - gu.fade.value; PX.render(T); }
    else comp.render();
    // title cards (DOM overlay, captured by the screenshot)
    const tc = (F.titles || []).find(x => t >= x.t0 && t < x.t1);
    if (tc) { const o = Math.min(clamp((t - tc.t0) / .6), clamp((tc.t1 - t) / .6)); titleEl.style.opacity = o; titleEl.className = 'title ' + (tc.pos || 'center');
      if (titleEl.dataset.k !== tc.text) { titleEl.dataset.k = tc.text; titleEl.innerHTML = `<div class="t">${tc.text}</div>${tc.sub ? `<div class="s">${tc.sub}</div>` : ''}`; } }
    else titleEl.style.opacity = 0;
  }

  // V2 QA: projected head boxes (x0,y0,x1,y1 in 0..1 of the frame, y down) of the visible characters for the current camera
  const _box = new THREE.Box3(), _bb = new THREE.Box3(), _v = new THREE.Vector3();
  // the head as a viewer sees it: solid visible meshes under the head joint, without the antenna/halo/lamp subtree and
  // without transparent glow shells (they made pip's box twice as tall as its head)
  const headBox = h => { _box.makeEmpty();
    h.traverse(o => { if (!o.isMesh || !o.visible || (o.material && o.material.transparent)) return;
      for (let p = o; p && p !== h; p = p.parent) if (p.name === 'antenna' || !p.visible) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _box.union(_bb); });
    return _box; };
  function heads() {
    const out = {}; camera.updateMatrixWorld();
    for (const [id, ch] of Object.entries(chars)) {
      const h = ch.userData.J && ch.userData.J.head; if (!ch.visible || !h) continue;
      ch.updateMatrixWorld(true); headBox(h); if (_box.isEmpty()) continue;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, behind = false;
      for (let i = 0; i < 8; i++) { _v.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z).project(camera);
        if (_v.z > 1) behind = true; const x = (_v.x + 1) / 2, y = (1 - _v.y) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (!behind) out[id] = [x0, y0, x1, y1].map(v => +v.toFixed(4));
    }
    return out;
  }

  // V2 change detection: a 32-bit FNV-1a hash of everything a frame's picture depends on after render(t, true): every visible
  // object's world matrix, light and material parameters (incl. numeric shader uniforms), morph weights, camera projection,
  // lens focus, grade uniforms, fog/background and the title overlay. Same hash for every frame of a chunk + same static key
  // (engine, look, set, cast, profile) => the chunk's pictures are unchanged and its cached parts are reused.
  const _f = new Float32Array(1), _u = new Uint32Array(_f.buffer);
  function stateSig() {
    let h = 2166136261 >>> 0; const mix = x => { _f[0] = +x || 0; h = Math.imul(h ^ _u[0], 16777619) >>> 0; };
    const arr = a => { for (let i = 0; i < a.length; i++) mix(a[i]); };
    const val = v => { if (v == null) return; if (typeof v === 'number' || typeof v === 'boolean') mix(v); else if (v.isTexture) return;
      else if (v.isColor) { mix(v.r); mix(v.g); mix(v.b); } else if (v.elements) arr(v.elements); else if (v.isVector2 || v.isVector3 || v.isVector4) arr(v.toArray());
      else if (Array.isArray(v)) v.forEach(val); };
    const seen = new Set();
    scene.updateMatrixWorld(true);
    scene.traverse(o => { mix(o.visible ? 1 : 0); if (!o.visible) return; arr(o.matrixWorld.elements);
      if (o.isLight) { mix(o.intensity); val(o.color); }
      if (o.morphTargetInfluences) arr(o.morphTargetInfluences);
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) { if (seen.has(m)) continue; seen.add(m); mix(m.opacity); mix(m.visible ? 1 : 0); val(m.color); val(m.emissive); mix(m.emissiveIntensity ?? 0);
        if (m.uniforms) for (const k of Object.keys(m.uniforms).sort()) val(m.uniforms[k].value); } });
    arr(camera.projectionMatrix.elements); arr(camera.matrixWorld.elements); mix(sp.focus); mix(sp.aper);
    for (const k of Object.keys(gu).sort()) val(gu[k].value);
    if (scene.fog) val(scene.fog.color); if (scene.background && scene.background.isColor) val(scene.background);
    const tx = titleEl.style.opacity + '|' + (+titleEl.style.opacity > 0 ? titleEl.innerHTML : ''); for (let i = 0; i < tx.length; i++) mix(tx.charCodeAt(i));
    return h;
  }

  // warm-up: compile every material once so frame 0 doesn't carry shader compile time
  render(0); renderer.compile(scene, camera);
  if (HOLD) { lastT = null; held = 0; }   // the warm-up frame must not count as a stored step
  Object.assign(window, { _post: { comp, sp, grade }, _chars: chars, _cam: camera, render, heads, stateSig, PROFILE: PROF.id, HOLDING: HOLD, heldFrames: () => held, DUR, FPS: fps, EV, TEXTS: lines.map(l => ({ i: l.i, who: l.who, t: l.start, end: l.end, text: l.text, voice: l.voice })), FILMDATA: F, READY: true });
  if (!navigator.webdriver && !Q.has('static')) { // interactive preview: play in real time
    const t0 = performance.now(); const loop = () => { const t = ((performance.now() - t0) / 1000) % DUR; render(+(Q.get('t') ?? t)); if (!Q.has('t')) requestAnimationFrame(loop); }; loop();
  }
}
main().catch(e => { window.ERROR = String(e && e.stack || e); console.error(e); });
