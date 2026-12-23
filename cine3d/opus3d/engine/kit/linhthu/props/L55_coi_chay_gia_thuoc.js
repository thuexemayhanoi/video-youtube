// L55 · Cối chày giã thuốc: cối đá chày đá, lá thuốc vương; bám đầu chày.
import { R1, coi, vat } from './_vat.js';
export const asset = vat('L55', 'Cối chày giã thuốc', K => { coi(K, 1.2); for (let i = 0; i < 14; i++) K.cau('vai', .35 + .4 * R1(i), [.18 + .13 * (R1(i) - .3), .006 + .008 * R1(i + 2), .3 * (R1(i + 5) - .5)], [.026, .003, .012], [.2 * R1(i), i, 0]); }, { ds: .5, bam: [.16, .39, .1] });
