// L32 · Hồn thiên nghi: bộ vòng thiên cầu trên bốn trụ rồng; bám vòng ngoài.
import { honThien, vat } from './_vat.js';
export const asset = vat('L32', 'Hồn thiên nghi', K => honThien(K, 1), { bam: [.8, 1.12, 0], views: [{ az: .4, el: .12 }, { az: 0, el: .06, nhan: 'trước' }, { az: .6, el: .7, nhan: 'từ trên' }] });
