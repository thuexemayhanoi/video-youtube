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

## v2 — người lớn, cổ trang, look điện ảnh (2026-12-11)
```js
import { makeAdult, ADULT_FACES as FX, mixFace, AP, texMat, ROLES } from './_kit/engine/kit/adult.js';
import { makeSet } from './_kit/engine/kit/court.js';
const quynh = makeAdult(S, { role: 'quynh' });                                   // đứng
const chua = makeAdult(S, { role: 'chua', seated: true, seatY: .507 });           // ngồi xếp bằng
quynh.pose(AP.merge(AP.stand(t), AP.walk(ph, 1)));   chua.pose({ ...AP.seatRest, ikL: [.05, .08, .3], ikR: [-.12, .13, .3] });  // IK: đích lòng bàn tay trong hệ ngực
quynh.face({ ...mixFace(FX.humble, FX.sly, k), talk, blink, lookX });            // 9 biểu cảm: neutral impatient hungry humble sly savor curious stunned sheepish
chua.hold(bowlGroup, 'L', { p: [0, -.05, .035], r: [Math.PI / 2, 0, 0] });         // đạo cụ trong lòng bàn tay
const set = makeSet(S, { railGap: true });   // set.handBowl, set.chopsticks, set.jar, set.label (key), set.lanterns, set.smoke(t, cam), set.grains
```
- Khớp thêm: `footL/R` (bước chân dưới gấu: `stepL/R = [tiến, nhấc, gập]`), `skirt` (vạt áo), `ikL/R` + `poleL/R`, `curlL/R`, `thumbL/R`.
- Vai có sẵn (`ROLES`, v2.1): `quynh`, `chua`, `vuaLe` (mũ bình thiên, áo vàng rồng), `quanVan` (quan văn ô sa, hạc), `coDiem` (nữ, khăn vấn, `female: true`), `linh` (nón dấu), `dan` (khăn, áo nâu). Model sheet: `films/_modelsheet ?view=cast|castfaces`.
- Thêm vai: một mục trong `ROLES` (màu da, áo, hoa văn `robePattern`, đai `màu|'sash'|null`, mũ `osa|xungthien|binhthien|nondau|khan|khanvan|none`, bổ tử `crane|dragon|none`, ria/râu, `heavy`, `female`, `lip`).
- Tương thích 5 preset: `texMat` theo shading (toon/flat/clay/pbr), đầu low-poly cắt mặt, clay nắn nhẹ.

### Look điện ảnh (`engine/looks.js`, `engine/postx.js`)
```js
import { LOOKS, applyLook } from './_kit/engine/looks.js';  import { makePostX } from './_kit/engine/postx.js';
const S = await createStudio({ style: LOOKS.gongbi.base });  const L = applyLook(S, 'gongbi');  S.light({ ...L.rig, shadow: {...} });
const post = makePostX(S.renderer, S.scene, S.camera, innerWidth, innerHeight, L.post);   // thay S.frame() bằng post.render(t)
for (const m of set.key) m.traverse(o => o.layers.enable(2));   // vật giữ màu cho hamlet/inkwash
```
Lượt stylize: `oil` (Kuwahara + impasto + canvas), `silk` (men 30 % + vân lụa + nét sâu), `bwkey` (trắng đen, layer 2 giữ màu), `ink` (giấy dó, 5 sắc độ, nét khô, sương xa, son), `none`.
Thủy mặc: thêm `step: 12` (nhân vật 12 hình/giây) và `paperLift` (nhấc nền cảnh về phía giấy). Phim mẫu: `films/trang-quynh` (5 look × 15 s), `films/tq30` (5 preset × 30 s) — giữ trên Drive.

## Gói 138 — người mới, bối cảnh, đạo cụ, nhạc (2026-12-23)
- `makeFolk(S, {dang, mat, toc, mu, do, rau, c, fem, kid, seated, h})` trong `engine/kit/folk.js`: cùng giao diện với `makeAdult` (`root J pose face hold`), thêm `sway(t)` phải gọi mỗi khung.
- Thêm trang phục = thêm hàm vào `DO`, thêm mũ = `MU`, thêm vai = `VAI` trong `films/_lib/roles4.js`, thêm bối cảnh = `SETS4B` (trả `W.est W.height W.obst W.look`).
- Danh mục và cách gọi trong phim: [TAISAN-138.md](TAISAN-138.md). Điểm QA: [QA-138.md](QA-138.md).
