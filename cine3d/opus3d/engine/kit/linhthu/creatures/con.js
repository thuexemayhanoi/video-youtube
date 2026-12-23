// Vỏ chung cho linh thú D, E: thông số lắp (lap) + động tác → tài sản. asset.tao(S, ghi đè) dùng trong phim.
import { lap } from '../core/lap.js';
export { ss } from '../core/rig.js';
export const con = (id, ten, sp, o = {}) => { const tao = (S, x = {}) => { const a = typeof sp === 'function' ? sp(S, x) : { ...sp, ...x }; return a.root ? a : lap(S, a); }; const A = { id, ten, tao, build(S) { const h = A.tao(S); return { root: h.root, one: h, pose: (a, t, v) => h.pose(a, t, v), anims: h.actions.slice(-4), ...o }; } }; return A; };
