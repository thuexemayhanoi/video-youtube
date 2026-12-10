#!/bin/sh
# Install stable-diffusion.cpp (MIT) for CPU + the FLUX.2 [klein] 4B model set (all Apache-2.0, no login, no API key).
# usage: sh toon/imggen/setup_sdcpp.sh            env: SDCPP_HOME (default ~/sdcpp), SDCPP_REF (pinned commit), JOBS,
#        SD_BUILD=avx2 (default, portable bin/sd-cli) | native (bin/sd-cli-native: -march=native, i.e. AVX-512/VNNI/BF16 on
#        the runner's Xeon; only for that CPU family), SD_Q8=1 (also fetch the Q8_0 diffusion model)
# Result: $SDCPP_HOME/bin/sd-cli[-native] and $SDCPP_HOME/models/{flux-2-klein-4b-Q4_0.gguf,Qwen3-4B-Q4_K_M.gguf,flux2-vae.safetensors}
# Re-running is cheap: an existing binary / model file is kept.
set -eu
H="${SDCPP_HOME:-$HOME/sdcpp}"; REF="${SDCPP_REF:-1f843098c1f25f432846aa7e4fc11011b53ff51c}"; J="${JOBS:-$(nproc)}"
B="${SD_BUILD:-avx2}"; OUT="$H/bin/sd-cli"; SRC="$H/src"
[ "$B" = native ] && { OUT="$H/bin/sd-cli-native"; SRC="$H/src-native"; }
mkdir -p "$H/bin" "$H/models"
if [ ! -x "$OUT" ]; then
  rm -rf "$SRC"; git init -q "$SRC"; cd "$SRC"
  git remote add origin https://github.com/leejet/stable-diffusion.cpp.git
  git fetch -q --depth 1 origin "$REF" && git checkout -q FETCH_HEAD
  git submodule update -q --init --depth 1 ggml thirdparty/libwebp thirdparty/libwebm
  # upstream name_conversion.cpp uses std::set without <set> at this commit (GCC 13 on ubuntu-24.04 rejects it); patch the local copy only
  grep -q '^#include <set>' src/name_conversion.cpp || sed -i '1i #include <set>' src/name_conversion.cpp
  # portable x86-64 build (AVX2/FMA/F16C), not -march=native: the binary is cached and reused on other runners
  if [ "$B" = native ]; then cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DGGML_NATIVE=ON >/dev/null
  else cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DGGML_NATIVE=OFF -DGGML_AVX=ON -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON >/dev/null; fi
  cmake --build build --config Release -j "$J" --target sd-cli >/dev/null
  cp build/bin/sd-cli "$OUT"
fi
get() { [ -s "$H/models/$2" ] || curl -fsSL --retry 4 -o "$H/models/$2.part" "$1" && mv "$H/models/$2.part" "$H/models/$2" 2>/dev/null || true; }
get https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q4_0.gguf flux-2-klein-4b-Q4_0.gguf
get https://huggingface.co/unsloth/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf Qwen3-4B-Q4_K_M.gguf
get https://huggingface.co/Comfy-Org/Flux-2-Klein-4B/resolve/main/split_files/vae/flux2-vae.safetensors flux2-vae.safetensors
[ "${SD_Q8:-0}" = 1 ] && get https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q8_0.gguf flux-2-klein-4b-Q8_0.gguf
ls -la "$H/bin" "$H/models"
