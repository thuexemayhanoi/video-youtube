# Biên tập kịch bản phim dài (KA01–KA30)

Mục tiêu: `kichban/KAxx.json` là bản cuối, đọc lên thành phim 8–10 phút người xem muốn xem hết. Bản đang có trong file chỉ là nháp máy: cứ viết lại thẳng tay, giữ đúng định dạng JSON.

## Nguồn vào
- `hoso/KAxx.md`: hồ sơ dữ kiện có nguồn. Nhiều nguồn là blog: những mốc cốt lõi (ngày, tên, con số, kết luận pháp lý, trạng thái mới nhất) phải tra lại bằng WebSearch/đọc trang uy tín (Wikipedia có dẫn nguồn, báo lớn, cơ quan chính thức). Sai thì sửa cả trong lời đọc.
- `../asset-bible-320/ASSET_VIDEO_MAPPING.json` → `KAxx.theo_hang_muc`: chỉ được dùng mã trong đó. Tên/mô tả mã: `../asset-bible-320/ASSET_BIBLE_320.json`. Ảnh: `cine3d/kinhdi/previews/<ID>.jpg`.

## Lời đọc
- 1.600–1.850 từ (tách theo khoảng trắng), 7–8 chương, 60–76 nhịp, mỗi nhịp 15–32 từ và là một ý trọn vẹn.
- Giọng người kể chuyện: cụ thể, có nhịp, có móc nối sang chương sau. Mở đầu bằng khoảnh khắc lạ nhất của vụ án, đủ để giữ người xem 20 giây đầu.
- Không nói về quá trình tra cứu ("tôi không tìm được nguồn", "theo một blog", "các nguồn tôi đọc"). Chi tiết không chắc thì bỏ, hoặc nói gọn "chưa được xác nhận". Mâu thuẫn thật sự quan trọng thì kể như một phần của bí ẩn.
- Tránh các lối viết máy: "không chỉ… mà còn", câu hỏi tu từ dồn dập, "một con số khô khan", kết chương nào cũng bằng câu triết lý.
- Không kết tội người chưa bị tòa kết án; ai trắng án thì nói rõ. Người còn sống hoặc gia đình nạn nhân: chỉ nêu điều đã công khai và cần thiết. Không tả thương tích, thi thể, cách gây án; không bịa lời thoại hay suy nghĩ của người thật.
- Chữ để máy đọc: không ngoặc, không gạch ngang dài, không ký hiệu, giờ viết "21 giờ 30", số thập phân tránh, đơn vị viết đủ chữ.
- `phien_am`: mọi tên nước ngoài có trong lời đọc → âm tiết Việt dễ đọc, sát cách gọi quen thuộc ("Dyatlov": "đi át lốp"). Key phải khớp đúng chữ trong lời đọc; tên dài đặt cả cụm.

## Hình (`v`)
- `{"a":["ID"]}` hoặc 2 mã khi nhịp trên 22 từ. Hình phải đúng với điều đang nói. Đổi hình liên tục: một mã tối đa 4 lần cả phim (mỗi mã có 1–3 góc máy), không lặp ở nhịp liền nhau. Không dùng FX003, FX017.
- 14–18 nhịp dùng thẻ thay cho mã 3D, không quá 2 thẻ liền nhau, ít nhất 2 `map`, 2 `timeline`, 2 `list`:
  - `{"card":"fact","big":"≤14 ký tự","small":"≤60 ký tự"}`
  - `{"card":"name","big":"tên người/nơi","small":"vai trò ≤60 ký tự"}`
  - `{"card":"quote","text":"trích dẫn có thật ≤160 ký tự","by":"ai/nguồn"}`
  - `{"card":"timeline","items":[["mốc ngắn","sự kiện ≤42 ký tự"], 3–5 mục]}`
  - `{"card":"list","title":"…","items":["≤48 ký tự", 3–5 mục]}`
  - `{"card":"map","title":"…","points":[["tên",vĩ độ,kinh độ], 1–5 điểm]}` (toạ độ phải đúng)
  Mục trong thẻ phải khớp lời đọc của chính nhịp đó.

## Trường khác
`ten_phim` (tên phim ngắn hiện trên hình), `chuong[].ten` ≤40 ký tự, `chuong[].nhac` một mã NH, `chuong[].am` tối đa 2 mã AT hợp cảnh, `seo` (tieu_de ≤70 ký tự; mo_ta 900–1.500 ký tự, tự nhiên, từ khoá chính trong 2 câu đầu; tu_khoa 15–20; hashtag 6–10 viết liền có #; tu_khoa_chinh; slug), `thumb` (asset nền BC/DC/PT; chu_lon 2–4 từ IN HOA ≤18 ký tự gợi tò mò; chu_nho ≤28 ký tự), `nguon` 5–9 nguồn thật đã dùng, `ten` ngắn gọn vì sẽ hiện ở cuối phim.

## Xong một phim
`python3 check.py KAxx` phải 0 LỖI và gần như không còn "chú ý"; đọc lại một lượt từ đầu; rồi `touch kichban/KAxx.ok` (trình dựng chờ file này để lấy phim vào hàng). Đẩy từng phim ngay khi xong, đừng gom.

Không commit, không sửa file ngoài `kichban/` của phim được giao, không chạy render/TTS (máy đang bận dựng phim), không gọi API trả phí.
