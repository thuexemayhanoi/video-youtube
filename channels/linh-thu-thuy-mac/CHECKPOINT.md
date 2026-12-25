# CHECKPOINT · Linh Thú Thủy Mặc · 30 short thủy mặc có thoại (2026-12-15)

## Đã nghiệm thu
1. 31 rig thủy mặc có bộ phận `jaw` (30 linh thú + người đi núi) do Opus 5.5 vẽ: `rigs/ink-talk/`. Hàm đi theo đầu, mở theo đường bao âm lượng từng câu.
2. 30 storyboard có thoại (`storyboards-talk/`): 9–11 câu/clip, người kể + linh thú + người đi núi; người kể nói rõ phần nào là kênh sáng tác.
3. Giọng VieNeu-TTS v3 Turbo (Apache-2.0, offline): người kể "Thiền Tâm Đức" (30 short này; từ 2026-12-25 người kể là MC nữ Thu Hà, xem `CLAUDE.md`), người đi núi "Xuân Vĩnh" (cố định cả series), linh thú chọn 1 trong 7 giọng theo tính cách (`ytstudio/talk.py: CREATURE_VOICES`).
4. Biểu cảm: gật theo nhịp nói, ngẩng khi hỏi, hất khi kêu, nghiêng đầu khi nghe. Phông thủy mặc, tuyết/sương/mưa, nhạc gảy + gió tự tổng hợp, phụ đề màu theo người nói.
5. Dựng: GitHub Actions `talk-render.yml` (song song nhiều máy, ~3,5 phút/clip) + máy cloud. QA 30/30 PASS: 52,2–54,5 s, 1080×1920 BT.709, −14,2…−14,8 LUFS, đỉnh ≤ −1,1 dBFS, phụ đề đủ câu, không khung đen (`ledger/QA_THUY_MAC_THOAI_30.csv`).
6. SEO YouTube do Opus viết (`seo/`), metadata.json mỗi clip: title có từ khóa linh thú, nhãn nội dung AI, privacy private.
7. Chi phí Claude API thực tế: 14,11 USD (`ledger/COST_THUY_MAC_THOAI.json`; 0,68 USD là ước tính cho 7 storyboard bị ngắt không lưu usage).

## Giới hạn đã biết
- Khẩu hình mở/khép theo âm lượng, chưa theo âm vị. Rig cắt khớp nên chuyển động hơi cứng.
- 14/30 linh thú dùng giọng "Thái Sơn".

## Phiên sau
- Phim dài: dùng lại `rigs/ink-talk/`, `ytstudio/talk.py`; chỉ vẽ rig mới cho linh thú mới.
- Dựng: `gh workflow` talk-render với `keys` nhóm cách nhau bằng `|`; không dựng trên máy cloud 4 vCPU (27 phút/clip khi 3 luồng).
