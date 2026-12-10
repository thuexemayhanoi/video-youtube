#!/bin/sh
# Download + verify + decrypt an encrypted render bundle published by .github/workflows/toon.yml.
# usage: sh toon/pipeline/fetch_release.sh <ID> [dest_dir]   (needs the private key at $TOON_KEY, never committed)
set -eu
ID=$1; DEST=${2:-/root/toon/deliver/$ID}; TAG=${TOON_TAG:-toon-$ID}; KEY=${TOON_KEY:-/root/toon/keys/toon-priv.pem}
REPO=${TOON_REPO:-thuexemayhanoi/video-youtube}; URL=https://github.com/$REPO/releases/download/$TAG
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for f in "$ID.bundle.enc" "$ID.key.enc" "$ID.bundle.sha256"; do curl -fsSL --retry 4 -o "$T/$f" "$URL/$f"; done
(cd "$T" && sha256sum -c "$ID.bundle.sha256" >/dev/null) || { echo "sha256 mismatch"; exit 1; }
k=$(openssl pkeyutl -decrypt -inkey "$KEY" -pkeyopt rsa_padding_mode:oaep -in "$T/$ID.key.enc")
mkdir -p "$DEST"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass "pass:$k" -in "$T/$ID.bundle.enc" | tar -xf - -C "$DEST"
unset k; ls -la "$DEST"
