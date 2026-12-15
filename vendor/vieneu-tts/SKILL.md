---
name: vieneu-tts
description: Lồng tiếng tiếng Việt offline trên CPU bằng VieNeu-TTS v3 Turbo (Apache-2.0, không API trả phí) cho mọi dự án làm phim/video. Dùng khi cần giọng đọc, voice-over, thuyết minh, đọc kịch bản dài, nhân bản giọng, phụ đề khớp giọng, hoặc audio cho Remotion, Lemo-Opuscar, FFmpeg.
---

# vieneu-tts: giọng đọc tiếng Việt offline cho sản xuất phim

Một lệnh biến kịch bản dài thành `narration.wav` + `narration.mp3` đã chuẩn loudness, phụ đề SRT/VTT, `timeline.json` (giây + frame) và báo cáo QA. Chạy hoàn toàn trên CPU qua ONNX Runtime, không torch, không gọi mạng sau khi cài.

Script: `scripts/vieneu_tts.py` (gọi bằng Python trong venv của skill). Log ra stderr; dòng JSON kết quả cuối cùng ra stdout. Mã thoát: 0 đạt (có thể kèm cảnh báo), 2 còn lỗi QA, 1 lỗi chạy.

## 1. Cài một lần

```bash
sh <skill>/scripts/install.sh               # venv ~/.vieneu-tts, phụ thuộc khóa hash, model khóa commit (~770 MB)
sh <skill>/scripts/install.sh --with-asr    # thêm QA nhận dạng giọng (whisper large-v3-turbo, ~1,6 GB; --asr-model small: ~0,5 GB, kém chính xác)
PY=~/.vieneu-tts/venv/bin/python            # Windows: ~/.vieneu-tts/venv/Scripts/python.exe
$PY <skill>/scripts/vieneu_tts.py doctor --smoke --verify
```

Cần sẵn FFmpeg + ffprobe và Python 3.10–3.13; không tự cài phần mềm hệ thống. `VIENEU_TTS_HOME` đổi thư mục cài.

## 2. Đọc kịch bản dài

```bash
$PY vieneu_tts.py voices                                    # 25 giọng: tên, giới tính, miền, phong cách
$PY vieneu_tts.py script kichban.txt -o voice_out --voice "Hải Đăng" --asr
$PY vieneu_tts.py say "Một câu ngắn." -o cau.mp3 --voice "Ngọc Huyền"
```

Định dạng kịch bản (`.txt`/`.md`; `.srt` cũng nhận, mỗi cue một đoạn):

```
// ghi chú, không đọc
# Cảnh 1: Mở đầu            ← sang cảnh mới (nghỉ 1,1 s, ghi vào timeline.scenes)
[voice=Hải Đăng]            ← giọng mặc định từ đây
Câu thứ nhất. Câu thứ hai.  ← dòng liền nhau = một đoạn văn; dòng trống = hết đoạn (nghỉ 0,65 s)
[pause=1.5]                 ← nghỉ đúng 1,5 s (đứng riêng hoặc chèn giữa câu)
@Ngọc Huyền: Lời thoại.     ← đổi giọng cho riêng đoạn này
Chúc vui [cười].            ← nhãn cảm xúc thử nghiệm: [cười] [thở dài] [hắng giọng]
```

Tùy chọn hay dùng: `--precision auto|int8|fp32` (auto = int8 khi CPU có VNNI, nhanh hơn ~1,7 lần), `--speed 0.9` (giữ cao độ), `--lufs -16`, `--stereo`, `--bit-depth 24`, `--fps 30`, `--formats wav,mp3`, `--seed`, `--retries 2`, `--lexicon du_an.json`, `--remotion-public <public/>`.

Chạy lại cùng lệnh sau khi sửa vài câu: chỉ đoạn thay đổi được sinh lại (cache theo chữ + giọng + thông số + commit model). Cùng seed cho ra cùng audio.

## 3. Pipeline làm gì

1. **Chuẩn hóa phát âm** trước bộ chuẩn hóa của VieNeu: lexicon (`references/lexicon.default.json` + file dự án) xử lý `200k/ngày` → "hai trăm nghìn một ngày", `4-5tr` → "bốn đến năm triệu", `1,2tr` → "một triệu hai", `Q.`/`P.`/`TP.`, `CCCD`, `VNĐ`, `$`, `km/h`, tên miền `.com`, và `AI`/`SEO`/`FFmpeg`… Từ khóa viết HOA khớp đúng hoa/thường ("AI" không đè chữ "ai"). Số điện thoại (`0912.345.678`, `+84…`, `1900…`) luôn đọc từng chữ số theo nhóm. Phụ đề giữ chữ gốc.
2. **Chia đoạn**: theo cảnh → đoạn văn → câu (không cắt ở `TP.`, số thập phân); câu ngắn được gộp, câu dài cắt ở dấu phẩy.
3. **Sinh từng đoạn** (seed cố định), cắt lặng hai đầu, fade 8 ms, chèn khoảng nghỉ theo loại ranh giới.
4. **QA từng đoạn, tự sinh lại khi lỗi**: tốc độ âm tiết/giây, khoảng lặng bất thường, clip, âm lượng, CER so với kịch bản khi có `--asr` (lời nhận dạng đi qua cùng lexicon để "Remotion"/"150.000" không bị tính sai), độ giống giọng mẫu khi nhân bản.
5. **Master**: nén nhẹ + limiter rồi loudnorm **linear** (không bơm âm lượng) → −16 LUFS / ≤ −1,5 dBTP; xuất WAV 48 kHz + MP3; nhãn AI trong metadata.
6. **QA toàn file**: sample rate, thời lượng khớp timeline (±1 frame), loudness, true peak, nhãn AI, MP3 khớp WAV, phụ đề không chồng nhau, tốc độ đọc phụ đề.

Đọc `qa_report.md` trước khi giao: **fail** = phải sửa; **warn** = nghe lại đoạn được nêu. "Từ máy đọc kiểu tiếng Anh" là gợi ý thêm vào lexicon. CER cảnh báo thường do tên riêng, thương hiệu, thanh điệu: nghe rồi quyết.

## 4. Tích hợp

- **Remotion**: `--remotion-public my-video/public` chép vào `public/voice/`; mẫu `templates/remotion/` dùng `timeline.json` cho `durationInFrames`, `<Sequence>` từng cảnh và phụ đề.
- **Lemo-Opuscar**: `vieneu_tts.py lines lines.json <film>/voices` cùng giao diện `tts.py` của Lemo (`<id>.wav` + `dur.json`); đặt câu vào `mix.py` bằng `templates/lemo/place_lines.py`; master bằng `mux.sh` của Lemo như cũ.
- **FFmpeg**: `vieneu_tts.py mix --narration … [--music …] [--video …] --out phim.mp4` → tự hạ nhạc khi có giọng, master −14 LUFS.

Chi tiết và lệnh FFmpeg thuần: `references/integration.md`.

## 5. Nhân bản giọng

`--ref-audio mau.wav --i-have-consent`: mẫu 3–8 giây, sạch, không nhạc nền. Chạy trên CPU, không cần torch. Chỉ nhân bản giọng của chính mình hoặc người đã đồng ý bằng văn bản; thiếu cờ thì skill từ chối. QA đo độ giống giọng mẫu (cảnh báo dưới 0,75).

## 6. Quy tắc bắt buộc

- Chỉ `mode="v3turbo"`. Không dùng 6 giọng v2 (`Binh, Tuyen, Vinh, Doan, Ly, Ngoc` trong `voices.json`): giấy phép CC BY-NC, cấm thương mại.
- Không gọi `save_voices()` / `add_voice(save=True)`: ghi đè file giọng trong site-packages.
- Không đổi commit model trong `fetch_models.py` hay phiên bản trong `requirements.lock` khi chưa đọc thay đổi và chạy lại `doctor --verify` + một kịch bản thử.
- Thời lượng lấy từ file thật / `timeline.json`, không ước theo số chữ.
- Luật Trí tuệ nhân tạo 134/2025/QH15: âm thanh AI phát hành ra công chúng phải được đánh dấu. Skill đã ghi nhãn máy đọc; nhắc người dùng thêm nhãn hiển thị (mô tả video hoặc chữ trong phim) khi phát hành.
- Remotion miễn phí cho cá nhân / công ty ≤3 người; lớn hơn cần giấy phép công ty.

Kết quả kiểm tra bảo mật, phụ thuộc, giấy phép và các điểm đã cũ của skill `offline-voice` (AIEV): `references/licensing-security.md`.

## 7. Hiệu năng tham chiếu

2 vCPU Xeon (có VNNI), kịch bản mẫu 14 đoạn / 62 s (`templates/kichban_mau.txt`):

| | TTS RTF | CER trung bình (ASR) | Đoạn cảnh báo |
|---|---|---|---|
| int8 (mặc định khi có VNNI) | 0,66 (1 phút audio ≈40 s) | 2,9 % | 1 |
| fp32 | 1,05 | 2,1 % | 0 |

Nháp: int8, không `--asr`. Bản giao: `--asr`, và `--precision fp32` nếu máy đủ thời gian. QA large-v3-turbo tốn thêm ≈RTF 1,8. Nạp model 1,5 s.
