// F15 · Hòa thượng: Tăng bào, cà sa ô ruộng vắt vai trái, chuỗi hạt
import { phuc, xam } from '../bo.js'; import { chuoiHat, casa } from './phukien.js'; import '../hair/G04_dau_troc.js';
const them = c => { casa(c, .26); chuoiHat(c, .12, .013, 1.2); };
export const asset = phuc('F15', 'Hòa thượng', { do: 'aothung', toc: 'lt_troc', mat: 'tron', c: { ao: xam(.66), lot: xam(.8), dai: xam(.4) }, them });
