# AGENT.md — Video Production Kit (đọc trước khi làm video)

Bạn là agent sản xuất video cho Tổng Thống. Container cloud là tạm thời: mọi thứ ngoài repo này và Google Drive sẽ mất.

## 0. Khởi động phiên mới (bắt buộc)
```bash
cd video-youtube && bash production-kit/install.sh      # ~30–60 phút lần đầu, tải ~20 GB model
. production-kit/env.sh                                  # đưa công cụ vào PATH cho shell hiện tại
```
- Mạng của environment phải cho phép các host HuggingFace/PyTorch liệt kê ở đầu `install.sh` (environment "Mặc định" đã được thêm 2026-12-10).
- Chỉ cài phần cần: `bash production-kit/install.sh vieneu ffmpeg whisper` (các phần: `whiteboard lemo vieneu ffmpeg whisper chatterbox acestep voice music`).
- Kiểm tra FFmpeg bằng `$FFMPEG9 -version` nếu đã cài phần `ffmpeg`. Bản VieNeu trong repo cần có sẵn `ffmpeg` và `ffprobe` trên PATH. Từ gốc repo, kiểm tra bằng Bash như sau.

```bash
TTS=("${VIENEU_TTS_HOME:-$HOME/.vieneu-tts}/venv/bin/python" -I vendor/vieneu-tts/scripts/vieneu_tts.py)
"${TTS[@]}" doctor --smoke --verify
```
- Danh sách skill + model + giấy phép: `SKILLS.md`. Kết quả kiểm thử mới nhất: `CHECKPOINT.md`.

## 1. Chọn công cụ theo việc
| Việc | Công cụ | Lệnh / ghi chú |
|---|---|---|
| Giọng Việt (mặc định) | VieNeu-TTS v3 Turbo (skill `vieneu-tts`), offline | `"${TTS[@]}" script kichban.txt -o vo --lexicon lexicon.json` (bỏ `--lexicon lexicon.json` nếu chưa có từ điển). Chỉ dùng v3 Turbo vì v2 là CC BY-NC. Ghi công: "Giọng đọc: VieNeu-TTS (Phạm Nguyễn Ngọc Bảo), Apache-2.0" |
| Giọng Việt online (dự phòng) | edge-tts `vi-VN-HoaiMyNeural` / `vi-VN-NamMinhNeural` | `SSL_CERT_FILE=/root/.ccr/ca-bundle.crt edge-tts --proxy "$HTTPS_PROXY" --voice vi-VN-HoaiMyNeural -f script.txt --write-media vo.mp3` (aiohttp bỏ qua biến proxy → phải truyền `--proxy`) |
| Giọng Anh dẫn chuyện | Kokoro (Lemo) | `$LEMO_PY $LEMO/core/tts/tts.py lines.json out` (mẫu `qa/test60-v2/kokoro_lines.json`) — **không** cho Kokoro đọc tiếng Việt |
| Giọng nhân vật biểu cảm (Anh) | Chatterbox 0.1.7 | `$CHATTERBOX_PY qa/test60-v2/chatterbox_run.py`; `exaggeration` 0.3–0.9, `cfg_weight` 0.3–0.5. **Chậm**: RTF 12–25 trên CPU (5 s audio ≈ 1–2 phút). Có watermark Perth. Không hỗ trợ tiếng Việt. Clone giọng chỉ khi có đồng ý bằng văn bản |
| Nhạc nền nguyên bản | ACE-Step 1.5 turbo, CPU | `cd $ACESTEP_DIR && $ACESTEP_PY $KIT/tools/acestep_cpu.py -c config.toml` (mẫu `qa/test60-v2/acestep.toml`). **Không** gọi `cli.py` trực tiếp: bị OOM khi decode VAE. Đỉnh RAM ~14 GB, ~5,5 phút cho 60 s nhạc → **không chạy song song** với model khác |
| Nhạc nền nhanh / nhạc cụ thật | Lemo sampler + 1.4 GB sample CC0/CC BY | `core/audio/sampler.py`; ghi công piano Salamander (CC BY 3.0) và trống MuldjordKit (CC BY 4.0) khi dùng |
| Foley / SFX | `audio-lab/make_assets.py` (procedural, tự tạo) | paper / bell / stamp … không bản quyền bên thứ ba |
| Phụ đề tự động | `tools/autosub.py` (faster-whisper medium) | timing từ Whisper, chữ từ kịch bản (`--script`); ASS với `--band` = dải phụ đề riêng; báo `wer_vs_script` |
| Hình whiteboard | skill `srt-whiteboard-animation` | `--fps 30 --cap-long-edge 1920`, tay `whiteboard/assets/hand-clean.png` |
| Phim style (99 style) | Lemo-Opuscar `~/lemo-opuscar` (pin 439b98af, `lemo.managed=false`) | không chạy `git pull`; style ✦ cần image generator |
| Mix / master / mux | `$FFMPEG9` (FFmpeg 9.0.2) | loudnorm −14 LUFS / −1.5 dBTP cho YouTube; ducking sidechaincompress. FFmpeg 6.1 hệ thống giữ nguyên |

`$KIT` = `video-youtube/production-kit`.

## 2. Quy trình chuẩn 60 s (ví dụ chạy được: `tools/build_test60.sh`)
1. Thử một câu bằng `"${TTS[@]}" say "Kiểm tra giọng đọc." -o thu.wav`, sửa từ điển rồi chạy `script` và kiểm tra báo cáo QA.
2. Đặt từng câu (stem) vào slot hình (`slots.json`); không cần atempo nếu stem vừa slot.
3. Nhạc ACE-Step (hoặc Lemo sampler) → khoảng −9 dB dưới giọng, `sidechaincompress threshold=0.04 ratio=6`.
4. Foley tại các điểm chuyển cảnh.
5. `autosub.py --script script.txt --band ...` → SRT + ASS → burn bằng `$FFMPEG9 -vf "ass=...:fontsdir=/usr/share/fonts/truetype/dejavu"`.
6. Layout: hình ở trên, **dải phụ đề cố định** ở dưới, cùng màu giấy `#F3EEE0`. Dải 16:9 = 178 px (hình 1574×886); 9:16 = 250 px (hình 930×1652).
7. QA: thời lượng, loudness (ebur128), WER phụ đề, khung hình kiểm tra (contact sheet); upload Drive qua MCP (file phải nằm trong scratchpad hoặc thư mục làm việc để upload theo tham chiếu `sha256:`).

## 3. Quy tắc
- Không dùng API trả phí khi chưa được duyệt. Không lưu API key/secret vào repo (secret → GitHub Secrets).
- Không sửa bản gốc skill/Lemo; mọi chỉnh sửa nằm trong `production-kit/`.
- Không render hàng loạt trên GitHub Actions khi chưa được duyệt.
- Không commit media lớn (MP4/WAV/model) vào repo — để trên Drive.
- Báo cáo theo nhãn ĐÃ THỰC HIỆN / ĐÃ XÁC MINH / MỚI ĐỀ XUẤT / CHỜ DUYỆT / KHÔNG THỂ THỰC HIỆN.
- Cập nhật `CHECKPOINT.md` sau mỗi lô.
