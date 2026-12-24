#!/bin/bash
# bundle_h08.sh <lô> <h08-xx…> — gói mã hoá để ghép tuyển tập (dùng chung quy trình cine3d-films.yml)
set -eu; B=$1; shift; W30=/home/claude/w30; C=/home/claude/c3; T=$(mktemp -d /home/claude/w30/cloud/tmp.XXXX); mkdir -p $T/cards $T/vieneu-tts/scripts
echo 'exit 0' > $T/vieneu-tts/scripts/install.sh; cp $W30/cloud/runner_h08.sh $T/runner.sh; cp $W30/cloud/h08_plan.py $W30/cloud/h08.json $T/; cp $W30/keys/run.key $T/k
for x in "$@"; do cp $W30/res/$x/card.png $T/cards/$x.png; done; ffmpeg -nostdin -v error -y -t 8 -i $W30/kit/assets/nhac4/quevui.ogg -af loudnorm=I=-15:TP=-2 -ar 48000 -c:a libvorbis -q:a 6 $T/cards/mo.ogg
tar -czf - -C $T . | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass file:$W30/keys/run.key -out $C/cine3d-queue/$B.bundle.enc; rm -rf $T
python3 -c "import json,sys;json.dump({'ids':sys.argv[2:],'bundle':sys.argv[1]+'.bundle.enc','bench':0,'t':__import__('time').strftime('%Y%m%d%H%M%S')},open('$C/cine3d-queue/'+sys.argv[1]+'.json','w'))" $B "$@"
cd $C; git add -A cine3d-queue; git commit -qm "c3-queue: $B ($# tuyển tập, gói mã hoá)"; git push -q origin c3-queue 2>&1 | tail -2; git log --oneline -1
