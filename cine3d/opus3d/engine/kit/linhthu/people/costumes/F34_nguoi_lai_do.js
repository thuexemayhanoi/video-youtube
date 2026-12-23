// F34 · Người lái đò: Mình trần khoác khăn, quần xắn, nón rộng
import { phuc, DO, xam } from '../bo.js'; import { khanCo } from './phukien.js'; import '../hair/G08_non_la.js';
DO.lt_do = c => { const m = c.fb('ao', xam(.62)); c.torso(null); c.vest(m, .08, .9); c.legs(c.fb('quan', xam(.35)), { r: 1.35, len: .5, xan: 1 }); c.sleeves('tran'); c.sash(c.fb('dai', xam(.15)), { w: .06, tails: 1, len: .22 }); c.feet('dat'); };
const them = c => { khanCo(c, .95); };
export const asset = phuc('F34', 'Người lái đò', { do: 'lt_do', mu: 'lt_nonrong', rau: 'chom', dang: 'gay', mat: 'nhan', c: { quan: xam(.35), ao: xam(.62), toc: xam(.5), rau: xam(.7) }, them });
