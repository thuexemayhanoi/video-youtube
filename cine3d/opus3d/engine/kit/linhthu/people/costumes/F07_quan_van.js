// F07 · Quan văn: Áo thụng tối bổ tử hạc, đai ngọc, mũ cánh chuồn
import { phuc, xam } from '../bo.js'; import { treo, boTu, vienGau } from './phukien.js'; import '../hair/G05_mu_canh_chuon.js';
const them = c => { boTu(c, 'hac'); vienGau(c, .8, .84); treo(c, 'ngoc', 1, .8); };
export const asset = phuc('F07', 'Quan văn', { do: 'hannam', mu: 'lt_canhchuon', rau: 'dai', mat: 'dai', c: { ao: xam(.2) + '/may/' + xam(.34) + '/2', lot: xam(.9), dai: xam(.1) }, them });
