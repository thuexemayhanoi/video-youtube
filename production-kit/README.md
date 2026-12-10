# Production Kit — whiteboard / Lemo / audio (lưu trữ lâu dài)

Container cloud là tạm thời: `~/.claude/skills`, `~/lemo-opuscar`, `/root/video-kit` sẽ mất khi phiên kết thúc.
Thư mục này + Google Drive là nơi lưu lâu dài. Phiên mới: `bash production-kit/install.sh` (thêm `WITH_LEMO=1` nếu cần Lemo).

## Môi trường đã kiểm kê (2026-12-10)
| Thành phần | Giá trị |
|---|---|
| OS / CPU / RAM / GPU | Ubuntu 24.04 · 4 vCPU Xeon 2.1 GHz · 15 GiB · **không GPU** |
| Python / Node / npm | 3.13.18 / 22.23.5 / 10.9.9 |
| FFmpeg | 6.1.1 (có libass, loudnorm, ebur128, sidechaincompress). Lemo khuyến nghị 7+ |
| Chromium | Playwright, /opt/pw-browsers |

## Danh mục công cụ (registry)
| Công cụ | Trạng thái | Ghi chú |
|---|---|---|
| srt-whiteboard-animation | ✅ cài, pin `696a7243` | MIT. venv riêng: opencv, numpy, av, Pillow. Bản gốc không sửa |
| Lemo-Opuscar | ✅ core, pin `439b98af` | 99 style. Tầng voice/music chưa cài |
| Local Audio Lab (handoff) | ✅ bản trial | `audio-lab/`. Nhạc/foley procedural tự tạo, ducking, master |
| ytstudio (repo này) | ✅ | Claude API viết kịch bản, GitHub Actions render, Drive qua MCP |
| edge-tts (vi-VN) | ⚠️ chặn trong container (403) | Chạy được trong GitHub Actions; **quyền thương mại chưa rõ → HOLD** |
| Kokoro | ⛔ không cài | Chỉ tiếng Anh — handoff cấm ép đọc tiếng Việt |
| Whisper ASR, Chatterbox, ACE-Step, Remotion | ⛔ chưa cài | Nặng / cần duyệt |
| Image generator line-art | ❌ thiếu | Hiện vẽ bằng code (`draw_scenes.py`) |

## Quy trình whiteboard đã kiểm chứng
1. SRT tiếng Việt → `make_annotations.py` (chia cảnh theo câu, map cue → vùng vẽ).
2. `draw_scenes.py` → line-art 16:9 + 9:16 (giấy #F5EBD7, mực (58,58,58), không chữ).
3. Render từng cảnh: `render_stream_whiteboard.py <png> <ann> <out> assets/hand-clean.png --fps 30 --cap-long-edge 1920`
   (mặc định của skill là 60 fps / 1080 px — phải ghi đè).
4. `merge_scenes.py` → picture lock. `build_audio_manifest.py` → voice + score −6 dB ducked + SFX → loudnorm −14 LUFS / −1.5 dBTP.
5. Burn phụ đề, xuất MP4, tải lên Drive qua MCP.

`hand-clean.png`: bản tay cầm bút đã xoá chữ thương hiệu tác giả trên thân bút (dẫn xuất từ asset MIT © 2026 江哥是老登啊).
`render_annotation_preview_linux.py`: bản sửa font Windows → DejaVu (lỗi gốc trên Linux).

Xem `CHECKPOINT.md` cho kết quả QA, lỗi đã biết và việc tiếp theo.
