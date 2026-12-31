# Nguồn và quyền

Ghi chép kỹ thuật, không phải ý kiến luật sư. Đọc thẻ giấy phép ngày 31/12/2026.

| Phần | Nguồn, phiên bản ghim | Giấy phép | Bán phim được không |
|---|---|---|---|
| Khuôn mặt | KlingTeam/LivePortrait `82a4fa6`, mã trong `engine/liveportrait/` (kèm LICENSE) | MIT | Được |
| Diễn theo giọng | JoyVASA ONNX `521946d` | MIT | Được |
| Đúng người | OpenCV SFace `3d70824` | Apache-2.0 | Được |
| Cắt nền | BEN2 ONNX `c552aa8` | MIT | Được |
| Tách đầu, áo | MediaPipe Selfie Multiclass `c7b7e9e` | Apache-2.0 | Được |
| Độ sâu | Depth Anything V2 **Small** `4472b73` | Apache-2.0 | Được. Bản Large cấm thương mại, không dùng |
| Giọng Anh-Mỹ | Kokoro-82M ONNX `1939ad2` | Apache-2.0 | Được |
| Thời điểm âm | eSpeak NG qua `espeakng-loader` | GPL-3.0 | Được, chỉ gọi như công cụ, không chép mã |
| Nhịp người thật | `data/human_sway.npz`, trích từ 100STYLE (Ian Mason), đã chỉnh | CC BY 4.0 | Được, **phải ghi công** |
| Kiểm chớp | `qa/flash_check.py`, AustinZ21/cinematic-skills `0e5b3fe` | MIT | Được |
| Chữ | Inter (`assets/Inter.ttf`) | SIL OFL 1.1 | Được |
| Tiếng động, nhạc, hiệu ứng, 2.5D, cửa, đèn | Mã của dự án | Của chủ repo | Được |
| Thư viện chạy | torch BSD, OpenVINO/OpenCV Apache-2.0, NumPy/SciPy BSD, ONNX Runtime MIT, FFmpeg GPL (libx264) | – | Được |

**Không dùng:** InsightFace, Depth Anything Large (cấm thương mại), dữ liệu CMU (cấm phân phối lại dữ liệu chuyển động).

## Chưa rõ, phải chốt trước khi phát hành

1. Ảnh trong `films/DEMO/assets` cắt từ ảnh Muse của `youtube-phimtruong` (US-CH-022, US-CH-027, UK-EN-006). Điều khoản thương mại của Muse chưa ai xác minh, nên DEMO chỉ để thử máy, **không phát hành**.
2. Công cụ sẽ tạo ảnh cho phim HF01: ghi tên, gói dùng và điều khoản thương mại vào cột "Nguồn" của Master Asset Matrix trước khi tạo.
3. Repo chưa có file LICENSE ở gốc.

## Dòng dán vào mô tả video

> Fiction. Pictures and voices made with AI. Voices: Kokoro-82M (Apache-2.0). Motion data: The 100STYLE Dataset, Ian Mason (CC BY 4.0), modified.

Bật nhãn "Altered or synthetic content" của YouTube vì người trong phim trông như thật.
