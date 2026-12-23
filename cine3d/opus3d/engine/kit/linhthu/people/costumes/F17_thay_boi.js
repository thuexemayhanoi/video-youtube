// F17 · Thầy bói: Áo dài vá, khăn thư sinh cũ, mai rùa, túi quẻ, thẻ tre
import { phuc, xam } from '../bo.js'; import { tui, treo } from './phukien.js'; import '../hair/mu_phu.js';
const them = c => { tui(c, .7, 1); treo(c, 'mairua', -1, .9); treo(c, 'thetre', -1, .35); };
export const asset = phuc('F17', 'Thầy bói', { do: 'hannam', mu: 'lt_thusinh', rau: 'chom', dang: 'gay', mat: 'nhan', c: { ao: xam(.4) + '/va/' + xam(.62) + '/2', lot: xam(.75), dai: xam(.12), muL: .3 }, them });
