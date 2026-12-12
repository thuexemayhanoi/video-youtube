# 🎬 ytstudio — Xưởng video YouTube đa kênh, đa ngôn ngữ

**Giao nhiệm vụ → Claude (Anthropic API) viết kịch bản → lồng tiếng AI + phụ đề → dựng video** (16:9 và Shorts 9:16),
chạy hoàn toàn trên GitHub Actions.

```
Nhiệm vụ (Issue / file JSON / Run workflow)
   └─► Claude viết kịch bản JSON ──► ảnh Pexels ──► TTS ──► dựng cảnh ──► MP4 + SRT + thumbnail + metadata
```

---

## 1. Kết nối Claude API với GitHub (làm 1 lần)

Chọn **một** trong hai cách. Cả hai đều cần tài khoản <https://platform.claude.com> (Console, tính tiền riêng với gói claude.ai):
vào **Billing** nạp credit và đặt **giới hạn chi tiêu** (spend limit) trước.

### Cách A — "Quy trình CI" / Workload Identity Federation (khuyên dùng, không cần lưu key)

GitHub Actions tự chứng minh danh tính bằng OIDC token ngắn hạn; không có key nào để lộ hay xoay vòng.

1. Console → **Kết nối với Claude API** → chọn **Quy trình CI** → ô **GitHub Actions**
   (hoặc <https://platform.claude.com/keys/workload-identity> → *Connect workload*).
2. Điền quy tắc (federation rule):
   | Trường | Giá trị |
   |---|---|
   | Issuer | `https://token.actions.githubusercontent.com` |
   | Audience | `https://api.anthropic.com` |
   | Subject prefix | `repo:thuexemayhanoi/video-youtube:` |
   | Claim `repository_owner` | `thuexemayhanoi` |
   | Workspace | workspace dùng cho dự án video (nên tạo riêng để theo dõi chi phí) |
3. Wizard cấp các mã định danh (không phải bí mật). GitHub → **Settings → Secrets and variables → Actions → tab Variables** → thêm:
   | Variable | Ví dụ | Bắt buộc |
   |---|---|---|
   | `ANTHROPIC_FEDERATION_RULE_ID` | `fdrl_...` | ✅ |
   | `ANTHROPIC_ORGANIZATION_ID` | UUID (Console → Settings → Organization) | ✅ |
   | `ANTHROPIC_SERVICE_ACCOUNT_ID` | `svac_...` | ✅ |
   | `ANTHROPIC_WORKSPACE_ID` | `wrkspc_...` | khi rule áp cho nhiều workspace |
4. **Không** tạo secret `ANTHROPIC_API_KEY` (nếu có, workflow sẽ ưu tiên key).

Workflow đã có `permissions: id-token: write` và tự lấy token mới trước mỗi lần gọi Claude.
Nếu lỗi `401 Authentication failed`: Console → trang federation → tab lịch sử sẽ ghi lý do bị từ chối (ví dụ sai subject).

### Cách B — "Nơi khác" / API key (nhanh nhất)

1. Console → **API Keys** → **Create Key** → copy `sk-ant-...`.
2. GitHub → **Settings → Secrets and variables → Actions → New repository secret** → `ANTHROPIC_API_KEY`.

### Secrets/Variables khác

| Tên | Loại | Dùng cho |
|---|---|---|
| `PEXELS_API_KEY` | Secret, khuyên dùng | Ảnh minh hoạ miễn phí (<https://www.pexels.com/api/>) — không có thì dùng nền màu |
| `GOOGLE_TTS_API_KEY` | Secret, tuỳ chọn | Giọng Google Cloud TTS (khi kênh đặt `"provider": "google"`) |
| `CLAUDE_MODEL` | Variable, tuỳ chọn | Đổi model. Mặc định: `claude-opus-5-5` |

### Video lên Google Drive qua Claude Code (mặc định)

Mỗi lần chạy, workflow đẩy video sang nhánh tạm `renders/<mã lần chạy>`. Claude Code (người quản lý)
lấy video từ nhánh đó, tải lên folder Drive **Video YouTube - Thành phẩm/<kênh>/** bằng kết nối Google Drive,
rồi xoá nhánh tạm. Không cần cấu hình gì thêm. Giới hạn: mỗi file ≤ 95MB.

Dựng lại kịch bản đã có mà không gọi Claude: đẩy `tasks/inbox/<tên>.json` với nội dung `{"rerender": "<mã nhiệm vụ cũ>"}`.

### Tự tải video lên Google Drive bằng rclone (tuỳ chọn, chạy tự động không cần Claude Code)

Mỗi lần chạy xong, video được chép vào folder Drive theo cấu trúc `<kênh>/<mã video>/<long|short>/`.
Drive cá nhân (Gmail) không nhận service account, nên dùng **rclone** với đăng nhập Google của chính chủ:

1. Trên máy tính cá nhân, cài rclone: <https://rclone.org/downloads/> (Windows: tải file zip, giải nén).
2. Mở Terminal/PowerShell trong thư mục rclone, chạy:
   ```bash
   rclone authorize "drive"
   ```
   Trình duyệt mở ra → đăng nhập Google → **Allow**. Terminal in ra một đoạn JSON `{"access_token":...}`.
3. GitHub → **Settings → Secrets and variables → Actions**:
   - tab **Secrets** → `GDRIVE_RCLONE_TOKEN` = toàn bộ đoạn JSON vừa in ra (từ `{` đến `}`).
   - tab **Variables** → `GDRIVE_FOLDER_ID` = mã folder Drive (phần sau `/folders/` trong link folder).

Chưa điền thì workflow bỏ qua bước Drive, video vẫn có trong Artifacts 7 ngày.
Token này cho phép đọc/ghi Drive của bạn: chỉ lưu ở GitHub Secrets; muốn thu hồi vào
<https://myaccount.google.com/permissions> → xoá quyền của rclone.

**Settings → Actions → General → Workflow permissions**: nếu workflow báo lỗi push hoặc comment, chọn *Read and write permissions*.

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

Xưởng phim (`toon/`, `cine3d/`, `studio/`): bản nâng cấp V2 (render 3D chia đoạn trên Actions, hồ sơ FAST/BALANCED/HIGH/CINEMATIC,
ghép không mã hoá lại, QA hình ảnh) — xem `cine3d/docs/V2.md` và `CHANGELOG.md`.
