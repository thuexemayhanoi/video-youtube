// L58 · Cuốc: cuốc lưỡi thép bản rộng, cán tre; bám giữa cán.
import { cuoc } from './_lam.js';
import { PI, THREE, vat } from './_vat.js';
export const asset = vat('L58', 'Cuốc', (K, S) => { for (let i = 0; i < 4; i++) K.h('go', new THREE.TorusGeometry(.0185, .002, 5, 16), .4, [0, -.5 + i * .28, 0], [PI / 2, 0, 0]); K.hop('sat', .3, [0, .665, .03], [.07, .06, .012]); return cuoc(S); }, { ds: .6, nghieng: [0, 0, -.55], views: [{ az: .6, el: .15 }, { az: .4, el: .1, nhan: 'lưỡi', loc: [0, .62, .1], r: .26 }, { az: .4, el: .2, nhan: 'chỗ cầm', loc: [0, 0, 0], r: .4, tay: 1 }] });
