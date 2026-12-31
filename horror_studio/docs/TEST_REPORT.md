# Kết quả thử máy, 31/12/2026

Phim thử `films/DEMO`: 4 cảnh, 17 giây, 1920×1080, 30 khung/giây. Đủ bốn loại việc khó: cửa tự mở, cận mặt có thoại, đồ vật tự lệch cùng bóng người hiện ra, cú giật mình.
Phim thử không phát hành, ảnh lấy từ kho của phim trường Mỹ.

**Máy kết luận READY-FOR-REVIEW. Đây không phải điểm chất lượng: chưa ai chấm phim này, nên chưa có mốc 8/10 nào được xác nhận.**

## Chạy trọn trên GitHub

Lượt chạy 52907706306: kiểm thử, chia 2 máy, dựng song song, ghép, QA đều đạt. Có một máy mất 16 phút để cài ffmpeg; nay mỗi lần cài bị giới hạn 4 phút rồi thử lại.

## Kiểm thử module

27/27 bài đạt, 29 giây. Có bài chứng minh không file cũ nào bị sửa ngoài `studio/AGENTS.md`, và bài gieo lỗi giả để chắc máy bắt được.

## Thời gian dựng thật

| Cảnh | Nội dung | Máy GitHub, 4 nhân, giây/khung | Máy thử, 2 nhân, giây/khung |
|---|---|---:|---:|
| T01 | Cửa mở, đèn chớp | 0,45–0,49 | 0,68 |
| T02 | Cận mặt, câu thoại 3,9 giây | 2,28 và 3,59 | 7,10 |
| T03 | Khung ảnh lệch, bóng người | 0,50–0,67 | 0,88 |
| T04 | Giật mình | 1,98 và 8,17 | 6,95 |

Cảnh diễn viên chênh nhau tới 4 lần vì GitHub phát máy khác đời: có tập lệnh bf16 thì 2,0–3,6, không có thì khoảng 8.
Lấy trung bình 4 giây/khung, phim 110 cảnh dài 8:59 cần khoảng 10 giờ máy (6 đến 18 tuỳ máy), tức khoảng 1 giờ 20 phút khi chia 8 máy, chưa kể chờ xếp hàng.
Hai loại máy cho số đo khuôn mặt lệch dưới 0,01.

## Số đo của phim thử

| Phép đo | Kết quả | Ngưỡng của máy |
|---|---|---|
| Khung hình | 510 khung, 0 khung đứng, 0 khung tối mất chi tiết | |
| Chớp sáng nguy hiểm | 0 lần/giây | tối đa 3 |
| Đúng người (T02) | 0,87, thấp nhất 0,82 | dưới 0,50 / 0,363 thì dựng lại |
| Đúng người (T04, mặt sợ) | 0,76, thấp nhất 0,72 | như trên |
| Môi theo giọng (T02) | tương quan 0,43, lệch 0 khung | từ 0,25, lệch tối đa 4 khung |
| Mắt khi kinh hãi (T04) | mở gấp 1,89 lần ảnh gốc | từ 1,22 |
| Âm lượng | −14,1 LUFS, đỉnh −1,7 dBTP | −14 ±1, đỉnh tối đa −1 |
| Lời cao hơn nền | 15,3 dB | từ 8 dB |

## Lỗi tìm ra khi xem phim thử, đã sửa

1. **Mặt kinh hãi mà mắt vẫn lim dim.** Trong mã nguồn gốc, `np.maximum(lid, blink)` xoá mọi lệnh mở to mắt. Đã sửa, và thêm luật `flat_fear`: mặt sợ mà mắt không mở thì máy tự dựng lại.
2. **Chân mày nhoè, mặt mất nét.** Kéo chân mày quá 16 đơn vị làm mạng vẽ mềm. Đã chặn ở 16 và chỉnh lại 8 tâm trạng theo 24 mẫu thử. Độ giống người của T04 tăng từ 0,63 lên 0,76.
3. **Viền sáng giả quanh bóng người.** Viền nay lấy đúng ánh sáng ngay sau lưng người đó.
4. **Vệt khung ảnh cũ còn trên tường.** Vùng vá rộng hơn vật và mượn vân tường ở chỗ trơn nhất.
5. **Đỉnh đầu bị cắt lơ lửng trong khung.** Khung hình tự đẩy lên cho đỉnh đầu nằm ngoài mép.

## Chưa thử

- Chưa dựng cảnh nào của phim thật, vì chưa có ảnh.
- Chưa thử diễn viên nữ và mặt trẻ.
- Chưa có người nghe và chấm giọng Kokoro ở cảnh sợ.
