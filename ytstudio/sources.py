"""Kéo dữ liệu từ API (WordPress REST, RSS/Atom, JSON) và chuyển thành kịch bản video.

Kịch bản (script) — định dạng chung cho mọi nguồn, lưu ở channels/<kênh>/scripts/*.json:
{
  "id": "ep-001", "status": "ready|draft", "title": "Tiêu đề YouTube",
  "description": "...", "tags": ["..."], "language": "vi", "format": "long|short",
  "source": "https://...",
  "scenes": [{"heading": "...", "text": "...", "narration": "...", "image": "...", "chapter": true}]
}
"""
from __future__ import annotations

import html
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

UA = "ytstudio/1.0"
SKIP_HEADINGS = re.compile(
    r"^(mục lục|table of contents|contents|faq|câu hỏi thường gặp|frequently asked|"
    r"liên hệ|contact|kết luận|conclusion|tổng kết|summary|references|tài liệu tham khảo)\b", re.I)
SENT_SPLIT = re.compile(r"(?<=[.!?。！？])\s*")


def http_get(url: str, timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


class _Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, d):
        self.parts.append(d)


def strip_html(s: str) -> str:
    p = _Text()
    p.feed(s or "")
    return re.sub(r"\s+", " ", html.unescape("".join(p.parts))).strip()


def sentences(s: str) -> list[str]:
    return [x.strip() for x in SENT_SPLIT.split(s or "") if x.strip()]


def shorten(s: str, limit: int) -> str:
    if len(s) <= limit:
        return s
    cut = s[:limit]
    return (cut.rsplit(" ", 1)[0] if " " in cut else cut).rstrip(",;:、，") + "…"


def _imgs(fragment: str) -> list[str]:
    return [u for u in re.findall(r"<img[^>]+src=[\"']([^\"']+)[\"']", fragment or "", re.I)
            if not u.startswith("data:") and not re.search(r"\.(svg|gif)(\?|$)", u, re.I)]


def slugify(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize("NFKD", (s or "").replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()[:60] or "video"


def make_script(sid, title, sections, link="", image=None, description="", lang=None, status="draft"):
    """sections: [(heading, body_text, image)] -> script dict. Chỉ dùng nội dung nguồn, không viết thêm."""
    scenes = [{"heading": title, "narration": title, "image": image}]
    for heading, body, img in sections:
        sent = sentences(body)
        scenes.append({
            "heading": shorten(heading, 90),
            "text": shorten(sent[0], 140) if sent else "",
            "narration": " ".join([heading.rstrip(".") + "."] + sent[:3]).strip(),
            "image": img or image,
            "chapter": True,
        })
    script = {"id": sid, "status": status, "title": shorten(title, 100), "description": shorten(description, 900),
              "tags": [], "source": link, "scenes": scenes}
    if lang:
        script["language"] = lang
    return script


# ---------- WordPress ----------
def wp_sections(content_html: str, max_sections: int = 8):
    out = []
    for blk in re.split(r"(?=<h2[\s>])", content_html or "", flags=re.I)[1:]:
        m = re.match(r"<h2[^>]*>(.*?)</h2>(.*)", blk, re.I | re.S)
        if not m:
            continue
        heading = strip_html(m.group(1))
        if not heading or SKIP_HEADINGS.search(heading):
            continue
        paras = [strip_html(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", m.group(2), re.I | re.S)]
        imgs = _imgs(m.group(2))
        out.append((heading, " ".join(p for p in paras if p)[:1200], imgs[0] if imgs else None))
        if len(out) >= max_sections:
            break
    return out


def wp_post_to_script(post: dict, prefix: str = "wp", lang=None) -> dict:
    title = strip_html(post.get("title", {}).get("rendered", ""))
    content = post.get("content", {}).get("rendered", "")
    excerpt = strip_html(post.get("excerpt", {}).get("rendered", ""))
    try:
        image = post["_embedded"]["wp:featuredmedia"][0]["source_url"]
    except (KeyError, IndexError, TypeError):
        imgs = _imgs(content)
        image = imgs[0] if imgs else None
    sections = wp_sections(content)
    if not sections and excerpt:
        sections = [(s, "", None) for s in sentences(excerpt)[:4]]
    return make_script(f"{prefix}-{post.get('id')}-{slugify(post.get('slug') or title)}", title, sections,
                       post.get("link", ""), image, excerpt, lang)


def fetch_wordpress(base_url: str, count=1, post_id=None, search=None, lang=None):
    api = base_url.rstrip("/") + "/wp-json/wp/v2/posts"
    if post_id:
        items = [json.loads(http_get(f"{api}/{post_id}?_embed=wp:featuredmedia"))]
    else:
        q = {"per_page": max(1, min(count, 20)), "_embed": "wp:featuredmedia"}
        if search:
            q["search"] = search
        items = json.loads(http_get(api + "?" + urllib.parse.urlencode(q)))
    host = slugify(urllib.parse.urlparse(base_url).netloc)
    return [wp_post_to_script(p, host, lang) for p in items]


# ---------- RSS / Atom ----------
def fetch_rss(url: str, count=1, lang=None):
    root = ET.fromstring(http_get(url))
    atom = "{http://www.w3.org/2005/Atom}"
    media = "{http://search.yahoo.com/mrss/}"
    items = root.findall(".//item") or root.findall(f".//{atom}entry")
    out = []
    for it in items[:count]:
        def t(tag):
            e = it.find(tag)
            return (e.text or "") if e is not None else ""
        title = strip_html(t("title") or t(f"{atom}title"))
        link = t("link")
        if not link:
            le = it.find(f"{atom}link")
            link = le.get("href", "") if le is not None else ""
        raw = t("{http://purl.org/rss/1.0/modules/content/}encoded") or t("description") or t(f"{atom}summary") \
            or t(f"{atom}content")
        image = None
        for tag in (f"{media}content", f"{media}thumbnail", "enclosure"):
            e = it.find(tag)
            if e is not None and e.get("url") and "image" in (e.get("type") or "image"):
                image = e.get("url")
                break
        image = image or next(iter(_imgs(raw)), None)
        sections = wp_sections(raw) or [(s, "", None) for s in sentences(strip_html(raw))[:5]]
        out.append(make_script(slugify(title) or f"rss-{len(out) + 1}", title, sections, link, image,
                               shorten(strip_html(raw), 900), lang))
    return out


# ---------- JSON ----------
def load_json(path_or_url: str):
    if re.match(r"https?://", path_or_url):
        data = json.loads(http_get(path_or_url))
    else:
        with open(path_or_url, encoding="utf-8") as f:
            data = json.load(f)
    if isinstance(data, dict):
        data = data.get("items", [data])
    for i, d in enumerate(data):
        d.setdefault("id", slugify(d.get("title", "")) or f"item-{i + 1}")
        d.setdefault("scenes", [])
    return data
