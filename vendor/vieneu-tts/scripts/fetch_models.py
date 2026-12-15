#!/usr/bin/env python3
"""Tải model VieNeu-TTS v3 Turbo (ONNX/CPU) + codec MOSS về thư mục cục bộ, KHÓA theo commit.

    python fetch_models.py [--home ~/.vieneu-tts] [--precision both|int8|fp32]

- Mỗi repo được tải đúng commit SHA ghi trong PINS (không theo nhánh `main`), nên
  tác giả có đẩy bản mới lên HuggingFace thì máy này vẫn chạy bản đã kiểm tra.
- Mỗi file LFS được so sha256 với giá trị HuggingFace công bố cho đúng commit đó.
  Sai một file là dừng, không chạy model lạ.
- Ghi <home>/models/manifest.json (commit, sha256, giấy phép) để pipeline ghi
  nguồn gốc vào từng file âm thanh xuất ra.
Sau bước này pipeline chạy với HF_HUB_OFFLINE=1: không gọi mạng nữa.
"""
import argparse
import hashlib
import json
import os
import sys
import urllib.request
from pathlib import Path

PINS = {
    "vieneu-v3-turbo": {
        "repo": "pnnbao-ump/VieNeu-TTS-v3-Turbo",
        "revision": "b5daee790bf7f94da74232259b4d8388dd2b80a7",  # 2026-12-05
        "license": "Apache-2.0",
        "base": ["LICENSE", "NOTICE", "README.md", "denoiser.onnx", "speaker_encoder.onnx"],
        "int8": ["onnx_int8/*"],
        "fp32": ["onnx_update/*"],
    },
    "moss-codec-nano-onnx": {
        "repo": "OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX",
        "revision": "ceff0d0749bfb3fa2d61149794ec6feef0d1e1ae",  # 2026-04-17
        "license": "Apache-2.0",
        "base": [
            "README.md", "LICENSE*",
            "moss_audio_tokenizer_decode_full.onnx", "moss_audio_tokenizer_decode_shared.data",
            "moss_audio_tokenizer_decode_step.onnx", "codec_browser_onnx_meta.json",
            "moss_audio_tokenizer_encode.onnx", "moss_audio_tokenizer_encode.data",
        ],
    },
}


def lfs_hashes(repo: str, revision: str) -> dict:
    """{path: sha256} cho mọi file LFS ở đúng commit (API công khai của HuggingFace)."""
    url = f"https://huggingface.co/api/models/{repo}/tree/{revision}?recursive=1"
    with urllib.request.urlopen(url, timeout=60) as r:  # noqa: S310 (URL cố định, https)
        tree = json.load(r)
    return {f["path"]: f["lfs"]["oid"] for f in tree if f.get("type") == "file" and f.get("lfs")}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--home", default=os.environ.get("VIENEU_TTS_HOME", str(Path.home() / ".vieneu-tts")))
    ap.add_argument("--precision", choices=["both", "int8", "fp32"], default="both")
    a = ap.parse_args()

    from huggingface_hub import snapshot_download

    models = Path(a.home).expanduser() / "models"
    models.mkdir(parents=True, exist_ok=True)
    manifest = {"pins": {}}
    for name, pin in PINS.items():
        patterns = list(pin["base"])
        if "int8" in pin and a.precision in ("both", "int8"):
            patterns += pin["int8"]
        if "fp32" in pin and a.precision in ("both", "fp32"):
            patterns += pin["fp32"]
        dest = models / name
        print(f"↓ {pin['repo']}@{pin['revision'][:10]} → {dest}", file=sys.stderr)
        snapshot_download(pin["repo"], revision=pin["revision"], local_dir=str(dest),
                          allow_patterns=patterns)
        expected = lfs_hashes(pin["repo"], pin["revision"])
        checked = {}
        for rel, want in expected.items():
            p = dest / rel
            if not p.exists():
                continue  # file không nằm trong allow_patterns (vd. model.safetensors cho GPU)
            got = sha256(p)
            if got != want:
                print(f"✗ SHA256 SAI: {rel}\n  cần {want}\n  có  {got}", file=sys.stderr)
                return 3
            checked[rel] = got
        print(f"  ✓ {len(checked)} file LFS khớp sha256", file=sys.stderr)
        manifest["pins"][name] = {"repo": pin["repo"], "revision": pin["revision"],
                                  "license": pin["license"], "dir": str(dest), "sha256": checked}
    (models / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"✓ manifest: {models / 'manifest.json'}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
