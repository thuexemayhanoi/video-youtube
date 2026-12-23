// F05 · Lữ khách: Áo dài lửng, khăn choàng, nón rộng, tay nải chéo lưng
import { phuc, DO, xam } from '../bo.js'; import { tayNai, treo } from './phukien.js'; import '../hair/G08_non_la.js';
DO.lt_lu = c => { const m = c.fb('ao', xam(.6)); c.torso(m); c.skirt(m, { r1: .25, len: .62, folds: 8, dep: .055 }); c.legs(c.fb('quan', xam(.3)), { r: 1.05, len: .7 }); c.legs2(c.fb('xacap', xam(.85))); c.sleeves('thung', m, c.fb('lot', xam(.88))); c.cheo(c.fb('lot', xam(.88)), m); c.khanchoang(c.fb('khan', xam(.2))); c.sash(c.fb('dai', xam(.15)), { w: .05, tails: 1, len: .3 }); c.feet('dep', xam(.45)); };
const them = c => { tayNai(c, .8); treo(c, 'holo', 1, 1.2); };
export const asset = phuc('F05', 'Lữ khách', { do: 'lt_lu', mu: 'lt_nonrong', rau: 'chom', dang: 'gay', mat: 'dai', c: { ao: xam(.6), quan: xam(.3), khan: xam(.2) }, them });
