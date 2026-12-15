#!/usr/bin/env bash
# GitHub Ubuntu runner dependency bootstrap. No third-party apt sources; no provider credentials.
set -euo pipefail
mode="${1:-render}"
[[ "$mode" == render || "$mode" == assemble ]] || { echo "usage: setup-ci-media.sh render|assemble" >&2; exit 2; }
: "${LEMO_ROOT:?LEMO_ROOT required}" "${LEMO_SHA:?pinned LEMO_SHA required}"
[[ "$LEMO_SHA" =~ ^[a-f0-9]{40}$ ]] || { echo "invalid LEMO_SHA" >&2; exit 2; }
apt_official() (
  set -euo pipefail
  . /etc/os-release
  [[ "$ID" == ubuntu && "$VERSION_CODENAME" == noble && "$(dpkg --print-architecture)" == amd64 ]] ||
    { echo "Automatic apt fallback supports Ubuntu 24.04 amd64 only; install missing dependencies explicitly." >&2; exit 1; }
  key=/usr/share/keyrings/ubuntu-archive-keyring.gpg
  test -r "$key"
  tmp=$(mktemp -d)
  trap 'sudo -n rm -rf -- "$tmp"' EXIT
  chmod 755 "$tmp"
  printf 'deb [signed-by=%s] https://archive.ubuntu.com/ubuntu noble main universe restricted multiverse\n' "$key" > "$tmp/ubuntu.list"
  printf 'deb [signed-by=%s] https://archive.ubuntu.com/ubuntu noble-updates main universe restricted multiverse\n' "$key" >> "$tmp/ubuntu.list"
  printf 'deb [signed-by=%s] https://security.ubuntu.com/ubuntu noble-security main universe restricted multiverse\n' "$key" >> "$tmp/ubuntu.list"
  chmod 644 "$tmp/ubuntu.list"
  mkdir "$tmp/lists"
  chmod 755 "$tmp/lists"
  # Restrict both source list and apt indices for this invocation, without editing /etc/apt.
  args=(-o "Dir::Etc::sourcelist=$tmp/ubuntu.list" -o Dir::Etc::sourceparts=- -o "Dir::State::lists=$tmp/lists" -o Acquire::Retries=3 -o Acquire::https::Timeout=30)
  sudo -n apt-get "${args[@]}" -o APT::Update::Error-Mode=any update
  sudo -n env DEBIAN_FRONTEND=noninteractive apt-get "${args[@]}" install -y --no-install-recommends "$@"
)
need=()
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then need+=(ffmpeg); fi
command -v jq >/dev/null || need+=(jq)
command -v python3 >/dev/null || need+=(python3)
if command -v python3 >/dev/null && ! python3 -c 'import numpy, scipy, soundfile' >/dev/null 2>&1; then
  if python3 -c 'import sys; assert sys.prefix != sys.base_prefix' >/dev/null 2>&1; then
    python3 -m pip install --disable-pip-version-check --retries 3 --timeout 30 numpy==2.2.6 scipy==1.15.3 soundfile==0.13.1
  else
    need+=(python3-numpy python3-scipy python3-soundfile)
  fi
fi
if (( ${#need[@]} )); then
  echo "Missing dependencies: ${need[*]}; using signed Ubuntu repositories only."
  apt_official "${need[@]}"
else
  echo "System dependencies already present: apt skipped."
fi
for cmd in ffmpeg ffprobe jq python3 git node; do command -v "$cmd" >/dev/null || { echo "Missing $cmd after setup" >&2; exit 1; }; done
python3 -c 'import numpy, scipy, soundfile; print("Python dependencies OK", numpy.__version__, scipy.__version__, soundfile.__version__)'
ffmpeg -version | sed -n '1p'
ffprobe -version | sed -n '1p'
encoders=$(ffmpeg -hide_banner -encoders 2>&1)
filters=$(ffmpeg -hide_banner -filters 2>&1)
grep -qE '[[:space:]]libx264[[:space:]]' <<< "$encoders"
grep -qE '[[:space:]]aac[[:space:]]' <<< "$encoders"
grep -qE '[[:space:]]loudnorm[[:space:]]' <<< "$filters"
# Smoke-test actual encoding, probing and audio normalization, not just PATH.
smoke=$(mktemp --suffix=.mp4)
trap 'rm -f "$smoke"' EXIT
ffmpeg -y -hide_banner -loglevel error -f lavfi -i color=c=black:s=64x64:r=24 -f lavfi -i sine=frequency=440:sample_rate=48000 -t 0.5 -c:v libx264 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac "$smoke"
ffprobe -v error -show_streams -of json "$smoke" | jq -e 'any(.streams[]; .codec_type=="video") and any(.streams[]; .codec_type=="audio")' >/dev/null
echo "PASS FFmpeg / ffprobe / H.264 / AAC / loudnorm."
# Pinned upstream audio only for assemble; renderer gets its existing assets and Node lockfile.
mkdir -p "$LEMO_ROOT"
if [[ ! -d "$LEMO_ROOT/.git" ]]; then
  git init -q "$LEMO_ROOT"
  git -C "$LEMO_ROOT" remote add origin https://github.com/lemomo-ai/lemo-opuscar.git
fi
[[ "$(git -C "$LEMO_ROOT" remote get-url origin)" == https://github.com/lemomo-ai/lemo-opuscar.git ]]
if [[ "$mode" == assemble ]]; then
  # Keep a populated render cache intact; otherwise only fetch the audio subtree.
  if [[ ! -d "$LEMO_ROOT/node_modules/three" ]]; then
    git -C "$LEMO_ROOT" sparse-checkout set --no-cone /core/audio/
  fi
else
  git -C "$LEMO_ROOT" sparse-checkout set --no-cone /core/assets/polyhaven/ /core/fonts/ /core/audio/ /package.json /package-lock.json
fi
if [[ "$(git -C "$LEMO_ROOT" rev-parse HEAD 2>/dev/null || true)" != "$LEMO_SHA" ]]; then
  git -C "$LEMO_ROOT" fetch -q --depth 1 --filter=blob:none origin "$LEMO_SHA"
  git -C "$LEMO_ROOT" checkout -q --detach FETCH_HEAD
fi
[[ "$(git -C "$LEMO_ROOT" rev-parse HEAD)" == "$LEMO_SHA" ]]
PYTHONPATH="$LEMO_ROOT/core/audio" python3 -c 'import sfx; assert sfx.SR == 48000; print("PASS pinned Lemo audio")'
if [[ "$mode" == render ]]; then
  : "${PLAYWRIGHT_BROWSERS_PATH:?PLAYWRIGHT_BROWSERS_PATH required for render}"
  if [[ ! -f "$LEMO_ROOT/node_modules/three/package.json" || ! -x "$LEMO_ROOT/node_modules/.bin/playwright-core" ]]; then
    (cd "$LEMO_ROOT" && npm ci --no-audit --no-fund --silent)
  fi
  (cd "$LEMO_ROOT" && node -e 'if(require("./node_modules/three/package.json").version!=="0.170.0")process.exit(1)' && ./node_modules/.bin/playwright-core install chromium)
else
  echo "Assemble-only: no npm, Chromium or browser installation."
fi
nproc
free -g | head -2
