// F02 · Ngư phủ áo tơi: Áo tơi lá ba tầng, nón, giỏ cá, quần xắn
import { phuc, xam } from '../bo.js'; import { treo } from './phukien.js'; import '../hair/G08_non_la.js';
const them = c => { c.toi(); treo(c, 'giocua', 1, 1.1); };
export const asset = phuc('F02', 'Ngư phủ áo tơi', { do: 'aonau', mu: 'lt_nonrong', rau: 'dai', mat: 'nhan', c: { ao: xam(.36), quan: xam(.28), lot: xam(.6), toc: xam(.75), rau: xam(.85) }, them });
