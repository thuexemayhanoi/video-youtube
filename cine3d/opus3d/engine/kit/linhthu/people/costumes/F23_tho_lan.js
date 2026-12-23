// F23 · Thợ lặn: Đóng khố, mình trần, cuộn dây thừng, dao, băng trán
import { phuc, DO, xam } from '../bo.js'; import { quai, dao, treo } from './phukien.js'; import '../hair/mu_phu.js';
DO.lt_lan = c => { c.torso(null); c.sleeves('tran'); c.kho(c.fb('kho', xam(.85))); c.legs(null); c.feet('dat'); };
const them = c => { treo(c, 'day', 1, 1.2); dao(c, -1); quai(c, .7, -1, .009, 1.1); };
export const asset = phuc('F23', 'Thợ lặn', { do: 'lt_lan', mu: 'lt_bang', toc: 'bui', dang: 'lucluong', mat: 'thuong', c: { kho: xam(.12), muL: .1 }, them });
