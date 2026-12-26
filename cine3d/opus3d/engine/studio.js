// opus3d studio: dựng renderer + scene + camera + đèn + vật liệu/hình học theo preset + hậu kỳ + lớp chữ.
// Một phim chỉ cần: const S = await createStudio({ style }); …dựng cảnh bằng S.mk/S.M/S.G…; window.render = t => { …; S.frame(); }
import * as THREE from 'three';
import { getPreset } from './presets/index.js';
import { makeMaterials } from './materials.js';
import { makeGeo, makeOutliner } from './geo.js';
import { makePost } from './post.js';
import { makeSky, loadHDRI } from './sky.js';
import { applyGrade } from './grades.js';

const FONT_FILES = {
  BeVietnamPro: [['BeVietnamPro-SemiBold.ttf', 600], ['BeVietnamPro-ExtraBold.ttf', 800]],
  Baloo2: [['Baloo2.ttf', '400 800']], PlayfairDisplay: [['PlayfairDisplay.ttf', '400 900']], Bangers: [['Bangers-Regular.ttf', 400]],
  Quicksand: [['Quicksand.ttf', '300 700']], CormorantGaramond: [['CormorantGaramond.ttf', '300 700']],
};

export async function createStudio({ style = 'stylized', W = innerWidth, H = innerHeight, kit = '_kit/', quality = 'final', grade = null } = {}) {
  const P = structuredClone(getPreset(style)); if (quality === 'fast' || quality === 'draft') P.lite = 1; if (grade) applyGrade(P, grade);
  const manager = new THREE.LoadingManager(); let pending = 0; const loaded = new Promise(r => { manager.onLoad = r; });
  manager.onStart = () => { pending++; };
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = { ACES: THREE.ACESFilmicToneMapping, AgX: THREE.AgXToneMapping, Neutral: THREE.NeutralToneMapping, none: THREE.NoToneMapping }[P.renderer.toneMapping] ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = P.renderer.exposure ?? 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = P.renderer.shadow === 'basic' ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, W / H, .1, 2500);
  scene.fog = new THREE.Fog('#c8d8e8', 40, 400);

  const M = makeMaterials(P, { texBase: kit + 'assets/tex/', manager });
  const G = makeGeo(P);
  const outline = makeOutliner(P);
  const sky = makeSky(P, scene);

  // —— đèn: nắng (bóng đổ) + bán cầu + fill + rim ——
  const sun = new THREE.DirectionalLight('#fff2d8', 3); sun.castShadow = true;
  sun.shadow.mapSize.set(P.renderer.shadowMap, P.renderer.shadowMap); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  sun.shadow.radius = P.renderer.shadowRadius ?? 3;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#bcd4ff', '#6a5a40', 1); scene.add(hemi);
  const fill = new THREE.DirectionalLight('#ffe0c0', .6); scene.add(fill, fill.target);
  const rim = new THREE.DirectionalLight('#ffd890', 1); scene.add(rim, rim.target);
  const sunDir = new THREE.Vector3(0, .3, -1).normalize();
  let shadowC = new THREE.Vector3(), shadowR = 12;
  const L = P.light;
  function light(o = {}) {
    if (o.sunDir) sunDir.copy(o.sunDir).normalize();
    if (o.sunColor) sun.color.set(o.sunColor); if (o.sunI != null) sun.intensity = o.sunI * L.sun;
    if (o.hemiSky) hemi.color.set(o.hemiSky); if (o.hemiGround) hemi.groundColor.set(o.hemiGround); if (o.hemiI != null) hemi.intensity = o.hemiI * L.hemi;
    if (o.fillDir) fill.position.copy(o.fillDir).normalize().multiplyScalar(50); if (o.fillColor) fill.color.set(o.fillColor); if (o.fillI != null) fill.intensity = o.fillI * L.fill;
    if (o.rimDir) rim.position.copy(o.rimDir).normalize().multiplyScalar(50); if (o.rimColor) rim.color.set(o.rimColor); if (o.rimI != null) rim.intensity = o.rimI * L.rim;
    if (o.fog) { scene.fog.color.set(o.fog.color); scene.fog.near = o.fog.near / (P.fog || 1); scene.fog.far = o.fog.far / (P.fog || 1); }
    if (o.exposure != null) renderer.toneMappingExposure = (P.renderer.exposure ?? 1) * o.exposure;
    if (o.shadow) { shadowC.copy(o.shadow.center); shadowR = o.shadow.radius; }
    sky.set({ sunDir, sunColor: o.skySun, zenith: o.zenith, horizon: o.horizon, ground: o.skyGround, glow: o.glow });
    // nắng đặt theo hướng, hộp bóng ôm vùng quan tâm (độ phân giải bóng tốt trên mọi shot)
    sun.position.copy(shadowC).addScaledVector(sunDir, 120); sun.target.position.copy(shadowC);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -shadowR; sc.right = sc.top = shadowR; sc.near = 1; sc.far = 300; sc.updateProjectionMatrix();
  }

  // —— HDRI cho photoreal ——
  let hdri = null;
  if (P.sky === 'hdri' || (P.light.env ?? 0) > 0) {
    const bg = await loadHDRI(renderer, kit + 'assets/hdri/' + (P.hdri || 'kloofendal_48d_partly_cloudy_puresky') + '_1k.hdr');
    const envH = P.envHdri ? await loadHDRI(renderer, kit + 'assets/hdri/' + P.envHdri + '_1k.hdr') : bg;
    scene.environment = envH.env; scene.environmentIntensity = P.light.env ?? 1;
    if (P.sky === 'hdri') { scene.background = bg.tex; scene.backgroundIntensity = 1; scene.backgroundBlurriness = 0; }
    hdri = { bg, env: envH };
  }

  // —— hậu kỳ ——
  const post = makePost(renderer, scene, camera, W, H, P, quality);
  if (quality === 'draft') { post.st.bloomOn = false; P.post.dof = 0; }

  // —— tạo mesh ——
  function mk(geo, mat, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); if (o.s != null) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
    m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
    if (o.name) m.name = o.name;
    if (o.outline !== false) outline(m, o.ow ?? 1); else m.userData.noOutline = true;
    if (o.parent) o.parent.add(m);
    return m;
  }
  const group = (o = {}) => { const g = new THREE.Group(); if (o.p) g.position.set(...o.p); if (o.r) g.rotation.set(...o.r); if (o.s != null) Array.isArray(o.s) ? g.scale.set(...o.s) : g.scale.setScalar(o.s); if (o.name) g.name = o.name; if (o.parent) o.parent.add(g); return g; };

  // —— máy quay ——
  const look = new THREE.Vector3();
  function cam({ pos, target, fov, focus, aper, roll = 0, maxCoc }) {
    camera.position.set(...pos); look.set(...target); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(look);
    if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    post.st.focus = focus ?? camera.position.distanceTo(look);
    if (aper != null) post.st.aper = aper; if (maxCoc != null) post.st.maxCoc = maxCoc;
  }

  // —— lớp chữ (DOM, chụp cùng khung hình) ——
  const css = Object.entries(FONT_FILES).map(([fam, files]) => files.map(([f, w]) => `@font-face{font-family:'${fam}';src:url('${kit}assets/fonts/${f}') format('truetype');font-weight:${w};font-display:block;}`).join('')).join('');
  const T = P.type;
  const st = document.createElement('style');
  st.textContent = css + `
    .o3-layer{position:fixed;inset:0;pointer-events:none;font-family:'${T.sub}',sans-serif}
    .o3-title{position:absolute;left:0;right:0;top:38%;text-align:center;font-family:'${T.title}',serif;font-weight:${T.titleWeight};color:#fff8ea;
      font-size:${Math.round(H * .13)}px;letter-spacing:${T.titleSpacing || '.02em'};text-transform:${T.titleCase === 'upper' ? 'uppercase' : 'none'};
      text-shadow:0 ${Math.round(H * .006)}px ${Math.round(H * .03)}px rgba(30,15,5,.65);${T.titleStroke ? `-webkit-text-stroke:${Math.round(H * .004)}px ${T.titleStroke};` : ''}line-height:1.05}
    .o3-kicker{display:block;font-family:'${T.sub}',sans-serif;font-weight:600;font-size:${Math.round(H * .028)}px;letter-spacing:.3em;text-transform:uppercase;margin-top:${Math.round(H * .02)}px;opacity:.92}
    .o3-sub{position:absolute;left:10%;right:10%;bottom:${Math.round(H * .075)}px;text-align:center;font-weight:${T.subWeight || 600};font-size:${Math.round(H * .041)}px;
      color:${T.subColor};text-shadow:${T.subShadow};line-height:1.3;${T.subStroke ? `-webkit-text-stroke:${Math.max(2, Math.round(H * .0028))}px ${T.subStroke};paint-order:stroke fill;` : ''}}
    .o3-title,.o3-title *{paint-order:stroke fill}
  `;
  document.head.appendChild(st);
  const layer = document.createElement('div'); layer.className = 'o3-layer';
  const titleEl = document.createElement('div'); titleEl.className = 'o3-title';
  const subEl = document.createElement('div'); subEl.className = 'o3-sub';
  layer.append(titleEl, subEl); document.body.appendChild(layer);
  const texts = [];
  const ui = {
    title(html, a = 1, y = 0, sc = 1) { titleEl.innerHTML = a > 0 ? html : ''; titleEl.style.opacity = a; titleEl.style.transform = `translateY(${y}px) scale(${sc})`; },
    sub(text) { if (subEl.textContent !== (text || '')) subEl.textContent = text || ''; },
  };
  // TEXTS cho readcheck: phụ đề kiểm qua .srt; tiêu đề báo ở đây
  window.TEXTS = () => { const r = []; if (titleEl.textContent && +titleEl.style.opacity > .98) { const b = titleEl.getBoundingClientRect(); r.push({ id: 'title', text: titleEl.textContent, x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }); } return r; };

  await Promise.all(Object.keys(FONT_FILES).map(f => document.fonts.load(`600 40px '${f}'`, 'Ăn một quả trả cục vàng')));

  function frame() { post.render(); }
  // —— cầu nối Blender: xuất cảnh hiện tại (sau render(t)) thành GLB + thông số máy quay/đèn ——
  window.__opus3dExport = async () => {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const hidden = [];
    scene.traverse(o => { if (o.visible && (o.isPoints || o.userData.fx || o.userData.isOutline || o === sky.dome || (o.material && o.material.isShaderMaterial))) { hidden.push(o); o.visible = false; } });
    const cc = camera.clone(); cc.name = 'opus3d_camera'; scene.add(cc);
    const glb = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true });
    scene.remove(cc); hidden.forEach(o => { o.visible = true; });
    const u8 = new Uint8Array(glb); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return { b64: btoa(bin), meta: { style: P.id, fov: camera.fov, focus: post.st.focus, aper: post.st.aper, exposure: renderer.toneMappingExposure,
      sunDir: sunDir.toArray(), sunColor: '#' + sun.color.getHexString(), sunI: sun.intensity, hemiI: hemi.intensity, hdri: P.hdri || P.envHdri || null, env: P.light.env ?? 0,
      fog: scene.fog ? { color: '#' + scene.fog.color.getHexString(), near: scene.fog.near, far: scene.fog.far } : null, W, H } };
  };
  async function ready() { if (pending) await loaded; await document.fonts.ready; renderer.compile(scene, camera); }

  return { THREE, P, renderer, scene, camera, M, G, mk, group, outline, sky, sun, hemi, fill, rim, light, cam, post, ui, frame, ready, hdri, W, H };
}
