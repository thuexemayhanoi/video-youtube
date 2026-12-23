// L41 · Đinh ba: bồ cào chín răng cong, cán gỗ; bám giữa cán.
import { dinhBa } from './_lam.js';
import { vat } from './_vat.js';
export const asset = vat('L41', 'Đinh ba', (K, S) => dinhBa(S), { nghieng: [0, 0, -.6], views: [{ az: .5, el: .12 }, { az: .3, el: .1, nhan: 'răng', loc: [0, .92, .05], r: .3 }, { az: .4, el: .2, nhan: 'chỗ cầm', loc: [0, 0, 0], r: .4, tay: 1 }] });
