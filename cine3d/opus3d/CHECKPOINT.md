# Cine3D / Opus3D — checkpoint

Cập nhật: 2026-12-11 01:05 (+07). Nhánh git: `cine3d-opus3d` (PR vào main, chưa merge). Quy tắc: một phim chỉ DONE khi MP4 + poster + SRT + qa.json PASS và đã lên Drive (bản xem trước ≤ 7 MB qua connector; MP4 1080p gửi qua app).

## Đã xong
| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Lemo-Opuscar pin `439b98af` (99 style + OPUSCAR 98 JSON), core + music tier | ✅ | `~/lemo-opuscar`, `lemo.managed=false` |
| FFmpeg 7.0.2 static (`~/.cine3d/bin`) | ✅ | Lemo `mux.sh` cần ≥ 7 |
| Blender 5.3.1 (bpy, Python 3.13) + Cycles CPU | ✅ | `tools/blender/render_glb.py` render được GLB xuất từ phim (960×540, 24 spp, ~100 s) |
| EEVEE/Workbench headless | ⚠️ chạy qua llvmpipe nhưng ~100 s/khung → không dùng cho sản xuất trên máy không GPU |
| VieNeu-TTS v3 Turbo (skill vieneu-tts) | ✅ | `vtts doctor` OK; phim thử QA PASS, CER 0.048 |
| Engine + 5 preset + kit (nhân vật, chim, bối cảnh, động tác, máy quay, hiệu ứng) | ✅ | `engine/` |
| 9 grade điện ảnh (gợi từ OPUSCAR 98) + danh mục OPUSCAR 98 | ✅ | `engine/grades.js`, `docs/OPUSCAR98.md` |
| Hàng đợi render đa tác nhân + checkpoint | ✅ | chạy thật 2 tác nhân × 35 job (4.320 khung, ~110 phút) |
| Workflow GitHub Actions `cine3d-opus3d.yml` | ⚠️ đã viết, **chưa chạy thử** | `docs/CI.md` |

## Phim thử `films/cay-khe` (36 s, 864 khung, 1080p24)
| Phong cách | QA | LUFS | s/khung (1 tác nhân, 2 vCPU, SwiftShader) | MP4 | Drive (bản 720p ≤ 7 MB) |
|---|---|---|---|---|---|
| stylized | PASS | −14.2 | 2.91 | 18 MB | ✅ |
| lowpoly | PASS | −14.1 | 2.10 | 18 MB | ✅ |
| cel | PASS | −14.2 | 2.09 | 22 MB | ✅ |
| clay | PASS | −14.1 | 3.59 | 27 MB | ✅ |
| photoreal | PASS | −14.2 | 3.36 | 33 MB | ✅ (+ thumbnail Blender Cycles) |

Drive: `Video YouTube - Thành phẩm/Cine3D – test 5 phong cách 3D (Cây Khế)` — https://drive.google.com/drive/folders/1Z2dXd-795Hzt7IyAVXFGMBV4ZsFENzjV

## Việc tiếp theo (ưu tiên)
1. Chạy thử `cine3d-opus3d.yml` với `cay-khe` 1 phong cách (đẩy `cine3d/opus3d/queue/test.json`).
2. Nâng tạo hình chim (thân thon hơn, lông có vân) và thêm 2–3 nhân vật chuẩn cho kênh cổ tích (cô Tấm, ông Bụt, mẹ kế) dựa trên `OUTFITS`.
3. Thêm bối cảnh: sân đình, giếng làng, cung điện, rừng, sông có thuyền; bộ đạo cụ (gánh, nón, thúng, chum).
4. Phim 10–15 phút đầu tiên: dựng `q=draft` 960×540 toàn phim để duyệt trước, rồi render final trên Actions.
5. Bản phối `--synth` cho từng phong cách nếu muốn nhạc dân tộc đồng bộ nhịp hình thay cho ACE-Step.

## Lỗi/giới hạn đã biết
- Không GPU: three.js chạy WebGL phần mềm (SwiftShader) — đúng hình nhưng chậm; máy có GPU nhanh hơn nhiều lần (`LEMO_ANGLE=default`).
- `photoreal`: môi trường chân thực, nhân vật vẫn cách điệu; ảnh "thật" hơn dùng cầu Blender Cycles (chậm trên CPU).
- Connector Google Drive giới hạn ~7 MB/tệp → MP4 1080p gửi qua app, Drive giữ bản xem trước + poster + SRT.

## Song song với engine `cine3d/` (phiên Claude khác, cùng ngày)
Repo đã có engine Cine3D riêng ở `cine3d/` (film.json, rig kid/bot, Kokoro tiếng Anh). Bộ này nằm ở `cine3d/opus3d/`, không sửa file nào của engine kia.
**Chờ Tổng Thống chọn**: giữ cả hai, hay hợp nhất (gợi ý: dùng `opus3d` cho phim cổ tích tiếng Việt; lấy `render_queue`/Blender bridge/grades sang engine kia nếu muốn).
