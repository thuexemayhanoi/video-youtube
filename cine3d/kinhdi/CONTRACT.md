# Kinh dị · Asset Bible 320 — quy ước làm việc cho tác nhân

Danh sách gốc (tên, mô tả, video dùng): `planning/kenh-kinh-di/asset-bible-320/plan_320.json`. Giữ đúng ID; được làm mô tả chi tiết hơn nhưng không đổi ý nghĩa.

## Thư mục (mỗi tác nhân chỉ ghi vào phần của mình)
| Hạng mục | Code | Đầu ra | Registry |
|---|---|---|---|
| NV nhân vật · TP trang phục · HC hoạt cảnh | `kinhdi/lib/human.js`, `kinhdi/nv.js`, `kinhdi/tp.js`, `kinhdi/hc.js` | `kinhdi/previews/NV*.jpg` ... | `registry/NV.json`, `TP.json`, `HC.json` |
| BC bối cảnh | `kinhdi/bc.js` (+ `kinhdi/lib/setkit.js` nếu cần) | previews | `registry/BC.json` |
| DC đạo cụ | `kinhdi/dc.js` (+ `kinhdi/lib/propkit.js`) | previews | `registry/DC.json` |
| PT phương tiện · FX hiệu ứng · DH đồ họa | `kinhdi/pt.js`, `kinhdi/fx.js`, `kinhdi/dh.js` hoặc `kinhdi/graphics/` | previews, `graphics/DH*.png` | `registry/PT.json`, `FX.json`, `DH.json` |
| AT âm thanh · NH nhạc nền | `kinhdi/audio/*.py` | `kinhdi/audio/out/AT*.ogg`, `NH*.ogg`, ảnh sóng/phổ `kinhdi/previews/AT*.png` | `registry/AT.json`, `NH.json` |

Không sửa `cine3d/engine/`, `tools/`, `toon/`, các kênh khác. Chỉ đọc/tái sử dụng (import) engine. Không commit/push: điều phối viên commit theo lô.

## Tài sản 3D (three.js r170, chạy CPU/SwiftShader)
Module export `ASSETS = { ID: { name, build(K, opts) } }`. `build` (có thể async) trả về
`{ object, update?(t), view?: {pos:[x,y,z], aim:[x,y,z], fov}, env?: 'studio'|'night'|'fog'|'day'|'none', times?: [s,...], ownLights?, light?, aper?, floor? }`.
`K` (từ `kinhdi/lib/kit.js`): `THREE, LOOK, mat(kind,color,o), seg, mesh, box, cyl, sph, group, canvasTex, rng, clamp, lerp, noise1, get(id, opts)` — `get` nạp tài sản khác (vd HC dùng NV, BC đặt DC vào).
Đơn vị mét, Y hướng lên, người cao ~1,5–1,9 m. `times` nhiều mốc → preview tự ghép contact sheet (tối đa 4).
Render: `cd cine3d && node kinhdi/tools/preview.mjs NV001 NV002` hoặc `--all NV` → `kinhdi/previews/<ID>.jpg` + `<ID>.json` (tris, buildMs, lỗi).
Mục tiêu hiệu năng: build < 3 s, nhân vật < 60k tam giác, bối cảnh < 400k, dùng chung geometry/material khi lặp.

## Tiêu chuẩn
Phim tài liệu bí ẩn 3D điện ảnh; người tỷ lệ tự nhiên (đầu ≈ 1/7,5 chiều cao), đa dạng tuổi, trang phục đúng thời kỳ; bối cảnh đúng quốc gia/giai đoạn;
ánh sáng điện ảnh, sương, mưa, tuyết, bóng đổ. Người minh họa trung tính — không người thật cụ thể, không thi thể, thương tích, máu, vũ khí tấn công, cảnh gây án.
Chỉ procedural / CC0 / tự sáng tác; ghi nguồn + giấy phép mọi thứ lấy ngoài. Không API trả phí, không tải mô hình/âm thanh có bản quyền.

## Registry (`kinhdi/registry/<CAT>.json`) — một mảng, mỗi phần tử:
```json
{"id":"NV002","name":"...","desc":"...","path":"cine3d/kinhdi/nv.js#NV002","preview":"cine3d/kinhdi/previews/NV002.jpg",
 "source":"procedural three.js (kinhdi/lib/human.js)","license":"MIT (mã của dự án)","origin":"new|reused|adapted",
 "reuse_of":null,"videos":["KA01"],"shared":false,"status":"built|needs_fix","self_check":"đã xem preview: ...","issues":[]}
```
`origin`: `reused` = dùng nguyên tài sản/engine có sẵn, `adapted` = dựa trên có sẵn + chỉnh, `new` = làm mới.
Điểm QA chính thức do điều phối viên chấm (kiểm tra tự động + chấm ảnh bằng Claude vision qua API, ghi bằng chứng); tác nhân phải tự xem preview và sửa trước khi giao.

## Nhịp làm việc
Làm theo lô 20 tài sản (hoặc phần còn lại): dựng → render preview → tự xem (Read ảnh) → sửa → ghi registry → ghi 1 dòng vào `kinhdi/registry/PROGRESS.md`.
Nếu phiên bị gián đoạn: đọc registry + PROGRESS.md, làm tiếp ID chưa có, không làm lại.
