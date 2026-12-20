# QA REPORT · Asset Bible 320

Cập nhật: 2026-12-20 15:55 UTC. Sinh tự động bởi `tools/build_bible.py` từ `qa_results.json` (chấm bởi `tools/qa_score.py`).

Thang điểm: <5 FAIL (bắt buộc sửa) · 5–5,9 PASS BASIC · 6–6,9 PASS STANDARD · 7–7,9 PASS PRODUCTION · 8–10 PASS PREMIUM.

Bằng chứng: tài sản hình được render preview thật (`cine3d/kinhdi/previews/`), kiểm tra tự động (lỗi render, ngân sách tam giác, độ sáng/tương phản) rồi chấm ảnh bằng Claude Sonnet 5.5 vision theo rubric cố định; âm thanh được đo trực tiếp từ file (LUFS, true peak, clipping, im lặng, stereo, mối nối vòng lặp, độ rộng phổ). Không có điểm nào được chấm khi chưa có bằng chứng; chi tiết từng tài sản trong `qa_results.json`.

## Tổng hợp

| Hạng mục | Kế hoạch | Đã dựng | Đạt ≥5 | Điểm TB | Mới | Tái sử dụng | Điều chỉnh | Phân bố |
|---|---|---|---|---|---|---|---|---|
| NV Nhân vật 3D | 40 | 0 | 0 | — | 0 | 0 | 0 | —: 40 |
| BC Bối cảnh 3D | 45 | 20 | 20 | 6.14 | 19 | 0 | 1 | PASS BASIC: 5, PASS STANDARD: 15, —: 25 |
| TP Trang phục | 30 | 0 | 0 | — | 0 | 0 | 0 | —: 30 |
| DC Đạo cụ, đồ vật | 75 | 20 | 18 | 5.96 | 20 | 0 | 0 | FAIL: 2, PASS BASIC: 5, PASS STANDARD: 13, —: 55 |
| PT Phương tiện | 15 | 15 | 15 | 5.92 | 15 | 0 | 0 | PASS BASIC: 7, PASS STANDARD: 8 |
| HC Hoạt cảnh nhân vật | 30 | 0 | 0 | — | 0 | 0 | 0 | —: 30 |
| FX Hiệu ứng hình ảnh | 25 | 8 | 8 | 6.12 | 6 | 0 | 2 | PASS BASIC: 2, PASS STANDARD: 6, —: 17 |
| AT Hiệu ứng âm thanh | 35 | 35 | 35 | 6.77 | 14 | 0 | 21 | PASS PRODUCTION: 9, PASS STANDARD: 26 |
| NH Nhạc nền | 10 | 10 | 0 | — | 9 | 0 | 1 | —: 10 |
| DH Đồ họa, bản đồ, hồ sơ | 15 | 0 | 0 | — | 0 | 0 | 0 | —: 15 |
| **Tổng** | **320** | **108** | **96** | | 83 | 0 | 25 | |

Video có danh sách tài sản: 30/30 · ID trùng: 0 · tài sản thiếu file: 0

## Tài sản FAIL hoặc chưa đạt

- NV001 Nhà nghiên cứu dẫn chuyện — Chưa dựng: 
- NV002 Người leo núi nam Liên Xô 1959 — Chưa dựng: 
- NV003 Người leo núi nữ Liên Xô 1959 — Chưa dựng: 
- NV004 Nhân viên tìm kiếm Liên Xô — Chưa dựng: 
- NV005 Cảnh sát Nam Úc 1948 — Chưa dựng: 
- NV006 Nhân chứng bãi biển Úc 1948 — Chưa dựng: 
- NV007 Du khách nữ bí ẩn 1970 — Chưa dựng: 
- NV008 Điều tra viên Na Uy 1970 — Chưa dựng: 
- NV009 Nông dân Bavaria 1920s — Chưa dựng: 
- NV010 Người hầu gái Bavaria 1920s — Chưa dựng: 
- NV011 Thám tử Mỹ 1960s–70s — Chưa dựng: 
- NV012 Phóng viên tòa soạn Mỹ — Chưa dựng: 
- NV013 Nhạc công jazz New Orleans 1919 — Chưa dựng: 
- NV014 Cư dân nữ New Orleans 1919 — Chưa dựng: 
- NV015 Kỹ thuật viên điện tử Brazil 1966 — Chưa dựng: 
- NV016 Cảnh sát Brazil 1966 — Chưa dựng: 
- NV017 Thủy thủ thế kỷ 19 — Chưa dựng: 
- NV018 Thuyền trưởng tàu buồm 1872 — Chưa dựng: 
- NV019 Người gác hải đăng Scotland 1900 — Chưa dựng: 
- NV020 Cảnh sát Nhật 1980s–2000 — Chưa dựng: 
- NV021 Người mua sắm Nhật 1984 — Chưa dựng: 
- NV022 Hành khách đeo kính râm 1971 — Chưa dựng: 
- NV023 Tiếp viên hàng không 1971 — Chưa dựng: 
- NV024 Thanh niên Mỹ 1978 — Chưa dựng: 
- NV025 Cậu bé Anh 1943 — Chưa dựng: 
- NV026 Cảnh sát Anh thời chiến — Chưa dựng: 
- NV027 Dược sĩ Mỹ 1982 — Chưa dựng: 
- NV028 Điều tra viên Mỹ 1970s–2020s — Chưa dựng: 
- NV029 Nhà phát minh Pháp 1890 — Chưa dựng: 
- NV030 Thị dân nam thế kỷ 19 — Chưa dựng: 
- NV031 Cảnh sát London 1888 — Chưa dựng: 
- NV032 Thị dân nữ thế kỷ 19 — Chưa dựng: 
- NV033 Cư dân thị trấn Mỹ 1880s–1910s — Chưa dựng: 
- NV034 Điều tra viên Mỹ thập niên 1940 — Chưa dựng: 
- NV035 Thiếu niên cắm trại Phần Lan 1960 — Chưa dựng: 
- NV036 Cảnh sát Phần Lan 1960 — Chưa dựng: 
- NV037 Người đàn ông lớn tuổi Sligo 2009 — Chưa dựng: 
- NV038 Gia đình Mỹ chuyển nhà — Chưa dựng: 
- NV039 Nhà khoa học phả hệ ADN 2022 — Chưa dựng: 
- NV040 Cảnh sát Ý 1970s–80s — Chưa dựng: 
- BC021 Phố đô thị Mỹ 1930s–40s — Chưa dựng: 
- BC022 Boong tàu buồm giữa biển sương — Chưa dựng: 
- BC023 Khoang thuyền trưởng — Chưa dựng: 
- BC024 Đảo Eilean Mòr & hải đăng — Chưa dựng: 
- BC025 Phòng trực hải đăng — Chưa dựng: 
- BC026 Khe đường sắt Cleveland 1930s — Chưa dựng: 
- BC027 Siêu thị Nhật 1984 — Chưa dựng: 
- BC028 Phố dân cư Nhật đêm — Chưa dựng: 
- BC029 Cabin máy bay 1971 — Chưa dựng: 
- BC030 Đường băng mưa đêm 1971 — Chưa dựng: 
- BC031 Bờ sông Hudson 1841 — Chưa dựng: 
- BC032 Nhà thi đấu & bãi đỗ xe 1978 — Chưa dựng: 
- BC033 Rừng Hagley & cây du — Chưa dựng: 
- BC034 Tường gạch phố cổ — Chưa dựng: 
- BC035 Hiệu thuốc Mỹ 1982 — Chưa dựng: 
- BC036 Ga & toa tàu đêm 1890 — Chưa dựng: 
- BC037 Xưởng chế tạo máy quay 1888 — Chưa dựng: 
- BC038 Phố đá lát sương mù thế kỷ 19 — Chưa dựng: 
- BC039 Nhà gỗ nông thôn Mỹ ngoại cảnh — Chưa dựng: 
- BC040 Nội thất nhà Nhật đêm 2000 — Chưa dựng: 
- BC041 Phố chính thị trấn nhỏ Mỹ — Chưa dựng: 
- BC042 Bãi biển Rosses Point — Chưa dựng: 
- BC043 Nhà ngoại ô Mỹ 2014 — Chưa dựng: 
- BC044 Ngôi nhà Amityville — Chưa dựng: 
- BC045 Đồi cát Provincetown — Chưa dựng: 
- TP001 Áo trượt tuyết Liên Xô 1959 — Chưa dựng: 
- TP002 Đồ len mỏng đi tất — Chưa dựng: 
- TP003 Suit Úc 1948 không nhãn — Chưa dựng: 
- TP004 Quân phục cảnh sát Úc 1940s — Chưa dựng: 
- TP005 Áo khoác nữ châu Âu 1970 — Chưa dựng: 
- TP006 Đồ nông dân Bavaria 1920s — Chưa dựng: 
- TP007 Váy hầu gái Đức 1920s — Chưa dựng: 
- TP008 Vest & fedora Mỹ 1940s — Chưa dựng: 
- TP009 Đồ thám tử Mỹ 1960s–70s — Chưa dựng: 
- TP010 Đồ nhạc công jazz 1919 — Chưa dựng: 
- TP011 Váy phụ nữ Mỹ 1910s — Chưa dựng: 
- TP012 Suit & áo mưa Brazil 1966 — Chưa dựng: 
- TP013 Đồng phục cảnh sát Brazil 1960s — Chưa dựng: 
- TP014 Đồ thủy thủ thế kỷ 19 — Chưa dựng: 
- TP015 Áo thuyền trưởng 1870s — Chưa dựng: 
- TP016 Áo mưa dầu gác hải đăng — Chưa dựng: 
- TP017 Đồng phục cảnh sát Nhật — Chưa dựng: 
- TP018 Đồ thường ngày Nhật 1984 — Chưa dựng: 
- TP019 Vest đen & áo mưa 1971 — Chưa dựng: 
- TP020 Đồng phục tiếp viên 1971 — Chưa dựng: 
- TP021 Parka & jeans Mỹ 1978 — Chưa dựng: 
- TP022 Đồ trẻ em Anh 1940s — Chưa dựng: 
- TP023 Đồng phục cảnh sát Anh 1940s — Chưa dựng: 
- TP024 Blouse dược sĩ 1980s — Chưa dựng: 
- TP025 Frock coat & mũ chóp — Chưa dựng: 
- TP026 Đồng phục bobby London 1888 — Chưa dựng: 
- TP027 Váy nữ thế kỷ 19 — Chưa dựng: 
- TP028 Đồ cắm trại Phần Lan 1960 — Chưa dựng: 
- TP029 Áo khoác tối & mũ lưỡi trai 2009 — Chưa dựng: 
- TP030 Đồng phục carabinieri 1970s — Chưa dựng: 
- DC015 Lều bạt rách — Cần sửa (FAIL) · 4.5: Lều trông như tấm bạt mỏng gập lại, trôi nổi trên mặt tuyết, không có điểm tiếp xúc hay bóng đổ nên không chạm đất; Chỉ có hai cọc mảnh, cấu trúc không đủ để đỡ tấm bạt; Không thấy tuyết phủ lên lều; 
- DC017 Ủng nỉ & tất len — Cần sửa (FAIL) · 3.8: Không nhận ra ủng valenki: chỉ thấy một ống trụ cao, các khối đá tròn và một vật giống quai chuông, không có hình dáng ủng; Các khối xám giống đá cuội hơn là ủng nỉ, thiếu cổ ủng, mũi ủng và đế; Tất l
- DC021 Sách thơ & mẩu giấy 'Tamám Shud' — Chưa dựng: 
- DC022 Bao thuốc & hộp diêm 1940s — Chưa dựng: 
- DC023 Quần áo cắt nhãn & kéo — Chưa dựng: 
- DC024 Hộ chiếu giả & tóc giả — Chưa dựng: 
- DC025 Phiếu đăng ký khách sạn — Chưa dựng: 
- DC026 Chùm chìa khóa cũ — Chưa dựng: 
- DC027 Cửa sập gác mái — Chưa dựng: 
- DC028 Máy hát 1919 — Chưa dựng: 
- DC029 Kèn trumpet & clarinet — Chưa dựng: 
- DC030 Bản nhạc in 1919 — Chưa dựng: 
- DC031 Mặt nạ chì — Chưa dựng: 
- DC032 Sổ tay nhỏ viết tay — Chưa dựng: 
- DC033 Chai nước rỗng & khăn tay — Chưa dựng: 
- DC034 La bàn & hải đồ — Chưa dựng: 
- DC035 Bánh lái tàu & dây thừng — Chưa dựng: 
- DC036 Nhật ký hàng hải — Chưa dựng: 
- DC037 Thùng gỗ chở hàng — Chưa dựng: 
- DC038 Áo mưa treo trên móc — Chưa dựng: 
- DC039 Ghế lật đổ (truyền thuyết) — Chưa dựng: 
- DC040 Thấu kính Fresnel — Chưa dựng: 
- DC041 Hộp kẹo không thương hiệu — Chưa dựng: 
- DC042 Nhãn cảnh báo — Chưa dựng: 
- DC043 Cassette & máy ghi âm — Chưa dựng: 
- DC044 Dù nhảy — Chưa dựng: 
- DC045 Túi tiền & tờ 20 USD — Chưa dựng: 
- DC046 Cà vạt kẹp — Chưa dựng: 
- DC047 Vé bóng rổ 1978 — Chưa dựng: 
- DC048 Vỏ kẹo & hộp sữa — Chưa dựng: 
- DC049 Giày nữ đế crepe & nhẫn — Chưa dựng: 
- DC050 Viên phấn trắng — Chưa dựng: 
- DC051 Lọ thuốc trắng không nhãn — Chưa dựng: 
- DC052 Niêm phong nhôm & màng co — Chưa dựng: 
- DC053 Viên nang trên khay — Chưa dựng: 
- DC054 Máy quay gỗ 1888 — Chưa dựng: 
- DC055 Cuộn phim giấy — Chưa dựng: 
- DC056 Gương phủ vải — Chưa dựng: 
- DC057 Bộ bát đĩa cổ — Chưa dựng: 
- DC058 Lá thư 'From Hell' — Chưa dựng: 
- DC059 Còi & đèn bullseye — Chưa dựng: 
- DC060 Máy tính CRT 2000 — Chưa dựng: 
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
- FX009 Ánh lửa trại — Chưa dựng: 
- FX010 Diễn hoạt mật mã — Chưa dựng: 
- FX011 Neon nhấp nháy — Chưa dựng: 
- FX012 Đèn xoay cảnh sát — Chưa dựng: 
- FX013 Chớp flash máy ảnh — Chưa dựng: 
- FX014 Ánh đèn dầu lay động — Chưa dựng: 
- FX015 Hơi thở lạnh — Chưa dựng: 
- FX016 Chữ phấn hiện dần — Chưa dựng: 
- FX017 Tách lớp sự thật/truyền thuyết — Chưa dựng: 
- FX018 Hologram chuỗi ADN — Chưa dựng: 
- FX019 Chớp sáng xa trên trời — Chưa dựng: 
- FX020 Nhấp nháy máy chiếu cổ — Chưa dựng: 
- FX021 Bóng người dài trên tường — Chưa dựng: 
- FX022 Mặt nước gợn đêm — Chưa dựng: 
- FX023 Chuyển cảnh giấy cũ cháy viền — Chưa dựng: 
- FX024 Băng giá trên kính — Chưa dựng: 
- FX025 Hoàng hôn chuyển đêm — Chưa dựng: 
- NH001 Drone chủ đề kênh — Đã dựng, chờ QA: 
- NH002 Piano thưa u buồn — Đã dựng, chờ QA: 
- NH003 Jazz 1919 tự sáng tác — Đã dựng, chờ QA: 
- NH004 Dây trầm điều tra — Đã dựng, chờ QA: 
- NH005 Ambient băng giá — Đã dựng, chờ QA: 
- NH006 Biển cả u tịch — Đã dựng, chờ QA: 
- NH007 Hộp nhạc méo — Đã dựng, chờ QA: chỉ số đo chưa đạt
- NH008 Synth thập niên 1980 — Đã dựng, chờ QA: 
- NH009 Vĩ cầm Victorian — Đã dựng, chờ QA: 
- NH010 Ambient Bắc Âu — Đã dựng, chờ QA: 
- DH001 Bản đồ thế giới định vị — Chưa dựng: 
- DH002 Thẻ hồ sơ vụ án — Chưa dựng: 
- DH003 Dòng thời gian — Chưa dựng: 
- DH004 Thẻ trạng thái pháp lý — Chưa dựng: 
- DH005 Bản đồ địa hình núi — Chưa dựng: 
- DH006 Sơ đồ mặt bằng nhà — Chưa dựng: 
- DH007 Bảng mật mã 3D — Chưa dựng: 
- DH008 Bản đồ lộ trình nhiều điểm — Chưa dựng: 
- DH009 Khung sự thật vs truyền thuyết — Chưa dựng: 
- DH010 Bản đồ điểm sự kiện — Chưa dựng: 
- DH011 Trang báo tít động — Chưa dựng: 
- DH012 Cây phả hệ ADN — Chưa dựng: 
- DH013 Sơ đồ đường bay & vùng nhảy dù — Chưa dựng: 
- DH014 Hải đồ & sơ đồ tàu — Chưa dựng: 
- DH015 Infographic niêm phong an toàn — Chưa dựng: 

## Cần nâng cấp (PASS BASIC, 5–5,9)

- BC007 Rừng núi Mỹ đêm mưa/tuyết (5.6): Cảnh quá tối, chi tiết cây thông và địa hình gần như chìm trong bóng đen; Cây thông low-poly thô, thiếu tán lá và cành đặc trưng của rừng thông Tây Bắc Mỹ; Con đường đất chưa ngoằn ngoèo rõ ràng, tươn
- BC012 Phòng gửi hành lý ga tàu (5.8): Các vali trông giống hộp khối vuông, thiếu tay cầm, khóa, đai da nên khó nhận ra là vali; Thẻ số chỉ là mảnh giấy trắng nhỏ, không đọc được số; Nửa dưới khung hình (mặt trước quầy và sàn) quá tối, trố
- BC017 Phố San Francisco đêm 1969 (5.6): Nhà Victorian quá khối hộp, thiếu bay window, mái dốc, trang trí đặc trưng; Độ dốc của phố không rõ, trông gần như phẳng; Sương mù quá đều và xám, ảnh tối và thiếu tương phản; Đèn đường chỉ là đốm cam
- BC018 Phố French Quarter 1919 (5.6): Không thấy đèn khí đốt rõ ràng trên phố; Mặt đường đá ướt thiếu phản chiếu và chi tiết đá lát, trông phẳng và tối; Quá tối, mặt tiền tòa nhà gần như mất chi tiết; Ban công sắt uốn nhỏ, thô, thiếu hoa 
- BC019 Phòng khách nhà gỗ cổ (5.8): Ghế bọc nhung chỉ là các khối hộp thô, không có chi tiết nhung, nút bọc hay chân ghế cổ điển; Giấy dán tường hoa quá tối và mờ, hoa chỉ là họa tiết sao mờ nhạt khó nhận ra; Đèn dầu nhỏ, trông giống đè
- DC003 Kính lúp (5.6): Văn bản trên giấy bị lặp và chồng lên nhau, nhiều dòng đè lên nhau gây rối và trông như lỗi dựng; Kính lúp không có hiệu ứng phóng đại thật, vùng trong kính chỉ bị mờ/sáng trắng; Vành đồng không đủ xỉ
- DC005 Đèn pin (5.8): Chùm sáng thể tích gần như không thấy, chỉ có một vệt sáng mờ trên sàn và không có tia sáng trong không khí; Hình khối đơn giản, ít chi tiết: thiếu kính/phản xạ ở đầu đèn, ít vít, đường nối và vân kim
- DC008 Điện thoại quay số (5.8): Đĩa quay số phẳng và sáng trắng, thiếu lỗ ngón tay rõ ràng và không có số; Tổ hợp ống nghe và thân máy chưa thuyết phục: tay cầm mỏng, đế nhỏ, thân hình nêm, không có giá đỡ ống nghe; Dây xoắn ngắn, r
- DC013 Tờ báo cũ (5.8): Tờ báo không gấp đôi như mô tả, chỉ có một nếp gấp rất mờ; Giấy chưa ngả vàng đủ rõ, màu hơi nhạt và sạch; Tên báo bị cắt ở hai mép (E GREYHAVEN COUR...); Tít lớn vẫn rõ nét, chưa mờ như yêu cầu; Cột 
- DC016 Ván trượt tuyết gỗ (5.6): Ván trượt quá mảnh và mỏng, giống que hoặc cành cây hơn là ván trượt; Dây da và chỗ đặt chân gần như không thấy, chỉ có một móc nhỏ; Phần đầu ván cong chưa rõ, thiếu độ dày và vân gỗ; Tuyết phẳng, đơn
- PT004 Tàu tiếp tế hơi nước 1900 (5.6): Thân tàu trông như tấm phẳng nổi trên mặt nước, đáy lơ lửng, không có đường nước và bọt sóng; Thượng tầng và boong khá thô, ít chi tiết như lan can, xuồng cứu sinh, tời hàng; Cột buồm và dây chằng quá
- PT006 Xe sedan Mỹ 1970s (5.8): Hình khối rất low-poly, thân xe phẳng và thiếu chi tiết; Mui vinyl không rõ, chỉ thấy kính và mui tối mờ, chưa thể hiện chất liệu vinyl; Màu xanh nhạt hơi nhạt và bệt, thiếu phản xạ và chiều sâu chất 
- PT009 Xe buýt châu Âu (5.4): Chỉ có một kiểu xe hiện đại low-floor, không phân biệt được biến thể Na Uy 1970 và Ireland 2009; Thiết kế kiểu thập niên 2000 nên không đúng thời kỳ cho biến thể 1970; Hình khối thô, cửa là mảng đen p
- PT010 Xe ngựa thế kỷ 19 (5.6): Ngựa rất thô: thân hình trụ, chân gầy như que, đầu thiếu tự nhiên; Tỷ lệ ngựa so với xe chưa hợp lý, ngựa hơi nhỏ ở góc nhìn bên phải; Mui đen nhỏ, hình khối đơn giản, ít chi tiết như đèn lồng, ghế, d
- PT012 Xe Fiat nhỏ 1970s (5.3): Hình khối quá thô, low-poly, thân góc cạnh chứ không tròn như mô tả; Không giống rõ Fiat 500/600, thiếu lưới tản nhiệt và đặc trưng nhận diện; Mặt đường trông như sàn phẳng, không phải đường đất; thiế
- PT014 Xe kéo nông trại Bavaria (5.6): Ngựa quá thô: thân hình ống, chân mảnh như que, đầu thiếu tự nhiên; Tỷ lệ ngựa so với xe kém, ngựa nhỏ và không đủ sức kéo; Càng xe nối với ngựa chưa thuyết phục, dây kéo/yên cương sơ sài; Đống rơm là
- PT015 Xe điện New Orleans 1919 (5.8): Cần lấy điện (trolley pole) rất mảnh, chỉ thấy rõ ở một góc nhìn, thiếu dây điện trên cao; Hình khối thô, hộp phẳng; đầu toa gần như đen, thiếu chi tiết như đèn pha, cản, bậc lên xuống; Bogie và bánh 
- FX007 Sóng biển & bọt (5.6): Sóng dạng dải ngang mịn như lớp sáp, thiếu đỉnh sóng và chuyển động vỡ sóng thực; Bọt trắng là các mảng phẳng, thiếu độ xốp và kết cấu bọt; Bãi cát có các mảng cát nổi lên giữa nước trông như lỗi, khô
- FX008 Tia đèn hải đăng quét (5.8): Tháp rất đơn giản, thiếu chi tiết (không có sọc, ban công, cửa, lan can); Chùm sáng trông phẳng, giống hình nón 2D, thiếu cảm giác thể tích và bụi sương trong chùm; Đảo/đá nền mờ và dẹt, thiếu chất li

## Sẵn sàng theo video

| Video | Vụ án | Tài sản | Đạt QA | Dùng chung | Đặc thù |
|---|---|---|---|---|---|
| KA01 | Thảm kịch đèo Dyatlov | 49 | 25 | 35 | 14 |
| KA02 | Người đàn ông Somerton (Tamám Shud) | 54 | 25 | 47 | 7 |
| KA03 | Người phụ nữ Isdal | 40 | 20 | 35 | 5 |
| KA04 | Thảm án Hinterkaifeck | 52 | 27 | 46 | 6 |
| KA05 | Kẻ sát nhân Zodiac | 51 | 29 | 49 | 2 |
| KA06 | Kẻ cầm rìu New Orleans | 53 | 27 | 43 | 10 |
| KA07 | Hai xác chết đeo mặt nạ chì | 39 | 16 | 31 | 8 |
| KA08 | Tàu ma Mary Celeste | 43 | 19 | 33 | 10 |
| KA09 | Ba người gác hải đăng Flannan | 53 | 24 | 43 | 10 |
| KA10 | Quái nhân 21 khuôn mặt (Glico-Morinaga) | 50 | 24 | 44 | 6 |
| KA11 | D.B. Cooper | 47 | 22 | 32 | 15 |
| KA12 | Năm người hạt Yuba | 50 | 25 | 45 | 5 |
| KA13 | Ai đã đặt Bella vào cây du? | 46 | 20 | 39 | 7 |
| KA14 | Thuốc Tylenol tẩm độc Chicago | 46 | 22 | 39 | 7 |
| KA15 | Sự biến mất của Louis Le Prince | 43 | 21 | 37 | 6 |
| KA16 | Án rìu Villisca | 48 | 25 | 47 | 1 |
| KA17 | Jack the Ripper | 49 | 23 | 44 | 5 |
| KA18 | Thảm án Setagaya | 40 | 18 | 37 | 3 |
| KA19 | Bóng ma Texarkana | 57 | 28 | 56 | 1 |
| KA20 | Thảm án hồ Bodom | 45 | 23 | 40 | 5 |
| KA21 | Peter Bergmann | 42 | 19 | 36 | 6 |
| KA22 | Người canh chừng (The Watcher) | 40 | 21 | 38 | 2 |
| KA23 | Ngôi nhà Amityville | 46 | 22 | 45 | 1 |
| KA24 | Vụ Lizzie Borden | 45 | 23 | 44 | 1 |
| KA25 | Người phụ nữ ở đồi cát (Lady of the Dunes) | 40 | 19 | 39 | 1 |
| KA26 | Thược Dược Đen (Black Dahlia) | 49 | 26 | 48 | 1 |
| KA27 | Đồ tể Cleveland | 40 | 19 | 39 | 1 |
| KA28 | Quái vật Florence | 43 | 24 | 39 | 4 |
| KA29 | Kẻ giết người hầu ở Austin | 38 | 20 | 38 | 0 |
| KA30 | Cái chết của Mary Rogers | 46 | 20 | 43 | 3 |
