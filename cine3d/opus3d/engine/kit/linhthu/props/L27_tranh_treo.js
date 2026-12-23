// L27 · Tranh treo: tranh thủy mặc cuộn treo tường, trục gỗ; bám dây treo.
import { PI, tranh, veNui, vat } from './_vat.js';
export const asset = vat('L27', 'Tranh treo', K => { tranh(K, .72, 1.5, veNui(5), { px: 768 }); K.tru('sat', .4, [0, .32, .0], .008, .05, 8, 1, [PI / 2, 0, 0]); }, { bam: [0, .3, 0], treo: .1, views: [{ az: .5, el: .05 }, { az: 0, el: .03, nhan: 'trước' }, { az: .5, el: .25, nhan: 'trục trên', loc: [0, .05, 0], r: .4 }] });
