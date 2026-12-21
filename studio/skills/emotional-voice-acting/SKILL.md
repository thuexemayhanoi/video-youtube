---
name: emotional-voice-acting
description: Diễn xuất giọng nói nhập tâm cho phim kinh dị từ giọng TTS hoặc giọng thu (có đồng ý) - sợ hãi run rẩy, hoảng loạn, thì thầm, nức nở, ma gọi có tiếng vọng ngược, bị nhập hai lớp giọng, gọi từ xa, điện thoại/radio, hang động; kèm bảng thông số tốc độ/ngắt nghỉ cho từng cảm xúc. Chạy CPU bằng numpy + FFmpeg rubberband. Dùng khi giọng đọc phẳng, cần giọng ma, giọng thì thầm, giọng sợ cho video. Emotional voice acting, ghost voice FX, whisper.
---

# Emotional Voice Acting

Hai bước: **(1) yêu cầu TTS đúng nhịp** theo cảm xúc → **(2) xử lý FX** cho cảm xúc đó.

```bash
python scripts/voice_fx.py plan --emotion "thì thầm"     # {"preset":"whisper","speed":0.9,"pause_sentence":0.9,...}
python scripts/voice_fx.py apply line.wav -o line_ma.wav --preset ghost --amount 0.8
python scripts/voice_fx.py chain line.wav -o out.wav --presets whisper,distant
python scripts/voice_fx.py list
```

## Bảng cảm xúc → TTS → FX
| Cảm xúc (`emotion`) | speed VieNeu | Ngắt câu / phẩy (s) | Preset FX | Âm học |
|---|---|---|---|---|
| kể chuyện | 0.90 | 0.8 / 0.3 | storyteller | ấm, reverb phòng nhỏ |
| bí ẩn | 0.85 | 1.1 / 0.4 | storyteller | chậm, nhiều khoảng lặng |
| thì thầm | 0.90 | 0.9 / 0.35 | whisper | bỏ cao độ (STFT, pha ngẫu nhiên), giữ formant |
| sợ hãi | 1.08 | 0.35 / 0.15 | fear | rung 7,5 Hz + hơi thở |
| hoảng loạn | 1.18 | 0.2 / 0.1 | panic | +1 cung, rung mạnh, bão hoà nhẹ |
| nức nở | 0.88 | 1.0 / 0.45 | sob | tremolo 4,5 Hz + nấc |
| ma gọi | 0.80 | 1.4 / 0.6 | ghost | −3 cung + quãng 8 mờ + thì thầm + **tiếng vọng ngược đến trước** + reverb 3,5 s |
| bị nhập | 0.85 | 1.0 / 0.4 | possessed | 2 lớp −5 / −12 cung, méo, lệch stereo |
| gọi từ xa | 0.90 | 1.2 / 0.4 | distant | băng thông hẹp + reverb xa |
| điện thoại | 1.00 | 0.6 / 0.25 | phone | 320–3300 Hz, méo, xì |

`--amount` 0,5–0,9 điều chỉnh độ mạnh. Kiểm chứng: thì thầm giảm độ tuần hoàn cao độ 0,56 → 0,27 (đo tự tương quan) trên câu thử.

## Diễn xuất bằng chữ (trước khi đưa vào TTS)
- Thêm ngắt `...` trước từ quan trọng; lặp tên gọi ("Ngân ơi... Ngân ơi...").
- Câu sợ ngắn, cụt; câu kể dài vừa; câu ma gọi chỉ vài từ, kéo dài bằng speed 0,8.
- Hơi thở `(thở)` giữa hai câu sợ (horror_narrate chèn hơi thở tổng hợp).
Chi tiết + mẫu: `references/acting-guide.md`.

## Đạo đức & giấy phép (bắt buộc)
- Nhân bản giọng chỉ khi có **văn bản đồng ý** của chủ giọng; không nhân bản người nổi tiếng, người đã mất có thật, người thân của người khác.
- Giọng model: chỉ preset VieNeu v3 (Apache-2.0). VoxCPM2 (Apache-2.0, 2B) và MOSS-TTS (Apache-2.0) là lựa chọn khi có GPU – xem `references/acting-guide.md`.
- Mọi giọng AI phát hành phải công bố là AI.

## QA
Nghe 3 điểm mỗi câu; tự động: peak −1 dBFS, không clip, thời lượng thật ghi vào `lines_out.json`; giọng ma/bị nhập vẫn phải nghe được chữ (thử nghe ở âm lượng thấp trên điện thoại).
