// Copied from cine3d/opus3d/engine/postx.js (branch cine3d-opus3d) for the optional "cine" looks in main.js.
// Hậu kỳ mở rộng (fork có bổ sung của engine/post.js trong kit — không sửa kit):
// scene (MSAA, depth) → DOF → bloom → grade → tone map (OutputPass) → [lượt phong cách: sơn dầu Kuwahara / lụa gongbi /
// trắng đen giữ màu vật chính / mực thủy mặc] → màn hình. Mặt nạ "key" (vật giữ màu) render nửa độ phân giải bằng layer 2.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
  float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }`;
const dofFS = (N) => `#include <packing>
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
      if (ks > k0) as_ = min(as_, max(a0, 0.));
      float w = smoothstep(r - 1.5, r + .5, as_);
      acc += texture2D(tColor, uv).rgb * w; ws += w;
    }
    gl_FragColor = vec4(acc / ws, 1.);
  }`;
const gradeFS = `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float vig, warm, contrast, sat, ca, gain, fade; uniform vec3 lift, fadeCol, tint, vigCol;
  void main(){
    vec2 d = vUv - .5;
    vec3 c = ca > 0. ? vec3(texture2D(tDiffuse, vUv + d * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca).b) : texture2D(tDiffuse, vUv).rgb;
    c *= gain * tint; c *= mix(vec3(1.), vec3(1.07, 1., .88), warm);
    float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat);
    c = c * (1. + contrast) / (1. + contrast * c / (c + .6));
    c += lift * (1. - clamp(l, 0., 1.));
    d.x *= 1.2; c = mix(c, c * vigCol, vig * smoothstep(.28, .92, length(d)));
    c = mix(fadeCol, c, fade);
    gl_FragColor = vec4(c, 1.);
  }`;

// —— lượt phong cách (đầu vào đã là màu hiển thị sRGB) ——
const STYLIZE = {
  none: `void main(){ gl_FragColor = texture2D(tImg, vUv); }`,
  // sơn dầu: Kuwahara 4 góc phần tư + nổi gờ impasto ở vùng sáng + vân canvas
  oil: `
    vec4 kq(vec2 o){ vec3 m = vec3(0.), s = vec3(0.); float n = 0.;
      for (int i = 0; i <= R; i++) for (int j = 0; j <= R; j++) { vec3 c = texture2D(tImg, vUv + (o * vec2(float(i), float(j))) * step_ / res).rgb; m += c; s += c * c; n += 1.; }
      m /= n; s = abs(s / n - m * m); return vec4(m, s.r + s.g + s.b); }
    void main(){
      vec2 Q[4]; Q[0] = vec2(-1.,-1.); Q[1] = vec2(1.,-1.); Q[2] = vec2(-1.,1.); Q[3] = vec2(1.,1.);
      vec3 best = vec3(0.); float bv = 1e9;
      for (int q = 0; q < 4; q++) { vec4 r = kq(Q[q]); if (r.w < bv) { bv = r.w; best = r.rgb; } }
      // nổi gờ theo nét cọ: gradient độ sáng, chiếu sáng từ trên-trái, chỉ ở vùng sáng (impasto)
      vec2 px = 2.5 / res; float l = lum(best);
      float gx = lum(texture2D(tImg, vUv + vec2(px.x, 0.)).rgb) - lum(texture2D(tImg, vUv - vec2(px.x, 0.)).rgb);
      float gy = lum(texture2D(tImg, vUv + vec2(0., px.y)).rgb) - lum(texture2D(tImg, vUv - vec2(0., px.y)).rgb);
      float stroke = fbm(vec2(vUv.x * res.x / 9., vUv.y * res.y / 3.5) + vec2(fbm(vUv * 7.) * 4.));
      float imp = smoothstep(.35, .8, l);
      vec3 c = best * (1. + (gx * -.9 + gy * .9) * 1.6 * imp + (stroke - .5) * .09 * imp);
      // vân canvas (±3%)
      vec2 cp = vUv * res / 2.2; float weave = (sin(cp.x) * sin(cp.y) * .5 + .5) * .5 + vn(vUv * res / 3.) * .5;
      c *= .975 + .05 * weave;
      c = mix(c, c * vec3(1.03, .96, .84), .35);        // lớp vecni hổ phách
      gl_FragColor = vec4(c, 1.);
    }`,
  // lụa gongbi: phủ men vàng đất 30%, vân lụa, viền "dây sắt" bổ sung từ độ sâu, góc nâu
  silk: `
    float ld(vec2 uv){ float z = texture2D(tDepth, uv).x; return near * far / (far - z * (far - near)); }
    void main(){
      vec3 c = texture2D(tImg, vUv).rgb;
      vec2 px = 1.3 / res; float d0 = ld(vUv);
      float e = abs(ld(vUv + vec2(px.x, 0.)) - d0) + abs(ld(vUv - vec2(px.x, 0.)) - d0) + abs(ld(vUv + vec2(0., px.y)) - d0) + abs(ld(vUv - vec2(0., px.y)) - d0);
      float line = smoothstep(.06, .16, e / max(d0, .5));
      vec3 silk = vec3(.86, .74, .55);
      c = mix(c, c * silk * 1.18, .3);                                           // men vàng đất
      c = mix(c, vec3(.82, .72, .55), smoothstep(.75, 1., lum(c)) * .45);         // trắng không bao giờ trắng tinh
      c = mix(c, vec3(.24, .14, .08), line * .85);                               // nét sắt nâu
      vec2 w = vUv * res; float weave = (sin(w.x * 1.7) * .5 + .5) * (sin(w.y * 1.9) * .5 + .5);
      c *= .97 + .05 * weave + (fbm(vUv * vec2(3., 40.)) - .5) * .05;
      vec2 dd = vUv - .5; dd.x *= 1.15; c = mix(c, c * vec3(.62, .48, .34), smoothstep(.35, .85, length(dd)) * .75);
      gl_FragColor = vec4(c, 1.);
    }`,
  // trắng đen bạc, sương sáng dần theo độ sâu, chỉ vật "key" giữ màu
  bwkey: `
    void main(){
      vec3 c = texture2D(tImg, vUv).rgb; float k = texture2D(tKey, vUv).r;
      float l = lum(c); l = smoothstep(.02, .98, l); l = mix(l, l * l * (3. - 2. * l), .55);
      vec3 bw = vec3(l) * vec3(1., .995, .985);
      float fl = 1. + (h21(vec2(seed, 3.1)) - .5) * .03;
      gl_FragColor = vec4(mix(bw, c * 1.08, k) * fl, 1.);
    }`,
  // thủy mặc: giấy dó + mực 5 sắc độ (loang ướt) + nét viền từ độ sâu/độ sáng (bút khô ở rìa) + một điểm son
  ink: `
    float ld(vec2 uv){ float z = texture2D(tDepth, uv).x; return near * far / (far - z * (far - near)); }
    void main(){
      vec2 px = 1. / res;
      // giấy
      vec3 paper = vec3(.949, .925, .87);
      float pm = fbm(vUv * vec2(6., 4.)) ; paper *= .955 + .06 * pm;
      float fib = smoothstep(.72, .9, vn(vec2(vUv.x * 900., vUv.y * 22.) + fbm(vUv * 30.) * 6.)); paper *= 1. - fib * .035;
      // loang ướt: lấy mẫu lệch theo nhiễu
      vec2 wob = (vec2(fbm(vUv * 18. + seed * .0), fbm(vUv * 18. + 9.)) - .5) * 7. * px;
      vec3 c = texture2D(tImg, vUv + wob).rgb;
      float L = lum(c), d0 = ld(vUv);
      float ink = 1. - smoothstep(.08, .8, pow(L, .75));             // tối → đậm mực (sáng → giấy)
      ink = floor(ink * 5. + fbm(vUv * 40.) * .7) / 5.;              // 5 sắc độ, ranh mềm
      ink = mix(ink, 1. - smoothstep(.08, .8, pow(L, .75)), .35); ink *= smoothstep(.05, .22, ink);
      // nét: biên độ sâu + biên độ sáng
      float e = 0., el = 0.;
      for (int i = 0; i < 8; i++) { float a = float(i) * .785; vec2 o = vec2(cos(a), sin(a)) * px * 1.8;
        e += abs(ld(vUv + o) - d0); el += abs(lum(texture2D(tImg, vUv + o).rgb) - L); }
      e /= max(d0, .6); float line = max(smoothstep(.1, .3, e), smoothstep(.35, .7, el));
      float dry = smoothstep(.25, .75, fbm(vec2(vUv.x * 60., vUv.y * 5.) + seed * .0)); line *= .55 + .45 * dry;   // phi bạch
      // xa → nhạt dần vào sương (khoảng trống giấy)
      float far_ = smoothstep(near_mist, far_mist, d0);
      float mistBand = smoothstep(.0, .35, vUv.y) * .25;
      float a = clamp(ink * .62 + line * .9, 0., .96) * (1. - far_ * .9) * (1. - mistBand * (1. - line));
      vec3 inkCol = mix(vec3(.24, .25, .27), vec3(.06, .05, .045), a);
      vec3 col = mix(paper, inkCol, a);
      float k = texture2D(tKey, vUv).r; col = mix(col, vec3(.69, .18, .13), k * .92);
      vec2 dd = vUv - .5; col *= 1. - smoothstep(.4, .95, length(dd * vec2(1.2, 1.))) * .12;
      gl_FragColor = vec4(col, 1.);
    }`,
};

export function makePostX(renderer, scene, camera, W, H, cfg) {
  const N = cfg.taps ?? 28;
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  const rtA = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), rtB = rtA.clone();
  const rtC = new THREE.WebGLRenderTarget(W, H);                       // ảnh hiển thị (sRGB, 8 bit)
  const rtK = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: true });
  const dof = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, tDepth: { value: null }, focus: { value: 5 }, aper: { value: 4 }, maxCoc: { value: 12 }, near: { value: .1 }, far: { value: 500 }, res: { value: new THREE.Vector2(W, H) } }, vertexShader: VS, fragmentShader: dofFS(N) }));
  const bl = cfg.bloom || [0, 0, 1];
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), bl[0], bl[1], bl[2]);
  const g = cfg.grade || {};
  const grade = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: gradeFS, uniforms: {
    tDiffuse: { value: null }, vig: { value: g.vignette ?? .3 }, warm: { value: g.warm ?? 0 }, contrast: { value: g.contrast ?? 0 }, sat: { value: g.sat ?? 1 }, ca: { value: g.ca ?? 0 },
    gain: { value: 1 }, fade: { value: 1 }, fadeCol: { value: new THREE.Color(0, 0, 0) }, tint: { value: new THREE.Color(...(g.tint || [1, 1, 1])) },
    lift: { value: new THREE.Vector3(...(g.lift || [0, 0, 0])) }, vigCol: { value: new THREE.Color(...(g.vigCol || [0, 0, 0])) } } }));
  const out = new OutputPass();
  const stz = cfg.stylize || 'none';
  const sty = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS,
    defines: { R: cfg.oilR ?? 4 },
    uniforms: { tImg: { value: rtC.texture }, tDepth: { value: rt.depthTexture }, tKey: { value: rtK.texture }, res: { value: new THREE.Vector2(W, H) },
      near: { value: .1 }, far: { value: 500 }, seed: { value: 0 }, step_: { value: cfg.oilStep ?? 1.6 }, near_mist: { value: cfg.mist?.[0] ?? 6 }, far_mist: { value: cfg.mist?.[1] ?? 16 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tImg, tDepth, tKey; uniform vec2 res; uniform float near, far, seed, step_, near_mist, far_mist; ${NOISE}\n${STYLIZE[stz]}` }));
  const blackM = new THREE.MeshBasicMaterial({ color: 0x000000 }), whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const st = { focus: 5, aper: 4, maxCoc: 12, bloomOn: bl[0] > 0, needKey: stz === 'bwkey' || stz === 'ink' };
  function keyPass(cam) {
    const bg = scene.background, fog = scene.fog, sm = renderer.shadowMap.enabled;
    scene.background = null; scene.fog = null; renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(rtK); renderer.setClearColor(0x000000, 1); renderer.clear();
    scene.overrideMaterial = blackM; cam.layers.set(0); renderer.render(scene, cam);
    scene.overrideMaterial = whiteM; cam.layers.set(2); renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = true;
    cam.layers.set(0); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; renderer.shadowMap.enabled = sm;
  }
  function render(t = 0) {
    const cam = camera;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    const du = dof.material.uniforms;
    du.tColor.value = rt.texture; du.tDepth.value = rt.depthTexture; du.focus.value = st.focus; du.aper.value = st.aper * (cfg.dof ?? 1);
    du.maxCoc.value = (cfg.dof ?? 1) > 0 ? st.maxCoc : 0; du.near.value = cam.near; du.far.value = cam.far;
    renderer.setRenderTarget(rtA); dof.render(renderer);
    if (st.bloomOn) bloom.render(renderer, null, rtA, 0, false);
    grade.material.uniforms.tDiffuse.value = rtA.texture; renderer.setRenderTarget(rtB); grade.render(renderer);
    out.renderToScreen = false; out.render(renderer, rtC, rtB);
    if (st.needKey) keyPass(cam);
    const su = sty.material.uniforms; su.near.value = cam.near; su.far.value = cam.far; su.seed.value = Math.floor(t * 12);
    renderer.setRenderTarget(null); sty.render(renderer);
  }
  return { render, st, grade: grade.material.uniforms, bloom };
}
