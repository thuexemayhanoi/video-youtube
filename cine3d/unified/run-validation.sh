#!/usr/bin/env bash
set -euo pipefail
cd cine3d
film=unified/unified-court-test/film.json
b=unified/unified-court-test/build
python3 unified/make_fixture.py
mkdir -p "$b/qa"
node tools/render_v2.mjs unified/unified-roster/film.json --profile FAST --w 1280 --h 720 --fps 24 --stills 1 --strict-shaders --dir "$PWD/unified/roster-preview"
node tools/render_v2.mjs bench/stylized.json --profile FAST --w 1280 --h 720 --fps 24 --stills 1 --strict-shaders --dir "$PWD/unified/legacy-preview"
node tools/render_v2.mjs "$film" --profile FAST --w 720 --h 1280 --fps 24 --stills 1,5,9 --strict-shaders --dir "$PWD/$b/stills"
/usr/bin/time -v -o "$b/qa/time.txt" node tools/render_v2.mjs "$film" --profile FAST --w 720 --h 1280 --fps 24 --strict-shaders --dir "$PWD/$b/chunks"
node tools/assemble_v2.mjs "$film" "$PWD/$b/chunks"
python3 tools/audio.py mix "$film"
v="$b/unified-court-test_final.mp4"
set +e
python3 ../studio/qa/film_qa.py "$v" --out "$b/qa" --min-height 720 --sheet 9
a=$?
python3 ../studio/qa/visual_qa.py "$v" --heads "$b/chunks/heads.jsonl" --events "$b/events.json" --json "$b/qa/visual.json"
c=$?
python3 ../studio/skills-ondemand/retention-oracle/scripts/retention.py analyze "$v" "$b/qa/retention" --platform shorts
r=$?
python3 ../studio/skills-ondemand/rhythm-architect/scripts/rhythm.py analyze "$v" "$b/qa/rhythm"
d=$?
set -e
printf '{"film_qa":%s,"visual_qa":%s,"retention_tool":%s,"rhythm_tool":%s,"mouth_fixture":"SYNTHETIC","manual_review":"PENDING"}\n' "$a" "$c" "$r" "$d" > "$b/qa/result.json"
test "$a" -eq 0 && test "$c" -eq 0 && test "$r" -eq 0 && test "$d" -eq 0
