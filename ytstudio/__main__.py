"""CLI — python -m ytstudio <lệnh>

  channels                                   liệt kê kênh
  new-channel <id> --name "..." --lang en    tạo kênh từ mẫu channels/_template
  pull   --channel X --wordpress URL|--rss URL|--json URL [--count N]   kéo API -> kịch bản nháp (status: draft)
  render --channel X [--script FILE ...] [--format long|short] [--tts none]
         (mặc định render mọi kịch bản status "ready" trong channels/X/scripts/)
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
import time
from pathlib import Path

from .config import CHANNELS, ROOT, list_channels, load_channel
from .render import render_script
from .sources import fetch_rss, fetch_wordpress, load_json


def cmd_channels(_a):
    for cid in list_channels():
        c = load_channel(cid)
        print(f"{cid:28} {c['language']:6} {','.join(c['formats']):11} tts={c['tts'].get('provider')}  {c['name']}")


def cmd_new(a):
    dst = CHANNELS / a.id
    if dst.exists():
        raise SystemExit(f"Kênh {a.id} đã tồn tại")
    shutil.copytree(CHANNELS / "_template", dst)
    cfg_path = dst / "channel.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    cfg.update({"name": a.name, "language": a.lang})
    if a.voice:
        cfg["tts"] = {**cfg.get("tts", {}), "voice": a.voice}
    cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Đã tạo {dst}")


def cmd_pull(a):
    ch = load_channel(a.channel)
    lang = ch["language"]
    if a.wordpress:
        scripts = fetch_wordpress(a.wordpress, a.count, a.post_id, a.search, lang)
    elif a.rss:
        scripts = fetch_rss(a.rss, a.count, lang)
    elif a.json:
        scripts = load_json(a.json)
    else:
        raise SystemExit("Cần --wordpress, --rss hoặc --json")
    out = Path(a.out) if a.out else Path(ch["dir"]) / "scripts"
    out.mkdir(parents=True, exist_ok=True)
    for s in scripts:
        if a.ready:
            s["status"] = "ready"
        p = out / f"{s['id']}.json"
        if p.exists() and not a.overwrite:
            print(f"  = bỏ qua (đã có) {p.relative_to(ROOT) if p.is_relative_to(ROOT) else p}")
            continue
        p.write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"  + {p}  [{s.get('status', 'ready')}] {s.get('title', '')}")


def cmd_render(a):
    ch = load_channel(a.channel)
    if a.tts:
        ch["tts"]["provider"] = a.tts
    if a.script:
        files = [Path(f) for f in a.script]
    else:
        files = sorted((Path(ch["dir"]) / "scripts").glob("*.json"))
    jobs = []
    for f in files:
        data = json.loads(f.read_text(encoding="utf-8"))
        for s in (data.get("items", [data]) if isinstance(data, dict) else data):
            if s.get("status", "ready") != "ready" and not a.script:
                print(f"  - bỏ qua {f.name}: status={s.get('status')}")
                continue
            jobs.append((f, s))
    if not jobs:
        print("Không có kịch bản 'ready' để render.")
        return 1
    fails = 0
    for f, s in jobs:
        fmts = [a.format] if a.format else ([s["format"]] if s.get("format") else ch["formats"])
        for fmt in fmts:
            out = Path(a.out) / ch["id"] / s["id"] / fmt
            print(f"▶ [{ch['id']}] {s['id']} ({fmt}) — {s.get('title', '')}")
            t0 = time.time()
            try:
                meta = render_script(s, ch, fmt, out, f.parent, a.preset)
                print(f"  ✔ {out}/video.mp4  {meta['duration_sec']}s  ({time.time() - t0:.0f}s render)")
            except Exception as e:  # một video lỗi không làm hỏng cả lô
                fails += 1
                print(f"  ✘ lỗi: {e}")
    print(f"Xong: {len(jobs)} kịch bản, {fails} lỗi -> {a.out}")
    return 1 if fails else 0



def main(argv=None):
    p = argparse.ArgumentParser(prog="ytstudio", description="Sản xuất video YouTube đa kênh, đa ngôn ngữ")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("channels")
    n = sub.add_parser("new-channel")
    n.add_argument("id")
    n.add_argument("--name", required=True)
    n.add_argument("--lang", default="en")
    n.add_argument("--voice")
    pl = sub.add_parser("pull")
    pl.add_argument("--channel", required=True)
    pl.add_argument("--wordpress")
    pl.add_argument("--rss")
    pl.add_argument("--json")
    pl.add_argument("--count", type=int, default=1)
    pl.add_argument("--post-id", type=int)
    pl.add_argument("--search")
    pl.add_argument("--ready", action="store_true", help="đánh dấu ready luôn (bỏ bước duyệt)")
    pl.add_argument("--overwrite", action="store_true")
    pl.add_argument("--out")
    r = sub.add_parser("render")
    r.add_argument("--channel", required=True)
    r.add_argument("--script", nargs="*")
    r.add_argument("--format", choices=["long", "short"])
    r.add_argument("--tts", choices=["none", "edge", "google", "files"])
    r.add_argument("--preset", default="medium", help="x264 preset (veryfast để test nhanh)")
    r.add_argument("--out", default=str(ROOT / "output"))
    a = p.parse_args(argv)
    return {"channels": cmd_channels, "new-channel": cmd_new, "pull": cmd_pull, "render": cmd_render}[a.cmd](a) or 0


if __name__ == "__main__":
    sys.exit(main())
