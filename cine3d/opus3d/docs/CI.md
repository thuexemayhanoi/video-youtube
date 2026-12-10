# Render trên GitHub Actions (nhiều máy song song) — `.github/workflows/cine3d-opus3d.yml`

1. Runner cần nguồn phim `films/<phim>/{index.html,scene.js,timeline.json,events.json,mix.py,voice/lines.json,voice/stems/*.wav,subtitles_vi.srt}`.
   Repo công khai nên phim **không commit** theo mặc định (`.gitignore`). **BLOCKED_OWNER_DECISION**: hoặc Tổng Thống cho phép commit nguồn phim cụ thể
   (vd. truyện dân gian công cộng), hoặc dùng kênh niêm phong như `toon/pipeline/sealed.py` (đang vướng proxy 403 khi tải release từ phiên).
   Trong lúc chờ: render cục bộ bằng `tools/render_queue.mjs` (nhiều tác nhân).
2. Đẩy `cine3d/opus3d/queue/<tên>.json` = `{"film": "<phim>", "styles": ["stylized"], "size": "1920x1080"}` lên `main`.
3. Workflow: `plan` → `shot` (mỗi job = 1 shot × 1 phong cách, tối đa 20 runner song song, `--workers 3` trên runner 4 vCPU) → `finish` (mix, ghép, mux, QA).
4. Kết quả: Artifact `cine3d-<phim>` (7 ngày) và Drive `Cine3D/<phim>/` nếu có secret `RCLONE_CONF` (cùng secret Toon đang dùng).

Ước tính: runner 4 vCPU ≈ 2× máy 2 vCPU đo trong `REPORT.md`. Phim 15 phút (21.600 khung, ~120 shot) với 20 runner: mỗi runner ~1.080 khung.
Trạng thái: **chưa chạy thử trên Actions** — chạy một phim ngắn trước (ví dụ `cay-khe`, 1 phong cách) để kiểm.
Không đụng `toon.yml`/`toon/`: trigger, thư mục, cache key đều riêng.
