# Skills, models và giấy phép (2026-12-10)

## Skills dùng cho sản xuất video
| Skill | Nguồn | Vai trò |
|---|---|---|
| `vieneu-tts` | claude.ai skill đồng bộ (anthropic-skills) | Giọng Việt offline, QA tự động, SRT/timeline |
| `srt-whiteboard-animation` | github geeklee/srt-whiteboard-animation @ `696a7243` (MIT), cài vào `~/.claude/skills` | Animation whiteboard từ SRT |
| `lemo-opuscar` / `lemo-opuscar-video` | github lemomo-ai/lemo-opuscar @ `439b98af` | Phim 99 style, Kokoro, sampler, mix/mux |
| `whiteboard-animation-autopilot-ultra` | claude.ai skill | Hướng dẫn quy trình whiteboard |

## Models (cache HuggingFace, pin trong `versions.lock`)
| Model | Kích thước | Giấy phép | Thương mại |
|---|---|---|---|
| VieNeu-TTS v3 Turbo (fp32 + int8 ONNX) + MOSS-Audio-Tokenizer-Nano | ~680 MB | Apache-2.0 | ✅ (ghi công) |
| Kokoro v1.0 ONNX + voices | ~340 MB | Apache-2.0 | ✅ |
| Chatterbox (ResembleAI) | ~3 GB | MIT | ✅ (có watermark Perth) |
| ACE-Step 1.5 turbo + VAE + Qwen3-Embedding-0.6B + 5Hz-LM-1.7B | ~10 GB | MIT | ✅ |
| faster-whisper medium + small (Systran) | ~1.5 GB + 0.5 GB | MIT | ✅ |
| Lemo instruments (1.4 GB) | — | CC0; Salamander piano CC BY 3.0; MuldjordKit CC BY 4.0 | ✅ (ghi công 2 bộ CC BY) |
| edge-tts vi-VN (online) | — | dịch vụ Microsoft | ✅ theo quyết định của chủ sở hữu 2026-12-10 |

**Không dùng**: giọng VieNeu v2 (`Binh/Tuyen/Vinh/Doan/Ly/Ngoc`, CC BY-NC); Kokoro cho tiếng Việt.

## Runtime
| Thành phần | Phiên bản | Vị trí |
|---|---|---|
| FFmpeg | 9.0.2 static (imageio-ffmpeg 0.8.2) | `$FFMPEG9` |
| Chatterbox venv | Python 3.11, torch 2.6.0+cpu, setuptools<81 | `$CHATTERBOX_PY` |
| ACE-Step venv | Python 3.11, torch 2.10.0+cpu, transformers 4.57.6 | `$ACESTEP_PY` |
| Lemo venv | kokoro-onnx 0.6.1, faster-whisper 1.2.1, onnxruntime 1.32.0 | `$LEMO_PY` |
| VieNeu venv | vieneu 3.8.7 (lean, no torch) | `~/.vieneu-tts` |
