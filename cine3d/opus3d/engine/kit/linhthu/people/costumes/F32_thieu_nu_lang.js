// F32 · Thiếu nữ làng: Áo cánh sáng, váy kẻ, tạp dề, bím tóc
import { phuc, DO, xam } from '../bo.js';
DO.lt_lang = c => { const m = c.fb('ao', xam(.85)), v = c.fb('vien', xam(.25)); c.torso(m); c.skirt(c.fb('vay', xam(.32)), { r1: .265, len: .8, folds: 12, dep: .055 }); c.vat(m, .16, .1); c.sleeves('hep', m, v); c.cheo(v, m, .6); c.tapde(c.fb('yem', xam(.6))); c.sash(c.fb('dai', xam(.95)), { w: .05, tails: 1, len: .3 }); c.feet('hai', xam(.2)); };
export const asset = phuc('F32', 'Thiếu nữ làng', { fem: 1, do: 'lt_lang', toc: 'tet', mat: 'traixoan', c: { ao: xam(.85), vay: xam(.32) + '/soc/' + xam(.55), yem: xam(.6), dai: xam(.95) } });
