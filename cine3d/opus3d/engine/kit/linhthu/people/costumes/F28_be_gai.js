// F28 · Bé gái: Áo váy nhỏ, hai búi tóc buộc nơ
import { phuc, DO, xam } from '../bo.js';
DO.lt_begai = c => { const m = c.fb('ao', xam(.95)), v = c.fb('vien', xam(.3)); c.torso(m); c.skirt(c.fb('vay', xam(.45)), { r1: .27, len: .74, folds: 12, dep: .06 }); c.sleeves('thung', m, v); c.cheo(v, m); c.sash(v, { w: .05, tails: 2, len: .3, no: 1 }); c.feet('hai', xam(.2)); };
export const asset = phuc('F28', 'Bé gái', { fem: 1, kid: 1, h: .66, dang: 'thieunien', toc: 'traidao', mat: 'tretho', do: 'lt_begai', c: { ao: xam(.95), vay: xam(.45) + '/hoa/' + xam(.9), vien: xam(.3) } });
