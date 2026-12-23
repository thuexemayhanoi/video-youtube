// L13 · Bình phong: bình phong sáu cánh tranh núi, đế gỗ; bám cạnh khung.
import { PI, binhPhong, veNui, vat } from './_vat.js';
export const asset = vat('L13', 'Bình phong', K => binhPhong(K, 6, .6, 1.95, veNui), { bam: [1.74, 1, 0], ds: 1.6, views: [{ az: .35, el: .14 }, { az: 0, el: .06, nhan: 'trước' }, { az: PI - .4, el: .2, nhan: 'sau' }] });
