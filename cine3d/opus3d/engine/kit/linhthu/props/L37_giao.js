// L37 · Giáo: giáo mũi thép tua đen, cán gỗ dài; bám giữa cán.
import { giao } from './_lam.js';
import { PI, THREE, vat } from './_vat.js';
export const asset = vat('L37', 'Giáo', (K, S) => { for (let i = 0; i < 12; i++) K.h('vai', new THREE.TorusGeometry(.0175, .003, 5, 14), .2, [0, -.12 + i * .02, 0], [PI / 2, .1, 0]); return giao(S); }, { ds: .6, nghieng: [0, 0, -.9], views: [{ az: .3, el: .15 }, { az: 0, el: .08, nhan: 'mũi giáo', loc: [0, 1.15, 0], r: .3 }, { az: .4, el: .2, nhan: 'chỗ cầm', loc: [0, 0, 0], r: .35, tay: 1 }] });
