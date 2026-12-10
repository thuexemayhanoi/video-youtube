# QA giọng đọc — PASS

- Thời lượng: **55.58 s**, 13 đoạn, 13 chunk, 821 ký tự
- Loudness: **-16.0 LUFS** (mục tiêu -16.0), true peak -1.5 dBTP (giới hạn -1.5)
- Engine: v3 Turbo ONNX int8, RTF tổng hợp 0.69, thời gian chạy 66.1 s
- ASR QA: small; CER trung bình (bỏ dấu): 0.098

## Kiểm tra

- ✅ loudness_within_1LU
- ✅ true_peak_ok
- ✅ wav_len_matches_master
- ✅ mp3_len_matches_wav
- ✅ all_chunks_pass

## Chunk cần nghe lại

Không có — mọi chunk đạt ngưỡng.

## Chi tiết

| seg | start | dur | rate | cer | flags |
|---|---|---|---|---|---|
| s001 | 0.30 | 3.70 | 4.05 | 0.039 |  |
| s002 | 4.75 | 1.87 | 4.28 | 0.0 |  |
| s003 | 7.37 | 3.72 | 4.3 | 0.056 |  |
| s004 | 11.84 | 1.93 | 4.15 | 0.037 |  |
| s005 | 14.52 | 4.90 | 4.29 | 0.081 |  |
| s006 | 20.17 | 3.06 | 4.25 | 0.071 |  |
| s007 | 23.98 | 5.68 | 4.4 | 0.141 |  |
| s008 | 30.41 | 3.16 | 4.75 | 0.044 |  |
| s009 | 34.32 | 6.17 | 4.05 | 0.072 |  |
| s010 | 41.24 | 1.51 | 3.31 | 0.294 |  |
| s011 | 43.50 | 5.39 | 4.08 | 0.1 |  |
| s012 | 49.64 | 2.69 | 4.46 | 0.235 |  |
| s013 | 53.08 | 1.90 | 4.74 | 0.103 |  |
