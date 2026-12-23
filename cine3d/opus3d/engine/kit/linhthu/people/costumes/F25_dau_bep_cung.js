// F25 · Đầu bếp cung: Áo cộc sáng, tạp dề trắng, khăn bếp, muôi giắt
import { phuc, THREE, mat, grp, xam } from '../bo.js'; import { mesh, yemTho } from './phukien.js'; import '../hair/mu_phu.js';
const them = c => { yemTho(c, .95, 'cloth'); const g = grp({ parent: c.J.spine, p: [-.19, -.04, .02], r: [.2, 0, .15] }), v = mat(c.S, .8, { metal: .7, rough: .25 }); mesh(g, new THREE.CylinderGeometry(.006, .006, .26, 8), mat(c.S, .4, { det: 'wood' }), [0, -.05, 0]); mesh(g, new THREE.SphereGeometry(.032, 16, 8, 0, 7, 0, Math.PI / 2), v, [0, .09, 0], [Math.PI / 2, 0, 0]); };
export const asset = phuc('F25', 'Đầu bếp cung', { do: 'aonau', mu: 'lt_bep', dang: 'beo', mat: 'tron', rau: 'ria', c: { ao: xam(.6), quan: xam(.3), lot: xam(.9), dai: xam(.2) }, them });
