# QA Pilot KA01 · Đèo Dyatlov (`pilot_KA01_v3.mp4`, bản duyệt `pilot_KA01_v3_review.mp4`)

**Người chấm:** Claude Code (phiên điều phối). Không dùng API trả phí.

**Cách chấm:**
- Xem khung hình trích từ chính file MP4: 1 khung/giây (`qa/sheet_1..3.jpg`, của v1) và các khung kiểm tra sau khi sửa (`qa/v2_fix.jpg`).
- Xem phổ âm (`qa/spectrum.png`) và đo âm lượng bằng FFmpeg `ebur128`.
- Tôi không nghe được bằng tai. Phần âm thanh chỉ chấm theo số đo và phổ. **Cần Tổng Thống nghe để duyệt giọng và mix.**

## Thông số kỹ thuật (đo trên file giao)

| Hạng mục | Kết quả | Yêu cầu | Đạt? |
|---|---|---|---|
| Thời lượng | 59,5 s | 45–60 s | ✔ |
| Hình | H.264 1920×1080, 24 fps, BT.709 (primaries / trc / matrix) | BT.709 | ✔ |
| Âm thanh | AAC 48 kHz stereo; **−14,1 LUFS**; true peak **−1,5 dBTP**; LRA 2,8 LU | −14 LUFS, ≤ −1,5 dBTP | ✔ |
| Giọng | VieNeu-TTS "Thiện Minh", 12 đoạn, 0 lỗi; QA của TTS báo 1 dòng phụ đề > 22 ký tự/s | – | ✔ (có cảnh báo nhẹ) |
| Nhạc | NH005 làm nền, tự giảm khi có giọng (sidechain); NH001 vào ở shot cuối | Có nhạc | ✔ |
| SFX | 9 lớp: gió, bão tuyết, bước chân, lửa trại, giấy, ù trầm | Có SFX | ✔ |
| Phụ đề | Phụ đề cứng (libass) + phụ đề mềm `mov_text` (vie) + `pilot_KA01.srt`; chữ lấy đúng 100 % từ kịch bản | Có phụ đề | ✔ |
| Nguồn đồ họa | DH001, DH005 có dải "Nguồn ·" in trên hình. Chi tiết trong `SOURCES.md` | Gắn nguồn trước khi xuất | ✔ |
| An toàn | Không có thi thể, thương tích hay cảnh tấn công; dòng "Hình ảnh tái dựng minh họa bằng 3D" trong 6 s đầu | – | ✔ |

## Điểm theo mục tiêu (thang 0–10)

| Trục | Mục tiêu | Điểm chấm | Đạt? |
|---|---|---|---|
| Camera | ≥ 8 | **6,1** | ✘ |
| Ánh sáng | ≥ 8 | **5,9** | ✘ |
| Chuyển động | ≥ 7 | **5,2** | ✘ |

**Kết luận:** pilot đạt đủ thông số kỹ thuật và thủ tục (giọng, nhạc, SFX, phụ đề, nguồn, −14 LUFS, BT.709). **Chưa đạt mục tiêu thẩm mỹ** về camera, ánh sáng và chuyển động. Đây là bản để Tổng Thống duyệt hướng đi, chưa phải bản phát hành.

## Từng đoạn: chỗ nào chưa đạt

| Shot | Thời gian | Nội dung | Camera | Ánh sáng | Chuyển động | Chưa đạt vì |
|---|---|---|---|---|---|---|
| S01 | 0,0–9,0 | BC005 đèo đêm, đẩy máy chậm | 6 | 6 | 5 | Tiền cảnh tuyết phẳng, ít chiều sâu. Rừng low-poly lặp lại. Đẩy máy mượt nhưng quá ít biến động |
| S02 | 9,0–15,1 | DH001 bản đồ, Ken Burns | 5,5 | – | 5 | Bản đồ hiện cả 30 vụ, **không chỉ rõ Ural**. Chữ trên đồ họa nhỏ |
| S03 | 15,1–19,0 | HC005 v2 dựng lều: người kéo dây + người đóng cọc, chạng vạng | 6,5 | 6,5 | 6 | Đã sửa ở v3: nhịp kéo dây và nhịp búa rõ; có đồi, rừng thông xa, sương. Còn yếu: mặt người đơn giản, bạt nhấp nhô nhẹ, búa nhỏ trong khung |
| S04 | 19,0–26,6 | DC015 lều rách trong bão | 6,5 | 6 | 5 | Mảng tuyết trên lều trông như bong bóng trắng. Ánh sáng xám phẳng, chưa có key light hay rim |
| S05 | 26,6–30,0 | FX005 dấu chân | 6 | 5,5 | 5 | Tương phản thấp kể cả sau khi chỉnh. Dấu chân dạng elip đơn giản |
| S06 | 30,0–35,1 | BC006 bìa rừng, lửa tàn | 6,5 | 6,5 | 5 | Bố cục cân đối, ánh lửa ổn. Gần như tĩnh |
| S07 | 35,1–39,1 | HC001 người đọc hồ sơ | 6,5 | 6,5 | 5,5 | Tờ giấy dưới đèn bị cháy sáng. Tường sau trống |
| S08a | 39,1–45,5 | DH005 bản đồ sườn núi | 5,5 | – | 5 | Đồ họa tĩnh, chỉ có Ken Burns. Bản đồ cách điệu (có ghi rõ trên hình) |
| S08b | 45,5–50,9 | BC005 sườn dốc, tuyết bay | 6 | 5,5 | 5 | Bông tuyết sát ống kính quá to và sáng, gây rối mắt |
| S09 | 50,9–59,5 | DC015 kéo máy ra, thẻ tiêu đề | 6,5 | 6 | 5,5 | Sương làm hình bệt màu ở giữa đoạn. Thẻ tiêu đề rõ |

## Muốn lên camera 8 / ánh sáng 8 / chuyển động 7 cần làm gì

1. **Ánh sáng:** mỗi shot cần key light có hướng (trăng hoặc đèn pin), rim tách chủ thể khỏi nền, và vùng tối sâu. Hiện các shot ngoài trời bị xám đều do fog cộng hemi light mạnh.
2. **Camera:** thêm tiền cảnh (cành cây, gậy trượt, mép lều) để tạo thị sai. Dùng ống kính dài cho cận cảnh, dùng rack focus. Cần cảnh chuyển có chủ đích, không chỉ push-in.
3. **Chuyển động:** HC005 và HC003 đã có chu kỳ động tác thật ở v3 (6,2 và 6,0 điểm). Bước tiếp theo: tăng biên độ, thêm  chu kỳ động tác thật (đóng cọc, căng bạt, đi lún tuyết có trọng tâm). Vải lều phải phần phật theo gió (biến dạng đỉnh theo thời gian), không đứng yên.
4. **S02:** cần một bản đồ riêng KA01 zoom vào Bắc Ural, thay cho bản đồ 30 vụ.
5. Các việc trên là nâng cấp tài sản và shot, làm offline được, không cần API trả phí. Ước tính 1–2 phiên làm việc.
