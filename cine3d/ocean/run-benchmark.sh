#!/usr/bin/env bash
set -euo pipefail
id=$1; profile=$2
case "$id" in ocean-demo-001|ocean-demo-002|ocean-demo-003|bench-reef|bench-wreck|bench-abyss|bench-surface|bench-species) ;; *) exit 2;; esac
case "$profile" in FAST|BALANCED) ;; *) exit 2;; esac
cd cine3d
film="ocean/$id/film.json"
dir="ocean/$id/build"
mkdir -p "$dir/qa-$profile"
chunk="$PWD/$dir/chunk-$profile"
node tools/render_v2.mjs "$film" --profile "$profile" --fps 24 --w 1280 --h 720 --stills 1,5 --dir "$dir/stills-$profile"
/usr/bin/time -v -o "$dir/qa-$profile/time.txt" node tools/render_v2.mjs "$film" --profile "$profile" --fps 24 --w 1280 --h 720 --dir "$chunk"
cp "$chunk/chunk.json" "$dir/qa-$profile/chunk.json"
node tools/assemble_v2.mjs "$film" "$chunk"
python3 tools/audio.py mix "$film"
cp "$dir/audio_qa.json" "$dir/qa-$profile/audio_qa.json"
set +e
python3 ../studio/qa/film_qa.py "$dir/$id"_final.mp4 --out "$dir/qa-$profile" --min-height 720 --sheet 9
a=$?
python3 ../studio/qa/visual_qa.py "$dir/$id"_final.mp4 --heads "$chunk/heads.jsonl" --events "$dir/events.json" --json "$dir/qa-$profile/visual.json"
b=$?
python3 ocean/ocean_qa.py "$dir/$id"_final.mp4 --manifest "$film" --out "$dir/qa-$profile/ocean_qa.json"
c=$?
set -e
printf '{"film_qa_exit":%s,"visual_qa_exit":%s,"ocean_qa_exit":%s,"api_usd":0,"human_visual_review":"PENDING"}\n' "$a" "$b" "$c" > "$dir/qa-$profile/result.json"
if [ "$a" -ne 0 ] || [ "$b" -ne 0 ] || [ "$c" -ne 0 ]; then exit 1; fi
