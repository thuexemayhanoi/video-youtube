// Ported from cine3d-opus3d @ bfde1b048ee81c57ff95ad6377adb84b4f2aa3a0. Original geometry retained.
// opus3d — tiện ích chung (deterministic: không Date.now, không Math.random không seed)
export {clamp,lerp} from './util.js';
import {clamp,lerp} from './util.js';

// value noise 3D, kết quả 0..1, liên tục theo vị trí (dùng cho nắn đất sét, địa hình, rung tay máy)
const h3 = (x, y, z) => { let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
           L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}
export const fbm3 = (x, y, z, o = 3) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * noise3(x * f, y * f, z * f); a *= .5; f *= 2.03; } return s / (1 - Math.pow(.5, o)); };
// nhiễu mượt 1D quanh 0 (rung tay máy, lắc lư)
export const wob = (t, seed = 0) => noise3(t, seed * 13.1, 0) * 2 - 1;
// khóa thời gian theo nhịp stop-motion (12 hình/giây = "on twos" ở 24 fps)
export const stepT = (t, fps) => fps > 0 ? Math.floor(t * fps + 1e-6) / fps : t;
// pha 0..1 trong [a,b], có easing
export const phase = (t, a, b, e = x => x) => e(clamp((t - a) / (b - a)));
// trộn mảng số
export const mixArr = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
// keyframe đơn giản: [[t, v], ...] tuyến tính + easing smoothstep giữa các khóa
export function keys(k, ease = x => x * x * (3 - 2 * x)) {
  return t => {
    if (t <= k[0][0]) return k[0][1]; const n = k.length; if (t >= k[n - 1][0]) return k[n - 1][1];
    let i = 0; while (t > k[i + 1][0]) i++;
    const u = ease((t - k[i][0]) / (k[i + 1][0] - k[i][0])), a = k[i][1], b = k[i + 1][1];
    return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * u) : a + (b - a) * u;
  };
}
