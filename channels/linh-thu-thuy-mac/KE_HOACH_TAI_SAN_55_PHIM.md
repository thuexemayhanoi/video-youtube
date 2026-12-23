# Kế hoạch tài sản · 55 phim dài Linh Thú (3D đen trắng)

Nguồn: `MASTER_MATRIX_55_PHIM.xlsx` (55 tập DT-001…DT-055) + bộ dựng 3D `cine3d/opus3d` (nhánh `cine3d-film-dsl`).
Phong cách: phim dài 3D đen trắng (`grade=silver-bw`), 16:9 1920×1080, 24 fps, 12–40 phút. Short: look `inkwash`, góc máy dọc 9:16 cắt từ cảnh đinh.
Nguyên tắc: mỗi phim một linh thú chính riêng, dàn vai người mới, tổ hợp bối cảnh mới; chỉ dùng lại engine và các khối dựng (thân, trang phục, mảnh kiến trúc).

## 1. Linh thú chính: 55 con, 6 dạng thân

| Dạng thân | Số con | Các tập |
|---|---|---|
| Rồng / rắn thân dài | 14 | Chúc Long, Giao Long, Ứng Long, Cá chép hóa rồng, Đông Hải Long Vương, Kính Hà Long Vương, Bồ Lao, Tù Ngưu, Ly Long, Nhai Tí, Thanh Long, Bạch Xà, Linh xà canh mực, Long thú cát |
| Thú bốn chân | 22 | Cửu Vĩ Hồ, Lục Ngô, Lộc Thục, Tranh, Bác, Quỳ, Long Mã, Bạch Hổ, Kỳ Lân, Bạch Trạch, Tỳ Hưu, Giải Trãi, Thao Thiết, Cùng Kỳ, Đào Ngột, Niên Thú, Ngọc Thố, Hổ đèn, Thú đeo mặt nạ, Cáo giữ ký ức, Nghê đá, Thú giữ tên |
| Chim | 9 | Tinh Vệ, Tất Phương, Toan Dữ, Chu Tước, Phượng Hoàng, Tam Túc Ô, Cửu Đầu Trùng, Hạc sương, Chim chở lửa |
| Thủy quái | 4 | Vô Chi Kỳ, Kình mực, Rùa chở đảo, Huyền Vũ |
| Dạng lạ, vô định | 2 | Đế Giang, Hỗn Độn |
| Yêu quái hình người | 4 | Họa Bì, Bạch Cốt Tinh, Hoàng Bào Quái, Ngưu Ma Vương |

Bộ phận đặc biệt cần làm (dùng chung để lắp linh thú): nhiều đuôi (5, 9), nhiều đầu (9), cánh (2, 4), sừng (1 sừng, sừng rồng, sừng trâu), râu rồng, vảy, bờm, mặt người trên thân thú, một chân, ba chân, sáu mắt, không mặt, mai rùa, thân rắn quấn, biến hình người ↔ thú, phát sáng, thân bằng mực.

Linh thú và nhân vật thần thoại phụ: khoảng 20 (2 Long Vương dạng người, thủy binh tôm cua, đàn cá chép, đàn chim, thầy trò Tây Du Ký cho DT-015 và DT-041–044, Hằng Nga, Đại Vũ, Hoàng Đế, Viêm Đế, Hứa Tiên, Pháp Hải, Tiểu Thanh, Ngụy Trưng, Viên Thủ Thành…).

## 2. Nhân vật người: khoảng 300–400 vai không trùng

- Mỗi phim 5–8 vai có tên (phim 30–40 phút 8–12 vai) và 10–20 vai phụ.
- Dựng bằng bộ sinh nhân vật tham số (tuổi, giới, chiều cao, dáng, mặt, râu, tóc, trang phục, mũ, đạo cụ).
- Sổ đăng ký vai (`cast_registry`) chặn trùng mặt và trùng trang phục giữa các phim. Chỉ người kể chuyện được lặp lại.
- Phim đen trắng không phân biệt vai bằng màu, nên mỗi vai phải khác ở dáng, độ sáng tối của trang phục và hình bóng.

Thư viện cần có:

| Loại | Số lượng |
|---|---|
| Trang phục cổ trang Trung Hoa (nông dân, ngư phủ áo tơi, thợ săn, tiều phu, lữ khách, thư sinh, quan văn, tướng giáp, lính, vua, hoàng hậu, cung nữ, đạo sĩ, hòa thượng, ni cô, thầy bói, thầy thuốc, thợ rèn, thương nhân, người chép sử, người vẽ bản đồ, thợ lặn, người gác, đầu bếp, nhạc công, trẻ em, ông bà già, tiên nữ…) | 35 |
| Kiểu tóc, mũ | 15 |
| Kiểu mặt (theo tuổi và giới) | 12 |

## 3. Bối cảnh: khoảng 75 địa điểm, lắp từ 42 khối

| Khối | Số lượng | Ví dụ |
|---|---|---|
| Địa hình | 15 | núi tuyết, rừng, rừng khô, khe đá và vực, bờ biển vách đá, sông, thác Long Môn, hồ băng, đầm lầy, sa mạc cồn cát, núi lửa, đồng hạn, dưới nước, biển mây, cung trăng |
| Kiến trúc | 12 | làng mái ngói, thành cổ bốn cổng, cung điện, chùa có chuông, đền, long cung, phố cổ, chợ, giếng, cầu, bến, Côn Lôn và cổng đá |
| Nội thất | 15 | thư phòng, bếp cung, nhà hoang, phòng ngủ, tiệm đèn, điện xử án, kho kiếm, nhà thuốc, hang, lễ đường, đài thiên văn, thư viện, kho báu, phòng vẽ bản đồ, khoang thuyền |

## 4. Đạo cụ, hiệu ứng, âm thanh

| Loại | Số lượng | Ví dụ |
|---|---|---|
| Đạo cụ | 80–100 | đỉnh đồng, chuông chùa, cổ cầm, kiếm cổ, ngọc, đồng hồ nước, cuộn lệnh trời, bản đồ, sách, 10 mặt nạ, đèn lồng, đèn dầu, ô giấy, xích, cối chày, trống, nến, bút lông, bia đá, tượng thú đá |
| Hiệu ứng | 20 | tuyết, mưa, giông sét, sương, khói, lửa, tro và dung nham, sóng lớn, xoáy nước, thác, bão cát, băng nứt, chòm sao, nhật thực, mực loang, phát sáng, biến hình, bóng đổ, mực bò |
| Giọng | 25–40 giọng phân biệt | VieNeu kết hợp Voice Director (CP03) |
| Nhạc | 30–50 đoạn | cổ cầm, nhị, sáo, trống |
| Tiếng động | khoảng 150 | |

## 5. Bộ dựng hiện có so với cần có

| Hạng mục | Hiện có (`cine3d/opus3d`) | Cần nâng cấp |
|---|---|---|
| Phong cách | `silver-bw`, `inkwash`, 5 look điện ảnh | Ánh sáng đen trắng (ngược sáng, sương thể tích, hạt phim); kiểm độ tách sáng tối giữa nhân vật và nền |
| Thú | khoảng 40 loài thường, có `rong`, `ran`, `ho`, `cao`, `rua`, `ca`, chim | Bộ lắp linh thú theo 6 dạng thân và khoảng 25 bộ phận; 55 công thức linh thú |
| Người | khoảng 40 loại vai cổ tích Việt và phương Tây, 9–10 biểu cảm, IK | Trang phục Trung Hoa, bộ sinh mặt và dáng, sổ chống trùng vai |
| Bối cảnh | làng, rừng, núi, ruộng, sông, hồ, biển, thủy cung, tuyết, cát, đình, chùa, cung, thành, giếng, cầu, chợ, thuyền | 42 khối theo kiến trúc Trung Hoa |
| Thời lượng | tối ưu cho 12 phút (1.750–2.000 từ, 15–19 cảnh) | Cấu trúc chương và hồi cho 12–40 phút; chia đoạn để dựng song song |
| Giọng | VieNeu, thoại v2 đạo diễn từng câu | Thêm giọng cho từng vai chính |
| Short | không có | Góc máy dọc 9:16 với look `inkwash` |

## 6. Khối lượng dựng và chi phí ước tính

- Thời lượng: theo Matrix hiện là 828 phút. Nếu đổi sang 12–40 phút (trung bình khoảng 22 phút) thì khoảng 1.200 phút, tức khoảng 1,7 triệu khung hình.
- Tốc độ đo được: 0,23–0,36 giây mỗi khung trên runner không GPU. Tổng khoảng 110–170 giờ runner, chạy 20 runner song song, miễn phí vì repo công khai.
- Chi phí Claude API (Opus 5.5), ước tính, sẽ chốt lại sau phim thử:

| Hạng mục | Ước tính (USD) |
|---|---|
| Kịch bản và thoại, khoảng 1–2 mỗi phim | 70–110 |
| Công thức linh thú, khoảng 0,5–1,5 mỗi con | 30–80 |
| Tổng | 100–200 |

- Code nâng cấp engine do Senior SEO Developer làm trong phiên, không tính tiền API.

## 7. Thứ tự làm

1. Gộp `cine3d/opus3d` từ nhánh `cine3d-film-dsl` vào nhánh làm việc, chạy thử bộ dựng trên GitHub (cần secret `CINE3D_RUN_KEY`).
2. Nâng cấp: ánh sáng đen trắng, bộ lắp linh thú (làm trước dạng bốn chân và rồng), trang phục Trung Hoa, sổ chống trùng vai.
3. Phim thử DT-001 Cửu Vĩ Hồ, 14 phút, kèm 1 short thủy mặc.
4. Pilot 5 phim theo Matrix (DT-001, DT-012, DT-027, DT-034, DT-045: mỗi mùa một phim).
5. Lô 01–05, mỗi lô 10 phim. Mỗi lô bổ sung các khối còn thiếu cho đúng phim của lô.
