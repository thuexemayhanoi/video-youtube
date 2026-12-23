// L43 · Quạt Ba Tiêu: quạt lá chuối gân nổi mép rách, cán bọc đồng; bám cán.
import { quatBaTieu } from './_lam.js';
import { PI, tuaRua, vat } from './_vat.js';
export const asset = vat('L43', 'Quạt Ba Tiêu', (K, S) => { tuaRua(K.o([0, -.17, 0]), .18, .7, .014); return quatBaTieu(S); }, { nghieng: [0, 0, -.2], views: [{ az: .5, el: .1 }, { az: 0, el: .05, nhan: 'trước' }, { az: PI - .5, el: .1, nhan: 'sau' }] });
