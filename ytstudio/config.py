"""Cấu hình kênh + bản đồ font theo ngôn ngữ."""
from __future__ import annotations

import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHANNELS = ROOT / "channels"

DEFAULT_CHANNEL = {
    "name": "Untitled channel",
    "language": "en",
    "formats": ["long"],                      # long (16:9) | short (9:16)
    "tts": {"provider": "none", "voice": "", "rate": "+0%"},
    "subtitles": {"burn_long": False, "burn_short": True},
    "theme": {"primary": "#1d3557", "accent": "#ffb703"},
    "fonts": {"bold": None, "regular": None, "subtitle": None},
    "outro": None,                            # {"heading": "...", "text": "...", "narration": "..."}
    "music_volume": 0.12,
    "default_tags": [],
    "hashtags": [],
    "description_footer": "",
}

FORMATS = {"long": (1920, 1080), "short": (1080, 1920)}

CJK = {"ja": 0, "ko": 1, "zh": 2, "zh-cn": 2, "zh-tw": 3, "zh-hk": 4}
RTL = {"ar", "he", "fa", "ur"}
NO_SPACE = set(CJK) | {"th", "lo", "km", "my"}

_DV = "/usr/share/fonts/truetype/dejavu/DejaVuSans"
_NT = "/usr/share/fonts/truetype/noto/NotoSans"
_CJK = "/usr/share/fonts/opentype/noto/NotoSansCJK"
_WQY = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"

# (bold candidates, regular candidates, tên font cho phụ đề libass)
FONT_MAP = {
    "default": ([f"{_DV}-Bold.ttf", f"{_NT}-Bold.ttf"], [f"{_DV}.ttf", f"{_NT}-Regular.ttf"], "DejaVu Sans"),
    "cjk": ([f"{_CJK}-Bold.ttc", _WQY], [f"{_CJK}-Regular.ttc", _WQY], "Noto Sans CJK JP"),
    "th": ([f"{_NT}Thai-Bold.ttf"], [f"{_NT}Thai-Regular.ttf"], "Noto Sans Thai"),
    "hi": ([f"{_NT}Devanagari-Bold.ttf"], [f"{_NT}Devanagari-Regular.ttf"], "Noto Sans Devanagari"),
    "ar": ([f"{_NT}Arabic-Bold.ttf"], [f"{_NT}Arabic-Regular.ttf"], "Noto Sans Arabic"),
    "he": ([f"{_NT}Hebrew-Bold.ttf"], [f"{_NT}Hebrew-Regular.ttf"], "Noto Sans Hebrew"),
    "bn": ([f"{_NT}Bengali-Bold.ttf"], [f"{_NT}Bengali-Regular.ttf"], "Noto Sans Bengali"),
}
_CJK_SUB = {0: "Noto Sans CJK JP", 1: "Noto Sans CJK KR", 2: "Noto Sans CJK SC", 3: "Noto Sans CJK TC", 4: "Noto Sans CJK HK"}


def lang_key(lang: str) -> str:
    l = (lang or "en").lower()
    if l in CJK:
        return "cjk"
    base = l.split("-")[0]
    if base in ("fa", "ur"):
        return "ar"
    if base in ("mr", "ne"):
        return "hi"
    return base if base in FONT_MAP else "default"


def fonts_for(lang: str, channel: dict) -> dict:
    """Trả về {'bold': (path, index), 'regular': (path, index), 'subtitle': name}."""
    key = lang_key(lang)
    bolds, regs, sub = FONT_MAP[key]
    idx = CJK.get((lang or "").lower(), 0) if key == "cjk" else 0
    if key == "cjk":
        sub = _CJK_SUB.get(idx, sub)
    custom = channel.get("fonts") or {}

    def pick(override, cands):
        for p in [override, *cands, *FONT_MAP["default"][0 if cands is bolds else 1]]:
            if p:
                pp = Path(p) if Path(p).is_absolute() else ROOT / p
                if pp.is_file():
                    return str(pp), (idx if pp.suffix == ".ttc" and "wqy" not in pp.name else 0)
        raise SystemExit(f"Không tìm thấy font cho ngôn ngữ '{lang}'. Đặt font vào channel.json -> fonts.")

    return {"bold": pick(custom.get("bold"), bolds), "regular": pick(custom.get("regular"), regs),
            "subtitle": custom.get("subtitle") or sub}


def _merge(base: dict, over: dict) -> dict:
    out = copy.deepcopy(base)
    for k, v in (over or {}).items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _merge(out[k], v)
        else:
            out[k] = v
    return out


def list_channels() -> list[str]:
    return sorted(p.parent.name for p in CHANNELS.glob("*/channel.json") if not p.parent.name.startswith("_"))


def load_channel(cid: str) -> dict:
    path = CHANNELS / cid / "channel.json"
    if not path.is_file():
        raise SystemExit(f"Không có kênh '{cid}'. Hiện có: {', '.join(list_channels()) or '(trống)'}")
    cfg = _merge(DEFAULT_CHANNEL, json.loads(path.read_text(encoding="utf-8")))
    cfg["id"] = cid
    cfg["dir"] = str(path.parent)
    return cfg
