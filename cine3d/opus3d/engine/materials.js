// Nhà máy vật liệu: một "kind" (skin, cloth, bark…) + màu gốc → vật liệu đúng phong cách preset.
// Nhờ vậy cùng một mô hình nhân vật/bối cảnh đổi được 5 phong cách chỉ bằng ?style=…
import * as THREE from 'three';

// đặc tính vật lý cơ bản theo loại bề mặt
const KIND = {
  skin:    { rough: .55, sheen: .35 },
  cloth:   { rough: .92, sheen: .5, tex: 'fabric_pattern_07', rep: 3, texNorOnly: true },
  hair:    { rough: .45 },
  wood:    { rough: .8, tex: 'wood_planks_grey', rep: 1 },
  bark:    { rough: .9, tex: 'bark_brown_02', rep: 1.5 },
  thatch:  { rough: .95, tex: 'thatch_roof_angled', rep: 1.2 },
  ground:  { rough: .95, tex: 'aerial_grass_rock', rep: 10 },
  mud:     { rough: .95, tex: 'brown_mud_leaves_01', rep: 6 },
  stone:   { rough: .85, tex: 'rock_face', rep: 1 },
  leaf:    { rough: .6, sheen: .2 },
  grass:   { rough: .7 },
  fruit:   { rough: .32, clearcoat: .5 },
  gold:    { rough: .22, metal: 1 },
  feather: { rough: .5, sheen: .6 },
  beak:    { rough: .35, clearcoat: .4 },
  eye:     { rough: .08, clearcoat: 1 },
  pupil:   { rough: .1, clearcoat: 1 },
  cloud:   { rough: 1 },
  water:   { rough: .12 },
  ceramic: { rough: .3, clearcoat: .6 },
  emissive:{ rough: 1 },
};

export function makeMaterials(P, { texBase = '_kit/assets/tex/', manager } = {}) {
  const cache = new Map(), texCache = new Map();
  const loader = new THREE.TextureLoader(manager);
  const grad = (() => {   // gradient 3 bậc cho cel
    const d = new Uint8Array([112, 112, 112, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  })();
  const tex = (name, kind, rep, srgb) => {
    const key = name + kind + rep; if (texCache.has(key)) return texCache.get(key);
    const t = loader.load(texBase + name + '_' + kind + '.jpg');
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t); return t;
  };
  const tone = hex => {   // biến đổi màu theo bảng màu preset
    const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
    const p = P.palette || {};
    c.setHSL(hsl.h, Math.min(1, hsl.s * (p.sat ?? 1)), Math.min(1, hsl.l + (p.light ?? 0)));
    if (p.mixWhite) c.lerp(new THREE.Color('#ffffff'), p.mixWhite);
    return c;
  };
  // vân vân tay đất sét: nhiễu pháp tuyến theo vị trí object-space
  const clayBump = (m, amt) => {
    m.onBeforeCompile = s => {
      s.uniforms.clayAmt = { value: amt };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vClayP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClayP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vClayP; uniform float clayAmt;
        float cH(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
        float cN(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vClayP * 38.; vec3 b = vec3(cN(q), cN(q + 17.3), cN(q + 41.7)) - .5;
          vec3 q2 = vClayP * 9.; b += .6 * (vec3(cN(q2), cN(q2 + 5.1), cN(q2 + 9.7)) - .5);
          normal = normalize(normal + clayAmt * b); }`);
    };
    m.customProgramCacheKey = () => 'clay' + amt;
  };

  function M(kind, hex = '#ffffff', o = {}) {
    const key = kind + '|' + hex + '|' + JSON.stringify(o);
    if (cache.has(key)) return cache.get(key);
    const k = KIND[kind] || { rough: .7 }, c = tone(hex);
    const side = o.side ?? (kind === 'leaf' || kind === 'feather' ? THREE.DoubleSide : THREE.FrontSide);
    const emis = o.emissive ?? (kind === 'emissive' ? 1 : 0);
    let m;
    const S = P.shading;
    if (kind === 'emissive' || o.unlit) {
      m = new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(o.boost ?? 1), side, fog: o.fog ?? true });
    } else if (S === 'toon') {
      m = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, side });
      if (kind === 'gold') { m.emissive = tone('#a8740c'); m.emissiveIntensity = .35; }
      if (kind === 'eye' || kind === 'pupil') m = new THREE.MeshBasicMaterial({ color: c, side });
    } else if (S === 'flat') {
      m = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: Math.max(.7, k.rough), metalness: (k.metal || 0) * .55, side });
      if (kind === 'gold') { m.emissive = tone('#c48a10'); m.emissiveIntensity = .25; }
    } else if (S === 'smooth') {
      if (k.sheen || k.clearcoat || k.metal) {
        m = new THREE.MeshPhysicalMaterial({ color: c, roughness: k.rough, metalness: k.metal || 0, sheen: k.sheen || 0, sheenRoughness: .5,
          sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), .4), clearcoat: k.clearcoat || 0, clearcoatRoughness: .25, side });
      } else m = new THREE.MeshStandardMaterial({ color: c, roughness: k.rough, metalness: k.metal || 0, side });
      if (kind === 'gold') { m.emissive = tone('#8a5a06'); m.emissiveIntensity = .25; }
    } else if (S === 'soft') {   // Linh Thú: MeshStandard rút gọn cho CPU
      m = new THREE.MeshStandardMaterial({ color: c, roughness: k.metal ? .42 : Math.max(.25, k.rough), metalness: k.metal ? .35 : 0, side });
    } else if (S === 'clay') {
      const glossy = kind === 'eye' || kind === 'pupil';
      m = new THREE.MeshPhysicalMaterial({ color: c, roughness: glossy ? .15 : .62, metalness: kind === 'gold' ? .55 : 0,
        sheen: glossy ? 0 : .55, sheenRoughness: .45, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), .35),
        clearcoat: glossy ? 1 : .06, clearcoatRoughness: .5, side });
      if (!glossy && kind !== 'cloud' && kind !== 'water') clayBump(m, kind === 'gold' ? .08 : .2);
      if (kind === 'gold') { m.emissive = tone('#7a4c08'); m.emissiveIntensity = .3; }
    } else {   // pbr
      m = new THREE.MeshPhysicalMaterial({ color: c, roughness: k.rough, metalness: k.metal || 0, sheen: k.sheen || 0, sheenRoughness: .45,
        sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), .3), clearcoat: k.clearcoat || 0, clearcoatRoughness: .2, side,
        envMapIntensity: P.light.env ?? 1 });
      if (k.tex && !o.noTex) {
        const rep = (o.rep ?? 1) * (k.rep ?? 1);
        if (!k.texNorOnly) { m.map = tex(k.tex, 'diff', rep, true); m.color = c.clone().lerp(new THREE.Color('#ffffff'), .55); }
        m.normalMap = tex(k.tex, 'nor', rep); m.normalScale = new THREE.Vector2(o.nor ?? 1, o.nor ?? 1);
        m.roughnessMap = tex(k.tex, 'rough', rep);
      }
      if (kind === 'skin') { m.sheen = .3; m.roughness = .48; }
    }
    if (emis && m.emissive) { m.emissive = c.clone(); m.emissiveIntensity = emis; }
    if (o.vertexColors) m.vertexColors = true;
    if (o.transparent || o.opacity != null) { m.transparent = true; m.opacity = o.opacity ?? 1; m.depthWrite = o.depthWrite ?? false; }
    if (o.fog === false) m.fog = false;
    m.userData.kind = kind;
    cache.set(key, m); return m;
  }
  M.tone = tone; M.grad = grad;
  return M;
}
