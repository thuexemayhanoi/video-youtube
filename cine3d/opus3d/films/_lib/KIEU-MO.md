# 10 KIỂU MỞ PHIM (dòng đầu phim: `mo: <kiểu>`)
Bắt buộc ở phim mới: `vung:` (24 vùng trong vung4.js) · `mo:` · `the:` (sach go cuonthu giaydo cauvong muc saodem ruybang, thêm `duoi` để đặt dưới).
Cảnh mở được đặt TRƯỚC `@intro` (8–25 giây). Cú máy mở: `! mo:baxuong|luotngang|tudat|quavai|vatlen|xoay|tumay|tienvao [vai hoặc đạo cụ]`. Màn đen có tiếng: `fx den 3`. Tông: `| nguocsang` (bóng đen ngược nắng), `| hoico` (hồi cổ).

1. caotrao – cắt vào đúng lúc nguy nhất của truyện, dừng ở câu lửng, rồi thẻ tên, rồi quay lại đầu.
2. hoithoai – hai người đang cãi/nói dở, không lời dẫn trong 20 giây đầu.
3. cauhoi – người dẫn hỏi thẳng người xem một câu cụ thể của truyện.
4. vatbiak – `mo:vatlen` cận một món đồ lạ, chưa giải thích.
5. baytroi – `mo:baxuong` hoặc `mo:tumay`, tả tiếng động, mùi, thời tiết của vùng.
6. tieng – `fx den 3`, chỉ có tiếng và một câu nói, rồi hình mới sáng.
7. ongke – ông/bà kể cho cháu, đứa cháu ngắt lời.
8. dauvet – bắt đầu từ dấu tích hôm nay (cây, hòn đá, tục lệ) rồi `hoico` về xưa.
9. hanhdong – rượt đuổi, chạy trốn, thi đấu; người chạy qua khung.
10. bongden – `nguocsang`, bóng người trên nền trời, lời dẫn ngắn như truyền thuyết.

Luật chống lặp (cloud/chonglap.py chặn): 2 phim liền nhau không trùng vùng, kiểu mở, thẻ tên; trong 5 phim liên tiếp không quá 1 phim có câu dẫn đầu bắt đầu bằng "Ngày xưa / Ngày xửa / Có một… / Ở làng nọ"; bối cảnh cảnh đầu không trùng phim trước; một bối cảnh không chiếm quá 35% số cảnh của phim.
