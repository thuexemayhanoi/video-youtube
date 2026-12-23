# Phim dài từ một file kịch bản (`film.txt`)

Một phim 12 phút = một file `films/<phim>/film.txt`. `films/_lib/compile.py` đọc file ấy, tự đạo diễn (chia khung hình, chọn góc máy, phụ đề, nhịp nghỉ) và ghi `film.json`; `films/_lib/film.js` vẽ từ `film.json`.

## Dùng nhanh
```sh
sh cloud/new.sh <phim>                 # tạo thư mục phim
$EDITOR films/<phim>/film.txt
python3 films/_lib/compile.py films/<phim> --fake      # ước thời lượng, bắt lỗi từ lạ
node films/_lib/check.mjs films/<phim>                 # soát từng khung hình: ai khuất, ai ra ngoài hình
cloud/bundle.sh <lô> 0 <phim1> <phim2> …               # mã hoá, đẩy lên nhánh c3-queue → GitHub Actions làm trọn phim
```
Kết quả nằm ở prerelease `c3-<phim>` (mã hoá). Mở bằng `cloud/fetch.sh <phim>`.

## Đầu file
```
title: Dòng 1|Dòng 2      kicker: Cổ tích Việt Nam · Hoạt hình 3D      slug: …      seed: 123
narrator: Thiện Minh      west: 1 (bối cảnh, y phục phương Tây)         spread: 1.35 (giãn chỗ đứng khi có thú lớn)
cast:
id | loại | giọng VieNeu | Tên,tên khác | robe=#hex hat=none o.s=1.2
```
- Loại người: `nam nam2 trai nho phuong nu gai congchua tien hau ba me dighe ong but be begai vua vuahung chua quan quan2 linh tuong nutuong su ni thay giac giacngo`; phương Tây: `tnam tnu tba tong tbe tbegai tvua thau thoangtu tcongchua tphuthuy tlinh`.
- Thú: `thu:` + `trau bo ngua bachma de dem ho cho soi cao lon meo khi chuot tho sutu bao gau ran rong ga gamai chim qua hac daibang vit thiennga cu voi rua ech ca muoi cua oc ngutinh`.
- Tuỳ chọn `o.`: `s` cỡ, `buou` (1 phải, 2 trái, 3 hai bên), `sung` sừng + nanh, `tai` tai to, `feather` mũ lông chim, `wings` cánh tiên, `bush` đuôi sóc, `spike` gai nhím, `wart`. Màu: `robe inner sashCol skin hair height`; thú: `body belly chest cov sec pri tail beak cheek fin shell`.
- Nhân vật đổi hình giữa phim: khai báo hai id cùng tên, cùng giọng, rồi `@ -cu` và `@ moi C`.

- **Giọng đọc không đọc tên MC**: không câu nào nhắc "MC", tên giọng dẫn hay nhãn "Người dẫn chuyện:". Bộ dịch dừng nếu gặp. Xem [AGENTS.md](../AGENTS.md).
- `nguoi: 2`: dùng dàn người mới (dáng, mặt, tóc, trang phục riêng từng vai). 28 vai, 23 bối cảnh, 20 đạo cụ, 14 bản nhạc và 6 tông màu mới: xem [TAISAN-138.md](TAISAN-138.md).
- **Tiếng nói ngoài khung** (sau cửa, trong tủ, vọng từ xa): viết `! cỡ-cảnh người-đang-có-mặt` ngay trước câu của người vắng mặt, ví dụ `! mcu soi` rồi `BA to: Tôi ở trong tủ!`. Không có dòng `!` thì bộ dịch báo lỗi như cũ.
- `thoai: 2`: bật đạo diễn lời thoại cho phim mới (nhịp, độ to, khoảng chờ, cướp lời, đọc nhiều lần rồi chọn). Câu bị cắt ngang kết thúc bằng ` —`; `be` sau tên vai là nói nhỏ; `v.speed= v.tone= v.tag=0` ở dòng cast là chất giọng riêng. Đọc [DIALOGUE.md](DIALOGUE.md) trước khi viết thoại và chạy `films/_lib/dialogue_check.py <phim>`.

## Cảnh
```
== Tên cảnh | bối cảnh | day dawn dusk night storm | vui hai diu buon bian cang sang hung
@ id CHỖ nét-mặt tư-thế >nhìn-ai ->ĐI-TỚI hold=đồ on=thú y=.5 yaw=deg ; id2 …        (@ -id = rời cảnh)
ID nét-mặt tư-thế: lời thoại            N: lời dẫn
fx mua@ai      fx! lunglinh@ai (một lần)      fx - (tắt)      p đồ@x,z*cỡ^cao/xoay      dam 6 vui      ~ 1.5 (nghỉ)
```
- Cảnh đầu là `== @intro | …` (thẻ tên phim).
- Bối cảnh ngoài trời: từ đầu là nền (`lang rung nui ruong song ho bien may thuycung gach cat tuyet`), rồi thêm `cay cay2 hoa tre dua da rao rom hut hut2 nhangoi nhago dinh chua cunglon cong thanh laudai gieng cau cho thuyen sen lua tuyet kho co duong cui co1`. Mới: `cokhong` (cỏ, nấm, hoa khổng lồ), `lasen` (đứng trên lá sen giữa hồ), `boong` (boong thuyền buồm giữa biển).
- Trong nhà: `nha nhagiau cung chuatrong hang phongtay lop bep`.
- Chỗ đứng: `C L1-L4 R1-R4 IL IR OL OR BC BL1-3 BR1-3 FC FL1-2 FR1-2 XC XL XR WC WL WR` hoặc `x,z`.
- Nét mặt: `vui cuoi buon khoc gian so ngac hien ranh to nghi lo ngu doc nghiem thuong gam dau`.
- Đồ vật: xem `PROPS` trong `compile.py`; từ lạ bị báo lỗi ngay.

## Độ dài
Khoảng 1.750–2.000 từ, 105–125 câu, 15–19 cảnh cho 12 phút. `compile.py` tự nới nhịp nghỉ (tối đa 0,72 s) cho đủ 12:03.

## Âm thanh
Giọng VieNeu v3 tốc độ 0,88; `parts.py` tách câu và ghép lại có nhịp nghỉ; `asrqa.py` nghe lại cả phim, câu sai đọc lại. `mix.py`: nhạc nền theo không khí cảnh, tiếng động theo `fx`, tự hạ nhạc dưới lời; bản cuối −14 LUFS.

## Luật
Không commit `film.txt` hay phim dạng đọc được lên repo công khai, chỉ gói mã hoá. Khoá nằm ở secret `CINE3D_RUN_KEY`.

## Trình vẽ trên máy GitHub (đo 23/12/2026)
- Chromium của Playwright mặc định vẽ WebGL bằng SwiftShader: 1.325 ms/khung ở 1600×900 (2 vCPU). Cùng cảnh, lavapipe (Mesa, gói `mesa-vulkan-drivers`): 225–358 ms/khung. Hai ảnh lệch nhau PSNR 48–50 dB, mắt không phân biệt được.
- `cloud/runner.sh` bật lavapipe bằng `LEMO_ANGLE=vulkan`, `VK_ICD_FILENAMES=…/lvp_icd*.json`, `GALLIVM_PERF=no_aos_sampling`, `LP_PERF=no_rast_linear`, đo ba cách chia luồng rồi chọn cách nhanh nhất. Không có lavapipe thì tự về SwiftShader 900p.
- Dòng `đo:` trong `status.txt` ghi tốc độ thật của từng máy.

## Cảnh trong cung
Người đặt trong lòng sập (|x| < 1,2 và −2,1 < z < −0,4) tự ngồi lên mặt sập; muốn đứng thì đặt z ≥ −0,3. Ngoài sân, đừng cho vua `ngoi` giữa người đứng: tay người phía trước che mặt vua.

## Kinh nghiệm lô 30 phim (23/12/2026)
- Độ dài: giọng thật ngắn hơn ước lượng 0–25 giây. Khi `try.sh` báo `nới` trên 0,60 s thì thêm 5–8 câu thoại trước khi render, nếu không phim dễ hụt mốc 12 phút.
- Ảnh bìa: chữ nằm ở 45 % trên của khung. Người đứng cạnh nhân vật rất nhỏ hoặc rất to sẽ bị chữ che mặt; cho người đó `ngoi`, đưa ra mép (|x| ≥ 1,0). Xem ảnh bìa mọi phim trước khi đẩy lô.
- Sửa cảnh bìa sau khi đã render: sửa dòng `@intro` rồi chạy `cloud/intro.sh <phim>` (khoảng 45 giây, chỉ thay 3 giây đầu, giữ nguyên tiếng và phần còn lại). Chỉ làm lại JPG: `cloud/intro.sh <phim> 0`.
- App Claude chỉ gửi được tệp ≤ 400 MiB: `cloud/fit.sh <mp4>` nén lại (khoảng 15 phút trên 2 vCPU). Nên đặt `-crf 21` ngay trong `runner.sh`.
- Quy trình lấy phim: `cloud/wait.sh` → `cloud/take.sh <phim>` → xem `res/<phim>/view.jpg` → `seo/seo.py` → Drive.
- `seo/data.py` (tiêu đề, mô tả từng phim) giữ riêng, không commit.
