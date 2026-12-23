// F01 · Nông dân: Áo ngắn vá, quần xắn gối, nón lá, khăn quàng cổ
import { phuc, xam } from '../bo.js'; import { khanCo } from './phukien.js'; import '../hair/G08_non_la.js';
const them = c => { khanCo(c, .9); };
export const asset = phuc('F01', 'Nông dân', { do: 'aonau', mu: 'lt_nonrong', mat: 'thuong', c: { ao: xam(.5) + '/va/' + xam(.75) + '/2', quan: xam(.34), lot: xam(.8), dai: xam(.15) }, them });
