"""Opus viết dữ liệu SEO YouTube Shorts cho các short thủy mặc có thoại (mỗi lần gọi 10 clip, structured output)."""
from __future__ import annotations

import json
import os

from .writer import DEFAULT_MODEL, prepare_credentials

SCHEMA = {"type": "object", "additionalProperties": False, "required": ["items"], "properties": {"items": {
    "type": "array", "items": {"type": "object", "additionalProperties": False,
                               "required": ["id", "title", "hook", "description", "tags", "hashtags"],
                               "properties": {"id": {"type": "string"}, "title": {"type": "string"},
                                              "hook": {"type": "string"}, "description": {"type": "string"},
                                              "tags": {"type": "array", "items": {"type": "string"}},
                                              "hashtags": {"type": "array", "items": {"type": "string"}}}}}}}

SYSTEM = """You are the YouTube SEO lead of a Vietnamese channel of animated Chinese ink-wash myth Shorts.
For each short write Vietnamese metadata that wins search and the Shorts feed, honestly:
- title: max 60 characters, the creature's Vietnamese name first (primary keyword), then a curiosity hook drawn
  from the short's actual dialogue; no clickbait that the video does not pay off; no emoji; no hashtag.
- hook: one line (max 110 characters) that opens the description, answering what the viewer will see.
- description: 3 short paragraphs: (1) what classical texts record about the creature, naming the source only if the
  input names it; (2) that the traveler and the dialogue are the channel's own fiction; (3) the line
  "Phim dài: <long film title>". Do not invent quotes, dates or sources. Max 700 characters.
- tags: 12-15 search phrases in Vietnamese (creature name with and without diacritics, Chinese name if given,
  myth/source keywords, "hoạt hình thủy mặc", "phim ngắn thần thoại").
- hashtags: exactly 3, lowercase without diacritics, e.g. #thanthoaitrunghoa #linhthu #<creature>.
Each item's id must equal the input id."""


def seo_batch(items: list[dict], model: str | None = None) -> tuple[list[dict], dict]:
    import anthropic
    prepare_credentials()
    client = anthropic.Anthropic()
    model = model or os.environ.get("CLAUDE_MODEL") or DEFAULT_MODEL
    with client.messages.stream(model=model, max_tokens=16000, system=SYSTEM,
                                output_config={"effort": "high", "format": {"type": "json_schema", "schema": SCHEMA}},
                                messages=[{"role": "user", "content": json.dumps(items, ensure_ascii=False)}]) as st:
        msg = st.get_final_message()
    text = next(b.text for b in msg.content if b.type == "text")
    return json.loads(text)["items"], {"input_tokens": msg.usage.input_tokens, "output_tokens": msg.usage.output_tokens}
