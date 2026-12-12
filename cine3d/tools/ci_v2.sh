#!/usr/bin/env bash
# Cine3D V2 CI helper (used by .github/workflows/cine3d-v2.yml; runs from the cine3d/ directory).
#   ci_v2.sh film  <queue.json>            -> prints the film path (generated, public bench, or decrypted private film)
#   ci_v2.sh chunk <plan.json> <chunk-id>  -> render one chunk (skip if its key is already in the cache release), upload it
#   ci_v2.sh fetch <plan.json> <dir>       -> download every chunk of the plan into <dir>/<key>/ (prints missing ids)
#   ci_v2.sh seal  <tag> <name> <file>...  -> encrypt results to the owner key (files > 1.9 GiB are split first)
# Env: CACHE_TAG (release that stores finished chunks, keyed by content), PRIVATE=1 (encrypt chunks with TOON_RUN_KEY),
#      RUN_KEY_FILE (file holding TOON_RUN_KEY), ATTEMPTS (default 2), GH_TOKEN.
# Chunk assets are content-addressed (<key>.tar[.enc]): a re-run, a retried job or a later film that renders the same frames
# reuses them; a changed scene gets a new key and is rendered again. Nothing private is ever stored unencrypted.
set -euo pipefail
cmd=$1; shift
CACHE_TAG=${CACHE_TAG:-cine3d-v2-cache}; ATTEMPTS=${ATTEMPTS:-2}
asset_name() { if [ "${PRIVATE:-0}" = 1 ]; then echo "$1.tar.enc"; else echo "$1.tar"; fi; }
have_asset() { gh release view "$CACHE_TAG" --json assets --jq '.assets[].name' 2>/dev/null | grep -qx "$1"; }
enc() { openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass "file:$RUN_KEY_FILE" "$@"; }
dec() { openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass "file:$RUN_KEY_FILE" "$@"; }

case "$cmd" in
setup)   # pinned Lemo-Opuscar (three r170, playwright-core, fonts, Poly Haven assets, SFX) + Chromium; restored from actions/cache
  if [ ! -d "$LEMO_ROOT/node_modules/three" ]; then
    git init -q "$LEMO_ROOT" && cd "$LEMO_ROOT"
    git remote add origin https://github.com/lemomo-ai/lemo-opuscar.git
    git sparse-checkout set --no-cone /core/assets/polyhaven/ /core/fonts/ /core/audio/ /package.json /package-lock.json
    git fetch -q --depth 1 --filter=blob:none origin "$LEMO_SHA" && git checkout -q FETCH_HEAD
    npm ci --no-audit --no-fund --silent && npx playwright-core install chromium
  fi
  pk=(); for x in ffmpeg jq; do command -v $x >/dev/null || pk+=($x); done
  python3 -c "import numpy, scipy, soundfile" 2>/dev/null || pk+=(python3-numpy python3-scipy python3-soundfile)
  [ ${#pk[@]} = 0 ] || { sudo apt-get -qq update && sudo apt-get -qq install -y "${pk[@]}" >/dev/null; }
  nproc; free -g | head -2 ;;

film)
  q=$1
  gen=$(jq -c '.film.generate // empty' "$q"); path=$(jq -r '.film.path // empty' "$q"); ring=$(jq -r '.film.keyring // empty' "$q")
  if [ -n "$gen" ]; then
    look=$(jq -r '.film.generate.look' "$q"); min=$(jq -r '.film.generate.min' "$q"); seed=$(jq -r '.film.generate.seed // 7' "$q")
    [[ "$look" =~ ^[a-z]+$ && "$min" =~ ^[0-9]+$ && "$seed" =~ ^[0-9]+$ ]] || { echo "bad generate spec" >&2; exit 2; }
    mkdir -p bench/build; out="bench/build/longbench-$look-${min}m.json"
    node tools/make_longbench.mjs --look "$look" --min "$min" --seed "$seed" --out "$out" >&2; echo "$out"
  elif [ -n "$path" ]; then
    [[ "$path" =~ ^bench/[A-Za-z0-9_.-]+\.json$ ]] || { echo "only public bench/*.json films by path" >&2; exit 2; }; echo "$path"
  elif [ -n "$ring" ]; then   # private film: keyring committed next to the queue, opened with TOON_RUN_KEY (never logged)
    id=$(jq -r '.film.id' "$q")
    [[ "$ring" =~ ^[A-Za-z0-9_.-]+\.keyring\.enc$ && "$id" =~ ^[A-Za-z0-9_-]+$ ]] || { echo "bad keyring/id" >&2; exit 2; }
    mkdir -p "films/_ci/$id"
    dec -in "v2-queue/$ring" | tar -xf - -C "films/_ci/$id" --strip-components=1 "$id/film.json"
    echo "films/_ci/$id/film.json"
  else echo "queue has no film" >&2; exit 2; fi ;;

chunk)
  plan=$1; id=$2
  read -r key f0 f1 < <(jq -r --arg id "$id" '.chunks[] | select(.id == $id) | "\(.key) \(.f0) \(.f1)"' "$plan")
  film=$(jq -r '.film_path' "$plan"); prof=$(jq -r '.profile' "$plan"); fps=$(jq -r '.fps' "$plan"); part=$(jq -r '.part' "$plan")
  a=$(asset_name "$key")
  if have_asset "$a"; then echo "::notice title=chunk $id::cached ($key), not rendered"; exit 0; fi
  d="$RUNNER_TEMP/chunks/$key"; mkdir -p "$d"; ok=0
  for i in $(seq 1 "$ATTEMPTS"); do   # bounded retry; render_v2 resumes from the parts already finished in $d
    if node tools/render_v2.mjs "$film" --f0 "$f0" --f1 "$f1" --fps "$fps" --profile "$prof" --part "$part" --dir "$d" > "$d.log" 2>&1; then ok=1; break; fi
    echo "::warning title=chunk $id::attempt $i failed: $(tail -c 300 "$d.log" | tr '\n' ' ')"
  done
  [ $ok = 1 ] || exit 1
  s=$(jq -c '{frames, s_per_frame, wall_s, held_frames, retries}' "$d/chunk.json")
  echo "::notice title=chunk $id ($f0-$f1)::$s"
  tar -C "$d" -cf "$d.tar" .
  if [ "${PRIVATE:-0}" = 1 ]; then enc -in "$d.tar" -out "$RUNNER_TEMP/$a"; else mv "$d.tar" "$RUNNER_TEMP/$a"; fi
  gh release upload "$CACHE_TAG" "$RUNNER_TEMP/$a" --clobber
  rm -rf "$d" "$d.tar" "$RUNNER_TEMP/$a" ;;

fetch)
  plan=$1; dir=$2; mkdir -p "$dir"; missing=()
  names=$(gh release view "$CACHE_TAG" --json assets --jq '.assets[].name' 2>/dev/null || true)
  while read -r id key; do
    a=$(asset_name "$key")
    if ! grep -qx "$a" <<< "$names"; then missing+=("$id"); continue; fi
    gh release download "$CACHE_TAG" -p "$a" -D "$RUNNER_TEMP/dl" --clobber
    mkdir -p "$dir/$key"
    if [ "${PRIVATE:-0}" = 1 ]; then dec -in "$RUNNER_TEMP/dl/$a" | tar -xf - -C "$dir/$key"; else tar -xf "$RUNNER_TEMP/dl/$a" -C "$dir/$key"; fi
    rm -f "$RUNNER_TEMP/dl/$a"
  done < <(jq -r '.chunks[] | "\(.id) \(.key)"' "$plan")
  echo "${missing[*]:-}" ;;

seal)   # release assets are limited to 2 GiB: big files are sealed on their own (split if > 1.8 GB), small ones together
  tag=$1; name=$2; shift 2; small=(); i=0
  for f in "$@"; do
    [ -f "$f" ] || continue
    sz=$(stat -c%s "$f")
    if [ "$sz" -gt 1800000000 ]; then
      split -b 1700M -d "$f" "$f.part-"
      for p in "$f".part-*; do python3 ../toon/pipeline/sealed.py seal "$tag" "$name-p$i" "$p"; rm -f "$p"; i=$((i + 1)); done
    elif [ "$sz" -gt 200000000 ]; then python3 ../toon/pipeline/sealed.py seal "$tag" "$name-p$i" "$f"; i=$((i + 1))
    else small+=("$f"); fi
  done
  [ ${#small[@]} = 0 ] || python3 ../toon/pipeline/sealed.py seal "$tag" "$name" "${small[@]}"
  echo "sealed: $name (+ $i separate part(s) $name-p0..)" ;;
*) echo "unknown command $cmd" >&2; exit 2 ;;
esac
