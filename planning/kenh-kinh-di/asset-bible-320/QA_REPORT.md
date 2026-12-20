# QA REPORT · Asset Bible 320

Cập nhật: 2026-12-20 16:16 UTC. Sinh tự động bởi `tools/build_bible.py` từ `qa_results.json` (chấm bởi `tools/qa_score.py`).

Thang điểm: <5 FAIL (bắt buộc sửa) · 5–5,9 PASS BASIC · 6–6,9 PASS STANDARD · 7–7,9 PASS PRODUCTION · 8–10 PASS PREMIUM.

Bằng chứng: tài sản hình được render preview thật (`cine3d/kinhdi/previews/`), kiểm tra tự động (lỗi render, ngân sách tam giác, độ sáng/tương phản) rồi chấm ảnh bằng Claude Sonnet 5.5 vision theo rubric cố định; âm thanh được đo trực tiếp từ file (LUFS, true peak, clipping, im lặng, stereo, mối nối vòng lặp, độ rộng phổ). Không có điểm nào được chấm khi chưa có bằng chứng; chi tiết từng tài sản trong `qa_results.json`.

## Tổng hợp

| Hạng mục | Kế hoạch | Đã dựng | Đạt ≥5 | Điểm TB | Mới | Tái sử dụng | Điều chỉnh | Phân bố |
|---|---|---|---|---|---|---|---|---|
| NV Nhân vật 3D | 40 | 40 | 38 | 5.52 | 40 | 0 | 0 | FAIL: 2, PASS BASIC: 37, PASS STANDARD: 1 |
| BC Bối cảnh 3D | 45 | 45 | 44 | 6.08 | 44 | 0 | 1 | FAIL: 1, PASS BASIC: 13, PASS STANDARD: 31 |
| TP Trang phục | 30 | 30 | 28 | 5.45 | 30 | 0 | 0 | FAIL: 2, PASS BASIC: 27, PASS STANDARD: 1 |
| DC Đạo cụ, đồ vật | 75 | 60 | 39 | 6.19 | 60 | 0 | 0 | FAIL: 1, PASS BASIC: 9, PASS PRODUCTION: 1, PASS STANDARD: 29, —: 35 |
| PT Phương tiện | 15 | 15 | 15 | 5.92 | 15 | 0 | 0 | PASS BASIC: 7, PASS STANDARD: 8 |
| HC Hoạt cảnh nhân vật | 30 | 0 | 0 | — | 0 | 0 | 0 | —: 30 |
| FX Hiệu ứng hình ảnh | 25 | 25 | 24 | 5.97 | 21 | 0 | 4 | FAIL: 1, PASS BASIC: 9, PASS STANDARD: 15 |
| AT Hiệu ứng âm thanh | 35 | 35 | 35 | 6.77 | 14 | 0 | 21 | PASS PRODUCTION: 9, PASS STANDARD: 26 |
| NH Nhạc nền | 10 | 10 | 10 | 6.92 | 9 | 0 | 1 | PASS PRODUCTION: 5, PASS STANDARD: 5 |
| DH Đồ họa, bản đồ, hồ sơ | 15 | 15 | 15 | 6.64 | 15 | 0 | 0 | PASS BASIC: 1, PASS PRODUCTION: 6, PASS STANDARD: 8 |
| **Tổng** | **320** | **275** | **248** | | 248 | 0 | 27 | |

Video có danh sách tài sản: 30/30 · ID trùng: 0 · tài sản thiếu file: 0

## Tài sản FAIL hoặc chưa đạt

- NV015 Kỹ thuật viên điện tử Brazil 1966 — Cần sửa (FAIL) · 4.5: Trang phục là áo choàng trắng giống áo blouse phòng thí nghiệm, không thấy suit và áo mưa như mô tả; Không rõ là kỹ thuật viên điện tử Brazil 1966, thiếu chi tiết nhận diện (cà vạt, cổ áo, mũ mưa, dụn
- NV024 Thanh niên Mỹ 1978 — Cần sửa (FAIL) · 4.5: Không có áo parka rõ ràng: các nhân vật mặc áo len, áo cardigan hoặc áo khoác ngắn, không có mũ lông hay dáng parka dài; Quần jeans có nhưng giống nhau, chưa có chi tiết đặc trưng; Tư thế đứng cứng nh
- BC023 Khoang thuyền trưởng — Cần sửa (FAIL) · 4.5: Không thấy giường tầng trong khung hình, chỉ có một khối tối mờ bên trái; Cảnh quá tối, chi tiết gỗ và chất liệu gần như không đọc được; Đèn treo trông như chao đèn lơ lửng, không rõ dây treo hay đèn 
- TP018 Đồ thường ngày Nhật 1984 — Cần sửa (FAIL) · 4.5: Không thấy khẩu trang vải rõ ràng trên mặt người mẫu; Mũ lưỡi trai không rõ, chỉ giống mũ tròn/tóc đen nhỏ, không có lưỡi trai; Áo trông giống áo cổ đứng/áo len màu xanh xám, chưa rõ là áo khoác gió (
- TP028 Đồ cắm trại Phần Lan 1960 — Cần sửa (FAIL) · 4.5: Áo len không có họa tiết Bắc Âu rõ ràng, chỉ là màu xanh nhạt trơn; Không thấy áo gió bên ngoài, thiếu lớp trang phục theo mô tả; Quần dạ chỉ là hai khối nâu xám phẳng, không thấy chất liệu len dạ; Ng
- DC031 Mặt nạ chì — Cần sửa (FAIL) · 4.3: Trông như hai tấm phẳng nằm trên cỏ, không nhận ra là mặt nạ chì che mắt; Không có hình dạng mặt nạ cong ôm mặt, chỉ là tấm phẳng với lỗ chữ nhật; Dây buộc là một đường cong mảnh tách rời, không gắn v
- DC041 Hộp kẹo không thương hiệu — Đã dựng, chờ QA: 
- DC042 Nhãn cảnh báo — Đã dựng, chờ QA: 
- DC043 Cassette & máy ghi âm — Đã dựng, chờ QA: 
- DC044 Dù nhảy — Đã dựng, chờ QA: túi dù hơi nhỏ trong khung hình
- DC045 Túi tiền & tờ 20 USD — Đã dựng, chờ QA: 
- DC046 Cà vạt kẹp — Đã dựng, chờ QA: 
- DC047 Vé bóng rổ 1978 — Đã dựng, chờ QA: 
- DC048 Vỏ kẹo & hộp sữa — Đã dựng, chờ QA: 
- DC049 Giày nữ đế crepe & nhẫn — Đã dựng, chờ QA: dáng giày còn khối, chưa thanh như giày thật
- DC050 Viên phấn trắng — Đã dựng, chờ QA: viên phấn nhỏ so với khung hình
- DC051 Lọ thuốc trắng không nhãn — Đã dựng, chờ QA: 
- DC052 Niêm phong nhôm & màng co — Đã dựng, chờ QA: 
- DC053 Viên nang trên khay — Đã dựng, chờ QA: 
- DC054 Máy quay gỗ 1888 — Đã dựng, chờ QA: máy nhỏ trong khung hình vì chân cao
- DC055 Cuộn phim giấy — Đã dựng, chờ QA: 
- DC056 Gương phủ vải — Đã dựng, chờ QA: nếp vải còn ít, vải hơi phẳng
- DC057 Bộ bát đĩa cổ — Đã dựng, chờ QA: 
- DC058 Lá thư 'From Hell' — Đã dựng, chờ QA: 
- DC059 Còi & đèn bullseye — Đã dựng, chờ QA: 
- DC060 Máy tính CRT 2000 — Đã dựng, chờ QA: 25,8k tam giác (gần trần ngân sách)
- DC061 Túi vật chứng ADN — Chưa dựng: 
- DC062 Biển giới nghiêm & then cửa — Chưa dựng: 
- DC063 Lều cắm trại sụp — Chưa dựng: 
- DC064 Túi nilon đồ đạc — Chưa dựng: 
- DC065 Vé xe buýt & tem — Chưa dựng: 
- DC066 Hộp thư ngoại ô — Chưa dựng: 
- DC067 Giá nến đồng — Chưa dựng: 
- DC068 Lò bếp gang 1890s — Chưa dựng: 
- DC069 Bộ thiết bị phả hệ ADN — Chưa dựng: 
- DC070 Gói bưu kiện gửi báo — Chưa dựng: 
- DC071 Huy hiệu cảnh sát 1930s–40s — Chưa dựng: 
- DC072 Máy ảnh báo chí có flash — Chưa dựng: 
- DC073 Bút lông ngỗng & lọ mực — Chưa dựng: 
- DC074 Truyện trinh thám & bản thảo — Chưa dựng: 
- DC075 Đèn đường khí đốt — Chưa dựng: 
- HC001 Ngồi đọc hồ sơ — Chưa dựng: 
- HC002 Ghim manh mối lên bảng — Chưa dựng: 
- HC003 Đi bộ trong tuyết ngược gió — Chưa dựng: 
- HC004 Rọi đèn pin trong bóng tối — Chưa dựng: 
- HC005 Dựng lều & trượt tuyết — Chưa dựng: 
- HC006 Đứng nhìn ra biển — Chưa dựng: 
- HC007 Kéo vali qua sảnh — Chưa dựng: 
- HC008 Gõ máy đánh chữ — Chưa dựng: 
- HC009 Mở phong bì đọc thư — Chưa dựng: 
- HC010 Chơi nhạc jazz — Chưa dựng: 
- HC011 Hai người leo đồi đêm — Chưa dựng: 
- HC012 Kéo dây buồm — Chưa dựng: 
- HC013 Leo cầu thang xoắn — Chưa dựng: 
- HC014 Lấy hàng trên kệ — Chưa dựng: 
- HC015 Đưa phong bì trên máy bay — Chưa dựng: 
- HC016 Nhảy dù đêm (bóng xa) — Chưa dựng: 
- HC017 Lái xe đêm — Chưa dựng: 
- HC018 Trẻ em đi qua rừng — Chưa dựng: 
- HC019 Xếp thuốc lên kệ — Chưa dựng: 
- HC020 Bước lên tàu hỏa — Chưa dựng: 
- HC021 Tuần tra phố sương — Chưa dựng: 
- HC022 Khóa cửa kéo rèm — Chưa dựng: 
- HC023 Ngồi quanh lửa trại — Chưa dựng: 
- HC024 Vứt túi đồ — Chưa dựng: 
- HC025 Nhìn qua cửa sổ — Chưa dựng: 
- HC026 Đứng nghe phán quyết — Chưa dựng: 
- HC027 Pipet ADN — Chưa dựng: 
- HC028 Phóng viên chạy vào tòa soạn — Chưa dựng: 
- HC029 Ghi chép sau dây phong tỏa — Chưa dựng: 
- HC030 Viết bằng bút lông — Chưa dựng: 
- FX016 Chữ phấn hiện dần — Cần sửa (FAIL) · 4.5: Chữ trông như font in sạch, không phải nét phấn vẽ tay; thiếu kết cấu phấn, nét thô và độ trong không đều; Không thấy bụi phấn rơi ở bất kỳ mốc thời gian nào; Chữ hiện dần theo kiểu gõ chữ (typewriter

## Cần nâng cấp (PASS BASIC, 5–5,9)

- NV001 Nhà nghiên cứu dẫn chuyện (5.6): Hình khối thô, mặt phẳng và đơn giản, thiếu chi tiết da và tóc; Áo len ít chất liệu len đan, vai có khối phồng lạ; Tư thế đứng cứng như T-pose thả tay, thiếu sức sống; Bối cảnh trống, không có bàn hồ 
- NV002 Người leo núi nam Liên Xô 1959 (5.2): Không thấy ba lô vải rõ ràng; chỉ có hai dây đeo mỏng nên khó nhận ra là ba lô; Áo len thiếu họa tiết đan, cổ lọ và chất liệu len dày, bề mặt phẳng như nhựa; Khuôn mặt quá đơn giản, mũi và mắt thô, bi
- NV003 Người leo núi nữ Liên Xô 1959 (5.3): Không thấy tóc tết do mũ che hết và không có góc nhìn từ sau; Khuôn mặt thiếu nữ tính, trông trung tính và giống ma-nơ-canh; Áo khoác khối thô, ít chi tiết như khóa kéo, cổ áo, nếp vải; Vai và tay áo 
- NV004 Nhân viên tìm kiếm Liên Xô (5.6): Hình khối rất thô, mặt và tay đơn giản như hoạt hình; Mũ lông có vành tai trông như khối hộp phẳng, thiếu chất liệu lông; Gậy dò tuyết quá mảnh, khó nhìn rõ, tay cầm gậy không rõ ràng; Áo bông chỉ có 
- NV005 Cảnh sát Nam Úc 1948 (5.6): Dáng người gầy, thon, chưa chắc nịch như mô tả; Chi tiết quân phục thô: ít túi, thắt lưng, phù hiệu; mũ kepi chưa rõ kiểu cảnh sát Úc; Khuôn mặt hoạt hình, thiếu chất liệu và chi tiết da, chưa thấy rõ
- NV006 Nhân chứng bãi biển Úc 1948 (5.8): Không có bối cảnh bãi biển (không cát, nước, đường chân trời), chỉ là nền tối trống; Nhân vật cứng, tư thế đứng thẳng như tượng, thiếu chuyển động dạo biển; Hình khối thô, vai và tay của cận cảnh nam 
- NV007 Du khách nữ bí ẩn 1970 (5.6): Khung phải là cận cảnh nghiêng (profile) làm lộ một phần mặt, mâu thuẫn yêu cầu chỉ thấy bóng lưng; Mô hình cận cảnh rất thô, tóc giả là khối đa giác thô với mảng xám trắng lạ; Vali nhỏ, bị che khuất 
- NV008 Điều tra viên Na Uy 1970 (5.8): Khuôn mặt quá nhẵn, trông như búp bê, không thể hiện được là nam trung niên (thiếu nếp nhăn, râu, bóng đổ); Mũ len trông như mũ cứng, thiếu kết cấu len đan và nếp gấp viền; Cuốn sổ tay nhỏ và mờ, khó 
- NV009 Nông dân Bavaria 1920s (5.6): Hình khối rất thô, low-poly, khuôn mặt và râu đơn giản như hoạt hình; Đèn dầu quá nhỏ, nhìn như quả cầu phát sáng, không rõ là đèn dầu; Áo vải thô thiếu chất liệu và nếp vải, nhìn phẳng; Cảnh toàn thâ
- NV010 Người hầu gái Bavaria 1920s (5.6): Hình khối rất thô, low-poly, mặt đơn giản thiếu biểu cảm; Cận cảnh bên phải: vai/ngực quá to, tỷ lệ cổ và thân không tự nhiên; Không thấy rõ búi tóc, tóc giống mũ trùm gần sát đầu; Túi hành lý rất nhỏ
- NV011 Thám tử Mỹ 1960s–70s (5.6): Mô hình rất low-poly, khuôn mặt đơn giản, biểu cảm đờ; Tư thế đứng thẳng cứng, chưa thể hiện dáng mệt mỏi; Cà vạt không rõ là mảnh, cổ áo sơ mi và cà vạt gộp thành mảng trắng lớn; Áo khoác có họa tiết
- NV012 Phóng viên tòa soạn Mỹ (5.4): Không thấy cây bút chì kẹp sau tai; Tay áo sơ mi xắn lên không rõ, ở cận cảnh vai áo phồng và thô; Khuôn mặt cứng, ít chi tiết, biểu cảm lạnh; Tư thế đứng thẳng đơ, thiếu tự nhiên; Cận cảnh bị cắt nga
- NV013 Nhạc công jazz New Orleans 1919 (5.4): Kèn trumpet gần như không thấy rõ, chỉ có một chi tiết vàng nhỏ ở tay trái nên khó nhận ra nhạc cụ; Nơ quá nhỏ và cách điệu, trông như hình hộp trắng đen, không rõ là thắt nơ; Mặt thô và đơn giản, biể
- NV014 Cư dân nữ New Orleans 1919 (5.2): Thiếu cửa sổ nên không đúng mô tả 'đứng bên cửa sổ'; Khuôn mặt đơn giản, trông nam tính, khó nhận ra là phụ nữ trung niên; Tóc là một khối tối thô, thiếu kiểu tóc búi thập niên 1910; Cận cảnh bị cháy 
- NV016 Cảnh sát Brazil 1966 (5.6): Hình khối thô, low-poly, khuôn mặt hoạt hình thiếu chiều sâu; Vai và cánh tay phình bất thường, tỷ lệ phần thân trên hơi cứng; Kepi trông như hộp tròn, thiếu chi tiết quai và huy hiệu rõ ràng; Chất li
- NV017 Thủy thủ thế kỷ 19 (5.4): Hình khối rất thô, low-poly; tay và chân cứng như ống; Không thấy rõ áo dầu (oilskin) ngoài áo len; chỉ là áo xanh đen trơn, thiếu chất liệu và nếp vải; Râu quai nón dạng khối nâu đơn giản, mặt thiếu 
- NV018 Thuyền trưởng tàu buồm 1872 (5.6): Hình khối thô, low-poly, mặt và tay đơn giản; Áo khoác hai hàng khuy khó thấy ở cận cảnh, màu xanh đậm gần như lẫn với nền tối; Ánh sáng phẳng, thiếu ánh sáng viền và không khí bí ẩn điện ảnh; Nền trố
- NV019 Người gác hải đăng Scotland 1900 (5.6): Áo mưa dầu màu vàng nâu dạng khối trơn, thiếu nếp gấp, độ bóng và chi tiết như khuy, cổ áo, dây; Áo len chỉ là khối trắng kem, không có kết cấu đan hoặc họa tiết; Ba biến thể chưa khác nhau rõ về độ t
- NV020 Cảnh sát Nhật 1980s–2000 (5.8): Găng trắng chỉ là hai khối nhỏ, khó nhận ra ở cảnh toàn thân; Vai và cánh tay phồng, cứng, tỷ lệ hơi gượng, cổ dài; Khuôn mặt dạng hoạt hình, thiếu chi tiết tuổi 35 (nếp nhăn, tóc mai); Phù hiệu mũ nh
- NV021 Người mua sắm Nhật 1984 (5.3): Tóc uốn kiểu lọn cuộn như tóc giả thế kỷ 18, không giống kiểu uốn perm của phụ nữ Nhật năm 1984; Khuôn mặt thô, đơn giản, thiếu nét châu Á và không thể hiện rõ độ tuổi 40; Nhân vật quá nhỏ trong khung
- NV022 Hành khách đeo kính râm 1971 (5.6): Áo mưa màu be, hình khối thô, thiếu nếp vải và chất liệu; Vest tối màu bên trong gần như không thấy, chỉ thấy cà vạt và quần đen; Khuôn mặt low-poly đơn giản, thiếu chi tiết da và tóc; Tư thế đứng cứn
- NV023 Tiếp viên hàng không 1971 (5.6): Hình khối thô, mặt cứng và gần như không có biểu cảm; Tóc búi không rõ, chỉ thấy tóc nâu ngắn dưới chiếc mũ nhỏ; Vai áo phồng bất thường, đường may cứng; Thiếu phụ kiện đặc trưng như khăn quàng, huy h
- NV025 Cậu bé Anh 1943 (5.6): Hình khối thô, low-poly, mặt đơn giản và ít biểu cảm; Áo len không có chi tiết đan len hay chất liệu, trông như áo khoác trơn; Vai và tay có khớp nối thô, xuyên khối trông kỳ lạ; Mũ lưỡi trai không có
- NV026 Cảnh sát Anh thời chiến (5.6): Không thấy áo choàng (cape/greatcoat) như mô tả, chỉ là áo tunic đen; Mũ custodian helmet có huy hiệu phát sáng trắng quá chói, trông như logo hiện đại; Hình khối thô, mặt đơn giản, ít chi tiết vải và
- NV027 Dược sĩ Mỹ 1982 (5.8): Hình khối thô, low-poly; mặt ít chi tiết, biểu cảm đơ; Kính tròn nhỏ, chưa thật sự 'gọng to' như mô tả; Chưa thể hiện rõ tuổi khoảng 50 (thiếu nếp nhăn, tóc bạc/búi); Blouse sáng cháy, mất chi tiết nế
- NV028 Điều tra viên Mỹ 1970s–2020s (5.4): Trang phục trông giống áo choàng luật sư/mục sư với cổ áo rủ trắng, không phải blazer điều tra viên; Không thấy rõ thẻ ngành đeo trên người; Hình khối thô, mặt đơn giản, tay chân cứng đơ; Cận cảnh bị 
- NV029 Nhà phát minh Pháp 1890 (5.6): Hình khối low-poly thô, mặt đơn giản, ít chi tiết da và tóc; Râu chỉ là khối đen phẳng, chưa rậm và thiếu kết cấu sợi; Ở cảnh toàn thân, nhân vật nhỏ, tay mảnh và hơi cứng, tư thế đứng thẳng đơn điệu;
- NV030 Thị dân nam thế kỷ 19 (5.8): Hình khối còn thô, mặt đơn giản như búp bê, thiếu chi tiết da và tóc; Tay và bàn tay quá nhỏ, mảnh, tỷ lệ hơi lệch so với thân áo; Chất liệu vải phẳng, ít nếp gấp, thiếu độ sâu; Ánh sáng phẳng, chưa c
- NV032 Thị dân nữ thế kỷ 19 (5.4): Bonnet trông như dải băng/tai nghe mỏng, chưa rõ hình mũ bonnet; Khăn len giống áo choàng/yếm màu be cứng, thiếu nếp vải và độ rủ; Khuôn mặt và cơ thể quá thô, thân trên to và cứng, đầu nhỏ so với vai
- NV033 Cư dân thị trấn Mỹ 1880s–1910s (5.6): Hình khối thô, low-poly, mặt và tay thiếu chi tiết; Tay áo trắng phẳng nhìn giống ống, không tự nhiên; Cả hai nhân vật đứng thẳng cứng như tượng, tư thế đơn điệu; Nhân vật nam và nữ ở xa nhỏ, nền trốn
- NV034 Điều tra viên Mỹ thập niên 1940 (5.6): Mũ fedora không giống fedora: vành phẳng và rộng, có núm lạ trên đỉnh, giống mũ Cordobés hơn; Mũ lơ lửng, đáy mũ hở và tách khỏi trán trong cận cảnh; Sổ tay quá nhỏ và mơ hồ, trông như tờ giấy; Hình k
- NV035 Thiếu niên cắm trại Phần Lan 1960 (5.2): Cả hai nhân vật trông giống người trưởng thành hoặc manikin, chưa rõ độ tuổi 15–18; Nhân vật nữ không rõ nét (không có tóc dài hay nét nữ tính), giới tính khó phân biệt; Cận cảnh nhân vật nam bị xuyên
- NV036 Cảnh sát Phần Lan 1960 (5.8): Khuôn mặt trông trẻ, chưa rõ nét trung niên; Hình khối thô, low-poly, chất liệu vải thiếu chi tiết; Mũ kepi hơi giống mũ lưỡi trai/mũ quân đội, thiếu lưỡi trai rõ nét và huy hiệu chi tiết; Cổ áo và cà
- NV037 Người đàn ông lớn tuổi Sligo 2009 (5.6): Túi nilon nhỏ như quả cầu trắng, khó nhận ra là túi xách; Mũ lưỡi trai thô: chỉ là mũ tròn đen, lưỡi mũ mỏng nhô ra sau gáy ở cận cảnh; Cận cảnh bên hông là mặt nghiêng, không phải bóng lưng như yêu c
- NV038 Gia đình Mỹ chuyển nhà (5.6): Cận cảnh bên phải lộ khuôn mặt với mắt và miệng, trái với yêu cầu không lộ mặt; Hình khối thô, các góc cạnh low-poly lộ rõ ở bờ vai và cổ áo; Ảnh quá tối và thiếu tương phản, khó đọc trang phục nên kh
- NV039 Nhà khoa học phả hệ ADN 2022 (5.6): Tóc ngắn như tóc nam, không thấy tóc buộc như mô tả; Khuôn mặt thô, trông khá nam tính, khó nhận ra là nữ khoảng 35 tuổi; Găng tay xanh quá nhỏ, chỉ thấy rõ ở cảnh toàn thân; Áo lab trắng quá phẳng, t
- NV040 Cảnh sát Ý 1970s–80s (5.8): Hình khối còn thô, mặt low-poly và biểu cảm cứng; Thân người và vai ở cận cảnh bị cắt, thiếu chi tiết vải, nút và huy hiệu; Sọc đỏ ở quần mảnh, khó thấy ở khung toàn thân; Nhân vật nhỏ trong khung toà
- BC007 Rừng núi Mỹ đêm mưa/tuyết (5.6): Cảnh quá tối, chi tiết cây thông và địa hình gần như chìm trong bóng đen; Cây thông low-poly thô, thiếu tán lá và cành đặc trưng của rừng thông Tây Bắc Mỹ; Con đường đất chưa ngoằn ngoèo rõ ràng, tươn
- BC012 Phòng gửi hành lý ga tàu (5.8): Các vali trông giống hộp khối vuông, thiếu tay cầm, khóa, đai da nên khó nhận ra là vali; Thẻ số chỉ là mảnh giấy trắng nhỏ, không đọc được số; Nửa dưới khung hình (mặt trước quầy và sàn) quá tối, trố
- BC014 Gác mái gỗ (5.8): Ảnh quá tối, chi tiết gỗ và chất liệu khó nhìn; Xà gỗ trông phẳng, thiếu vân gỗ thô; Rơm chỉ là các cụm cỏ nhỏ rời rạc, không giống đống rơm khô; Tia sáng lọt khe ván yếu, chỉ có vài vệt mảnh, không r
- BC018 Phố French Quarter 1919 (5.6): Không thấy đèn khí đốt rõ ràng trên phố; Mặt đường đá ướt thiếu phản chiếu và chi tiết đá lát, trông phẳng và tối; Quá tối, mặt tiền tòa nhà gần như mất chi tiết; Ban công sắt uốn nhỏ, thô, thiếu hoa 
- BC019 Phòng khách nhà gỗ cổ (5.8): Ghế bọc nhung chỉ là các khối hộp thô, không có chi tiết nhung, nút bọc hay chân ghế cổ điển; Giấy dán tường hoa quá tối và mờ, hoa chỉ là họa tiết sao mờ nhạt khó nhận ra; Đèn dầu nhỏ, trông giống đè
- BC022 Boong tàu buồm giữa biển sương (5.6): Buồm là tấm phẳng như tấm ván, thiếu độ cong và nếp gấp nên không giống vải buồm; Vết rách là các mảng trắng nhọn, có vẻ như lỗ hổng hình học chứ không phải vải rách; Cột buồm thứ hai nhỏ, bị che nên 
- BC024 Đảo Eilean Mòr & hải đăng (5.8): Không thấy bến đổ bộ phía tây như mô tả; Vách đá mờ, texture bị nhòe và lặp, thiếu chi tiết đá nứt; Hải đăng và nhà phụ khá nhỏ, đơn giản, thiếu chi tiết như đèn, lan can, cửa sổ; Mặt biển phẳng, tối,
- BC025 Phòng trực hải đăng (5.8): Cầu thang xoắn làm bằng gỗ, các bậc lơ lửng không có trụ giữa rõ ràng, không giống cầu thang đá như mô tả; Không thấy móc áo trong khung hình; Ảnh quá tối, nhiều chi tiết và chất liệu tường, sàn bị ch
- BC030 Đường băng mưa đêm 1971 (5.8): Không thấy rõ xe tiếp nhiên liệu đứng xa, chỉ có một vật mờ nhỏ bên trái; Mặt đường băng không ướt rõ, thiếu phản chiếu đèn vàng trên mặt đường; Máy bay nhỏ và chi tiết thô, nằm ở mép đường băng; Mặt 
- BC031 Bờ sông Hudson 1841 (5.6): Không có bờ sông đá rõ ràng, chỉ thấy mặt nước phẳng và bến gỗ; Bến phà trông giống cầu tàu đơn giản, thiếu chi tiết như nhà chờ, cọc neo, dây thừng; Đồi cây Hoboken khá mờ, cây dạng khối tròn lặp lại
- BC035 Hiệu thuốc Mỹ 1982 (5.8): Ánh sáng sáng và phẳng, thiếu không khí tối bí ẩn kiểu điện ảnh; Lọ thuốc là các khối hộp màu thô, không giống lọ thuốc thật và màu quá sặc sỡ; Quầy dược phía sau trống, mờ nhạt, không có chi tiết như
- BC036 Ga & toa tàu đêm 1890 (5.8): Mái vòm sắt gần như không nhìn thấy do quá tối, chỉ còn các đường cong mờ; Toa hạng nhất nhỏ, ở xa, không thấy rõ ốp gỗ và rèm nhung; Đầu máy hơi nước thô, khó đọc hình khối; Ảnh quá tối, vùng bên phả
- BC037 Xưởng chế tạo máy quay 1888 (5.6): Cửa sổ lớn chỉ hiển thị màu trắng cháy sáng, không thấy khu vườn bên ngoài; Thiếu bánh răng rõ ràng trên bàn, các vật nhỏ trên bàn khó nhận diện; Ống kính chỉ là một chi tiết đồng nhỏ, máy quay là khố
- TP001 Áo trượt tuyết Liên Xô 1959 (5.4): Hình khối rất thô, người mẫu dạng manequin đơn giản; Mũ trùm chỉ thấy rõ ở góc nhìn sau, mặt trước gần như không có; Găng len không rõ, bàn tay nhỏ và thiếu chi tiết; Không có nếp vải, đường may, khóa
- TP002 Đồ len mỏng đi tất (5.3): Hình khối rất thô, người mẫu dạng mannequin thiếu chi tiết; Tất len gần như không phân biệt được với bàn chân trần, chân màu da nhạt nên có thể bị hiểu là đi chân trần; Áo len thiếu kết cấu len, không
- TP003 Suit Úc 1948 không nhãn (5.6): Hình khối còn thô, vai và tay áo cứng như hộp; Chất liệu len đan gần như chỉ là noise, không thấy rõ sợi đan; Cà vạt đỏ nhỏ, chỉ thấy rõ ở góc nhìn phía trước; Áo khoác ngắn, quần và áo cùng màu làm m
- TP004 Quân phục cảnh sát Úc 1940s (5.6): Hình khối thô, giống người mẫu gỗ, khớp tay chân lộ rõ; Khuy đồng và huy hiệu mũ quá nhỏ, khó thấy ở khung hình xa; Ánh sáng phẳng, tối, thiếu ánh sáng viền điện ảnh nên trang phục chìm vào nền; Chất 
- TP005 Áo khoác nữ châu Âu 1970 (5.6): Khăn trùm đầu không rõ, chỉ thấy tóc sẫm ngắn; khăn gần như thiếu; Dáng chữ A chưa rõ, áo hơi thẳng như áo măng tô dài; Người mẫu khá thô, mặt trống, tay chân mảnh, tỷ lệ cứng; Chất liệu dạ phẳng, thi
- TP006 Đồ nông dân Bavaria 1920s (5.4): Mannequin quá thô, thân và tay chân cứng, tư thế đơn điệu; Áo vải thô trắng gần như không thấy rõ, tay áo không có chất liệu, trông như tay trần; Ủng da không đủ rõ, quần và ủng gần như cùng màu; Mũ n
- TP007 Váy hầu gái Đức 1920s (5.6): Hình khối rất thô, low-poly, ít chi tiết vải và nếp gấp; Khăn choàng giống một khối vai cứng, chưa có nếp khăn tự nhiên; Mặt và tay quá đơn giản, tư thế đứng cứng như tượng; Ánh sáng phẳng, thiếu ánh 
- TP008 Vest & fedora Mỹ 1940s (5.4): Áo trench dài che gần hết vest nên không thấy rõ vest hai hàng khuy màu xám; Mũ fedora nhỏ, vành mỏng và giống mũ vành rộng hơn là fedora nỉ có nếp lõm; Người mẫu thô, tay chân mảnh, cứng, tư thế đơ; 
- TP009 Đồ thám tử Mỹ 1960s–70s (5.4): Áo khoác tweed chỉ là khối màu nâu thô, texture tweed gần như không thấy rõ; Cổ áo sơ mi nhọn và cà vạt mảnh quá nhỏ, trông như một mảng trắng, khó nhận ra; Người mẫu cứng, tay thẳng, tỷ lệ vai và tay
- TP010 Đồ nhạc công jazz 1919 (5.6): Nơ đen quá nhỏ, gần như không thấy; phần cổ có chi tiết đỏ giống vết máu gây hiểu nhầm; Không thấy dây đeo quần rõ ràng; Mô hình quá nhỏ trong khung hình, thiếu chi tiết cận cảnh; Ánh sáng phẳng, thiế
- TP011 Váy phụ nữ Mỹ 1910s (5.6): Hình khối rất thô, low-poly, thiếu chi tiết ren trên áo blouse; Cổ cao chỉ là khối trụ đơn giản, không có nếp ren hay cúc; Tạp dề phẳng, không có nếp vải, dây hay túi; Mặt và tay thiếu chi tiết, tư th
- TP012 Suit & áo mưa Brazil 1966 (5.2): Áo mưa trắng đục, giống áo blouse phòng thí nghiệm hơn là nhựa trong mờ; thiếu độ bóng và độ xuyên thấu; Suit xám bên trong gần như không nhìn thấy; chỉ thấy cà vạt và quần xám nhạt; Hình khối thô, va
- TP013 Đồng phục cảnh sát Brazil 1960s (5.6): Mô hình người mẫu rất thô, tay chân mảnh và cứng, tỷ lệ hơi gượng; Mũ kepi nhỏ, thiếu phần visor và huy hiệu rõ nét; Thiếu chi tiết đặc trưng: túi ngực, cầu vai, cúc áo, phù hiệu quốc gia Brazil; Thắt
- TP014 Đồ thủy thủ thế kỷ 19 (5.4): Hình khối rất thô, mannequin thiếu chi tiết; Áo len không thấy rõ kết cấu dệt hay cổ cao dày, trông như áo khoác trơn; Quần vải bạt thiếu nếp gấp và chất liệu thô; Mũ len nhỏ, chỉ là một khối tròn, kh
- TP015 Áo thuyền trưởng 1870s (5.6): Mô hình nhỏ trong khung hình, chi tiết khó thấy; Khuy đồng hai hàng gần như không nhìn rõ, thiếu ánh kim loại; Mũ lưỡi trai quá nhỏ, huy hiệu mờ; Tay áo và thân áo hơi cứng, khối thô, tay phồng không 
- TP016 Áo mưa dầu gác hải đăng (5.6): Áo khoác trông giống áo dạ/trench coat hơn là oilskin, thiếu độ bóng và nếp nhăn của vải dầu; Mũ sou'wester thiếu vành sau dài che gáy đặc trưng, trông giống mũ rộng vành thông thường; Cánh tay và thâ
- TP017 Đồng phục cảnh sát Nhật (5.6): Găng tay trắng không rõ, bàn tay giống hình khối trắng thô; Vành mũ nhỏ và đơn giản, thiếu huy hiệu rõ ràng; Cơ thể quá mảnh, tỷ lệ hơi cứng như hình nộm; Chi tiết vải, đường may, cầu vai, thắt lưng g
- TP019 Vest đen & áo mưa 1971 (5.6): Áo mưa be trông như áo khoác dày, thiếu chi tiết đặc trưng như cổ bẻ, đai thắt lưng, cầu vai, khuy; Vest đen gần như bị áo mưa che hết, chỉ thấy quần đen; Cà vạt đen và sơ mi trắng nhỏ, khó thấy rõ; K
- TP020 Đồng phục tiếp viên 1971 (5.6): Mũ nhỏ gần như không thấy rõ, chỉ là một mảng nhỏ trên đầu; Thắt lưng mỏng, khó nhận ra và không tạo tương phản với váy; Hình khối thô, mặt gần như không có chi tiết; Ánh sáng phẳng, thiếu không khí đ
- TP021 Parka & jeans Mỹ 1978 (5.4): Viền lông ở mũ parka gần như không thấy rõ, chỉ có mũ trơn; Quần jeans không có ống loe rõ rệt, gần như ống thẳng; Giày thể thao là khối trắng thô, thiếu chi tiết; Người mẫu cứng, vai vuông và tay thô
- TP022 Đồ trẻ em Anh 1940s (5.6): Nhân vật quá nhỏ trong khung hình, chi tiết khó nhìn; Áo len cổ V không rõ, chỉ thấy cổ áo trắng nhỏ; Mũ vải nhỏ, hình khối thô; Người mẫu cao và gầy như người lớn, tỷ lệ chưa giống trẻ em; Chất liệu 
- TP023 Đồng phục cảnh sát Anh 1940s (5.4): Quá tối, chi tiết đen trên nền đen khó đọc; Mũ custodian thiếu đường gờ và hình dáng đặc trưng, huy hiệu chỉ là chấm sáng mờ; Áo choàng mưa dạng khối hộp cứng, không có nếp vải hay cổ áo/cầu vai; Ngườ
- TP024 Blouse dược sĩ 1980s (5.4): Thẻ tên trống gần như không thấy rõ ở mặt trước; Họa tiết sơ mi bên trong rất nhỏ, mờ, khó nhận ra; Hình khối thô, mặt và tay đơn giản, thiếu chi tiết vải và nếp gấp; Ánh sáng phẳng, chưa tạo được khô
- TP025 Frock coat & mũ chóp (5.8): Hình khối thô, người mẫu rất nhỏ trong khung hình nên khó thấy chi tiết; Gilet gần như không nhìn thấy, chỉ có cravat nâu nhỏ; Găng tay không rõ, bàn tay trông như trắng nhợt; Chất liệu vải phẳng, thi
- TP026 Đồng phục bobby London 1888 (5.6): Không thấy rõ thắt lưng và đèn lồng (bull's-eye lantern) như mô tả; Hình khối thô, người mẫu thiếu chi tiết, mặt trống; Ánh sáng phẳng và tối, thiếu điểm nhấn điện ảnh; Nhân vật nhỏ trong khung, khó t
- TP027 Váy nữ thế kỷ 19 (5.2): Bustle phía sau gần như không rõ, từ góc sau chỉ thấy váy hơi phồng, chưa có độ nhô đặc trưng; Khăn len (shawl) gần như không có, chỉ là mảng màu be ở vai/ngực, không đọc ra là khăn; Bonnet nhỏ, mờ và
- TP029 Áo khoác tối & mũ lưỡi trai 2009 (5.3): Mũ lưỡi trai nhỏ, trông như mũ beanie/mũ tròn, không thấy rõ phần lưỡi trai; Áo khoác đen hòa lẫn với nền tối, thiếu chi tiết như cổ áo, khóa kéo, túi nên khó nhận ra; Hình khối thô, vai và tay áo cứn
- DC017 Ủng nỉ & tất len (5.6): Ủng trông như ống cống/ống nhựa trơn, thiếu kết cấu nỉ dạ và độ dày mềm của valenki; Đôi ủng quá cao và cứng, mũi ủng phẳng, thiếu đường cong tự nhiên; Tất len quá phẳng như tấm vải, không có độ phồng
- DC023 Quần áo cắt nhãn & kéo (5.6): Kéo không rõ hình dạng: chỉ thấy hai vòng tròn đen và vài thanh trắng, lưỡi kéo không đọc được; Nhãn cổ áo vẫn còn dạng thẻ kim loại sáng, không thể hiện rõ đường cắt mất nhãn; Áo gấp quá phẳng như tấ
- DC024 Hộ chiếu giả & tóc giả (5.6): Bộ tóc giả trông như một khối nấm/vỏ sò có sợi dựng đứng, không giống tóc giả tự nhiên; Tóc giả nhìn như đang chìm vào mặt bàn, có thể bị xuyên mesh; Ba cuốn hộ chiếu nhỏ, xếp chồng lộn xộn, chữ khó đ
- DC027 Cửa sập gác mái (5.6): Cửa sập nhỏ, mờ, không thấy rõ then sắt như mô tả; Cửa mở ngược xuống và đè lên thang, hình khối khó đọc; Thang gỗ quá mảnh, thanh bậc mỏng, không rõ chạm vào cửa hay trần; Tường phẳng, thiếu chi tiết
- DC029 Kèn trumpet & clarinet (5.6): Không có giá đỡ như mô tả: hai nhạc cụ trông như trôi nổi trên nền; Trumpet có thân quá mỏng, ba piston nhỏ và đặt lệch, ống không liền mạch, chỗ nối thiếu tin cậy; Đồng bóng sáng chứ chưa xỉn như yêu
- DC033 Chai nước rỗng & khăn tay (5.8): Khăn tay trông như một chồng giấy hoặc gạch phẳng, thiếu nếp gấp và độ mềm của vải; Chai thủy tinh xanh khá đục, thiếu độ trong suốt và phản chiếu, nhìn giống nhựa; Cổ chai và miệng chai thiếu chi tiế
- DC036 Nhật ký hàng hải (5.6): Bìa da dày gần như không nhìn thấy, trông giống cuốn sổ/tập giấy mỏng hơn là nhật ký bìa da; Chữ viết mực sắt chỉ là nét nguệch ngoạc lặp lại, không giống chữ viết tay thật; Trang giấy phẳng, thiếu độ
- DC038 Áo mưa treo trên móc (5.4): Áo trông như một khối cứng, giống ống/bình, không có nếp vải hay độ rủ tự nhiên; Móc treo chỉ là một chấm nhỏ trên cổ áo, áo không thực sự treo vào móc nên trông như lơ lửng; Tay áo dính liền thân và 
- DC039 Ghế lật đổ (truyền thuyết) (5.8): Ghế lật đổ quá thô, chỉ là các khối hộp, không có chi tiết chân/song tựa lưng rõ ràng; Ghế nằm cách xa bàn, chưa thật sự 'cạnh bàn' và tư thế hơi giống đặt phẳng hơn là đổ tự nhiên; Đĩa phát sáng cháy
- PT004 Tàu tiếp tế hơi nước 1900 (5.6): Thân tàu trông như tấm phẳng nổi trên mặt nước, đáy lơ lửng, không có đường nước và bọt sóng; Thượng tầng và boong khá thô, ít chi tiết như lan can, xuồng cứu sinh, tời hàng; Cột buồm và dây chằng quá
- PT006 Xe sedan Mỹ 1970s (5.8): Hình khối rất low-poly, thân xe phẳng và thiếu chi tiết; Mui vinyl không rõ, chỉ thấy kính và mui tối mờ, chưa thể hiện chất liệu vinyl; Màu xanh nhạt hơi nhạt và bệt, thiếu phản xạ và chiều sâu chất 
- PT009 Xe buýt châu Âu (5.4): Chỉ có một kiểu xe hiện đại low-floor, không phân biệt được biến thể Na Uy 1970 và Ireland 2009; Thiết kế kiểu thập niên 2000 nên không đúng thời kỳ cho biến thể 1970; Hình khối thô, cửa là mảng đen p
- PT010 Xe ngựa thế kỷ 19 (5.6): Ngựa rất thô: thân hình trụ, chân gầy như que, đầu thiếu tự nhiên; Tỷ lệ ngựa so với xe chưa hợp lý, ngựa hơi nhỏ ở góc nhìn bên phải; Mui đen nhỏ, hình khối đơn giản, ít chi tiết như đèn lồng, ghế, d
- PT012 Xe Fiat nhỏ 1970s (5.3): Hình khối quá thô, low-poly, thân góc cạnh chứ không tròn như mô tả; Không giống rõ Fiat 500/600, thiếu lưới tản nhiệt và đặc trưng nhận diện; Mặt đường trông như sàn phẳng, không phải đường đất; thiế
- PT014 Xe kéo nông trại Bavaria (5.6): Ngựa quá thô: thân hình ống, chân mảnh như que, đầu thiếu tự nhiên; Tỷ lệ ngựa so với xe kém, ngựa nhỏ và không đủ sức kéo; Càng xe nối với ngựa chưa thuyết phục, dây kéo/yên cương sơ sài; Đống rơm là
- PT015 Xe điện New Orleans 1919 (5.8): Cần lấy điện (trolley pole) rất mảnh, chỉ thấy rõ ở một góc nhìn, thiếu dây điện trên cao; Hình khối thô, hộp phẳng; đầu toa gần như đen, thiếu chi tiết như đèn pha, cản, bậc lên xuống; Bogie và bánh 
- FX007 Sóng biển & bọt (5.6): Sóng dạng dải ngang mịn như lớp sáp, thiếu đỉnh sóng và chuyển động vỡ sóng thực; Bọt trắng là các mảng phẳng, thiếu độ xốp và kết cấu bọt; Bãi cát có các mảng cát nổi lên giữa nước trông như lỗi, khô
- FX008 Tia đèn hải đăng quét (5.8): Tháp rất đơn giản, thiếu chi tiết (không có sọc, ban công, cửa, lan can); Chùm sáng trông phẳng, giống hình nón 2D, thiếu cảm giác thể tích và bụi sương trong chùm; Đảo/đá nền mờ và dẹt, thiếu chất li
- FX010 Diễn hoạt mật mã (5.6): Ký tự không xếp lại rõ ràng: chuyển cảnh từ đám ký tự sang chữ 'BẢN GIẢI MÃ' đột ngột, thiếu khung trung gian; Ký tự bay quá nhỏ và mờ, khó đọc là chữ cái hay mật mã; Chữ cuối nhỏ, giãn rộng, độ sáng 
- FX011 Neon nhấp nháy (5.6): Biển neon chỉ là chữ HOTEL phẳng trên nền tối, không có khung ống neon hay chi tiết vật lý của biển; Quầng sáng đỏ hình elip phẳng, thiếu độ tỏa sáng tự nhiên và không chiếu sáng môi trường xung quanh
- FX012 Đèn xoay cảnh sát (5.6): Thân xe/đèn là khối đen thô, khó nhận ra là xe cảnh sát hay đèn xoay, thiếu chi tiết; Chùm sáng đỏ/xanh dạng mảng phẳng, mép cứng, không có tia quét thể tích; Không có tường rõ ràng, ánh sáng chủ yếu 
- FX013 Chớp flash máy ảnh (5.6): Cảnh nền chỉ là các khối hộp thô, không rõ chủ thể nên khó cảm nhận như ảnh chụp; Nguồn flash là một khối sáng nhỏ ở bên trái, hình dạng lạ, không giống đèn flash máy ảnh; Khung 2 gần như cháy trắng h
- FX015 Hơi thở lạnh (5.8): Nhân vật rất thô, nhìn từ sau nên không thấy miệng; làn hơi bắt đầu từ cạnh đầu, không rõ phát ra từ miệng; Hơi thở là các đốm mờ mịn, thiếu độ xoáy và chi tiết khói; Chuyển động giữa các khung ít khá
- FX017 Tách lớp sự thật/truyền thuyết (5.6): Ở khung 2 và 3, bên phải sepia chỉ là một mảng phẳng che phủ, không giữ lại bố cục cảnh nên giống tấm phủ hơn là tách đôi thật; Bên phải làm mất cả ngọn hải đăng và đảo ở các khung sau, nên so sánh mà
- FX019 Chớp sáng xa trên trời (5.6): Tia chớp quá nhỏ, mảnh và mờ, chỉ xuất hiện ở 2 trong 4 khung; Đám mây là một khối mờ phẳng, thiếu chi tiết và độ sâu thể tích; Đường chân trời và núi là hình bóng thô, nửa dưới khung đen trống; Mây s
- DH015 Infographic niêm phong an toàn (5.8): Nền sáng xám, không đúng phong cách điện ảnh tối, bí ẩn của kênh; Lọ thuốc là hình trụ trắng đơn giản, thiếu chi tiết và chất liệu; không giống lọ thuốc thật; Các lớp nắp, màng co, màng nhôm nhỏ và th

## Sẵn sàng theo video

| Video | Vụ án | Tài sản | Đạt QA | Dùng chung | Đặc thù |
|---|---|---|---|---|---|
| KA01 | Thảm kịch đèo Dyatlov | 49 | 43 | 35 | 14 |
| KA02 | Người đàn ông Somerton (Tamám Shud) | 54 | 45 | 47 | 7 |
| KA03 | Người phụ nữ Isdal | 40 | 36 | 35 | 5 |
| KA04 | Thảm án Hinterkaifeck | 52 | 47 | 46 | 6 |
| KA05 | Kẻ sát nhân Zodiac | 51 | 45 | 49 | 2 |
| KA06 | Kẻ cầm rìu New Orleans | 53 | 46 | 43 | 10 |
| KA07 | Hai xác chết đeo mặt nạ chì | 39 | 31 | 31 | 8 |
| KA08 | Tàu ma Mary Celeste | 43 | 39 | 33 | 10 |
| KA09 | Ba người gác hải đăng Flannan | 53 | 47 | 43 | 10 |
| KA10 | Quái nhân 21 khuôn mặt (Glico-Morinaga) | 50 | 41 | 44 | 6 |
| KA11 | D.B. Cooper | 47 | 40 | 32 | 15 |
| KA12 | Năm người hạt Yuba | 50 | 42 | 45 | 5 |
| KA13 | Ai đã đặt Bella vào cây du? | 46 | 36 | 39 | 7 |
| KA14 | Thuốc Tylenol tẩm độc Chicago | 46 | 37 | 39 | 7 |
| KA15 | Sự biến mất của Louis Le Prince | 43 | 37 | 37 | 6 |
| KA16 | Án rìu Villisca | 48 | 41 | 47 | 1 |
| KA17 | Jack the Ripper | 49 | 40 | 44 | 5 |
| KA18 | Thảm án Setagaya | 40 | 33 | 37 | 3 |
| KA19 | Bóng ma Texarkana | 57 | 47 | 56 | 1 |
| KA20 | Thảm án hồ Bodom | 45 | 36 | 40 | 5 |
| KA21 | Peter Bergmann | 42 | 34 | 36 | 6 |
| KA22 | Người canh chừng (The Watcher) | 40 | 33 | 38 | 2 |
| KA23 | Ngôi nhà Amityville | 46 | 40 | 45 | 1 |
| KA24 | Vụ Lizzie Borden | 45 | 39 | 44 | 1 |
| KA25 | Người phụ nữ ở đồi cát (Lady of the Dunes) | 40 | 33 | 39 | 1 |
| KA26 | Thược Dược Đen (Black Dahlia) | 49 | 40 | 48 | 1 |
| KA27 | Đồ tể Cleveland | 40 | 33 | 39 | 1 |
| KA28 | Quái vật Florence | 43 | 37 | 39 | 4 |
| KA29 | Kẻ giết người hầu ở Austin | 38 | 34 | 38 | 0 |
| KA30 | Cái chết của Mary Rogers | 46 | 38 | 43 | 3 |
