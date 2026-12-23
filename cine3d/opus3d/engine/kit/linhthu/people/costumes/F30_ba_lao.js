// F30 · Bà lão: Áo cánh gi lê bông, váy sẫm, khăn trùm hoa, lưng còng
import { phuc, DO, xam } from '../bo.js';
DO.lt_balao = c => { const m = c.fb('ao', xam(.7)); c.torso(m); c.skirt(c.fb('vay', xam(.18)), { r1: .25, len: .84, folds: 11, dep: .05 }); c.vest(c.fb('gile', xam(.3)), .12, .45); c.sleeves('hep', m); c.sash(c.fb('dai', xam(.85)), { w: .05, tails: 1, len: .24 }); c.feet('hai', xam(.12)); };
export const asset = phuc('F30', 'Bà lão', { fem: 1, do: 'lt_balao', mu: 'khantrum', dang: 'cong', mat: 'nhan', c: { ao: xam(.7), gile: xam(.3), vay: xam(.18), toc: xam(.88), mu: xam(.26), muHoa: 'hoa', mu2: xam(.55) } });
