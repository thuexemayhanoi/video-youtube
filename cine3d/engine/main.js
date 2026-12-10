// Cine3D film page. Loads films/<id>/film.json, builds look + set + cast once, then exposes the Lemo-Opuscar page contract:
//   window.READY (bool), window.DUR (s), window.FPS, window.render(t) (draws the frame at film time t), window.EV (sound events),
//   window.TEXTS (spoken lines for captions/VO). tools/render.mjs drives it headless; open index.html?film=... to scrub in a browser.
import * as THREE from 'three';
import { LOOKS, setupRenderer, lightRig } from './looks.js';
import { buildSet } from './sets.js';
import { makeCharacter, pose, EXPR, exprMix } from './rig.js';
import { makePost } from './post.js';
import { shotAt, evalShot, applyCam } from './cams.js';
import { keys, clamp, noise1, ease } from './util.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080);
const FILM = Q.get('film') || 'films/stylized/film.json';
const base = FILM.replace(/[^/]*$/, '');
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const angLerp = (a, b, u) => { let d = ((b - a) % TAU + TAU * 1.5) % TAU - TAU / 2; return a + d * u; };

async function main() {
  const F = await (await fetch(FILM)).json();
  const look = { ...LOOKS[F.look] }; if (F.lookOverride) Object.assign(look, F.lookOverride);
  const fps = F.fps || 30, DUR = F.dur;
  // optional voice timings written by tools/audio.py (vo.json: [{i, who, start, end}]) so mouths flap on the real takes
  let vo = null; try { const r = await fetch(base + 'build/vo.json'); if (r.ok) vo = await r.json(); } catch (e) {}
  const lines = (F.lines || []).map((l, i) => { const v = vo && vo.find(x => x.i === i);
    return { ...l, i, start: v ? v.start : l.t, end: v ? v.end : l.t + Math.max(1, l.text.split(/\s+/).length / 2.6) }; });

  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.getElementById('stage').appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const scene = new THREE.Scene(); setupRenderer(renderer, scene, look);
  const camera = new THREE.PerspectiveCamera(35, W / H, .05, 600); scene.add(camera);

  const set = await buildSet(F.set, look, F.setOptions || {}); scene.add(set.group);
  if (set.fog) scene.fog = new THREE.Fog(set.fog.color, set.fog.near, set.fog.far);
  if (set.bg) scene.background = new THREE.Color(set.bg);
  const rig = lightRig(scene, look, { ...set.light, ...(F.light || {}) });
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
    if (chars[id].userData.kind !== 'kid') continue; let last = 0;
    for (let i = 1; i < rows.length; i++) { const r = rows[i]; if (r.sp < .3) { last = r.dist; continue; }
      const stride = r.sp > 2.2 ? 1.1 : .62; if (r.dist - last >= stride) { last = r.dist; EV.push({ t: i / fps, name: F.stepSound || 'step', who: id, gain: r.sp > 2.2 ? .5 : .3 }); } }
  }
  EV.sort((a, b) => a.t - b.t);

  // ---- attachments (props carried by characters): remember home transforms
  const attach = (F.attach || []).map(a => { const g = set.props[a.prop].group; return { ...a, g, home: { parent: g.parent, pos: g.position.clone(), rot: g.rotation.clone(), scale: g.scale.clone() } }; });

  const { comp, sp, grade } = makePost(renderer, scene, camera, W, H, look);
  const gu = grade.uniforms, G0 = look.post.grade;
  const titleEl = document.getElementById('title');

  function render(t) {
    const T = look.fps ? Math.floor(t * look.fps + 1e-6) / look.fps : t, frame = Math.round(t * fps);
    set.update && set.update(T, fx);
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
        expr: exprMix(prevName, exName, eu), exprName: exName, talk, look: lk ? { yaw: lk[0] * D2R, pitch: lk[1] * D2R } : null, seed: id.length * 7 + id.charCodeAt(0) });
      if (ch.userData.J.lamp && B.lamp) ch.userData.J.lamp.intensity = keys(B.lamp, T);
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
    comp.render();
    // title cards (DOM overlay, captured by the screenshot)
    const tc = (F.titles || []).find(x => t >= x.t0 && t < x.t1);
    if (tc) { const o = Math.min(clamp((t - tc.t0) / .6), clamp((tc.t1 - t) / .6)); titleEl.style.opacity = o; titleEl.className = 'title ' + (tc.pos || 'center');
      if (titleEl.dataset.k !== tc.text) { titleEl.dataset.k = tc.text; titleEl.innerHTML = `<div class="t">${tc.text}</div>${tc.sub ? `<div class="s">${tc.sub}</div>` : ''}`; } }
    else titleEl.style.opacity = 0;
  }

  // warm-up: compile every material once so frame 0 doesn't carry shader compile time
  render(0); renderer.compile(scene, camera);
  Object.assign(window, { _post: { comp, sp, grade }, _chars: chars, _cam: camera, render, DUR, FPS: fps, EV, TEXTS: lines.map(l => ({ i: l.i, who: l.who, t: l.start, end: l.end, text: l.text, voice: l.voice })), FILMDATA: F, READY: true });
  if (!navigator.webdriver && !Q.has('static')) { // interactive preview: play in real time
    const t0 = performance.now(); const loop = () => { const t = ((performance.now() - t0) / 1000) % DUR; render(+(Q.get('t') ?? t)); if (!Q.has('t')) requestAnimationFrame(loop); }; loop();
  }
}
main().catch(e => { window.ERROR = String(e && e.stack || e); console.error(e); });
