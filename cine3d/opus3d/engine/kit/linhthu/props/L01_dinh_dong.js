// L01 · Đỉnh đồng: đỉnh ba chân hai quai, băng vân mây nổi; bám ở quai.
import { dinh, vat } from './_vat.js';
export const asset = vat('L01', 'Đỉnh đồng', K => { K.tien('da', .5, [[.62, 0], [.64, .06], [.56, .12], [.58, .16], [0, .16]], [0, 0, 0], 48); dinh(K.o([0, .16, 0]), 1); }, { bam: [.51, 1.4, 0], views: [{ az: .5, el: .22 }, { az: 0, el: .1, nhan: 'trước' }, { az: 1.1, el: .5, nhan: 'quai', loc: [.45, 1.2, 0], r: .36 }] });
