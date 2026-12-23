// F18 · Thầy thuốc: Áo dài nhạt, hòm thuốc đeo vai, hồ lô
import { phuc, THREE, mat, grp, xam } from '../bo.js'; import { mesh, quai, treo } from './phukien.js'; import '../hair/G09_khan_van.js';
const hopthuoc = c => { const g = grp({ parent: c.J.spine, p: [.225, -.1, .0], r: [0, .1, -.05] }), m = mat(c.S, .32, { det: 'wood', ds: 4, rough: .4 }), v = mat(c.S, .85, { metal: .6, rough: .3 }); mesh(g, new THREE.BoxGeometry(.1, .19, .17), m); for (let j = 0; j < 3; j++) for (const z of [-.04, .04]) { mesh(g, new THREE.BoxGeometry(.008, .05, .07), mat(c.S, .45, { det: 'wood', ds: 5 }), [.051, .06 - j * .058, z]); mesh(g, new THREE.SphereGeometry(.005, 8, 6), v, [.058, .06 - j * .058, z]); } };
const them = c => { quai(c, .2, 1, .011); hopthuoc(c); treo(c, 'holo', -1, .9); };
export const asset = phuc('F18', 'Thầy thuốc', { do: 'hannam', mu: 'lt_khanvan', rau: 'dai', mat: 'dai', c: { ao: xam(.74), lot: xam(.95), dai: xam(.25), rau: xam(.7), toc: xam(.5), muL: .22 }, them });
