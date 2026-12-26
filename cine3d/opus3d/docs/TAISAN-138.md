# Gói tài sản 138 (23/12/2026)

164 món mới cho phim cel, dựng hoàn toàn bằng code trong repo (không ảnh AI, không tải mẫu ngoài, không API). Điểm từng món: [QA-138.md](QA-138.md). **Phim cũ không đổi**: mọi thứ dưới đây chỉ chạy khi kịch bản gọi tới.

## Bật dàn người mới cho cả phim
Thêm vào đầu `film.txt`:
```
nguoi: 2
```
42 loại người cũ (`nam nu vua quan tnam …`) tự chuyển sang dáng mới, giữ nguyên tên loại, giọng và chỗ đứng. Đầu người mới to hơn nên chỗ đứng tự giãn 1,2 lần (ghi `spread:` để đổi), máy quay tự tránh góc có đầu người khác choán tiền cảnh. Không khai `nguoi: 2` mà chỉ muốn một vai mới thì thêm số 4 vào tên loại: `vua4`, `gai4`.

Tự pha một vai ngay ở dòng cast:
```
lao | nam | Thái Sơn | lão chài | o.dang=cong o.mat=nhan o.toc=hoi o.do=aotoi o.mu=nonla o.rau=dai ao=#5a4a3a
```
| Tuỳ chọn | Giá trị |
|---|---|
| `o.dang` | vua gay beo lucluong cong thieunien |
| `o.mat` | thuong tron dai vuong traixoan nhan tretho |
| `o.toc` | bui buigay xoa tet ngan hoi traidao chum xoan duoingua troc |
| `o.rau` | ria riaday dai quainon chom raudai rauxoe |
| `o.mu` | khanxep khanvan khantrum nonla quaithao osa xungthien binhthien mumien phuongquan turban vongnguyet munhon shako muhylap mugiap muchum longchim muphuthuy muchop mugiay mubere (`0` = để đầu trần) |
| `o.do` Việt | aothung aodai tuthan yem aonau baba kho aotoi khando dahoi trengheo linhviet tuong |
| `o.do` Á | hannu hannam thienbinh kimono hakama batunam batunu hanhgia |
| `o.do` Âu | nongau vayau thoisao linhau vuaau hoangtu cuopsm chiton giaphylap thiecbo labai |
| `o.do` thần tiên | nangca daiduong than_ran |
| `o.h` | cỡ người (1 = người lớn, 0.75 = trẻ, 3 = khổng lồ) |
| Màu | `ao quan vay lot yem dai toc da mu moi` = `#hex` hoặc `#hex/hoa-văn/#hex2`; hoa văn: `tron may hoa soc caro song va vay thocam ron` |

`aotoi` là áo tơi đi mưa bằng lá, không phải áo vải.

## Vai có sẵn
`tienca phuthuybien coc thienloi vesau kien deco meodihia vuachuot thogile minotaur ngokhong pinocchio pinocchiodai nguoithiec bunhin kephatde quynhat bachxa thankhonglo nguoilun quanbai quanbaiden chan tay tai mat mieng`

Thú: `thu:gautrang thu:dada thu:sam thu:cavoi`. Các vai này là thiết kế riêng của kênh, không vẽ theo phim của hãng nào; giữ như vậy khi chỉnh màu, tóc, quần áo.

## Bối cảnh (từ đầu tiên của ô bối cảnh)
| Từ | Cảnh | Từ | Cảnh |
|---|---|---|---|
| `coloa` | thành ốc, hào nước | `nhanhat` | nhà chiếu, vườn anh đào |
| `nhasan` | bản nhà sàn | `daoquy` | cửa hang đảo quỷ |
| `bacthang` | ruộng bậc thang | `mecung` | mê cung đá |
| `lut` | mùa nước lụt, đứng trên bè | `hylap` | đền trắng, bến thuyền |
| `vongphu` | núi Vọng Phu, biển | `phoau` | quảng trường phố Âu (thêm `tuyet` = mùa đông) |
| `trangda` | cung trăng, cây đa | `khieuvu` | phòng khiêu vũ |
| `dongtien` | động tiên, thác | `xuongo` | xưởng gỗ |
| `thiendinh` | cổng trời | `bungca` | trong bụng cá voi |
| `tayho` | cầu đá bên hồ | `gachvang` | đường gạch vàng |
| `honmang` | thuở hỗn mang, cột chống trời | `vuonla` | vườn nấm, sân cờ |
| `samac` | sa mạc, cửa hang | `laubang` | lâu đài băng |
| `batu` | phố chợ Ba Tư | | |

Cây thêm vào sau từ bối cảnh: `cayda chuoi cayban cuctrang giannho luami anhdao chala xuongrong`. `cuctrang`, `luami` là cả vạt, đừng đặt vào `lut`, `bungca`.

## Tông màu, nhạc (dòng cảnh)
```
== Tên cảnh | bien | day | huyenbi | 3 | biendem
             bối cảnh  giờ    nhạc  số   tông
```
- Tông (ô thứ 6, bỏ trống thì cảnh tự chọn): `langviet cungdinh biendem samac tuyet thantien`.
- Nhạc: ghi thẳng tên bản vào ô nhạc: `quevui queem hainghich danbau tranmac cungdinh huyenbi thantien auvui aubuon nhacbatu nhacnhat trunghoa nhachylap`. Tám tâm trạng cũ (`vui hai diu …`) vẫn dùng nhạc cũ. Sửa hoặc dựng lại nhạc: `python3 films/_lib/music4.py <tên>`.

## Đạo cụ
Cầm tay (`hold=`) hoặc đặt sân khấu (`p đồ@x,z`): `nothan aolong riuvang riubac ocvo giobanh baodiem sao giaymua luclac bauto daoto gaynhuy cuonchi aotama hia botra chenngoc`. Chỉ đặt sân khấu: `guongto khungcui`. Đồ cầm tay luôn đứng thẳng theo người, tay tự đưa ra đỡ.

## File
| File | Nội dung |
|---|---|
| `engine/kit/folk.js` | người mới: dáng, mặt, tóc, mũ, 29 bộ đồ, vải hoa văn |
| `films/_lib/roles4.js` | 28 vai, 4 thú, bảng chuyển 42 loại người cũ |
| `films/_lib/sets4.js`, `sets4b.js`, `flora4.js` | 23 bối cảnh, 9 loại cây |
| `films/_lib/looks4.js` | tông màu |
| `films/_lib/props4.js` | 20 đạo cụ, cách cầm |
| `films/_lib/music4.py`, `assets/nhac4/` | 14 bản nhạc: mã sáng tác và file ogg |
| `films/_qa4/` | trang chấm: `?view=dang mat toc mu do vai thu canh cay do20 cam bang …` |

## Biết trước khi dùng
- Nhân vật đứng gần thú to (rùa `o.s=1.5` trở lên) thì đặt `L2`/`R2`, đừng đặt `L1`/`R1`, nếu không cận cảnh bị che.
- Dưới nước (`thuycung`) da người mới hơi xám; cảnh nàng tiên cá nói chuyện nên dùng `bien` + tông `biendem`.
- Phim cũ đổi sang `nguoi: 2` thì chạy lại `check.mjs`: 6 phim thử có 8/1.045 khung cần chỉnh chỗ đứng (đo trước khi thêm phần giãn chỗ và tránh đầu).

## Thêm sau 138 món (24/12/2026)
14 đạo cụ (`cuctrang cucdai chumnho giannho khungtrong luoibay rom romvang guongquay quadao chuongvang ongtre densao caythong`), cừu (`thu:cuu`), bối cảnh hang ấm (`hang am`, `hang am can`), vải hình vịt (`vit`), vòng nhạc cho thú (`o.nhac=1`), động tác nhảy vọt cho thú (`vot`). Tất cả đã dùng trong phim đã dựng và soi hình.
