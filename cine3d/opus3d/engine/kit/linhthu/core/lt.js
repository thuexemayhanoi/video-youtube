// Studio Linh Thú: createLT({ look: 'silver-bw' | 'inkwash' }) → S (studio của kit) + S.bw (hậu kỳ) + S.setLook + S.mood. S.frame(t) dựng khung.
import * as THREE from 'three';
import { createStudio } from '../../../studio.js';
import { makePostBW } from './postbw.js';
import { RIM, TIME } from './detail.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), hx = L => '#' + new THREE.Color().setScalar(Math.pow(L, 2.2)).getHexString();
// bầu sáng: key (hướng, độ mạnh), hemi, fill, rim (ngược sáng), nền trời trên/chân trời, sương {fog mật độ, fogTop cao độ mặt sương, fogL sáng, fogH độ dày}
export const MOODS = {
  mau:    { key: [.55, .75, .75], kI: 2.1, hI: .75, gL: .3, fI: .35, rim: [-.6, .5, -.9], rI: 2.6, zen: .34, hor: .62, gnd: .3, rimK: .4, post: { fog: .012, fogTop: .05, fogL: .5, fogH: .25, shaft: 0, hal: .2 } },
  ngay:   { key: [.5, .8, .6], kI: 2.6, hI: 1.1, gL: .5, fI: .4, rim: [-.5, .5, -1], rI: 1.6, zen: .5, hor: .86, gnd: .5, rimK: .3, post: { fog: .012, fogTop: .4, fogL: .82, fogH: .8, shaft: .1, hal: .18 } },
  nguoc:  { key: [-.25, .32, -1], kI: 4.2, hI: .55, gL: .25, fI: .3, rim: [.6, .5, -.8], rI: 1.6, zen: .22, hor: .74, gnd: .25, rimK: .7, sun: 1, post: { fog: .03, fogTop: .6, fogL: .62, fogH: .7, shaft: .5, hal: .34 } },
  dem:    { key: [-.5, .8, .35], kI: 1.5, hI: .34, gL: .16, fI: .16, rim: [.5, .5, -1], rI: 2.4, zen: .1, hor: .26, gnd: .1, rimK: .6, post: { fog: .03, fogTop: .3, fogL: .24, fogH: .5, shaft: .25, hal: .4 } },
  suong:  { key: [.3, .9, .3], kI: 1.3, hI: 1.3, gL: .5, fI: .3, rim: [-.4, .5, -1], rI: 1.3, zen: .66, hor: .8, gnd: .6, rimK: .35, post: { fog: .06, fogTop: 1.2, fogL: .8, fogH: 1.6, shaft: .15, hal: .2 } },
  phong:  { key: [.7, .6, .5], kI: 1.5, hI: .42, gL: .2, fI: .3, rim: [-.7, .4, -.6], rI: 1.6, zen: .06, hor: .1, gnd: .08, rimK: .45, post: { fog: .022, fogTop: 1.2, fogL: .34, fogH: 1.5, shaft: .3, hal: .42 } },
  nuoc:   { key: [.15, 1, .1], kI: 1.7, hI: .7, gL: .2, fI: .25, rim: [-.4, .7, -1], rI: 1.7, zen: .7, hor: .3, gnd: .07, rimK: .5, post: { fog: .05, fogTop: 30, fogL: .3, fogH: 20, shaft: .5, hal: .3 } },
};
export async function createLT({ look = 'silver-bw', W, H, kit = '_kit/', mood = 'mau', samples } = {}) {
  const S = await createStudio({ style: 'linhthu', kit, quality: 'draft', ...(W ? { W, H } : {}) }); S.renderer.shadowMap.type = THREE.PCFShadowMap; S.scene.fog = null; const bw = S.bw = makePostBW(S.renderer, S.scene, S.camera, S.W, S.H); S.LT = 1; let cur = {};
  S.mood = (id, o = {}) => { const m = { ...MOODS[id], ...o }; cur = m; const ink = S.look === 'inkwash';
    S.light({ sunDir: V3(...m.key), sunColor: hx(1), sunI: ink ? 1.5 : m.kI * .62, hemiSky: hx(1), hemiGround: hx(ink ? .8 : m.gL), hemiI: ink ? 2.1 : m.hI * .8, fillDir: V3(-m.key[0], .25, Math.abs(m.key[2]) + .4), fillColor: hx(1), fillI: ink ? .5 : m.fI, rimDir: V3(...m.rim), rimColor: hx(1), rimI: ink ? 0 : m.rI, zenith: hx(ink ? 1 : m.zen), horizon: hx(ink ? 1 : m.hor), skyGround: hx(ink ? 1 : m.gnd), skySun: hx(1), glow: ink ? 0 : m.sun ? 1.4 : .12, shadow: o.shadow || { center: V3(0, .8, 0), radius: 4 } });
    S.sky.set({ sunSize: m.sun && !ink ? .05 : 0 }); RIM.value = ink ? 0 : m.rimK; Object.assign(bw.st, { fog: .02, fogTop: 1, fogL: .5, fogH: .5, fogNoise: .5, fogS: 1, hal: .22, shaft: .35, expo: 1, contrast: .34, ...m.post, ...(o.post || {}) }); if (ink) { bw.st.fog = 0; bw.st.expo = o.inkExpo ?? 1; } bw.st.sun.set(...m.key); };
  S.setLook = id => { S.look = id; bw.st.mode = id === 'inkwash' ? 'ink' : 'bw'; }; S.setLook(look); S.mood(mood);
  S.frame = (t = 0) => { TIME.value = t; bw.st.t = t; bw.render(); }; S.curMood = () => cur; return S;
}
// đếm tam giác một vật (InstancedMesh nhân số bản)
export const tris = o => { let n = 0; o.traverse(m => { if (m.isMesh && m.visible !== false && m.material?.colorWrite !== false && m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return Math.round(n); };

// bảng mẫu dạng thân: con đầu đứng một mình cho 3 góc + động tác, ô cuối cả dàn
export function dan(S, F, anims, gap = 1.4, o = {}) { const g = new THREE.Group(), n = F.length, L = F.map((f, i) => { const a = f(S), h = new THREE.Group(); const rw = Math.ceil(n / (n > 5 ? 2 : 1)), row = Math.floor(i / rw); h.position.set((i % rw - (rw - 1) / 2) * gap + (row ? gap * .5 : 0), 0, -row * gap * 1.6); h.rotation.y = o.quay ?? .8; h.add(a.root); g.add(h); return a; }), H = L.map(a => a.root.parent); const p0 = H[0].position.x, z0 = H[0].position.z; return { root: g, one: L[0], anims: [...anims, { ...(anims[0].act ? { act: anims[0].act, t: anims[0].t, map: anims[0].map } : { act: anims[0] }), nhan: 'cả dàn', ho: 1, az: 0, el: .3, ...(o.ho || {}) }], ...o, pose(act, t, v = {}) { H.forEach((h, i) => { h.visible = !!v.ho || !i; }); H[0].position.x = v.ho ? p0 : 0; H[0].rotation.y = v.ho ? o.quay ?? .8 : 0; L.forEach((a, i) => { if (H[i].visible) a.pose(v.map ? v.map[i] : act, t, v); }); } }; }
