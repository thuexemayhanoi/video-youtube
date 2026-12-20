# AGENTS · Asset Bible 320 (kênh kinh dị)

Hướng dẫn cho mọi tác nhân (người hoặc AI) tiếp tục giai đoạn "nền móng phim trường" trên nhánh `kenh-kinh-di/asset-bible-320`.
Giai đoạn này chỉ xây thư viện 320 tài sản; **chưa** sản xuất hàng loạt 30 video. Không merge vào `main` khi chưa được duyệt.

## Đọc theo thứ tự
1. `CHECKPOINT.md` (thư mục này): trạng thái, lô đã xong, việc tiếp theo.
2. `cine3d/kinhdi/CONTRACT.md`: quy ước kỹ thuật cho tài sản (API `build(K)`, thư mục, registry, ngân sách).
3. `plan_320.json`: danh sách gốc 320 tài sản + nhu cầu từng video KA01–KA30 (phân tích bằng Claude Opus 5.5).
4. `planning/kenh-kinh-di/README.md`: quy tắc nội dung của kênh.

## Ai làm gì
| Phần | File | Registry |
|---|---|---|
| Nhân vật NV, trang phục TP, hoạt cảnh HC | `cine3d/kinhdi/lib/human.js`, `nv.js`, `tp.js`, `hc.js` | `registry/NV.json`, `TP.json`, `HC.json` |
| Bối cảnh BC | `cine3d/kinhdi/bc.js`, `lib/setkit.js` | `registry/BC.json` |
| Đạo cụ DC | `cine3d/kinhdi/dc.js`, `lib/propkit.js` | `registry/DC.json` |
| Phương tiện PT, hiệu ứng FX, đồ họa DH | `cine3d/kinhdi/pt.js`, `fx.js`, `dh.js`, `graphics/` | `registry/PT.json`, `FX.json`, `DH.json` |
| Âm thanh AT, nhạc NH | `cine3d/kinhdi/audio/` | `registry/AT.json`, `NH.json` |
| Điều phối, QA, Bible, commit | `planning/kenh-kinh-di/asset-bible-320/tools/` | `qa_results.json`, file Bible |

## Vòng lặp Autopilot (lô 20 tài sản)
1. Dựng → `cd cine3d && node kinhdi/tools/preview.mjs <ID...>` (âm thanh: tạo .ogg + ảnh phổ).
2. Tự xem preview, sửa.
3. Ghi registry + 1 dòng `cine3d/kinhdi/registry/PROGRESS.md`.
4. Điều phối viên: `python3 tools/qa_score.py --ids ...` (chấm có bằng chứng; Claude vision qua `CLAUDE_API_KEY`, sổ chi phí `/home/user/claude_budget`), sửa FAIL, `python3 tools/build_bible.py`, cập nhật `CHECKPOINT.md`, commit + push nhánh này.

## Quy tắc bất biến
- Không sửa `cine3d/engine/`, `cine3d/tools/`, `toon/`, kênh khác; chỉ import/tái sử dụng.
- Không người thật, thi thể, thương tích, máu, vũ khí tấn công, cảnh gây án; không logo/thương hiệu thật; mật mã/thư tự sáng tác.
- Chỉ procedural, CC0, tự sáng tác; ghi nguồn + giấy phép. Không API trả phí mới để tạo tài sản (API Claude chỉ dùng để phân tích và chấm QA, có trần ngân sách do chủ kênh cấp).
- Không tự chấm điểm khi chưa có bằng chứng (preview, đo âm thanh). Không làm lại tài sản đã đạt.
- Phiên mới: đọc `CHECKPOINT.md` + registry, làm tiếp, không làm từ đầu.
