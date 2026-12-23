// L10 · Đèn dầu: đĩa đèn dầu gốm có tay cầm, bấc cháy; bám quai.
import { denDau, vat } from './_vat.js';
export const asset = vat('L10', 'Đèn dầu', K => denDau(K), { bam: [-.108, .15, 0], mood: 'dem', moodO: { hI: .55, kI: 1.8 }, den: [[.09, .28, .05, .16, 1.2]] });
