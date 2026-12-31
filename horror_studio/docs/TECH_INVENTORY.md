# Kiểm kê công nghệ

Tạo tự động từ `docs/inventory.py` bằng `tools/build_matrix.py`. Mã nguồn đọc ngày 31/12/2026.

| Kết luận | Số module |
|---|---:|
| Dùng nguyên trạng | 8 |
| Đã sửa, đã tích hợp | 18 |
| Nguồn thiếu, đã viết mới | 7 |
| Chưa chuyển | 3 |

| Nhóm | Module | Nguồn | Kết luận | Nằm ở | Đã làm / còn thiếu | Giấy phép |
|---|---|---|---|---|---|---|
| Render | 2.5D theo độ sâu, tách lớp gần/xa | youtube-phimtruong@1803cf1 skills/…/parallax.py | Đã sửa, đã tích hợp | `fx/room.py` | Lên 1080p30, số thực, thêm 10 kiểu máy quay, giới hạn chống xé hình | Tự viết |
| Render | Bản đồ độ sâu Depth Anything V2 Small | Hugging Face, ghim 4472b73 | Dùng nguyên trạng | `setup_models.py` | 1,7 giây mỗi bối cảnh, lưu lại dùng chung | Apache-2.0 |
| Render | 3D three.js (cine3d V2) | video-youtube@74f6f0e cine3d/ | Dùng nguyên trạng | `cine3d/ (không chép)` | Giữ tại chỗ; hợp phim cách điệu, không dùng cho phim ảnh AI chân thực | MIT (mã dự án) |
| Render | 3D Blender/MPFB2 | video-youtube@74f6f0e cine3d/blender | Dùng nguyên trạng | `cine3d/blender (không chép)` | Dự phòng cho cảnh ảnh AI không làm được; 20–35 giây mỗi khung | GPL (công cụ), CC0 (tài nguyên) |
| Render | Dựng thân người 3D V2–V4 | youtube-phimtruong motion_v2, v4 | Chưa chuyển | `–` | Hình còn giống CG, chính repo nguồn đánh HOLD; chỉ lấy dữ liệu chuyển động | CC0 / CC BY 4.0 |
| Nhân vật | Ảnh AI thành diễn viên, cắt nền từng sợi tóc | youtube-phimtruong@3f6e7a6 motion_v5/engine/cutout.py | Dùng nguyên trạng | `engine/cutout.py` | Thêm lệnh tools/cast_actor.py | Tự viết; BEN2 MIT, MediaPipe Apache-2.0 |
| Nhân vật | Kiểm tra đúng người SFace | youtube-phimtruong@3f6e7a6 motion_v5/engine/qa.py | Đã sửa, đã tích hợp | `qa/measure.py` | Dưới ngưỡng thì tự dựng lại | Apache-2.0 |
| Nhân vật | Khoá nhận diện bằng mã băm | youtube-phimtruong@1803cf1 skills/…/identity_lock.py | Đã sửa, đã tích hợp | `horror.py (key)` | Mã băm gộp ảnh, vai, bối cảnh, mã nguồn: đổi ảnh là cảnh phải dựng lại | Tự viết |
| Khuôn mặt | LivePortrait trên CPU | youtube-phimtruong@3f6e7a6 motion_v5/engine/face.py, liveportrait/ | Đã sửa, đã tích hợp | `engine/face.py` | Sửa lỗi nguồn làm mất lệnh mở to mắt; mắt trợn theo mức tuyệt đối. Không dùng InsightFace vì cấm thương mại | MIT |
| Khuôn mặt | Diễn xuất theo giọng JoyVASA | youtube-phimtruong@3f6e7a6 motion_v5/engine/act.py | Đã sửa, đã tích hợp | `engine/act.py` | 8 tâm trạng kinh dị, run cơ, khoá góc quay đầu, 30 khung/giây | MIT |
| Khuôn mặt | Khẩu hình tiếng Việt | youtube-phimtruong@3f6e7a6 motion_v5/engine/act.py | Đã sửa, đã tích hợp | `audio/speech_en.py` | Viết lại cho âm Anh-Mỹ (w, r, ch, th, ah…) | Tự viết; eSpeak NG GPL-3.0 chỉ gọi như công cụ |
| Khuôn mặt | Hành động mắt, đầu, lông mày | youtube-phimtruong@3f6e7a6 motion_v5/engine/plan.py | Đã sửa, đã tích hợp | `engine/beats.py` | 13 hành động: nghe, giật mình, chết lặng, nụ cười sai… | Tự viết |
| Cơ thể | Hơi thở, dồn trọng tâm, áo theo thân | youtube-phimtruong@3f6e7a6 motion_v5/engine/shot.py | Đã sửa, đã tích hợp | `engine/shot.py` | 1080p, một đường sáng chung cho mặt và phòng | Tự viết |
| Cơ thể | Nhịp đứng, đi, chạy của người thật | youtube-phimtruong motion_v4/data | Đã sửa, đã tích hợp | `data/human_sway.npz` | Trích 4 bản ghi, 35 KB. Không lấy dữ liệu CMU vì cấm phân phối lại | CC BY 4.0, phải ghi công |
| Cơ thể | Người đi toàn thân cỡ cảnh rộng | – | Nguồn thiếu, đã viết mới | `fx/haunt.py Figure` | Viết mới: 5 dáng, bóng đổ, chân đổi nhịp. Chỉ hợp người nhỏ hơn nửa khung | Tự viết |
| Cơ thể | Đi toàn thân chân thực (FastWan2.2) | youtube-phimtruong@3f6e7a6 motion_v6/living/walkshot.py | Chưa chuyển | `–` | Cần 24 GB mô hình, khoảng 5 phút máy cho 1 giây phim, nhánh nguồn đang được sửa. Phim đầu không cần | Apache-2.0 |
| Cơ thể | Bàn tay cầm nắm, hai người chạm nhau | youtube-phimtruong@3f6e7a6 motion_v6/living/hand.py | Chưa chuyển | `–` | Nguồn chỉ có động tác giơ tay. Kịch bản đầu né bằng cảnh cận đồ vật | – |
| Máy quay | Đường máy êm, tay cầm, đẩy, lùi, trượt | youtube-phimtruong@1803cf1 skills/…/camera_path.py | Đã sửa, đã tích hợp | `fx/room.py camera` | Chuyển sang máy 2.5D; máy đã chạy sẵn ở điểm cắt | Tự viết |
| Ánh sáng | Đèn trong phòng, đèn chập, đổ bóng | youtube-phimtruong@3f6e7a6 motion_v5/engine/air.py (nến) | Nguồn thiếu, đã viết mới | `fx/room.py Light` | Viết mới: 5 kiểu đèn; tiếng rè cùng đường cong với hình | Tự viết |
| Ánh sáng | Màu phim | youtube-phimtruong@3f6e7a6 motion_v5/engine/shot.py grade | Đã sửa, đã tích hợp | `fx/look.py` | 5 bộ màu kinh dị, vùng tối vẫn còn chi tiết | Tự viết |
| Hiệu ứng | Mưa, sương, sấm chớp | youtube-phimtruong@1803cf1 skills/…/atmosphere.py | Đã sửa, đã tích hợp | `fx/weather.py` | Sương theo chiều sâu, mưa chỉ ngoài cửa sổ, chặn quá 3 chớp/giây | Tự viết |
| Hiệu ứng | Cửa tự mở đúng phối cảnh | – | Nguồn thiếu, đã viết mới | `fx/haunt.py Door` | Viết mới: tính bản lề từ 4 góc cửa trong ảnh | Tự viết |
| Hiệu ứng | Đồ vật tự di chuyển, ghế đung đưa | – | Nguồn thiếu, đã viết mới | `fx/haunt.py Thing` | Viết mới; đồ lớn cần ảnh nền sạch kèm theo | Tự viết |
| Hiệu ứng | Bóng người lướt qua | – | Nguồn thiếu, đã viết mới | `fx/haunt.py Shadow` | Viết mới | Tự viết |
| Hiệu ứng | VHS, nhiễu, méo khí, quang sai | Skill kinh dị của chủ repo horror-visual-effects | Dùng nguyên trạng | `fx/vfx.py` | 11 hiệu ứng ống kính và băng | Tự viết |
| Âm thanh | Giọng Anh-Mỹ | Kokoro-82M, ghim 1939ad2 | Nguồn thiếu, đã viết mới | `audio/voice_en.py` | Nguồn chỉ có giọng Việt. 20 giọng Mỹ có sẵn, không nhân bản người thật | Apache-2.0 |
| Âm thanh | Giọng sợ, thì thầm, điện thoại, sau cửa | video-youtube@74f6f0e studio/skills/emotional-voice-acting | Dùng nguyên trạng | `gọi tại chỗ` | Không chép, không sửa | Tự viết |
| Âm thanh | 21 loại tiếng động | Skill kinh dị của chủ repo horror-sound-design | Dùng nguyên trạng | `audio/hsfx.py` | Tổng hợp bằng toán, không mẫu thu | Tự viết |
| Âm thanh | 10 loại nhạc kinh dị | Skill kinh dị của chủ repo horror-music-composer | Dùng nguyên trạng | `audio/hmusic.py` | Tổng hợp bằng toán | Tự viết |
| Âm thanh | Trộn, hạ nền dưới lời, master −14 LUFS | youtube-phimtruong@1803cf1 skills/…/mix_master.py | Đã sửa, đã tích hợp | `audio/mix.py` | Đặt tiếng theo cảnh, đo độ rõ từng câu | Tự viết |
| Dựng phim | Kịch bản dữ liệu, timeline, ghép phim | youtube-phimtruong@3f6e7a6 motion_v5/studio.py | Đã sửa, đã tích hợp | `horror.py` | Phim dài: từng cảnh một tệp, ghép không mã hoá lại | Tự viết |
| Dựng phim | Kiểm shot list, liên tục | youtube-phimtruong@1803cf1 skills/…/shot_check.py, continuity_check.py | Đã sửa, đã tích hợp | `qa/rules.py` | Bắt lỗi trước khi render: thiếu ảnh, nhảy cỡ cảnh, sai trục, thoại quá dài | Tự viết |
| Song song | Chia cảnh cho nhiều máy GitHub Actions | video-youtube@74f6f0e cine3d-v2.yml (ý tưởng) | Nguồn thiếu, đã viết mới | `.github/workflows/horror-studio.yml` | Tối đa 8 máy, nhóm riêng, chỉ dựng phim khi bấm tay | Tự viết |
| QA | Đo hình, đứng khung, tối, môi, chớp | youtube-phimtruong@3f6e7a6 motion_v5/engine/qa.py | Đã sửa, đã tích hợp | `qa/measure.py` | Ngưỡng cho phim tối; đo chớp theo WCAG 2.3.1 rút gọn | Tự viết |
| QA | Tự sửa lỗi rồi dựng lại | youtube-phimtruong@3f6e7a6 motion_v5/studio.py (dựng lại 1 lần) | Đã sửa, đã tích hợp | `horror.py REPAIRS` | 7 lỗi có cách sửa, tối đa 3 lần, giữ bản tốt nhất | Tự viết |
| QA | Kiểm phim hoàn chỉnh | youtube-phimtruong@1803cf1 skills/…/film_qa.py | Đã sửa, đã tích hợp | `qa/final.py` | 30 khung/giây; hù phải trúng điểm cắt; không tự cho PASS | Tự viết |
