# Tích hợp: Remotion, Lemo-Opuscar, FFmpeg

Các công thức dưới đây đã chạy thật ngày 07/12/2026 (Remotion 4.0.548, Lemo-Opuscar `439b98a`, FFmpeg 6.1 và 9.0).

## Đầu ra của `script` (một thư mục)

| File | Dùng cho |
|---|---|
| `narration.wav` | 48 kHz, 16-bit (hoặc 24-bit), mono (hoặc `--stereo`), −16 LUFS, true peak ≤ −1,5 dBTP, có nhãn AI trong metadata |
| `narration.mp3` | 128 kbps mono / 192 kbps stereo, 48 kHz, ID3 có nhãn AI |
| `segments/seg_NNN.wav` | từng đoạn đã cắt lặng, để dựng lại thủ công |
| `timeline.json` | `fps`, `durationSec`, `durationInFrames`, `scenes[]`, `segments[]` (start/end giây, `startFrame`, `durationInFrames`), `captions[]` |
| `captions.srt` / `captions.vtt` | phụ đề giữ chữ số như kịch bản gốc (150k, 0912…) |
| `qa_report.json` / `qa_report.md` | kết quả QA từng đoạn và toàn file |
| `manifest.json` | commit model, phiên bản, seed, sha256 file xuất, nhãn AI |
| `.cache/` | đoạn đã sinh; chạy lại chỉ sinh đoạn đổi chữ/giọng/thông số |

Thời gian trong `timeline.json` là vị trí mẫu thật trong `narration.wav` (đã kiểm: lệch 0 ms sau khi Remotion render).

## Remotion

```bash
python vieneu_tts.py script kichban.txt -o voice_out --remotion-public ./my-video/public
# → my-video/public/voice/{narration.wav,narration.mp3,timeline.json,captions.srt,captions.vtt}
```

Mẫu `templates/remotion/Root.tsx` + `NarrationVideo.tsx`:

```tsx
import timeline from "../public/voice/timeline.json";
<Composition id="Narration" component={NarrationVideo}
  durationInFrames={timeline.durationInFrames} fps={timeline.fps} width={1280} height={720} />
// trong component:
<Audio src={staticFile("voice/narration.wav")} />
{timeline.scenes.map(s => <Sequence from={s.startFrame} durationInFrames={s.endFrame - s.startFrame}>…</Sequence>)}
```

- `--fps` của vieneu-tts phải bằng `fps` của Composition (mặc định 30).
- Cần `"resolveJsonModule": true` trong tsconfig để import JSON.
- Render khi không tải được Chrome của Remotion: `npx remotion render src/index.ts Narration out.mp4 --browser-executable=<chrome-headless-shell>`.
- Giấy phép Remotion: miễn phí cho cá nhân và công ty ≤3 nhân viên; lớn hơn cần Company License.

## Lemo-Opuscar

Lemo-Opuscar có sẵn TTS tiếng Anh (Kokoro) và tiếng Trung (edge-tts, cần mạng), chưa có tiếng Việt. vieneu-tts thay đúng bước đó, cùng giao diện `lines.json` → `<id>.wav` + `dur.json`:

```bash
# lines.json = [{"id":"l01","text":"Hà Nội, sáu giờ sáng.","voice":"Thiện Minh","speed":1.0}, ...]
python vieneu_tts.py lines lines.json <film>/voices --asr
```

- `voice` là tên giọng VieNeu (xem `voices`), không phải tên Kokoro. Bỏ trống thì dùng `--voice` hoặc giọng mặc định.
- `speed` (0,8–1,25) đổi nhịp mà giữ cao độ. `asr_check.py` của Lemo không hỗ trợ tiếng Việt: dùng `--asr` của vieneu-tts.
- Trong `mix.py` của phim: `templates/lemo/place_lines.py` đặt câu thoại theo giây vào bản mix 48 kHz stereo; Lemo khuyên nén giọng rồi để giọng cao hơn nhạc khoảng 10 dB.
- Bước cuối giữ nguyên: `LEMO_COLOR=bt709 sh core/render/mux.sh video.mp4 mix.wav film.mp4 30 0` (cần FFmpeg ≥7; đã chạy: −14,3 LUFS, đỉnh −1,5 dBFS, đúng 12,000 s).

## FFmpeg

Lệnh `mix` gói sẵn chuỗi thường dùng:

```bash
python vieneu_tts.py mix --narration voice_out/narration.wav --music nhac.mp3 --video hinh.mp4 --out phim.mp4
```

- Nhạc tự lặp cho đủ dài, hạ `--music-db` (mặc định −12 dB với nhạc đã master khoảng −14 LUFS), tự hạ thêm khoảng 8 dB khi có giọng (sidechaincompress).
- Master 2 lượt về `--lufs` (mặc định −14, chuẩn YouTube/TikTok/Facebook), true peak ≤ −1 dBTP, video copy nguyên, audio AAC 192k 48 kHz, nhãn AI trong metadata.
- Đã đo: −14,04 LUFS, −2,54 dBTP; giọng cao hơn nhạc khoảng 13 dB khi nhạc chưa hạ, khoảng 21 dB khi đang hạ.

Tự làm bằng FFmpeg thuần:

```bash
# ghép giọng vào video có sẵn tiếng gốc, hạ tiếng gốc khi có giọng
ffmpeg -i video.mp4 -i narration.wav -filter_complex \
 "[0:a]volume=-10dB[bg];[bg][1:a]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=400[d];[d][1:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k out.mp4
# đốt phụ đề vào hình
ffmpeg -i out.mp4 -vf "subtitles=captions.srt:force_style='FontName=Inter,FontSize=22'" -c:a copy out_sub.mp4
```
