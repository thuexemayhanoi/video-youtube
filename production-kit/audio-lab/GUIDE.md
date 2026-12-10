# Local Audio Lab cho Lemo-Opuscar

Bản thử, chưa bật cho sản xuất. Workflow cũ và bộ phong cách không đổi. Chỉ thêm âm thanh sau khi đã khóa hình. Không đăng YouTube và không dùng API trả phí hoặc gửi thoại đến dịch vụ online. Các lệnh ví dụ dưới đây chạy trên máy chứa thư viện Lemo-Opuscar.

## Chạy trên bản sao

1. Từ thư mục giải nén, chỉ đúng **thư viện đầy đủ** đang dùng trong Claude/Codex (thư mục có `core/`, `styles/` và `AGENTS.md`). Đóng tác vụ đang ghi vào thư viện trước khi sao lưu.
2. Chạy lệnh với ba đường dẫn khác nhau:

```sh
python3 prepare_trial.py --source /path/to/lemo-opuscar \
  --trial /path/to/lemo-opuscar-audio-trial \
  --backup /path/to/lemo-opuscar-before-audio.tar.gz
```

Lệnh giữ nguyên bản gốc, kiểm tra từng file dưới `styles/`, tạo và xác minh backup trước khi vá tệp skill **của bản sao**. Cache, Git, môi trường Python và Node không vào backup; chúng không phải bộ style hay source. Quay lại bản gốc là đủ để bỏ thử nghiệm. Không cài chồng Python hay FFmpeg. Nếu máy đã dùng Kokoro qua Lemo thì dùng đúng Python trong venv đang có, và đúng voice pack đã được kiểm checksum. Nếu chưa có, xem `core/tts/KOKORO-SOURCES.md` và `tools/assets.json` của thư viện; chỉ bổ sung runtime/model thực sự thiếu, không bật Edge TTS.

3. Khóa hình thành MP4/H.264 không audio. Chuẩn bị cue JSON và audio local đã duyệt ở cùng thư mục dự án.
4. Chạy mixer từ bản thử, với Python môi trường của skill. Ví dụ:

```sh
/path/to/lemo-opuscar/.venv/bin/python \
  /path/to/lemo-opuscar-audio-trial/tools/local-audio/mix_local.py \
  --video picture-lock.mp4 --manifest manifest.json --out audio-QA
```

Lệnh ghi MP4, SRT rời, ba track âm thanh, track nhạc đã hạ, cue log và provenance vào **thư mục mới**. Trả lỗi nếu file thiếu/quá cue, không tự rút ngắn thoại; không ghi đè. FFmpeg dùng sidechain riêng lời thoại, không lấy hiệu ứng làm tín hiệu hạ nhạc. Master dùng luồng chuẩn Lemo; hình gốc được ghép lại không mã hóa và được kiểm SHA-256 bitstream. Mọi audio ngoài Kokoro stock phải là file local có SHA-256, nguồn/giấy phép, xác nhận dùng thương mại, và ghi công khi cần. Trường `commercial_ok` là quyết định kiểm bản quyền do người làm phim ghi lại, không phải máy tự cấp quyền.

## Dữ liệu vào

`manifest.json` gồm `schema: 1`, `duration` tính bằng giây (tối đa 20 phút/lượt), `speech_engine: "kokoro-en"` hoặc `"approved-local-wav"`, và ba danh sách `lines`, `music`, `sfx`. Các assets là object theo ID, mỗi object có `path`, `license`, `source`, `sha256`, `commercial_ok`, `credit`. Ví dụ tạo file mẫu bằng `python make_assets.py` từ thư mục pilot; script sinh nhạc và foley nguyên gốc, không tải gì. Với Kokoro: mỗi line có `id,t,until,speaker,text,voice,lang,speed`. Với WAV đã duyệt: dùng `asset` thay cho `voice,lang,speed`. Mốc `t` của nhạc và SFX lấy từ timeline cảnh; dùng `core/render/events.mjs` để đối chiếu. Không clone giọng nếu chưa có quyền phù hợp.

## Trước khi bật hàng loạt

- Chạy một phim thật, không phải fixture, trên máy định sản xuất. Kiểm tra cấu trúc và hash tất cả style trên chính phiên bản đang dùng. Render thêm một mẫu 2D và một mẫu 3D nếu loạt có 3D; 99 style không đồng nghĩa 99 lượt render đã kiểm thử.
- Nghe loa điện thoại/tai nghe, kiểm tên riêng từng lời, giọng có đủ cảm xúc và phân biệt nhân vật; SFX đúng hành động, nhạc không lấn thoại. Kiểm tra timestamp, phụ đề, LUFS/true peak và danh sách nguồn asset. Với video 8–15 phút, đo RAM và thời gian thực tế trước.
- Nếu cần xuất bản YouTube, xác minh quyền giọng/nhạc/hình riêng, và khai báo nội dung tổng hợp khi nền tảng yêu cầu. Mã nguồn mở không bảo đảm vô hiệu Content ID hay bảo đảm kiếm tiền.
