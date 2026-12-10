// The five Cine3D looks. A look decides HOW things are drawn (materials, geometry detail, outlines, light rig, frame stepping,
// post-processing); sets, characters and shots decide WHAT is drawn. Swapping the look of a film is one field in film.json.
// Preset parameters are mirrored in cine3d/presets/<look>.json (the human-readable style prompt + numbers).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rng } from './util.js';

const texCache = {};
function canvasTex(key, w, h, draw, repeat = 1, srgb = false) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return (texCache[key] = t);
}
// thumb-print / sculpting-tool bumps for clay
const clayBump = () => canvasTex('clayBump', 512, 512, (g, w, h) => {
  const r = rng(7); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 26, v = 110 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${v},${v},${v},.35)`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(90,90,90,.25)'; g.lineWidth = 1.2;
  for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 8 + r() * 20; g.beginPath(); g.arc(x, y, l, a, a + 1.2); g.stroke(); }
}, 2);
const clayMottle = () => canvasTex('clayMottle', 256, 256, (g, w, h) => {
  const r = rng(11); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { const v = 215 + r() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 14, 0, 7); g.fill(); }
}, 2, true);
const toonRamp = steps => canvasTex('ramp' + steps.join(), steps.length, 1, (g) => { steps.forEach((v, i) => { const c = Math.round(v * 255); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(i, 0, 1, 1); }); });

// inverted-hull outline: a back-face copy pushed out along the normals (works with flat or smooth normals, follows the mesh)
export function addOutline(mesh, width, color = 0x14110f) {
  if (!width || !mesh.geometry) return;
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.uniforms.uW = { value: width }; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * uW;'); };
  const o = new THREE.Mesh(mesh.geometry, m); o.name = 'outline'; o.castShadow = false; o.receiveShadow = false; o.raycast = () => {}; mesh.add(o);
}

const base = {
  fps: null,            // null = smooth; 12 = animate on twos (stop motion)
  boil: 0,              // per-frame positional jitter of hand-animated puppets (m)
  seg: 1,               // geometry detail multiplier
  flat: false,          // flat shading
  outline: 0,           // inverted-hull outline width (m)
  tone: THREE.ACESFilmicToneMapping, exposure: 1,
  shadow: { size: 2048, radius: 4, bias: -0.0004 },
  env: 0,               // RoomEnvironment reflections intensity (0 = none)
  post: { dof: { aper: 2, taps: 32, max: 10 }, bloom: [0.25, 0.5, 0.85], ao: false,
          grade: { contrast: .08, sat: 1.05, warm: .1, lift: [0, 0, 0], vignette: .3, grain: .025, letterbox: 0, ca: 0 } },
};

export const LOOKS = {
  // Feature-animation look: soft PBR, sheen cloth, warm key + cool rim, haze, shallow depth of field, 2.39:1 bars.
  stylized: { ...base, id: 'stylized', env: .35, exposure: 1.05,
    post: { dof: { aper: 22, taps: 32, max: 14 }, bloom: [0.35, 0.6, 0.8], ao: false,
      grade: { contrast: .12, sat: 1.12, warm: .25, lift: [.01, .005, .02], vignette: .38, grain: .02, letterbox: .12, ca: .6 } } },
  // Faceted low-poly: flat shading, few segments, vertex-colour palette, soft fog, tilt-shift depth of field.
  lowpoly: { ...base, id: 'lowpoly', seg: .35, flat: true, env: .15, exposure: 1.0,
    post: { dof: { aper: 30, taps: 28, max: 12 }, bloom: [0.2, 0.4, 0.9], ao: false,
      grade: { contrast: .06, sat: 1.18, warm: .12, lift: [.02, .02, .035], vignette: .25, grain: .012, letterbox: 0, ca: 0 } } },
  // Cel-shaded anime 3D: 3-step toon ramp, ink outlines, saturated sky, crisp (little blur), speed lines from the film.
  celshaded: { ...base, id: 'celshaded', outline: .018, tone: THREE.NoToneMapping, exposure: 1, shadow: { size: 2048, radius: 1, bias: -0.0006 },
    post: { dof: { aper: 0, taps: 0, max: 0 }, bloom: [0.18, 0.3, 0.95], ao: false,
      grade: { contrast: .05, sat: 1.15, warm: 0, lift: [0, 0, 0], vignette: .12, grain: 0, letterbox: 0, ca: 0 } } },
  // Stop-motion clay: thumb-printed matte plasticine, on twos (12 fps), boil, warm practicals, miniature depth of field.
  claymation: { ...base, id: 'claymation', fps: 12, boil: .0035, seg: .8, env: .1, exposure: 1.02,
    post: { dof: { aper: 34, taps: 32, max: 16 }, bloom: [0.15, 0.4, 0.9], ao: false,
      grade: { contrast: .1, sat: 1.08, warm: .3, lift: [.015, .01, 0], vignette: .42, grain: .03, letterbox: 0, ca: 0 } } },
  // Photoreal CGI: physical materials, studio environment light, ambient occlusion, real lens depth of field.
  photoreal: { ...base, id: 'photoreal', env: 1, exposure: .95, tone: THREE.AgXToneMapping, shadow: { size: 4096, radius: 6, bias: -0.0002 },
    post: { dof: { aper: 26, taps: 36, max: 16 }, bloom: [0.12, 0.5, 0.95], ao: true,
      grade: { contrast: .04, sat: 1.0, warm: .05, lift: [0, 0, 0], vignette: .22, grain: .012, letterbox: 0, ca: .25 } } },
};

// material factory per look. kind: skin cloth hair metal plastic glass screen eye pupil dark ground foliage wood stone water emissive paper
export function makeMat(look, kind, color, o = {}) {
  const c = new THREE.Color(color); const L = look.id;
  if (kind === 'screen' || kind === 'emissive') return new THREE.MeshBasicMaterial({ color: c, toneMapped: kind !== 'screen' });
  if (kind === 'eye') return L === 'celshaded' ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: .15 });
  if (kind === 'pupil') return new THREE.MeshStandardMaterial({ color: c, roughness: .05, metalness: 0 });
  if (L === 'celshaded') {
    const m = new THREE.MeshToonMaterial({ color: c, gradientMap: toonRamp(kind === 'skin' ? [.74, .9, 1] : [.5, .78, 1]) });
    if (kind === 'glass') { m.transparent = true; m.opacity = .45; } return m;
  }
  if (L === 'claymation') {
    if (kind === 'glass') return new THREE.MeshPhysicalMaterial({ color: c, roughness: .05, transmission: .0, transparent: true, opacity: .5 });
    return new THREE.MeshStandardMaterial({ color: c, roughness: kind === 'metal' ? .45 : .78, metalness: kind === 'metal' ? .3 : 0,
      map: clayMottle(), bumpMap: clayBump(), bumpScale: o.bump ?? 1.6 });
  }
  if (L === 'lowpoly') {
    return new THREE.MeshStandardMaterial({ color: c, roughness: kind === 'water' ? .35 : kind === 'metal' ? .4 : .92, metalness: kind === 'metal' ? .3 : 0,
      flatShading: true, transparent: kind === 'water' || kind === 'glass', opacity: kind === 'water' ? .88 : kind === 'glass' ? .5 : 1 });
  }
  // stylized + photoreal: physical
  const P = { color: c, roughness: .55, metalness: 0 };
  switch (kind) {
    case 'skin': Object.assign(P, { roughness: L === 'photoreal' ? .5 : .62, sheen: .3, sheenColor: new THREE.Color(0xffb8a0), sheenRoughness: .6 }); break;
    case 'cloth': Object.assign(P, { roughness: .85, sheen: 1, sheenColor: c.clone().lerp(new THREE.Color(1, 1, 1), .45), sheenRoughness: .5 }); break;
    case 'hair': Object.assign(P, { roughness: .45, sheen: .6, sheenColor: c.clone().lerp(new THREE.Color(1, .9, .8), .5), clearcoat: .2 }); break;
    case 'metal': Object.assign(P, { roughness: o.rough ?? .28, metalness: 1 }); break;
    case 'plastic': Object.assign(P, { roughness: o.rough ?? .32, clearcoat: .6, clearcoatRoughness: .2 }); break;
    case 'glass': Object.assign(P, { roughness: .03, transmission: 1, thickness: .02, ior: 1.45, transparent: true }); break;
    case 'water': Object.assign(P, { roughness: .08, transmission: .3, transparent: true, opacity: .9 }); break;
    case 'foliage': Object.assign(P, { roughness: .7, sheen: .5, sheenColor: c.clone().lerp(new THREE.Color(1, 1, .6), .4) }); break;
    case 'wood': Object.assign(P, { roughness: .6 }); break;
    case 'stone': Object.assign(P, { roughness: .9 }); break;
    case 'ground': Object.assign(P, { roughness: .95 }); break;
    case 'dark': Object.assign(P, { roughness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .4 }); break;
  }
  if (o.emissive) { P.emissive = new THREE.Color(o.emissive); P.emissiveIntensity = o.ei ?? 1; }
  return new THREE.MeshPhysicalMaterial(P);
}

// geometry helpers that honour the look's detail level
export function segs(look, n) { return Math.max(3, Math.round(n * look.seg)); }

export function setupRenderer(renderer, scene, look) {
  renderer.toneMapping = look.tone; renderer.toneMappingExposure = look.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = look.id === 'celshaded' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  if (look.env > 0) {
    const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), .04).texture;
    scene.environment = env; scene.environmentIntensity = look.env;
  }
}

// a sun + sky/ground fill + optional rim; colours come from the set, the softness from the look
export function lightRig(scene, look, L) {
  const g = new THREE.Group(); scene.add(g);
  const hemi = new THREE.HemisphereLight(L.sky ?? 0xbfd6ff, L.ground ?? 0x5a4a3a, L.fill ?? .6); g.add(hemi);
  const sun = new THREE.DirectionalLight(L.sun ?? 0xfff0d8, L.sunI ?? 2.6); sun.position.set(...(L.sunDir ?? [5, 9, 4]));
  sun.castShadow = true; const s = look.shadow; sun.shadow.mapSize.set(s.size, s.size); sun.shadow.radius = s.radius; sun.shadow.bias = s.bias;
  const e = L.shadowExtent ?? 14; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: .5, far: 80 });
  sun.shadow.normalBias = .02; g.add(sun); g.add(sun.target); if (L.sunTarget) sun.target.position.set(...L.sunTarget);
  if (L.rim) { const rim = new THREE.DirectionalLight(L.rim, L.rimI ?? 1.4); rim.position.set(...(L.rimDir ?? [-6, 5, -8])); g.add(rim); }
  return { group: g, sun, hemi };
}
