// NV001–NV040 · nhân vật 3D minh họa trung tính (không tái hiện người thật). Dựng trên rig kinhdi/lib/human.js,
// mặc trang phục theo lớp từ tp.js (OUTFIT) → nhiều nhân vật là biến thể tham số của cùng rig + cùng lớp áo.
import * as THREE from 'three';
import { setLOD, lodSpheres, makeHuman, dress, pose, idlePose, blink, setExpr, prop, holdProp, stageFloor, backdrop, SKIN, HAIR, restOf, addPose } from './lib/human.js';
import { OUTFIT } from './tp.js';

// spec nhân vật: thân + trang phục (tên OUTFIT hoặc mảng lớp) + đạo cụ + tư thế
export const CAST = {
  NV001: { sex: 'f', age: 38, skin: SKIN.fair, hair: 'bob', hairColor: HAIR.chestnut, outfit: 'narrator', glasses: 'wire', expr: 'calm', seed: 3 },
  NV002: { sex: 'm', age: 21, build: .9, height: 1.79, skin: SKIN.light, hair: 'crop', hairColor: HAIR.brown, outfit: 'climberM', props: [['backpack']], seed: 4 },
  NV003: { sex: 'f', age: 20, skin: SKIN.light, hair: 'braid', hairColor: HAIR.blond, outfit: 'TP001f', seed: 5 },
  NV004: { sex: 'm', age: 47, build: 1.1, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.brown, beard: 'moustache', outfit: 'searcher', hold: { R: ['pole', [0, -.02, 0], [0, 0, 0]] }, poseAdd: { shoulderR: [-.35, 0, -.05], elbowR: [-.55, 0, 0] }, seed: 6 },
  NV005: { sex: 'm', age: 41, build: 1.08, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.brown, beard: 'moustache', outfit: 'TP004', seed: 7, expr: 'focused' },
  NV006: { group: [
    { sex: 'm', age: 52, build: 1.1, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.ash, outfit: 'aus48m', x: -.38, ry: .25, seed: 8 },
    { sex: 'f', age: 49, skin: SKIN.fair, hair: 'under-hat-f', hairColor: HAIR.brown, outfit: 'aus48f', x: .38, ry: -.2, seed: 9, hold: { L: ['handbag', [0, 0, 0], [0, 0, 0]] } }] },
  NV007: { sex: 'f', age: 30, skin: SKIN.light, hair: 'bob', hairColor: HAIR.black, outfit: 'TP005', hold: { R: ['suitcase', [0, .02, 0], [0, 0, 0]] }, backOnly: true, seed: 10 },
  NV008: { sex: 'm', age: 46, skin: SKIN.pale, hair: 'under-hat', hairColor: HAIR.blond, outfit: 'nor70', hold: { L: ['notebook', [.0, -.02, .02], [-1.2, 0, 0]] }, poseAdd: { shoulderL: [-.55, 0, -.1], elbowL: [-1.1, 0, 0], wristL: [0, 0, 0] }, expr: 'focused', seed: 11 },
  NV009: { sex: 'm', age: 66, build: 1.05, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.ash, beard: 'full', outfit: 'TP006', hold: { R: ['lantern', [0, -.01, 0], [0, 0, 0]] }, poseAdd: { shoulderR: [-.25, 0, 0], elbowR: [-.6, 0, 0] }, expr: 'worried', seed: 12 },
  NV010: { sex: 'f', age: 24, skin: SKIN.light, hair: 'bun', hairColor: HAIR.brown, outfit: 'TP007', hold: { L: ['handbag', [0, 0, 0], [0, 0, 0]] }, seed: 13 },
  NV011: { sex: 'm', age: 45, build: 1.05, skin: SKIN.light, hair: 'combed', hairColor: HAIR.dark, outfit: 'TP009', expr: 'tired', poseAdd: { spine: [.05, 0, 0], head: [.05, 0, 0] }, seed: 14 },
  NV012: { sex: 'f', age: 30, skin: SKIN.fair, hair: 'bunLow', hairColor: HAIR.auburn, outfit: 'reporter', pencil: true, expr: 'focused', seed: 15 },
  NV013: { sex: 'm', age: 24, skin: SKIN.brown, hair: 'crop', hairColor: HAIR.black, outfit: 'TP010', hold: { R: ['trumpet', [0, -.02, .02], [1.3, 0, 0]] }, poseAdd: { shoulderR: [-.25, 0, 0], elbowR: [-.9, 0, 0] }, seed: 16 },
  NV014: { sex: 'f', age: 46, skin: SKIN.medium, hair: 'bun', hairColor: HAIR.dark, outfit: 'TP011', expr: 'worried', seed: 17 },
  NV015: { sex: 'm', age: 31, skin: SKIN.olive, hair: 'under-hat', hairColor: HAIR.black, beard: 'moustache', outfit: 'TP012', seed: 18 },
  NV016: { sex: 'm', age: 48, build: 1.12, skin: SKIN.tan, hair: 'under-hat', hairColor: HAIR.black, beard: 'moustache', outfit: 'TP013', seed: 19, expr: 'focused' },
  NV017: { sex: 'm', age: 36, build: 1.12, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.chestnut, beard: 'full', outfit: 'TP014', seed: 20 },
  NV018: { sex: 'm', age: 40, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.brown, beard: 'trim', outfit: 'TP015', expr: 'focused', seed: 21 },
  NV019: { group: [
    { sex: 'm', age: 26, skin: SKIN.fair, hair: 'crop', hairColor: HAIR.auburn, outfit: 'keeperKnit', x: -.75, ry: .2, seed: 22 },
    { sex: 'm', age: 43, build: 1.08, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.brown, beard: 'full', outfit: 'TP016', x: 0, seed: 23 },
    { sex: 'm', age: 64, skin: SKIN.fair, hair: 'receding', hairColor: HAIR.white, beard: 'trim', outfit: 'keeperOld', x: .75, ry: -.2, seed: 24 }] },
  NV020: { sex: 'm', age: 35, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.black, outfit: 'TP017', expr: 'focused', eye: '#1e1612', seed: 25 },
  NV021: { sex: 'f', age: 41, skin: SKIN.fair, hair: 'perm', hairColor: HAIR.black, eye: '#1e1612', outfit: 'jp84f', hold: { L: ['basket', [0, 0, 0], [0, 0, 0]] }, seed: 26 },
  NV022: { sex: 'm', age: 44, skin: SKIN.light, hair: 'combed', hairColor: HAIR.dark, outfit: 'TP019', expr: 'neutral', seed: 27 },
  NV023: { sex: 'f', age: 25, skin: SKIN.light, hair: 'bunLow', hairColor: HAIR.brown, outfit: 'TP020', expr: 'calm', seed: 28 },
  NV024: { group: [
    { sex: 'm', age: 26, skin: SKIN.light, hair: 'long', hairColor: HAIR.brown, outfit: 'TP021', x: -1.1, ry: .3, seed: 29, height: 1.8 },
    { sex: 'm', age: 28, skin: SKIN.brown, hair: 'curly', hairColor: HAIR.black, outfit: 'TP021b', x: -.55, ry: .15, seed: 30 },
    { sex: 'm', age: 25, skin: SKIN.fair, hair: 'short', hairColor: HAIR.blond, beard: 'moustache', outfit: 'TP021c', x: 0, seed: 31, height: 1.73 },
    { sex: 'm', age: 30, skin: SKIN.medium, hair: 'combed', hairColor: HAIR.dark, beard: 'trim', outfit: 'TP021d', x: .55, ry: -.15, seed: 32, build: 1.12 },
    { sex: 'm', age: 27, skin: SKIN.olive, hair: 'bob', hairColor: HAIR.chestnut, outfit: 'TP021e', x: 1.1, ry: -.3, seed: 33, height: 1.82, build: .92 }], wide: true },
  NV025: { sex: 'm', age: 13, kid: .55, height: 1.52, headScale: 1.08, build: .92, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.brown, outfit: 'TP022', seed: 34, expr: 'calm' },
  NV026: { sex: 'm', age: 47, build: 1.1, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.ash, beard: 'moustache', outfit: 'TP023', seed: 35, expr: 'focused' },
  NV027: { sex: 'f', age: 51, skin: SKIN.light, hair: 'bob', hairColor: HAIR.ash, outfit: 'TP024', glasses: 'big', seed: 36, expr: 'calm' },
  NV028: { sex: 'f', age: 41, skin: SKIN.brown, hair: 'bunLow', hairColor: HAIR.black, outfit: 'investigatorF', expr: 'focused', seed: 37 },
  NV029: { sex: 'm', age: 51, height: 1.86, skin: SKIN.light, hair: 'receding', hairColor: HAIR.dark, beard: 'full', outfit: 'frock', expr: 'focused', seed: 38 },
  NV030: { sex: 'm', age: 34, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.brown, beard: 'sideburns', outfit: 'TP025', seed: 39 },
  NV031: { sex: 'm', age: 30, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.chestnut, beard: 'moustache', outfit: 'TP026', seed: 40, expr: 'focused' },
  NV032: { sex: 'f', age: 24, skin: SKIN.pale, hair: 'bunLow', hairColor: HAIR.auburn, outfit: 'TP027', seed: 41, expr: 'worried' },
  NV033: { group: [
    { sex: 'm', age: 46, build: 1.08, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.brown, beard: 'full', outfit: 'townM', x: -.38, ry: .2, seed: 42 },
    { sex: 'f', age: 44, skin: SKIN.fair, hair: 'bun', hairColor: HAIR.chestnut, outfit: 'townF', x: .38, ry: -.2, seed: 43 }] },
  NV034: { sex: 'm', age: 41, skin: SKIN.light, hair: 'under-hat', hairColor: HAIR.dark, outfit: 'TP008', hold: { L: ['notebook', [0, -.02, .02], [-1.2, 0, 0]] }, poseAdd: { shoulderL: [-.55, 0, -.1], elbowL: [-1.1, 0, 0] }, expr: 'focused', seed: 44 },
  NV035: { group: [
    { sex: 'm', age: 17, kid: .2, height: 1.74, skin: SKIN.pale, hair: 'short', hairColor: HAIR.blond, outfit: 'TP028', x: -.36, ry: .2, seed: 45 },
    { sex: 'f', age: 16, kid: .25, height: 1.62, skin: SKIN.pale, hair: 'braids', hairColor: HAIR.blond, outfit: 'TP028f', x: .36, ry: -.2, seed: 46 }] },
  NV036: { sex: 'm', age: 46, skin: SKIN.pale, hair: 'under-hat', hairColor: HAIR.ash, outfit: 'fin60police', expr: 'focused', seed: 47 },
  NV037: { sex: 'm', age: 61, skin: SKIN.fair, hair: 'under-hat', hairColor: HAIR.grey, outfit: 'TP029', hold: { R: ['bag', [0, 0, 0], [0, 0, 0]] }, backOnly: true, seed: 48 },
  NV038: { group: [
    { sex: 'm', age: 40, skin: SKIN.light, hair: 'short', outfit: 'fam75m', x: -.75, seed: 49 },
    { sex: 'f', age: 37, skin: SKIN.light, hair: 'bob', outfit: 'fam75f', x: -.2, seed: 50 },
    { sex: 'm', age: 11, kid: .7, height: 1.42, headScale: 1.1, skin: SKIN.light, hair: 'short', outfit: 'fam75boy', x: .3, seed: 51 },
    { sex: 'f', age: 8, kid: 1, height: 1.28, headScale: 1.14, skin: SKIN.light, hair: 'braids', outfit: 'fam75girl', x: .72, seed: 52 }], silhouette: true, wide: true },
  NV039: { sex: 'f', age: 35, skin: SKIN.olive, hair: 'bunLow', hairColor: HAIR.dark, outfit: 'lab', glasses: 'wire', expr: 'focused', seed: 53 },
  NV040: { sex: 'm', age: 40, skin: SKIN.olive, hair: 'under-hat', hairColor: HAIR.black, beard: 'moustache', outfit: 'TP030', expr: 'focused', seed: 54 },
};

// dựng 1 nhân vật từ spec (dùng lại được cho HC: buildChar(K, CAST.NV011))
export function buildChar(K, spec, extra = {}) {
  const S = { ...spec, ...extra };
  const ch = makeHuman(K, S), H = ch.userData.H;
  const layers = typeof S.outfit === 'string' ? OUTFIT[S.outfit] : S.outfit;
  if (layers) dress(H, layers);
  if (S.glasses) dress(H, [{ t: 'glasses', type: S.glasses }]);
  if (S.props) for (const [t, o] of S.props) dress(H, [{ t, ...(o || {}) }]);
  if (S.hold) for (const side in S.hold) { const [t, p, r, o] = S.hold[side]; holdProp(ch, side, prop(K, t, o || {}), p, r); }
  if (S.pencil) { const pc = prop(K, 'pencil'); pc.position.set(.078, .07, -.005); pc.rotation.set(1.3, 0, .2); H.J.skull.add(pc); }
  H.base = S.poseAdd ? addPose(restOf(ch), S.poseAdd) : restOf(ch);
  pose(ch, H.base); setExpr(ch, S.expr || 'neutral');
  if (S.silhouette) { const sil = new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 1, transparent: true, opacity: .82 }); ch.traverse(o => { if (o.isMesh) o.material = sil; }); }
  return ch;
}

// preview: 2 mốc (3/4 trước + 3/4 sau) quay nhân vật; sàn + phông tối; ánh sáng phòng studio điện ảnh
export function showChars(K, spec, o = {}) {
  const root = new THREE.Group(), list = spec.group || [spec], chars = [];
  setLOD(list.length >= 5 ? .4 : list.length === 4 ? .55 : list.length === 3 ? .8 : 1);
  for (const s of list) { const c = buildChar(K, { ...s, silhouette: spec.silhouette || s.silhouette }); const g = new THREE.Group(); g.add(c); g.position.x = s.x || 0; g.userData.ry = s.ry || 0; root.add(g); chars.push(c); }
  lodSpheres(root); setLOD(1);
  root.add(stageFloor(K, { c: o.floor || '#2a2b2e' }), backdrop(K, { c: o.wall || '#1d2026' }));
  const wide = spec.wide, back = spec.backOnly, times = o.times || [0, 1];
  // mốc 0: toàn thân 3/4 (chừa ≥10% trên đầu sau letterbox); mốc 1: cận đầu–vai 3/4
  const full = o.view || (wide ? { pos: [1.6, 1.15, 6.6], aim: [0, .98, 0], fov: 34 } : list.length > 1 ? { pos: [1.5, 1.1, 5.4], aim: [0, .98, 0], fov: 32 } : { pos: [1.45, 1.1, 5.0], aim: [0, .98, 0], fov: 30 });
  const focus = chars[Math.floor((chars.length - 1) / 2)], hv = new THREE.Vector3();
  return { object: root, env: o.env || 'studio', floor: false, aper: 1.5, light: o.light, view: full, times,
    update(t, ctx) {
      const close = t >= .5 && !o.view, ang = back ? (close ? Math.PI / 2 + .35 : Math.PI + .6) : .42;
      root.children.forEach((g, i) => { if (!g.userData || g.userData.ry == null || !chars[i]) return; g.rotation.y = ang + (close ? 0 : g.userData.ry); });
      chars.forEach((c, i) => { const H = c.userData.H; pose(c, idlePose(c, .8 + i, H.base)); blink(c, 1.0 + i * .3); });
      const cam = ctx && ctx.camera; if (!cam) return;
      if (close) { root.updateMatrixWorld(true); focus.userData.H.J.head.getWorldPosition(hv); hv.y += .06;
        cam.fov = 30; cam.position.set(hv.x + .42, hv.y + .02, hv.z + 1.1); cam.lookAt(hv.x, hv.y - .08, hv.z); cam.updateProjectionMatrix(); }
      else { cam.fov = full.fov; cam.position.set(...full.pos); cam.lookAt(...full.aim); cam.updateProjectionMatrix(); }
    } };
}

export const ASSETS = {};
const NAMES = {
  NV001: 'Nhà nghiên cứu dẫn chuyện', NV002: 'Người leo núi nam Liên Xô 1959', NV003: 'Người leo núi nữ Liên Xô 1959', NV004: 'Nhân viên tìm kiếm Liên Xô', NV005: 'Cảnh sát Nam Úc 1948',
  NV006: 'Nhân chứng bãi biển Úc 1948', NV007: 'Du khách nữ bí ẩn 1970', NV008: 'Điều tra viên Na Uy 1970', NV009: 'Nông dân Bavaria 1920s', NV010: 'Người hầu gái Bavaria 1920s',
  NV011: 'Thám tử Mỹ 1960s–70s', NV012: 'Phóng viên tòa soạn Mỹ', NV013: 'Nhạc công jazz New Orleans 1919', NV014: 'Cư dân nữ New Orleans 1919', NV015: 'Kỹ thuật viên điện tử Brazil 1966',
  NV016: 'Cảnh sát Brazil 1966', NV017: 'Thủy thủ thế kỷ 19', NV018: 'Thuyền trưởng tàu buồm 1872', NV019: 'Người gác hải đăng Scotland 1900', NV020: 'Cảnh sát Nhật 1980s–2000',
  NV021: 'Người mua sắm Nhật 1984', NV022: 'Hành khách đeo kính râm 1971', NV023: 'Tiếp viên hàng không 1971', NV024: 'Thanh niên Mỹ 1978', NV025: 'Cậu bé Anh 1943',
  NV026: 'Cảnh sát Anh thời chiến', NV027: 'Dược sĩ Mỹ 1982', NV028: 'Điều tra viên Mỹ 1970s–2020s', NV029: 'Nhà phát minh Pháp 1890', NV030: 'Thị dân nam thế kỷ 19',
  NV031: 'Cảnh sát London 1888', NV032: 'Thị dân nữ thế kỷ 19', NV033: 'Cư dân thị trấn Mỹ 1880s–1910s', NV034: 'Điều tra viên Mỹ thập niên 1940', NV035: 'Thiếu niên cắm trại Phần Lan 1960',
  NV036: 'Cảnh sát Phần Lan 1960', NV037: 'Người đàn ông lớn tuổi Sligo 2009', NV038: 'Gia đình Mỹ chuyển nhà', NV039: 'Nhà khoa học phả hệ ADN 2022', NV040: 'Cảnh sát Ý 1970s–80s',
};
const ENV = { NV003: 'fog', NV004: 'fog', NV002: 'fog', NV038: 'fog', NV007: 'studio' };
ASSETS.NV099 = { name: 'debug mặt', build: K => showChars(K, globalThis.DBGSPEC || { sex: 'm', age: 30, skin: SKIN.light, hair: 'short', outfit: 'TP018', seed: 5 }, { view: { pos: [.35, 1.6, 1.1], aim: [0, 1.55, 0], fov: 30 }, times: [0] }) };
for (const id in CAST) ASSETS[id] = { name: NAMES[id], build: (K) => showChars(K, CAST[id], { env: ENV[id] }) };
