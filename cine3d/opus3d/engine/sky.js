// Bầu trời: vòm gradient có mặt trời + quầng (stylized/lowpoly), phân dải (cel), vẽ tay (clay), HDRI (photoreal).
import * as THREE from 'three';

export function makeSky(P, scene) {
  const mode = P.sky;
  const u = {
    zen: { value: new THREE.Color('#4a78c8') }, hor: { value: new THREE.Color('#ffc890') }, gnd: { value: new THREE.Color('#b8a08a') },
    sunDir: { value: new THREE.Vector3(0, .2, -1).normalize() }, sunCol: { value: new THREE.Color('#fff0c8') },
    sunSize: { value: .035 }, glow: { value: .5 }, bands: { value: mode === 'bands' ? 4 : 0 }, paint: { value: mode === 'painted' ? 1 : 0 },
    horK: { value: 2.2 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 zen, hor, gnd, sunDir, sunCol; uniform float sunSize, glow, bands, paint, horK;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir); float y = d.y;
        float k = pow(clamp(1. - max(y, 0.), 0., 1.), horK);
        if (bands > 0.) k = floor(k * bands + .5) / bands;
        vec3 c = mix(zen, hor, k);
        if (y < 0.) c = mix(hor, gnd, clamp(-y * 6., 0., 1.));
        float s = dot(d, normalize(sunDir));
        float g = pow(max(s, 0.), 8.) * glow + pow(max(s, 0.), 64.) * glow * .8;
        if (bands > 0.) g = (pow(max(s, 0.), 60.) > .5 ? .8 : (pow(max(s, 0.), 14.) > .55 ? .3 : 0.)) * glow;
        c += sunCol * g;
        float disc = smoothstep(1. - sunSize * .02, 1. - sunSize * .016, s);
        c = mix(c, sunCol * 1.6, disc);
        if (paint > 0.) { float b = n2(d.xz * 14. + d.y * 9.) * .6 + n2(d.xz * 40.) * .4; c *= .94 + .1 * b; }
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat);
  dome.renderOrder = -10; dome.frustumCulled = false; dome.userData.noOutline = true;
  if (mode !== 'hdri') scene.add(dome);
  const api = {
    dome, u, mode,
    set({ zenith, horizon, ground, sunDir, sunColor, glow, sunSize }) {
      if (zenith) u.zen.value.set(zenith); if (horizon) u.hor.value.set(horizon); if (ground) u.gnd.value.set(ground);
      if (sunDir) u.sunDir.value.copy(sunDir).normalize(); if (sunColor) u.sunCol.value.set(sunColor);
      if (glow != null) u.glow.value = glow; if (sunSize != null) u.sunSize.value = sunSize;
    },
  };
  return api;
}

// HDRI (equirect .hdr) cho nền và/hoặc ánh sáng môi trường
export async function loadHDRI(renderer, url) {
  const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
  const tex = await new RGBELoader().loadAsync(url);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(tex).texture; pm.dispose();
  return { tex, env };
}
