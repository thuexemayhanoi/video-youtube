// L40 · Gậy Như Ý: gậy sắt đen hai đầu bịt vàng khắc vân, thiết kế riêng của kênh; bám giữa gậy.
import { gayNhuY } from './_lam.js';
import { vat } from './_vat.js';
export const asset = vat('L40', 'Gậy Như Ý', (K, S) => gayNhuY(S), { nghieng: [0, 0, -.85], views: [{ az: .3, el: .14 }, { az: 0, el: .08, nhan: 'đầu gậy', loc: [0, .75, 0], r: .2 }, { az: .4, el: .2, nhan: 'chỗ cầm', loc: [0, 0, 0], r: .4, tay: 1 }] });
