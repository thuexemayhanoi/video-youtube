"""An AI portrait becomes an actor: cut out to single hairs, head parted from the clothes.

    python tools/cast_actor.py --models DIR --picture nora_close.png --out films/HF01/assets/cast/nora-close.webp [--crop x,y,w,h]

Best picture: three-quarter view, lit from one side, whole head in frame, face at least 400 pixels tall,
plain background, mouth closed. Prints the box to put in film.json."""

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def main():
    p = argparse.ArgumentParser()
    for k in ("models", "picture", "out"):
        p.add_argument("--" + k, required=True)
    p.add_argument("--crop")
    p.add_argument("--faces", type=int, choices=(1, -1), default=1, help="1: looks to the right of the picture, -1: to the left")
    a = p.parse_args()
    from engine.cutout import Cutter, actor

    im = cv2.cvtColor(cv2.imread(a.picture), cv2.COLOR_BGR2RGB)
    if a.crop:
        x, y, w, h = map(int, a.crop.split(","))
        im = im[y:y + h, x:x + w].copy()
    if im.shape[0] > 1100:
        s = 1100 / im.shape[0]
        im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    cut = Cutter(a.models)
    rgba, torso, _ = actor(cut, im)
    if cut.face is None:
        sys.exit("No face found in this picture.")
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 92])
    cv2.imwrite(str(out.with_suffix("")) + ".parts" + out.suffix, torso, [cv2.IMWRITE_WEBP_QUALITY, 90])
    face = cut.face[2] / 0.62
    crown = bool(rgba[:3, :, 3].max() < 128)
    print(json.dumps(dict(file=out.name, box=cut.face, faces=a.faces, face_px=round(face), size=list(rgba.shape[1::-1]), whole_head=crown, ok=bool(face >= 250 and crown))))
    if not crown:
        print("The top of the head is cut off: usable only as a tight close-up. Ask for space above the hair.", file=sys.stderr)


if __name__ == "__main__":
    main()
