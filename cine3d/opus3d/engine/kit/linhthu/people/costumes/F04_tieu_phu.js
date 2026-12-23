// F04 · Tiều phu: Áo cộc tay, xà cạp, khăn vấn, bó củi, rìu giắt lưng
import { phuc, DO, xam } from '../bo.js'; import { bocui, riu } from './phukien.js'; import '../hair/G09_khan_van.js';
DO.lt_tieu = c => { const m = c.fb('ao', xam(.42)); c.torso(m); c.vat(m, .28); c.legs(c.fb('quan', xam(.25)), { r: 1.25, len: .6 }); c.legs2(c.fb('xacap', xam(.7))); c.sleeves('ngan', m); c.cheo(c.fb('lot', xam(.82)), m, .5); c.sash(c.fb('dai', xam(.12)), { w: .05, len: .16 }); c.feet('dep', xam(.5)); };
const them = c => { bocui(c); riu(c, -1); };
export const asset = phuc('F04', 'Tiều phu', { do: 'lt_tieu', mu: 'lt_khanvan', rau: 'ria', dang: 'lucluong', mat: 'vuong', c: { ao: xam(.42) + '/va/' + xam(.6) + '/2', quan: xam(.25), xacap: xam(.72), muL: .7 }, them });
