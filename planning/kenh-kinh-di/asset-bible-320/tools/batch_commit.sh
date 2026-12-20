#!/bin/sh
# Một lô: chấm QA các tài sản mới/đổi → gom Bible → ghi nhật ký lô → commit + push.  Dùng: batch_commit.sh "<lô>" "<nội dung>" [cats]
set -e
cd "$(dirname "$0")/../../../.."
AB=planning/kenh-kinh-di/asset-bible-320
python3 $AB/tools/qa_score.py ${3:+--cats $3} | tail -40
python3 - "$1" "$2" <<'PY'
import json,sys,datetime,pathlib
p=pathlib.Path('planning/kenh-kinh-di/asset-bible-320/batches.json'); L=json.loads(p.read_text())
L.append({"lo":sys.argv[1],"t":datetime.datetime.now(datetime.UTC).strftime('%Y-%m-%d %H:%M'),"noi_dung":sys.argv[2]}); p.write_text(json.dumps(L,ensure_ascii=False,indent=1))
PY
python3 $AB/tools/build_bible.py
git add cine3d/kinhdi $AB
git commit -qm "Asset Bible 320 · lô $1: $2

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_015g9T622ND7nKDjHFpD2QR6"
for i in 1 2 3 4; do git push -q && break || sleep $((i*3)); done
git log --oneline -1
python3 /home/user/claude_budget/budget_client.py
