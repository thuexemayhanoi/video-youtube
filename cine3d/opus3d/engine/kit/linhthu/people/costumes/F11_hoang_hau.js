// F11 · Hoàng hậu: Áo khoác dài thêu, khăn vai ngọc, mũ phượng
import { phuc, DO, mat, fab, xam } from '../bo.js'; import { treo } from './phukien.js';
DO.lt_hau = c => { const n = c.fb('ngoai', xam(.2)); c.torso(c.fb('ao', xam(.92))); c.skirt(c.fb('vay', xam(.8)), { r1: .27, len: .875, folds: 13, dep: .045 }); c.vest(n, .75); if (!c.seated) c.skirt(n, { r1: .33, len: .87, folds: 9, dep: .05, open: 1.1 }); c.sleeves('hannu', n, c.fb('vien', xam(.95))); c.cheo(c.fb('vien', xam(.95)), n, .6); c.capengan(fab(c.S, xam(.12), 'may', xam(.85), [3, 1])); c.sash(c.fb('dai', xam(.9)), { w: .06, tails: 2, len: .55 }); c.feet('hai', xam(.9)); };
const them = c => { c.vien(mat(c.S, .95, { rough: .2 })); treo(c, 'ngoc', 1, .3); };
export const asset = phuc('F11', 'Hoàng hậu', { fem: 1, do: 'lt_hau', mu: 'phuongquan', toc: 'buigay', mat: 'traixoan', c: { ao: xam(.92), vay: xam(.8), ngoai: xam(.2) + '/hoa/' + xam(.7) + '/2', vien: xam(.95) }, them });
