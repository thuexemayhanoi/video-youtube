// L42 · Nguyệt nha sạn: một đầu lưỡi trăng, một đầu xẻng, cán đen; bám giữa cán.
import { nguyetNhaSan } from './_lam.js';
import { vat } from './_vat.js';
export const asset = vat('L42', 'Nguyệt nha sạn', (K, S) => nguyetNhaSan(S), { nghieng: [0, 0, -.6], views: [{ az: .25, el: .1 }, { az: 0, el: .06, nhan: 'lưỡi trăng', loc: [0, .9, 0], r: .28 }, { az: .4, el: .2, nhan: 'chỗ cầm', loc: [0, 0, 0], r: .4, tay: 1 }] });
