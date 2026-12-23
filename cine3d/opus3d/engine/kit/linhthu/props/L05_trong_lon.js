// L05 · Trống lớn: trống đại trên giá sơn, dùi trống; bám ở dùi.
import { trongTo, vat } from './_vat.js';
export const asset = vat('L05', 'Trống lớn', K => { trongTo(K, .72, { L: .24 }); for (const s of [1, -1]) K.o([s * .3, 1.0, .72], [.35, 0, s * .5]).tru('go', .6, [0, -.26, 0], .017, .5, 10).cau('vai', .8, [0, .26, 0], [.045, .06, .045]); }, { bam: [.36, .85, .66], ds: 2 });
