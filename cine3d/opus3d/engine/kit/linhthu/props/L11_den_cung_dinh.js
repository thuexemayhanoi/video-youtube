// L11 · Đèn cung đình: đèn lục giác khung gỗ chạm, sáu mặt tranh trúc, tua ngọc; bám móc treo.
import { denCung, vat } from './_vat.js';
export const asset = vat('L11', 'Đèn cung đình', K => denCung(K, 1), { bam: [0, .5, 0], treo: .1, mood: 'dem', moodO: { hI: .55, kI: 1.6 }, den: [[0, -.9, .5, 1, 3]], views: [{ az: .3, el: .02 }, { az: 0, el: -.06, nhan: 'trước' }, { az: .5, el: .35, nhan: 'đỉnh' }] });
