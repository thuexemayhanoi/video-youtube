"""Kiểm kê công nghệ: nguồn dữ liệu duy nhất cho TECH_INVENTORY.md và sheet "Kiểm kê" của Master Asset Matrix.
state: NGUYEN = dùng nguyên trạng, SUA = đã sửa rồi tích hợp, THIEU = nguồn chưa có, viết mới, CHUA = chưa chuyển, còn thiếu."""

P5, P6, PS = "youtube-phimtruong@3f6e7a6 motion_v5", "youtube-phimtruong@3f6e7a6 motion_v6", "youtube-phimtruong@1803cf1 skills"
SK, VY = "Skill kinh dị của chủ repo", "video-youtube@74f6f0e"
R = [  # nhóm, module, nguồn, trạng thái, nằm ở, việc đã làm / còn thiếu, giấy phép
    ("Render", "2.5D theo độ sâu, tách lớp gần/xa", PS + "/…/parallax.py", "SUA", "fx/room.py", "Lên 1080p30, số thực, thêm 10 kiểu máy quay, giới hạn chống xé hình", "Tự viết"),
    ("Render", "Bản đồ độ sâu Depth Anything V2 Small", "Hugging Face, ghim 4472b73", "NGUYEN", "setup_models.py", "1,7 giây mỗi bối cảnh, lưu lại dùng chung", "Apache-2.0"),
    ("Render", "3D three.js (cine3d V2)", VY + " cine3d/", "NGUYEN", "cine3d/ (không chép)", "Giữ tại chỗ; hợp phim cách điệu, không dùng cho phim ảnh AI chân thực", "MIT (mã dự án)"),
    ("Render", "3D Blender/MPFB2", VY + " cine3d/blender", "NGUYEN", "cine3d/blender (không chép)", "Dự phòng cho cảnh ảnh AI không làm được; 20–35 giây mỗi khung", "GPL (công cụ), CC0 (tài nguyên)"),
    ("Render", "Dựng thân người 3D V2–V4", "youtube-phimtruong motion_v2, v4", "CHUA", "–", "Hình còn giống CG, chính repo nguồn đánh HOLD; chỉ lấy dữ liệu chuyển động", "CC0 / CC BY 4.0"),
    ("Nhân vật", "Ảnh AI thành diễn viên, cắt nền từng sợi tóc", P5 + "/engine/cutout.py", "NGUYEN", "engine/cutout.py", "Thêm lệnh tools/cast_actor.py", "Tự viết; BEN2 MIT, MediaPipe Apache-2.0"),
    ("Nhân vật", "Kiểm tra đúng người SFace", P5 + "/engine/qa.py", "SUA", "qa/measure.py", "Dưới ngưỡng thì tự dựng lại", "Apache-2.0"),
    ("Nhân vật", "Khoá nhận diện bằng mã băm", PS + "/…/identity_lock.py", "SUA", "horror.py (key)", "Mã băm gộp ảnh, vai, bối cảnh, mã nguồn: đổi ảnh là cảnh phải dựng lại", "Tự viết"),
    ("Khuôn mặt", "LivePortrait trên CPU", P5 + "/engine/face.py, liveportrait/", "SUA", "engine/face.py", "Sửa lỗi nguồn làm mất lệnh mở to mắt; mắt trợn theo mức tuyệt đối. Không dùng InsightFace vì cấm thương mại", "MIT"),
    ("Khuôn mặt", "Diễn xuất theo giọng JoyVASA", P5 + "/engine/act.py", "SUA", "engine/act.py", "8 tâm trạng kinh dị, run cơ, khoá góc quay đầu, 30 khung/giây", "MIT"),
    ("Khuôn mặt", "Khẩu hình tiếng Việt", P5 + "/engine/act.py", "SUA", "audio/speech_en.py", "Viết lại cho âm Anh-Mỹ (w, r, ch, th, ah…)", "Tự viết; eSpeak NG GPL-3.0 chỉ gọi như công cụ"),
    ("Khuôn mặt", "Hành động mắt, đầu, lông mày", P5 + "/engine/plan.py", "SUA", "engine/beats.py", "13 hành động: nghe, giật mình, chết lặng, nụ cười sai…", "Tự viết"),
    ("Cơ thể", "Hơi thở, dồn trọng tâm, áo theo thân", P5 + "/engine/shot.py", "SUA", "engine/shot.py", "1080p, một đường sáng chung cho mặt và phòng", "Tự viết"),
    ("Cơ thể", "Nhịp đứng, đi, chạy của người thật", "youtube-phimtruong motion_v4/data", "SUA", "data/human_sway.npz", "Trích 4 bản ghi, 35 KB. Không lấy dữ liệu CMU vì cấm phân phối lại", "CC BY 4.0, phải ghi công"),
    ("Cơ thể", "Người đi toàn thân cỡ cảnh rộng", "–", "THIEU", "fx/haunt.py Figure", "Viết mới: 5 dáng, bóng đổ, chân đổi nhịp. Chỉ hợp người nhỏ hơn nửa khung", "Tự viết"),
    ("Cơ thể", "Đi toàn thân chân thực (FastWan2.2)", P6 + "/living/walkshot.py", "CHUA", "–", "Cần 24 GB mô hình, khoảng 5 phút máy cho 1 giây phim, nhánh nguồn đang được sửa. Phim đầu không cần", "Apache-2.0"),
    ("Cơ thể", "Bàn tay cầm nắm, hai người chạm nhau", P6 + "/living/hand.py", "CHUA", "–", "Nguồn chỉ có động tác giơ tay. Kịch bản đầu né bằng cảnh cận đồ vật", "–"),
    ("Máy quay", "Đường máy êm, tay cầm, đẩy, lùi, trượt", PS + "/…/camera_path.py", "SUA", "fx/room.py camera", "Chuyển sang máy 2.5D; máy đã chạy sẵn ở điểm cắt", "Tự viết"),
    ("Ánh sáng", "Đèn trong phòng, đèn chập, đổ bóng", P5 + "/engine/air.py (nến)", "THIEU", "fx/room.py Light", "Viết mới: 5 kiểu đèn; tiếng rè cùng đường cong với hình", "Tự viết"),
    ("Ánh sáng", "Màu phim", P5 + "/engine/shot.py grade", "SUA", "fx/look.py", "5 bộ màu kinh dị, vùng tối vẫn còn chi tiết", "Tự viết"),
    ("Hiệu ứng", "Mưa, sương, sấm chớp", PS + "/…/atmosphere.py", "SUA", "fx/weather.py", "Sương theo chiều sâu, mưa chỉ ngoài cửa sổ, chặn quá 3 chớp/giây", "Tự viết"),
    ("Hiệu ứng", "Cửa tự mở đúng phối cảnh", "–", "THIEU", "fx/haunt.py Door", "Viết mới: tính bản lề từ 4 góc cửa trong ảnh", "Tự viết"),
    ("Hiệu ứng", "Đồ vật tự di chuyển, ghế đung đưa", "–", "THIEU", "fx/haunt.py Thing", "Viết mới; đồ lớn cần ảnh nền sạch kèm theo", "Tự viết"),
    ("Hiệu ứng", "Bóng người lướt qua", "–", "THIEU", "fx/haunt.py Shadow", "Viết mới", "Tự viết"),
    ("Hiệu ứng", "VHS, nhiễu, méo khí, quang sai", SK + " horror-visual-effects", "NGUYEN", "fx/vfx.py", "11 hiệu ứng ống kính và băng", "Tự viết"),
    ("Âm thanh", "Giọng Anh-Mỹ", "Kokoro-82M, ghim 1939ad2", "THIEU", "audio/voice_en.py", "Nguồn chỉ có giọng Việt. 20 giọng Mỹ có sẵn, không nhân bản người thật", "Apache-2.0"),
    ("Âm thanh", "Giọng sợ, thì thầm, điện thoại, sau cửa", VY + " studio/skills/emotional-voice-acting", "NGUYEN", "gọi tại chỗ", "Không chép, không sửa", "Tự viết"),
    ("Âm thanh", "21 loại tiếng động", SK + " horror-sound-design", "NGUYEN", "audio/hsfx.py", "Tổng hợp bằng toán, không mẫu thu", "Tự viết"),
    ("Âm thanh", "10 loại nhạc kinh dị", SK + " horror-music-composer", "NGUYEN", "audio/hmusic.py", "Tổng hợp bằng toán", "Tự viết"),
    ("Âm thanh", "Trộn, hạ nền dưới lời, master −14 LUFS", PS + "/…/mix_master.py", "SUA", "audio/mix.py", "Đặt tiếng theo cảnh, đo độ rõ từng câu", "Tự viết"),
    ("Dựng phim", "Kịch bản dữ liệu, timeline, ghép phim", P5 + "/studio.py", "SUA", "horror.py", "Phim dài: từng cảnh một tệp, ghép không mã hoá lại", "Tự viết"),
    ("Dựng phim", "Kiểm shot list, liên tục", PS + "/…/shot_check.py, continuity_check.py", "SUA", "qa/rules.py", "Bắt lỗi trước khi render: thiếu ảnh, nhảy cỡ cảnh, sai trục, thoại quá dài", "Tự viết"),
    ("Song song", "Chia cảnh cho nhiều máy GitHub Actions", VY + " cine3d-v2.yml (ý tưởng)", "THIEU", ".github/workflows/horror-studio.yml", "Tối đa 8 máy, nhóm riêng, chỉ dựng phim khi bấm tay", "Tự viết"),
    ("QA", "Đo hình, đứng khung, tối, môi, chớp", P5 + "/engine/qa.py", "SUA", "qa/measure.py", "Ngưỡng cho phim tối; đo chớp theo WCAG 2.3.1 rút gọn", "Tự viết"),
    ("QA", "Tự sửa lỗi rồi dựng lại", P5 + "/studio.py (dựng lại 1 lần)", "SUA", "horror.py REPAIRS", "7 lỗi có cách sửa, tối đa 3 lần, giữ bản tốt nhất", "Tự viết"),
    ("QA", "Kiểm phim hoàn chỉnh", PS + "/…/film_qa.py", "SUA", "qa/final.py", "30 khung/giây; hù phải trúng điểm cắt; không tự cho PASS", "Tự viết"),
]
NAMES = dict(NGUYEN="Dùng nguyên trạng", SUA="Đã sửa, đã tích hợp", THIEU="Nguồn thiếu, đã viết mới", CHUA="Chưa chuyển")
