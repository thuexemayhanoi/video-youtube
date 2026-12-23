// L46 · Ô giấy: ô giấy dầu nan tre mở rộng; bám cán.
import { oGiay } from './_lam.js';
import { nan, tuaRua, vat } from './_vat.js';
export const asset = vat('L46', 'Ô giấy', (K, S) => { tuaRua(K.o([0, -.12, 0]), .1, .8, .008); return oGiay(S); }, { nghieng: [.15, 0, -.35], views: [{ az: .5, el: .1 }, { az: .2, el: -.35, nhan: 'nan ô' }, { az: .3, el: .8, nhan: 'mặt trên' }] });
