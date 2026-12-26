# Cine3D / Opus3D — checkpoint


## 23/12/2026 — Gói tài sản 138
Đã làm 164 món (kế hoạch 138), điểm tự chấm thấp nhất 7/10, trung bình 8,9/10. 31 kịch bản cũ dịch lại không đổi một file; 93 khung hình phim cũ giống hệt từng điểm ảnh. Cách dùng: `docs/TAISAN-138.md`.
**Luật mới (24/12):** giọng đọc không đọc tên MC, xem `AGENTS.md`; `compile.py` tự chặn.
**Việc tiếp theo:** chủ kênh xem bảng nhân vật và clip thử, rồi mới làm lô 10 phim mới (`nguoi: 2`, `thoai: 2`), chạy thử 1 phim trên GitHub trước.

## v3 — 2026-12-23: bộ dựng phim dài từ kịch bản chữ + máy GitHub kín
| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Kịch bản chữ `film.txt` → phim 12 phút (`films/_lib/`: compile.py tự đạo diễn, film.js vẽ, mix.py nhạc + tiếng động) | ✅ | hướng dẫn `docs/FILM-DSL.md` |
| Bộ kiểm khung hình `films/_lib/check.mjs` (mặt bị che, ra ngoài khung, khung trống) | ✅ | chạy trước mỗi lần render |
| Nhân vật: mắt, mũi, lông mày vẽ lại; 20+ loài vật; bối cảnh làng, cung, biển, hang, thủy cung | ✅ | `films/_lib/actors3.js`, `world.js` |
| Làm trọn phim trên GitHub Actions từ gói mã hoá (`cloud/`) | ✅ | nhánh `c3-queue`, cần secret `CINE3D_RUN_KEY` |
| 30 phim dài 23/12 (H01-11 … H07-04) | ✅ 30/30, mỗi phim 12:03–12:36, 1080p | SEO + nguồn kịch bản trên Drive, MP4 gửi qua app |
| Thoại v2 (`thoai: 2`): `direct.py`, `say.py`, `dialogue_check.py`, `docs/DIALOGUE.md` | ✅ thử 2 cảnh, 25 câu; `cloud/runner.sh` chạy trọn phim 18 giây trong môi trường cài mới; ⏳ chưa chạy trên GitHub, chờ chủ kênh nghe bản so sánh | 30 phim cũ biên dịch ra y hệt (0 tệp khác) |

Kịch bản và nguồn phim không commit (repo công khai). Các prerelease `c3-*` là gói mã hoá, xoá được sau khi đã tải phim.

---

## v2 — 2026-12-11 17:00 (+07)
| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Lemo-Opuscar 439b98a (= upstream main), 99 style + OPUSCAR 98 (98 mục, 17 là 3D) | ✅ | `tools/opuscar98.py list`; bản sao `~/.cine3d/opuscar98_styles.json` |
| Vá lỗi: `setup.sh` của Lemo xoá `styleboard/` khi cập nhật → OPUSCAR 98 mất | ✅ | `install.sh lemo` thêm lại + chép cache; `opuscar98.py` tự dùng cache |
| FFmpeg 7.0.2 · Blender 5.3.1 bpy · three.js r170 · VieNeu v3 Turbo · Python venv Lemo (core + music) | ✅ | `install.sh` (idempotent), `vtts doctor` OK |
| Nhân vật người lớn `engine/kit/adult.js` (IK tay, đi trong áo dài, 9 biểu cảm, vai quynh/chua) | ✅ | `films/_modelsheet ?view=adult|adultfaces` |
| Bối cảnh cổ trang `engine/kit/court.js` (nhà gỗ lim, chữ Hán thật, sập, mâm, đèn lồng, khói) | ✅ | |
| 5 look điện ảnh `engine/looks.js` + `engine/postx.js` (rembrandt, gongbi, hamlet, deakins, inkwash) | ✅ | pilot 15 s, Drive "TRẠNG QUỲNH – 5 CINEMATIC PILOTS" |
| Phim thử 30 s × 5 preset (`films/tq30`, không commit) | ✅ QA PASS | Drive "Cine3D Opus3D v2 – test 5 phong cách 3D (Trạng Quỳnh 30s)" |
| Báo cáo v2 | ✅ | `docs/REPORT.md` (phần v2) |

| v2.1: 5 vai mới `vuaLe`, `quanVan`, `coDiem` (nữ), `linh`, `dan` + 5 kiểu mũ (bình thiên, nón dấu, khăn, khăn vấn, không mũ) | ✅ | `_modelsheet ?view=cast` |

Việc tiếp theo v2: (1) chọn phong cách cho phim Trạng Quỳnh dài — **BLOCKED_OWNER_DECISION**; (2) tạc đầu/tay bằng Blender → GLB; (3) ~~thêm vai~~ xong v2.1; (4) bối cảnh phủ chúa, chợ, đình, bến sông; (5) chạy thử GitHub Actions.
Nguồn phim (không commit vì repo công khai): `films/trang-quynh`, `films/tq30` — bản .zip trên Drive.

---
## v1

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

## Lô 60 phim (24/12/2026)
- 51 phim lẻ 12 phút: dựng xong trên runner (c4-01…06), 1080p24, −14 LUFS; 9 tuyển tập H08 (c4-h08). Kết quả nằm ở prerelease mã hoá `c3-<phim>`, `c3-h08-xx`; SRT/JPG/JSON trên Drive "Mây Ngũ Sắc – Phim dài 12 phút – SEO".
- Công cụ viết kịch bản: `cloud/viet/`. Ghép tuyển tập: `cloud/runner_h08.sh`.
- 24/12/2026 12:45: 60/60 đã giao (51 phim lẻ, 9 tuyển tập). SRT/JPG/JSON và Matrix trên Drive. Việc chờ chủ kênh: chọn phim đăng, merge PR, dọn prerelease `c3-*`.
