# Câu lệnh dán vào phiên Claude Code ở nick khác

Mở Claude Code (web hoặc app) ở nick khác, chọn repo `thuexemayhanoi/video-youtube`, rồi dán nguyên khối bên dưới.

---

```
Nhiệm vụ: dựng đủ 557 tài sản cho 55 phim dài "Linh Thú" (3D đen trắng) trong repo thuexemayhanoi/video-youtube, theo file Excel hướng dẫn. Làm liền một mạch, không cần hỏi duyệt từng món.

1. Chuẩn bị
- git fetch origin claude/exciting-allen-is6bi3 cine3d-film-dsl
- Tạo nhánh làm việc của phiên từ origin/claude/exciting-allen-is6bi3, rồi gộp origin/cine3d-film-dsl vào (lấy bộ 3D cine3d/opus3d).
- Đọc theo thứ tự:
  - channels/linh-thu-thuy-mac/DANH_MUC_TAI_SAN_557.xlsx (sheet "Hướng dẫn", "Tài sản 557", "Đợt")
  - channels/linh-thu-thuy-mac/KE_HOACH_TAI_SAN_55_PHIM.md
  - cine3d/opus3d/README.md, docs/KIT.md, docs/FILM-DSL.md, CHECKPOINT.md
  - các file films/_lib/*.js, engine/kit/*.js
- Cài bộ dựng: sh cine3d/opus3d/install.sh, rồi . cine3d/opus3d/env.sh

2. Cách làm
- Làm lần lượt Đợt 1 → Đợt 9 như sheet "Đợt". Mỗi món làm đúng cột "Cấu tạo", "Đặc điểm", "File đích", "Tiêu chí QA".
- TỰ VIẾT CODE trong phiên. KHÔNG gọi Claude API (không dùng ANTHROPIC_API_KEY, CLAUDE_API_KEY, không chạy script gọi api.anthropic.com).
- Không dùng dịch vụ trả phí nào khác. Nhạc tạo bằng ACE-Step trên GitHub Actions. Tiếng động tổng hợp bằng code hoặc lấy từ nguồn CC0 có ghi giấy phép. Giọng dùng VieNeu chạy offline.
- Mọi tạo hình là thiết kế riêng của kênh. Không chép tạo hình, nhân vật hay phong cách nhận diện của phim, game hay hoạt hình nào đã có, kể cả nhóm Tây Du Ký (E06–E09, D41–D44).
- Phim là đen trắng (grade silver-bw): nhân vật phân biệt bằng hình bóng và độ sáng tối, không bằng màu. Short dùng look inkwash.
- Ngân sách hiệu năng: linh thú ≤ 60k tam giác, người ≤ 20k, dựng ≤ 0,5 s/khung ở 1600×900 trên CPU (lavapipe).

3. QA từng món
- Render bảng mẫu (films/_modelsheet) 3 góc (trước, 3/4, sau) ở silver-bw. Riêng nhóm D và E thêm 1 ảnh inkwash.
- Lưu ảnh JPG 960×540, chất lượng 80, vào qa/assets/<mã>.jpg.
- Xem lại ảnh. Đạt thì ghi "QA đạt" vào cột Trạng thái; lỗi thì sửa rồi làm lại.

4. Lưu tiến độ (bắt buộc)
- Sau mỗi món: cập nhật cột Trạng thái, Ảnh QA, Commit trong DANH_MUC_TAI_SAN_557.xlsx (dùng openpyxl, giữ nguyên công thức).
- Sau mỗi nhóm (hoặc tối đa 15 món): commit và push lên nhánh làm việc của phiên. Ghi một dòng vào cine3d/opus3d/CHECKPOINT.md.
- Hết ngữ cảnh hoặc bị ngắt: đọc lại Excel và CHECKPOINT, làm tiếp từ món "Chưa làm" đầu tiên. Không làm lại món đã "QA đạt".
- Không push lên main. Không commit kịch bản phim, khoá, token hay file nặng hơn 5 MB (audio nhạc để ở GitHub Release hoặc artifact).

5. Khi xong cả 9 đợt
- Tạo bảng mẫu tổng: một trang xem được mọi tài sản.
- Báo cáo:
  - số món QA đạt / 557
  - món lỗi và lý do
  - tổng thời gian
  - tên nhánh và commit cuối
- Không mở PR nếu chưa được yêu cầu.
```

---

Ghi chú cho Tổng Thống:
- Nick khác phải có quyền vào repo `thuexemayhanoi/video-youtube` trên GitHub.
- Phiên kia sẽ push lên một nhánh riêng, tên do phiên đó tự đặt. Xong việc, Tổng Thống báo tên nhánh để Senior SEO Developer gộp vào và làm phim.
- 557 món là khối lượng lớn, có thể phải chạy qua nhiều phiên. Cứ dán lại đúng câu lệnh trên, phiên mới sẽ đọc Excel và làm tiếp từ chỗ dừng.
