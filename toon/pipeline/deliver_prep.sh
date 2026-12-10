#!/bin/sh
# Owner-session helper: fetch + decrypt a finished film, check QA, stage the files to deliver, print what to upload.
# usage: sh toon/pipeline/deliver_prep.sh <ID> <stage_dir>      (needs TOON_KEY or /root/toon/keys/toon-priv.pem)
set -eu
ID="$1"; ST="$2"; HERE=$(cd "$(dirname "$0")" && pwd); D="/root/toon/deliver/$ID"
rm -rf "$D"; sh "$HERE/fetch_release.sh" "$ID" "$D" >/dev/null
python3 - "$D" "$ID" "$HERE/../matrix.json" "$ST" <<'PY'
import json, sys, os, shutil, hashlib
d, i, mx, st = sys.argv[1:5]
q = json.load(open(f"{d}/qa.json")); row = next(r for r in json.load(open(mx)) if r["ID"] == i)
t = row["English title"].replace("’", "'"); slug = "-".join("".join(c for c in t if c.isalnum() or c == " ").split())
out = os.path.join(st, i); os.makedirs(out, exist_ok=True)
files = {"thumbnail.jpg": "thumbnail.jpg", "captions.en.srt": "captions.en.srt", "metadata.md": "metadata.md", "final.mp4": f"{i}_{slug}_1080p.mp4"}
for a, b in files.items(): shutil.copy(f"{d}/{a}", os.path.join(out, b))
print(json.dumps({"id": i, "folder": f"{i} – {t}", "qa": q["status"], "pass": sum(g["pass"] for g in q["gates"]), "gates": len(q["gates"]),
                  "runtime_s": q["runtime_s"], "mmss": f"{int(q['runtime_s']//60)}:{int(q['runtime_s']%60):02d}",
                  "failed": [g["gate"] + ": " + g["evidence"] for g in q["gates"] if not g["pass"]],
                  "files": {b: {"sha256": hashlib.sha256(open(os.path.join(out, b), "rb").read()).hexdigest(), "size": os.path.getsize(os.path.join(out, b)), "path": os.path.join(out, b)} for b in files.values()}}, ensure_ascii=False, indent=1))
PY
