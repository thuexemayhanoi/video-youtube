// J10 · Cầu đá: cầu vòm bán nguyệt, vành đá, lan can, bậc lên; bắc qua sông I06 và đầm I09.
import { canh, dat, no, song, ss, mix, R1, trong, da, matDa, rungCay, rai, co, nuoc, roi, sao, bienMay, tiaSang, cay } from '../../core/canh.js';
import { THREE, Kien, san, haiNoi, gieng, luHuong, denDa, nghe, sanHo } from '../../core/kien.js';
import { suong } from '../../core/phu.js';
import { asset as I06, h as hSong } from '../terrain/I06_song_va_ben.js';
import { asset as I09, h as hDam } from '../terrain/I09_dam_lay.js';
export const xay = (S, o = {}) => { const K = new Kien(S); K.cauDa(o); const l = o.l || 16; for (const s of [1, -1]) { K.hop('da', .5, [s * (l / 2 + 1.4), -.55, 0], [3.2, 1.8, (o.w || 3.6) + .8]); for (const z of [1, -1]) nghe(K.o([s * (l / 2 + .7), .15, z * ((o.w || 3.6) / 2 + .1)], s * Math.PI / 2, .62)); } return K.xong(); };
export const asset = canh('J10', 'Cầu đá', (S, T) => { const N = haiNoi(S, T); N.A.add(I06.build(S)); const zc = -15, xc = 6 + 9 * Math.sin(zc * .035) + 4 * Math.sin(zc * .011 + 1), e = xay(S, { l: 25, v: 4.6, w: 4, sau: 3.5 }); e.position.set(xc, .75, zc); N.A.add(e); N.B.add(I09.build(S)); const f = xay(S, { l: 15, v: 2.5, w: 3, sau: 3 }); f.rotation.y = .45; f.position.set(2.5, .4, -4.5); N.B.add(f); return N.ra(hSong);
}, { mood: 'suong', moodO: { zen: .26, hor: .82, key: [.55, .5, .6], kI: 3.4, hI: .7, post: { fog: .008, fogTop: 1, fogL: .8, fogH: 5, shaft: .15, hal: .24 } }, bong: 26, tamBong: [4, 0, -12], views: [{ pos: [-5, 3.6, 5.5], target: [5, 2, -15], fov: 48, nhan: 'cầu trên sông I06' }, { pos: [9, 1.5, 2], target: [3.4, 2.2, -15], fov: 46, nhan: 'dưới mặt nước nhìn lên' }, { pos: [6.5, 3.6, 10], target: [1.4, 1.3, -5], fov: 46, nhan: 'ghép đầm lầy I09', nhom: 'B', tamBong: [2, 0, -4] }] });
