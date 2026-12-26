# Gói tài sản 26/12/2026: phim truyện về cờ tướng

100 món. Điểm là điểm tự chấm khi xem ảnh chụp từ máy dựng (thang 10, dưới 7 phải sửa rồi chấm lại): thấp nhất 7, trung bình 8.1. Âm thanh chấm theo số đo, **chưa có người nghe duyệt**.
Kịch bản và thế cờ của từng phim **không** nằm trong repo này.

Đã kiểm: bộ luật đếm đúng số thế cờ chuẩn ở 3 tầng nước đi (44 · 1.920 · 79.666); 226 kịch bản cũ dịch ra y hệt trước; 33 phim cũ × 3 khung khớp từng điểm ảnh (trừ 1 khung của phim dùng cầu `cauthan`, món có trong lần đẩy này).

## Cách dùng trong kịch bản
```
nguoi: 2
theco.A: rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w | Pháo 2 bình 5 ; Mã 8 tấn 7
theco.dieuco: <thế cờ>          (in thế riêng lên đạo cụ: dieuco giaythe dauphu lasenkho)
== Tên cảnh | hienmay | day | kydai
@ a -.95,0 ngoi y=.44 ; b .95,0 ngoi y=.44
p banco@0,0
co A 0                          (bày thế, chưa đi; KC là thế khai cuộc)
co A 0-2 nhip=1.8 dom do=#e8dcc0 den=#3a6a4a      (đi nước 1 và 2; dom = đốm sáng dẫn mắt; do/den = màu tay áo)
! ban banco                     (khung cận bàn cờ: thấy bàn tay đặt quân, ẩn người)
fx hoachien@banco
```
Nước đi sai luật thì bộ dựng báo lỗi. Mỗi nước mất 1,15 giây; tiếng quân gỗ tự kêu lúc chạm bàn. Bối cảnh đêm (`hienmay dientiec songbang nguhoavien chuavua`) để giờ `day`, ánh sáng đêm có sẵn.

## Bộ cờ (12)
![bộ cờ](taisancotuong/bo-co.jpg)

| Tên | Mô tả | Điểm |
|---|---|---|
| luật cờ | `cotuong_luat.js`: đọc nước đi tiếng Việt ("Pháo 2 bình 5"), chặn nước sai luật, biết chiếu và hết cờ | 9 |
| `banco` | Bàn gỗ thấp chân quỳ, 32 quân | 9 |
| `bancocao` | Bàn gỗ cao, ngồi ghế | 9 |
| `bancotrai` | Mặt bàn trải trên chiếu hoặc kê ván | 8 |
| `bancothan` | Kẻ bằng than trên ván cửa | 8 |
| `bancosoi` | Vẽ dưới đất, quân bằng sỏi | 8 |
| `bancoquy` | Bàn sơn son, mặt ngọc, viền vàng | 9 |
| `bancogap` | Bàn gấp có quai xách | 8 |
| `hopco` | Hộp gỗ đựng quân | 8 |
| `tuico` | Túi vải đựng quân | 7 |
| `totdo` | Quân tốt đỏ khổng lồ | 9 |
| `taydat` | Bàn tay đặt quân (cận) | 7 |

## Vai (28)
![vai](taisancotuong/vai-28.jpg)

| Tên | Mô tả | Điểm |
|---|---|---|
| `dethich` | Ông tiên cờ râu bạc, cành lá trên tóc | 9 |
| `hangthit` | Anh hàng thịt vạm vỡ, tạp dề | 8 |
| `kynhu` | Quan kỳ nhu áo xám | 8 |
| `vuhuyen` | Chàng trai làng áo nâu | 8 |
| `linhlong` | Lính nón dấu áo đỏ | 8 |
| `trangco` | Trạng áo lam | 8 |
| `suthan` | Sứ thần áo tím sẫm | 8 |
| `thamcoco` | Cô thợ tiện cờ áo ngọc | 9 |
| `thambe` | Cô thợ hồi bé | 8 |
| `cungnu` | Cung nữ áo hồng | 8 |
| `daiphu` | Đại phu mũ cánh chuồn | 8 |
| `thaithuong` | Vua cha râu bạc áo vàng | 8 |
| `ongdo` | Ông đồ áo vá | 8 |
| `ongdogia` | Ông đồ lúc già | 8 |
| `thusinhco` | Thư sinh mê cờ | 8 |
| `thusinhao` | Thư sinh mặc áo trong | 7 |
| `ongngo` | Khách áo xanh lá | 8 |
| `ongngocao` | Khách áo xanh, dáng cao gầy | 7 |
| `ongngolun` | Khách áo xanh, dáng lùn mập | 7 |
| `ongngorau` | Khách áo xanh, râu dài | 8 |
| `thietthu` | Tay cờ bao tay sắt | 8 |
| `kimcongtu` | Công tử áo gấm vàng | 8 |
| `chutre` | Người chép cờ, trẻ | 8 |
| `chutrung` | Người chép cờ, trung niên | 8 |
| `chugia` | Người chép cờ, già | 8 |
| `kyvuong` | Kỳ vương phương Bắc, râu quấn cổ, áo da hổ | 9 |
| `totnho` | Quân tốt đỏ hoá người | 8 |
| `totden` | Quân tốt đen hoá người | 8 |

## Bối cảnh (17)
![bối cảnh](taisancotuong/boi-canh-17.jpg)

| Tên | Mô tả | Thêm vào ô bối cảnh | Điểm |
|---|---|---|---|
| `hienmay` | Hiên mây dưới trăng | bui dai am trong | 9 |
| `sanrong` | Sân rồng, thềm điện |  | 9 |
| `pholong` | Phố treo lọng |  | 9 |
| `nguhoavien` | Vườn ngự đêm trăng, ao sen |  | 9 |
| `hieuco` | Hiệu tiện quân cờ ven hồ | mua | 8 |
| `quantra` | Quán trà bên kênh | rem | 9 |
| `dientiec` | Điện yến nghìn đèn lồng | tuyet | 7 |
| `nhaongdo` | Nhà xiêu, gốc mai già | no nu tuyet thu | 8 |
| `trongongdo` | Trong nhà vách đất, mái thủng | tuyet trong | 8 |
| `songbang` | Bàn cờ tuyết, sông băng | phao | 9 |
| `ngokenh` | Ngõ ven kênh Giang Nam | dem | 9 |
| `hieusach` | Hiệu khắc in |  | 9 |
| `daisanhco` | Đại sảnh cờ | trong mo hocco bui | 7 |
| `vodaico` | Võ đài cờ giữa tuyết |  | 8 |
| `cocho` | Cọc gỗ giữa hồ |  | 8 |
| `chuavua` | Sân chùa đêm hội cờ |  | 9 |
| `phongvan` | Phòng văn cửa sổ tròn | dem dong | 9 |

## Đạo cụ (28)
![đạo cụ](taisancotuong/dao-cu-28.jpg)

| Tên | Mô tả | Điểm |
|---|---|---|
| `longthung` | Lọng rách | 8 |
| `longlanh` | Lọng vàng lành | 9 |
| `longdo` | Lọng đỏ | 8 |
| `ganhlong` | Gánh lọng | 8 |
| `denlong` | Đèn lồng cán dài | 9 |
| `quatnga` | Quạt ngà | 9 |
| `binhphong` | Bình phong vẽ mai | 9 |
| `binhphongbong` | Bình phong hiện bóng người | 8 |
| `bantien` | Bàn tiện gỗ | 8 |
| `caothi` | Cáo thị | 8 |
| `daiphao` | Đại pháo đồng | 9 |
| `chienxa` | Chiến xa | 8 |
| `khoainuong` | Củ khoai nướng bẻ đôi | 7 |
| `sachcham` | Sách bìa chàm | 9 |
| `sachthe` | Sách thế cờ mở | 8 |
| `bantinh` | Bàn tính | 9 |
| `mayin` | Máy in khắc gỗ | 8 |
| `dauphu` | Bìa đậu trên giấy in cờ | 7 |
| `giaythe` | Tờ giấy thế cờ | 8 |
| `hatdua` | Đĩa hạt dưa | 7 |
| `lasenkho` | Lá sen khô vẽ cờ | 8 |
| `dieuco` | Diều vẽ bàn cờ | 8 |
| `thuyenhoa` | Thuyền hoa | 9 |
| `thuyengiay` | Thuyền giấy | 8 |
| `bienvang` | Biển vàng | 8 |
| `ganhsach` | Gánh sách | 8 |
| `matna` | Mặt nạ tuồng có cán | 8 |
| `bancolung` | Bàn cờ đeo lưng | 8 |

## Hiệu ứng (10)
![hiệu ứng](taisancotuong/hieu-ung-10.jpg)

| Tên | Mô tả | Điểm |
|---|---|---|
| `domnang` | Vệt nắng rọi xuống một điểm | 8 |
| `hoachien` | Sàn hoá bàn cờ, quân khổng lồ mọc lên | 8 |
| `binhma` | Kỵ binh ánh sáng phi quanh bàn | 7 |
| `hoamai` | Pháo nổ ra cánh hoa mai | 8 |
| `bomlua` | Bờm lửa trên cổ ngựa | 8 |
| `buisao` | Bụi sao rơi từ tay áo | 8 |
| `khoihuong` | Khói hương kết thành ông cụ | 9 |
| `bongmo` | Người hiện mờ | 7 |
| `khongbong` | Người không có bóng | 7 |
| `tienchi` | Bàn tay tiên chỉ đường | 8 |

## Âm thanh (5)

| Tên | Mô tả | Điểm |
|---|---|---|
| quango (tự động theo `co`) | Tiếng quân gỗ chạm bàn, khớp lúc hạ quân (đo lệch 2–11 ms) | 8 |
| fx bantinh | Gảy bàn tính | 7 |
| fx phaono | Đại pháo nổ | 7 |
| nhạc `kydai` | Chủ đề kỳ đài: tranh, sáo, nhị, bầu, nhịp gõ quân cờ. 91 giây, −16,8 LUFS, đỉnh −1,6 dB | 8 |
| nhạc `kydaihung` | Chủ đề bản chiến trường: trống đại, kèn, dây. 76 giây, −15,0 LUFS, đỉnh −1,8 dB | 8 |
