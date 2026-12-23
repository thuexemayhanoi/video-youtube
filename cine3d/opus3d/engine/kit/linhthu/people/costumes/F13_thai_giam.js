// F13 · Thái giám: Áo thụng xám cổ tròn, mũ chụp, thắt lưng thẻ bài
import { phuc, mat, xam } from '../bo.js'; import { treo, vienGau } from './phukien.js'; import '../hair/mu_phu.js';
const them = c => { c.codung(mat(c.S, .75, { det: 'cloth' })); treo(c, 'ngoc', 1, .6); vienGau(c, .7, .84); };
export const asset = phuc('F13', 'Thái giám', { do: 'aothung', mu: 'lt_chup', mat: 'tron', c: { ao: xam(.36), lot: xam(.75), dai: xam(.85) }, them });
