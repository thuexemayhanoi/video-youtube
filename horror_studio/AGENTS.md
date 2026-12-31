# AGENTS.md: phim trường kinh dị Mỹ (`horror_studio/`)

1. **Phạm vi.** Chỉ sửa trong `horror_studio/` và `.github/workflows/horror-studio.yml`. Không sửa pipeline cũ, không đẩy tệp vào các hàng đợi (`*-queue/`, `tasks/inbox/`, `*/jobs/`): chúng tự khởi động render. Đọc README, TEST_REPORT và PLAN của phim (nếu có) trước khi làm.
2. **Nguồn sự thật.** Phim là `films/<ID>/build_film.py`; `film.json`, `asset_matrix.json` và tệp Excel là đầu ra, không sửa tay. Kiểm kê sửa ở `docs/inventory.py`. Sau khi sửa: chạy `build_film.py`, `tools/build_matrix.py`, `horror.py check`.
3. **Ảnh AI.** Không tạo hàng loạt khi chủ repo chưa duyệt. Thứ tự bắt buộc: ảnh cận gốc của từng nhân vật → chủ repo duyệt khuôn mặt → các ảnh còn lại lấy ảnh gốc làm tham chiếu. Ghi công cụ và điều khoản thương mại vào Matrix. Ảnh chân dung: quay ba phần tư, mặt cao từ 400 điểm ảnh, đủ tóc, nền trơn; đưa qua `tools/cast_actor.py` rồi chép `box` vào `CAST`.
4. **Cửa và đồ vật.** Toạ độ trong `SETS` là dự kiến, có cờ `measure`. Có ảnh thật thì đo lại 4 góc rồi bỏ cờ; `check` sẽ chặn nếu quên.
5. **Giới hạn thật.** Mặt quay về máy tối đa 7 độ, ra xa 20 độ. Người toàn thân chỉ dùng khi thấp hơn khoảng nửa khung hình. Chưa có bàn tay cầm nắm, chưa có hai người chạm nhau. Viết cảnh né những việc này, đừng dựng rồi mới sửa.
6. **Máy.** Chỉ một việc nặng mỗi lúc trên máy 8 GB. Không GPU, không API trả phí, không tải mô hình ngoài `setup_models.py`.
7. **An toàn.** Không quá 3 chớp mỗi giây. Không máu me, không cảnh trẻ em bị hại, không người thật, không nhân bản giọng. Thẻ cuối phim luôn có dòng công bố AI.
8. **QA.** Máy chỉ được nói READY-FOR-REVIEW hoặc HOLD. PASS là của người xem, mục tiêu từ 8/10 ở mọi trục: đúng người, khẩu hình, diễn, cơ thể, ánh sáng, bối cảnh, âm thanh, nhịp sợ. Dưới 8 thì HOLD và ghi lỗi. Không báo xong khi chưa mở phim xem.
9. **Trước khi push.** `python tests/test_horror.py` phải đạt; test cuối cùng chặn mọi thay đổi ngoài phạm vi. Không commit video cảnh, mô hình, khoá hay token. Kịch bản, prompt và Matrix của phim (`films/*`, trừ DEMO) đã bị `.gitignore` chặn vì repo công khai; đừng dùng `git add -f`.
10. **Dựng phim đầy đủ** chỉ khi chủ repo duyệt.
