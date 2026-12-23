// F16 · Ni cô: Áo tràng lam, mũ ni, chuỗi hạt nhỏ
import { phuc, xam } from '../bo.js'; import { chuoiHat } from './phukien.js'; import '../hair/G04_dau_troc.js'; import '../hair/mu_phu.js';
const them = c => { chuoiHat(c, .15, .0085, .8); };
export const asset = phuc('F16', 'Ni cô', { fem: 1, do: 'aothung', toc: 'lt_troc', mu: 'lt_ni', mat: 'traixoan', c: { ao: xam(.55), lot: xam(.8), dai: xam(.35), muL: .5 }, them });
