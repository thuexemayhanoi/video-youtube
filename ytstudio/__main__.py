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
import os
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
    results = render_jobs(ch, jobs, a.format, Path(a.out), a.preset)
    fails = sum(not r["ok"] for r in results)
    print(f"Xong: {len(results)} video, {fails} lỗi -> {a.out}")
    return 1 if fails else 0


def render_jobs(ch, jobs, fmt_override, out_root: Path, preset="medium"):
    results = []
    for f, s in jobs:
        fmts = [fmt_override] if fmt_override else ([s["format"]] if s.get("format") else ch["formats"])
        for fmt in fmts:
            out = out_root / ch["id"] / s["id"] / fmt
            print(f"▶ [{ch['id']}] {s['id']} ({fmt}) — {s.get('title', '')}")
            t0 = time.time()
            try:
                meta = render_script(s, ch, fmt, out, f.parent, preset)
                print(f"  ✔ {out}/video.mp4  {meta['duration_sec']}s  ({time.time() - t0:.0f}s render)")
                results.append({"id": s["id"], "format": fmt, "ok": True, "duration": meta["duration_sec"]})
            except Exception as e:  # một video lỗi không làm hỏng cả lô
                print(f"  ✘ lỗi: {e}")
                results.append({"id": s["id"], "format": fmt, "ok": False, "error": str(e)[:300]})
    return results


def cmd_task(a):
    """Xử lý nhiệm vụ: từ file tasks/inbox/*.json hoặc từ sự kiện GitHub Issue."""
    from .tasks import parse_issue_body, summary_markdown, validate, write_scripts
    summary_path = Path(a.summary) if a.summary else None
    if a.file:
        src = Path(a.file)
        task = json.loads(src.read_text(encoding="utf-8"))
        task_id = src.stem
        if task.get("puppet"):  # {"puppet": "<glob id>"}: short rối bóng
            task["cine"], task["style"] = task["puppet"], "puppet"
        if task.get("cine"):  # {"cine": ["<script id>"], "rigs": {...}}: short hoạt hình thủy mặc
            md = _cine(task, Path(a.out), a.preset)
            mode = "done"
        elif task.get("rerender"):  # {"rerender": "<mã nhiệm vụ cũ>"}: dựng lại kịch bản đã có, không gọi Claude
            mode, glob_id = "render", str(task["rerender"])
            if task.get("art"):  # {"rerender": "...", "art": true}: Claude vẽ linh thú (SVG) trước khi dựng
                _draw_art(glob_id)
        else:
            task, mode = validate(task), "write"
    else:
        event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
        issue = event["issue"]
        task_id = f"issue-{issue['number']}"
        body = (event.get("comment") or {}).get("body", "")
        mode = "render" if body.strip().lower().startswith("/render") else "write"
        task = parse_issue_body(issue.get("body", ""))
        if mode == "write":
            task = validate(task)
        glob_id = task_id
    if mode == "done":
        pass
    elif mode == "write":
        paths, usage = write_scripts(task, task_id)
        rendered = []
        if task.get("render", True):
            ch = load_channel(task["channel"])
            jobs = [(p, json.loads(p.read_text(encoding="utf-8"))) for p in paths]
            rendered = render_jobs(ch, jobs, None, Path(a.out), a.preset)
        md = summary_markdown(task, task_id, paths, usage, rendered)
    else:  # /render: dựng các kịch bản đã viết cho issue này
        paths = sorted(Path(ROOT / "channels").glob(f"*/scripts/{glob_id}-*.json"))
        if not paths:
            raise SystemExit(f"Chưa có kịch bản nào cho {glob_id}")
        rendered = []
        for cid in sorted({p.parent.parent.name for p in paths}):
            ch = load_channel(cid)
            jobs = []
            for p in paths:
                if p.parent.parent.name != cid:
                    continue
                s = json.loads(p.read_text(encoding="utf-8"))
                s["status"] = "ready"
                p.write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                jobs.append((p, s))
            rendered += render_jobs(ch, jobs, None, Path(a.out), a.preset)
        ok = sum(r["ok"] for r in rendered)
        md = f"### 🎞️ Render `{glob_id}`: {ok}/{len(rendered)} video thành công\n\n" + "\n".join(
            f"- {'✅' if r['ok'] else '❌'} `{r['id']}` ({r['format']}) {r.get('duration', '')}s {r.get('error', '')}"
            for r in rendered)
        from .tasks import run_url
        if run_url():
            md += f"\n\nLần chạy: {run_url()}\n"
    print(md)
    if summary_path:
        summary_path.parent.mkdir(parents=True, exist_ok=True)
        summary_path.write_text(md, encoding="utf-8")
    if a.file and a.done_dir:
        done = Path(a.done_dir)
        done.mkdir(parents=True, exist_ok=True)
        (done / f"{task_id}.md").write_text(md, encoding="utf-8")
        (done / f"{task_id}.json").write_text(Path(a.file).read_text(encoding="utf-8"), encoding="utf-8")
        Path(a.file).unlink()
    return 0


def _cine(task: dict, out_root: Path, preset: str) -> str:
    """Dựng short hoạt hình: storyboard (Opus, lưu lại) + rig nhân vật có sẵn -> MP4."""
    from .cine import render_cine, storyboard
    from .rig import Rig
    lines = []
    ids = task["cine"]
    if isinstance(ids, str):  # mẫu glob, ví dụ "linh-thu-shorts-lo1-1-*"
        ids = sorted(p.stem for p in Path(ROOT / "channels").glob(f"*/scripts/{ids}.json"))
    for sid in ids:
        p = next(Path(ROOT / "channels").glob(f"*/scripts/{sid}.json"))
        ch = load_channel(p.parent.parent.name)
        d = Path(ch["dir"])
        script = json.loads(p.read_text(encoding="utf-8"))
        man = json.loads((d / "rigs" / "manifest.json").read_text(encoding="utf-8"))
        key = next(k for k in man if sid.startswith(f"linh-thu-shorts-{k}-"))
        rig_name, kind = man[key][0], man[key][1]
        sbp = d / "storyboards" / f"{sid}.json"
        if not sbp.is_file():
            sb, u = storyboard(script, kind)
            sbp.parent.mkdir(parents=True, exist_ok=True)
            sbp.write_text(json.dumps(sb, ensure_ascii=False, indent=2), encoding="utf-8")
        sb = json.loads(sbp.read_text(encoding="utf-8"))
        puppet = task.get("style") == "puppet"
        rd = d / "rigs" / ("puppet" if puppet else "ink")
        rigs = {"creature": Rig((rd / f"{rig_name}.svg").read_text(encoding="utf-8"), kind),
                "traveler": Rig((rd / "traveler.svg").read_text(encoding="utf-8"), "traveler")}
        t0 = time.time()
        try:
            out = out_root / ch["id"] / sid / "short"
            if puppet:
                from .puppet import render_puppet
                r = render_puppet(script, sb, ch, rigs, d / "scenery", out, preset)
            else:
                r = render_cine(script, sb, ch, rigs, out, preset)
            _write_meta(script, ch, out, r["duration_sec"])
            lines.append(f"- ✅ `{sid}` {r['duration_sec']}s, {r['shots']} cảnh ({time.time() - t0:.0f}s dựng)")
        except Exception as e:
            lines.append(f"- ❌ `{sid}`: {str(e)[:300]}")
    return "### 🎬 Short hoạt hình thủy mặc\n\n" + "\n".join(lines)


def _write_meta(script: dict, ch: dict, out: Path, dur: float):
    title = script["title"]
    if "#shorts" not in title.lower() and len(title) <= 90:
        title += " #shorts"
    desc = [script.get("description", "").strip(), ch.get("description_footer", "").strip(),
            " ".join(ch.get("hashtags", []))]
    meta = {"channel": ch["id"], "format": "short", "language": "vi", "title": title[:100],
            "description": "\n\n".join(x for x in desc if x)[:5000],
            "tags": list(dict.fromkeys([*script.get("tags", []), *ch.get("default_tags", [])]))[:30],
            "duration_sec": dur, "subtitles_burned": True, "has_voiceover": True, "privacy": "private"}
    (out / "metadata.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")


def _draw_art(glob_id: str):
    from concurrent.futures import ThreadPoolExecutor
    from .art import ensure_art
    paths = sorted(Path(ROOT / "channels").glob(f"*/scripts/{glob_id}-*.json"))

    def one(p):
        for attempt in range(2):
            try:
                out, u = ensure_art(p)
                print(f"  🎨 {out.name} {u}")
                return
            except Exception as e:  # SVG hỏng hoặc lỗi mạng: thử lại 1 lần, sau đó dựng không có tranh
                print(f"  ! vẽ {p.name} lần {attempt + 1}: {e}")
    with ThreadPoolExecutor(5) as ex:
        list(ex.map(one, paths))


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
    t = sub.add_parser("task", help="nhận nhiệm vụ -> Claude viết kịch bản -> render")
    t.add_argument("--file", help="tasks/inbox/<id>.json (bỏ trống = đọc sự kiện GitHub Issue)")
    t.add_argument("--summary", help="ghi báo cáo markdown ra file")
    t.add_argument("--done-dir", default=str(ROOT / "tasks" / "done"))
    t.add_argument("--preset", default="medium")
    t.add_argument("--out", default=str(ROOT / "output"))
    a = p.parse_args(argv)
    return {"channels": cmd_channels, "new-channel": cmd_new, "pull": cmd_pull, "render": cmd_render,
            "task": cmd_task}[a.cmd](a) or 0


if __name__ == "__main__":
    sys.exit(main())
