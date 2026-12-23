// F10 · Vua: Long bào vân mây, rồng cuộn trước ngực, đai ngọc, miện mười hai chuỗi
import { phuc, mat, xam } from '../bo.js'; import { treo, boTu, vienGau } from './phukien.js'; import '../hair/G06_mu_mien_vua.js';
const them = c => { boTu(c, 'rong', .2, .1); vienGau(c, .95, .84); c.vien(mat(c.S, .92, { metal: .5, rough: .3 })); treo(c, 'ngoc', 1, .5); treo(c, 'ngoc', -1, .5); };
export const asset = phuc('F10', 'Vua', { do: 'hannam', mu: 'lt_mien', rau: 'dai', mat: 'vuong', c: { ao: xam(.13) + '/may/' + xam(.5) + '/2', lot: xam(.95), dai: xam(.9) }, them });
