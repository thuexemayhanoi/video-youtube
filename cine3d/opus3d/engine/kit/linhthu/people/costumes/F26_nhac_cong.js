// F26 · Nhạc công: Áo thụng sáng, đàn tỳ bà đeo lưng, khăn thư sinh trắng
import { phuc, xam } from '../bo.js'; import { treo, tyBa, vienGau } from './phukien.js'; import '../hair/mu_phu.js';
const them = c => { tyBa(c); vienGau(c, .15, .84); treo(c, 'ngoc', -1, .5); };
export const asset = phuc('F26', 'Nhạc công', { do: 'hannam', mu: 'lt_thusinh', mat: 'traixoan', c: { ao: xam(.84), lot: xam(.15), dai: xam(.15), muL: .8 }, them });
