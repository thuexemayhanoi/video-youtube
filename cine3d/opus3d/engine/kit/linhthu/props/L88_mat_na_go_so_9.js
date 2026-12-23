// L88 · Mặt nạ gỗ số 9: mặt nạ gỗ dáng nửa sáng nửa tối, dây buộc hai bên; bám mép mặt nạ.
import { matNa, MAU } from '../core/xu.js';
import { vat } from './_vat.js';
export const asset = vat('L88', 'Mặt nạ gỗ số 9', (K, S) => { const { w, h } = MAU[8]; for (const s of [1, -1]) { K.ong('vai', .7, [[s * w * .96, .01, -.01], [s * w * 1.02, -.01, -.05], [s * w * .8, -h * .6, -.085], [s * w * (.9 + .1 * s), -h * 1.25, -.06]], .0028, 5); K.cau('vai', .75, [s * w * .97, .01, -.008], .006); } return matNa(S, 8); }, { ds: .3, bam: [.09, -.02, 0], treo: .04, views: [{ az: .55, el: .1 }, { az: 0, el: .04, nhan: 'trước' }, { az: 2.6, el: .12, nhan: 'mặt trong' }] });
