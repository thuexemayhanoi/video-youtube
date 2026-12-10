// Small deterministic helpers: every frame is a pure function of t (render(t) can be called in any order, on any worker).
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export const ease = { linear: u => clamp(u), smooth, inout: u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
  out: u => 1 - Math.pow(1 - clamp(u), 3), in: u => Math.pow(clamp(u), 3) };
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57), hash(i + 1 + seed * 57), u) * 2 - 1; }
export const fbm = (x, seed = 0) => noise1(x, seed) * .6 + noise1(x * 2.1, seed + 1) * .3 + noise1(x * 4.3, seed + 2) * .1;
export const v3 = (THREE, a) => new THREE.Vector3(a[0], a[1], a[2]);
export const col = (THREE, c) => new THREE.Color(c);
// piecewise keyframes [[t, value], ...] (value number or array), eased
export function keys(k, t, e = smooth) {
  if (t <= k[0][0]) return k[0][1]; if (t >= k[k.length - 1][0]) return k[k.length - 1][1];
  for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) {
    const u = e((t - k[i][0]) / (k[i + 1][0] - k[i][0])), a = k[i][1], b = k[i + 1][1];
    return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], u)) : lerp(a, b, u);
  }
}
