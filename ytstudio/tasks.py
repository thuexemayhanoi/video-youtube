"""Nhận nhiệm vụ -> Claude viết kịch bản -> (tuỳ chọn) render -> ghi kết quả.

Nhiệm vụ đến từ 2 cửa, cùng một định dạng:
  1. File JSON đẩy vào tasks/inbox/  (Claude Code hoặc Tổng Thống commit lên)
  2. GitHub Issue dùng form "Video task"
{
  "channel": "demo-vi", "brief": "Chủ đề / yêu cầu", "count": 2, "format": "long|short",
  "minutes": 5, "language": "", "source_url": "", "notes": "", "render": true
}
"""
from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path

from .config import ROOT, load_channel
from .writer import build_prompt, call_claude, fetch_source_text, to_scripts

ISSUE_FIELDS = {
    "kênh": "channel", "channel": "channel",
    "nhiệm vụ": "brief", "brief": "brief", "chủ đề": "brief",
    "số video": "count", "count": "count",
    "định dạng": "format", "format": "format",
    "số phút": "minutes", "minutes": "minutes",
    "ngôn ngữ": "language", "language": "language",
    "nguồn tham khảo": "source_url", "source url": "source_url",
    "ghi chú": "notes", "notes": "notes",
    "render": "render",
}


def parse_issue_body(body: str) -> dict:
    """Đọc nội dung Issue form (### Tiêu đề\\n\\ngiá trị)."""
    task = {}
    for m in re.finditer(r"^###\s+(.+?)\s*\n(.*?)(?=^###\s|\Z)", body or "", re.M | re.S):
        label = re.sub(r"\s*\(.*?\)\s*$", "", m.group(1)).strip().lower()
        key = ISSUE_FIELDS.get(label)
        val = m.group(2).strip()
        if not key or not val or val == "_No response_":
            continue
        task[key] = val
    if "format" in task:
        task["format"] = "short" if "short" in task["format"].lower() else "long"
    if "render" in task:
        task["render"] = not re.search(r"duyệt|review|draft|chờ", task["render"], re.I)
    for k, cast in (("count", int), ("minutes", float)):
        if k in task:
            try:
                task[k] = cast(re.findall(r"[\d.]+", task[k])[0])
            except (IndexError, ValueError):
                task.pop(k)
    return task


def validate(task: dict) -> dict:
    if not task.get("channel"):
        raise ValueError("Thiếu 'channel'")
    if not (task.get("brief") or "").strip():
        raise ValueError("Thiếu 'brief' (nội dung nhiệm vụ)")
    task.setdefault("count", 1)
    task.setdefault("render", True)
    return task


def write_scripts(task: dict, task_id: str) -> tuple[list[Path], dict]:
    channel = load_channel(task["channel"])
    if task.get("format") and task["format"] not in ("long", "short"):
        raise ValueError("format phải là long hoặc short")
    if task.get("source_url"):
        task["_source_text"] = fetch_source_text(task["source_url"])
    t0 = time.time()
    data, usage = call_claude(build_prompt(task, channel))
    usage["seconds"] = round(time.time() - t0, 1)
    scripts = to_scripts(data, task, task_id, channel)
    if not scripts:
        raise RuntimeError("Claude không trả về kịch bản nào")
    out_dir = Path(channel["dir"]) / "scripts"
    out_dir.mkdir(parents=True, exist_ok=True)
    paths = []
    for s in scripts:
        p = out_dir / f"{s['id']}.json"
        p.write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        paths.append(p)
    return paths, usage


def run_url() -> str:
    s, r, i = (os.environ.get(k) for k in ("GITHUB_SERVER_URL", "GITHUB_REPOSITORY", "GITHUB_RUN_ID"))
    return f"{s}/{r}/actions/runs/{i}" if s and r and i else ""


def summary_markdown(task: dict, task_id: str, paths: list[Path], usage: dict, rendered: list[dict]) -> str:
    lines = [f"### 🎬 Nhiệm vụ `{task_id}` — kênh `{task['channel']}`", ""]
    lines.append(f"Claude ({usage.get('model')}) đã viết **{len(paths)} kịch bản** "
                 f"({usage.get('input_tokens')} input / {usage.get('output_tokens')} output tokens, "
                 f"{usage.get('seconds')}s).")
    lines.append("")
    for p in paths:
        s = json.loads(p.read_text(encoding="utf-8"))
        rel = p.relative_to(ROOT)
        lines.append(f"- **{s['title']}** — {len(s['scenes'])} cảnh — `{rel}` [{s['status']}]")
    lines.append("")
    if rendered:
        ok = [r for r in rendered if r.get("ok")]
        lines.append(f"Render: {len(ok)}/{len(rendered)} video thành công. Tải video ở mục **Artifacts** của lần chạy.")
        for r in rendered:
            mark = "✅" if r.get("ok") else "❌"
            lines.append(f"  - {mark} `{r['id']}` ({r['format']}) {r.get('duration', '')}s {r.get('error', '')}")
    else:
        lines.append("Kịch bản đang ở trạng thái **draft**. Kiểm tra rồi bình luận `/render` để dựng video.")
    if run_url():
        lines += ["", f"Lần chạy: {run_url()}"]
    return "\n".join(lines) + "\n"
