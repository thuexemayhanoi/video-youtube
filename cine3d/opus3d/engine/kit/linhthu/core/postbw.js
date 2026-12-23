// A02 · Hậu kỳ đen trắng điện ảnh + thủy mặc cho phim Linh Thú (một lượt gộp, nhẹ trên CPU):
// scene (MSAA, HalfFloat, độ sâu) → 1/4: vùng sáng + tia sáng từ mặt trời → mờ 2 chiều (halation) → gộp: sương thể tích theo độ cao, đường cong phim, vignette, hạt phim.
// mode 'bw' = silver-bw nâng cấp · mode 'ink' = inkwash (giấy, 5 sắc mực, nét viền theo độ sâu, mực loang).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const NOISE = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`;
export const BW = { fog: .02, fogTop: 1.2, fogL: .55, fogH: .35, fogNoise: .5, fogS: 1, near: 0, hal: .22, shaft: .35, contrast: .34, black: .0, expo: 1, vig: .42, grain: .045, thr: .8 };
export function makePostBW(renderer, scene, camera, W, H, o = {}) {
  const st = { ...BW, mode: 'bw', sun: new THREE.Vector3(.4, .5, -1), t: 0, fade: 1, ink: { mist: [6, 26], line: 1, paper: [.955, .935, .885] }, ...o };
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  const q4 = () => new THREE.WebGLRenderTarget(W >> 2, H >> 2, { type: THREE.HalfFloatType, depthBuffer: false }), a = q4(), b = q4();
  const mk = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, toneMapped: false, depthTest: false, depthWrite: false }));
  const U = v => ({ value: v });
  const bright = mk(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 sun; uniform float thr, shaft;
    float B(vec2 u){ float l = dot(min(texture2D(tC, u).rgb, vec3(4.)), vec3(.3,.59,.11)); return max(0., l - thr); }
    void main(){ float s = 0.; if (shaft > .001) { vec2 d = (sun - vUv) / 14.; vec2 u = vUv; float w = 1.; for (int i = 0; i < 14; i++) { u += d * .85; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; s += B(u) * w; w *= .9; } s /= 9.; }
      gl_FragColor = vec4(B(vUv), s * shaft, 0., 1.); }`, { tC: U(rt.texture), sun: U(new THREE.Vector2()), thr: U(.8), shaft: U(0) });
  const blur = mk(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 d; void main(){ vec4 c = texture2D(tC, vUv) * .16; for (int i = 1; i < 7; i++) { float f = float(i), w = .15 * exp(-f * f / 14.); c += (texture2D(tC, vUv + d * f * 1.6) + texture2D(tC, vUv - d * f * 1.6)) * w; } gl_FragColor = c; }`, { tC: U(null), d: U(new THREE.Vector2()) });
  const common = `#include <packing>
    varying vec2 vUv; uniform sampler2D tC, tB, tD; uniform mat4 iVP; uniform vec3 eye, sunD; uniform vec2 res; uniform float t, near, far, fog, fogTop, fogL, fogH, fogN, fogS, hal, contrast, black, expo, vig, grain, fade; ${NOISE}
    float dep(vec2 u){ return -perspectiveDepthToViewZ(texture2D(tD, u).x, near, far); }
    vec3 wp(vec2 u){ vec4 p = iVP * vec4(u * 2. - 1., texture2D(tD, u).x * 2. - 1., 1.); return p.xyz / p.w; }
    float fogA(vec3 w, float z){ vec3 r = w - eye; float L = length(r); r /= L; float y0 = eye.y - fogTop, k = 1. / fogH; float a = clamp(-y0 * k, -30., 8.), e = r.y * k; float q = abs(e * L) < .01 ? L : (1. - exp(clamp(-e * L, -20., 12.))) / e; float d = fog * (exp(a) * q + L * .28);
      float n = n2(w.xz * .22 + vec2(t * .12, 0.)) * .6 + n2(w.xz * .7 + w.y * .8 - vec2(t * .2, t * .05)) * .4; if (z > far * .97) return fogS < 1. ? (1. - exp(-d * .8)) * fogS * smoothstep(.55, .0, r.y) : 1. - exp(-d * mix(1., n * 1.9, fogN)); return 1. - exp(-d * mix(1., n * 1.9, fogN)); }`;
  const unif = () => ({ tC: U(rt.texture), tB: U(a.texture), tD: U(rt.depthTexture), iVP: U(new THREE.Matrix4()), eye: U(new THREE.Vector3()), sunD: U(new THREE.Vector3()), res: U(new THREE.Vector2(W, H)), t: U(0), near: U(.1), far: U(1e3), fog: U(0), fogTop: U(1), fogL: U(.5), fogH: U(2.5), fogN: U(.5), fogS: U(1), hal: U(.2), contrast: U(.3), black: U(0), expo: U(1), vig: U(.4), grain: U(.05), fade: U(1), mist: U(new THREE.Vector2(6, 26)), paper: U(new THREE.Vector3()), line: U(1) });
  const bw = mk(common + `void main(){ vec3 c = texture2D(tC, vUv).rgb; vec2 g = texture2D(tB, vUv).rg; float z = dep(vUv), l = dot(c, vec3(.34, .55, .11)) * expo;
      if (fog > 0.) { vec3 w = wp(vUv); float s = pow(max(0., dot(normalize(w - eye), sunD)), 6.); l = mix(l, fogL * (.75 + s * 1.1), fogA(w, z)); }
      l += g.r * hal + g.g; l = max(0., l - black); l = (l * (2.51 * l + .03)) / (l * (2.43 * l + .59) + .14); l = pow(clamp(l, 0., 1.), 1. / 2.2);
      float s = l * l * (3. - 2. * l); l = mix(l, s, contrast); vec2 d = vUv - .5; d.x *= 1.15; l *= 1. - vig * smoothstep(.3, .95, length(d));
      float n = h2(floor(vUv * res * .75) + fract(floor(t * 24.) * vec2(.137, .731)) * 91.) - .5; l += n * grain * (.35 + 2.2 * l * (1. - l)); gl_FragColor = vec4(vec3(clamp(l * fade, 0., 1.)), 1.); }`, unif());
  const ink = mk(common + `uniform vec2 mist; uniform vec3 paper; uniform float line;
    void main(){ vec2 px = 1. / res; vec2 j = (vec2(n2(vUv * res * .035), n2(vUv * res * .035 + 9.)) - .5) * 5. * px; vec2 u = vUv + j; float z = dep(u); float l = 0.; l += dot(texture2D(tC, u).rgb, vec3(.34,.55,.11)) * .4; for (int i = 0; i < 6; i++) { float A = float(i) * 1.047; l += dot(texture2D(tC, u + vec2(cos(A), sin(A)) * px * 3.).rgb, vec3(.34,.55,.11)) * .1; }
      l = pow(clamp(l * expo / (1. + l * .25), 0., 1.), .5); float blot = n2(vUv * res * .012) * .6 + n2(vUv * res * .05) * .4; l += (blot - .5) * .16;
      float q = l * 5., f = fract(q); l = (floor(q) + smoothstep(.3, .7, f)) / 5.; float m = smoothstep(mist.x, mist.y, z);
      float e = 0.; float w = 1.6 + 1.2 * n2(vUv * res * .02); for (int i = 0; i < 4; i++) { vec2 d = i == 0 ? vec2(1,0) : i == 1 ? vec2(0,1) : i == 2 ? vec2(.7,.7) : vec2(.7,-.7); float z1 = dep(u + d * px * w), z2 = dep(u - d * px * w); e = max(e, abs(z1 + z2 - 2. * z) / z); }
      e = smoothstep(.012, .05, e) * (.55 + .45 * n2(vUv * res * vec2(.08, .3))) * line; float ink = clamp(1. - l, 0., 1.); ink = mix(ink, ink * .25, m); ink = max(ink * .94, e * .9 * (1. - m * .8));
      float fib = n2(vUv * res * vec2(.9, .25)) * .5 + n2(vUv * res * vec2(.2, .8)) * .5; vec3 P = paper * (1. - .05 * fib - .10 * smoothstep(.35, .95, length(vUv - .5))); vec3 K = vec3(.075, .07, .068); gl_FragColor = vec4(mix(P, K, ink * (.92 + .16 * fib)) * fade, 1.); }`, unif());
  const v = new THREE.Vector3(); let lum = null;
  function render(target = null) {
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); const q = st.mode === 'ink' ? ink : bw, u = q.material.uniforms;
    if (st.mode === 'bw' && (st.hal > 0 || st.shaft > 0)) { const s = v.copy(st.sun).normalize().multiplyScalar(500).add(camera.position).project(camera); const vis = s.z < 1 && Math.abs(s.x) < 1.8 && Math.abs(s.y) < 1.8;
      bright.material.uniforms.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); bright.material.uniforms.shaft.value = vis ? st.shaft : 0; bright.material.uniforms.thr.value = st.thr; renderer.setRenderTarget(a); bright.render(renderer);
      for (const [src, dst, x, y] of [[a, b, 1, 0], [b, a, 0, 1]]) { blur.material.uniforms.tC.value = src.texture; blur.material.uniforms.d.value.set(x / (W >> 2), y / (H >> 2)); renderer.setRenderTarget(dst); blur.render(renderer); } }
    camera.updateMatrixWorld(); u.iVP.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); u.eye.value.copy(camera.position); u.sunD.value.copy(st.sun).normalize(); u.near.value = camera.near; u.far.value = camera.far; u.t.value = st.t;
    for (const [k, s] of [['fog', 'fog'], ['fogTop', 'fogTop'], ['fogL', 'fogL'], ['hal', 'hal'], ['contrast', 'contrast'], ['black', 'black'], ['expo', 'expo'], ['vig', 'vig'], ['grain', 'grain'], ['fade', 'fade']]) u[k].value = st[s]; u.fogH.value = Math.max(.05, st.fogH * 3); u.fogN.value = st.fogNoise; u.fogS.value = st.fogS ?? 1; u.mist.value.set(...st.ink.mist); u.paper.value.set(...st.ink.paper); u.line.value = st.ink.line;
    renderer.setRenderTarget(target); q.render(renderer); renderer.setRenderTarget(null);
  }
  // A03 · độ tách sáng tối: vẽ mặt nạ chủ thể rồi so độ sáng dải trong và dải ngoài đường viền. Trả { tach 0..1, thap (tỉ lệ viền chìm), dien (tỉ lệ khung) }
  function separation(subject, w = 320, h = Math.round(320 * H / W)) {
    const A = lum ||= [new THREE.WebGLRenderTarget(w, h), new THREE.WebGLRenderTarget(w, h)], bA = new Uint8Array(w * h * 4), bB = new Uint8Array(w * h * 4); render(A[0]); renderer.readRenderTargetPixels(A[0], 0, 0, w, h, bA);
    const inS = new Set(); subject.traverse(o => inS.add(o)); const sw = []; const wh = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, fog: false }), bk = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide, fog: false });
    scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) { sw.push([o, o.material, o.visible]); if (o.isPoints || o.isLine || !Array.isArray(o.material) && o.material.transparent && !inS.has(o)) o.visible = false; else o.material = inS.has(o) ? wh : bk; } }); const bg = scene.background, fg = scene.fog, tm = renderer.toneMapping; scene.background = new THREE.Color('#000'); scene.fog = null; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(A[1]); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(A[1], 0, 0, w, h, bB); renderer.setRenderTarget(null); for (const [o, m, vi] of sw) { o.material = m; o.visible = vi; } scene.background = bg; scene.fog = fg; renderer.toneMapping = tm;
    const M = (x, y) => bB[(y * w + x) * 4] > 127, L = (x, y) => bA[(y * w + x) * 4] / 255; let n = 0, s = 0, lo = 0, fill = 0; const R = 3;
    for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) { if (!M(x, y)) continue; fill++; if (M(x + 1, y) && M(x - 1, y) && M(x, y + 1) && M(x, y - 1)) continue; let a = 0, na = 0, b = 0, nb = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (M(x + i, y + j)) { a += L(x + i, y + j); na++; } else { b += L(x + i, y + j); nb++; } if (!na || !nb) continue; const d = Math.abs(a / na - b / nb); n++; s += d; if (d < .06) lo++; }
    return { tach: +(n ? s / n : 0).toFixed(3), thap: +(n ? lo / n : 1).toFixed(3), dien: +(fill / w / h).toFixed(3) };
  }
  return { st, render, separation, rt };
}
