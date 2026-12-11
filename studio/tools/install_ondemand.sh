#!/bin/sh
# Tools behind the on-demand skills (studio/skills-ondemand/). CPU only, 0 đ, no keys. Idempotent, pinned.
#   sh studio/tools/install_ondemand.sh          # earshot + QA venv + espeak-ng
#   sh studio/tools/install_ondemand.sh check
# Needs network to pypi.org, github.com (earshot) and the apt mirror (espeak-ng). Nothing is written inside the repo.
set -eu
ROOT=${STUDIO_HOME:-/root/studio}
EARSHOT_REV=7a7f7c5c70d4a763a1eca4b3666af7c77e313f97   # Leonxlnx/earshot (MIT; rendered sounds free for commercial use)
check() {
  "$ROOT/earshot-venv/bin/earshot" --version &&
  "$ROOT/qa-venv/bin/python" -c "import cv2, numpy, scipy, soundfile, PIL; print('qa-venv OK')" &&
  espeak-ng --version | head -1
}
[ "${1:-}" = check ] && { check; exit $?; }
mkdir -p "$ROOT"
# 1. earshot (SFX bank: 922 designs from CC0 / public-domain recordings, rendered by code; base install has no model)
[ -x "$ROOT/earshot-venv/bin/earshot" ] || { python3 -m venv "$ROOT/earshot-venv";
  "$ROOT/earshot-venv/bin/pip" install -q "earshot @ git+https://github.com/Leonxlnx/earshot@$EARSHOT_REV"; }
# 2. QA venv for retention-oracle / rhythm-architect / 3d-animator lipsync.py / cine3d tools/face.py
[ -x "$ROOT/qa-venv/bin/python" ] || { python3 -m venv "$ROOT/qa-venv";
  "$ROOT/qa-venv/bin/pip" install -q numpy scipy soundfile pillow opencv-python-headless; }
# 3. espeak-ng: Vietnamese G2P for lipsync.py (without it lipsync falls back to rough English letter rules)
command -v espeak-ng >/dev/null || apt-get install -y -q espeak-ng >/dev/null
check
