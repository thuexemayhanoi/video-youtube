# API bộ kit (engine/)

```js
import { createStudio } from './_kit/engine/studio.js';
const S = await createStudio({ style: 'stylized', kit: '_kit/', quality: 'final' | 'draft', grade: null | 'teal-gold' });
const { scene, M, G, mk, group } = S;
```

| Hàm | Ý nghĩa |
|---|---|
| `M(kind, hex, o)` | Vật liệu theo **loại bề mặt** (skin, cloth, hair, wood, bark, thatch, ground, mud, stone, leaf, grass, fruit, gold, feather, beak, eye, pupil, cloud, water, ceramic, emissive) → đúng phong cách preset. `o`: `rep` (lặp texture), `noTex`, `emissive`, `vertexColors`, `opacity`, `side` |
| `G.sphere/capsule/cyl/cone/box/torus/lathe/tube/star/plane/custom` | Hình học theo preset (low-poly: ít đỉnh + cắt mặt; đất sét: nặn lồi lõm). `o.jit` (nhiễu low-poly), `o.lump` (nặn), `o.seed`, `o.smooth` (không nặn) |
| `mk(geo, mat, {p, r, s, parent, cast, recv, outline})` | Tạo mesh (tự gắn viền mực khi preset `cel`) |
| `group({p, r, s, parent, name})` | Nhóm/khớp |
| `S.light({...})` | Nắng (`sunDir`, `sunColor`, `sunI`), bán cầu, fill, rim, sương, phơi sáng, vùng bóng (`shadow:{center, radius}`), màu trời — nhân hệ số preset |
| `S.cam({pos, target, fov, focus, aper, maxCoc, roll})` | Máy quay + DOF (focus mét, aper ~ px CoC) |
| `S.ui.title(html, alpha, y, scale)` · `S.ui.sub(text)` | Tựa / phụ đề (font tiếng Việt theo preset) |
| `S.post.grade.*` | `fade`, `gain`, `vig`, `sat`, `warm`, `contrast`, `bw`… theo thời gian |
| `S.frame()` | Render khung (hậu kỳ) |
| `window.__opus3dExport()` | GLB + meta cho Blender |

## Nhân vật
```js
import { makeHuman, FACES, blendFace, OUTFITS } from './_kit/engine/kit/human.js';
const em = makeHuman(S, { outfit: 'nongdan' | 'nongdanNonLa' | 'phuNu' | 'quanQuan' | 'ongLao', colors: {...}, scale: 1 });
em.pose(MO.blend([[MO.walk(t * 1.6), 1]]));                 // khung xương
em.face({ ...blendFace(FACES.worried, FACES.joy, k), blink: MO.blinkAt(t), talk: env, lookX, lookY });
```
Khớp: `hips spine chest neck head shL/R elL/R wrL/R hpL/R knL/R anL/R` (giá trị giải phẫu: `sh = [gập trước, xoay, dạng ngang]`, `kn = [gập]`).
Biểu cảm: `neutral happy joy sad worried surprised angry determined sleepy awe`.

## Chuyển động (`kit/motion.js`)
`idle walk run sweep lookUp lookAtYaw plead wave cheer point surprised slump bow ride jump` + `blend`, `add` (lớp), `blinkAt`, `talkFromEnv` (khẩu hình từ `voice/lines.json`).

## Chim (`kit/bird.js`)
`makeBird(S, { kind: 'phuong'|'quaden'|'hac', scale })` → `pose({ flap, amp, fold, glide, neck:[cúi, xoay], head, beak, tail, legs, pitch, roll, t })`.

## Bối cảnh (`kit/sets.js`)
`makeTerrain({yards})` (có `height(x,z)`), `makeHut`, `makeFruitTree({clumps, perch, perchFruit})`, `makeBamboo`, `makeHaystack`, `makeFence`,
`makeRocks`, `makeGrass` (instanced), `makeHills`, `makeClouds`, `makeSea` (`update(t)`), `makeGoldIsland`.

## Hiệu ứng (`kit/fx.js`) · máy quay (`kit/camera.js`)
`makeSparkles(update(t, place))`, `makeDebris(update(t, t0, origin))`, `makeStreaks` · `pickShot`, `dolly`, `orbit`, `shake`, `frameAligned`.

## Hợp đồng trang phim (Lemo-Opuscar)
`window.DUR`, `window.render(t)`, `window.READY`, `window.EV` (cue âm thanh), `window.TEXTS` (readcheck). Tham số URL: `style`, `grade`, `q=draft`,
`from`/`to` (cắt khúc cho render song song).
