# Báo cáo kiểm thử Cine3D / Opus3D — 2026-12-11

Phim thử: **Cây Khế**, 36 s, 7 shot, 1920×1080 @ 24 fps (864 khung/phong cách), giọng Việt 3 vai, nhạc ACE-Step + nhấn nhá đồng bộ hình, 14 loại tiếng động.
Máy: cloud 2 vCPU Xeon 2.1 GHz, 7.8 GB RAM, **không GPU** (WebGL phần mềm SwiftShader/llvmpipe). Render bằng 2 tác nhân song song (`render_queue.mjs`, mỗi tác nhân 1 worker).

## Kết quả QA (tất cả PASS)
| Phong cách | Khung | Loudness | True peak | Đoạn đen | MP4 1080p | s/khung (1 tác nhân) | Thời gian thực / 1 s phim (2 tác nhân) |
|---|---|---|---|---|---|---|---|
| Stylized 3D Cinematic | 864/864 | −14.2 LUFS | −1.4 dBFS | 0 | 18 MB | 2.91 | ~35 s |
| Cinematic Low-poly 3D | 864/864 | −14.1 | −1.5 | 0 | 18 MB | 2.10 | ~25 s |
| Cel-shaded 3D | 864/864 | −14.2 | −1.5 | 0 | 22 MB | 2.09 | ~25 s |
| Claymation 3D | 864/864 | −14.1 | −1.5 | 0 | 27 MB | 3.59 | ~43 s |
| Photorealistic CGI | 864/864 | −14.2 | −1.5 | 0 | 33 MB | 3.36 | ~40 s |

- Kiểm lời trên bản cuối (Whisper small, tiếng Việt): cả 5 câu nhận ra đúng nội dung, sai chỉ ở mức dấu thanh (giới hạn của Whisper-small) → nhạc không lấn giọng.
- Giọng: VieNeu-TTS QA PASS, CER trung bình 0.048, −16.1 LUFS stem; tổng hợp 23.4 s audio trong 32 s (RTF 0.77, int8, CPU).
- Số s/khung gồm ~10 s khởi động trình duyệt mỗi job và tranh CPU với việc khác chạy cùng lúc (mix, Blender) → con số thật hơi tốt hơn.

## Tài nguyên & chi phí
| Mục | Số đo |
|---|---|
| Chi phí API | **0 đ** — không gọi API trả phí nào (giọng, nhạc, hình, tiếng động đều cục bộ hoặc đã có sẵn) |
| CPU | 2 tác nhân dùng ~100% 2 vCPU; tốc độ tỉ lệ gần tuyến tính theo số lõi (job độc lập) |
| RAM | ~1.0–1.1 GB/tác nhân (Chromium ~550 MB + x264 ~500 MB); 2 tác nhân ≈ 2.1 GB |
| GPU | không có; WebGL chạy phần mềm. Máy có GPU: `LEMO_ANGLE=default` (ước tính nhanh hơn nhiều lần — **chưa đo**) |
| Âm thanh | `mix.py` 30–40 s cho 36 s phim (gồm phần tổng hợp đàn tranh numba) |
| Blender 5.3.1 Cycles CPU | 55 s/ảnh 1280×720 32 spp (cảnh biển); 102 s 960×540 24 spp (cảnh làng, có tranh CPU); EEVEE/Workbench qua llvmpipe ~100 s/khung → chỉ dùng Cycles cho poster/thumbnail/1–2 shot chèn |
| three.js không hậu kỳ / có DOF+bloom / thêm AO (benchmark 400 khối) | 0.46 / 1.9 / 2.7 s/khung (2 worker) |

## Đánh giá chất lượng hình (thẳng thắn)
- **Mạnh**: một cảnh → 5 phong cách nhất quán; dàn cảnh rõ (≥ 4 kiểu máy: cẩu, đẩy, góc thấp ngược nắng, kéo nét, qua vai, bay song song); biểu cảm + khẩu hình theo giọng;
  phụ đề/tựa tiếng Việt đúng dấu; nhạc và tiếng động khớp hình; low-poly và cel đạt độ hoàn thiện tốt nhất.
- **Yếu**: nhân vật dựng từ khối cơ bản → dáng "búp bê"; chim thần đọc ra là chim nhưng thân còn tròn; tán cây là cụm khối; photoreal là **môi trường** chân thực
  (bầu trời/biển/texture), nhân vật vẫn cách điệu; không có vải/tóc mô phỏng; chuyển động là keyframe thủ tục (không mocap).
- Cải thiện tiếp: tạo hình nhân vật bằng Blender (bpy) rồi xuất GLB vào kit; thêm texture lá cây CC0; tinh chỉnh chim.

## Khả năng sản xuất phim 10–15 phút
| Cấu hình | 10 phút (14.400 khung) | 15 phút (21.600 khung) |
|---|---|---|
| Máy này, 2 tác nhân — low-poly / cel | ~4.2 giờ | ~6.3 giờ |
| Máy này, 2 tác nhân — stylized | ~5.8 giờ | ~8.7 giờ |
| Máy này, 2 tác nhân — photoreal / clay | ~6.7–7.2 giờ | ~10–11 giờ |
| Máy 8 vCPU, 8 tác nhân (ước tính tuyến tính) | ~1.1–1.8 giờ | ~1.6–2.7 giờ |
| GitHub Actions, 20 runner × 4 vCPU (ước tính, **chưa chạy thử**) | ~20–35 phút + cài đặt | ~25–45 phút + cài đặt |

Kết luận: **khả thi** — phim 10–15 phút render qua đêm trên máy 2 vCPU, hoặc vài chục phút khi chia shot cho nhiều máy/runner. Phần tốn công nhất không
phải render mà là **viết `scene.js`** (dàn cảnh, máy quay) cho 60–120 shot; bộ kit giảm việc này nhờ nhân vật/động tác/bối cảnh dùng lại.
Khuyến nghị quy trình phim dài: duyệt bản `q=draft` 960×540 toàn phim (nhanh ~4×) → sửa → render final song song → `finish.sh` từng phong cách.

## Sản phẩm
Drive: `Video YouTube - Thành phẩm/Cine3D – test 5 phong cách 3D (Cây Khế)` (bản 720p ≤ 7 MB do giới hạn connector, thumbnail Cycles, nguồn phim .zip).
MP4 1080p đã gửi qua app.
