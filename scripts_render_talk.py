"""Dựng short thủy mặc có thoại cho kênh linh-thu-thuy-mac: python3 scripts_render_talk.py <id...> (lo1-1-01 ...)."""
import json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from ytstudio.rig import Rig
from ytstudio.talk import render_talk

D = Path(__file__).parent / "channels/linh-thu-thuy-mac"
OUT = Path(__file__).parent / "output/linh-thu-thuy-mac-talk"
man = json.loads((D / "rigs/manifest.json").read_text())
ch = json.loads((D / "channel.json").read_text())
trav = (D / "rigs/ink-talk/traveler.svg").read_text()
for key in sys.argv[1:]:
    name, kind, _ = man[key]
    sid = next(p.stem for p in (D / "scripts").glob(f"linh-thu-shorts-{key}-*.json"))
    out = OUT / sid
    if (out / "video.mp4").exists():
        print(key, "đã có, bỏ qua", flush=True)
        continue
    sc = json.loads((D / f"scripts/{sid}.json").read_text())
    sb = json.loads((D / f"storyboards-talk/{sid}.json").read_text())
    rigs = {"creature": Rig((D / f"rigs/ink-talk/{name}.svg").read_text(), kind), "traveler": Rig(trav, "traveler")}
    t = time.time()
    tmp_out = out.with_name(out.name + ".part")
    r = render_talk(sc, sb, ch, rigs, tmp_out, preset="medium")
    tmp_out.rename(out)
    print(key, r, round(time.time() - t), "s", flush=True)
