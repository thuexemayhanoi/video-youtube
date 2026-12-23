// F24 · Người gác cổng: Áo chẽn sẫm, mũ chụp, chùm chìa khoá, còi
import { phuc, DO, xam } from '../bo.js'; import { treo } from './phukien.js'; import '../hair/mu_phu.js';
DO.lt_gac = c => { const m = c.fb('ao', xam(.24)), v = c.fb('vien', xam(.85)); c.torso(m); c.skirt(m, { r1: .23, len: .58, folds: 6, dep: .035 }); c.legs(c.fb('quan', xam(.6)), { r: 1.1, len: .8 }); c.sleeves('hep', m, v); c.cheo(v, m); c.sash(v, { w: .05, khoa: 1 }); c.feet('ung', xam(.1), .2); };
const them = c => { treo(c, 'khoa', 1, .7); treo(c, 'tien', -1, 1); };
export const asset = phuc('F24', 'Người gác cổng', { do: 'lt_gac', mu: 'lt_chup', rau: 'ria', mat: 'nhan', c: { ao: xam(.24), quan: xam(.6), muL: .5 }, them });
