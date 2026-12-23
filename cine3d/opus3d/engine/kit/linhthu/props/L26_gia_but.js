// L26 · Giá bút: giá gỗ treo sáu cây bút; bám xà ngang.
import { giaBut, vat } from './_vat.js';
export const asset = vat('L26', 'Giá bút', K => { giaBut(K, 6); for (const s of [1, -1]) K.o([s * .175, .335, 0]).cau('son', .3, [0, 0, 0], [.012, .014, .012]); }, { ds: .4, bam: [0, .335, 0] });
