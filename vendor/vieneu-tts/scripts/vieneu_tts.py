#!/usr/bin/env python3
"""vieneu-tts: giọng đọc tiếng Việt offline (VieNeu-TTS v3 Turbo, ONNX/CPU) cho sản xuất phim.

  doctor                         kiểm tra môi trường, model đã khóa commit, chế độ offline
  voices                         liệt kê giọng có sẵn (giới tính · vùng · phong cách)
  say  "câu" -o out.wav          đọc nhanh một câu
  script kichban.txt -o outdir   kịch bản dài → đoạn, ghép, chuẩn loudness, WAV/MP3, phụ đề, timeline, QA
  lines lines.json outdir        tương thích Lemo-Opuscar: <id>.wav + dur.json (+ QA)
  mix  --narration n.wav [--music m.mp3] [--video v.mp4] --out final.mp4   trộn & master bằng FFmpeg

Mọi log ra stderr; dòng JSON kết quả cuối cùng ra stdout. Mã thoát: 0 đạt, 2 còn lỗi QA, 1 lỗi chạy.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import platform
import shutil
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

# stdout chỉ dành cho JSON kết quả: thư viện C (onnxruntime) có thể in thẳng ra fd 1.
_OUT = os.fdopen(os.dup(1), "w", encoding="utf-8")
os.dup2(2, 1)
for _s in (sys.stderr,):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

import numpy as np  # noqa: E402

import audio_qa as aq  # noqa: E402
import textproc as tp  # noqa: E402

HOME = Path(os.environ.get("VIENEU_TTS_HOME", str(Path.home() / ".vieneu-tts"))).expanduser()
SR = 48_000
GAPS = {"start": 0.25, "sentence": 0.30, "para": 0.65, "scene": 1.10}
TAIL = 0.50
AI_LABEL = "Giọng đọc tạo bằng AI (VieNeu-TTS v3 Turbo) - AI-generated speech"


def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def emit(obj) -> None:
    _OUT.write(json.dumps(obj, ensure_ascii=False) + "\n")
    _OUT.flush()


# ─────────────────────────── Engine ────────────────────────────
def manifest() -> dict:
    p = HOME / "models" / "manifest.json"
    if not p.exists():
        raise SystemExit(f"✗ Chưa có model tại {p.parent}. Chạy: sh scripts/install.sh")
    return json.loads(p.read_text(encoding="utf-8"))


def cpu_has_vnni() -> bool:
    try:
        flags = Path("/proc/cpuinfo").read_text()
        return "avx512_vnni" in flags or "avx_vnni" in flags
    except OSError:
        return False


def pick_precision(p: str) -> str:
    if p != "auto":
        return p
    return "int8" if (platform.machine().lower() in ("x86_64", "amd64") and cpu_has_vnni()) else "fp32"


class Engine:
    def __init__(self, precision: str = "auto", threads: int = 0):
        os.environ["HF_HUB_OFFLINE"] = "1"          # model đã nằm cục bộ: cấm gọi mạng
        os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
        man = manifest()
        vdir = Path(man["pins"]["vieneu-v3-turbo"]["dir"])
        cdir = Path(man["pins"]["moss-codec-nano-onnx"]["dir"])
        self.precision = pick_precision(precision)
        sub = {"int8": "onnx_int8", "fp32": "onnx_update"}[self.precision]
        if not (vdir / sub).is_dir():
            raise SystemExit(f"✗ Thiếu {vdir / sub}. Chạy: sh scripts/install.sh --precision {self.precision}")
        # VieNeu không cho truyền thư mục codec qua API công khai: đặt mặc định cho engine ONNX.
        import vieneu._v3_turbo_engine.onnx_runtime_lite as orl
        if not getattr(orl.OnnxV3LiteEngine.__init__, "_vieneu_tts_patched", False):
            orig = orl.OnnxV3LiteEngine.__init__

            def _init(self_, *a, **kw):
                kw.setdefault("codec_dir", str(cdir))
                return orig(self_, *a, **kw)
            _init._vieneu_tts_patched = True
            orl.OnnxV3LiteEngine.__init__ = _init
        from vieneu import Vieneu
        from vieneu_utils.phonemize_text import normalize_to_chunks_v3_with_gaps
        self._norm = normalize_to_chunks_v3_with_gaps
        t0 = time.time()
        self.tts = Vieneu(mode="v3turbo", backend="onnx", backbone_repo=str(vdir),
                          onnx_dir=str(vdir / sub), threads=threads)
        self.load_s = round(time.time() - t0, 1)
        self.pins = {k: v["revision"] for k, v in man["pins"].items()}
        import importlib.metadata as md
        self.versions = {p: md.version(p) for p in ("vieneu", "onnxruntime", "sea-g2p")}
        log(f"✓ VieNeu-TTS v3 Turbo ONNX/{self.precision} nạp trong {self.load_s}s")

    def norm(self, text: str) -> str:
        chunks, _ = self._norm(text, max_chars=256)
        return " ".join(chunks)

    def voices(self):
        out = []
        for _label, name in self.tts.list_preset_voices():
            v = self.tts.get_preset_voice(name)
            parts = [p.strip() for p in (v.get("description") or "").split("·")] + ["", "", ""]
            out.append({"name": name, "gender": parts[0], "region": parts[1], "style": parts[2],
                        "featured": v.get("featured"), "aliases": v.get("aliases") or []})
        return out

    def resolve(self, voice):
        if voice is None:
            return self.tts._default_voice
        name = self.tts.resolve_voice_name(voice)
        if name is None:
            names = ", ".join(v["name"] for v in self.voices())
            raise SystemExit(f"✗ Không có giọng '{voice}'. Giọng có sẵn: {names}")
        return name

    def clone(self, ref: str) -> str:
        digest = hashlib.blake2b(Path(ref).read_bytes(), digest_size=6).hexdigest()
        name = f"clone-{digest}"
        if self.tts.resolve_voice_name(name) is None:
            self.tts.add_voice(name, ref, denoise=True, save=False)   # save=False: không ghi vào site-packages
        return name

    def speaker_embedding(self, wav: np.ndarray):
        enc = self.tts.engine._ensure_speaker_encoder()
        e = np.asarray(enc.embed(wav, SR), dtype=np.float32)
        return e / (np.linalg.norm(e) + 1e-9)

    def synth(self, text: str, voice: str, seed: int, temperature: float, phoneme_dict) -> np.ndarray:
        np.random.seed(seed % (2 ** 32))
        kw = {"phoneme_dict": phoneme_dict} if phoneme_dict else {}
        wav = self.tts.infer(text, voice=voice, apply_watermark=False, temperature=temperature, **kw)
        return np.asarray(wav, dtype=np.float32)


# ─────────────────────────── Synthesis + QA một đoạn ──────────────
def seg_key(spoken: str, voice: str, settings: dict, pins: dict) -> str:
    h = hashlib.sha256(json.dumps([spoken, voice, settings, pins], ensure_ascii=False, sort_keys=True).encode())
    return h.hexdigest()[:20]


QA_REV = 3   # đổi khi đổi logic QA/sinh → cache cũ tự hết hiệu lực


def synth_segment(eng: Engine, spoken: str, voice: str, base_seed: int, args, lex, asr, cache: Path, spk_ref=None):
    norm = eng.norm(spoken)
    syl = tp.count_syllables(norm)
    settings = {"t": args.temperature, "speed": args.speed, "prec": eng.precision,
                "asr": getattr(asr, "name", None), "qa": QA_REV, "spk": spk_ref is not None}
    key = seg_key(spoken, voice, settings, eng.pins)
    cpath, jpath = cache / f"{key}.wav", cache / f"{key}.json"
    if cpath.exists() and jpath.exists():
        import soundfile as sf
        meta = json.loads(jpath.read_text(encoding="utf-8"))
        wav, _ = sf.read(str(cpath), dtype="float32")
        meta["cached"] = True
        return wav, meta
    best = None
    for attempt in range(args.retries + 1):
        seed = base_seed + 1009 * attempt
        t0 = time.time()
        wav = eng.synth(spoken, voice, seed, args.temperature, lex.phoneme)
        gen_s = time.time() - t0
        wav = aq.trim(wav, SR)
        wav = aq.stretch(wav, SR, args.speed)
        m = aq.analyze(wav, SR, syl)
        m.update({"seed": seed, "attempt": attempt, "gen_seconds": round(gen_s, 2),
                  "rtf": round(gen_s / max(m.get("duration", 0) or 1e-3, 1e-3), 2)})
        c = None
        if asr is not None and m.get("duration", 0) > 0:
            hyp = asr.transcribe(wav, SR)
            # lời ASR đi qua CÙNG đường chuẩn hóa với kịch bản (lexicon + số điện thoại + VieNeu),
            # để "Remotion"/"0912 345 678"/"150.000" không bị tính là đọc sai.
            hyp_norm = eng.norm(tp.to_spoken(hyp, lex)) if hyp else ""
            c = aq.cer(norm, hyp_norm)
            m.update({"asr_text": hyp, "cer": round(c, 3)})
        issues = aq.judge(m, c)
        if spk_ref is not None and m.get("duration", 0) > 0.8:
            sim = float(np.dot(spk_ref, eng.speaker_embedding(wav)))
            m["speaker_similarity"] = round(sim, 3)
            if sim < 0.75:
                issues.append({"level": "warn", "code": "SPK", "msg": f"độ giống giọng mẫu {sim:.2f} (< 0.75)"})
        m["issues"] = issues
        score = sum(10 if i["level"] == "fail" else 1 for i in issues)
        if best is None or score < best[0]:
            best = (score, wav, m)
        if not any(i["level"] == "fail" for i in issues):
            break
        log(f"   ↻ thử lại (lần {attempt + 1}): " + "; ".join(i["msg"] for i in issues if i["level"] == "fail"))
    _, wav, m = best
    m.update({"normalized": norm, "english_tokens": tp.english_tokens(norm)})
    import soundfile as sf
    sf.write(str(cpath), wav, SR, subtype="FLOAT")
    jpath.write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
    m["cached"] = False
    return wav, m


# ─────────────────────────── Phụ đề ─────────────────────────────
def caption_pieces(text: str, max_chars: int = 84):
    pieces = []
    for s in tp.split_sentences(text):
        pieces.extend(tp.split_long(s, max_chars))
    return pieces or [text]


def wrap2(text: str, width: int = 42) -> str:
    if len(text) <= width:
        return text
    mid = len(text) // 2
    spaces = [i for i, ch in enumerate(text) if ch == " "]
    if not spaces:
        return text
    cut = min(spaces, key=lambda i: abs(i - mid))
    return text[:cut] + "\n" + text[cut + 1:]


def fmt_ts(t: float, sep: str) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"


def build_captions(segments, weight=None):
    """Mỗi đoạn → 1..n dòng phụ đề; thời lượng chia theo số âm tiết ĐỌC (số đã thành chữ)."""
    cues = []
    for s in segments:
        pieces = caption_pieces(s["text"])
        weights = [max(1, weight(p) if weight else len(aq.plain_words(p))) for p in pieces]
        span = s["end"] - s["start"]
        t = s["start"]
        for p, w in zip(pieces, weights):
            d = span * w / sum(weights)
            cues.append({"start": round(t, 3), "end": round(t + d, 3), "text": p, "segment": s["id"]})
            t += d
    return cues


def write_captions(cues, srt: Path, vtt: Path):
    srt.write_text("\n".join(f"{i}\n{fmt_ts(c['start'], ',')} --> {fmt_ts(c['end'], ',')}\n{wrap2(c['text'])}\n"
                             for i, c in enumerate(cues, 1)), encoding="utf-8")
    vtt.write_text("WEBVTT\n\n" + "\n".join(f"{fmt_ts(c['start'], '.')} --> {fmt_ts(c['end'], '.')}\n{wrap2(c['text'])}\n"
                                            for c in cues), encoding="utf-8")


# ─────────────────────────── Lệnh: script ──────────────────────
def sha256f(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def make_asr(args):
    if not args.asr:
        return None
    try:
        m = args.asr_model or next((str(HOME / "models" / d) for d in ("whisper-large-v3-turbo", "whisper-small")
                                    if (HOME / "models" / d).is_dir()), "whisper-large-v3-turbo")
        if not Path(m).exists() and "/" not in m and not args.asr_model:
            raise SystemExit("✗ Chưa cài ASR. Chạy: sh scripts/install.sh --with-asr")
        return aq.LazyASR(m, threads=args.threads)
    except ImportError:
        raise SystemExit("✗ Thiếu faster-whisper. Chạy: sh scripts/install.sh --with-asr")


def render(segs, args, out: Path, eng: Engine, lex, clone_voice=None, title="narration"):
    import soundfile as sf
    out.mkdir(parents=True, exist_ok=True)
    (out / "segments").mkdir(exist_ok=True)
    cache = out / ".cache"
    cache.mkdir(exist_ok=True)
    asr = make_asr(args)
    base_voice = clone_voice or eng.resolve(args.voice)
    spk_ref = None
    if clone_voice:
        import soundfile as sf_
        rw, rsr = sf_.read(args.ref_audio, dtype="float32", always_2d=False)
        if rw.ndim > 1:
            rw = rw.mean(axis=1)
        if rsr != SR:
            import soxr
            rw = soxr.resample(rw, rsr, SR)
        spk_ref = eng.speaker_embedding(rw.astype(np.float32))
    parts, timeline_segs, seg_reports = [], [], []
    t = 0.0
    t_start = time.time()
    total_audio = 0.0
    for i, s in enumerate(segs):
        voice = clone_voice if (clone_voice and not s.voice) else eng.resolve(s.voice or base_voice)
        gap = s.pause_before if s.gap_before == "pause" else GAPS.get(s.gap_before, 0.3)
        if gap > 0:
            parts.append(np.zeros(int(round(gap * SR)), dtype=np.float32))
            t += gap
        log(f"[{i + 1}/{len(segs)}] {voice}: {s.text[:70]}{'…' if len(s.text) > 70 else ''}")
        wav, m = synth_segment(eng, s.spoken, voice, args.seed + 7919 * s.idx, args, lex, asr, cache,
                               spk_ref if voice == clone_voice else None)
        wav = aq.fade(wav, SR)
        seg_id = f"seg_{s.idx:03d}"
        sf.write(str(out / "segments" / f"{seg_id}.wav"), wav, SR, subtype="PCM_16")
        dur = len(wav) / SR
        total_audio += dur
        timeline_segs.append({
            "id": seg_id, "scene": s.scene, "sceneTitle": s.scene_title, "voice": voice,
            "text": s.text, "spoken": s.spoken, "start": round(t, 3), "end": round(t + dur, 3),
            "startFrame": round(t * args.fps), "durationInFrames": max(1, round(dur * args.fps)),
            "file": f"segments/{seg_id}.wav"})
        seg_reports.append({"id": seg_id, "text": s.text, **m})
        for iss in m["issues"]:
            log(f"   {'✗' if iss['level'] == 'fail' else '!'} {iss['msg']}")
        parts.append(wav)
        t += dur
    parts.append(np.zeros(int(TAIL * SR), dtype=np.float32))
    raw = np.concatenate(parts) if parts else np.zeros(SR, dtype=np.float32)
    raw_path = out / ".cache" / "raw_join.wav"
    sf.write(str(raw_path), raw, SR, subtype="FLOAT")
    synth_wall = time.time() - t_start

    tags = {"title": title, "artist": "VieNeu-TTS v3 Turbo (AI voice)", "comment": AI_LABEL,
            "encoded_by": "vieneu-tts skill", "copyright": "AI-generated"}
    channels = 2 if args.stereo else 1
    wav_path = out / "narration.wav"
    ln = aq.master(raw_path, wav_path, args.lufs, args.true_peak, channels, args.bit_depth, tags)
    mp3_path = out / "narration.mp3"
    if "mp3" in args.formats:
        aq.encode_mp3(wav_path, mp3_path, channels, tags)

    total = len(raw) / SR
    cues = build_captions(timeline_segs, lambda p: tp.count_syllables(eng.norm(tp.to_spoken(p, lex))))
    write_captions(cues, out / "captions.srt", out / "captions.vtt")
    scenes = []
    for s in timeline_segs:
        if not scenes or scenes[-1]["id"] != s["scene"]:
            scenes.append({"id": s["scene"], "title": s["sceneTitle"], "start": s["start"], "end": s["end"]})
        scenes[-1]["end"] = s["end"]
    for sc in scenes:
        sc.update({"startFrame": round(sc["start"] * args.fps), "endFrame": round(sc["end"] * args.fps)})
    timeline = {
        "version": 1, "fps": args.fps, "sampleRate": SR, "channels": channels,
        "durationSec": round(total, 3), "durationInFrames": math.ceil(total * args.fps),
        "audio": {"wav": "narration.wav", "mp3": "narration.mp3" if "mp3" in args.formats else None},
        "aiGenerated": True, "aiLabel": AI_LABEL,
        "scenes": scenes, "segments": timeline_segs, "captions": cues}
    (out / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")

    # ── QA toàn file ──
    final_issues = []
    pw = aq.probe(wav_path)
    meas = aq.loudness(wav_path)
    if pw["sample_rate"] != SR:
        final_issues.append({"level": "fail", "code": "SR", "msg": f"sample rate {pw['sample_rate']}"})
    if abs(pw["duration"] - total) > 1 / args.fps:
        final_issues.append({"level": "fail", "code": "DUR", "msg": f"WAV {pw['duration']:.3f}s ≠ timeline {total:.3f}s"})
    if abs(float(meas["input_i"]) - args.lufs) > 1.0:
        final_issues.append({"level": "warn", "code": "LUFS", "msg": f"loudness {meas['input_i']} LUFS (mục tiêu {args.lufs})"})
    if float(meas["input_tp"]) > args.true_peak + 0.5:
        final_issues.append({"level": "warn", "code": "TP", "msg": f"true peak {meas['input_tp']} dBTP"})
    if "comment" not in pw["tags"]:
        final_issues.append({"level": "warn", "code": "TAG", "msg": "WAV thiếu nhãn AI trong metadata"})
    pm = None
    if "mp3" in args.formats:
        pm = aq.probe(mp3_path)
        if abs(pm["duration"] - pw["duration"]) > 0.08:
            final_issues.append({"level": "warn", "code": "MP3DUR", "msg": f"MP3 {pm['duration']:.3f}s lệch WAV"})
        if "comment" not in pm["tags"]:
            final_issues.append({"level": "warn", "code": "TAG", "msg": "MP3 thiếu nhãn AI (ID3)"})
    for a, b in zip(cues, cues[1:]):
        if b["start"] < a["end"] - 1e-3:
            final_issues.append({"level": "fail", "code": "CUE", "msg": f"phụ đề chồng nhau ở {b['start']}s"})
            break
    fast = [c for c in cues if len(c["text"]) / max(0.01, c["end"] - c["start"]) > 22]
    if fast:
        final_issues.append({"level": "warn", "code": "CPS", "msg": f"{len(fast)} dòng phụ đề > 22 ký tự/giây (đọc nhanh; cân nhắc tách câu hoặc --speed 0.95)"})
    en_tokens = sorted({tok for r in seg_reports for tok in r.get("english_tokens", [])})

    seg_fail = [r["id"] for r in seg_reports if any(i["level"] == "fail" for i in r["issues"])]
    seg_warn = [r["id"] for r in seg_reports if any(i["level"] == "warn" for i in r["issues"])]
    status = "fail" if (seg_fail or any(i["level"] == "fail" for i in final_issues)) else (
        "warn" if (seg_warn or final_issues) else "pass")
    files = {p.name: sha256f(p) for p in [wav_path, mp3_path, out / "timeline.json", out / "captions.srt"] if p.exists()}
    report = {
        "status": status, "segments_total": len(seg_reports), "segments_fail": seg_fail, "segments_warn": seg_warn,
        "final": {"wav": pw, "mp3": pm, "loudness": {"integrated_lufs": float(meas["input_i"]),
                                                       "true_peak_dbtp": float(meas["input_tp"]),
                                                       "lra": float(meas["input_lra"]),
                                                       "normalization": ln.get("normalization_type")},
                  "issues": final_issues},
        "speed": {"audio_seconds": round(total_audio, 1), "wall_seconds": round(synth_wall, 1),
                  "rtf": round(synth_wall / max(total_audio, 1e-3), 2),
                  "synth_rtf": round(sum(r["gen_seconds"] for r in seg_reports if not r.get("cached"))
                                     / max(1e-3, sum(r["duration"] for r in seg_reports if not r.get("cached"))), 2),
                  "cached_segments": sum(1 for r in seg_reports if r.get("cached"))},
        "english_read_tokens": en_tokens,
        "segments": seg_reports}
    (out / "qa_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    write_qa_md(report, out / "qa_report.md")
    man = {"ai_generated": True, "label": AI_LABEL,
           "legal_note": "Luật Trí tuệ nhân tạo 134/2025/QH15: âm thanh do AI tạo phải được đánh dấu định dạng máy đọc "
                         "và/hoặc gắn nhãn khi cung cấp ra công chúng. File này + metadata WAV/MP3 là phần đánh dấu máy đọc.",
           "engine": {"model": "pnnbao-ump/VieNeu-TTS-v3-Turbo", "backend": f"onnx-{eng.precision}",
                      "pins": eng.pins, "versions": eng.versions, "license": "Apache-2.0 (code + weights + MOSS codec)"},
           "voice": base_voice, "cloned": bool(clone_voice),
           "settings": {k: getattr(args, k) for k in ("temperature", "speed", "seed", "lufs", "true_peak", "fps", "stereo", "bit_depth")},
           "created": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "files_sha256": files}
    (out / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    if args.remotion_public:
        export_remotion(out, Path(args.remotion_public))
    log(f"{'✓' if status == 'pass' else ('!' if status == 'warn' else '✗')} QA: {status} | {total:.1f}s audio | "
        f"RTF {report['speed']['rtf']} | {meas['input_i']} LUFS / {meas['input_tp']} dBTP → {out}")
    return report


def write_qa_md(r, path: Path):
    L = [f"# QA giọng đọc: **{r['status'].upper()}**", "",
         f"- Đoạn: {r['segments_total']} (lỗi: {len(r['segments_fail'])}, cảnh báo: {len(r['segments_warn'])})",
         f"- Loudness: {r['final']['loudness']['integrated_lufs']} LUFS, true peak {r['final']['loudness']['true_peak_dbtp']} dBTP "
         f"({r['final']['loudness']['normalization']})",
         f"- WAV: {r['final']['wav']['sample_rate']} Hz, {r['final']['wav']['channels']} kênh, {r['final']['wav']['duration']:.2f}s",
         f"- Tốc độ: RTF tổng {r['speed']['rtf']} (riêng TTS {r['speed']['synth_rtf']}; {r['speed']['wall_seconds']}s cho {r['speed']['audio_seconds']}s audio; "
         f"{r['speed']['cached_segments']} đoạn lấy từ cache)"]
    if r["english_read_tokens"]:
        L.append(f"- Từ máy đọc kiểu tiếng Anh (cân nhắc thêm vào lexicon): {', '.join(r['english_read_tokens'])}")
    for i in r["final"]["issues"]:
        L.append(f"- {'✗' if i['level'] == 'fail' else '!'} {i['msg']}")
    L += ["", "| Đoạn | Dài (s) | Âm tiết/s | Lặng max | CER | Giống mẫu | Vấn đề |", "|---|---|---|---|---|---|---|"]
    for s in r["segments"]:
        L.append(f"| {s['id']} | {s.get('duration')} | {s.get('syllables_per_sec')} | {s.get('longest_internal_silence')} | "
                 f"{s.get('cer', '–')} | {s.get('speaker_similarity', '–')} | {'; '.join(i['msg'] for i in s['issues']) or 'ok'} |")
    path.write_text("\n".join(L) + "\n", encoding="utf-8")


def export_remotion(out: Path, public: Path):
    dest = public / "voice"
    dest.mkdir(parents=True, exist_ok=True)
    for f in ("narration.wav", "narration.mp3", "timeline.json", "captions.srt", "captions.vtt"):
        if (out / f).exists():
            shutil.copy2(out / f, dest / f)
    log(f"✓ Remotion: đã chép vào {dest} (dùng staticFile('voice/narration.wav'))")


def load_script_input(path: str) -> str:
    p = Path(path)
    if p.suffix.lower() == ".srt":   # phụ đề → mỗi cue một đoạn văn
        import re
        blocks = re.split(r"\n\s*\n", p.read_text(encoding="utf-8-sig").strip())
        texts = [" ".join(l for l in b.splitlines()[2:]) for b in blocks if len(b.splitlines()) >= 3]
        return "\n\n".join(texts)
    return p.read_text(encoding="utf-8-sig")


def cmd_script(args):
    raw = sys.stdin.read() if args.input == "-" else load_script_input(args.input)
    lex = tp.Lexicon.load(args.lexicon)
    segs = tp.build_segments(tp.parse_script(raw), lex, args.max_chars)
    if not segs:
        raise SystemExit("✗ Kịch bản không có câu nào để đọc.")
    eng = Engine(args.precision, args.threads)
    clone = clone_voice(eng, args)
    rep = render(segs, args, Path(args.out), eng, lex, clone, title=Path(args.input).stem if args.input != "-" else "narration")
    emit({"ok": rep["status"] != "fail", "status": rep["status"], "out": str(Path(args.out).resolve()),
          "duration": rep["final"]["wav"]["duration"], "rtf": rep["speed"]["rtf"]})
    return 0 if rep["status"] != "fail" else 2


def clone_voice(eng: Engine, args):
    if not args.ref_audio:
        return None
    if not args.i_have_consent:
        raise SystemExit("✗ Nhân bản giọng cần --i-have-consent: chỉ dùng giọng của chính mình hoặc người đã đồng ý "
                         "bằng văn bản (giọng nói là dữ liệu cá nhân; Luật AI cấm dùng AI để giả mạo, lừa dối).")
    name = eng.clone(args.ref_audio)
    log(f"✓ Đã đăng ký giọng nhân bản {name} (không ghi vào gói vieneu)")
    return name


def cmd_say(args):
    lex = tp.Lexicon.load(args.lexicon)
    segs = tp.build_segments(tp.parse_script(args.text), lex, args.max_chars)
    eng = Engine(args.precision, args.threads)
    clone = clone_voice(eng, args)
    out_file = Path(args.out)
    work = out_file.parent / (out_file.stem + "_vieneu")
    args.formats = ["wav", "mp3"] if out_file.suffix.lower() == ".mp3" else args.formats
    rep = render(segs, args, work, eng, lex, clone, title=out_file.stem)
    src = work / ("narration.mp3" if out_file.suffix.lower() == ".mp3" else "narration.wav")
    shutil.copy2(src, out_file)
    emit({"ok": rep["status"] != "fail", "status": rep["status"], "file": str(out_file.resolve()),
          "duration": rep["final"]["wav"]["duration"], "workdir": str(work.resolve())})
    return 0 if rep["status"] != "fail" else 2


# ─────────────────────────── Lệnh: lines (Lemo-Opuscar) ──────────
def cmd_lines(args):
    """lines.json = [{"id":..., "text":..., "voice": "<giọng VieNeu>"?, "speed": 1.0?, "asr": "..."?}]
    → out_dir/<id>.wav (48 kHz mono, đã cắt lặng như tts.py của Lemo) + dur.json + qa_report.json."""
    import soundfile as sf
    lines = json.loads(Path(args.lines).read_text(encoding="utf-8"))
    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    cache = out / ".cache"
    cache.mkdir(exist_ok=True)
    lex = tp.Lexicon.load(args.lexicon)
    eng = Engine(args.precision, args.threads)
    clone = clone_voice(eng, args)
    asr = make_asr(args)
    dur, reps = {}, []
    for k, L in enumerate(lines):
        v = L.get("voice")
        voice = clone if (clone and not v) else eng.resolve(v or args.voice)
        spoken = tp.to_spoken(L["text"], lex)
        speed0 = args.speed
        args.speed = float(L.get("speed", speed0))
        wav, m = synth_segment(eng, spoken, voice, args.seed + 7919 * (k + 1), args, lex, asr, cache)
        args.speed = speed0
        sf.write(str(out / f"{L['id']}.wav"), aq.fade(wav, SR), SR, subtype="PCM_16")
        dur[L["id"]] = round(len(wav) / SR, 3)
        reps.append({"id": L["id"], "text": L["text"], "voice": voice, **m})
        flag = "✗" if any(i["level"] == "fail" for i in m["issues"]) else ("!" if m["issues"] else "✓")
        log(f"{flag} {L['id']} {dur[L['id']]}s {L['text'][:60]}")
    (out / "dur.json").write_text(json.dumps(dur, indent=1), encoding="utf-8")
    status = "fail" if any(any(i["level"] == "fail" for i in r["issues"]) for r in reps) else (
        "warn" if any(r["issues"] for r in reps) else "pass")
    (out / "qa_report.json").write_text(json.dumps({"status": status, "lines": reps}, ensure_ascii=False, indent=1), encoding="utf-8")
    emit({"ok": status != "fail", "status": status, "out": str(out.resolve()), "lines": len(reps)})
    return 0 if status != "fail" else 2


# ─────────────────────────── Lệnh: mix (FFmpeg) ─────────────────
def cmd_mix(args):
    """Giọng + nhạc nền (tự hạ khi có giọng) [+ video] → master −14 LUFS."""
    import subprocess
    nar = Path(args.narration)
    out = Path(args.out)
    nd = aq.probe(nar)["duration"]
    vd = aq.probe(Path(args.video))["duration"] if args.video else None
    total = max(nd, vd or 0) if not args.video else vd
    ff = [shutil.which("ffmpeg"), "-y", "-hide_banner", "-nostats"]
    inputs = ["-i", str(nar)]
    if args.music:
        inputs += ["-stream_loop", "-1", "-i", args.music]
    if args.video:
        inputs += ["-i", args.video]
    if args.music:
        fc = (f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=0:{total:.3f},asplit=2[v][key];"
              f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total:.3f},volume={args.music_db}dB[m];"
              f"[m][key]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=400[duck];"
              f"[v][duck]amix=inputs=2:duration=first:normalize=0[mix]")
    else:
        fc = f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=0:{total:.3f}[mix]"
    pre = out.with_suffix(".premix.wav")
    subprocess.run(ff + inputs[:2] + (inputs[2:6] if args.music else []) + ["-filter_complex", fc, "-map", "[mix]",
                   "-c:a", "pcm_s24le", "-ar", "48000", str(pre)], check=True, capture_output=True)
    m = aq.loudness(pre)
    af = (f"loudnorm=I={args.lufs}:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    tag = ["-metadata", f"comment={AI_LABEL}"]
    if args.video:
        subprocess.run(ff + ["-i", args.video, "-i", str(pre), "-map", "0:v:0", "-map", "1:a:0", "-af", af,
                             "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total:.3f}",
                             "-movflags", "+faststart"] + tag + [str(out)], check=True, capture_output=True)
    else:
        codec = ["-c:a", "libmp3lame", "-b:a", "192k"] if out.suffix.lower() == ".mp3" else ["-c:a", "pcm_s24le"]
        subprocess.run(ff + ["-i", str(pre), "-af", af, "-ar", "48000"] + codec + tag + [str(out)], check=True, capture_output=True)
    pre.unlink(missing_ok=True)
    fin = aq.loudness(out)
    po = aq.probe(out)
    ok = abs(float(fin["input_i"]) - args.lufs) <= 1.0 and float(fin["input_tp"]) <= -0.5
    log(f"{'✓' if ok else '!'} {out}: {po['duration']:.2f}s, {fin['input_i']} LUFS, {fin['input_tp']} dBTP")
    emit({"ok": ok, "file": str(out.resolve()), "duration": po["duration"],
          "lufs": float(fin["input_i"]), "true_peak": float(fin["input_tp"])})
    return 0 if ok else 2


# ─────────────────────────── doctor / voices ─────────────────────
def cmd_doctor(args):
    rep = {"home": str(HOME), "python": sys.version.split()[0], "platform": platform.platform()}
    import importlib.metadata as md
    for p in ("vieneu", "onnxruntime", "sea-g2p", "faster-whisper"):
        try:
            rep[p] = md.version(p)
        except md.PackageNotFoundError:
            rep[p] = None
    rep["ffmpeg"] = shutil.which("ffmpeg")
    rep["ffprobe"] = shutil.which("ffprobe")
    rep["cpu_vnni"] = cpu_has_vnni()
    rep["precision_auto"] = pick_precision("auto")
    try:
        man = manifest()
        rep["models"] = {k: {"revision": v["revision"][:12], "files": len(v["sha256"])} for k, v in man["pins"].items()}
        if args.verify:
            bad = [f"{k}/{rel}" for k, v in man["pins"].items() for rel, h in v["sha256"].items()
                   if sha256f(Path(v["dir"]) / rel) != h]
            rep["sha256_ok"] = not bad
            rep["sha256_bad"] = bad
    except SystemExit as e:
        rep["models"] = str(e)
    ok = bool(rep["vieneu"] and rep["ffmpeg"] and rep["ffprobe"] and isinstance(rep.get("models"), dict)
              and rep.get("sha256_ok", True))
    if ok and args.smoke:
        eng = Engine(args.precision, args.threads)
        t0 = time.time()
        wav = eng.synth("Kiểm tra giọng đọc tiếng Việt chạy hoàn toàn trên máy.", eng.resolve(None), 1, 0.8, None)
        rep["smoke"] = {"load_s": eng.load_s, "gen_s": round(time.time() - t0, 2),
                        "audio_s": round(len(wav) / SR, 2), "precision": eng.precision}
        ok = len(wav) > SR
    rep["ok"] = ok
    for k, v in rep.items():
        log(f"  {k}: {v}")
    emit(rep)
    return 0 if ok else 1


def cmd_voices(args):
    eng = Engine(args.precision, args.threads)
    vs = eng.voices()
    for v in vs:
        log(f"  {'⭐' if v['featured'] else '  '} {v['name']:<16} {v['gender']:<4} {v['region']:<6} {v['style']}")
    log(f"  (mặc định: {eng.tts._default_voice}; tên cũ vẫn dùng được qua aliases)")
    emit({"ok": True, "default": eng.tts._default_voice, "voices": vs})
    return 0


# ─────────────────────────── CLI ───────────────────────────────
def common(p):
    p.add_argument("--voice", help="tên giọng có sẵn (xem lệnh voices)")
    p.add_argument("--ref-audio", help="nhân bản giọng từ file 3–8 giây (cần --i-have-consent)")
    p.add_argument("--i-have-consent", action="store_true")
    p.add_argument("--precision", choices=["auto", "int8", "fp32"], default="auto")
    p.add_argument("--threads", type=int, default=0)
    p.add_argument("--lexicon", action="append", default=[], help="file lexicon dự án (lặp lại được)")
    p.add_argument("--temperature", type=float, default=0.8)
    p.add_argument("--speed", type=float, default=1.0, help="0.8–1.25, giữ cao độ (atempo)")
    p.add_argument("--seed", type=int, default=20261207)
    p.add_argument("--retries", type=int, default=2, help="số lần sinh lại đoạn lỗi QA")
    p.add_argument("--asr", action="store_true", help="QA bằng nhận dạng giọng nói (cần --with-asr khi cài)")
    p.add_argument("--asr-model", default=None)
    p.add_argument("--max-chars", type=int, default=200)


def master_opts(p):
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--lufs", type=float, default=-16.0, help="loudness giọng đọc (mặc định −16 LUFS)")
    p.add_argument("--true-peak", type=float, default=-1.5)
    p.add_argument("--stereo", action="store_true")
    p.add_argument("--bit-depth", type=int, choices=[16, 24], default=16)
    p.add_argument("--formats", type=lambda s: s.split(","), default=["wav", "mp3"])
    p.add_argument("--remotion-public", help="thư mục public/ của dự án Remotion để chép kết quả vào public/voice/")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="vieneu_tts", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("doctor")
    p.add_argument("--verify", action="store_true", help="tính lại sha256 toàn bộ model")
    p.add_argument("--smoke", action="store_true", help="nạp model và đọc thử một câu")
    p.add_argument("--precision", choices=["auto", "int8", "fp32"], default="auto")
    p.add_argument("--threads", type=int, default=0)
    p = sub.add_parser("voices")
    p.add_argument("--precision", choices=["auto", "int8", "fp32"], default="auto")
    p.add_argument("--threads", type=int, default=0)
    p = sub.add_parser("say")
    p.add_argument("text")
    p.add_argument("-o", "--out", required=True)
    common(p)
    master_opts(p)
    p = sub.add_parser("script")
    p.add_argument("input", help="file .txt/.md/.srt hoặc - (stdin)")
    p.add_argument("-o", "--out", required=True)
    common(p)
    master_opts(p)
    p = sub.add_parser("lines")
    p.add_argument("lines")
    p.add_argument("out_dir")
    common(p)
    p = sub.add_parser("mix")
    p.add_argument("--narration", required=True)
    p.add_argument("--music")
    p.add_argument("--music-db", type=float, default=-12.0, help="hạ nhạc (đã master ~−14 LUFS) bao nhiêu dB trước khi trộn")
    p.add_argument("--video")
    p.add_argument("--lufs", type=float, default=-14.0)
    p.add_argument("--out", required=True)
    a = ap.parse_args(argv)
    try:
        return {"doctor": cmd_doctor, "voices": cmd_voices, "say": cmd_say, "script": cmd_script,
                "lines": cmd_lines, "mix": cmd_mix}[a.cmd](a)
    except SystemExit as e:
        if isinstance(e.code, str):
            log(e.code)
            emit({"ok": False, "error": e.code})
            return 1
        raise


if __name__ == "__main__":
    sys.exit(main())
