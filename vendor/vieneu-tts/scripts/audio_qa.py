"""Âm thanh cho vieneu-tts: đo đạc, cắt lặng, giãn tốc độ, chuẩn hóa loudness bằng FFmpeg,
xuất MP3, đọc thông tin bằng ffprobe và (tùy chọn) nhận dạng giọng nói để QA."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np

FRAME_S = 0.02
SILENCE_DB = -45.0


def _which(name: str) -> str:
    p = shutil.which(name)
    if not p:
        raise SystemExit(f"✗ Không tìm thấy {name}. Cài FFmpeg (có ffprobe) rồi chạy lại.")
    return p


def frame_db(wav: np.ndarray, sr: int) -> np.ndarray:
    n = max(1, int(FRAME_S * sr))
    k = len(wav) // n
    if k == 0:
        return np.array([-120.0])
    fr = wav[: k * n].reshape(k, n)
    rms = np.sqrt(np.mean(fr.astype(np.float64) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(rms + 1e-12)


def trim(wav: np.ndarray, sr: int, head: float = 0.03, tail: float = 0.08) -> np.ndarray:
    db = frame_db(wav, sr)
    act = np.flatnonzero(db > SILENCE_DB)
    if act.size == 0:
        return wav
    n = int(FRAME_S * sr)
    a = max(0, act[0] * n - int(head * sr))
    b = min(len(wav), (act[-1] + 1) * n + int(tail * sr))
    return wav[a:b]


def fade(wav: np.ndarray, sr: int, ms: float = 8.0) -> np.ndarray:
    n = min(len(wav) // 2, int(ms / 1000 * sr))
    if n > 0:
        w = wav.copy()
        ramp = np.linspace(0.0, 1.0, n, dtype=np.float32)
        w[:n] *= ramp
        w[-n:] *= ramp[::-1]
        return w
    return wav


def analyze(wav: np.ndarray, sr: int, syllables: int) -> Dict:
    """Số đo một đoạn đã cắt lặng hai đầu."""
    if wav.size == 0 or not np.all(np.isfinite(wav)):
        return {"empty_or_nan": True, "duration": 0.0}
    db = frame_db(wav, sr)
    act = db > SILENCE_DB
    longest, run = 0, 0
    if act.any():
        first, last = np.flatnonzero(act)[[0, -1]]
        for v in act[first:last + 1]:
            run = 0 if v else run + 1
            longest = max(longest, run)
    dur = len(wav) / sr
    peak = float(np.max(np.abs(wav)))
    rms_db = float(20 * np.log10(np.sqrt(np.mean(wav.astype(np.float64) ** 2)) + 1e-12))
    return {
        "duration": round(dur, 3),
        "peak": round(peak, 4),
        "clipped_samples": int(np.sum(np.abs(wav) >= 0.999)),
        "rms_dbfs": round(rms_db, 1),
        "longest_internal_silence": round(longest * FRAME_S, 2),
        "syllables": syllables,
        "syllables_per_sec": round(syllables / dur, 2) if dur > 0 else 0.0,
    }


# Ngưỡng QA từng đoạn: (cảnh báo, lỗi → sinh lại)
LIMITS = {
    "sps_warn": (3.0, 7.5), "sps_fail": (2.0, 9.5),
    "silence_warn": 1.2, "silence_fail": 2.0,
    "rms_low_warn": -35.0,
    "cer_warn": 0.12, "cer_fail": 0.30,
}


def judge(m: Dict, cer: Optional[float] = None) -> List[Dict]:
    """Danh sách vấn đề: [{level: warn|fail, code, msg}]."""
    out = []
    if m.get("empty_or_nan"):
        return [{"level": "fail", "code": "EMPTY", "msg": "audio rỗng hoặc có NaN"}]
    sps = m["syllables_per_sec"]
    lo, hi = LIMITS["sps_fail"]
    if m["syllables"] >= 4 and not (lo <= sps <= hi):
        out.append({"level": "fail", "code": "RATE", "msg": f"tốc độ {sps} âm tiết/giây (ngoài {lo}–{hi}): nghi đọc thiếu hoặc nói lan man"})
    else:
        lo, hi = LIMITS["sps_warn"]
        if m["syllables"] >= 4 and not (lo <= sps <= hi):
            out.append({"level": "warn", "code": "RATE", "msg": f"tốc độ {sps} âm tiết/giây (ngoài {lo}–{hi})"})
    s = m["longest_internal_silence"]
    if s > LIMITS["silence_fail"]:
        out.append({"level": "fail", "code": "GAP", "msg": f"khoảng lặng giữa câu {s}s"})
    elif s > LIMITS["silence_warn"]:
        out.append({"level": "warn", "code": "GAP", "msg": f"khoảng lặng giữa câu {s}s"})
    if m["clipped_samples"] > 10:
        out.append({"level": "warn", "code": "CLIP", "msg": f"{m['clipped_samples']} mẫu chạm 0 dBFS"})
    if m["rms_dbfs"] < LIMITS["rms_low_warn"]:
        out.append({"level": "warn", "code": "QUIET", "msg": f"RMS {m['rms_dbfs']} dBFS quá nhỏ"})
    if cer is not None:
        if cer > LIMITS["cer_fail"]:
            out.append({"level": "fail", "code": "ASR", "msg": f"CER {cer:.2f}: nhận dạng lại khác xa kịch bản"})
        elif cer > LIMITS["cer_warn"]:
            out.append({"level": "warn", "code": "ASR", "msg": f"CER {cer:.2f}: cần nghe lại"})
    return out


# ─────────────────────────── FFmpeg ────────────────────────────
def run(cmd: List[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


def stretch(wav: np.ndarray, sr: int, speed: float) -> np.ndarray:
    """Đổi tốc độ đọc, giữ cao độ (atempo)."""
    if abs(speed - 1.0) < 1e-3:
        return wav
    p = run([_which("ffmpeg"), "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
             "-af", f"atempo={speed:.4f}", "-f", "f32le", "-ar", str(sr), "-ac", "1", "pipe:1"],
            input=wav.astype(np.float32).tobytes())
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def loudness(path: Path, pre: str = "") -> Dict:
    """Đo integrated loudness / true peak (EBU R128) qua loudnorm pass 1 (sau chuỗi lọc `pre`)."""
    af = (pre + "," if pre else "") + "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json"
    p = subprocess.run([_which("ffmpeg"), "-hide_banner", "-nostats", "-i", str(path),
                        "-af", af, "-f", "null", "-"],
                       capture_output=True, text=True)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p.stderr, re.S)
    if not m:
        raise RuntimeError("không đo được loudness:\n" + p.stderr[-800:])
    return json.loads(m.group(0))


def master(raw: Path, out_wav: Path, lufs: float, tp: float, channels: int, bit_depth: int,
           tags: Dict[str, str]) -> Dict:
    """Nén nhẹ + đưa gain về mục tiêu + limiter, rồi loudnorm LINEAR (không nén động) → WAV 48 kHz.
    TTS có hệ số đỉnh cao: loudnorm thẳng sẽ tụt về chế độ dynamic (bơm âm lượng)."""
    comp = "acompressor=threshold=0.063:ratio=2:attack=10:release=150:knee=4"
    m0 = loudness(raw, comp)
    gain = lufs - float(m0["input_i"])
    chain = f"{comp},volume={gain:.2f}dB,alimiter=limit={10 ** ((tp - 0.7) / 20):.4f}:attack=1:release=60:level=0"
    m = loudness(raw, chain)
    af = chain + (f",loudnorm=I={lufs}:TP={tp}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:"
          f"linear=true:print_format=json")
    cmd = [_which("ffmpeg"), "-y", "-hide_banner", "-nostats", "-i", str(raw), "-af", af,
           "-ar", "48000", "-ac", str(channels), "-c:a", "pcm_s24le" if bit_depth == 24 else "pcm_s16le"]
    for k, v in tags.items():
        cmd += ["-metadata", f"{k}={v}"]
    p = subprocess.run(cmd + [str(out_wav)], capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr[-1500:])
    j = re.search(r"\{[^{}]*\"normalization_type\"[^{}]*\}", p.stderr, re.S)
    return json.loads(j.group(0)) if j else {}


def encode_mp3(wav: Path, mp3: Path, channels: int, tags: Dict[str, str]) -> None:
    cmd = [_which("ffmpeg"), "-y", "-v", "error", "-i", str(wav), "-c:a", "libmp3lame",
           "-b:a", "192k" if channels == 2 else "128k", "-ar", "48000", "-id3v2_version", "3"]
    for k, v in tags.items():
        cmd += ["-metadata", f"{k}={v}"]
    run(cmd + [str(mp3)])


def probe(path: Path) -> Dict:
    p = run([_which("ffprobe"), "-v", "error", "-show_entries",
             "stream=codec_name,sample_rate,channels,bits_per_sample:format=duration,bit_rate:format_tags",
             "-of", "json", str(path)], text=True)
    d = json.loads(p.stdout)
    s = (d.get("streams") or [{}])[0]
    f = d.get("format", {})
    return {"codec": s.get("codec_name"), "sample_rate": int(s.get("sample_rate", 0)),
            "channels": s.get("channels"), "duration": float(f.get("duration", 0)),
            "tags": {k.lower(): v for k, v in (f.get("tags") or {}).items()}}


# ─────────────────────────── ASR (tùy chọn) ─────────────────────
class ASR:
    """faster-whisper chạy CPU. Chỉ để QA: so lời đọc với kịch bản."""

    def __init__(self, model: str, threads: int = 0):
        from faster_whisper import WhisperModel
        self.name = Path(model).name
        self.m = WhisperModel(model, device="cpu", compute_type="int8", cpu_threads=threads or 0)

    def transcribe(self, wav: np.ndarray, sr: int) -> str:
        import soxr
        x = soxr.resample(wav.astype(np.float32), sr, 16000)
        pad = np.zeros(int(0.5 * 16000), dtype=np.float32)
        segs, _ = self.m.transcribe(np.concatenate([pad, x, pad]), language="vi", beam_size=1,
                                    condition_on_previous_text=False, vad_filter=False)
        return " ".join(s.text.strip() for s in segs).strip()


class LazyASR:
    """Chỉ nạp model ASR khi thật sự có đoạn cần kiểm (chạy lại toàn cache thì không tốn RAM/thời gian)."""

    def __init__(self, model: str, threads: int = 0):
        self.model, self.threads, self._asr = model, threads, None
        self.name = Path(model).name

    def transcribe(self, wav: np.ndarray, sr: int) -> str:
        if self._asr is None:
            import sys
            print(f"… nạp ASR {self.model}", file=sys.stderr, flush=True)
            self._asr = ASR(self.model, self.threads)
        return self._asr.transcribe(wav, sr)


def _lev(a: List[str], b: List[str]) -> int:
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i] + [0] * len(b)
        for j, y in enumerate(b, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y))
        prev = cur
    return prev[-1]


def plain_words(text: str) -> List[str]:
    text = re.sub(r"</?en>|<\|[^|]*\|>", " ", text.lower())
    return re.findall(r"\w+", text)


def cer(ref: str, hyp: str) -> float:
    r = "".join(plain_words(ref))
    h = "".join(plain_words(hyp))
    return _lev(list(r), list(h)) / max(1, len(r))
