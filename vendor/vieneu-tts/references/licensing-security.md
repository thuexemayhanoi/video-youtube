# Kiểm tra bảo mật, phụ thuộc và giấy phép — 07/12/2026

Phạm vi: `pnnbao97/VieNeu-TTS` commit `e5013a1` (06/12/2026, gói PyPI `vieneu==3.8.7`) và skill `offline-voice` trong `notivn/AIEV` commit `e40fe03` (09/10/2026). Đây là ghi chép kỹ thuật, không phải tư vấn pháp lý.

## 1. Giấy phép (dùng thương mại)

| Thành phần | Giấy phép | Thương mại | Ghi chú |
|---|---|---|---|
| Mã nguồn VieNeu-TTS (`vieneu` 3.8.7) | Apache-2.0 | Được | Giữ LICENSE + NOTICE khi phân phối lại mã |
| Trọng số `pnnbao-ump/VieNeu-TTS-v3-Turbo` @ `b5daee7` | Apache-2.0 (model card) | Được | Kiến trúc tự thiết kế, train từ đầu; repo có LICENSE + NOTICE |
| Codec `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX` @ `ceff0d0` | Apache-2.0 (model card) | Được | Repo không kèm file LICENSE, chỉ khai báo trên model card |
| 25 giọng có sẵn v3 Turbo (`voices_v3_turbo.json`) | Không ghi riêng → theo gói Apache-2.0 | Được về giấy phép | Không có thông tin đồng ý của người lồng tiếng gốc (xem rủi ro) |
| 6 giọng v2 (`voices.json`: Binh, Tuyen, Vinh, Doan, Ly, Ngoc) | **CC BY-NC 4.0** | **Không** | Skill chỉ chạy `mode="v3turbo"`, không bao giờ nạp bộ này |
| `sea-g2p` (phiên âm) | Apache-2.0 | Được | Cùng tác giả |
| `onnxruntime` MIT, `numpy`/`scipy`/`soundfile`/`numba` BSD, `librosa` ISC, `gradio` Apache-2.0 | Thoáng | Được | |
| `soxr` | LGPL-2.1+ | Được | Liên kết động, không sửa → không lây giấy phép |
| `certifi`, `orjson`, `tqdm` | MPL-2.0 (một phần) | Được | Copyleft mức file, không sửa → không ảnh hưởng |
| `faster-whisper` 1.2.1 + whisper large-v3-turbo / small (CT2) | MIT | Được | Chỉ dùng để QA, không nằm trong audio xuất ra |
| FFmpeg | LGPL/GPL tùy bản build | Được | Chỉ gọi như công cụ; file xuất ra không bị giấy phép FFmpeg ràng buộc |
| Remotion 4.x | Remotion License | **Có điều kiện** | Miễn phí cho cá nhân, công ty ≤3 nhân viên, tổ chức phi lợi nhuận; công ty lớn hơn cần Company License |
| Lemo-Opuscar | Mã MIT; tài liệu CC BY-NC 4.0 + quyền bổ sung làm phim | Phim làm ra thuộc người dùng, kể cả thương mại | |
| AIEV / skill `offline-voice` | MIT | Được | Skill này chỉ học bài học, không chép mã |

Kết luận: đường chạy của skill (v3 Turbo ONNX trên CPU + codec MOSS + 25 giọng v3) dùng thương mại được về mặt giấy phép, với hai điều kiện vận hành: không dùng giọng v2, và với Remotion thì kiểm tra quy mô công ty.

## 2. Rủi ro còn lại (không phải giấy phép phần mềm)

1. **Nguồn dữ liệu huấn luyện không kiểm chứng được.** Model card ghi dataset `pnnbao-ump/VieNeu-TTS-10k-ENVI`, nhưng dataset này không công khai (HuggingFace trả 401). Không xác minh được quyền của ~10.000 giờ thoại đã dùng.
2. **Danh tính giọng có sẵn.** Không có tài liệu nói 25 giọng v3 lấy từ ai và có đồng ý thương mại hay không. Với dự án lớn hoặc khách hàng khó tính: dùng giọng nhân bản từ người lồng tiếng có hợp đồng.
3. **Nhân bản giọng người thật.** Giọng nói là dữ liệu cá nhân. Skill bắt buộc cờ `--i-have-consent`; chỉ nhân bản giọng của chính mình hoặc người đã đồng ý bằng văn bản.
4. **Luật Trí tuệ nhân tạo 134/2025/QH15** (hiệu lực 01/03/2026): âm thanh do AI tạo phải được đánh dấu ở định dạng máy đọc và/hoặc gắn nhãn khi đưa ra công chúng. Skill ghi nhãn AI vào metadata WAV (RIFF INFO) và MP3 (ID3 `comment`), cùng `manifest.json` và `timeline.json` (`aiGenerated: true`). Nhãn hiển thị cho người xem (ví dụ dòng chữ trong phim hoặc phần mô tả video) vẫn là việc của người phát hành.

## 3. Bảo mật

| Hạng mục | Kết quả |
|---|---|
| `pip-audit` trên 82 gói đã cài | Không có lỗ hổng đã biết |
| `bandit` (src/vieneu, vieneu_utils, apps) | 0 lỗi mức cao; ~30 cảnh báo mức trung bình |
| B615 — tải HuggingFace không khóa revision (20+ chỗ) | **Đã xử lý trong skill**: tải đúng commit SHA, so sha256 từng file với HuggingFace, chạy với `HF_HUB_OFFLINE=1` và thư mục model cục bộ |
| B104 — server bind `0.0.0.0` (`serve.py`, Gradio) | Skill không chạy server/web UI |
| `trust_remote_code=True` | Chỉ ở nhánh PyTorch/GPU, giới hạn đúng repo MOSS; nhánh ONNX/CPU của skill không chạm tới |
| Pickle / `torch.load` | Không gặp trên đường ONNX; `np.load` để mặc định `allow_pickle=False`; file `.pt` trong `assets/samples` là di sản v2, không được nạp |
| `add_voice(save=True)` / `save_voices()` | Ghi đè `voices_v3_turbo.json` trong site-packages → skill luôn dùng `save=False` |
| Phụ thuộc thừa | `gradio`, `fastapi`, `uvicorn` là phụ thuộc cứng của gói nhưng không bao giờ được import; skill không mở cổng mạng nào |
| AIEV `.claude/settings.json` | Cho phép rộng `curl:*`, `python:*`, `pip:*`; chặn đọc `.env`, `~/.ssh`. Skill offline-voice chỉ là Markdown, không chứa mã chạy hay bí mật |

Cài đặt dùng `requirements.lock` khóa phiên bản và **hash** của cả 83 gói (`--require-hashes`).

## 4. Skill `offline-voice` của AIEV: phần còn đúng, phần đã cũ

Còn đúng và được giữ: phân tích giấy phép (bẫy giọng v2 CC BY-NC); không gọi `save_voices`; stdout chỉ cho giao thức JSON (thư viện C in thẳng vào fd 1); đo thời lượng bằng file thật, không ước theo số chữ; đọc vùng miền theo vị trí trong mô tả ("Nam" vừa là giới tính vừa là miền); mẫu nhân bản 3–8 giây.

Đã cũ so với `vieneu` 3.8.7:

- Nhân bản giọng **không còn cần torch**: speaker encoder + denoiser chạy ONNX (đã thử: độ giống giọng mẫu 0,90 so với 0,26–0,52 của giọng khác).
- 25 giọng, mặc định **Hải Đăng** (không còn 14 giọng, mặc định Phạm Tuyên). Tên cũ vẫn chạy qua `aliases`.
- `style=` bị bỏ qua trên v3 Turbo: phong cách nằm sẵn trong giọng.
- Watermark Perth là **tùy chọn** (`vieneu[watermark]`, cần torch); mặc định `watermarker=None`. Skill thay bằng nhãn AI trong metadata.
- Có bản backbone **int8** (`onnx_int8`): trên CPU có VNNI nhanh hơn fp32 (đo trên 2 vCPU Xeon: RTF 0,66 so với 1,1).
