# Kênh Linh Thú Thủy Mặc · hướng dẫn cho agent

Đọc file này trước khi viết kịch bản, thu giọng, dựng hay QA bất kỳ video nào của kênh. `AGENTS.md` trỏ về đây.

## Giọng chủ kênh: đã khoá (chủ kênh yêu cầu ngày 2026-12-25)
- MC chính là **Thu Hà**, **nữ**, giọng miền Bắc, đọc **dịu dàng như kể chuyện**.
- Mã giọng **N01** trong `voices/voice_bible.json` (giọng nền VieNeu "Quỳnh Anh", tốc độ 0,93, chạy offline). Mẫu: `voices/mau/N01.mp3`.
- Mọi lời dẫn, lời chào, lời kết và lời trailer đều do Thu Hà đọc. Không dùng giọng nam cho lời dẫn, không đổi giọng nền hay thông số khi chủ kênh chưa cho phép.
- Khi tự xưng: "Thu Hà" hoặc "tôi", gọi người xem là "bạn".
- Nhân vật trong phim (N02–N30) vẫn dùng giọng riêng. Yêu nữ N18 cùng giọng nền với MC nên luôn giữ hiệu ứng chồng tiếng và vang, và không cho nói liền ngay sau MC nếu không có khoảng nghỉ.

Thu một câu: `python voices/dung_giong.py doc N01 "câu dẫn" ra.wav`

Cách đọc: câu ngắn 6–14 chữ, có dấu phẩy để lấy hơi; nghỉ 0,3–0,6 giây giữa hai câu; tốc độ từng câu chỉ xê dịch trong 0,90–0,95. Không hét, không giật gân.

## QA giọng: bắt buộc trước khi ghép phim
1. `python voices/kiem_mc.py lời_1.wav lời_2.wav …` phải báo ĐẠT cho mọi câu dẫn: đúng khoá, đúng giọng nữ, gần mẫu N01. Kiểm file lời riêng, chưa trộn nhạc.
2. Cho máy nghe lại từng câu (Whisper). Câu nào sai từ mang nghĩa thì đổi lời rồi thu lại, ví dụ "cáo trắng" hay bị nghe thành "cao chẳng".
3. Lời dẫn to hơn nền ít nhất 8 dB; cả phim −14 LUFS, đỉnh không quá −1 dBTP.
4. Phụ đề đúng từng chữ với lời đọc.

Một câu dẫn trượt mục 1 thì cả video trượt QA.

## Các luật khác
- Hình 3D đen trắng: dùng tài sản trong `cine3d/opus3d/engine/kit/linhthu/`, tra `DANH_MUC_TAI_SAN_A_Z.md`.
- Không gọi API trả phí. Không đưa kịch bản phim, giọng của phim hay khoá lên repo (repo công khai).
