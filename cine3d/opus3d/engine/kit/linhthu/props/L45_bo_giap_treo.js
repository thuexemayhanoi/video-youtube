// L45 · Bộ giáp treo: giáp vảy sắt trên giá gỗ, mũ chỏm lông, hộ tâm kính; bám vai giáp.
import { giapTreo, vat } from './_vat.js';
export const asset = vat('L45', 'Bộ giáp treo', K => giapTreo(K), { bam: [.3, 1.36, 0], ds: 1, views: [{ az: .5, el: .1 }, { az: 0, el: .06, nhan: 'trước' }, { az: 2.6, el: .15, nhan: 'sau' }] });
