// L31 · Đồng hồ nước: bốn bình đồng nối tầng, phao và thước khắc giờ; bám thước.
import { dongHoNuoc, vat } from './_vat.js';
export const asset = vat('L31', 'Đồng hồ nước', K => dongHoNuoc(K), { bam: [0, 1.15, .51], ds: 1.6, views: [{ az: .8, el: .18 }, { az: 0, el: .1, nhan: 'trước' }, { az: 1.57, el: .1, nhan: 'cạnh' }] });
