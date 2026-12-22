// Trang preview 1 tài sản: /kinhdi/preview.html?asset=NV001&w=960&h=540 → window.READY, window.render(t), window.META
import * as THREE from 'three';
import { setupRenderer, lightRig } from '../engine/looks.js';
import { makePost } from '../engine/post.js';
import { K, LOOK, moduleOf } from './lib/kit.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 960), H = +(Q.get('h') || 540), ID = Q.get('asset');
const ENVS = {
  studio: { bg: '#15171c', fog: ['#15171c', 12, 40], light: { sun: 0xfff1dd, sunI: 2.2, sunDir: [4, 7, 5], fill: .45, sky: 0x8a96aa, ground: 0x1a1612, rim: 0x9fb4ff, rimI: 1.2 } },
  night:  { bg: '#070a12', fog: ['#0b0f1a', 6, 34], light: { sun: 0x9fb0d8, sunI: .9, sunDir: [-5, 8, 3], fill: .22, sky: 0x334466, ground: 0x0a0a0c, rim: 0x7090ff, rimI: .9 } },
  fog:    { bg: '#8d939a', fog: ['#8d939a', 3, 26], light: { sun: 0xe8ecf0, sunI: 1.1, sunDir: [3, 9, 2], fill: .8, sky: 0xc8d0d8, ground: 0x3a3a38, rim: 0xffffff, rimI: .3 } },
  day:    { bg: '#9fb4c8', fog: ['#9fb4c8', 30, 140], light: { sun: 0xfff0d8, sunI: 2.6, sunDir: [6, 10, 4], fill: .6, sky: 0xbfd6ff, ground: 0x5a4a3a } },
  none:   { bg: '#000000', fog: null, light: { fill: .3, sunI: .5 } },
};

async function main() {
  const M = await moduleOf(ID); const A = M.ASSETS[ID]; if (!A) throw new Error('chưa có tài sản ' + ID);
  const t0 = performance.now();
  const B = await A.build(K, Q.get('opts') ? JSON.parse(Q.get('opts')) : {});
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.getElementById('stage').appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const scene = new THREE.Scene(); setupRenderer(renderer, scene, LOOK);
  const E = ENVS[B.env || 'studio'];
  scene.background = new THREE.Color(E.bg); if (E.fog) scene.fog = new THREE.Fog(...E.fog);
  if (!B.ownLights) lightRig(scene, LOOK, { ...E.light, ...(B.light || {}) });
  scene.add(B.object);
  // tự canh khung nếu tài sản không khai báo view
  const box = new THREE.Box3().setFromObject(B.object), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const camera = new THREE.PerspectiveCamera(B.view?.fov || 35, W / H, .02, 2000);
  if (B.view) { camera.position.set(...B.view.pos); camera.lookAt(new THREE.Vector3(...B.view.aim)); }
  else { const r = Math.max(size.x, size.y * 1.3, size.z) * 1.6 + .3; camera.position.set(ctr.x + r * .55, ctr.y + size.y * .25, ctr.z + r); camera.lookAt(ctr); }
  if (B.floor !== false && !B.view) { const f = new THREE.Mesh(new THREE.CircleGeometry(Math.max(size.x, size.z) * 2 + 2, 48), K.mat('ground', '#1e1f22')); f.rotation.x = -Math.PI / 2; f.position.y = box.min.y - .001; f.receiveShadow = true; scene.add(f); }
  // ---- shot mode (tools/shot.mjs): ?cam=<json>&fx=FX001,FX003&opts=<json> — preview bình thường không truyền các tham số này
  const CAM = Q.get('cam') ? JSON.parse(Q.get('cam')) : null, overlays = [];
  for (const fid of (Q.get('fx') || '').split(',').filter(Boolean)) { const [id, oj] = fid.split('@'); const FM = await moduleOf(id); const FB = await FM.ASSETS[id].build(K, oj ? JSON.parse(decodeURIComponent(oj)) : {});
    // chỉ giữ lớp hiệu ứng (hạt/sương/overlay có userData.step|u), bỏ cảnh demo của FX; gắn theo camera để luôn nằm trước ống kính
    const keep = FB.object.children.filter(c => c.userData && (c.userData.step || c.userData.u)); const grp = new THREE.Group(); keep.forEach(c => grp.add(c));
    grp.position.set(0, -3.2, -1.5); camera.add(grp); overlays.push(FB); }
  if (overlays.length) scene.add(camera);
  const post = makePost(renderer, scene, camera, W, H, LOOK);
  // chặn đốm chói tức thời (điểm sáng nhỏ hơn một pixel, giá trị tràn hoặc NaN) để quầng sáng không nháy giữa các khung
  if (post.bloom) { const m = post.bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', `vec4 texel = vec4(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec4 q = texture2D( tDiffuse, vUv + vec2(float(i), float(j)) * vec2(${(1 / W).toFixed(7)}, ${(1 / H).toFixed(7)}) ); q.rgb = vec3(q.r > 0. ? min(q.r, 2.5) : 0., q.g > 0. ? min(q.g, 2.5) : 0., q.b > 0. ? min(q.b, 2.5) : 0.); texel += vec4(q.rgb, 1.) / 9.; }`); m.needsUpdate = true; }
  const aim = B.view ? new THREE.Vector3(...B.view.aim) : ctr; post.sp.focus = camera.position.distanceTo(aim); post.sp.aper = B.aper ?? 8;
  let tris = 0, meshes = 0; B.object.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  window.META = { id: ID, name: A.name, buildMs: Math.round(performance.now() - t0), tris: Math.round(tris), meshes, size: size.toArray().map(v => +v.toFixed(2)), times: B.times || [0] };
  const V3 = (a) => new THREE.Vector3(...a), ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
  const P0 = camera.position.clone(), A0 = aim.clone(), F0 = camera.fov;
  if (CAM && CAM.rel) { const R = CAM.rel, D = CAM.dur || 1; // tương đối với view mặc định: dolly (tỉ lệ khoảng cách), orbit (độ quanh trục Y), rise (m), aimY (m), fov
    const mk = k => { const d = P0.clone().sub(A0); const a = (R.orbit?.[k] || 0) * Math.PI / 180; d.applyAxisAngle(new THREE.Vector3(0, 1, 0), a).multiplyScalar(R.dolly?.[k] ?? 1);
      const am = A0.clone(); am.y += R.aimY?.[k] || 0; if (R.aimX) am.x += R.aimX[k]; const p = am.clone().add(d); p.y += R.rise?.[k] || 0; return { t: k * D, pos: p.toArray(), aim: am.toArray(), fov: R.fov?.[k] ?? F0 }; };
    CAM.keys = [mk(0), mk(1)]; }
  const camAt = t => { if (!CAM) return; const ks = CAM.keys; let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++;
    const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)], u = b.t > a.t ? ease((t - a.t) / (b.t - a.t)) : 0;
    const pos = V3(a.pos).lerp(V3(b.pos), u), aimv = V3(a.aim).lerp(V3(b.aim), u), fov = a.fov + ((b.fov ?? a.fov) - a.fov) * u;
    const sh = CAM.shake || 0; if (sh) { pos.x += Math.sin(t * 1.3) * sh + Math.sin(t * 3.1) * sh * .4; pos.y += Math.sin(t * 1.7 + 1) * sh * .7; aimv.x += Math.sin(t * .9 + 2) * sh * .6; }
    camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(aimv); post.sp.focus = pos.distanceTo(aimv) * (CAM.focusMul || 1); if (CAM.aper) post.sp.aper = CAM.aper; };
  window.render = t => { if (B.update) B.update(t, { camera, scene }); for (const O of overlays) O.update && O.update(t); camAt(t); post.grade.uniforms.time && (post.grade.uniforms.time.value = t); post.comp.render(); };
  window.render((B.times || [0])[0]); window.READY = true;
}
main().catch(e => { console.error(e); window.ERROR = String(e && e.stack || e); });
