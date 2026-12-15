"""Xử lý kịch bản tiếng Việt cho vieneu-tts: đọc định dạng kịch bản, chuẩn hóa phát âm,
tách câu, gom đoạn và đếm âm tiết. Không phụ thuộc VieNeu (chạy được để kiểm thử)."""
from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Tuple

HERE = Path(__file__).resolve().parent
DEFAULT_LEXICON = HERE.parent / "references" / "lexicon.default.json"

# Nhãn cảm xúc VieNeu hiểu (thử nghiệm) — giữ nguyên, không chuẩn hóa.
EMOTION_TAG = re.compile(r"\[(cười|thở dài|hắng giọng)\]", re.I)
PAUSE_TAG = re.compile(r"\[(?:pause|nghỉ)\s*=\s*(\d+(?:[.,]\d+)?)\s*s?\]", re.I)
VOICE_LINE = re.compile(r"^\[(?:voice|giọng)\s*=\s*([^\]]+)\]\s*$", re.I)
SPEAKER_PREFIX = re.compile(r"^@([^:]{1,40}):\s*(.+)$", re.S)
EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿️‍]")
MD_NOISE = re.compile(r"(\*\*|__|`|~~|^\s*[-*+•]\s+|^\s*\d+[.)]\s+(?=\D))", re.M)

# Từ viết tắt kết thúc bằng dấu chấm: không coi là hết câu.
ABBREV_DOT = {"tp.", "q.", "p.", "h.", "tx.", "mr.", "mrs.", "ms.", "dr.", "st.", "v.v.", "vv.", "tr.", "ths.", "ts.", "gs.", "pgs.", "bs."}


# ─────────────────────────── Lexicon ────────────────────────────
@dataclass
class Lexicon:
    words: Dict[str, str] = field(default_factory=dict)
    regex: List[Tuple[str, str]] = field(default_factory=list)
    phoneme: Dict[str, str] = field(default_factory=dict)
    _compiled: Optional[list] = None

    @classmethod
    def load(cls, extra: Optional[List[str]] = None) -> "Lexicon":
        lx = cls()
        files = [str(DEFAULT_LEXICON)] + list(extra or [])
        regex_layers: List[List[Tuple[str, str]]] = []
        for f in files:
            d = json.loads(Path(f).read_text(encoding="utf-8"))
            lx.words.update(d.get("words", {}))
            lx.phoneme.update(d.get("phoneme", {}))
            regex_layers.append([tuple(x) for x in d.get("regex", [])])
        # regex của file dự án (sau) chạy TRƯỚC regex mặc định
        for layer in reversed(regex_layers):
            lx.regex.extend(layer)
        return lx

    def compile(self):
        if self._compiled is None:
            items = []
            for key in sorted(self.words, key=len, reverse=True):
                flags = 0 if any(c.isupper() for c in key) else re.I
                pat = re.compile(r"(?<![\w])" + re.escape(key) + r"(?![\w])", flags)
                items.append((pat, self.words[key]))
            self._compiled = (items, [(re.compile(p), r) for p, r in self.regex])
        return self._compiled

    def apply(self, text: str) -> str:
        text = spell_phones(text)
        words, regs = self.compile()
        for pat, rep in words:
            text = pat.sub(rep, text)
        for pat, rep in regs:
            text = pat.sub(rep, text)
        return text


_DIGIT = dict(zip("0123456789", ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]))
HOTLINE = re.compile(r"(?<![\d.,])(1[89]00)[\s.]?(\d{4})(?:[\s.]?(\d{2,4}))?(?![\d,]|\.\d)")
PHONE = re.compile(r"(?<![\d.,])(\+84|0)[\s.-]?(\d{2,4})[\s.-]?(\d{3})[\s.-]?(\d{3,4})?(?![\d,]|\.\d)")


def _phone(m: re.Match) -> str:
    head, *rest = [g for g in m.groups() if g]
    if len("".join([head] + rest).lstrip("+")) < 9:
        return m.group(0)  # quá ngắn: không phải số điện thoại
    words = ["cộng tám tư" if head == "+84" else " ".join(_DIGIT[c] for c in head)]
    if head == "0":   # 0912 345 678 → "không chín một hai, ba bốn năm, ..."
        words[0] = " ".join(_DIGIT[c] for c in "0" + rest[0])
        rest = rest[1:]
    words += [" ".join(_DIGIT[c] for c in g) for g in rest]
    return ", ".join(words)


def spell_phones(text: str) -> str:
    """Số điện thoại → đọc từng chữ số theo nhóm. VieNeu chỉ nhận ra số điện thoại khi có
    ngữ cảnh ("Hotline:"), thiếu dấu hai chấm là đọc thành "ba trăm bốn mươi lăm nghìn…"."""
    text = HOTLINE.sub(lambda m: ", ".join(" ".join(_DIGIT[c] for c in g) for g in m.groups() if g), text)
    return PHONE.sub(_phone, text)


def clean_display(text: str) -> str:
    """Văn bản để hiển thị phụ đề: bỏ markdown/emoji/thẻ điều khiển, giữ chữ số."""
    text = EMOJI.sub("", text)
    text = MD_NOISE.sub("", text)
    text = PAUSE_TAG.sub(" ", text)
    text = EMOTION_TAG.sub(" ", text)
    text = re.sub(r"\s+", " ", unicodedata.normalize("NFC", text))
    return re.sub(r"\s+([,.;:!?…])", r"\1", text).strip()


def to_spoken(text: str, lex: Lexicon) -> str:
    """Văn bản đưa vào TTS: NFC, bỏ markdown/emoji, áp lexicon. Giữ nhãn cảm xúc."""
    text = unicodedata.normalize("NFC", text)
    text = EMOJI.sub("", text)
    text = MD_NOISE.sub("", text)
    text = PAUSE_TAG.sub(" ", text)
    text = lex.apply(text)
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


# ─────────────────────────── Tách câu ───────────────────────────
_SENT_END = re.compile(r"([.!?…]+[\"”’)\]]*)\s+")


def split_sentences(par: str) -> List[str]:
    out, start = [], 0
    for m in _SENT_END.finditer(par):
        head = par[start:m.end(1)]
        last_tok = head.split()[-1].lower() if head.split() else ""
        nxt = par[m.end():m.end() + 1]
        if last_tok in ABBREV_DOT or re.fullmatch(r"[a-zđ]\.", last_tok):
            continue  # "TP. Hà Nội", "Q. 1"
        if re.search(r"\d[.,]$", head) and nxt.isdigit():
            continue  # số thập phân
        if nxt and not (nxt.isupper() or nxt.isdigit() or nxt in "\"“‘([@"):
            continue  # câu sau không bắt đầu bằng chữ hoa → chưa chắc hết câu
        out.append(head.strip())
        start = m.end()
    tail = par[start:].strip()
    if tail:
        out.append(tail)
    return [s for s in out if s]


def split_long(sentence: str, max_chars: int) -> List[str]:
    """Câu quá dài → cắt ở dấu phẩy/chấm phẩy/hai chấm gần giữa nhất, đệ quy."""
    if len(sentence) <= max_chars:
        return [sentence]
    mid = len(sentence) // 2
    cands = [m.end() for m in re.finditer(r"[,;:–—]\s", sentence)]
    if not cands:
        cands = [m.start() for m in re.finditer(r"\s", sentence)]
    if not cands:
        return [sentence]
    cut = min(cands, key=lambda i: abs(i - mid))
    a, b = sentence[:cut].strip(), sentence[cut:].strip()
    if not a or not b:
        return [sentence]
    return split_long(a, max_chars) + split_long(b, max_chars)


# ─────────────────────────── Kịch bản ───────────────────────────
@dataclass
class Item:
    kind: str                 # "speech" | "pause"
    scene: str = "s1"
    scene_title: str = ""
    para: int = 0
    voice: Optional[str] = None
    text: str = ""            # văn bản gốc (phụ đề)
    pause: float = 0.0


def parse_script(raw: str) -> List[Item]:
    """Định dạng kịch bản:
    # Tiêu đề cảnh        → sang cảnh mới (không đọc)
    [voice=Tên giọng]     → giọng mặc định từ dòng này trở đi
    [pause=1.2]           → nghỉ 1,2 giây (đứng riêng một dòng hoặc chèn giữa câu)
    @Tên giọng: lời thoại → giọng riêng cho đoạn đó
    Dòng trống            → hết đoạn văn
    Dòng bắt đầu bằng //  → ghi chú, bỏ qua
    """
    items: List[Item] = []
    scene_n, scene_id, scene_title = 1, "s1", ""
    para_n, cur_voice = 0, None
    buf: List[str] = []
    seen_scene = False

    def flush():
        nonlocal buf, para_n
        if not buf:
            return
        text = " ".join(x.strip() for x in buf).strip()
        buf = []
        if not text:
            return
        voice = cur_voice
        m = SPEAKER_PREFIX.match(text)
        if m:
            voice, text = m.group(1).strip(), m.group(2).strip()
        # tách các [pause=x] chèn giữa đoạn thành item riêng
        pos = 0
        for pm in PAUSE_TAG.finditer(text):
            before = text[pos:pm.start()].strip()
            if before:
                items.append(Item("speech", scene_id, scene_title, para_n, voice, before))
            items.append(Item("pause", scene_id, scene_title, para_n, pause=float(pm.group(1).replace(",", "."))))
            pos = pm.end()
        rest = text[pos:].strip()
        if rest:
            items.append(Item("speech", scene_id, scene_title, para_n, voice, rest))
        para_n += 1

    for line in raw.replace("\r\n", "\n").split("\n"):
        s = line.strip()
        if s.startswith("//"):
            continue
        if s.startswith("#"):
            flush()
            if seen_scene or items:
                scene_n += 1
            scene_id, scene_title, seen_scene = f"s{scene_n}", s.lstrip("#").strip(), True
            continue
        vm = VOICE_LINE.match(s)
        if vm:
            flush()
            cur_voice = vm.group(1).strip()
            continue
        if PAUSE_TAG.fullmatch(s):
            flush()
            items.append(Item("pause", scene_id, scene_title, para_n, pause=float(PAUSE_TAG.match(s).group(1).replace(",", "."))))
            continue
        if not s:
            flush()
            continue
        buf.append(s)
    flush()
    return items


@dataclass
class Segment:
    idx: int
    scene: str
    scene_title: str
    para: int
    voice: Optional[str]
    text: str                 # hiển thị
    spoken: str = ""          # sau lexicon
    gap_before: str = "start"  # start | sentence | para | scene | pause
    pause_before: float = 0.0  # [pause=x] tường minh ngay trước đoạn


def build_segments(items: List[Item], lex: Lexicon, max_chars: int = 200, min_chars: int = 40) -> List[Segment]:
    segs: List[Segment] = []
    prev_scene, prev_para = None, None
    pending_pause = 0.0
    for it in items:
        if it.kind == "pause":
            pending_pause += it.pause
            continue
        sents: List[str] = []
        for s in split_sentences(it.text):
            sents.extend(split_long(s, max_chars))
        # gom câu ngắn: < min_chars thì nhập vào câu kế (không vượt max_chars)
        groups: List[str] = []
        for s in sents:
            if groups and (len(groups[-1]) < min_chars or len(s) < min_chars // 2) and len(groups[-1]) + 1 + len(s) <= max_chars:
                groups[-1] = groups[-1] + " " + s
            else:
                groups.append(s)
        for gi, g in enumerate(groups):
            if not segs:
                gap = "start"
            elif it.scene != prev_scene:
                gap = "scene"
            elif it.para != prev_para:
                gap = "para"
            else:
                gap = "sentence"
            if pending_pause:
                gap = "pause"
            seg = Segment(len(segs) + 1, it.scene, it.scene_title, it.para, it.voice,
                          clean_display(g), to_spoken(g, lex), gap, pending_pause)
            pending_pause = 0.0
            if seg.spoken and re.search(r"\w", seg.spoken):
                segs.append(seg)
            prev_scene, prev_para = it.scene, it.para
    return segs


# ─────────────────────────── Âm tiết ────────────────────────────
_EN_TAG = re.compile(r"</?en>")
_CTRL_TOKEN = re.compile(r"<\|[^|]*\|>")


def count_syllables(spoken_norm: str) -> int:
    """Đếm âm tiết trên văn bản ĐÃ chuẩn hóa (số đã thành chữ). Tiếng Việt: mỗi tiếng
    một âm tiết; từ tiếng Anh (trong thẻ <en>) ước theo cụm nguyên âm."""
    n = 0
    spoken_norm = _CTRL_TOKEN.sub(" ", spoken_norm)
    for part in re.split(r"(<en>.*?</en>)", spoken_norm):
        if part.startswith("<en>"):
            for w in re.findall(r"[a-z]+", _EN_TAG.sub("", part).lower()):
                n += max(1, len(re.findall(r"[aeiouy]+", w)))
        else:
            n += len(re.findall(r"\w+", part))
    return n


def english_tokens(spoken_norm: str) -> List[str]:
    return [m.strip() for m in re.findall(r"<en>(.*?)</en>", spoken_norm)]
