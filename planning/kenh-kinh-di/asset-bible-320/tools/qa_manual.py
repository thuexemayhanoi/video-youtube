#!/usr/bin/env python3
"""Ghi điểm QA do Claude Code tự xem (không API trả phí) vào qa_manual.json, khóa theo sha1 của file bằng chứng.
   python3 qa_manual.py ID SCORE --file cine3d/kinhdi/clips/HC003.mp4 [--frames path.jpg] --issues "a|b" [--strengths "c|d"] [--method "..."]
Nếu file bằng chứng đổi sau này, qa_score.py coi mục đó là chưa chấm (pending) cho tới khi xem lại."""
import json, hashlib, argparse, pathlib, datetime
AB = pathlib.Path(__file__).resolve().parents[1]; REPO = AB.parents[2]; P = AB / 'qa_manual.json'
ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('score', type=float); ap.add_argument('--file', required=True)
ap.add_argument('--frames'); ap.add_argument('--issues', default=''); ap.add_argument('--strengths', default='')
ap.add_argument('--method', default='Claude Code xem trực tiếp ảnh preview / khung trích từ clip MP4 (không dùng API trả phí)')
a = ap.parse_args(); f = REPO / a.file
D = json.loads(P.read_text()) if P.exists() else {}
D[a.id] = {'score': round(a.score, 1), 'issues': [x.strip() for x in a.issues.split('|') if x.strip()], 'strengths': [x.strip() for x in a.strengths.split('|') if x.strip()],
           'evidence_file': a.file, 'sha1': hashlib.sha1(f.read_bytes()).hexdigest(), 'frames': a.frames, 'method': a.method,
           'reviewer': 'Claude Code (phiên điều phối)', 't': datetime.datetime.now(datetime.UTC).strftime('%Y-%m-%d %H:%M')}
P.write_text(json.dumps(D, ensure_ascii=False, indent=1)); print('ghi', a.id, a.score)
