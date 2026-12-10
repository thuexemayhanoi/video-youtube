#!/bin/sh
# The pilot's six drawings with the free CPU generator ($LEMO_GEN_IMAGE = toon/imggen/sdgen.py), called exactly the way
# Lemo-Opuscar's own demo scripts call core/image/gen_image.py (same arguments, --timeout 360 included).
# The style suffix is Lemo's (CC BY-NC 4.0, read at run time, not copied here): sh $LIB/plugin/skills/lemo-opuscar/scripts/setup.sh demo manga-panels
# CPU budget used for the pilot on 2 vCPUs: SD_AREA=232000 SD_REF_AREA=110592 (≈11 min per plain drawing, ≈17–22 min with a reference).
HERE=$(cd "$(dirname "$0")/.." && pwd); cd "$HERE"
LIB=${LIB:-$HOME/lemo-opuscar}
GEN=${LEMO_GEN_IMAGE:?". production-kit/env.sh first (after install.sh imagegen)"}
SUFFIX=${STYLE_SUFFIX:-$LIB/styles/manga-panels/demo/tools/style_suffix.txt}
[ -f "$SUFFIX" ] || { echo "missing $SUFFIX (setup.sh demo manga-panels)"; exit 4; }
python3 "$GEN" --check || exit 4
export SD_AREA=${SD_AREA:-232000} SD_REF_AREA=${SD_REF_AREA:-110592}
S=$(cat "$SUFFIX"); mkdir -p gen
one() {  # name aspect refs...
  n=$1; a=$2; shift 2
  ls gen/${n}_*.png 2>/dev/null | grep -v -e wrongaspect -e '\.ref' | grep -q . && { echo "skip $n"; return 0; }
  refs=""; for r in "$@"; do f=$(ls gen/${r}_*.png 2>/dev/null | grep -v -e wrongaspect -e '\.ref' | tail -1)
    [ -n "$f" ] || { echo "$n needs gen/${r}_*.png first"; exit 1; }; refs="$refs --ref $f"; done
  echo "== $n ($a)$refs  $(date -u +%H:%M:%S)"
  python3 "$GEN" "$(cat prompts/$n.txt) $S" --aspect $a --out gen --name $n $refs --timeout 360 || echo "FAIL $n"
}
one mio_ref 3:4                 # the character reference: every later drawing of her gets this one, never a later output
one mio_run 16:9 mio_ref
one mio_eye 21:9 mio_ref
one mio_back 3:4 mio_ref
one station_bg 16:9
one train 16:9
echo "all done"
