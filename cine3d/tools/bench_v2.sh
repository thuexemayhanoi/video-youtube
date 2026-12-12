#!/usr/bin/env bash
# Cine3D old/new benchmark on one runner: same bench scene, same frames, same machine, one variant at a time.
#   tools/bench_v2.sh <look> <seconds> <outdir> [v1_cine3d_dir]
# Variants: v1 (tools/render.mjs of the v1 engine = the reference), V2 HIGH/BALANCED/FAST at 30 fps, BALANCED split over
# 2 render processes, V2 BALANCED at 24 fps.
# Each line of <outdir>/<look>.jsonl: wall time, s/frame, CPU seconds, max RSS, size, Mbit/s, encodes, SSIM vs v1 (RGB, both
# decoded with their real matrix: v1 = BT.601 untagged, V2 = BT.709 tagged), and v1's colour error when played as BT.709.
set -euo pipefail
LOOK=$1; SEC=$2; OUT=$(realpath -m "$3"); V1=${4:-}
HERE=$(cd "$(dirname "$0")/.." && pwd); mkdir -p "$OUT"; J="$OUT/$LOOK.jsonl"; : > "$J"
run() {   # name cmd... -> "$OUT/$name.time": wall, whole-machine CPU core-seconds (/proc/stat: Chromium's GPU/renderer
  local n=$1; shift   # processes are not reaped children, so rusage misses them) and peak RSS summed over the process tree
  python3 - "$OUT/$n.time" "$@" <<'PY'
import json, os, subprocess, sys, time
def cpu():
    v = list(map(int, open('/proc/stat').readline().split()[1:])); return v[0] + v[1] + v[2] + v[5] + v[6], sum(v)
def tree_rss(root):
    kids = {}
    for p in os.listdir('/proc'):
        if p.isdigit():
            try: st = open(f'/proc/{p}/stat').read(); kids.setdefault(int(st.rsplit(')', 1)[1].split()[1]), []).append(int(p))
            except OSError: pass
    tot, todo = 0, [root]
    while todo:
        q = todo.pop(); todo += kids.get(q, [])
        try: tot += int(next(l for l in open(f'/proc/{q}/status') if l.startswith('VmRSS')).split()[1])
        except (OSError, StopIteration): pass
    return tot
hz = os.sysconf('SC_CLK_TCK'); b0, a0 = cpu(); t = time.time(); pr = subprocess.Popen(sys.argv[2:], stdout=subprocess.DEVNULL); peak = 0
while pr.poll() is None:
    peak = max(peak, tree_rss(pr.pid)); time.sleep(.5)
w = time.time() - t; b1, a1 = cpu()
json.dump({'rc': pr.returncode, 'wall_s': round(w, 1), 'cpu_core_s': round((b1 - b0) / hz, 1), 'cores_busy': round((b1 - b0) / max(1, a1 - a0) * os.cpu_count(), 2),
           'peak_rss_mb': round(peak / 1024)}, open(sys.argv[1], 'w'))
sys.exit(pr.returncode)
PY
}
ssim() {   # a(v1, bt601 untagged) b(v2, bt709) [blur] -> SSIM All on RGB; blur (gblur sigma 2 on both) leaves the picture, not the grain
  local g=${3:-}; [ -n "$g" ] && g=",gblur=sigma=2"
  ffmpeg -hide_banner -i "$1" -i "$2" -lavfi "[0]scale=in_color_matrix=bt601:in_range=tv,format=gbrp$g[a];[1]scale=in_color_matrix=bt709:in_range=tv,format=gbrp$g[b];[a][b]ssim" -f null - 2>&1 | grep -o 'All:[0-9.]*' | cut -d: -f2
}
rec() {   # name mp4 frames encodes extra-json
  local n=$1 f=$2 fr=$3 enc=$4 x=${5:-"{}"}
  python3 - "$OUT/$n.time" "$f" "$fr" "$enc" "$x" "$LOOK" "$n" "$SEC" >> "$J" <<'PY'
import json, os, sys
t = json.load(open(sys.argv[1])); f = sys.argv[2]; fr = int(sys.argv[3]); s = os.path.getsize(f)
d = {'look': sys.argv[6], 'variant': sys.argv[7], 'frames': fr, 'seconds': float(sys.argv[8]), **t, 's_per_frame': round(t['wall_s'] / fr, 3),
     'cpu_core_s_per_frame': round(t['cpu_core_s'] / fr, 3),
     'bytes': s, 'mbps': round(s * 8 / float(sys.argv[8]) / 1e6, 2), 'video_encodes': int(sys.argv[4]), **json.loads(sys.argv[5])}
print(json.dumps(d))
PY
}
cd "$HERE"
F30=$((SEC * 30)); F24=$((SEC * 24))
if [ -n "$V1" ]; then   # v1 reference: the old renderer and engine, untouched
  run v1 node "$V1/tools/render.mjs" "bench/$LOOK.json" --from 0 --to "$SEC" --out "$OUT/${LOOK}_v1.mp4" >/dev/null
  rec v1 "$OUT/${LOOK}_v1.mp4" "$F30" 1
fi
# BALANCED:30:2 = the same frames split over 2 render processes (2 browsers, 2 SwiftShader GPU processes) on the one runner
for v in HIGH:30:1 BALANCED:30:1 BALANCED:30:2 FAST:30:1 BALANCED:24:1; do
  IFS=: read -r P R K <<< "$v"; N=$((SEC * R)); tagv="${P}_$R$([ "$K" = 1 ] || echo "_x$K")"; D="$OUT/${LOOK}_$tagv"; rm -rf "$D" "$D".p*
  if [ "$K" = 1 ]; then
    run "v2_$tagv" node tools/render_v2.mjs "bench/$LOOK.json" --f0 0 --f1 "$N" --fps "$R" --profile "$P" --dir "$D" >/dev/null; dirs=("$D")
  else
    cmdl=""; dirs=()
    for k in $(seq 0 $((K - 1))); do a=$((N * k / K)); b=$((N * (k + 1) / K)); dirs+=("$D.p$k")
      cmdl+="node tools/render_v2.mjs bench/$LOOK.json --f0 $a --f1 $b --fps $R --profile $P --dir $D.p$k >/dev/null & "; done
    run "v2_$tagv" bash -c "$cmdl wait"
  fi
  node tools/assemble_v2.mjs "bench/$LOOK.json" "${dirs[@]}" --frames "$N" --out "$OUT/${LOOK}_$tagv.mp4" >/dev/null
  x=$(python3 -c "import json,sys;print(json.dumps({'held_frames':sum(json.load(open(d+'/chunk.json'))['held_frames'] for d in sys.argv[1:]),'procs':len(sys.argv)-1}))" "${dirs[@]}")
  if [ -n "$V1" ] && [ "$R" = 30 ]; then x=$(python3 -c "import json,sys;d=json.loads(sys.argv[1]);d['ssim_vs_v1']=float(sys.argv[2]);d['ssim_vs_v1_nograin']=float(sys.argv[3]);print(json.dumps(d))" "$x" "$(ssim "$OUT/${LOOK}_v1.mp4" "$OUT/${LOOK}_$tagv.mp4")" "$(ssim "$OUT/${LOOK}_v1.mp4" "$OUT/${LOOK}_$tagv.mp4" blur)"); fi
  rec "v2_$tagv" "$OUT/${LOOK}_$tagv.mp4" "$N" 1 "$x"
  rm -rf "${dirs[@]}"
done
if [ -n "$V1" ]; then   # how far v1's colours drift when a player decodes the untagged file as BT.709 (what YouTube/players do for HD)
  e=$(ffmpeg -hide_banner -i "$OUT/${LOOK}_v1.mp4" -i "$OUT/${LOOK}_v1.mp4" -lavfi "[0]scale=in_color_matrix=bt601:in_range=tv,format=gbrp[a];[1]scale=in_color_matrix=bt709:in_range=tv,format=gbrp[b];[a][b]psnr" -f null - 2>&1 | grep -o 'average:[0-9.inf]*' | cut -d: -f2)
  echo "{\"look\":\"$LOOK\",\"variant\":\"v1_colour_as_played\",\"psnr_db_vs_intended\":\"$e\"}" >> "$J"
fi
cat "$J"
