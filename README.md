# 🎬 ytstudio — Xưởng video YouTube đa kênh, đa ngôn ngữ

**Giao nhiệm vụ → Claude (Anthropic API) viết kịch bản → lồng tiếng AI + phụ đề → dựng video** (16:9 và Shorts 9:16),
chạy hoàn toàn trên GitHub Actions.

```
Nhiệm vụ (Issue / file JSON / Run workflow)
   └─► Claude viết kịch bản JSON ──► ảnh Pexels ──► TTS ──► dựng cảnh ──► MP4 + SRT + thumbnail + metadata
```

---

## 1. Cài Anthropic API vào GitHub (làm 1 lần)

1. **Lấy API key**: vào <https://console.anthropic.com> → đăng nhập (tài khoản Console tính tiền riêng với gói claude.ai)
   → **Billing**: nạp credit và đặt **giới hạn chi tiêu** (spend limit) → **API Keys** → **Create Key** → copy key `sk-ant-...`.
2. **Thêm vào repo**: GitHub → repo `video-youtube` → **Settings → Secrets and variables → Actions**
   → **New repository secret**:
   | Name | Bắt buộc | Dùng cho |
   |---|---|---|
   | `ANTHROPIC_API_KEY` | ✅ | Claude viết kịch bản |
   | `PEXELS_API_KEY` | khuyên dùng | Ảnh minh hoạ miễn phí (<https://www.pexels.com/api/>) — không có thì dùng nền màu |
   | `GOOGLE_TTS_API_KEY` | tuỳ chọn | Giọng Google Cloud TTS (khi kênh đặt `"provider": "google"`) |
3. (Tuỳ chọn) tab **Variables** → `CLAUDE_MODEL` để đổi model. Mặc định: `claude-opus-5-5`.
4. **Settings → Actions → General → Workflow permissions**: nếu workflow báo lỗi push hoặc comment, chọn *Read and write permissions*.

> ⚠️ Không dán API key vào chat, code hay file commit. Chỉ lưu trong GitHub Secrets.

---

## 2. Giao nhiệm vụ (3 cách)

**a) Issue (dễ nhất, dùng được trên điện thoại)** — *Issues → New issue → 🎬 Video task*, điền kênh, nhiệm vụ, số video,
định dạng. Bot sẽ bình luận tiến độ, kết quả và link tải video. Nếu chọn "Chờ tôi duyệt", sửa kịch bản trong
`channels/<kênh>/scripts/issue-<số>-*.json` rồi bình luận **`/render`**.

**b) Actions → Video task → Run workflow** — điền form ngắn.

**c) Nhờ Claude Code trong chat** — Claude tạo file `tasks/inbox/<id>.json` và push; workflow tự chạy, kết quả ghi ở
`tasks/done/<id>.md`.

```json
{ "channel": "demo-vi", "brief": "Chủ đề, góc nhìn, ý cần có...", "count": 3,
  "format": "short", "minutes": 5, "language": "", "source_url": "", "notes": "", "render": true }
```

Video nằm ở mục **Artifacts** của lần chạy (lưu 7 ngày). Mỗi video: `video.mp4`, `thumbnail.jpg`,
`subtitles.<lang>.srt`, `metadata.json` (title, description có chapters, tags).

---

## 3. Thêm kênh mới

```bash
python -m ytstudio new-channel history-en --name "History Bites" --lang en --voice en-US-AndrewMultilingualNeural
```

Sửa `channels/history-en/channel.json`:

| Trường | Ý nghĩa |
|---|---|
| `language` | `vi`, `en`, `ja`, `ko`, `zh`, `th`, `hi`, `ar`, `es`, `fr`, ... (font tự chọn theo ngôn ngữ) |
| `profile` | `niche`, `audience`, `tone`, `notes` — Claude viết theo đúng định vị kênh |
| `formats` | `["long"]`, `["short"]` hoặc cả hai |
| `tts` | `provider`: `edge` (miễn phí) / `google` / `none`; `voice`; `rate` |
| `subtitles` | `burn_short`, `burn_long` — đốt phụ đề vào hình |
| `theme`, `fonts`, `outro`, `hashtags`, `description_footer`, `music_volume` | Nhận diện kênh |
| `music/` | Thả nhạc nền `.mp3` **có bản quyền sử dụng** |

Giọng Edge theo ngôn ngữ (ví dụ): `vi-VN-HoaiMyNeural`, `vi-VN-NamMinhNeural`, `en-US-AndrewMultilingualNeural`,
`ja-JP-NanamiNeural`, `ko-KR-SunHiNeural`, `zh-CN-XiaoxiaoNeural`, `es-ES-ElviraNeural`, `th-TH-PremwadeeNeural`.

---

## 4. Lệnh khác

```bash
pip install -r requirements.txt          # + ffmpeg
python -m ytstudio channels
python -m ytstudio pull --channel demo-vi --wordpress https://site.com --count 3   # kéo API -> kịch bản nháp
python -m ytstudio pull --channel demo-vi --rss https://site.com/feed
python -m ytstudio render --channel demo-vi --format short --tts none
python -m unittest discover -s tests -t .
```

## 5. Lưu ý chính sách YouTube

- YouTube hạn chế kiếm tiền với nội dung **hàng loạt, lặp lại, ít giá trị** (inauthentic content). Duyệt kịch bản,
  thêm góc nhìn riêng, không đăng ồ ạt video na ná nhau.
- Chỉ dùng ảnh/nhạc có quyền sử dụng (Pexels, nhạc của bạn). Không lấy ảnh từ website khác nếu chưa được phép.
- Kiểm tra sự thật trước khi đăng: Claude được dặn không bịa số liệu, nhưng vẫn cần người duyệt.
- `metadata.json` để `privacy: private` — đăng ở chế độ riêng tư, xem lại rồi mới công khai.

## Cấu trúc

```
ytstudio/writer.py   Claude viết kịch bản (structured output) + ảnh Pexels
ytstudio/tasks.py    nhận nhiệm vụ (Issue / JSON), báo cáo
ytstudio/sources.py  kéo WordPress / RSS / JSON
ytstudio/tts.py      giọng đọc: edge | google | files
ytstudio/layout.py   dựng khung hình đa ngôn ngữ
ytstudio/render.py   clip song song, phụ đề, ghép MP4, metadata
channels/<id>/       cấu hình + kịch bản + nhạc từng kênh
tasks/inbox|done     hàng đợi nhiệm vụ
```
