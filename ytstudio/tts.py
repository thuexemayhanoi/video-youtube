"""Giọng đọc (TTS). Provider:
- none   : không lồng tiếng
- edge   : Microsoft Edge TTS (miễn phí, nhiều ngôn ngữ; endpoint không chính thức) — pip install edge-tts
- google : Google Cloud Text-to-Speech (chính thức) — biến môi trường GOOGLE_TTS_API_KEY
- files  : dùng file audio có sẵn trong scene["audio"] (giọng thật, hoặc TTS từ dịch vụ khác)
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import os
import subprocess
import time
import urllib.request
from pathlib import Path

from .config import ROOT

CACHE = ROOT / "cache" / "tts"


def duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def _edge(text, path, voice, rate):
    import edge_tts  # noqa: import khi cần

    async def go():
        await edge_tts.Communicate(text, voice, rate=rate or "+0%").save(str(path))
    for attempt in range(3):
        try:
            asyncio.run(go())
            return
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))


def _google(text, path, voice, rate, lang):
    key = os.environ.get("GOOGLE_TTS_API_KEY")
    if not key:
        raise SystemExit("Thiếu GOOGLE_TTS_API_KEY (GitHub Secret)")
    speaking = 1.0
    if rate and rate.endswith("%"):
        speaking = max(0.25, min(4.0, 1 + int(rate.rstrip("%")) / 100))
    code = "-".join(voice.split("-")[:2]) if voice else lang
    body = {"input": {"text": text}, "voice": {"languageCode": code, **({"name": voice} if voice else {})},
            "audioConfig": {"audioEncoding": "MP3", "speakingRate": speaking}}
    req = urllib.request.Request(f"https://texttospeech.googleapis.com/v1/text:synthesize?key={key}",
                                 data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        path.write_bytes(base64.b64decode(json.loads(r.read())["audioContent"]))


def synth(scene: dict, tts: dict, lang: str) -> Path | None:
    """Trả về đường dẫn audio lời đọc của cảnh, hoặc None."""
    if scene.get("audio"):
        p = Path(scene["audio"])
        return p if p.is_absolute() else ROOT / p
    text = (scene.get("narration") or "").strip()
    provider = (tts or {}).get("provider", "none")
    if not text or provider in ("none", "files", None):
        return None
    voice, rate = tts.get("voice", ""), tts.get("rate", "+0%")
    CACHE.mkdir(parents=True, exist_ok=True)
    key = hashlib.sha1(f"{provider}|{voice}|{rate}|{text}".encode()).hexdigest()
    path = CACHE / f"{key}.mp3"
    if not path.exists() or path.stat().st_size == 0:
        if provider == "edge":
            _edge(text, path, voice, rate)
        elif provider == "google":
            _google(text, path, voice, rate, lang)
        else:
            raise SystemExit(f"TTS provider không hỗ trợ: {provider}")
    return path
