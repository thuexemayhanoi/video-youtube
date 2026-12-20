#!/usr/bin/env python3
"""Chấm QA 0–10 cho Asset Bible 320, có bằng chứng.

- Tài sản hình (NV BC TP DC PT HC FX DH): kiểm tra tự động (preview tồn tại, không lỗi render, ngân sách tam giác,
  độ sáng/tương phản ảnh) + Claude vision (Sonnet 5.5 qua API key, có trần ngân sách) chấm ảnh preview theo rubric.
- Âm thanh (AT NH): đo trực tiếp file .ogg (độ dài, LUFS, true peak, clipping, im lặng, stereo, vòng lặp, độ giàu phổ).
Kết quả: qa_results.json (kèm bằng chứng) + qa_cache.json (để không tốn tiền chấm lại ảnh không đổi).
Dùng:  python3 qa_score.py [--ids NV001,NV002] [--cats NV,BC] [--no-vision] [--force]
"""
import argparse, base64, hashlib, io, json, os, re, subprocess, sys, pathlib
import numpy as np
from PIL import Image

REPO = pathlib.Path(__file__).resolve().parents[4]
AB = REPO / 'planning/kenh-kinh-di/asset-bible-320'
KD = REPO / 'cine3d/kinhdi'
CACHE = AB / 'qa_cache.json'; RESULTS = AB / 'qa_results.json'; MANUAL = AB / 'qa_manual.json'
# Từ 20/12/2026 Tổng Thống cấm dùng thêm API trả phí: không gọi Claude vision nữa. Điểm mới lấy từ qa_manual.json
# (Claude Code tự xem ảnh/clip, ghi bằng tools/qa_manual.py, khóa theo sha1 của file bằng chứng). Cache cũ vẫn dùng cho ảnh không đổi.
PAID_API_ALLOWED = False
RUBRIC_V = 'v1'
AUDIO_V = 'a2'
VIS_MODEL = 'claude-sonnet-5-5'
CATS_VIS = ['NV', 'BC', 'TP', 'DC', 'PT', 'HC', 'FX', 'DH']; CATS_AUD = ['AT', 'NH']
TRI_BUDGET = {'NV': 60000, 'TP': 80000, 'HC': 90000, 'BC': 400000, 'DC': 30000, 'PT': 80000, 'FX': 200000, 'DH': 50000}
CATNAME = {'NV': 'nhân vật 3D', 'BC': 'bối cảnh 3D', 'TP': 'trang phục 3D (mặc trên người mẫu)', 'DC': 'đạo cụ 3D', 'PT': 'phương tiện 3D',
           'HC': 'hoạt cảnh nhân vật (contact sheet nhiều mốc thời gian)', 'FX': 'hiệu ứng hình ảnh (contact sheet nhiều mốc thời gian)', 'DH': 'đồ họa / bản đồ / hồ sơ 2D'}

def load(p, d):
    try: return json.loads(pathlib.Path(p).read_text())
    except Exception: return d

def sha(p): return hashlib.sha1(pathlib.Path(p).read_bytes()).hexdigest()[:16]

def img_stats(p):
    im = Image.open(p).convert('L'); a = np.asarray(im, dtype=np.float32) / 255
    h = a.shape[0]; a = a[int(h * .08):int(h * .92)]   # bỏ letterbox
    return {'w': im.width, 'h': im.height, 'mean': round(float(a.mean()), 3), 'std': round(float(a.std()), 3),
            'p95': round(float(np.percentile(a, 95)), 3)}

def vision(entry, cat, img):
    sys.path.insert(0, os.environ.get('CLAUDE_BUDGET_DIR', '/home/user/claude_budget'))
    from budget_client import ask
    im = Image.open(img).convert('RGB'); im.thumbnail((1280, 720)); buf = io.BytesIO(); im.save(buf, 'JPEG', quality=85)
    rubric = f"""Bạn là giám định viên QA cho thư viện tài sản của một kênh YouTube phim tài liệu bí ẩn 3D (dựng procedural bằng three.js trên CPU, phong cách điện ảnh tối, bí ẩn).
Tài sản: {entry['id']} — hạng mục: {CATNAME[cat]}.
Tên: {entry.get('name','')}
Mô tả yêu cầu: {entry.get('desc','')}
Video dùng: {', '.join(entry.get('videos', [])[:8])}

Chấm ảnh preview theo thang 0–10 (thang dùng cho tài sản procedural, KHÔNG so với phim bom tấn):
- <5 FAIL: không nhận ra đúng tài sản theo mô tả; lỗi kỹ thuật nặng (đen/trống, vỡ hình, vật trôi nổi, xuyên mesh lộ rõ); sai thời kỳ/quốc gia rõ ràng; hoặc vi phạm an toàn (thi thể, máu, thương tích, vũ khí tấn công, cảnh gây án, logo/thương hiệu thật, người thật nhận diện được).
- 5–5,9 BASIC: nhận ra đúng tài sản, dùng được làm hình minh họa đơn giản, hình khối thô.
- 6–6,9 STANDARD: đúng mô tả, tỷ lệ hợp lý, ánh sáng/khung hình ổn, có vài chi tiết đặc trưng.
- 7–7,9 PRODUCTION: chi tiết và chất liệu thuyết phục, ánh sáng điện ảnh, không khí bí ẩn, dùng được trong video thật.
- 8–10 PREMIUM: rất chi tiết, đẹp, nổi bật về mỹ thuật.
Với nhân vật/trang phục/hoạt cảnh: xét tỷ lệ cơ thể tự nhiên, trang phục đúng thời kỳ, tư thế/chuyển động tự nhiên. Với hiệu ứng/hoạt cảnh: xét các khung có thay đổi thể hiện chuyển động.
Chỉ trả về JSON một dòng: {{"score": số 0-10 (1 chữ số thập phân), "recognizable": true/false, "safety_ok": true/false, "period_ok": true/false, "issues": ["lỗi cần sửa ngắn gọn", ...], "strengths": ["..."]}}"""
    content = [{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': base64.b64encode(buf.getvalue()).decode()}},
               {'type': 'text', 'text': rubric}]
    schema = {'type': 'object', 'additionalProperties': False, 'required': ['score', 'recognizable', 'safety_ok', 'period_ok', 'issues', 'strengths'],
              'properties': {'score': {'type': 'number'}, 'recognizable': {'type': 'boolean'}, 'safety_ok': {'type': 'boolean'}, 'period_ok': {'type': 'boolean'},
                             'issues': {'type': 'array', 'items': {'type': 'string'}}, 'strengths': {'type': 'array', 'items': {'type': 'string'}}}}
    txt = ask(content, model=VIS_MODEL, max_tokens=1500, output_config={'effort': 'low', 'format': {'type': 'json_schema', 'schema': schema}})
    m = re.search(r'\{.*\}', txt, re.S)
    return json.loads(m.group(0))

def audio_metrics(p, cat):
    import soundfile as sf
    x, sr = sf.read(str(p), always_2d=True); x = x.astype(np.float64)
    dur = len(x) / sr; mono = x.mean(1)
    r = subprocess.run(['ffmpeg', '-nostats', '-i', str(p), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', r); TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)
    lufs = float(I[-1]) if I else None; tp = float(TP[-1]) if TP else None
    peak = float(np.abs(x).max()); clip = int((np.abs(x) > .999).sum())
    fr = int(sr * .05); n = len(mono) // fr
    rms = np.sqrt((mono[:n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12); db = 20 * np.log10(rms)
    silence = float((db < -60).mean())
    corr = float(np.corrcoef(x[:, 0], x[:, 1])[0, 1]) if x.shape[1] > 1 and x[:, 0].std() > 0 and x[:, 1].std() > 0 else 1.0
    seam = float(abs(db[0] - db[-1])) if n > 2 else 99
    spec = np.abs(np.fft.rfft(mono[: min(len(mono), sr * 10)] * np.hanning(min(len(mono), sr * 10)))) + 1e-12
    freqs = np.fft.rfftfreq(min(len(mono), sr * 10), 1 / sr); cen = float((spec * freqs).sum() / spec.sum())
    bw = float(np.sqrt((spec * (freqs - cen) ** 2).sum() / spec.sum()))
    return {'duration': round(dur, 2), 'sr': sr, 'channels': x.shape[1], 'lufs': lufs, 'true_peak': tp, 'peak': round(peak, 3), 'clipped_samples': clip,
            'silence_ratio': round(silence, 3), 'lr_corr': round(corr, 3), 'loop_seam_db': round(seam, 2), 'centroid_hz': round(cen), 'bandwidth_hz': round(bw)}

def audio_score(m, cat):
    issues = []; target = -18 if cat == 'AT' else -20
    if m['duration'] < 1 or m['lufs'] is None or m['lufs'] < -50: return 2.0, ['file rỗng/im lặng hoặc quá ngắn']
    s = 4.5
    if m['clipped_samples'] > 0: s -= 1.5; issues.append(f"clipping {m['clipped_samples']} mẫu")
    if m['silence_ratio'] > .4: s -= 1; issues.append(f"im lặng {m['silence_ratio']:.0%}")
    if abs(m['lufs'] - target) <= 2: s += 1
    else: issues.append(f"độ to {m['lufs']} LUFS, mục tiêu {target}±2")
    if m['true_peak'] is not None and m['true_peak'] <= -1.4: s += .5
    else: issues.append(f"true peak {m['true_peak']} dBTP > −1,5")
    if m['channels'] == 2 and m['lr_corr'] < .98: s += .5
    else: issues.append('gần như mono, thiếu chiều sâu stereo')
    if m['bandwidth_hz'] > 400: s += .5
    if cat == 'NH':
        if m['duration'] >= 60: s += .5
        else: issues.append('nhạc nền ngắn hơn 60 s')
        if m['loop_seam_db'] <= 3: s += .5
        else: issues.append(f"mối nối vòng lặp chênh {m['loop_seam_db']} dB")
    else:
        if m['loop_seam_db'] <= 6 or m['duration'] < 4: s += .5
    return round(min(s * 6.5 / 8.5, 6.5) if s > 0 else s, 1), issues

def audio_vision(entry, cat, png, m):
    sys.path.insert(0, os.environ.get('CLAUDE_BUDGET_DIR', '/home/user/claude_budget'))
    from budget_client import ask
    im = Image.open(png).convert('RGB'); im.thumbnail((1280, 720)); buf = io.BytesIO(); im.save(buf, 'JPEG', quality=85)
    kind = 'nhạc nền' if cat == 'NH' else 'hiệu ứng âm thanh'
    t = f"""Bạn là kỹ sư âm thanh QA cho kênh phim tài liệu bí ẩn. Ảnh là dạng sóng + phổ (spectrogram) của {kind} {entry['id']} tổng hợp procedural.
Tên: {entry.get('name','')}. Yêu cầu: {entry.get('desc','')}. Số đo: {json.dumps(m, ensure_ascii=False)}.
Dựa trên cấu trúc thời gian–tần số (dải tần, nhịp/xung, đột biến, độ dày, biến thiên), đánh giá mức độ khả tín rằng âm này đúng với mô tả và có chiều sâu, theo thang 0–10:
<5 không khớp mô tả (vd mô tả tiếng gõ mà phổ là noise đều đặn) hoặc lỗi; 5–5,9 khớp sơ bộ, đơn điệu; 6–6,9 khớp, có biến thiên hợp lý; 7–7,9 cấu trúc phong phú, nhiều lớp, rất khả tín; ≥8 xuất sắc.
Lưu ý bạn không nghe được âm: hãy thận trọng, không cho trên 7,5."""
    schema = {'type': 'object', 'additionalProperties': False, 'required': ['score', 'matches_desc', 'issues', 'strengths'],
              'properties': {'score': {'type': 'number'}, 'matches_desc': {'type': 'boolean'}, 'issues': {'type': 'array', 'items': {'type': 'string'}}, 'strengths': {'type': 'array', 'items': {'type': 'string'}}}}
    txt = ask([{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': base64.b64encode(buf.getvalue()).decode()}}, {'type': 'text', 'text': t}],
              model=VIS_MODEL, max_tokens=1200, output_config={'effort': 'low', 'format': {'type': 'json_schema', 'schema': schema}})
    return json.loads(re.search(r'\{.*\}', txt, re.S).group(0))

def band(s): return 'FAIL' if s < 5 else 'PASS BASIC' if s < 6 else 'PASS STANDARD' if s < 7 else 'PASS PRODUCTION' if s < 8 else 'PASS PREMIUM'

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--ids'); ap.add_argument('--cats'); ap.add_argument('--no-vision', action='store_true'); ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    cache = load(CACHE, {}); results = load(RESULTS, {}); manual = load(MANUAL, {})
    if not PAID_API_ALLOWED: a.no_vision = True
    cats = a.cats.split(',') if a.cats else CATS_VIS + CATS_AUD; want = set(a.ids.split(',')) if a.ids else None
    for cat in cats:
        for e in load(KD / f'registry/{cat}.json', []):
            i = e['id']
            if want and i not in want: continue
            ev = {'checked_by': 'planning/kenh-kinh-di/asset-bible-320/tools/qa_score.py'}; issues = []
            if cat in CATS_AUD:
                f = REPO / e.get('path', '').split('#')[0]
                if not f.exists(): results[i] = {'score': 0, 'band': 'FAIL', 'issues': ['thiếu file âm thanh'], 'evidence': ev}; continue
                m = audio_metrics(f, cat); tech, issues = audio_score(m, cat); h = sha(f)
                ev.update({'method': 'đo file âm thanh (soundfile + ffmpeg ebur128) + Claude vision đọc dạng sóng/phổ; chưa có người nghe thử', 'file': str(f.relative_to(REPO)), 'sha1': h, 'metrics': m, 'tech_score': tech})
                png = REPO / (e.get('preview') or f'cine3d/kinhdi/previews/{i}.png'); key = f'{i}:{h}:{AUDIO_V}'
                if png.exists() and not a.no_vision and (a.force or key not in cache):
                    try: cache[key] = audio_vision(e, cat, png, m); CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1))
                    except Exception as x: print('vision lỗi', i, x)
                V = cache.get(key)
                if V is None: s = min(tech, 5.5); issues.append('chưa có đánh giá phổ')
                else:
                    s = min(round(.5 * tech + .5 * float(V['score']) + .5, 1), 7.5); issues += V.get('issues', [])
                    if not V.get('matches_desc', True): s = min(s, 4.5)
                    ev['spectrum_review'] = {'model': VIS_MODEL, **V}
                if tech < 4.5: s = min(s, tech)
            else:
                img = REPO / (e.get('preview') or f'cine3d/kinhdi/previews/{i}.jpg')
                if not img.exists(): results[i] = {'score': 0, 'band': 'FAIL', 'issues': ['thiếu ảnh preview'], 'evidence': ev}; continue
                meta = load(KD / f'previews/{i}.json', {}); st = img_stats(img); h = sha(img)
                hard = []
                if meta and not meta.get('ok', True): hard.append('render lỗi: ' + str(meta.get('error', ''))[:120])
                if meta.get('errors'): issues.append('lỗi console khi render: ' + '; '.join(meta['errors'])[:160])
                if meta.get('tris', 0) > TRI_BUDGET[cat]: issues.append(f"vượt ngân sách tam giác {meta['tris']} > {TRI_BUDGET[cat]}")
                if st['std'] < .02: hard.append('ảnh gần như phẳng/trống')
                if st['p95'] < .08: hard.append('ảnh quá tối')
                ev.update({'method': 'render preview + kiểm tra tự động + Claude vision', 'preview': str(img.relative_to(REPO)), 'sha1': h, 'image': st,
                           'render_meta': {k: meta.get(k) for k in ('tris', 'meshes', 'buildMs', 'renderMs') if meta.get(k) is not None}})
                key = f'{i}:{h}:{RUBRIC_V}'
                if not a.no_vision and (a.force or key not in cache):
                    try: cache[key] = vision(e, cat, img); CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1))
                    except Exception as x: print('vision lỗi', i, x); 
                V = cache.get(key); MV = manual.get(i)
                if MV and (REPO / MV['evidence_file']).exists() and MV['sha1'].startswith(sha(REPO / MV['evidence_file'])):
                    V = {'score': MV['score'], 'issues': MV.get('issues', []), 'strengths': MV.get('strengths', []), 'safety_ok': MV.get('safety_ok', True), 'recognizable': True, 'period_ok': True}
                    ev.update({'method': MV['method'], 'reviewer': MV['reviewer'], 'manual_evidence': MV['evidence_file'], 'manual_sha1': MV['sha1'], 'frames': MV.get('frames')})
                if V is None:
                    results[i] = {**results.get(i, {}), 'pending': 'chưa chấm (ảnh/clip đổi sau lần chấm cuối)', 'evidence': ev}; continue
                s = float(V['score']); issues += V.get('issues', [])
                if not V.get('safety_ok', True): s = min(s, 3.0); issues.append('VI PHẠM AN TOÀN theo giám định')
                if not V.get('recognizable', True): s = min(s, 4.5)
                if hard: s = min(s, 4.0); issues = hard + issues
                ev['vision'] = {'model': VIS_MODEL, 'rubric': RUBRIC_V, **V} if not (MV and ev.get('manual_sha1')) else None
            results[i] = {'score': round(s, 1), 'band': band(s), 'issues': issues, 'evidence': ev}
            print(f"{i} {results[i]['score']:>4} {results[i]['band']:<16} {('; '.join(issues))[:110]}")
    RESULTS.write_text(json.dumps(dict(sorted(results.items())), ensure_ascii=False, indent=1))

if __name__ == '__main__': main()
