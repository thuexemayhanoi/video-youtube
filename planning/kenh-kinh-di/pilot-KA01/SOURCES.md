# Nguồn: Pilot KA01 · Đèo Dyatlov

Mọi hình ảnh trong pilot đều là tái dựng minh họa: 3D procedural và đồ họa vẽ bằng code. Pilot không dùng ảnh tư liệu, ảnh thi thể hay hiện trường thật.

## Dữ kiện trong lời dẫn

| Câu trong lời dẫn | Nguồn |
|---|---|
| Đêm 1/2/1959, sườn Kholat Syakhl, Bắc Ural; nhóm 9 người do Igor Dyatlov dẫn đầu, sinh viên và cựu sinh viên Học viện Bách khoa Ural; lều cách bìa rừng hơn 1 km | Tổng hợp: [Dyatlov Pass incident, Wikipedia](https://en.wikipedia.org/wiki/Dyatlov_Pass_incident). Các bài chính dưới đây trích lại cùng dữ kiện |
| Lều bị rạch từ bên trong; giày và đồ đạc còn lại; dấu chân xuống dốc, nhiều người chỉ đi tất; lửa trại ở bìa rừng tuyết tùng | Như trên. Đây là mô tả của hồ sơ điều tra năm 1959 |
| Năm 2020 Viện Kiểm sát Nga kết luận nguyên nhân là tuyết lở | [TASS, 11/07/2020](https://tass.com/emergencies/1177345); [RFE/RL](https://www.rferl.org/a/russian-officials-reportedly-close-investigation-into-mysterious-1959-hiking-disaster-dyatlov/30722068.html) |
| Năm 2021 một nghiên cứu cho thấy khối tuyết lở dạng tấm nhỏ có thể giải thích sự việc | Gaume, J. & Puzrin, A. M. (2021). *Mechanisms of slab avalanche release and impact in the Dyatlov Pass incident in 1959*. Communications Earth & Environment 2, 10. [doi:10.1038/s43247-020-00081-8](https://doi.org/10.1038/s43247-020-00081-8). Hai tác giả nói đây là giả thuyết khả dĩ, chưa phải chứng minh ([EPFL](https://www.eurekalert.org/news-releases/947564)) |
| "Vẫn còn được tranh luận" | Quỹ tưởng niệm nhóm Dyatlov phản đối kết luận năm 2020 ([TASS](https://tass.com/emergencies/1177345)) |

## Đồ họa dùng trong pilot (nguồn in trên hình ở dải dưới)

| Shot | Đồ họa | Nguồn và giấy phép |
|---|---|---|
| S02 | DH001 bản đồ định vị | Đường bờ biển [Natural Earth](https://www.naturalearthdata.com/) 1:110m/1:50m (phạm vi công cộng); vẽ bằng `cine3d/kinhdi/graphics/make_dh.py` (MIT, mã dự án) |
| S08a | DH005 bản đồ địa hình | Địa hình cách điệu procedural, **không theo tỷ lệ, không phải dữ liệu độ cao thật**. "Đỉnh 1079" là cách gọi theo bản đồ Liên Xô (độ cao 1079). Mã dự án (MIT) |
| S09 | Thẻ tiêu đề | Chữ DejaVu (giấy phép Bitstream Vera/DejaVu, tự do) |

## Âm thanh

- Giọng đọc: VieNeu-TTS v3 Turbo (Apache-2.0), giọng preset "Thiện Minh", sinh offline. Có nhãn AI trong `voice_out/timeline.json`.
- Nhạc: NH005, NH001. SFX: AT001, AT002, AT003, AT010, AT011, AT027. Tất cả tự tổng hợp procedural trong `cine3d/kinhdi/audio/` (MIT). Xem `LICENSES.md` của Asset Bible.

## Tài sản 3D

BC005, BC006, HC001, HC005, DC015, FX001, FX005: procedural three.js (MIT, mã dự án). Engine Cine3D / Lemo-Opuscar v2.0.0 (`439b98af`).
