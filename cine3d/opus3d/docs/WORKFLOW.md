# Quy trình sản xuất Cine3D (từ kịch bản tới MP4)

```
script.md ──vtts──► voice/stems + timeline ──prep.py──► voice/lines.json (độ dài, khẩu hình) + subtitles_vi.srt
timeline.json (shot t0/t1, voice.at) ─┐
scene.js (kit: nhân vật, bối cảnh, máy quay, hiệu ứng) ─┴─► window.EV ──events.mjs──► events.json ──mix.py──► out/mix_<style>.wav
render_queue plan ──► N tác nhân "work" song song (shot × phong cách) ──► finish.sh: ghép -c copy → mux −14 LUFS → poster → qa.json
```

## 1. Kịch bản & giọng
- `script.md` theo markup của skill `vieneu-tts` (`# Cảnh`, `TÊN: lời`, `[pause 1.5]`), `cast.json` chọn giọng (v3 Turbo, thương mại được).
- Luôn `vtts synth … --dry-run` trước; tên riêng/thuật ngữ vào `lexicon.json` của phim.
- Dẫn chuyện giữ một giọng cho cả kênh (đang dùng **Thiện Minh**); hai vai đối thoại liền nhau nên khác giới/vùng (người em: Quốc Tuấn, chim: Ngọc Huyền).

## 2. Timeline
- `timeline.json`: `shots[]` (id, t0, t1 — đúng khung hình), `voice[]` (id stem, `at` giây đặt câu). Hình, nhạc, phụ đề, mix đều đọc file này.
- `prep.py` đo độ dài thật của từng stem, tính đường bao khẩu hình 24 fps và phụ đề (≥ max(1.8 s, lời + 0.6 s), không chồng câu).

## 3. Dựng cảnh (`scene.js`)
- Chỉ dùng kit (`docs/KIT.md`) → đổi phong cách không phải sửa cảnh.
- Mỗi shot: lý do máy quay, chủ thể ≥ 1/3 khung ở khoảnh khắc chính, có kéo nét/đẩy/cẩu/orbit; ít nhất một shot chữ ký.
- Hiệu ứng (lấp lánh, lá, lông, gió) là hàm của t → không trạng thái.
- `window.EV` ghi cue âm thanh ngay tại khung hình (bước, cánh vỗ, đáp, mổ, phép thuật…).

## 4. Kiểm hình trước khi render
```sh
(cd $LIB && node core/render/still.mjs $CINE3D/films/<phim> 2 6 10 14 --q 'style=cel' --out /tmp/look)
$LEMO_PY $LIB/core/render/sheet.py /tmp/sheet.jpg /tmp/look/*.jpg --cols 4 --w 480
(cd $LIB && node core/render/still.mjs $CINE3D/films/_modelsheet 0 --q 'style=cel&view=faces' --out /tmp/ms)
```

## 5. Âm thanh
- `mix.py <style>`: nhạc nền ACE-Step (`../music/cine3d/<style>.ogg`) + nhấn nhá đồng bộ hình (trống khi chim đáp, chuông phép thuật, chuông kết — cùng điệu)
  hoặc `--synth` (bản phối ngũ cung tổng hợp: đàn tranh mô hình vật lý, sáo, pad, trống/mõ — không cần tệp nhạc).
- Giọng nén + cao hơn nhạc ~9–10 dB, nhạc ducking 60% dưới lời, **khoảng lặng thật** trước lời chim (19.35–20.25 s).
- Foley tổng hợp (`sfx.py` của Lemo): chổi, gió, chim hót, vỗ cánh, đáp cành, lá xào xạc, mổ quả, phép thuật, sóng biển, gió bay.

## 6. Render song song (nhiều tác nhân)
```sh
node tools/render_queue.mjs plan films/<phim> --styles stylized,cel [--size 1920x1080] [--extra 'grade=teal-gold']
node tools/render_queue.mjs work films/<phim> --agent A1 --workers 1     # chạy bao nhiêu tiến trình/máy tùy ý
node tools/render_queue.mjs status films/<phim>
```
- Job = (phong cách × shot). Khóa bằng thư mục `renders/jobs/<id>.lock` (pid), xong ghi `<id>.done` (giây, s/khung, tác nhân) → **checkpoint**:
  dừng lúc nào cũng chạy lại được, khóa mồ côi tự lấy lại. Nhiều phiên Claude/máy dùng chung thư mục (NFS, Drive đồng bộ) đều được.
- Mỗi tác nhân ~1 GB RAM (Chromium + x264). CPU là giới hạn: số tác nhân ≈ số lõi / 1 (worker 1) — đo ở `docs/REPORT.md`.
- Máy có GPU: `LEMO_ANGLE=default` (hoặc `metal` trên Mac) → nhanh hơn 5–20× so với SwiftShader.

## 7. Hoàn thiện & QA
`sh tools/finish.sh films/<phim> <style>` → `deliver/<style>/<phim>_<style>.mp4`, `poster.jpg`, `subtitles_vi.srt`, `qa.json`
(số khung đúng, −14 LUFS, true peak, đoạn đen). Sau đó: xem contact sheet, nghe một lượt; Whisper kiểm lời trên bản cuối nếu cần.

## 8. Phim dài 10–15 phút
- **Cấu trúc**: chia 6–10 cảnh × 6–12 shot; mỗi cảnh một `scene` group (ẩn/hiện như làng/biển trong phim mẫu) để giữ số mesh thấp.
- **Kịch bản/giọng**: 1.800–2.700 chữ (~150 chữ/phút); vtts RTF ≈ 0.8 trên 2 vCPU → 12–20 phút tổng hợp, có cache theo câu.
- **Render**: thời gian ≈ tổng khung × s/khung ÷ số tác nhân. Số đo thật ở `docs/REPORT.md`. Nên render bản `q=draft` 960×540 để duyệt dựng trước.
- **Mở rộng**: chạy `render_queue work` trên nhiều máy/phiên; hoặc GitHub Actions (runner 4 vCPU, miễn phí với repo công khai) theo mẫu `toon.yml`:
  mỗi job một shot, ghép ở job cuối (xem `docs/CI.md`).
- **Tái sử dụng**: nhân vật/trang phục là dữ liệu (`OUTFITS`, `FACES`), động tác là hàm, bối cảnh là hàm có seed → 60 tập dùng chung kit, chỉ viết
  `scene.js` mới (thường 200–400 dòng/tập).

## 9. Phim cổ trang người lớn (v2)
- Nhân vật `engine/kit/adult.js`, bối cảnh `engine/kit/court.js`; khung phim mẫu `films/tq30/main.js` (đi vào từ sân → chờ → đối thoại → kết; dẫn chuyện + thoại), `mix.py` (bảng nhạc theo preset), `prep_voice.py` (cắt lặng, đường bao khẩu hình).
- Thời gian cảnh thoại tái dùng bằng độ lệch `off` trong `timeline.json` (một khối diễn 15 s ghép vào phim dài ở bất kỳ mốc nào).
- Drive: connector giới hạn ~7 MB/tệp → bản 1080p 2 lượt: 15 s ≈ 3,2 Mb/s, 30 s ≈ 1,6 Mb/s; bản master gửi qua app.
- Lemo cập nhật (`setup.sh`) xoá `styleboard/` → `install.sh lemo` thêm lại + chép `opuscar98_styles.json` vào `~/.cine3d/`.
