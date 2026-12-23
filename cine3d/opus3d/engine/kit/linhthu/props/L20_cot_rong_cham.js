// L20 · Cột rồng chạm: cột đá chạm rồng cuốn đế sen; bám thân cột.
import { cotRong, vat } from './_vat.js';
export const asset = vat('L20', 'Cột rồng chạm', K => cotRong(K, 3.4, .24, { L: .42, D: .68, v: 'da', vd: 'da', vong: 2 }), { bam: [.3, 1.4, 0], ds: 3, views: [{ az: .5, el: .06 }, { az: 0, el: .1, nhan: 'đầu rồng', loc: [0, 2.6, 0], r: .8 }, { az: 2.4, el: .1, nhan: 'thân rồng', loc: [0, 1.4, 0], r: .8 }] });
