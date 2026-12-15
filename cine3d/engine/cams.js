// Camera language for Cine3D shots. A shot is data, so the same move can be reused in any film / set / look.
//   { t0, t1, type: 'move'|'orbit'|'follow'|'static', ease, fov | fov:[a,b], focus: 'juno' | [x,y,z] | metres, shake, roll }
//   move   : from [x,y,z] → to [x,y,z], aim [x,y,z] → aim2 [x,y,z] (dolly / crane / truck / push-in)
//   orbit  : center [x,y,z], r | r:[a,b], h | h:[a,b], a0 → a1 (degrees)          (arc / reveal)
//   follow : who 'juno', off [x,y,z] (in the character's frame or world with world:true), aimOff [x,y,z], lag (s)
//   static : from, aim
import * as THREE from 'three';
import { expandOceanShot } from './ocean-cams.js';
import { ease as E, lerp, noise1, clamp } from './util.js';

const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const L2 = (a, u) => Array.isArray(a) && Array.isArray(a[0]) ? null : Array.isArray(a) && a.length === 2 && typeof a[0] === 'number' ? lerp(a[0], a[1], u) : a;
const sv = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export function shotAt(shots, T) {
  let s = shots[0]; for (const x of shots) if (T >= x.t0) s = x; return s;
}

// returns { pos: Vector3, aim: Vector3, fov, focusDist, roll }
export function evalShot(shot, T, ctx) {
  shot = expandOceanShot(shot);
  const d = Math.max(1e-3, shot.t1 - shot.t0), u = (E[shot.ease || 'inout'] || E.inout)((T - shot.t0) / d);
  let p, a;
  const type = shot.type || (shot.center ? 'orbit' : shot.who ? 'follow' : 'move');
  if (type === 'orbit') {
    const c = shot.center, r = L2(shot.r ?? 6, u), h = L2(shot.h ?? 2, u), ang = lerp(shot.a0 ?? 0, shot.a1 ?? 30, u) * Math.PI / 180;
    p = [c[0] + Math.sin(ang) * r, c[1] + h, c[2] + Math.cos(ang) * r]; a = shot.aim ? sv(shot.aim, shot.aim2 || shot.aim, u) : c;
  } else if (type === 'follow') {
    const lag = shot.lag ?? .25, ch = ctx.chars[shot.who], st = ctx.charState(shot.who, Math.max(0, T - lag)), st0 = ctx.charState(shot.who, T);
    const off = shot.off2 ? sv(shot.off, shot.off2, u) : (shot.off || [0, 1.6, 4]);
    let o = V(off); if (!shot.world) o.applyAxisAngle(new THREE.Vector3(0, 1, 0), st.ry);
    p = [st.p[0] + o.x, st.p[1] + o.y, st.p[2] + o.z];
    const ao = shot.aimOff || [0, 1, 0]; a = [st0.p[0] + ao[0], st0.p[1] + ao[1], st0.p[2] + ao[2]];
    void ch;
  } else {
    p = shot.to ? sv(shot.from, shot.to, u) : shot.from; a = shot.aim2 ? sv(shot.aim, shot.aim2, u) : shot.aim;
  }
  const pos = V(p), aim = V(a);
  if (shot.shake) { const k = shot.shake; pos.x += noise1(T * 1.3, 11) * k; pos.y += noise1(T * 1.1, 12) * k * .7; aim.x += noise1(T * .9, 13) * k * .6; aim.y += noise1(T * 1.2, 14) * k * .5; }
  const fov = Array.isArray(shot.fov) ? lerp(shot.fov[0], shot.fov[1], u) : (shot.fov ?? 35);
  let focusDist;
  const f = shot.focus;
  if (typeof f === 'number') focusDist = f;
  else if (typeof f === 'string' && ctx.chars[f]) { const st = ctx.charState(f, T); focusDist = pos.distanceTo(V([st.p[0], st.p[1] + ctx.chars[f].userData.height * .85, st.p[2]])); }
  else if (Array.isArray(f)) focusDist = pos.distanceTo(V(f));
  else focusDist = pos.distanceTo(aim);
  return { pos, aim, fov, focusDist: Math.max(.05, focusDist), roll: (shot.roll || 0) * Math.PI / 180 };
}

export function applyCam(camera, c) {
  camera.position.copy(c.pos); camera.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); camera.lookAt(c.aim);
  if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
}
export { clamp };
