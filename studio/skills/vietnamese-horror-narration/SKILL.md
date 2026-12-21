---
name: vietnamese-horror-narration
description: Kể chuyện ma, truyện kinh dị, chuyện bí ẩn bằng giọng tiếng Việt AI offline (VieNeu-TTS v3, Apache-2.0, CPU) có cảm xúc - ngắt nghỉ hồi hộp, thì thầm, giọng ma gọi, hơi thở, giọng Bắc/Trung/Nam, xuất WAV từng câu kèm thời lượng thật để dựng phim. Dùng khi cần giọng đọc truyện ma tiếng Việt, lồng tiếng phim kinh dị, voice-over truyện đêm khuya. Vietnamese horror narration, ghost story voice-over.
---

# Vietnamese Horror Narration

Dựa trên skill **`vieneu-tts`** (đã có sẵn, không cài trùng) + **`emotional-voice-acting`**.

```bash
python scripts/horror_narrate.py lines.json -o voice/ [--seed 7]
```
`lines.json`: `[{"id","text","voice","emotion","fx_amount"?,"speed"?,"fx"?}]` → `voice/<id>.wav` (đã FX, 48 kHz stereo), `<id>_dry.wav`, `lines_out.json` (thời lượng đo từ file). Đã chạy thật: 8 câu, 63 s audio trong 49 s trên CPU 2 nhân.

## Đánh dấu trong lời
`...` nghỉ 0,7 s · `—` nghỉ 0,35 s · `[pause=1.5]` nghỉ chính xác · `(thở)` chèn hơi thở tổng hợp (không đọc). Câu được tách tại các dấu này và sinh riêng từng đoạn → ngắt nghỉ chính xác, không phụ thuộc mô hình.

## Chọn giọng (preset VieNeu v3)
| Vai | Giọng gợi ý | Ghi chú |
|---|---|---|
| Người kể nữ miền Bắc | Ngọc Linh, Quỳnh Anh | phong cách kể chuyện / đọc truyện |
| Người kể nam miền Bắc | Thiện Minh, Thanh Bình | trầm, chậm |
| Miền Nam | Thục Đoan, Mỹ Duyên, Thái Sơn, Đức Trí | truyện miền Tây, sông nước |
| Miền Trung | Ngọc Trân, Quang Sơn | truyện Huế, miền núi |
| Bà/ma gọi | Đoan Trang + `ma gọi` | FX ghost −3 cung |
Danh sách đầy đủ: `$VIENEU_PY <vieneu-tts>/scripts/vieneu_tts.py voices`. **Cấm** 6 giọng v2 (CC BY-NC).

## Văn phong kể chuyện ma (chi tiết: `references/narration-style.md`)
Ngôi thứ nhất, thì quá khứ gần; câu ngắn; chi tiết giác quan Việt (mùi nhang, tiếng dép lê, đèn dầu, gà gáy); từ chỉ thời gian âm lịch (rằm tháng Bảy, giờ Tý); kết bằng câu hỏi ngôi thứ hai.

## Phát âm
Thêm từ khó vào lexicon của vieneu-tts (`references/horror_lexicon.json` – từ Hán Việt, địa danh, số giờ âm lịch). Viết số bằng chữ ("ba năm", "mười hai giờ đêm").

## QA
`lines_out.json` có thời lượng thật → đặt cue; nghe lại câu có tên riêng; tốc độ 2–3 âm tiết/s (kiểm bằng `horror-screenwriter/scripts/pacing_check.py`); dấu hiệu lỗi: từ bị nuốt, đọc sai thanh – sửa chữ hoặc lexicon rồi chạy lại (chỉ câu sửa bị sinh lại khi dùng cùng id).
Muốn kiểm tra chữ tự động: cài `vieneu-tts --with-asr` (whisper, ~1,6 GB) và chạy `vieneu_tts.py script ... --asr`.
