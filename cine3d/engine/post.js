// Post chain: scene (MSAA + depth) → [GTAO] → depth of field (taps set by the look: cheap on CPU WebGL) → bloom → grade → output.
// Same idea as Lemo-Opuscar core/three/post.js (MIT), trimmed so CPU/SwiftShader renders stay fast, plus film grade,
// letterbox, grain, chromatic aberration, fade and anime speed lines in one pass.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
function gatherFS(N) { return `varying vec2 vUv; uniform sampler2D tC, tD, tAO; uniform float focus, aper, maxCoc, near, far, aoAmt; uniform vec2 res;
  #include <packing>
  float coc(vec2 uv){ float z = -perspectiveDepthToViewZ(texture2D(tD, uv).x, near, far); return clamp(aper * (1.0/focus - 1.0/z), -maxCoc, maxCoc); }
  vec3 col(vec2 uv){ vec3 c = texture2D(tC, uv).rgb; if (aoAmt > 0.) c *= mix(1., pow(texture2D(tAO, uv).r, 1.5), aoAmt); return c; }
  void main(){ float c0 = coc(vUv), a0 = abs(c0); vec3 acc = col(vUv); float ws = 1.;
    ${N > 0 ? `if (maxCoc > .5) { for (int i = 0; i < ${N}; i++) { float r = maxCoc * sqrt((float(i) + .5) / ${N}.); float th = float(i) * 2.39996;
      vec2 uv = vUv + vec2(cos(th), sin(th)) * r / res; float cs = coc(uv); float sa = abs(cs); if (cs > c0) sa = min(sa, max(a0, 0.));
      float w = smoothstep(r - 1.5, r + .5, sa); acc += col(uv) * w; ws += w; } }` : ''}
    gl_FragColor = vec4(acc / ws, 1.); }`; }

// depth of field at half resolution: a gather pass writes the blurred image + |CoC| into a half-size target, then a full-size
// composite keeps in-focus pixels sharp and mixes in the blur by CoC (~4x cheaper than a full-size gather on CPU WebGL).
const compFS = `varying vec2 vUv; uniform sampler2D tC, tB, tD, tAO; uniform float focus, aper, maxCoc, near, far, aoAmt;
  #include <packing>
  void main(){ vec3 c = texture2D(tC, vUv).rgb; if (aoAmt > 0.) c *= mix(1., pow(texture2D(tAO, vUv).r, 1.5), aoAmt);
    if (maxCoc > .5) { float z = -perspectiveDepthToViewZ(texture2D(tD, vUv).x, near, far); float a = abs(clamp(aper * (1.0/focus - 1.0/z), -maxCoc, maxCoc));
      vec4 b = texture2D(tB, vUv); float w = smoothstep(.6, 2.2, max(a, b.a)); c = mix(c, b.rgb, w); }
    gl_FragColor = vec4(c, 1.); }`;
class ScenePass extends Pass {
  constructor(scene, camera, W, H, look, prof = {}) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(W, H, { samples: prof.msaa ?? 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
    const d = look.post.dof; this.N = Math.round((d.taps || 0) * (prof.dofTaps ?? 1)); this.aper = d.aper; this.maxCoc = d.max; this.focus = 5;
    this.half = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { type: THREE.HalfFloatType });
    const U = () => ({ tC: { value: null }, tB: { value: null }, tD: { value: null }, tAO: { value: null }, focus: { value: 5 }, aper: { value: 1 }, maxCoc: { value: 0 }, near: { value: .1 }, far: { value: 100 }, aoAmt: { value: 0 }, res: { value: new THREE.Vector2(W, H) } });
    this.g = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: gatherFS(this.N).replace('gl_FragColor = vec4(acc / ws, 1.);', 'gl_FragColor = vec4(acc / ws, a0);'), uniforms: U() }));
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: compFS, uniforms: U() }));
    // ambient occlusion is low-frequency: at half resolution it costs ~1/4 (photoreal 2.44 -> 1.76 s/frame) for SSIM 0.999
    if (look.post.ao) { const s = prof.aoScale ?? 1, n = prof.aoSamples ?? 12;
      this.ao = new GTAOPass(scene, camera, Math.round(W * s), Math.round(H * s)); this.ao.output = GTAOPass.OUTPUT.Off;
      this.ao.updateGtaoMaterial({ radius: .12, distanceExponent: 1.2, thickness: 1, scale: 2, distanceFallOff: .6, samples: n });
      this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: n }); }
    this.s = W / 1920;
  }
  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, this.camera);
    if (this.ao) this.ao.render(renderer, null, null);
    const dof = this.N > 0 && this.maxCoc > 0 && this.aper > 0;
    for (const m of [this.g.material, this.q.material]) { const u = m.uniforms; u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture; u.tB.value = this.half.texture;
      u.tAO.value = this.ao ? this.ao.gtaoMap : null; u.aoAmt.value = this.ao ? .8 : 0; u.focus.value = this.focus; u.aper.value = this.aper * this.s;
      u.maxCoc.value = dof ? this.maxCoc * this.s : 0; u.near.value = this.camera.near; u.far.value = this.camera.far; }
    if (dof) { renderer.setRenderTarget(this.half); this.g.render(renderer); }
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q.render(renderer);
  }
}

const gradeShader = { uniforms: { tDiffuse: { value: null }, contrast: { value: 0 }, sat: { value: 1 }, warm: { value: 0 }, lift: { value: new THREE.Vector3() }, vignette: { value: .3 },
    grain: { value: 0 }, seed: { value: 0 }, letterbox: { value: 0 }, ca: { value: 0 }, fade: { value: 0 }, speed: { value: 0 }, aspect: { value: 16 / 9 }, flash: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float contrast, sat, warm, vignette, grain, seed, letterbox, ca, fade, speed, aspect, flash; uniform vec3 lift;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){ vec2 d = vUv - .5; vec3 c;
      if (ca > 0.) { vec2 o = d * ca * .004; c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b); } else c = texture2D(tDiffuse, vUv).rgb;
      c = c * (1. + contrast) / (1. + contrast * c / (c + .6));
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c *= mix(vec3(1.), vec3(1.07, 1., .88), warm); c += lift;
      vec2 dv = d; dv.x *= aspect * .7; c *= 1. - vignette * smoothstep(.3, .95, length(dv));
      if (speed > 0.) { float a = atan(d.y, d.x); float r = length(d * vec2(aspect, 1.)); float s = step(.86, fract(sin(floor(a * 90.) * 91.7 + floor(seed * 3.)) * 437.5));
        c = mix(c, vec3(1.), s * speed * smoothstep(.35, .9, r) * .85); }
      c += (h(vUv * 1000.) - .5) * grain * (1. + l); c = mix(c, vec3(1.), flash); c *= 1. - fade;
      if (abs(d.y) > .5 - letterbox * .5) c = vec3(0.);
      gl_FragColor = vec4(max(c, 0.), 1.); }` };

// Hold (V2): looks animated on twos (claymation: 12 steps/s) repeat the same scene picture for 2-3 output frames; only the grade
// (grain, fades, flashes) changes. On a repeated step the scene + bloom passes are skipped and their stored result is reused,
// which is lossless (the same pixels the skipped passes would draw). store: keep the post-bloom image; restore: put it back.
class HoldPass extends Pass {
  constructor(W, H) {
    super(); this.needsSwap = false; this.mode = 'store';
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
      // texelFetch, not a filtered lookup: the copy must be bit-exact (a filtered read was off by 1 LSB on a few pixels)
      fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }' }));
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.q.material.uniforms.t;
    if (this.mode === 'store') { u.value = readBuffer.texture; renderer.setRenderTarget(this.rt); }
    else { u.value = this.rt.texture; renderer.setRenderTarget(readBuffer); }
    this.q.render(renderer);
  }
}

export function makePost(renderer, scene, camera, W, H, look, prof = {}, withHold = false) {
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
  const sp = new ScenePass(scene, camera, W, H, look, prof); comp.addPass(sp);
  const b = look.post.bloom; let bloom = null; if (b && b[0] > 0) { bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), b[0], b[1], b[2]); comp.addPass(bloom); }
  const hold = withHold ? new HoldPass(W, H) : null; if (hold) comp.addPass(hold);
  const grade = new ShaderPass(gradeShader); const g = look.post.grade, u = grade.uniforms;
  u.contrast.value = g.contrast; u.sat.value = g.sat; u.warm.value = g.warm; u.lift.value.set(...g.lift); u.vignette.value = g.vignette; u.grain.value = g.grain; u.letterbox.value = g.letterbox; u.ca.value = g.ca; u.aspect.value = W / H;
  comp.addPass(grade); comp.addPass(new OutputPass());
  // fresh=true: draw the scene (and store it when holding); fresh=false: reuse the stored picture
  const setFresh = fresh => { if (!hold) return; sp.enabled = fresh; if (bloom) bloom.enabled = fresh; hold.mode = fresh ? 'store' : 'restore'; };
  return { comp, sp, bloom, grade, hold, setFresh };
}
