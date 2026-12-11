// Hậu kỳ nhẹ cho render CPU (SwiftShader) — dựa trên ý tưởng core/three/post.js của Lemo-Opuscar (MIT):
// scene (MSAA, HalfFloat, depth) → DOF một lượt (CoC từ độ sâu, N mẫu xoắn ốc) → bloom → grade (lift/sat/contrast/ấm/vignette/quang sai/flicker) → tone mapping + sRGB.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const dofShader = (N) => ({
  uniforms: { tColor: { value: null }, tDepth: { value: null }, focus: { value: 5 }, aper: { value: 4 }, maxCoc: { value: 14 }, near: { value: .1 }, far: { value: 500 }, res: { value: new THREE.Vector2() } },
  vertexShader: VS,
  fragmentShader: `#include <packing>
    varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float focus, aper, maxCoc, near, far; uniform vec2 res;
    float coc(vec2 uv){ float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); return clamp(aper * (1.0/focus - 1.0/z), -maxCoc, maxCoc); }
    void main(){
      vec3 c0 = texture2D(tColor, vUv).rgb; float k0 = coc(vUv), a0 = abs(k0);
      if (maxCoc < .5) { gl_FragColor = vec4(c0, 1.); return; }
      vec3 acc = c0; float ws = 1.;
      for (int i = 0; i < ${N}; i++) {
        float r = maxCoc * sqrt((float(i) + .5) / float(${N})), th = float(i) * 2.39996;
        vec2 uv = vUv + vec2(cos(th), sin(th)) * r / res;
        float ks = coc(uv), as_ = abs(ks);
        if (ks > k0) as_ = min(as_, max(a0, 0.));   // nền không lem lên tiền cảnh nét
        float w = smoothstep(r - 1.5, r + .5, as_);
        acc += texture2D(tColor, uv).rgb * w; ws += w;
      }
      gl_FragColor = vec4(acc / ws, 1.);
    }`,
});
const gradeShader = {
  uniforms: { tDiffuse: { value: null }, vig: { value: .3 }, warm: { value: 0 }, contrast: { value: 0 }, sat: { value: 1 }, lift: { value: new THREE.Vector3() },
    ca: { value: 0 }, gain: { value: 1 }, fade: { value: 1 }, fadeCol: { value: new THREE.Color(0, 0, 0) }, tint: { value: new THREE.Color(1, 1, 1) }, bw: { value: 0 }, bwTint: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: VS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float vig, warm, contrast, sat, ca, gain, fade, bw; uniform vec3 lift, fadeCol, tint, bwTint;
    void main(){
      vec2 d = vUv - .5;
      vec3 c = ca > 0. ? vec3(texture2D(tDiffuse, vUv + d * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca).b) : texture2D(tDiffuse, vUv).rgb;
      c *= gain * tint; c *= mix(vec3(1.), vec3(1.07, 1., .88), warm);
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c = mix(c, vec3(l) * bwTint, bw);
      c = c * (1. + contrast) / (1. + contrast * c / (c + .6));
      c += lift * (1. - clamp(l, 0., 1.));
      d.x *= 1.2; c *= 1. - vig * smoothstep(.28, .9, length(d));
      c = mix(fadeCol, c, fade);
      gl_FragColor = vec4(c, 1.);
    }`,
};

export function makePost(renderer, scene, camera, W, H, P) {
  const pp = P.post || {}, N = pp.taps ?? 32;
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  const rtA = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), rtB = rtA.clone();
  const dof = new FullScreenQuad(new THREE.ShaderMaterial(dofShader(N))); dof.material.uniforms.res.value.set(W, H);
  const bl = pp.bloom || [0, 0, 1];
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), bl[0], bl[1], bl[2]);
  const grade = new FullScreenQuad(new THREE.ShaderMaterial(gradeShader));
  const out = new OutputPass();
  const g = pp.grade || {}, gu = grade.material.uniforms;
  gu.vig.value = g.vignette ?? .3; gu.warm.value = g.warm ?? 0; gu.contrast.value = g.contrast ?? 0; gu.sat.value = g.sat ?? 1; gu.ca.value = g.ca ?? 0;
  if (g.lift) gu.lift.value.set(...g.lift); if (g.tint) gu.tint.value.setRGB(...g.tint); gu.bw.value = g.bw ?? 0; if (g.bwTint) gu.bwTint.value.setRGB(...g.bwTint);
  const st = { focus: 5, aper: 4, maxCoc: 14, enabled: true, bloomOn: bl[0] > 0 };
  function render() {
    const cam = camera;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    const du = dof.material.uniforms;
    du.tColor.value = rt.texture; du.tDepth.value = rt.depthTexture; du.focus.value = st.focus; du.aper.value = st.aper * (pp.dof ?? 1);
    du.maxCoc.value = (pp.dof ?? 1) > 0 ? st.maxCoc : 0; du.near.value = cam.near; du.far.value = cam.far;
    renderer.setRenderTarget(rtA); dof.render(renderer);
    if (st.bloomOn) bloom.render(renderer, null, rtA, 0, false);   // bloom ghi đè vào rtA (readBuffer)
    gu.tDiffuse.value = rtA.texture; renderer.setRenderTarget(rtB); grade.render(renderer);
    out.render(renderer, null, rtB); renderer.setRenderTarget(null);
  }
  out.renderToScreen = true;
  return { render, st, grade: gu, bloom };
}
