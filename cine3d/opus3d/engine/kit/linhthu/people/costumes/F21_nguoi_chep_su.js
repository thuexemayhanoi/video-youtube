// F21 · Người chép sử: Áo quan nhỏ, bó thẻ tre, bút cài tai, túi vải
import { phuc, THREE, mat, grp, xam } from '../bo.js'; import { mesh, tui, treo } from './phukien.js'; import '../hair/mu_phu.js';
const them = c => { treo(c, 'thetre', 1, .8); tui(c, .6, -1); const b = grp({ parent: c.H, p: [c.o.w * 1.12, .02, .012], r: [1.35, 0, .1] }); mesh(b, new THREE.CylinderGeometry(.0036, .0036, .13, 8), mat(c.S, .75, { det: 'wood' })); mesh(b, new THREE.ConeGeometry(.0055, .026, 8), mat(c.S, .06), [0, .076, 0]); };
export const asset = phuc('F21', 'Người chép sử', { do: 'hannam', mu: 'lt_thusinh', rau: 'dai', dang: 'gay', mat: 'dai', c: { ao: xam(.28), lot: xam(.95), dai: xam(.7), muL: .08 }, them });
