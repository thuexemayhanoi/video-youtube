# Hướng dẫn cho agent làm phim bằng kit cine3d/opus3d

Đọc file này trước khi viết kịch bản hay chạy lệnh. Trạng thái mới nhất: [CHECKPOINT.md](CHECKPOINT.md).

## Luật kịch bản
1. **Giọng đọc không đọc tên MC.** Không câu nào trong phim được nhắc "MC", tên giọng dẫn (Mỹ Duyên, Thiện Minh…) hay nhãn vai như "Người dẫn chuyện:", "Lời dẫn:". Người dẫn không tự giới thiệu, vào chuyện luôn.
   - Tên giọng chỉ ghi ở đầu file, dòng `narrator:` và cột giọng trong `cast:`. Hai chỗ này không được đọc thành tiếng.
   - Lời dẫn viết `N: …`, lời nhân vật viết `ID nét-mặt: …`. Phần trước dấu hai chấm không được đọc.
   - Đúng: `N: Ngày xưa, bên bờ sông có một anh chài nghèo.`
   - Sai: `N: Xin chào, mình là MC Mỹ Duyên. Ngày xưa…`, `N: Người dẫn chuyện: Ngày xưa…`
   - `compile.py` dừng và chỉ đúng dòng sai nếu gặp lỗi này. Sửa câu, đừng tắt phép kiểm.
2. Nhân vật được xưng tên mình khi câu chuyện cần ("Tôi là Cẩu Khây…"). Luật 1 chỉ cấm tên người dẫn.
3. Cảnh đầu là `== @intro`: ảnh bìa và tên phim 1–3 giây, không có lời.
4. Mỗi phim từ 12 phút. Phim mới ghi `nguoi: 2` và `thoai: 2` ở đầu file.
5. Viết thoại theo [docs/DIALOGUE.md](docs/DIALOGUE.md), chạy `films/_lib/dialogue_check.py <phim>` trước khi lồng tiếng.
6. Nhân vật là thiết kế riêng của kênh, không vẽ theo phim của hãng nào.

## Quy trình một phim
1. Viết `films/<phim>/film.txt` (cú pháp: [docs/FILM-DSL.md](docs/FILM-DSL.md); vai, bối cảnh, nhạc mới: [docs/TAISAN-138.md](docs/TAISAN-138.md)).
2. `python3 films/_lib/compile.py films/<phim> --fake`, rồi `node films/_lib/check.mjs films/<phim>`: sửa tới khi hết khung lỗi.
3. Lồng tiếng: `direct.py` → `say.py` → `compile.py`. Nhạc và tiếng động: `mix.py`.
4. Render trên GitHub theo [docs/CI.md](docs/CI.md) (gói mã hoá), hoặc tại máy.
5. QA rồi mới giao: MP4, SRT, thumbnail JPG, SEO JSON.

## Không làm
- Không commit kịch bản, phim, khoá chạy (`CINE3D_RUN_KEY`) vào repo công khai.
- Không đụng `toon/`, `production-kit/`, `studio/` hay engine `cine3d/` của dự án khác.
- Không dùng API trả phí. Giọng chỉ dùng VieNeu v3.
- Không đăng video, đổi lịch hay đổi chế độ hiển thị khi chủ kênh chưa duyệt.
