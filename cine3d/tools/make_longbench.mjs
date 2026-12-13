#!/usr/bin/env node
// Long benchmark film for Cine3D V2: an ORIGINAL, wordless multi-scene 3D film made procedurally from the public bench cast
// (juno the kid, pip the robot) and a bench set — no script, no dialogue, no third-party content. Deterministic per seed.
//   node tools/make_longbench.mjs --look stylized --min 10 [--seed 7] [--set meadow] --out bench/build/long.json
// Scenes of 18-34 s: the pair walk to a new spot (follow/tracking shots), then act (wave, point, think, cheer, jump, laugh,
// scan, spin…) with matching expressions, covered by a wide establishing orbit, singles (close orbits at head height) and
// two-shots; a slow push-in or a handheld shot now and then. Same characters, set and light in every scene (continuity),
// cut on action, cadence varied so the edit does not feel formulaic. Used to measure a 8-15 min render end to end.
import fs from 'node:fs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const look = opt('look', 'stylized'), MIN = +opt('min', 10), seed = +opt('seed', 7);
const SET = opt('set', { stylized: 'meadow', lowpoly: 'island', celshaded: 'rooftops', claymation: 'kitchen', photoreal: 'meadow' }[look] || 'meadow');
let s = seed >>> 0; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
const pick = a => a[Math.floor(rnd() * a.length)], rr = (a, b) => a + rnd() * (b - a), r2 = x => Math.round(x * 100) / 100;
const KID = [['wave', 'happy'], ['point', 'curious'], ['think', 'curious'], ['cheer', 'joy'], ['jump', 'joy'], ['laugh', 'joy'], ['surprised', 'surprised'],
  ['crouch', 'curious'], ['reach', 'determined'], ['holdup', 'happy']];
const BOT = [['wave', 'happy'], ['nod', 'happy'], ['scan', 'curious'], ['spin', 'joy'], ['tilt', 'curious'], ['bounce', 'joy'], ['wobble', 'surprised'],
  ['shake', 'neutral'], ['holdup', 'happy']];
const R = look === 'claymation' ? 1.6 : 2.6;   // stay inside the set's clear area (kitchen is small)
const OBST = { meadow: [[0, -1.5]] };            // fixed props a character must not stand behind (x, z)
// Orbit shots must not look through a fixed prop (the lantern post) or have it right in front of the lens: try the planned
// angle, then swing the camera around the subject in 25-degree steps (no random draws, so the timing of the film is unchanged).
const camAt = (sh, a) => { const r = Array.isArray(sh.r) ? Math.min(...sh.r) : sh.r, q = a * Math.PI / 180;
  return [sh.center[0] + Math.sin(q) * r, sh.center[2] + Math.cos(q) * r]; };
const segDist = ([px, pz], [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-9;
  const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)); return Math.hypot(ax + u * dx - px, az + u * dz - pz); };
function blocked(sh, targets) {
  return [sh.a0, sh.a1].some(a => { const c = camAt(sh, a);
    return (OBST[SET] || []).some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 1.2 || targets.some(t => segDist(o, c, [t[0], t[2]]) < .45)); });
}
function unblock(sh, targets) {
  for (const s of [0, 25, -25, 50, -50, 75, -75, 100, -100]) {
    const t = { ...sh, a0: r2(sh.a0 + s), a1: r2(sh.a1 + s) };
    if (!blocked(t, targets)) { sh.a0 = t.a0; sh.a1 = t.a1; return; }
  }
}
const DUR = Math.round(MIN * 60);
const F = { id: `longbench-${look}-${MIN}m`, title: 'longbench', look, set: SET, fps: 30, dur: DUR,
  cast: { juno: { kind: 'kid', top: '#f2b632', bottom: '#2f4c7a', hair: '#3a2418', hairStyle: 'bob', scarf: '#c9443a', backpack: '#5a7d4a' },
    pip: { kind: 'bot', body: '#e9edf0', trim: '#ff8a3d', glow: '#7ff3ff', lamp: '#ffc864', light: true } },
  blocking: { juno: { path: [], acts: [] }, pip: { path: [], acts: [] } }, shots: [], fx: { glow: [[0, .6]] }, music: { cue: look, gain: -18 } };
let t = 0, jp = [-.7, 0, -.5], pp = [.45, 1.05, -1.05], sc = 0;
const J = F.blocking.juno, P = F.blocking.pip;
J.path.push([0, ...jp]); P.path.push([0, ...pp]);
while (t < DUR - 1) {
  const len = Math.min(DUR - t, Math.round(rr(18, 34))); if (len < 8) { F.dur = t; break; }
  const walk = Math.min(len * .4, rr(5, 9)), t1 = t + walk, tE = t + len;
  // walk to a new spot (pip floats beside juno)
  let nj, np, tries = 0;   // a new spot ≥ 1.5 m away, both characters ≥ 1.3 m from the set's fixed props (meadow lantern post)
  do {
    const ang = rr(0, Math.PI * 2), rad = rr(.4, R), side = rnd() < .5 ? 1 : -1; nj = [r2(Math.cos(ang) * rad), 0, r2(Math.sin(ang) * rad)];
    np = [r2(nj[0] + side * .95), 1.05, r2(nj[2] + rr(-.4, .4))];
  } while (++tries < 60 && (Math.hypot(nj[0] - jp[0], nj[2] - jp[2]) < Math.min(1.5, R * .8)   // a real walk (footsteps, follow shot)
    || (OBST[SET] || []).some(([x, z]) => Math.hypot(nj[0] - x, nj[2] - z) < 1.3 || Math.hypot(np[0] - x, np[2] - z) < 1.3)));
  J.path.push([r2(t + .6), ...jp], [r2(t1), ...nj]); P.path.push([r2(t + .9), ...pp], [r2(t1 + .4), ...np]);
  J.acts.push([r2(t), r2(t1), 'auto', pick(['happy', 'curious', 'determined'])]); P.acts.push([r2(t), r2(t1 + .4), 'auto', 'happy']);
  // act: 2-3 beats alternating who leads
  let a = t1; const beats = 2 + (rnd() < .5 ? 1 : 0);
  for (let b = 0; b < beats; b++) {
    const e = b === beats - 1 ? tE : r2(a + (tE - a) / (beats - b) * rr(.8, 1.2)), [ka, ke] = pick(KID), [ba, be] = pick(BOT);
    J.acts.push([r2(a), r2(e), (b + sc) % 2 ? 'auto' : ka, ke]); P.acts.push([r2(a + .4), r2(e), (b + sc) % 2 ? ba : 'auto', be]); a = e;
  }
  // coverage. Orbit camera = center + (sin a, h, cos a)·r, aimed at the center. Angles are taken from the line between the two
  // characters so a single never shoots through the other character, and two-shots see both side by side; aim heights are
  // the faces (kid 1.3 m tall → face ~1.1 m; pip floats at ~1.05 m, 0.9 m tall → face ~1.5 m), so heads stay in frame
  // (checked with studio/qa/visual_qa.py head_crop on the rendered heads.jsonl).
  const deg = (x, z) => Math.atan2(x, z) * 180 / Math.PI;
  const toJ = deg(nj[0] - np[0], nj[2] - np[2]), toP = deg(np[0] - nj[0], np[2] - nj[2]), side2 = toJ + 90 * (rnd() < .5 ? 1 : -1);
  const cj = [nj[0], 1.1, nj[2]], cp = [np[0], np[1] + .45, np[2]], mid = [r2((nj[0] + np[0]) / 2), 1.2, r2((nj[2] + np[2]) / 2)];
  const mix = (a, b, w) => { const ra = a * Math.PI / 180, rb = b * Math.PI / 180; return r2(Math.atan2((1 - w) * Math.sin(ra) + w * Math.sin(rb), (1 - w) * Math.cos(ra) + w * Math.cos(rb)) * 180 / Math.PI); };
  const fJ = mix(side2, toP, .2), fP = mix(side2, toJ, .2);   // juno/pip face the front, turned a little toward each other
  // singles: camera swung to the OUTSIDE of the character (away from the partner), 3/4 view; the partner then stands behind,
  // inside the frame, instead of a cut-off head at the frame edge in the foreground
  const sJ = mix(side2, toJ, .3), sP = mix(side2, toP, .3);
  (J.face ||= []).push([r2(t1 + .2), fJ], [r2(tE), fJ]); (P.face ||= []).push([r2(t1 + .5), fP], [r2(tE), fP]);
  const shots = [];
  shots.push({ t0: t, t1: r2(t + walk * .55), type: 'orbit', center: [mid[0], 1.0, mid[2]], r: r2(rr(5, 7)), h: r2(rr(1.2, 2.0)), a0: r2(side2 + rr(-40, 0)), a1: r2(side2 + rr(0, 30)), fov: 36, focus: 'juno' });
  unblock(shots[0], [mid]);
  shots.push({ t0: r2(t + walk * .55), t1: r2(t1 + .5), type: 'follow', who: 'juno', off: [r2(rr(-.6, .6)), 1.5, r2(rr(4, 5))], aimOff: [0, 1.1, 0], fov: 36, focus: 'juno', lag: .3 });
  let u = r2(t1 + .5);
  while (u < tE - 1.5) {
    const d = Math.min(tE - u, rr(3.2, 6.5)), k = pick(['cuJ', 'cuP', 'two', 'two', 'push', 'hand']);
    const sh = k === 'cuJ' ? { type: 'orbit', center: cj, r: r2(rr(1.9, 2.4)), h: .1, a0: r2(sJ + rr(-12, 12)), fov: 30, focus: 'juno' }
      : k === 'cuP' ? { type: 'orbit', center: cp, r: r2(rr(2.1, 2.6)), h: 0, a0: r2(sP + rr(-12, 12)), fov: 30, focus: 'pip' }
      : k === 'push' ? { type: 'orbit', center: mid, r: [r2(rr(4.4, 5)), r2(rr(3.2, 3.6))], h: .5, a0: r2(side2 + rr(-25, 25)), fov: 34, focus: 'juno' }
      : { type: 'orbit', center: mid, r: r2(rr(3.4, 4.2)), h: r2(rr(.3, .8)), a0: r2(side2 + rr(-25, 25)), fov: 34, focus: pick(['juno', 'pip']), ...(k === 'hand' ? { shake: .04 } : {}) };
    sh.a1 = r2(sh.a0 + rr(-8, 8)); unblock(sh, k === 'cuJ' ? [cj] : k === 'cuP' ? [cp] : [cj, cp]);
    shots.push({ t0: u, t1: r2(u + d), ...sh }); u = r2(u + d);
  }
  shots[shots.length - 1].t1 = tE; F.shots.push(...shots);
  jp = nj; pp = np; t = tE; sc++;
}
F.dur = Math.round(t); F.shots = F.shots.filter(x => x.t0 < F.dur); F.shots[F.shots.length - 1].t1 = F.dur;
fs.writeFileSync(opt('out', `bench/build/${F.id}.json`), JSON.stringify(F));
console.log(JSON.stringify({ id: F.id, dur: F.dur, scenes: sc, shots: F.shots.length, set: SET }));
