// Ngữ pháp máy quay dùng lại: danh sách shot (t0,t1) → máy quay tại t. Các chuyển động chuẩn: dolly/push, orbit, crane,
// track theo đối tượng, rung tay máy, kéo nét. Ranh giới shot nên rơi đúng khung hình (t*fps nguyên) để cắt render song song.
import { clamp, lerp, eio, ss, wob } from '../util.js';

export const V = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
export const dolly = (from, to, u, e = eio) => V(from, to, e(u));
export function orbit(center, radius, az0, az1, h0, h1, u, e = eio) {
  const k = e(u), az = lerp(az0, az1, k), r = Array.isArray(radius) ? lerp(radius[0], radius[1], k) : radius;
  return [center[0] + Math.sin(az) * r, center[1] + lerp(h0, h1, k), center[2] + Math.cos(az) * r];
}
export const shake = (t, amp = .02, seed = 1, f = 1.3) => [wob(t * f, seed) * amp, wob(t * f, seed + 7) * amp * .7, wob(t * f, seed + 13) * amp * .3];
export const addV = (a, b) => a.map((x, i) => x + (b[i] ?? 0));

export function pickShot(shots, t) {
  let s = shots[0]; for (const x of shots) if (t >= x.t0) s = x;
  const u = clamp((t - s.t0) / (s.t1 - s.t0));
  return { shot: s, u, lt: t - s.t0 };
}
// kiểm tra ranh giới shot khớp khung hình (dùng trong tools/shards)
export function frameAligned(shots, fps) { return shots.every(s => Math.abs(s.t0 * fps - Math.round(s.t0 * fps)) < 1e-6 && Math.abs(s.t1 * fps - Math.round(s.t1 * fps)) < 1e-6); }
