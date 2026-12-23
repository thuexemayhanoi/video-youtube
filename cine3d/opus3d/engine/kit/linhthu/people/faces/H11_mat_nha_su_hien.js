import { THREE, mat_, xam, mat, surf, nep, VAN, mayRu, mayRam, hom, taiPhat, seo } from '../bo.js'; import '../hair/G04_dau_troc.js';
const them = c => { taiPhat(c, 1.15); const p = surf(c.o, 0, .4), b = new THREE.Mesh(new THREE.SphereGeometry(.0048, 12, 9), mat(c.S, .3)); b.position.set(...p); b.scale.z = .5; c.H.add(b); nep(c, [VAN.duoiMat[0]], { L: .55, r: .0009 }); };
export const asset = mat_('H11', 'Mặt nhà sư hiền', { toc: 'lt_troc', mat: { w: .09, h: .115, d: .1, jaw: .13, chin: .001, ck: .008, mui: 'tet', eye: .86, may: .85 }, them }, {});
