# Phim trường kinh dị Mỹ

Phim kinh dị tâm lý, siêu nhiên, bí ẩn dài 8–15 phút, 1920×1080, 30 khung/giây, thoại Anh-Mỹ. Ảnh AI vào, phim ra. Chạy bằng CPU, không dịch vụ trả phí.
Thư mục này đứng riêng: không sửa `cine3d/`, `toon/`, `ytstudio/`, `studio/`, `production-kit/`.

| Đọc gì | Ở đâu |
|---|---|
| Luật cho agent | [AGENTS.md](AGENTS.md) |
| Module nào lấy từ đâu | [docs/TECH_INVENTORY.md](docs/TECH_INVENTORY.md) |
| Phim đầu tiên (mã HF01) | `films/HF01/`: kịch bản, prompt, Matrix. **Không có trong repo** vì repo đang công khai; chủ repo giữ tệp zip, giải nén vào `horror_studio/films/` |
| Kết quả thử máy | [docs/TEST_REPORT.md](docs/TEST_REPORT.md) |
| Quyền sử dụng | [licenses/README.md](licenses/README.md) |

## Chạy

```sh
cd horror_studio
pip install torch==2.16.0 --index-url https://download.pytorch.org/whl/cpu && pip install -r requirements.txt   # Python 3.13, FFmpeg
python setup_models.py                              # 1,4 GB, một lần
python tests/test_horror.py                         # không cần mô hình
python horror.py check films/DEMO/film.json         # thiếu ảnh nào, sai chỗ nào
python horror.py shot  films/DEMO/film.json --ids T01
python horror.py film  films/DEMO/film.json         # dựng tiếng, ghép, QA
```

`HS_QUALITY=preview` cho bản 960×540, `test` cho 640×360. Cảnh xong nằm ở `~/.cache/horror_studio/work/shots`, tên theo mã băm của mọi thứ tạo ra nó, nên chạy lại chỉ dựng cảnh đã đổi.

## Mười bước của một phim

| Bước | Làm ở | Cổng qua |
|---|---|---|
| 1. Kịch bản | `films/<ID>/build_film.py` | Một câu mở, một luật, một cú lật; 8–15 phút |
| 2. Character Bible | `CAST` trong cùng tệp | Dấu nhận diện, trang phục, giọng đã khoá |
| 3. Asset Matrix | `assets.py`, rồi `tools/build_matrix.py` | Mỗi ảnh có prompt và tiêu chí nhận |
| 4. Storyboard | Ảnh bối cảnh + shot list | Chủ repo duyệt 2 ảnh gốc nhân vật trước |
| 5. Shot List | `SHOTS` | `horror.py check` hết lỗi |
| 6. Chuyển động | `haunts`, `beat`, `cam` | Xem thử ở `HS_QUALITY=preview` |
| 7. Hội thoại | `horror.py voice` | Mọi câu vừa cảnh |
| 8. Âm thanh | `sfx`, `MUSIC` | Hù trúng điểm cắt, lời rõ hơn nền từ 8 dB |
| 9. Render | `horror.py shot`, hoặc Actions "Horror studio" | Không cảnh nào HOLD |
| 10. QA | `horror.py film` | Máy báo READY-FOR-REVIEW, rồi người xem chấm từ 8/10 |

## Render song song

Actions > **Horror studio** > Run workflow: chọn phim và số máy (tối đa 8). Nút chỉ hiện khi tệp workflow đã nằm trên `main`. Đẩy lên nhánh này chỉ chạy kiểm thử, không dựng phim.
