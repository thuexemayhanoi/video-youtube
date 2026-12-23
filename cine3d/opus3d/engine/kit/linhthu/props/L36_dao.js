// L36 · Đao: đao lưỡi cong bản rộng, tua chuôi; bám chuôi.
import { dao } from './_lam.js';
import { PI, tuaRua, vat } from './_vat.js';
export const asset = vat('L36', 'Đao', (K, S) => { tuaRua(K.o([0, -.115, 0], [0, 0, PI + .5]), .16, .35, .012); return dao(S); }, { ds: .5, nghieng: [0, 0, PI - .5], views: [{ az: .3, el: .12 }, { az: 0, el: .08, nhan: 'chuôi', loc: [0, 0, 0], r: .2 }, { az: PI, el: .1, nhan: 'sau' }] });
