# QA REPORT · Asset Bible 320

Cập nhật: 2026-12-20 20:59 UTC. Sinh tự động bởi `tools/build_bible.py` từ `qa_results.json` (chấm bởi `tools/qa_score.py`).

Thang điểm: <5 FAIL (bắt buộc sửa) · 5–5,9 PASS BASIC · 6–6,9 PASS STANDARD · 7–7,9 PASS PRODUCTION · 8–10 PASS PREMIUM.

Bằng chứng: tài sản hình được render preview thật (`cine3d/kinhdi/previews/`), kiểm tra tự động (lỗi render, ngân sách tam giác, độ sáng/tương phản) rồi chấm ảnh theo rubric cố định. Đến 20/12/2026 phần chấm ảnh dùng Claude Sonnet 5.5 vision. Từ 20/12/2026 Tổng Thống cấm dùng thêm API trả phí, nên Claude Code tự xem ảnh preview hoặc chuỗi khung trích từ clip MP4 và ghi điểm vào `qa_manual.json`; mỗi điểm khóa theo sha1 của file bằng chứng, file đổi thì điểm tự mất hiệu lực. Hoạt cảnh HC được chấm bằng clip chuyển động (`cine3d/kinhdi/clips/HC*.mp4`), không dùng ảnh tĩnh; âm thanh được đo trực tiếp từ file (LUFS, true peak, clipping, im lặng, stereo, mối nối vòng lặp, độ rộng phổ). Không có điểm nào được chấm khi chưa có bằng chứng; chi tiết từng tài sản trong `qa_results.json`.

## Tổng hợp

| Hạng mục | Kế hoạch | Đã dựng | Đạt ≥5 | Điểm TB | Mới | Tái sử dụng | Điều chỉnh | Phân bố |
|---|---|---|---|---|---|---|---|---|
| NV Nhân vật 3D | 40 | 40 | 40 | 5.62 | 40 | 0 | 0 | PASS BASIC: 39, PASS STANDARD: 1 |
| BC Bối cảnh 3D | 45 | 45 | 45 | 6.26 | 44 | 0 | 1 | PASS BASIC: 5, PASS PRODUCTION: 1, PASS STANDARD: 39 |
| TP Trang phục | 30 | 30 | 30 | 5.45 | 30 | 0 | 0 | PASS BASIC: 29, PASS STANDARD: 1 |
| DC Đạo cụ, đồ vật | 75 | 75 | 75 | 6.23 | 75 | 0 | 0 | PASS BASIC: 12, PASS PRODUCTION: 2, PASS STANDARD: 61 |
| PT Phương tiện | 15 | 15 | 15 | 5.92 | 15 | 0 | 0 | PASS BASIC: 7, PASS STANDARD: 8 |
| HC Hoạt cảnh nhân vật | 30 | 30 | 30 | 5.57 | 30 | 0 | 0 | PASS BASIC: 23, PASS STANDARD: 7 |
| FX Hiệu ứng hình ảnh | 25 | 25 | 25 | 6.05 | 21 | 0 | 4 | PASS BASIC: 9, PASS STANDARD: 16 |
| AT Hiệu ứng âm thanh | 35 | 35 | 35 | 6.77 | 14 | 0 | 21 | PASS PRODUCTION: 9, PASS STANDARD: 26 |
| NH Nhạc nền | 10 | 10 | 10 | 6.92 | 9 | 0 | 1 | PASS PRODUCTION: 5, PASS STANDARD: 5 |
| DH Đồ họa, bản đồ, hồ sơ | 15 | 15 | 15 | 6.64 | 15 | 0 | 0 | PASS BASIC: 1, PASS PRODUCTION: 6, PASS STANDARD: 8 |
| **Tổng** | **320** | **320** | **320** | | 293 | 0 | 27 | |

Video có danh sách tài sản: 30/30 · ID trùng: 0 · tài sản thiếu file: 0

## Tài sản FAIL hoặc chưa đạt

Không có.

## Cần nâng cấp (PASS BASIC, 5–5,9)

- NV001 Nhà nghiên cứu dẫn chuyện (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); gấu áo len hơi loe ở hông; mặt tối giản, nhỏ trong khung toàn thân
- NV002 Người leo núi nam Liên Xô 1959 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); ba lô dạng hộp đơn giản
- NV004 Nhân viên tìm kiếm Liên Xô (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); mũ lông đọc tối ở góc sau
- NV005 Cảnh sát Nam Úc 1948 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); thân áo hơi khối ở bụng
- NV006 Nhân chứng bãi biển Úc 1948 (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo trắng bị cháy sáng (bloom) ở khung cận, mất chi tiết vải; dây đeo quần dạng sọc phẳng
- NV007 Du khách nữ bí ẩn 1970 (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); khung cận thấy gáy/mặt nghiêng, không thấy mặt; vali hơi gần vạt áo khi xoay
- NV008 Điều tra viên Na Uy 1970 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); vạt măng tô hơi loe
- NV009 Nông dân Bavaria 1920s (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV010 Người hầu gái Bavaria 1920s (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); khăn choàng vai dạng khối
- NV011 Thám tử Mỹ 1960s–70s (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV012 Phóng viên tòa soạn Mỹ (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo trắng bị cháy sáng (bloom) ở khung cận, mất chi tiết vải
- NV013 Nhạc công jazz New Orleans 1919 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); kèn trumpet nhỏ trong khung toàn thân
- NV014 Cư dân nữ New Orleans 1919 (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo trắng bị cháy sáng (bloom) ở khung cận, mất chi tiết vải
- NV015 Kỹ thuật viên điện tử Brazil 1966 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo mưa màu sáng hơi phẳng
- NV016 Cảnh sát Brazil 1966 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); mũ cùng màu áo nên ít nổi
- NV017 Thủy thủ thế kỷ 19 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); mũ len đơn giản
- NV018 Thuyền trưởng tàu buồm 1872 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV019 Người gác hải đăng Scotland 1900 (5.5): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); khung cận cắt mất người đứng cạnh ở mép hình; áo mưa dầu xẻ trước loe rộng
- NV020 Cảnh sát Nhật 1980s–2000 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV021 Người mua sắm Nhật 1984 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV022 Hành khách đeo kính râm 1971 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo mưa sáng hơi phẳng
- NV023 Tiếp viên hàng không 1971 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV024 Thanh niên Mỹ 1978 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); khung cận cắt người ở mép; LOD 0,4 cho nhóm 5 người (58k tam giác)
- NV025 Cậu bé Anh 1943 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV026 Cảnh sát Anh thời chiến (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo choàng vai giờ ôm sát, ít đọc thành áo choàng
- NV027 Dược sĩ Mỹ 1982 (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo trắng bị cháy sáng (bloom) ở khung cận, mất chi tiết vải; áo trắng vẫn sáng mạnh dưới đèn studio
- NV028 Điều tra viên Mỹ 1970s–2020s (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV029 Nhà phát minh Pháp 1890 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV030 Thị dân nam thế kỷ 19 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV031 Cảnh sát London 1888 (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV032 Thị dân nữ thế kỷ 19 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); khăn choàng dạng khối; bonnet đơn giản
- NV033 Cư dân thị trấn Mỹ 1880s–1910s (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV034 Điều tra viên Mỹ thập niên 1940 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV035 Thiếu niên cắm trại Phần Lan 1960 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- NV036 Cảnh sát Phần Lan 1960 (5.6): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); đồng phục tối, chi tiết ít nổi
- NV037 Người đàn ông lớn tuổi Sligo 2009 (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); khung cận thấy gáy/mặt nghiêng, không thấy mặt
- NV038 Gia đình Mỹ chuyển nhà (5.4): Bóng người mờ (có chủ đích) nhưng khung cận tối, khó đọc chi tiết
- NV039 Nhà khoa học phả hệ ADN 2022 (5.3): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối); áo trắng bị cháy sáng (bloom) ở khung cận, mất chi tiết vải; áo trắng sáng mạnh
- NV040 Cảnh sát Ý 1970s–80s (5.8): Nhân vật low-poly cách điệu, đọc được trang phục thời kỳ; mặt đơn giản (mắt chấm, mũi/miệng khối)
- BC029 Cabin máy bay 1971 (5.6): ghế khối hộp, ánh sáng sáng phẳng; thiếu không khí bí ẩn; ghế dạng khối
- BC031 Bờ sông Hudson 1841 (5.6): Không có bờ sông đá rõ ràng, chỉ thấy mặt nước phẳng và bến gỗ; Bến phà trông giống cầu tàu đơn giản, thiếu chi tiết như nhà chờ, cọc neo, dây thừng; Đồi cây Hoboken khá mờ, cây dạng khối tròn lặp lại
- BC034 Tường gạch phố cổ (5.8): khung trống chỉ có tường + đèn; ít chiều sâu
- BC035 Hiệu thuốc Mỹ 1982 (5.8): Ánh sáng sáng và phẳng, thiếu không khí tối bí ẩn kiểu điện ảnh; Lọ thuốc là các khối hộp màu thô, không giống lọ thuốc thật và màu quá sặc sỡ; Quầy dược phía sau trống, mờ nhạt, không có chi tiết như
- BC037 Xưởng chế tạo máy quay 1888 (5.6): Cửa sổ lớn chỉ hiển thị màu trắng cháy sáng, không thấy khu vườn bên ngoài; Thiếu bánh răng rõ ràng trên bàn, các vật nhỏ trên bàn khó nhận diện; Ống kính chỉ là một chi tiết đồng nhỏ, máy quay là khố
- TP001 Áo trượt tuyết Liên Xô 1959 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; vạt áo ngắn hơi phồng ở hông
- TP002 Đồ len mỏng đi tất (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP003 Suit Úc 1948 không nhãn (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP004 Quân phục cảnh sát Úc 1940s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; thân áo hơi khối
- TP005 Áo khoác nữ châu Âu 1970 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP006 Đồ nông dân Bavaria 1920s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP007 Váy hầu gái Đức 1920s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; khăn choàng vai dạng khối
- TP008 Vest & fedora Mỹ 1940s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; vạt măng tô hơi loe
- TP009 Đồ thám tử Mỹ 1960s–70s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP010 Đồ nhạc công jazz 1919 (5.6): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP011 Váy phụ nữ Mỹ 1910s (5.2): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; đồ trắng cháy sáng; blouse trắng sáng mạnh
- TP013 Đồng phục cảnh sát Brazil 1960s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP014 Đồ thủy thủ thế kỷ 19 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; gấu áo sau răng cưa nhẹ
- TP015 Áo thuyền trưởng 1870s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP016 Áo mưa dầu gác hải đăng (5.6): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; vạt áo loe rộng
- TP017 Đồng phục cảnh sát Nhật (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP018 Đồ thường ngày Nhật 1984 (5.6): áo gió trơn, chưa có đường may hay khóa kéo; đầu mannequin trơn; quần xám hơi giống ống; áo gió vẫn trơn, chưa có đường may/khóa kéo chi tiết
- TP019 Vest đen & áo mưa 1971 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP020 Đồng phục tiếp viên 1971 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP021 Parka & jeans Mỹ 1978 (5.6): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP022 Đồ trẻ em Anh 1940s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP023 Đồng phục cảnh sát Anh 1940s (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP024 Blouse dược sĩ 1980s (5.2): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; đồ trắng cháy sáng; áo trắng sáng mạnh
- TP025 Frock coat & mũ chóp (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP026 Đồng phục bobby London 1888 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP027 Váy nữ thế kỷ 19 (5.6): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; khăn choàng dạng khối
- TP028 Đồ cắm trại Phần Lan 1960 (5.6): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- TP029 Áo khoác tối & mũ lưỡi trai 2009 (5.4): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng; toàn màu tối, ít chi tiết
- TP030 Đồng phục carabinieri 1970s (5.6): Mannequin toàn thân trước/sau, người nhỏ trong khung, đầu trơn không tóc; ánh sáng studio phẳng
- DC017 Ủng nỉ & tất len (5.6): Ủng đứng thẳng như có chân vô hình, đặt trên hai tấm đế phẳng trông giả, không giống ủng valenki bị bỏ lại; Tất len trắng quá sạch, hoa văn sọc đơn điệu, lệch tông so với ủng và nằm lơ lửng gần đế; Có
- DC027 Cửa sập gác mái (5.8): Cửa sập nhìn từ dưới lên khá nhỏ và mờ, không rõ ván gỗ và then sắt; Then sắt gần như không thấy, thiếu chi tiết kim loại đặc trưng; Thang gỗ có màu nhạt, phẳng, thiếu vân gỗ và độ cũ, nổi bật quá mức
- DC031 Mặt nạ chì (5.8): Không thấy dây buộc gắn vào mặt nạ; chỉ có hai sợi dây rời nằm trên tờ giấy; Bề mặt chì còn mịn và quá tối, thiếu độ thô, nếp gấp và vết oxy hóa đặc trưng của chì; Mép uốn thủ công chưa rõ; hình dáng 
- DC038 Áo mưa treo trên móc (5.6): Áo trông như một tấm vải phẳng, hình khối thô, thiếu cổ áo, khuy, túi và nếp gấp đặc trưng của áo oilskin; Khe hở giữa hai nửa áo quá thẳng và cứng, như hai tấm ván; Hai tay áo gần như dính vào thân á
- DC039 Ghế lật đổ (truyền thuyết) (5.8): Ghế lật đổ quá thô, chỉ là các khối hộp, không có chi tiết chân/song tựa lưng rõ ràng; Ghế nằm cách xa bàn, chưa thật sự 'cạnh bàn' và tư thế hơi giống đặt phẳng hơn là đổ tự nhiên; Đĩa phát sáng cháy
- DC046 Cà vạt kẹp (5.6): Cà vạt quá phẳng, thiếu độ dày và nếp vải, nút thắt chỉ là khối bo tròn thô; Thân cà vạt thẳng cứng, tỷ lệ chiều dài/rộng không tự nhiên và nằm lệch, đầu cà vạt thò ra ngoài khay; Kẹp cà vạt rất nhỏ, 
- DC049 Giày nữ đế crepe & nhẫn (5.4): Chiếc giày quá đơn giản, giống một khối bo tròn, không có dây buộc, mũi giày, gót hay đường chỉ khâu nên khó nhận ra là giày nữ; Đế crepe chỉ là một dải mỏng màu da bò, không có kết cấu nhăn đặc trưng
- DC050 Viên phấn trắng (5.2): Viên phấn quá nhỏ, khó nhận ra trong khung hình, không là tiêu điểm; Phấn là hình trụ trắng đơn giản, thiếu chi tiết mòn đầu và vụn phấn; Vết phấn tròn dẹt trên bậu trông như đĩa phẳng, không tự nhiên
- DC051 Lọ thuốc trắng không nhãn (5.6): Nhãn không hoàn toàn trống: có sọc đỏ và các vạch xám giả chữ, lệch so với yêu cầu 'nhãn trống'; Hai lọ chồng chéo, lọ nằm ngang che lọ đứng, bố cục hơi rối và có vẻ xuyên/chạm mesh; Ánh sáng phẳng, c
- DC058 Lá thư 'From Hell' (5.4): Có thêm một mảnh giấy nhỏ thứ hai, vi phạm yêu cầu 'chỉ có giấy, không kèm vật gì khác'; Tờ giấy phẳng, không nhàu như mô tả, thiếu nếp gấp và vết nhăn; Nét chữ là các đường lượn sóng lặp lại, giống m
- DC059 Còi & đèn bullseye (5.6): Còi cảnh sát bằng đồng trông giống tay cầm/khóa nhỏ, không nhận ra rõ là còi (thiếu thân còi tròn, lỗ thổi, dây xích); Đèn bullseye chỉ có một thấu kính phẳng phát sáng như bóng đèn, thiếu độ lồi và k
- DC063 Lều cắm trại sụp (5.3): Trông giống tấm vải phủ đồi hơn là một chiếc lều; thiếu cấu trúc lều như cửa, đường may, dây chằng; Hai cọc/sào đen mảnh và cong, không rõ chức năng, trông như vạch đen trên vải; Cọc bung chỉ là các q
- PT004 Tàu tiếp tế hơi nước 1900 (5.6): Thân tàu trông như tấm phẳng nổi trên mặt nước, đáy lơ lửng, không có đường nước và bọt sóng; Thượng tầng và boong khá thô, ít chi tiết như lan can, xuồng cứu sinh, tời hàng; Cột buồm và dây chằng quá
- PT006 Xe sedan Mỹ 1970s (5.8): Hình khối rất low-poly, thân xe phẳng và thiếu chi tiết; Mui vinyl không rõ, chỉ thấy kính và mui tối mờ, chưa thể hiện chất liệu vinyl; Màu xanh nhạt hơi nhạt và bệt, thiếu phản xạ và chiều sâu chất 
- PT009 Xe buýt châu Âu (5.4): Chỉ có một kiểu xe hiện đại low-floor, không phân biệt được biến thể Na Uy 1970 và Ireland 2009; Thiết kế kiểu thập niên 2000 nên không đúng thời kỳ cho biến thể 1970; Hình khối thô, cửa là mảng đen p
- PT010 Xe ngựa thế kỷ 19 (5.6): Ngựa rất thô: thân hình trụ, chân gầy như que, đầu thiếu tự nhiên; Tỷ lệ ngựa so với xe chưa hợp lý, ngựa hơi nhỏ ở góc nhìn bên phải; Mui đen nhỏ, hình khối đơn giản, ít chi tiết như đèn lồng, ghế, d
- PT012 Xe Fiat nhỏ 1970s (5.3): Hình khối quá thô, low-poly, thân góc cạnh chứ không tròn như mô tả; Không giống rõ Fiat 500/600, thiếu lưới tản nhiệt và đặc trưng nhận diện; Mặt đường trông như sàn phẳng, không phải đường đất; thiế
- PT014 Xe kéo nông trại Bavaria (5.6): Ngựa quá thô: thân hình ống, chân mảnh như que, đầu thiếu tự nhiên; Tỷ lệ ngựa so với xe kém, ngựa nhỏ và không đủ sức kéo; Càng xe nối với ngựa chưa thuyết phục, dây kéo/yên cương sơ sài; Đống rơm là
- PT015 Xe điện New Orleans 1919 (5.8): Cần lấy điện (trolley pole) rất mảnh, chỉ thấy rõ ở một góc nhìn, thiếu dây điện trên cao; Hình khối thô, hộp phẳng; đầu toa gần như đen, thiếu chi tiết như đèn pha, cản, bậc lên xuống; Bogie và bánh 
- HC004 Rọi đèn pin trong bóng tối (5.8): đạo cụ khối hộp đơn giản; nhân vật nhìn từ sau
- HC006 Đứng nhìn ra biển (5.2): gần như đứng yên, cử động tay nhỏ; nền sương phẳng; chuyển động tinh tế, ít kịch tính; chủ yếu thấy lưng
- HC007 Kéo vali qua sảnh (5.5): sảnh không tường, cột trơn; phông sau tối kiểu bầu trời, sảnh chưa có tường/trần; vali che chân khi đi
- HC009 Mở phong bì đọc thư (5.6): tay cầm thư hơi gượng; nền trống; tay đôi lúc dựng đứng, đọc thư hơi xa thân
- HC010 Chơi nhạc jazz (5.6): gần như tại chỗ, chuyển động nhỏ; tay ôm kèn gần đúng, chưa bấm phím
- HC011 Hai người leo đồi đêm (5.0): rất tối, dốc phẳng, hai bóng khó đọc; dốc nhìn gần như phẳng, nền chia 2 tông
- HC012 Kéo dây buồm (5.4): nền biển/sương phẳng; chỉ 1 tay bám dây, tay kia chưa nắm
- HC013 Leo cầu thang xoắn (5.6): cầu thang góc hẹp, mặt bị mũ che; tường giếng thang chỉ thấy một phần
- HC014 Lấy hàng trên kệ (5.8): hộp hàng màu đồng đều
- HC015 Đưa phong bì trên máy bay (5.6): tương tác hai người còn cứng
- HC016 Nhảy dù đêm (bóng xa) (5.0): máy bay khối hộp, đèn thị trấn ngoài khung; bóng người rất nhỏ; máy bay mô hình khối thô
- HC017 Lái xe đêm (5.0): nội thất xe khối hộp, rất tối; chuyển động chủ yếu là vạch đường; nội thất xe khối đơn giản
- HC018 Trẻ em đi qua rừng (5.8): rừng low-poly lặp, sáng phẳng
- HC019 Xếp thuốc lên kệ (5.5): áo trắng hơi cháy sáng; áo trắng hơi cháy sáng
- HC020 Bước lên tàu hỏa (5.8): toa tàu phẳng
- HC021 Tuần tra phố sương (5.6): phố mờ, cột đèn trơn
- HC022 Khóa cửa kéo rèm (5.0): vòng trắng dây tạp dề nổi ở eo (lỗi hình); nhìn từ sau; dây tạp dề trắng hiện như vòng eo khi nhìn từ sau
- HC024 Vứt túi đồ (5.4): đạo cụ trơn (túi, thùng); túi nhựa trắng đơn giản
- HC025 Nhìn qua cửa sổ (5.2): cử động nhẹ, nhiều mảng tối; ít chuyển động
- HC026 Đứng nghe phán quyết (5.5): phòng xử án khối đơn giản; vách ghế che nửa người lúc ngồi
- HC027 Pipet ADN (5.6): áo blouse cháy sáng
- HC028 Phóng viên chạy vào tòa soạn (5.2): máy chữ hộp đen; phòng trống; máy chữ là khối đen
- HC029 Ghi chép sau dây phong tỏa (5.0): gần như tĩnh; nền sáng phẳng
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
| KA01 | Thảm kịch đèo Dyatlov | 49 | 49 | 35 | 14 |
| KA02 | Người đàn ông Somerton (Tamám Shud) | 54 | 54 | 47 | 7 |
| KA03 | Người phụ nữ Isdal | 40 | 40 | 35 | 5 |
| KA04 | Thảm án Hinterkaifeck | 52 | 52 | 46 | 6 |
| KA05 | Kẻ sát nhân Zodiac | 51 | 51 | 49 | 2 |
| KA06 | Kẻ cầm rìu New Orleans | 53 | 53 | 43 | 10 |
| KA07 | Hai xác chết đeo mặt nạ chì | 39 | 39 | 31 | 8 |
| KA08 | Tàu ma Mary Celeste | 43 | 43 | 33 | 10 |
| KA09 | Ba người gác hải đăng Flannan | 53 | 53 | 43 | 10 |
| KA10 | Quái nhân 21 khuôn mặt (Glico-Morinaga) | 50 | 50 | 44 | 6 |
| KA11 | D.B. Cooper | 47 | 47 | 32 | 15 |
| KA12 | Năm người hạt Yuba | 50 | 50 | 45 | 5 |
| KA13 | Ai đã đặt Bella vào cây du? | 46 | 46 | 39 | 7 |
| KA14 | Thuốc Tylenol tẩm độc Chicago | 46 | 46 | 39 | 7 |
| KA15 | Sự biến mất của Louis Le Prince | 43 | 43 | 37 | 6 |
| KA16 | Án rìu Villisca | 48 | 48 | 47 | 1 |
| KA17 | Jack the Ripper | 49 | 49 | 44 | 5 |
| KA18 | Thảm án Setagaya | 40 | 40 | 37 | 3 |
| KA19 | Bóng ma Texarkana | 57 | 57 | 56 | 1 |
| KA20 | Thảm án hồ Bodom | 45 | 45 | 40 | 5 |
| KA21 | Peter Bergmann | 42 | 42 | 36 | 6 |
| KA22 | Người canh chừng (The Watcher) | 40 | 40 | 38 | 2 |
| KA23 | Ngôi nhà Amityville | 46 | 46 | 45 | 1 |
| KA24 | Vụ Lizzie Borden | 45 | 45 | 44 | 1 |
| KA25 | Người phụ nữ ở đồi cát (Lady of the Dunes) | 40 | 40 | 39 | 1 |
| KA26 | Thược Dược Đen (Black Dahlia) | 49 | 49 | 48 | 1 |
| KA27 | Đồ tể Cleveland | 40 | 40 | 39 | 1 |
| KA28 | Quái vật Florence | 43 | 43 | 39 | 4 |
| KA29 | Kẻ giết người hầu ở Austin | 38 | 38 | 38 | 0 |
| KA30 | Cái chết của Mary Rogers | 46 | 46 | 43 | 3 |
