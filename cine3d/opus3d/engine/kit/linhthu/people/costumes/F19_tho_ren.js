// F19 · Thợ rèn: Tay trần, tạp dề da cháy sém, băng trán, bao tay da
import { phuc, DO, mat, xam } from '../bo.js'; import { riu, yemTho } from './phukien.js'; import '../hair/mu_phu.js';
DO.lt_ren = c => { c.torso(null); c.legs(c.fb('quan', xam(.3)), { r: 1.3, len: .76 }); c.sleeves('tran'); c.bang(mat(c.S, .15, { det: 'hide' })); c.sash(mat(c.S, .1, { det: 'hide' }), { w: .055, khoa: 1 }); c.feet('ung', xam(.12)); };
const them = c => { yemTho(c, .16); riu(c, -1); };
export const asset = phuc('F19', 'Thợ rèn', { do: 'lt_ren', mu: 'lt_bang', toc: 'bui', rau: 'rauxoe', dang: 'lucluong', mat: 'vuong', c: { quan: xam(.3), muL: .9 }, them });
