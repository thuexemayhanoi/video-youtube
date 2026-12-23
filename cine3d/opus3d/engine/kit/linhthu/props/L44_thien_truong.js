// L44 · Thiền trượng: gậy thiền đầu vòng xuyến đeo khoen; bám giữa gậy.
import { thienTruong } from './_lam.js';
import { vat } from './_vat.js';
export const asset = vat('L44', 'Thiền trượng', (K, S) => thienTruong(S), { nghieng: [0, 0, -.25], views: [{ az: .4, el: .1 }, { az: .3, el: .08, nhan: 'đầu trượng', loc: [0, 1.05, 0], r: .22 }, { az: .4, el: .2, nhan: 'chỗ cầm', loc: [0, 0, 0], r: .4, tay: 1 }] });
