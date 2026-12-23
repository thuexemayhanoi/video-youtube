# Đạo diễn lời thoại (thoại v2, 23/12/2026)

Bật cho một phim bằng dòng `thoai: 2` ở đầu `film.txt`. Phim không có dòng này chạy y như trước.


**Luật cứng:** giọng đọc không đọc tên MC, tên giọng dẫn hay nhãn vai; người dẫn không tự giới thiệu ([AGENTS.md](../AGENTS.md)).

## Vì sao cần
Đo trên 30 phim lô 23/12 bằng `films/_lib/dialogue_check.py`:

| | Lô 23/12 | Nên đạt |
|---|---|---|
| Số từ mỗi câu | 14,4, câu nào cũng gần bằng nhau | 6–10, dài ngắn xen kẽ |
| Câu cụt (≤ 4 từ) | 3% | ≥ 15% |
| Cướp lời | 0 | ≥ 3 mỗi phim |
| Khoảng lặng có chủ ý (`~`) | 0,8 mỗi phim | ≥ 4 |

Khâu giọng cũ chỉ đổi khuôn mặt theo cảm xúc: mọi câu đọc cùng tốc độ, cùng độ to, chờ nhau cùng một khoảng.

## Viết thoại
1. **Mỗi câu là một việc.** Trước khi viết, trả lời: nhân vật đang muốn gì ở người kia (dụ, dọa, né, nịnh, bắt lỗi, xin)? Không trả lời được thì bỏ câu đó.
2. **Người kia có lý do để không chịu.** Hai người đồng ý ngay thì cảnh hết chuyện.
3. **Không gọi tên cảm xúc.** Thay "Con nhớ mẹ lắm" bằng "Cái áo này… vẫn còn mùi của mẹ.". Truyện ngụ ngôn được nói thẳng bài học một lần, ở cuối.
4. **Từ đắt nhất đặt cuối câu.** "Nhà tôi chẳng thiếu gì, chỉ thiếu mỗi *cái cửa*."
5. **Che tên vẫn biết ai nói.** Mỗi vai có một độ dài câu, một kiểu xưng hô, một tiểu từ hay dùng và một điều không bao giờ nói. Cụ già nói cụt và ra lệnh; trẻ con hỏi thẳng; quan nói vòng.
6. **Dài ngắn xen kẽ.** Sau một câu dài là một câu hai, ba từ. Quá 24 từ thì tách.
7. **Cho cắt ngang.** Câu bị cướp lời kết thúc bằng ` —`.
8. **Để im.** Trước chỗ đảo chiều hoặc sau câu đau, đặt `~.8` đến `~1.5`. Im lặng cũng là một câu trả lời.
9. **Hình nói được thì người dẫn đừng nói.** Lời dẫn chỉ nhảy thời gian, chuyển chỗ, hoặc nói điều hình không cho thấy.
10. **Không kể cho nhau điều cả hai đã biết.** Cần báo cho khán giả thì để họ cãi nhau về điều đó.

Phim vẫn phải đủ 12 phút: câu ngắn hơn thì **thêm lượt đối đáp và thêm tình tiết**, không kéo dài khoảng chờ. Ở thoại v2, phần nới giờ dồn vào lời dẫn và chuyển cảnh, chỉ 1/4 rơi vào giữa hai câu đối đáp.

## Đạo diễn giọng (tự động, `_lib/direct.py`)
| Cảm xúc | Nhịp | Độ to | Vào câu |
|---|---|---|---|
| gian, ngac, so | nhanh | to hơn (so: nhỏ hơn) | sớm |
| vui, cuoi | hơi nhanh | hơi to | sớm |
| buon, khoc, thuong | chậm | nhỏ | chờ lâu |
| nghi | chậm | nhỏ | chờ lâu |
| nghiem | chậm vừa | hơi to | chờ một nhịp |
| ranh | chậm vừa | thường | chờ một nhịp trước khi gài |

- Trả lời một câu hỏi thì vào nhanh; câu mở đầu bằng `…` thì ngập ngừng; giận nhiều câu liền thì to dần.
- Thêm `be` sau tên vai (`THO lo be: …`) là nói nhỏ, nói riêng.
- Tiếng ngoài lời của VieNeu `[cười]`, `[thở dài]`, `[hắng giọng]` được chèn tự động và thưa. Đo trên 6 giọng: thêm 0,1–1,0 giây âm thanh, không bị đọc thành chữ. Phụ đề không hiện các dấu này.
- Chất giọng riêng cho vai (dòng cast): `v.speed=1.06`, `v.tone=-1.5` (đổi cả chất giọng, dùng khi thiếu giọng), `v.tag=0` (không cười/thở).

## Đọc nhiều lần rồi chọn (`_lib/say.py`)
Câu có cảm xúc mạnh đọc 3 lần với hạt giống khác nhau. Máy đo độ lên xuống và cao độ, xếp hạng theo cảm xúc cần có, rồi Whisper nghe từ bản hay nhất xuống; bản đầu tiên rõ lời được lấy. Câu nào không bản nào rõ thì in ra "nghe lại". Whisper hay chấm sai các câu 1–2 từ như "Dạ?", "Hừm…": nghe bằng tai rồi hãy sửa.

## Trình tự
```sh
python3 films/_lib/dialogue_check.py <phim>            # soi kịch bản, viết lại chỗ bị chỉ ra
cd films/<phim>
python3 ../_lib/compile.py . --fake && python3 ../_lib/direct.py
~/.vieneu-tts/venv/bin/python -I ../_lib/say.py        # cần pyworld + "setuptools<80" trong venv
python3 ../_lib/compile.py . && python3 ../_lib/mix.py
```

## Nguồn tham khảo
Phương pháp lấy từ các repo dưới đây, viết lại bằng lời của xưởng; không chép văn bản hay mã của họ.

- [jtydhr88/screenwriting-skills](https://github.com/jtydhr88/screenwriting-skills) `sw-dialogue` (MIT, 8111087): thoại là hành động, ẩn ý, từ khóa cuối câu, danh sách lỗi.
- [novincode/creator-skills](https://github.com/novincode/creator-skills) `voice-direction` (MIT, 4c4caf9): chỉ đạo ý định thay vì âm thanh, ít thẻ, tối đa ba lần sửa một câu.
- [GoogleCloudPlatform/vertex-ai-creative-studio](https://github.com/GoogleCloudPlatform/vertex-ai-creative-studio) `genmedia-voice-director` (Apache-2.0): cùng một câu, nhiều bản đọc, tách khi cảm xúc đổi. Bản gốc gọi Gemini TTS trả phí nên chỉ lấy ý tưởng.
- [bybren-llc/story-systems-template](https://github.com/bybren-llc/story-systems-template) (MIT, 4a9e30c) và [joellewis/skill-library](https://github.com/joellewis/skill-library) (MIT, fcb67f8): cách tạo ẩn ý, ý định gặp trở ngại.
- Công cụ: VieNeu-TTS v3 Turbo (Apache-2.0), pyworld (MIT), faster-whisper (MIT), FFmpeg rubberband.

Đã xem nhưng không dùng: `joewebkid/voice-director` (không có giấy phép), `jwynia/agent-skills` (repo không có tệp giấy phép), các bộ TTS cần GPU hoặc API trả phí.
