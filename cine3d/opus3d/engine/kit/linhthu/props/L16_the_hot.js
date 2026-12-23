// L16 · Thẻ hốt: thẻ ngà chầu vua, mặt sau dán giấy chép việc; bám chuôi.
import { theHot } from './_lam.js';
import { PI, tuaRua, veChu, vat } from './_vat.js';
export const asset = vat('L16', 'Thẻ hốt', (K, S) => { K.anh(veChu(2, 7, 8, { dau: 0 }), .042, .15, [0, .13, -.0062], [0, PI, 0], { px: 128 }); K.ong('vai', .3, [[-.028, -.03, .004], [0, -.03, .008], [.028, -.03, .004], [0, -.03, -.008], [-.028, -.03, .004]], .003, 5); tuaRua(K.o([.0, -.035, .008]), .09, .5, .008); return theHot(S); }, { ds: .4, bam: [0, -.05, 0], nghieng: [0, 0, -.12], views: [{ az: .5, el: .1 }, { az: 0, el: .04, nhan: 'trước' }, { az: PI - .3, el: .1, nhan: 'sau' }] });
