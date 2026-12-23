// F14 · Đạo sĩ: Đạo bào trắng viền đen, bát quái sau lưng, mão gỗ, râu dài
import { phuc, THREE, mat, xam } from '../bo.js'; import { treo, boTu, vienGau } from './phukien.js'; import '../hair/G10_mu_dao_si.js';
const them = c => { boTu(c, 'batquai', .22, .1); vienGau(c, .1, .84, .264); c.sash(mat(c.S, .1, { det: 'cloth', side: THREE.DoubleSide }), { w: .05, tails: 2, len: .5 }); treo(c, 'holo', -1, 1); };
export const asset = phuc('F14', 'Đạo sĩ', { do: 'hannam', mu: 'lt_daosi', toc: 'bui', rau: 'raudai', dang: 'gay', mat: 'dai', c: { ao: xam(.86), lot: xam(.1), dai: xam(.1), rau: xam(.3) }, them });
