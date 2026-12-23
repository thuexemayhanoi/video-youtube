// F33 · Phu nhân nhà giàu: Áo gấm khoác ngoài viền lông, vòng cổ ngọc, mũ phu nhân
import { phuc, xam } from '../bo.js'; import { chuoiHat, longVai } from './phukien.js'; import '../hair/G11_mu_phu_nhan.js'; import './F11_hoang_hau.js';
const them = c => { longVai(c, .92, { n: 260, y0: .17, y1: .25, k: 1.16, l: .045 }); chuoiHat(c, .97, .0065, .4); };
export const asset = phuc('F33', 'Phu nhân nhà giàu', { fem: 1, do: 'lt_hau', mu: 'lt_phunhan', toc: 'buigay', mat: 'tron', dang: 'vua', c: { ao: xam(.6), vay: xam(.35), ngoai: xam(.66) + '/hoa/' + xam(.25) + '/2', vien: xam(.12), dai: xam(.12) }, them });
