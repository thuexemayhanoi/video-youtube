// F20 · Thương nhân: Áo gấm hoa, gi lê viền lông, túi tiền, bụng phệ
import { phuc, DO, xam } from '../bo.js'; import { treo, longVai } from './phukien.js'; import '../hair/mu_phu.js';
DO.lt_buon = c => { const m = c.fb('ao', xam(.7)), g = c.fb('gile', xam(.16)); c.torso(m); c.skirt(m, { r1: .27, len: .87, folds: 8, dep: .04 }); c.sleeves('thung', m, c.fb('lot', xam(.95))); c.codung(c.fb('lot', xam(.95))); c.vest(g, .1, .5); longVai(c, .85, { n: 90, y0: .2, y1: .25, k: 1.12, l: .035 }); c.sash(c.fb('dai', xam(.85)), { w: .045, khoa: 1 }); c.feet('hai', xam(.1)); };
const them = c => { treo(c, 'tien', 1, .7); treo(c, 'ngoc', -1, .6); };
export const asset = phuc('F20', 'Thương nhân', { do: 'lt_buon', mu: 'lt_thusinh', rau: 'ria', dang: 'beo', mat: 'tron', c: { ao: xam(.7) + '/hoa/' + xam(.95) + '/2', gile: xam(.16), lot: xam(.95) }, them });
