# Hướng dẫn diễn xuất giọng kinh dị

## Đường cong cảm xúc một Short
kể chuyện (bình) → bí ẩn (chậm dần) → thì thầm (gần tai) → sợ hãi (nhanh, run) → im lặng → sợ hãi chậm lại (hậu quả) → bí ẩn (twist) → thì thầm (hỏi người xem).
Không giữ một cảm xúc quá 2 câu liền; đổi cảm xúc = đổi preset + đổi speed.

## Vị trí trong không gian
- Người kể (ngoài hình): khô, gần, `storyteller` hoặc `inner_voice`, pan giữa.
- Nhân vật trong cảnh: reverb theo phòng (`hsfx` space), pan theo vị trí trên hình.
- Thực thể: không có vị trí rõ — `ghost` (vọng ngược) hoặc pan chạy ngang (`move` trong hsfx cho tiếng thì thầm nền).

## Mẹo nghe được chữ khi xử lý mạnh
- Giữ 12–25 % tín hiệu gốc trong `whisper` khi câu dài.
- Với `ghost`, đặt lời ở khoảng trống của nhạc; QA dialogue ≥ +8 dB so với nền.
- `possessed` chỉ cho câu ≤ 6 từ.

## Model giọng thay thế (đã kiểm tra giấy phép 13/12/2026)
| Model | Giấy phép | Tiếng Việt | Phần cứng | Khi nào dùng |
|---|---|---|---|---|
| VieNeu-TTS v3 Turbo | Apache-2.0 | Bản ngữ, 25 giọng preset | CPU ONNX (RTF ~0,5–1) | Mặc định |
| VoxCPM2 | Apache-2.0 (2B, 48 kHz, voice design) | Có (30 ngôn ngữ) | ~8 GB VRAM; GGUF CPU chậm | Có GPU, cần giọng thiết kế bằng mô tả |
| MOSS-TTS v1.5 / Nano | Apache-2.0 | Có (31 ngôn ngữ) | 8B: GPU; Nano 100M: 4 nhân CPU | Cần đa ngôn ngữ/clone khi không có VieNeu |
Không dùng: 6 giọng VieNeu v2 (CC BY-NC), model có giấy phép không rõ.
