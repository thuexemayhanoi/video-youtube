// F29 · Ông lão: Áo dài xám rộng, râu tóc bạc, lưng còng, khăn vấn
import { phuc, xam } from '../bo.js'; import { treo } from './phukien.js'; import '../hair/G09_khan_van.js';
const them = c => { treo(c, 'holo', 1, .9); };
export const asset = phuc('F29', 'Ông lão', { do: 'hannam', mu: 'lt_khanvan', rau: 'raudai', dang: 'cong', mat: 'nhan', c: { ao: xam(.42), lot: xam(.8), dai: xam(.2), toc: xam(.9), rau: xam(.95), muL: .25 }, them });
