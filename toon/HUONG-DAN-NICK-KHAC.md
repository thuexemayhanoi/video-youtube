# Hướng dẫn làm phim Toon Universe từ một nick (tài khoản) khác

Mục tiêu: một phiên Claude Code ở tài khoản khác tự render được phim dài 10–15 phút, 1080p, có phụ đề và thumbnail,
bằng đúng pipeline đã làm 60 phim của kênh WonderToon. Không cần API trả phí, không cần GPU.

## Bước 0 — Chuẩn bị (làm một lần, chủ kênh làm)

1. **Quyền repo:** vào GitHub → `thuexemayhanoi/video-youtube` → Settings → Collaborators → thêm tài khoản GitHub của nick kia
   (quyền Write). Nick kia đăng nhập claude.ai/code bằng tài khoản Claude của họ và kết nối GitHub của họ.
2. **Mở phiên mới:** claude.ai/code → chọn repo `thuexemayhanoi/video-youtube`, nhánh `main`.
   Môi trường mạng để mặc định (Trusted) là đủ: cần github.com, npm, PyPI — đều có sẵn.
3. **Không** dán mật khẩu, token, khóa riêng (`toon-priv.pem`) hay `TOON_RUN_KEY` vào chat của nick kia. Cách làm dưới đây
   render ngay trong phiên của nick kia nên không cần khóa nào.

## Bước 1 — Dán nguyên khối lệnh sau vào phiên Claude Code của nick kia

> Thay `<MÃ>`, `<TÊN TIẾNG ANH>`, `<PHONG CÁCH>` và chủ đề. Phong cách hợp lệ: `scifi-toon`, `rubber-hose`,
> `midcentury-toon`, `cel-anime-80s` (nhanh, không cần tạo ảnh). Không dùng `manga-panels` / `comic-history` trên máy yếu
> (cần sinh ảnh bằng CPU, rất chậm).

```text
Bạn là đạo diễn + kỹ sư render của kênh WonderToon. Làm 1 phim dài bằng pipeline có sẵn trong repo này (toon/).
Phim: <MÃ> – "<TÊN TIẾNG ANH>", phong cách <PHONG CÁCH>, chủ đề: <mô tả 1–2 câu>.

QUY TẮC
- Chỉ dùng công cụ miễn phí trong repo: Lemo-Opuscar (MIT), giọng Kokoro offline, FFmpeg. KHÔNG dùng API trả phí,
  KHÔNG sinh ảnh bằng API, KHÔNG đăng YouTube.
- KHÔNG commit kịch bản: toon/episodes/ đã nằm trong .gitignore, giữ nguyên. Không commit MP4, không commit khóa/mật khẩu.
- Chạy lệnh dài ở chế độ nền (background) và theo dõi log; không chờ bằng sleep.

BƯỚC 1 — CÀI CÔNG CỤ (chạy đúng thứ tự, mỗi bước kiểm tra xong mới sang bước sau)
  export LEMO=$HOME/lemo-opuscar
  git clone --filter=blob:none --no-checkout https://github.com/lemomo-ai/lemo-opuscar.git $LEMO
  cd $LEMO && git sparse-checkout set --no-cone '/*' '!/styles/*/demo/' && git checkout -q 439b98af && npm ci --omit=dev
  curl -fsSL -o $LEMO/core/tts/kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -fsSL -o $LEMO/core/tts/voices-v1.0.bin  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
  python3 -m venv $LEMO/.venv && $LEMO/.venv/bin/pip install -q numpy scipy soundfile soxr pillow fonttools kokoro-onnx
  ffmpeg -version | head -1      # cần có ffmpeg; nếu thiếu: sudo apt-get install -y ffmpeg
  # Trình duyệt: máy cloud đã có Chromium. Nếu render báo không mở được browser thì đặt:
  export PLAYWRIGHT_CHROME=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | head -1)

BƯỚC 2 — VIẾT KỊCH BẢN
  Đọc toon/pipeline/SCREENPLAY_SPEC.md và toon/pipeline/example_screenplay.json, rồi viết
  toon/episodes/<MÃ>/screenplay.json đúng spec: 3–6 nhân vật, 3–7 bối cảnh, 9–13 cảnh, tiếng Anh, truyện gốc
  (không chép phim/nhân vật có thật), có "thumb": {"line", "text"}. Mục tiêu thời lượng 11–13 phút.

BƯỚC 3 — XEM THỬ 40 GIÂY TRƯỚC (rẻ, phát hiện lỗi sớm)
  cd <thư mục repo> && WORKERS=2 sh toon/pipeline/make_episode.sh <MÃ> --preview 60 40
  Mở vài khung hình (ffmpeg -ss … -frames:v 1) để chắc nhân vật, bối cảnh, phụ đề hiển thị đúng.

BƯỚC 4 — RENDER CẢ PHIM (chạy nền, 45–120 phút tùy máy)
  WORKERS=2 sh toon/pipeline/make_episode.sh <MÃ> > /tmp/<MÃ>.log 2>&1
  - exit 4 = thời lượng ngoài 615–885 s → thêm/bớt thoại trong screenplay.json rồi chạy lại (bước giọng có cache).
  - Kết quả: $TOON_WORK/<MÃ>/out/ (mặc định /root/toon/work/<MÃ>/out/): final.mp4, youtube_thumbnail.jpg,
    captions.en.srt, metadata.md, qa-report.md.

BƯỚC 5 — QA
  Đọc out/qa-report.md: phải là PASS 12/12 (thời lượng 10–15 phút, −14 LUFS, không khung đen, 1920×1080…).
  Làm contact sheet: ffmpeg -i out/final.mp4 -vf "fps=1/57,scale=480:-1,tile=4x3" -frames:v 1 sheet.jpg và xem tận mắt.

BƯỚC 6 — GIAO
  Đổi tên: <MÃ>_<Ten-Phim-Tieng-Anh>_1080p.mp4 (bỏ dấu ', thay khoảng trắng bằng -).
  Gửi MP4 + thumbnail + SRT + metadata.md cho tôi ngay trong chat (công cụ gửi file). Báo: thời lượng, dung lượng, QA.
```

## Bước 2 — Lỗi hay gặp và cách sửa

| Hiện tượng | Nguyên nhân | Cách sửa |
|---|---|---|
| `no screenplay: …` | Chưa có `toon/episodes/<MÃ>/screenplay.json` | Làm lại Bước 2 trong khối lệnh |
| `exit 4` / runtime outside | Kịch bản quá ngắn/dài | Thêm hoặc bớt thoại, chạy lại (không cần render lại giọng cũ) |
| Không mở được browser / `chromium` | Playwright không tìm thấy Chromium | Đặt `PLAYWRIGHT_CHROME` như dòng trong Bước 1 |
| `No module named kokoro_onnx` | Chưa cài venv | Chạy lại dòng `python3 -m venv …` |
| Tải `kokoro-v1.0.onnx` bị chặn | Mạng môi trường không cho github release | Để môi trường mạng ở mức Trusted (mặc định) |
| `No space left on device` | Hết ổ đĩa phiên | Xóa `/root/toon/work/<MÃ>/page` và các phim đã giao |
| Phiên dừng giữa chừng | Hết thời gian/quota | Chạy lại đúng lệnh Bước 4: giọng, timeline đã cache; `final.mp4` có rồi thì bỏ qua |
| Phim 0 giây / màn đen | Sai `style` hoặc set không có trong spec | Chỉ dùng style và set type liệt kê trong SCREENPLAY_SPEC.md |

## Ghi chú
- Render song song trên GitHub Actions (`.github/workflows/films.yml`) chỉ dành cho phiên của chủ kênh: nó cần
  secret `TOON_RUN_KEY` để mở kịch bản và kết quả được khóa bằng khóa riêng của chủ kênh. Nick khác dùng cách render
  trong phiên như trên.
- 60 mã phim trong `toon/matrix.json` đã giao đủ. Phim mới nên dùng mã mới (ví dụ `SF-11`) để không trùng.
