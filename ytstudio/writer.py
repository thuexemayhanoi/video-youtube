"""Claude (Anthropic API) viết kịch bản video từ một nhiệm vụ (brief).

Cần biến môi trường ANTHROPIC_API_KEY (GitHub Secret). Model mặc định: claude-opus-5-5,
đổi bằng biến CLAUDE_MODEL. Ảnh minh hoạ: tuỳ chọn PEXELS_API_KEY (ảnh Pexels, miễn phí dùng thương mại).
"""
from __future__ import annotations

import json
import os
import re
import urllib.parse
import urllib.request

from .sources import http_get, slugify, strip_html

DEFAULT_MODEL = "claude-opus-5-5"
MAX_VIDEOS = 10
MAX_SOURCE_CHARS = 60000

SCENE = {
    "type": "object",
    "properties": {
        "heading": {"type": "string", "description": "Chữ lớn trên màn hình, ngắn gọn"},
        "text": {"type": "string", "description": "Chữ phụ trên màn hình (có thể rỗng)"},
        "narration": {"type": "string", "description": "Lời đọc đầy đủ của cảnh"},
        "label": {"type": "string", "description": "Nhãn số như 01, 02 hoặc rỗng"},
        "chapter": {"type": "boolean"},
        "image_query": {"type": "string", "description": "Từ khoá tìm ảnh bằng tiếng Anh"},
    },
    "required": ["heading", "text", "narration", "label", "chapter", "image_query"],
    "additionalProperties": False,
}
SCHEMA = {
    "type": "object",
    "properties": {
        "videos": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                    "tags": {"type": "array", "items": {"type": "string"}},
                    "scenes": {"type": "array", "items": SCENE},
                },
                "required": ["title", "description", "tags", "scenes"],
                "additionalProperties": False,
            },
        }
    },
    "required": ["videos"],
    "additionalProperties": False,
}

SYSTEM = """You are the head scriptwriter for a multi-channel YouTube studio. You write complete, \
ready-to-produce video scripts that an automated pipeline turns into narrated videos (text cards over \
images, AI voiceover, captions).

How the pipeline uses your output:
- Scene 1 is the title card: `heading` is the short hook title shown big on screen; its narration is \
the spoken hook (1-2 sentences that make the viewer stay).
- Every other scene shows `label` (e.g. "01") + `heading` + `text` on screen while `narration` is read aloud.
- `image_query` is used to search a stock-photo library: write 2-5 concrete, visual English words \
(objects, places, scenes) - never abstract ideas, text, logos, brands or real private people.
- `chapter`: true for scenes that start a new section in long videos (the first scene is always \
the first chapter); false otherwise and for every scene in shorts.

Writing rules:
- Write title, description, tags, headings, text and narration in the channel language. Only \
image_query is in English.
- Narration is spoken text: natural sentences, no markdown, no emojis, no stage directions, no URLs.
- On-screen heading: at most about 60 characters; on-screen text: at most about 120 characters.
- Accuracy matters more than drama. Do not invent statistics, quotes, dates, studies or names. If \
you are not certain of a specific fact, state it generally or leave it out. Base factual claims on the \
provided source material when there is one.
- Content must be original and add value - no filler, no repetition between videos in one batch.
- Titles and descriptions must be honest about the content (no misleading clickbait), within YouTube \
policies. The description should be 2-4 short paragraphs; tags: 5-15 relevant phrases.
- Follow the channel profile (niche, audience, tone, notes) exactly."""


def _length_guide(fmt: str, minutes: float, lang: str, seconds: str = "") -> str:
    cjk = (lang or "").lower().split("-")[0] in ("ja", "zh", "ko")
    if fmt == "short":
        span = seconds if re.fullmatch(r"\d{1,2}-\d{1,2}", seconds or "") else "35-55"
        return (f"Format: YouTube Shorts (vertical), total narration {span} seconds including the outro, 5-7 scenes, "
                "the first 2 seconds must hook. Keep every scene's narration to 1-2 short sentences.")
    rate = "about 300 characters" if cjk else "about 140 words"
    return (f"Format: long-form landscape video, total narration about {minutes:g} minutes "
            f"(speaking rate {rate} per minute). Use 2-4 sentences of narration per scene and group scenes "
            "into 3-6 chapters of at least 10 seconds each.")


def fetch_source_text(url: str) -> str:
    """Tải nội dung trang tham khảo (WordPress REST JSON hoặc HTML) thành văn bản."""
    raw = http_get(url).decode("utf-8", "replace")
    try:
        data = json.loads(raw)
        if isinstance(data, list):
            data = data[0] if data else {}
        raw = (data.get("content", {}) or {}).get("rendered") or json.dumps(data, ensure_ascii=False)
    except (ValueError, AttributeError):
        raw = re.sub(r"(?is)<(script|style|nav|footer|header)[^>]*>.*?</\1>", " ", raw)
    text = strip_html(raw)
    if len(text) > MAX_SOURCE_CHARS:
        print(f"    ! nguồn dài {len(text)} ký tự, chỉ dùng {MAX_SOURCE_CHARS} ký tự đầu")
        text = text[:MAX_SOURCE_CHARS]
    return text


def build_prompt(task: dict, channel: dict) -> str:
    lang = task.get("language") or channel["language"]
    fmt = task.get("format") or channel["formats"][0]
    count = max(1, min(int(task.get("count", 1)), MAX_VIDEOS))
    profile = channel.get("profile") or {}
    parts = [
        f"Channel: {channel['name']}",
        f"Channel language: {lang}",
        "Channel profile:\n" + json.dumps(profile, ensure_ascii=False, indent=2),
        _length_guide(fmt, float(task.get("minutes", 5)), lang, str(task.get("seconds", ""))),
        f"Number of videos to write: {count} (each on a distinct angle of the brief).",
        f"Brief from the channel owner:\n{task['brief']}",
    ]
    if task.get("notes"):
        parts.append(f"Extra notes:\n{task['notes']}")
    if task.get("_source_text"):
        parts.append(f"Source material (from {task.get('source_url')}). Use it as the factual basis; "
                     f"do not copy sentences verbatim:\n<source>\n{task['_source_text']}\n</source>")
    return "\n\n".join(parts)


CRED_VARS = ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_FEDERATION_RULE_ID", "ANTHROPIC_ORGANIZATION_ID",
             "ANTHROPIC_SERVICE_ACCOUNT_ID", "ANTHROPIC_WORKSPACE_ID", "ANTHROPIC_IDENTITY_TOKEN_FILE")


def prepare_credentials():
    """Chuẩn bị đăng nhập cho SDK.

    - Bỏ biến rỗng (GitHub đặt secret/variable chưa tạo thành chuỗi rỗng; ANTHROPIC_API_KEY rỗng vẫn
      được ưu tiên và làm hỏng Workload Identity Federation).
    - Không có ANTHROPIC_API_KEY nhưng có CLAUDE_API_KEY: dùng CLAUDE_API_KEY.
    - Chạy trong GitHub Actions với WIF: lấy OIDC token MỚI (token GitHub chỉ sống ~5 phút) ghi vào
      ANTHROPIC_IDENTITY_TOKEN_FILE ngay trước khi tạo client.
    """
    for k in CRED_VARS + ("CLAUDE_API_KEY",):
        if k in os.environ and not os.environ[k].strip():
            del os.environ[k]
    # Môi trường cloud lưu key ở CLAUDE_API_KEY; SDK chỉ đọc ANTHROPIC_API_KEY. Chỉ gán trong tiến trình
    # này (không export ra shell) để Claude Code không dùng nhầm key thay cho đăng nhập của phiên.
    if "ANTHROPIC_API_KEY" not in os.environ and "CLAUDE_API_KEY" in os.environ:
        os.environ["ANTHROPIC_API_KEY"] = os.environ["CLAUDE_API_KEY"].strip()
    url, bearer = os.environ.get("ACTIONS_ID_TOKEN_REQUEST_URL"), os.environ.get("ACTIONS_ID_TOKEN_REQUEST_TOKEN")
    token_file = os.environ.get("ANTHROPIC_IDENTITY_TOKEN_FILE")
    if "ANTHROPIC_API_KEY" in os.environ or not (url and bearer and token_file
                                                and os.environ.get("ANTHROPIC_FEDERATION_RULE_ID")):
        return
    sep = "&" if "?" in url else "?"
    req = urllib.request.Request(f"{url}{sep}audience=https://api.anthropic.com",
                                 headers={"Authorization": f"Bearer {bearer}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        jwt = json.loads(r.read())["value"]
    with open(token_file, "w") as f:
        f.write(jwt)
    os.chmod(token_file, 0o600)


def call_claude(prompt: str, model: str | None = None, client=None) -> tuple[dict, dict]:
    """Gọi Claude với structured output. Trả về (dữ liệu JSON, thông tin usage)."""
    if client is None:
        import anthropic
        prepare_credentials()
        client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    with client.beta.messages.stream(
        model=model,
        max_tokens=64000,
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
        system=SYSTEM,
        output_config={"effort": "high", "format": {"type": "json_schema", "schema": SCHEMA}},
        messages=[{"role": "user", "content": prompt}],
    ) as stream:
        msg = stream.get_final_message()
    if msg.stop_reason == "refusal":
        cat = getattr(msg.stop_details, "category", None) if msg.stop_details else None
        raise RuntimeError(f"Claude từ chối nhiệm vụ (category={cat}). Hãy chỉnh lại brief.")
    if msg.stop_reason == "max_tokens":
        raise RuntimeError("Kịch bản quá dài, vượt max_tokens. Giảm số video hoặc số phút.")
    text = next(b.text for b in msg.content if b.type == "text")
    usage = {"model": msg.model, "input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens,
             "request_id": getattr(msg, "_request_id", None)}
    return json.loads(text), usage


def pexels_image(query: str, portrait: bool) -> dict | None:
    key = os.environ.get("PEXELS_API_KEY")
    if not key or not query:
        return None
    q = urllib.parse.urlencode({"query": query, "per_page": 1,
                                "orientation": "portrait" if portrait else "landscape"})
    req = urllib.request.Request(f"https://api.pexels.com/v1/search?{q}",
                                 headers={"Authorization": key, "User-Agent": "ytstudio/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            photos = json.loads(r.read()).get("photos") or []
    except Exception as e:
        print(f"    ! Pexels lỗi ({query}): {e}")
        return None
    if not photos:
        return None
    p = photos[0]
    return {"url": p["src"].get("large2x") or p["src"]["original"], "credit": p.get("photographer", ""),
            "page": p.get("url", "")}


def to_scripts(data: dict, task: dict, task_id: str, channel: dict) -> list[dict]:
    lang = task.get("language") or channel["language"]
    fmt = task.get("format") or channel["formats"][0]
    status = "ready" if task.get("render", True) else "draft"
    scripts = []
    for k, v in enumerate(data.get("videos", [])[:MAX_VIDEOS], 1):
        credits = []
        scenes = []
        for i, s in enumerate(v["scenes"]):
            sc = {"heading": s["heading"].strip(), "text": s.get("text", "").strip(),
                  "narration": s["narration"].strip(), "image_query": s.get("image_query", "")}
            if s.get("label") and i > 0:
                sc["label"] = s["label"]
            if s.get("chapter") or i == 0:
                sc["chapter"] = True
            img = pexels_image(sc["image_query"], fmt == "short")
            if img:
                sc["image"] = img["url"]
                if img["credit"]:
                    credits.append(img["credit"])
            scenes.append(sc)
        desc = v["description"].strip()
        if credits:
            desc += "\n\nPhotos: " + ", ".join(dict.fromkeys(credits)) + " (Pexels)"
        scripts.append({
            "id": f"{task_id}-{k:02d}-{slugify(v['title'])[:40]}".rstrip("-"),
            "status": status, "task": task_id, "language": lang, "format": fmt,
            "title": v["title"].strip(), "description": desc, "tags": v.get("tags", [])[:15],
            "source": task.get("source_url", ""), "scenes": scenes,
        })
    return scripts
