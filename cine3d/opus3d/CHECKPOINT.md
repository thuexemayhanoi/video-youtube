# Cine3D / Opus3D — checkpoint


## 23/12/2026 — Gói tài sản 138
Đã làm 164 món (kế hoạch 138), điểm tự chấm thấp nhất 7/10, trung bình 8,9/10. 31 kịch bản cũ dịch lại không đổi một file; 93 khung hình phim cũ giống hệt từng điểm ảnh. Cách dùng: `docs/TAISAN-138.md`.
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

## Kho tài sản Linh Thú (557 món, nhánh claude/loving-hamilton-c45ulk)
Sổ: `channels/linh-thu-thuy-mac/DANH_MUC_TAI_SAN_557.xlsx`. Mã nguồn: `engine/kit/linhthu/`. Xem một món: `node tools/qa_assets.mjs D01` → `qa/assets/D01.jpg`. Đánh dấu: `tools/so_tai_san.py`.
- 2026-12-23 · B1–B6 (6 dạng thân) + A08 (sổ, bảng mẫu) QA đạt. Lõi: sdf (nặn khối), chain (dây thân), head, wing, tail, horn, biped, postbw.
- 2026-12-23 · A02–A07, A09–A11 QA đạt: look đen trắng/mực trong film.js, kiểm tách sáng, hồi/chương, `tools/chia_doan.mjs`, 9:16, `tools/so_vai.py`, `core/lap.js` (lắp linh thú từ thông số), `people/A10_sinh_nguoi.js`, 5 góc máy `core/may.js`. Phim thử: `films/_ci`.
- 2026-12-23 · C01–C25 QA đạt (25 bộ phận gắn thân, `parts/`). Dùng qua `lap(S,{than,gan:[['nhieuDuoi',{n:9}]]})`.
- A12 giọng: `voices/dung_giong.py` + `voice_bible.json` (30 giọng, mẫu trong `voices/mau`), chờ kiểm bằng ASR. A01 chạy thử: `.github/workflows/linhthu-smoke.yml` (đẩy `channels/linh-thu-thuy-mac/ci/N.json`).
- 2026-12-23 · D01–D22 QA đạt (`creatures/`, mỗi con là một thông số `lap()` + động tác riêng; phim gọi `asset.tao(S)`). Kèm `core/lua.js` (lửa, hạt mưa), `core/xich.js` (xích).
- 2026-12-23 · D23–D55 QA đạt: đủ 55 linh thú nhóm D. Thêm `core/xu.js` (lông xù, 10 mặt nạ gỗ), `core/phu.js` (nhiều dạng tan vào nhau, vật cầm bám tay, sương, giấy vẽ).
- 2026-12-23 · F01–F35, G01–G15, H01–H12 QA đạt (people/costumes, hair, faces; ghép bằng ghep() trong people/bo.js, phụ kiện costumes/phukien.js).
- 2026-12-23 · E01–E21 QA đạt (mythic/, động tác chung mythic/_chung.js, vũ khí dùng lại cho L trong props/_lam.js). Tiếp: Đợt 6 I, J, K.
- 2026-12-23 · I01–I15 QA đạt (sets/terrain/, thư viện cảnh core/canh.js: dat, da, cay, rungCay, co, nuoc, dai, bienMay, roi, tiaSang, sao; mỗi file export h(x,z)). I02 1,03 s/khung, I06–I08 I13 0,53–0,60 s.
- 2026-12-23 · J01–J12, K01–K15 QA đạt. Kiến trúc: core/kien.js (class Kien: nhà, lầu, mái, cầu, thành, thuyền; xong() tự vẽ độ sâu trước nên nhanh hơn ~25%). Nội thất: core/trongnha.js (noi, đèn nhấp nháy, tia nắng) + core/dodac.js (đồ đạc, hình vẽ canvas). Chậm hơn 0,5 s: J01 0,62, K09 K10 0,56, K12 0,84. Tiếp: L (props/_vat.js).
- 2026-12-23 · L01–L93 QA đạt (93 đạo cụ, có vòng đánh dấu điểm bám tay). Sinh bằng khuôn props/_vat.js (vat, bam: điểm cầm) + core/dodac.js. L80–L89 dùng core/xu.js matNa. Tiếp: M (fx/_fx.js).
- 2026-12-23 · M01–M20 QA đạt (clip 5 s ở qa/clip, tools/qa_clip.mjs đo chớp và tua ngược). Khuôn fx/_fx.js (hieu, tam, banSao); hàm xuất sẵn: tuyet, mua, set, khoi, dongLua, songLon, thac, mucLoang, chuyen, haoQuang… Tiếp: Đợt 8 (N, O, P).
- 2026-12-23 · P001–P150 QA đạt: channels/linh-thu-thuy-mac/sfx (cong_thuc.py → recipes.json → tao_sfx.py; phieu.py vẽ phổ; kiem_clap.py chấm bằng CLAP offline). Chưa có tai người nghe duyệt; 12 tiếng điểm 71 nên nghe lại. Tiếp: N, O.
- 2026-12-23 · N01–N30 QA đạt (voices/voice_bible.json, asr = độ rõ lời do máy nghe lại). O: 39/40 đạt, tải bằng music/lay_nhac.py (tự cắt đoạn hẫng O09, O12); O05 đang tạo lại (jobs/o-lai-3.json). tools/phieu_am.py vẽ phiếu N/O. Tiếp: A01 A12 A13, O05, Đợt 9.
- 2026-12-23 · Đợt 9: 556/557 đạt (A01, A12, A13 đạt; lượt chạy lại 51441102763 còn chờ máy). Còn O05 (chờ lượt nhạc 51446884545: tải bằng lay_nhac.py, xem 'hang' ≤ 8 rồi chấm). Trang tổng: tools/trang_tong.py → qa/contact_557.jpg và trang xem/nghe.
- 2026-12-23 · XONG 557/557. O05 tạo lại đạt (run 51446884545); chạy thử GitHub đạt trọn (run 51441102763). Việc còn lại: người nghe duyệt N, O, P.
- 2026-12-25 · Chủ kênh duyệt bộ 557 tài sản, gồm cả N, O, P. Sẵn sàng dùng dựng phim.
- 2026-12-25 · Gộp nhánh vào main (tiến thẳng, b8f3d35). Video thử 15 giây dựng từ D01, M17, I01, J04, N01, N18, O01 và tiếng động P: 5 cảnh, 1080p, 24 khung/giây, khoảng 1 giây/khung. Mã và phim nằm ngoài Git như quy ước.
- 2026-12-25 · Cáo mới: `core/long.js` phủ lông xù nhiều lớp (bật bằng `xu: 1` trong LOAI, hiện chỉ loài `cao`; số lớp tự giảm khi cáo nhỏ trong khung), dáng chân thấp, đầu và tai riêng, đuôi kiểu `cao`. Ảnh hưởng D01, D50, C01, C24, M17, M18. Giá: D01 đầy khung khoảng 1,4 giây/khung, trong phim 0,9–2,2 giây/khung. M18: vị trí vật chiếu bóng phải đặt ở `root`, không đặt ở nhóm cha (nếu không đầu, đuôi lệch khỏi thân).
- 2026-12-25 · Giọng chủ kênh khoá: MC nữ Thu Hà = N01 (VieNeu Quỳnh Anh 0,93). Luật ở `channels/linh-thu-thuy-mac/CLAUDE.md`; kiểm bằng `voices/kiem_mc.py`. Giọng nam cũ giữ ở `voice_bible.json › du_phong`.
