// Đầu cạo trọc: chân tóc mờ, sáu vết giới sẹo trên đỉnh
import { TOC, toc, headPt, hairShell, mat, THREE } from '../bo.js';
TOC.lt_troc = c => { const { H, S, o } = c, m = mat(S, .3, { opacity: .16, rim: 0 }); const s = new THREE.Mesh(hairShell(S, o, 'chan', (x, y, z) => z > .25 ? y - .55 : y + .15, 1.006), m); H.add(s); const d = mat(S, .34, { rim: 0 }); for (let i = 0; i < 6; i++) { const p = headPt((i % 2 ? 1 : -1) * .13, .96, .22 - (i >> 1) * .17 + .1, o), b = new THREE.Mesh(new THREE.SphereGeometry(.0042, 8, 6), d); b.position.set(p[0], p[1] * 1.0, p[2]); b.scale.y = .4; H.add(b); } c.top = 0; };
export const asset = toc('G04', 'Đầu cạo trọc', { toc: 'lt_troc' }, { r: .24, dy: 0 });
