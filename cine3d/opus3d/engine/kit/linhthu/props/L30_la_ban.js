// L30 · La bàn: la bàn thìa từ trên đĩa đồng khắc quẻ; bám cạnh đĩa.
import { laBan, vat } from './_vat.js';
export const asset = vat('L30', 'La bàn', K => laBan(K, 1), { ds: .4, bam: [.17, .012, 0], views: [{ az: .5, el: .6 }, { az: 0, el: 1.35, nhan: 'từ trên' }, { az: .3, el: .25, nhan: 'cạnh' }] });
