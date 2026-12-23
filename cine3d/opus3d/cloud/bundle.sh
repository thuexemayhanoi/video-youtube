#!/bin/bash
# bundle.sh <lô> <bench 0|1> <phim…> — đóng gói mã hoá + đẩy lên nhánh c3-queue
set -eu; B=$1; BN=$2; shift 2; W30=/home/claude/w30; C=/home/claude/c3; T=$(mktemp -d /home/claude/w30/cloud/tmp.XXXX); K=$T/kit; mkdir -p $K/films $K/assets
cp -r $W30/kit/engine $W30/kit/tools $K/; cp -r $W30/kit/assets/fonts $W30/kit/assets/manifest.json $K/assets/; mkdir -p $K/assets/nhac4; for m in $W30/kit/assets/nhac4/*.ogg; do n=$(basename $m .ogg); for f in "$@"; do grep -q "^==.*| *$n *\(|\|$\)" $W30/kit/films/$f/film.txt && cp $m $K/assets/nhac4/ && break; done || true; done   # chỉ kèm bản nhạc mà phim có gọi
cp -r $W30/kit/films/_lib $K/films/; rm -rf $K/films/_lib/__pycache__
for f in "$@"; do mkdir -p $K/films/$f; cp $W30/kit/films/$f/film.txt $W30/kit/films/$f/index.html $K/films/$f/; ln -s ../.. $K/films/$f/_kit; done
cp -r $(ls -d /root/.claude/skills/synced/*/vieneu-tts | head -1) $T/vieneu-tts; cp $W30/parts.py $W30/asrqa.py $W30/cloud/runner.sh $T/
tar -czf - -C $T . | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass file:$W30/keys/run.key -out $C/cine3d-queue/$B.bundle.enc; rm -rf $T
python3 -c "import json,sys;json.dump({'ids':sys.argv[3:],'bundle':sys.argv[1]+'.bundle.enc','bench':int(sys.argv[2])},open('$C/cine3d-queue/'+sys.argv[1]+'.json','w'))" $B $BN "$@"
cp $W30/cloud/cine3d-films.yml $C/.github/workflows/; cd $C; git add -A .github/workflows/cine3d-films.yml cine3d-queue; git commit -qm "c3-queue: $B ($# phim, gói mã hoá)"; git push -q origin c3-queue 2>&1 | tail -2; ls -la cine3d-queue/$B.bundle.enc | awk '{print $5}'; git log --oneline -1
