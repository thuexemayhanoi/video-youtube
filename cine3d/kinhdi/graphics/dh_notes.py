# Ghi chú tự kiểm DH001–DH015 (đọc bởi registry/_gen_ptfxdh.py). Mỗi mục: (self_check, issues, source[, license])
NE = 'vẽ bằng Python PIL (kinhdi/graphics/make_dh.py) + bờ biển Natural Earth 1:110m/1:50m (phạm vi công cộng, data/ne_simpl.json); font DejaVu'
PIL_ = 'vẽ bằng Python PIL + numpy (kinhdi/graphics/make_dh.py), font DejaVu/Liberation, hoàn toàn procedural'
LIC_NE = 'MIT (mã của dự án) + Natural Earth (public domain)'
DH = {
 'DH001': ('đã xem PNG: địa cầu tối chiếu trực giao có quầng khí quyển + bản đồ thế giới + khung phóng to Bắc Mỹ–châu Âu, 30 ghim đỏ có mã KA01–KA30, chữ có dấu đúng', [], NE, LIC_NE),
 'DH002': ('đã xem PNG: thẻ hồ sơ giấy kraft trên mặt bàn gỗ, tab "HỒ SƠ SỐ KA08", bảng thông tin, dấu đỏ "CHƯA CÓ LỜI GIẢI" + dấu xanh "LƯU TRỮ"; đã đổi font mono sang Liberation Mono vì DejaVu Mono lệch dấu', [], PIL_),
 'DH003': ('đã xem PNG: trục thời gian ngang, 4 thẻ sự kiện so le trên/dưới đánh số 01–04, thẻ trọng tâm tô đỏ (ví dụ KA09 Flannan 1899–1901)', [], PIL_),
 'DH004': ('đã xem PNG: thẻ trạng thái pháp lý (ví dụ KA20), nhãn CHƯA CÓ LỜI GIẢI / ĐÃ XÉT XỬ, mốc 2004–2005, khung lưu ý giả thuyết, "Cập nhật: 06/2026"; không nêu tên người', ['đã đối chiếu KA20 Bodom: khởi tố 2004, trắng án 2005 (đúng); khi dùng cho video khác phải kiểm tra lại tình trạng pháp lý'], PIL_),
 'DH005': ('đã xem PNG: bản đồ địa hình procedural có tô bóng, đường đồng mức, tuyết/rừng, tuyến đi nét đứt đỏ + dấu chân xuống dốc nét đứt xanh, mốc Đỉnh 1079, chú giải, la bàn; ghi rõ minh họa không theo tỷ lệ', ['địa hình là cách điệu, không phải dữ liệu độ cao thật'], PIL_),
 'DH006': ('đã xem PNG: blueprint xanh đen có lưới, 7 phòng có kích thước, cửa/cửa sổ, phòng đang nhắc được tô sáng, khung bản vẽ, la bàn; ghi "không phải bản vẽ gốc"', [], PIL_),
 'DH007': ('đã xem PNG: lưới 17×12 ô ký tự nổi khối (bóng + viền), đường giải chéo highlight vàng, dòng trạng thái "BƯỚC 7/12"; ký hiệu ngẫu nhiên, không chép bản mật mã gốc', [], PIL_),
 'DH008': ('đã xem PNG: bản đồ cổ sepia (Anh–Pháp) với vệt sóng ven bờ, điểm dừng đánh số Leeds → Bourges → Dijon, nhãn ngày 16/09/1890, Paris là điểm đến có dấu hỏi', [], NE, LIC_NE),
 'DH009': ('đã xem PNG: hai cột SỰ THẬT (tích xanh) / TRUYỀN THUYẾT (hỏi vàng), ví dụ KA09, chữ có dấu đúng, chú thích nguồn gốc truyền thuyết', [], PIL_),
 'DH010': ('đã xem PNG: bản đồ thành phố cách điệu (lưới phố, sông, đại lộ, công viên), 5 điểm sự kiện đánh số có vòng tỏa, chú giải; ghi rõ không phải bản đồ thực, không địa chỉ', ['chưa gắn với thành phố cụ thể (mẫu chung)'], PIL_),
 'DH011': ('đã xem PNG: trang báo hư cấu phong cách 1919 (tên báo tự đặt, tít lớn, tranh khắc phố ban công sắt, 4 cột chữ), giấy ố có bóng đổ', ['chữ thân bài là đoạn mẫu lặp lại'], PIL_),
 'DH012': ('đã xem PNG: cây phả hệ 5 thế hệ, nhánh khớp ADN sáng xanh, nhánh không khớp mờ, hội tụ về ô "DANH TÍNH ẨN"; tên/tỷ lệ minh họa', [], PIL_),
 'DH013': ('đã xem PNG: bản đồ Tây Bắc Mỹ (bờ biển + hồ Natural Earth, địa hình tô bóng procedural), tuyến Seattle → Portland → Reno nét đứt vàng, elip vùng nhảy dù ước tính, điểm Tena Bar 1980, chú giải', [], NE, LIC_NE),
 'DH014': ('đã xem PNG: hải đồ cũ Bắc Đại Tây Dương (bờ biển Natural Earth, số độ sâu trang trí), tuyến New York → Santa Maria → điểm tìm thấy 04/12/1872, mặt cắt brigantine minh họa kèm ghi chú', [], NE, LIC_NE),
 'DH015': ('đã xem PNG: infographic tách lớp lọ thuốc không nhãn hiệu (nắp, màng co, màng nhôm, lọ, hộp) đánh số + khung mốc 1982/1983; không mô tả cách can thiệp', [], PIL_),
}
