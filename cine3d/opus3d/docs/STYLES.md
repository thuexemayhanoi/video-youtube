# 5 phong cách (preset) — cùng một cảnh, đổi bằng `?style=`

Mỗi preset quyết định: kiểu tô bóng, độ chi tiết hình học, biến đổi màu, tone mapping, bóng đổ, cường độ đèn, kiểu trời/mây, viền mực,
nhịp hoạt họa (stop-motion), hậu kỳ (DOF, bloom, grade, grain), font chữ và bảng nhạc cụ. Mô hình/động tác/bối cảnh **không đổi**.

| Preset | Tên | Tô bóng · hình học | Ánh sáng · hậu kỳ | Chữ | Nhạc (mix.py) | Hợp với |
|---|---|---|---|---|---|---|
| `stylized` | Stylized 3D Cinematic | smooth, Physical (sheen/clearcoat), chi tiết 1.0 | 3 điểm + rim, PCF mềm, DOF 36 mẫu, bloom, ACES, grain 1 | Playfair Display + Be Vietnam Pro | tranh, sáo, pad ấm, trống / ACE "warm orchestral" | cổ tích, gia đình, phiêu lưu |
| `lowpoly` | Cinematic Low-poly 3D | flatShading, chi tiết 0.34, nhiễu đỉnh seed | pastel (+10% trắng), sương dày ×1.35, Neutral TM, grain 0 | Quicksand (hoa, giãn chữ) | kalimba, sáo, pad kính, mõ / ACE "marimba ambient" (+3 cung) | thế giới giả tưởng, du hành, thư giãn |
| `cel` | Cel-shaded 3D | MeshToon 3 bậc (112/190/255) + viền mực vỏ lật | bóng cứng, trời 4 dải, không TM, DOF nhẹ | Bangers + Be Vietnam Pro viền đen | tranh sáng, sáo, trống / ACE "anime action" | anime, hài, thiếu nhi năng động |
| `clay` | Claymation 3D | dày đỉnh ×1.15, nặn lồi lõm + vân tay (bump shader), sheen sáp | **12 hình/giây + rung boil**, flicker ±1.2%, DOF mạnh (tiểu cảnh), ACES ấm | Baloo 2 | marimba, huýt sáo, reed, mõ / ACE "whimsical stop-motion" | hài gia đình, thiếu nhi, quảng cáo ấm |
| `photoreal` | Photorealistic CGI | PBR + texture CC0 (vỏ cây, rơm, đất, đá, gỗ), chi tiết 1.2 | HDRI trời mây + env, bóng 4096, ACES, quang sai 0.12%, grain 3 (ffmpeg) | Cormorant Garamond + Be Vietnam Pro | tranh, sáo, dây / ACE "minimal cinematic" | phim dài nghiêm túc, trailer, poster |

Ghi chú:
- `photoreal` = **môi trường** hướng chân thực; nhân vật vẫn tạo hình cách điệu (như phim CGI chiếu rạp). Cần ảnh chân thực hơn (poster, thumbnail,
  1–2 shot chèn): `tools/export_glb.mjs` → `tools/blender/render_glb.py` (Cycles path tracing, ~100 s/khung 960×540 24 spp trên 2 vCPU).
- `clay`: chỉ nhân vật/đạo cụ/hiệu ứng khóa 12 hình/giây; máy quay vẫn mượt 24 fps (theo TECHNIQUE.md của Lemo-Opuscar).
- Grade điện ảnh phủ thêm (`?grade=`): `silver-bw`, `ortho-amber`, `technicolor`, `storybook`, `cyan-16mm`, `sunrise-35mm`, `deakins-dusk`, `teal-gold`, `imax-night`.
- Thêm preset mới: chép một file trong `engine/presets/`, đổi `id`, khai báo trong `presets/index.js`; mọi phim dùng được ngay.

## OPUSCAR 98 → preset
17 phong cách 3D + 4 phong cách 2.5D của OPUSCAR 98 được ánh xạ sang preset gần nhất trong `docs/OPUSCAR98.md`. Quy trình dùng một phong cách OPUSCAR:
1. `python3 tools/opuscar98.py show 38` — đọc mô tả, prompt, shot, hướng dẫn đạo diễn (tài liệu của LemoLab, chỉ dùng làm phim của mình).
2. Chọn preset gần nhất + `?grade=` phù hợp, chỉnh bảng màu/ánh sáng trong `scene.js` theo prompt (màu hex, góc nắng, sương…).
3. Học **ngữ pháp** (máy quay, màu, nhịp) — không tái tạo nhân vật/cảnh của phim gốc.

## v2 — 5 look điện ảnh (OPUSCAR 98 + Lemo) phủ lên preset
| Look | Gốc | Preset nền | Hậu kỳ | s/khung (2 vCPU) |
|---|---|---|---|---|
| `rembrandt` | OPUSCAR #45 Rembrandt Top-Light Oil Painting | photoreal | đèn đỉnh + Kuwahara sơn dầu + canvas + vecni | 4,8 |
| `gongbi` | OPUSCAR #60 Gongbi Court Painting on Silk | cel | men lụa 30 %, nét dây sắt nâu, không bóng | 2,0 |
| `hamlet` | OPUSCAR #21 Deep-Focus Fog Castle, 3D B&W | photoreal | trắng đen bạc, sương, giữ màu vật key | 3,4 |
| `deakins` | OPUSCAR #80 3D Dusk, Deakins Light | photoreal | nắng 1–2°, giảm bão hòa | 4,4 |
| `inkwash` | Lemo-Opuscar Chinese Ink Wash | cel | mực 5 sắc độ, giấy dó, 12 hình/giây | 1,6 |
OPUSCAR 98 đủ 98 mục (`tools/opuscar98.py list`; bản sao cố định `~/.cine3d/opuscar98_styles.json` vì `setup.sh` của Lemo xoá `styleboard/` khi cập nhật).
