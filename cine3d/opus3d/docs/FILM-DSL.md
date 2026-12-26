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
- **Cờ tướng**: `theco.<Mã>:` ở đầu phim, `co <Mã> 0-2` trong cảnh, `! ban banco` quay cận bàn cờ. Bàn cờ tự chạy đúng luật, có tay đặt quân và tiếng gỗ. Vai, bối cảnh, đạo cụ, hiệu ứng: xem [TAISAN-COTUONG.md](TAISAN-COTUONG.md).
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
- Phim thoại v2 (`thoai: 2`): 1.500–1.750 từ, 130–155 câu, 17–21 cảnh cho 12 phút. `cloud/try.sh <phim>` ước độ dài bằng số đo giọng thật (51 phim: ước 12,00–12,08 phút, dựng ra 12,05–12,09). Ước tính cũ của `--fake` cao hơn thật khoảng 15 %, đừng dùng để chốt độ dài.
- Máy dựng đọc chậm `SPEED=.90`, nới nhịp nghỉ tối đa `GAPMAX=1.2` giây. Khi viết, giữ "nới" ≤ 0,8 giây; thiếu thì thêm cảnh, đừng kéo nghỉ.
- Cảnh không lời giúp phim thở: `~4` hoặc `~5` giữa hai dòng `@`, ví dụ `@ x OL ->OR vui` (đi ngang khung), cách 2–4 phút một lần.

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

## Kinh nghiệm lô 51 phim (24/12/2026)
- `fx a` rồi `fx b` ở hai dòng liền nhau: dòng sau thay dòng trước, hiệu ứng đầu dài 0 giây. Muốn cả hai thì viết chung một dòng: `fx lua@.1,1 khoi@.1,1`.
- `cau` là cây cau, `cau2` mới là cây cầu (đi với `song`). `cotrong` không phải nhà; nhà trong Việt Nam là `nha`, `nhagiau`.
- `phoau vuonla gachvang` là bối cảnh phương Tây. `cokhong` phải đi kèm nền (`rung cokhong hoadai`).
- `khoc` cúi mặt, nhân vật đội mũ/khăn sẽ bị che mặt: dùng `buon`.
- Thú to đứng cạnh người (gấu, voi): đặt cách ≥ 3,5 đơn vị (`-2.1,-.7` và `1.5,.3`), nếu không máy quay qua vai chỉ thấy lông.
- Trong nhà nhỏ (`nhanhat nha`), vào cảnh bằng `L3`, đừng dùng `OL` (cảnh toàn sẽ trống).
- Bìa: `?thumb=1&tk=<cỡ chữ>&ty=<mép trên khung>`; `cloud/viet/thumb2.sh` vẽ lại khi chữ che đầu hoặc nhân vật chớp mắt.
- Thú: động tác `vot` (nhảy vọt); `o.nhac=1` đeo nhạc; `o.spike=1` nhím; `o.bush=1` đuôi sóc; `thu:cuu` có `o.long`, `o.long2`.
- Đạo cụ mới: `cuctrang cucdai chumnho giannho khungtrong luoibay rom romvang guongquay quadao chuongvang ongtre densao caythong`. Bối cảnh mới: `hang am` (hang ấm có thóc), `hang am can` (hang ấm, kho cạn).
- Tuyển tập ~60 phút: `h08.py` (danh sách) → `portrait.py` + `cover.py` (bìa) → `bundle_h08.sh` → runner ghép 5 phim, bỏ thẻ "Hết phim" giữa chừng, thêm bìa 4 giây, SRT và chương ghép sẵn, x264 2 lượt vừa 385 MiB (SSIM 0,995 so với bản lẻ).
- Tuyển tập: nhãn trên bìa (`N` trong `cover.py`) phải lấy từ tên phim, đừng đoán theo mã thư mục (`ngoc-kien` là Chàng Ngốc Được Kiện). Bìa nằm cả trong 4 giây đầu video, sai là phải mã hoá lại 45–70 phút. Soi hết 9 bìa trước khi đẩy.
- Hạ đỉnh âm thanh cho tuyển tập dùng `peakfix.sh <mp4> 128k`, nếu để 192k thì tệp vượt 400 MB.

## Chống lặp (gói 173, 26/12/2026) — bắt buộc cho phim mới
Đầu phim: `vung: <vùng>` · `mo: <kiểu mở>` · `the: <thẻ tên>`. Cú máy mở: `! mo:<cú máy> [vai|đạo cụ]`. Màn đen có tiếng: `fx den 3`. Tông: `| nguocsang`, `| hoico`.
`vung:` áp cho cả cảnh ngoài trời lẫn `nha`/`bep`. Danh mục và điểm từng món: `docs/TAISAN-173.md`; 10 kiểu mở: `films/_lib/KIEU-MO.md`; soát lặp: `python3 cloud/chonglap.py <phim…>`.

## Phim cờ tướng (26/12/2026)

- `theco.<tên>: <FEN> | nước 1; nước 2; …` ở phần đầu phim khai báo thế cờ. Máy kiểm từng nước theo luật cờ tướng.
- `co <thế> a[-b] [@bàn] [nhip=giây] [dom] [do=#màu] [den=#màu]`: đặt thế sau nước `a`, rồi tự đi tới nước `b`. `do`, `den` là màu tay áo người đi quân.
- `! ban <bàn> [d= az= el= cot= hang= ha=]`: máy quay nhìn xuống bàn cờ, có thể nhắm vào một ô.
- `== > Tên cảnh | …`: cắt thẳng, không mờ. Các cảnh này không tính là chương.
- `~+x`: giữ nguyên khung hình thêm x giây sau câu thoại.
- `chu <câu chữ>` rồi `! est` và `~6`: thẻ chữ trên nền giấy.
- `dam <số> <nét mặt> kieu=quan|tau|cungnu|be|betau`, hoặc `dan: tau` ở phần đầu phim: chọn kiểu đám đông.
- `moi: <câu chữ>`: dòng nhỏ dưới chữ kết phim, có viền để đọc rõ trên nền sáng.
- `! ins <đạo cụ> ha=.24`: nâng vật lên giữa khung, không bị phụ đề che. `đạo cụ@x,z*cỡ^cao/xoay` nhận cả độ cao âm.
- Bối cảnh `cocho thuyen`: thuyền nan hai người trên hồ, sàn thuyền ở độ cao 0; thêm `sao` để mặt nước đầy sao.
- Đạo cụ mới trong `props8.js`: nén hương, bàn hương, bát hương, bàn thờ, giàn bầu, chõng tre, cành mai, chồng giấy, ngọc bội.
