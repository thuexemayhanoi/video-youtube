# Cine3D · Opus3D — bộ kit phim hoạt hình 3D cổ tích Việt (cine3d/opus3d)

Bộ công cụ dựng phim 3D **hoàn toàn bằng code** trên nền [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) (three.js + Chromium headless + FFmpeg):
một kịch bản → **5 phong cách điện ảnh** chỉ bằng `?style=…`, nhân vật/chuyển động/trang phục/bối cảnh dùng lại, render song song nhiều tác nhân,
không tạo ảnh AI từng khung, không API trả phí. Giọng Việt offline (VieNeu-TTS), nhạc ACE-Step (đã có trong `music/`) hoặc tổng hợp ngũ cung.

> Thư mục độc lập `cine3d/opus3d/`: **không** đụng `toon/` (Toon Universe), `production-kit/` hay engine Cine3D ở `cine3d/` (phiên song song).
> Dùng chung `~/lemo-opuscar` (pin `439b98af`). Khác biệt chính so với `cine3d/`: giọng Việt VieNeu, nhạc ngũ cung/đàn tranh, font tiếng Việt,
> nhân vật & bối cảnh cổ tích Việt, hàng đợi render đa tác nhân có checkpoint, cầu Blender Cycles, danh mục + grade OPUSCAR 98.

> **Agent viết kịch bản đọc [AGENTS.md](AGENTS.md) trước.**

## Bắt đầu nhanh (phiên mới)

```sh
sh cine3d/opus3d/install.sh            # lemo + ffmpeg 7 + giọng Việt + tài sản CC0/OFL + Blender bpy (lần đầu ~10–15 phút)
. cine3d/opus3d/env.sh                 # PATH, LIB, LEMO_ANGLE=swiftshader (máy không GPU)
cd cine3d/opus3d
# xem nhanh 1 khung của phim mẫu ở 5 phong cách
for s in stylized lowpoly cel clay photoreal; do (cd $LIB && node core/render/still.mjs $CINE3D/films/cay-khe 16 --q "style=$s" --out /tmp/look --prefix ${s}_); done
```

Sản xuất trọn một phim (ví dụ phim mẫu 36 s `films/cay-khe`):

```sh
cd cine3d/opus3d/films/cay-khe
vtts synth script.md --cast cast.json --voice "Thiện Minh" -o voice --name cay-khe --lemo --fps 24   # giọng (QA PASS)
$LEMO_PY prep.py                                                   # độ dài câu, khẩu hình, phụ đề .srt
(cd $LIB && node core/render/events.mjs $CINE3D/films/cay-khe --q 'q=draft')   # cue âm thanh từ hình
for s in stylized lowpoly cel clay photoreal; do $LEMO_PY mix.py $s; done        # nhạc + giọng + foley → out/mix_<style>.wav
cd ../..
node tools/render_queue.mjs plan films/cay-khe --styles stylized,lowpoly,cel,clay,photoreal
node tools/render_queue.mjs work films/cay-khe --agent A1 &        # chạy bao nhiêu tác nhân tùy CPU (mỗi tác nhân ~1 GB RAM)
node tools/render_queue.mjs work films/cay-khe --agent A2 &
wait; node tools/render_queue.mjs status films/cay-khe
for s in stylized lowpoly cel clay photoreal; do sh tools/finish.sh films/cay-khe $s; done   # ghép + mux −14 LUFS + poster + QA
```

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `engine/studio.js` | Dựng renderer/scene/camera/đèn/hậu kỳ/lớp chữ theo preset; `S.mk`, `S.M` (vật liệu theo loại), `S.G` (hình học theo preset), `S.light`, `S.cam`, `S.ui`, `S.frame` |
| `engine/presets/*.js` | **5 phong cách**: `stylized`, `lowpoly`, `cel`, `clay`, `photoreal` (đổ bóng, hình học, vật liệu, hậu kỳ, chữ, bảng nhạc cụ) — `docs/STYLES.md` |
| `engine/grades.js` | 9 lớp màu điện ảnh phủ lên mọi preset (`?grade=silver-bw`, `technicolor`, `teal-gold`…) gợi cảm hứng từ các mục 3D của OPUSCAR 98 |
| `engine/kit/human.js` | Nhân vật người tham số: khung xương, mặt (mắt/mi/mày/miệng), 5 bộ trang phục (nông dân, nón lá, phụ nữ, quan, ông lão), 10 biểu cảm |
| `engine/kit/motion.js` | Thư viện động tác: đứng/thở, đi, chạy, quét sân, nhìn lên, van nài, vẫy, reo, chỉ, ngạc nhiên, cúi chào, cưỡi, nhảy; chớp mắt; khẩu hình từ âm lượng |
| `engine/kit/bird.js` | Chim thần (phượng/quạ/hạc): cánh 3 đốt gập chữ Z, mỏ nói, mào, đuôi lông |
| `engine/kit/adult.js` | **v2** Nhân vật NGƯỜI LỚN bán hiện thực (~7,3 đầu): sọ nắn (gò má, gờ mày, hốc mắt, cằm), mắt hạnh có mí, ria/râu, áo thụng/viên lĩnh, tay áo rộng, bàn tay 5 ngón, **IK 2 đốt**, đi bộ trong áo dài, mũ ô sa / mũ chúa, bổ tử vẽ bằng code; vai `quynh`, `chua` (`ROLES`), 9 biểu cảm (`ADULT_FACES`), tư thế `AP` |
| `engine/kit/court.js` | **v2** Bối cảnh cổ trang: nhà gỗ lim ba gian (cột chân tảng, xà, hoành phi/câu đối chữ Hán thật, sập gụ, bình phong sơn son thếp vàng, mâm cơm, lọ tương 大風, đèn lồng, đỉnh trầm có khói, hiên mở ra sân) |
| `engine/looks.js` + `engine/postx.js` | **v2** 5 LOOK điện ảnh phủ lên preset: `rembrandt` (OPUSCAR #45, sơn dầu Kuwahara), `gongbi` (#60, lụa + nét dây sắt), `hamlet` (#21, trắng đen giữ màu 1 vật), `deakins` (#80, nắng chiều), `inkwash` (Lemo ink-wash, mực 5 sắc độ trên giấy dó) |
| `engine/kit/sets.js` | Bối cảnh: địa hình làng, nhà tranh, cây ăn quả (khế), tre, rơm, rào, đá, cỏ, đồi núi, mây, biển sóng, đảo vàng |
| `engine/kit/fx.js` · `camera.js` | Hạt lấp lánh/vụn lá/lông/vệt gió (không trạng thái) · ngữ pháp máy quay (dolly, orbit, crane, rung, kéo nét) |
| `films/cay-khe/` | Phim thử 36 s (Cây Khế) — **không commit** (quy ước repo công khai: kịch bản/phim để riêng). Nguồn đầy đủ: Drive `Cine3D – test 5 phong cách 3D (Cây Khế)/cay-khe_source.zip` → `unzip -d films/ …zip && ln -s ../.. films/cay-khe/_kit` |
| `films/_modelsheet/` | Bảng mẫu nhân vật cho mỗi phong cách (`?view=human|faces|poses|bird`) |
| `tools/render_queue.mjs` | Hàng đợi render theo shot cho **nhiều tác nhân song song** (khóa, checkpoint, tiếp tục khi đứt) |
| `tools/finish.sh` | Ghép shot → mux → poster → QA (`qa.json`) |
| `tools/export_glb.mjs` + `tools/blender/render_glb.py` | Cầu nối three.js → GLB → **Blender Cycles** (poster/thumbnail chân thực) |
| `tools/opuscar98.py` | Danh mục **OPUSCAR 98** (98 phong cách, 17 là 3D) đọc trực tiếp từ thư viện — `docs/OPUSCAR98.md` |
| `../music/cine3d/*.ogg` | 5 nhạc nền ACE-Step 1.5 (đã có, tạo bằng `cine3d-music.yml`) |
| `docs/` | `STYLES.md`, `WORKFLOW.md` (gồm phim dài 10–15 phút), `KIT.md` (API), `REPORT.md` (đo đạc), `OPUSCAR98.md` |
| `CHECKPOINT.md` | Trạng thái hiện tại + việc tiếp theo |

## Nguyên tắc
- Trang phim **tất định**: `render(t)` không phụ thuộc khung trước → cắt shot/khoảng thời gian cho nhiều tác nhân render độc lập rồi ghép `-c copy`.
- Ranh giới shot phải rơi đúng khung hình (`t × fps` nguyên) — `render_queue plan` tự kiểm.
- Mọi tài sản bên thứ ba: CC0 (Poly Haven), OFL (font), Apache/MIT (VieNeu, ACE-Step, three.js). Ghi công trong `CREDITS` của từng phim.
- Lemo-Opuscar: code MIT; tài liệu/prompt (STYLE.md, OPUSCAR 98) CC BY-NC 4.0 + quyền dùng để làm phim của mình (cả thương mại). Repo này
  **không chép** prompt/tài liệu đó (repo công khai) — `tools/opuscar98.py` đọc tại chỗ từ `~/lemo-opuscar`.
- Phim làm bằng thư viện là của mình (kể cả thương mại), không bắt buộc ghi công; nên ghi "Made with Lemo-Opuscar".
