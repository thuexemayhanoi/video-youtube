# CHECKPOINT · Asset Bible 320

Cập nhật 2026-12-20 20:59 UTC · nhánh `kenh-kinh-di/asset-bible-320` (tạo từ `kenh-kinh-di/matrix-30-vu-an`). Sinh bởi `tools/build_bible.py`.

**Tổng: 320/320 đã dựng · 320/320 đạt QA ≥ 5 · video có ánh xạ: 30/30.**

| Hạng mục | Kế hoạch | Đã dựng | Đạt QA | Còn thiếu (ID) |
|---|---|---|---|---|
| NV Nhân vật 3D | 40 | 40 | 40 | — |
| BC Bối cảnh 3D | 45 | 45 | 45 | — |
| TP Trang phục | 30 | 30 | 30 | — |
| DC Đạo cụ, đồ vật | 75 | 75 | 75 | — |
| PT Phương tiện | 15 | 15 | 15 | — |
| HC Hoạt cảnh nhân vật | 30 | 30 | 30 | — |
| FX Hiệu ứng hình ảnh | 25 | 25 | 25 | — |
| AT Hiệu ứng âm thanh | 35 | 35 | 35 | — |
| NH Nhạc nền | 10 | 10 | 10 | — |
| DH Đồ họa, bản đồ, hồ sơ | 15 | 15 | 15 | — |

## Nhật ký lô

| Lô | Thời gian | Nội dung | Commit |
|---|---|---|---|
| 0 | 2026-12-20 | Khung kinhdi/ (preview three.js, kit, quy ước), plan 320 tài sản từ phân tích KA01–KA30 (Opus 5.5), công cụ QA + Bible | a |
| 1 (DC001–DC020) | 2026-12-20 15:47 | 20 đạo cụ đầu + propkit.js, chấm QA |  |
| 2 (AT001–AT020) | 2026-12-20 15:48 | 20 hiệu ứng âm thanh procedural, đo QA |  |
| 3 (BC001–BC020) | 2026-12-20 15:53 | 20 bối cảnh + setkit.js; QA âm thanh siết lại (thông số ≤6,5 + Claude đọc phổ, trần 7,5) |  |
| 4 (PT001–PT015, FX001–FX005) | 2026-12-20 15:55 | 15 phương tiện + 5 hiệu ứng, ptkit.js |  |
| 5 (NV001–NV040) | 2026-12-20 15:59 | 40 nhân vật + rig người lớn human.js |  |
| 6 (TP001–TP030, FX006–FX025, sửa DC001–DC020) | 2026-12-20 16:04 | 30 trang phục, 20 hiệu ứng, sửa 2 FAIL đạo cụ |  |
| 7 (NH001–NH010) | 2026-12-20 16:06 | 10 nhạc nền tự sáng tác/điều chỉnh, đo QA + đọc phổ |  |
| 8 (BC021–BC045, DC021–DC040) | 2026-12-20 16:09 | 25 bối cảnh còn lại + 20 đạo cụ |  |
| 9 (DH001–DH015, NV/TP v2) | 2026-12-20 16:16 | 15 đồ họa PIL + Natural Earth; rig người v2 (mặt, mũ, tư thế), render lại 70 NV/TP |  |
| 10 (DC041–DC060, sửa DC031, nâng 5 BC) | 2026-12-20 16:19 | 20 đạo cụ mới; mặt nạ chì cong; BC007/012/017/018/019 sáng hơn, thêm chi tiết thời kỳ |  |
| 11 (sửa FX016, nâng BC023/026/036) | 2026-12-20 16:22 | chữ phấn vẽ tay + bụi phấn; giường tầng rõ; sườn đồi ô-liu + nhà máy; mái vòm ga Dijon |  |
| 12 (DC061–DC075, sửa DC056) | 2026-12-20 16:24 | 15 đạo cụ cuối; gương đứng khung chạm, vải rủ |  |
| 13 (sửa DC065) | 2026-12-20 16:26 | vé xe buýt Ireland 2009 + tem ÉIRE hư cấu |  |
| 14 (sửa NV015/NV024/TP018/TP028) | 2026-12-20 16:30 | trench coat + fedora; parka viền lông + denim; khẩu trang + mũ lưỡi trai; áo len Bắc Âu + áo gió |  |
| 15 (nâng DC nhóm A; DH đối chiếu) | 2026-12-20 16:38 | 9 đạo cụ BASIC→STANDARD; ghi chú đối chiếu dữ kiện DH004 |  |
| 16 (QA không API · HC clip · pilot KA01) | 2026-12-20 20:59 | chặn API trả phí; chấm tay 70 NV/TP (rig v2), 30 HC bằng clip MP4, 14 BC nâng cấp; NV003/TP012 ≥6, HC003/HC005 ≥6; pilot KA01 59,5 s có giọng/nhạc/SFX/phụ đề/nguồn |  |

## Tiếp tục từ đây (phiên mới)

1. `git fetch origin kenh-kinh-di/asset-bible-320 && git checkout kenh-kinh-di/asset-bible-320`.
2. Cài toolchain: `sh cine3d/setup.sh` (hoặc chỉ clone Lemo-Opuscar ghim `439b98af` vào /root/lemo-opuscar + `npm ci`), `pip install numpy scipy pillow soundfile openpyxl`.
3. Đọc `AGENTS.md`, `cine3d/kinhdi/CONTRACT.md`, bảng trên: làm các ID "Còn thiếu"; FAIL xem `QA_REPORT.md`.
4. Sau mỗi lô: `qa_score.py --ids …` → sửa → `build_bible.py` → commit + push.

Không làm lại tài sản đã "Đạt QA". Không merge `main` khi chưa được duyệt.
