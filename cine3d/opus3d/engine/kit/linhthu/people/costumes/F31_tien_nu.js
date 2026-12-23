// F31 · Tiên nữ: Xiêm y trắng nhiều lớp, dải lụa bay, tóc vòng tiên
import { phuc, THREE, mat, xam } from '../bo.js'; import { vienGau } from './phukien.js'; import '../hair/G15_mu_tien_nu.js';
const them = c => { c.khanbay(mat(c.S, .98, { side: THREE.DoubleSide, opacity: .8, dw: true })); vienGau(c, .98, .84, .3); };
export const asset = phuc('F31', 'Tiên nữ', { fem: 1, do: 'hannu', mu: 'lt_tien', toc: 'xoa', mat: 'traixoan', c: { ao: xam(1), vay: xam(.86), vien: xam(.7), dai: xam(.55) }, them });
