# CHECKPOINT — 2026-12-10

## QA test 60 s: "Vì sao bầu trời có màu xanh?" — trạng thái: QA_PASS (kỹ thuật) / OWNER_REVIEW (quyền giọng đọc)
| Hạng mục | Kết quả |
|---|---|
| Thời lượng | 59.5 s (16:9 1920×1080 và 9:16 1080×1920) |
| Codec | H.264 + AAC 48 kHz, ~5.5–5.8 MB |
| Loudness | −14.1 LUFS integrated, −1.5 dBFS peak |
| Phụ đề | 39 cue, burn-in DejaVu Sans Bold, khớp giọng (atempo 1.1) |
| Drive | Folder "QA-TEST whiteboard 60s - Vì sao bầu trời xanh" (id 1IPgUSA3Ba0D5y_Qtm9naH_iIUeCquPRk): 2 MP4 + SRT + contact sheet |

SHA256: 16:9 `f7bafa73…4610` · 9:16 `6e9a5996…5565` · SRT `1c5219e6…49d6` · contact `434a6e5a…2a73`

## Lỗi đã biết (phải sửa trước khi sản xuất hàng loạt)
1. Phụ đề đè lên tranh (16:9 cảnh 2–3; 9:16 nằm giữa khung do PlayResY 288). → Chừa **dải phụ đề cố định** trong layout, set PlayResX/Y = kích thước video.
2. Giọng test lấy từ edge-tts (GitHub Actions) — `commercial_ok=False`. Cần giọng Việt được duyệt quyền.
3. Line-art vẽ bằng code còn đơn giản; chưa có image generator.
4. `parse_srt.py` của skill chia cảnh theo số cue (cắt giữa câu, để lại cảnh mồ côi 1.2 s) → dùng `make_annotations.py`.
5. Whisper ASR chưa chạy để đối chiếu sync.
6. FFmpeg 6.1 trong container (Lemo khuyến nghị 7+).
7. Không xoá được nhánh `renders/*` từ container (proxy 403) → workflow tự prune giữ 5 nhánh mới nhất.

## Tốc độ render
~1–2 phút/cảnh (1920 px, 30 fps, 4 CPU). Video 60 s ≈ 5–15 phút tuỳ song song.

## BLOCKED_OWNER_DECISION
- Chọn nguồn giọng Việt thương mại: (a) edge-tts trong Actions (rủi ro quyền), (b) Google Cloud TTS (trả phí), (c) WAV thu âm/được cấp phép.
- Cho phép render whiteboard trên GitHub Actions (handoff mặc định: không).
- Cân nhắc đặt repo `video-youtube` ở chế độ private.

## Lô tiếp theo
Sửa dải phụ đề → workflow "whiteboard" trong ytstudio (Claude API viết kịch bản + scene plan + annotation) → render thử 1 video trên Actions khi được duyệt.
