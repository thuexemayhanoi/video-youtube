#!/usr/bin/env python3
"""Fetch the open models at pinned versions, once. About 1.4 GB from Hugging Face, no account, no fee.

    python setup_models.py             everything
    python setup_models.py --face      acting and lip sync only
    python setup_models.py --room --voice"""

import argparse
import os
from pathlib import Path

HOME = Path(os.environ.get("HORROR_HOME", Path.home() / ".cache" / "horror_studio"))
SETS = {  # repo, commit, folder, files, licence
    "face": [("KlingTeam/LivePortrait", "82a4fa6735ca58432b6ce39301b4b9ee066dea47", "lp", ["liveportrait/base_models/*", "liveportrait/retargeting_models/*", "liveportrait/landmark.onnx"], "MIT"),
             ("kingfang008/BonFrame-JoyVASA-ONNX", "521946da4e2d155626ccc5cec4939f2fe134e74c", "joy", ["*.onnx", "*.json", "*.npz", "README.md"], "MIT"),
             ("opencv/face_recognition_sface", "3d7082438a6e4551e840c9b2bb60b71e8da4b524", "sface", ["face_recognition_sface_2021dec.onnx", "LICENSE"], "Apache-2.0")],
    "cast": [("onnx-community/BEN2-ONNX", "c552aa82688edce09f0ac9d2e31ad53d9d629010", "ben2", ["onnx/model_fp16.onnx", "README.md"], "MIT"),
             ("litert-community/MediaPipe-ImageSegmenter-Selfie-Multiclass", "c7b7e9e0f1e73c10a12114379077b5257e60c25c", "parts", ["selfie_multiclass_256x256.tflite", "README.md"], "Apache-2.0")],
    "room": [("onnx-community/depth-anything-v2-small", "4472b7362082ad9968fee890ca0f1e5aca36b93d", "depth", ["onnx/model.onnx", "README.md"], "Apache-2.0")],
    "voice": [("onnx-community/Kokoro-82M-v1.0-ONNX", "1939ad2a8e416c0acfeecc08a694d14ef25f2231", "kokoro", ["onnx/model.onnx", "voices/a*.bin", "config.json", "README.md"], "Apache-2.0")],
}


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for k in SETS:
        p.add_argument("--" + k, action="store_true")
    a = vars(p.parse_args())
    from huggingface_hub import snapshot_download

    for k, v in SETS.items():
        if a[k] or not any(a.values()):
            for repo, rev, folder, files, lic in v:
                print("get", repo, rev[:8], lic, flush=True)
                snapshot_download(repo, revision=rev, local_dir=HOME / "models" / folder, allow_patterns=files)
    print("ready:", HOME)


if __name__ == "__main__":
    main()
