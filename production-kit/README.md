# Production Kit — whiteboard / Lemo / audio (lưu trữ lâu dài)

Container cloud là tạm thời: `~/.claude/skills`, `~/lemo-opuscar`, `/root/video-kit` sẽ mất khi phiên kết thúc.
Thư mục này + Google Drive là nơi lưu lâu dài. Phiên mới: `bash production-kit/install.sh && . production-kit/env.sh` — xem `AGENT.md`, `SKILLS.md`, `versions.lock`.

## Môi trường đã kiểm kê (2026-12-10)
| Thành phần | Giá trị |
|---|---|
| OS / CPU / RAM / GPU | Ubuntu 24.04 · 4 vCPU Xeon 2.1 GHz · 15 GiB · **không GPU** |
| Python / Node / npm | 3.13.18 / 22.23.5 / 10.9.9 |
| FFmpeg | hệ thống 6.1.1 (giữ nguyên) + **9.0.2** riêng `$FFMPEG9` (libass, x264, loudnorm, sidechaincompress) |
| Chromium | Playwright, /opt/pw-browsers |

## Danh mục công cụ (registry)
| Công cụ | Trạng thái | Ghi chú |
|---|---|---|
| srt-whiteboard-animation | ✅ cài, pin `696a7243` | MIT. venv riêng. Bản gốc không sửa |
| Lemo-Opuscar | ✅ core + voice + music, pin `439b98af` | 99 style giữ nguyên; 1.4 GB nhạc cụ |
| VieNeu-TTS v3 Turbo | ✅ đã test | Giọng Việt offline, Apache-2.0 |
| Kokoro ONNX | ✅ đã test | Chỉ tiếng Anh |
| Chatterbox | ✅ đã test | Giọng nhân vật Anh, chậm trên CPU |
| ACE-Step 1.5 | ✅ đã test | Nhạc nguyên bản, chạy qua `tools/acestep_cpu.py` |
| faster-whisper medium | ✅ đã test | `tools/autosub.py` phụ đề tự động |
| FFmpeg 9.0.2 | ✅ đã test | `$FFMPEG9` |
| Local Audio Lab + Foley | ✅ | `audio-lab/`, SFX procedural |
| edge-tts (vi-VN) | ✅ qua proxy | Được chủ sở hữu duyệt dùng thương mại |
| ytstudio (repo này) | ✅ | Claude API viết kịch bản, GitHub Actions render, Drive qua MCP |
| Image generator (sd.cpp + FLUX.2 klein 4B) | ✅ đã test, pin `1f84309` | MIT + Apache-2.0, CPU, không API key. `install.sh imagegen`, `$LEMO_GEN_IMAGE`; xem `toon/imggen/README.md` |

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
