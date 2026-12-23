// F03 · Thợ săn da thú: Áo da thú, vai khoác lông, mũ lông, ống tên, dao
import { phuc, DO, THREE, mat, xam } from '../bo.js'; import { dao, longVai, longGau, ongTen } from './phukien.js'; import '../hair/G12_mu_long_tho_san.js';
DO.lt_san = c => { const h = mat(c.S, .34, { det: 'hide', ds: 5, side: THREE.DoubleSide }); c.torso(h); c.vat(h, .34, .1); c.legs(c.fb('quan', xam(.22)), { r: 1.15, len: .7 }); c.sleeves('hep', h, mat(c.S, .6, { det: 'fur' })); c.legs2(mat(c.S, .5, { det: 'fur', ds: 5 })); c.sash(mat(c.S, .12, { det: 'hide' }), { w: .05, khoa: 1 }); c.feet('ung', xam(.14)); };
const them = c => { longVai(c, .55, { n: 420, y0: .06 }); longGau(c, .55, -.33, .215); ongTen(c); dao(c, 1); };
export const asset = phuc('F03', 'Thợ săn da thú', { do: 'lt_san', mu: 'lt_long', toc: 'xoa', rau: 'quainon', dang: 'lucluong', mat: 'vuong', c: { ao: xam(.3), quan: xam(.22) }, them });
