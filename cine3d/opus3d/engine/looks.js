// LOOK điện ảnh (OPUSCAR 98 / Lemo-Opuscar) phủ lên một preset của kit: ánh sáng, màu nhân vật, hậu kỳ stylize (engine/postx.js), phụ đề.
// Dùng: import { LOOKS, applyLook } from './_kit/engine/looks.js'; const L = applyLook(S, 'gongbi'); const post = makePostX(..., L.post)
// Id: rembrandt (#45) · gongbi (#60) · hamlet (#21) · deakins (#80) · inkwash (Lemo ink-wash). Mỗi look ghi base = preset nên dùng cùng.
import * as THREE from 'three';
// 5 phong cách điện ảnh cho cùng một cảnh: preset nền của kit + ánh sáng + màu nhân vật + hậu kỳ + phụ đề + bảng nhạc cụ.
export const LOOKS = {
  rembrandt: {
    n: 1, name: 'Rembrandt Top-Light · Sơn dầu', origin: 'OPUSCAR 98 #45 · Rembrandt Top-Light Oil Painting',
    base: 'photoreal', tone: 'ACES', exposure: 1.0, shadows: 'pcfsoft', env: .015,
    chua: { robe: '#6c1812', patternGold: '#a8782c' }, quynh: { robe: '#25302f' },
    sky: '#ffb45a', fog: null,
    post: { stylize: 'oil', oilR: 5, oilStep: 1.9, dof: 1, taps: 28, bloom: [.18, .45, 1.1],
      grade: { sat: .84, contrast: .26, warm: .55, vignette: .72, lift: [.006, .003, 0], tint: [1.02, .98, .9] } },
    sub: { font: "'CormorantGaramond',serif", weight: 600, size: .046, color: '#f2e2bf', shadow: '0 2px 14px rgba(10,5,2,.95)', italic: false, band: 'rgba(16,8,3,.5)' },
    music: 'rembrandt',
  },
  gongbi: {
    n: 2, name: 'Gongbi · Cung đình trên lụa', origin: 'OPUSCAR 98 #60 · Gongbi Court Painting on Silk',
    base: 'cel', tone: 'none', exposure: 1.0, shadows: 'off', env: 0, outline: { width: .0017, color: '#3a2416' },
    chua: { robe: '#c23a22', patternGold: '#e0b850' }, quynh: { robe: '#2c5a9a' },
    sky: '#d9c49a', fog: { color: '#d8c49a', near: 9, far: 30 },
    post: { stylize: 'silk', dof: .15, taps: 16, bloom: [0, 0, 1], grade: { sat: .9, contrast: .02, warm: .12, vignette: 0, lift: [.02, .015, .005] } },
    sub: { font: "'BeVietnamPro',sans-serif", weight: 600, size: .039, color: '#3a2416', shadow: 'none', italic: false, band: 'rgba(232,214,176,.86)' },
    music: 'gongbi',
  },
  hamlet: {
    n: 3, name: 'Deep-Focus Fog · Trắng đen', origin: 'OPUSCAR 98 #21 · Deep-Focus Fog Castle, 3D B&W',
    base: 'photoreal', tone: 'ACES', exposure: 1.05, shadows: 'pcfsoft', env: .35,
    chua: { robe: '#5a4a40', patternGold: '#b8a890' }, quynh: { robe: '#30363a' },
    sky: '#f0f0ec', fog: { color: '#b4b5b1', near: 1.2, far: 11 },
    post: { stylize: 'bwkey', dof: .35, taps: 20, bloom: [.32, .5, .85], grade: { sat: 1, contrast: .32, warm: 0, vignette: .45, lift: [0, 0, 0] } },
    sub: { font: "'BeVietnamPro',sans-serif", weight: 600, size: .039, color: '#f4f4f2', shadow: '0 2px 10px rgba(0,0,0,.9)', italic: false, spacing: '.04em', band: 'rgba(0,0,0,.42)' },
    music: 'hamlet',
  },
  deakins: {
    n: 4, name: 'Dusk Light · Nắng chiều', origin: 'OPUSCAR 98 #80 · 3D Dusk, Deakins Light',
    base: 'photoreal', tone: 'Neutral', exposure: 1.0, shadows: 'pcfsoft', env: .18,
    chua: { robe: '#7a2018', patternGold: '#b88a3a' }, quynh: { robe: '#2a4250' },
    sky: '#e0aa6a', fog: { color: '#8a6a50', near: 6, far: 40 },
    post: { stylize: 'none', dof: 1, taps: 28, bloom: [.22, .5, .95], grade: { sat: .74, contrast: .16, warm: .32, vignette: .38, lift: [.006, .004, 0] } },
    sub: { font: "'BeVietnamPro',sans-serif", weight: 600, size: .039, color: '#f6ecda', shadow: '0 2px 12px rgba(0,0,0,.85)', italic: false },
    music: 'deakins',
  },
  inkwash: {
    n: 5, name: 'Thủy mặc · Ink Wash 3D', origin: 'Lemo-Opuscar · Chinese Ink Wash (styles/ink-wash)',
    base: 'cel', tone: 'none', exposure: 1.0, shadows: 'off', env: 0, outline: { width: .0016, color: '#141414' }, step: 12,
    chua: { robe: '#5a524c', patternGold: '#8a8278' }, quynh: { robe: '#1e1e1e' }, paperLift: .5,
    sky: '#ffffff', fog: { color: '#ffffff', near: 7, far: 22 },
    post: { stylize: 'ink', dof: 0, taps: 8, bloom: [0, 0, 1], mist: [3.2, 7.5], grade: { sat: 1, contrast: .05, warm: 0, vignette: 0, lift: [0, 0, 0] } },
    sub: { font: "'CormorantGaramond',serif", weight: 600, size: .046, color: '#1c1916', shadow: '0 0 8px rgba(242,236,222,.9)', italic: true, seal: true },
    music: 'inkwash',
  },
};

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// bảng đèn cho nội thất (nhà gỗ engine/kit/court.js); phim khác có thể ghi đè
export const RIGS = {
  rembrandt: { sunDir: V3(1, .25, .2), sunColor: '#ffb060', sunI: .25, hemiSky: '#3a2414', hemiGround: '#120a05', hemiI: .08, fillDir: V3(.2, .5, 1), fillColor: '#ffcf9a', fillI: .16,
    rimDir: V3(.9, .4, -.6), rimColor: '#ffb060', rimI: .45, lantern: .22 },
  gongbi: { sunDir: V3(.3, 1, .6), sunColor: '#ffffff', sunI: .55, hemiSky: '#fff6e6', hemiGround: '#d8c8a8', hemiI: 1.55, fillDir: V3(-.5, .3, 1), fillColor: '#fff4e0', fillI: .55,
    rimDir: V3(0, .5, -1), rimColor: '#ffffff', rimI: 0, lantern: 0 },
  hamlet: { sunDir: V3(1, .55, .15), sunColor: '#f2f4f6', sunI: 2.1, hemiSky: '#d8dce0', hemiGround: '#4a4844', hemiI: .7, fillDir: V3(-.3, .4, 1), fillColor: '#e8ecf0', fillI: .35,
    rimDir: V3(.6, .5, -.8), rimColor: '#ffffff', rimI: .9, lantern: .25 },
  deakins: { sunDir: V3(1, .045, .32), sunColor: '#ffa860', sunI: 5.2, hemiSky: '#8a98a8', hemiGround: '#3a2a20', hemiI: .32, fillDir: V3(-.3, .3, 1), fillColor: '#9ab0c8', fillI: .16,
    rimDir: V3(.9, .2, -.4), rimColor: '#ffb070', rimI: .6, lantern: 1.0 },
  inkwash: { sunDir: V3(.4, .9, .7), sunColor: '#ffffff', sunI: .9, hemiSky: '#ffffff', hemiGround: '#c8c8c8', hemiI: 1.25, fillDir: V3(-.5, .3, 1), fillColor: '#ffffff', fillI: .5,
    rimDir: V3(0, .5, -1), rimColor: '#ffffff', rimI: 0, lantern: 0 },
};
// áp look lên studio đã tạo (createStudio({ style: LOOKS[id].base })): renderer, bóng, môi trường, sương, viền, đèn
export function applyLook(S, id, o = {}) {
  const LK = LOOKS[id]; if (!LK) throw new Error('look? ' + id);
  const { renderer, scene } = S;
  Object.assign(S.P.light, { sun: 1, hemi: 1, fill: 1, rim: 1 });
  renderer.toneMapping = { ACES: THREE.ACESFilmicToneMapping, Neutral: THREE.NeutralToneMapping, none: THREE.NoToneMapping }[LK.tone];
  renderer.toneMappingExposure = LK.exposure;
  renderer.shadowMap.enabled = LK.shadows !== 'off';
  renderer.shadowMap.type = LK.shadows === 'basic' ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  scene.environmentIntensity = LK.env; scene.background = new THREE.Color(LK.sky);
  scene.fog = LK.fog ? new THREE.Fog(LK.fog.color, LK.fog.near, LK.fog.far) : null;
  if (LK.outline) scene.traverse(m => { if (m.userData?.isOutline && m.material?.uniforms) { m.material.uniforms.width.value = LK.outline.width; m.material.uniforms.color.value.set(LK.outline.color); } });
  return { ...LK, id, rig: RIGS[id] };
}
