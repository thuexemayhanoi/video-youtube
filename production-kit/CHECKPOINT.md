# CHECKPOINT — 2026-12-10 (lô 2: Audio stack đầy đủ + test 60 s v2)

## Test 60 s v2: "Vì sao bầu trời có màu xanh?" — QA_PASS
Pipeline: VieNeu-TTS (giọng Ngọc Linh) + nhạc ACE-Step 1.5 + Foley procedural + phụ đề Whisper medium + FFmpeg 9; hình whiteboard từ v1.

| Hạng mục | Kết quả |
|---|---|
| Thời lượng | 59.5 s — 16:9 1920×1080 và 9:16 1080×1920, 30 fps |
| Codec | H.264 crf 20 + AAC 192k, 4.7 MB / 5.2 MB |
| Loudness | −14.0 LUFS integrated, peak −2.5 dBFS |
| Giọng | VieNeu QA PASS: 55.58 s, CER 0.098, RTF 0.69 (int8), 66 s chạy |
| Nhạc | ACE-Step 62 s, 48 kHz stereo, −18.1 LUFS gốc; 332 s chạy, đỉnh RAM ~13.9 GB |
| Phụ đề | WER so với kịch bản 0.057; 26 cue (16:9) / 37 cue (9:16); nằm trọn trong dải, không chồng dòng |
| Drive | Folder "TEST60 v2 - Vì sao bầu trời xanh (VieNeu + ACE-Step + Whisper)" id `1ad8-UZsVETZWKHKTG60_SE1f46072hj_`: 2 MP4 + SRT + contact sheet |

SHA256: 16:9 `05348d2b…2c5` · 9:16 `4ed51f7c…f306` · SRT `62942193…4f90` · contact `982dbf84…26f`
File cấu hình/QA: `qa/test60-v2/`.

## Kiểm thử từng module (thực tế, CPU 4 vCPU)
| Module | Kết quả |
|---|---|
| VieNeu-TTS 3.8.7 | `vtts doctor` OK (int8 VNNI); synth 13 câu PASS |
| Kokoro 0.6.1 (EN) | 2 câu 4.8 s + 5.3 s trong 6.7 s; Whisper đọc lại khớp |
| Chatterbox 0.1.7 (EN) | 2 câu biểu cảm, RTF 12.4–24.9; Whisper đọc lại khớp |
| ACE-Step 1.5 turbo | 62 s nhạc không lời có cấu trúc (spectrogram OK) qua `tools/acestep_cpu.py` |
| Whisper medium | phụ đề tự động WER 0.057 |
| FFmpeg 9.0.2 | libass, x264, loudnorm, sidechaincompress OK |
| edge-tts vi-VN | 3.24 s mp3 qua proxy |
| Lemo-Opuscar | `setup.sh deps`: core ✓ voice ✓ music ✓; 99 style + `_template`; git status sạch |

## Quyết định của chủ sở hữu (đã ghi nhận)
- edge-tts và các công cụ đã dùng trước đây: Tổng Thống xác nhận được phép dùng thương mại (2026-12-10).
- Môi trường này được dùng API online (edge-tts…). **Không** bao gồm API trả phí mới.

## Lỗi đã sửa trong lô này
- Phụ đề đè tranh / bị đẩy lên → dải phụ đề cố định + chặn chồng thời gian cue trong `autosub.py`.
- Viền màu khác giấy → pad `#F3EEE0`.
- ACE-Step OOM (exit 137) khi decode VAE → `acestep_cpu.py` giải phóng DiT + text encoder trước decode.
- Chatterbox lỗi watermarker → `setuptools<81`.
- FFmpeg 6.1 → FFmpeg 9.0.2 riêng (`$FFMPEG9`), không đụng bản hệ thống.

## Còn thiếu / giới hạn
1. Chưa có image generator → line-art whiteboard vẫn vẽ bằng code.
2. Chatterbox chậm trên CPU và không có tiếng Việt; chỉ dùng cho câu ngắn tiếng Anh.
3. ACE-Step cần ~14 GB RAM (máy có 15 GiB) và ~5,5 phút/60 s nhạc; bundle ~10 GB vì phải có LM 1.7B để qua bước kiểm tra model.
4. Lemo `setup.sh` vẫn cảnh báo "ffmpeg7+" vì PATH hệ thống là 6.1 (dùng `$FFMPEG9` thay thế).
5. Container tạm thời: mỗi phiên mới phải chạy `install.sh` (~20 GB tải về).
6. Không xoá được nhánh `renders/*` từ container (proxy 403) → workflow tự prune.

## BLOCKED_OWNER_DECISION
- Cho phép render whiteboard trên GitHub Actions (handoff mặc định: không).
- Cân nhắc đặt repo `video-youtube` ở chế độ private.

## Lô tiếp theo
Đưa quy trình v2 (VieNeu + ACE-Step/Lemo sampler + autosub + dải phụ đề) vào workflow "whiteboard" của ytstudio → chọn video thật đầu tiên cho kênh.

---
### Lô 1 (lưu vết): test 60 s v1 — edge-tts + nhạc procedural, Drive id `1IPgUSA3Ba0D5y_Qtm9naH_iIUeCquPRk`
Lỗi v1 (đã xử lý ở lô 2): phụ đề đè tranh, chưa đối chiếu Whisper, FFmpeg 6.1, parse_srt chia cảnh giữa câu (→ `make_annotations.py`).
