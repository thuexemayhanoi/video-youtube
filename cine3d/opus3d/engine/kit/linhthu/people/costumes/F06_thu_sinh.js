// F06 · Thư sinh: Áo thụng trắng viền đậm, khăn thư sinh, hòm sách, ngọc bội
import { phuc, xam } from '../bo.js'; import { gui, treo, vienGau } from './phukien.js'; import '../hair/mu_phu.js';
const them = c => { gui(c, { kieu: 'hom', L: .4, h: .3, r: .1 }); treo(c, 'ngoc', -1, .6); vienGau(c, .25, .84); };
export const asset = phuc('F06', 'Thư sinh', { do: 'hannam', mu: 'lt_thusinh', dang: 'gay', mat: 'traixoan', c: { ao: xam(.88), lot: xam(.25), dai: xam(.2) }, them });
