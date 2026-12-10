"""Automatic subtitles: faster-whisper word timings (+ optional script text alignment) -> SRT + ASS with a caption band.

usage: python autosub.py AUDIO OUT_PREFIX --lang vi [--model medium] [--script script.txt] [--w 1920 --h 1080 --band 174]
  - Timing always comes from Whisper word timestamps (offline after the model is cached).
  - With --script, the displayed words come from the script (correct spelling/diacritics); Whisper's raw text is kept
    in OUT_PREFIX.asr.json together with its word error rate against the script, as a QA number.
  - The ASS file sets PlayResX/Y to the real video size and centres captions inside a reserved bottom band,
    so they never cover the artwork (lay the picture out above the band).
Runs in any venv with faster-whisper (Lemo's .venv or ~/.vieneu-tts/venv).
"""
import argparse, difflib, json, re, unicodedata

ap = argparse.ArgumentParser()
ap.add_argument("audio"); ap.add_argument("out")
ap.add_argument("--lang", default="vi"); ap.add_argument("--model", default="medium")
ap.add_argument("--script"); ap.add_argument("--max-chars", type=int, default=42)
ap.add_argument("--w", type=int, default=1920); ap.add_argument("--h", type=int, default=1080)
ap.add_argument("--band", type=int, default=0, help="height in px of the reserved caption band at the bottom")
ap.add_argument("--font", default="DejaVu Sans"); ap.add_argument("--size", type=int, default=0)
a = ap.parse_args()

from faster_whisper import WhisperModel
import numpy as np, soundfile as sf

x, sr = sf.read(a.audio, dtype="float32", always_2d=True)
x = x.mean(1)
if sr != 16000:  # numpy input avoids the PyAV metadata_errors bug in faster-whisper 1.2.x
    import soxr
    x = soxr.resample(x, sr, 16000)
model = WhisperModel(a.model, device="cpu", compute_type="int8")
segs, info = model.transcribe(x, language=a.lang, word_timestamps=True, vad_filter=True, beam_size=5)
words = [(w.start, w.end, w.word.strip()) for s in segs for w in (s.words or []) if w.word.strip()]

norm = lambda t: re.sub(r"[^\w]", "", unicodedata.normalize("NFC", t).lower())
qa = {"model": a.model, "lang": info.language, "asr_text": " ".join(w[2] for w in words)}
if a.script:
    script = open(a.script, encoding="utf-8").read().split()
    sm = difflib.SequenceMatcher(a=[norm(w[2]) for w in words], b=[norm(t) for t in script], autojunk=False)
    times = [None] * len(script)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag in ("equal", "replace") and i2 > i1:
            for k in range(j2 - j1):  # spread whisper span over the script words it stands for
                i = i1 + min(k * (i2 - i1) // max(j2 - j1, 1), i2 - i1 - 1)
                times[j1 + k] = (words[i][0], words[i][1])
    for j in range(len(times)):  # fill words Whisper missed from neighbours
        if times[j] is None:
            p = next((times[k] for k in range(j - 1, -1, -1) if times[k]), (0, 0))
            times[j] = (p[1], p[1] + 0.25)
    ops = sum(max(i2 - i1, j2 - j1) for t, i1, i2, j1, j2 in sm.get_opcodes() if t != "equal")
    qa["wer_vs_script"] = round(ops / max(len(script), 1), 3)
    words = [(t[0], t[1], w) for t, w in zip(times, script)]

# group words into cues: break at sentence punctuation, pauses > 0.6 s, or max length
cues, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    text = " ".join(c[2] for c in cur)
    nxt = words[i + 1] if i + 1 < len(words) else None
    gap = (nxt[0] - w[1]) if nxt else 9
    if (w[2][-1:] in ".?!" ) or gap > 0.6 or len(text) >= a.max_chars - 6 or not nxt:
        cues.append((cur[0][0], w[1] + 0.15, text)); cur = []
# never let a cue overlap the next one (libass would stack them and push a line up into the picture)
cues = [(s, min(e, cues[i + 1][0] - 0.02) if i + 1 < len(cues) else e, t) for i, (s, e, t) in enumerate(cues)]

def ts(t, sep=","):
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f"{h:02d}:{m:02d}:{int(s):02d}{sep}{int(round(s % 1 * 1000)):03d}"
with open(a.out + ".srt", "w", encoding="utf-8") as f:
    for n, (s, e, t) in enumerate(cues, 1):
        f.write(f"{n}\n{ts(s)} --> {ts(e)}\n{t}\n\n")

size = a.size or round(a.h * (0.05 if a.w > a.h else 0.03))
marginv = max((a.band - size) // 2, 20) if a.band else round(a.h * 0.05)
ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {a.w}
PlayResY: {a.h}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{a.font},{size},&H003A3A3A,&H003A3A3A,&H00E0EEF3,&H00000000,-1,0,0,0,100,100,0,0,1,3,0,2,{round(a.w*0.06)},{round(a.w*0.06)},{marginv},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
with open(a.out + ".ass", "w", encoding="utf-8") as f:
    f.write(ass)
    for s, e, t in cues:
        f.write(f"Dialogue: 0,{ts(s,'.')[1:-1]},{ts(e,'.')[1:-1]},Cap,,0,0,0,,{t}\n")
qa["cues"] = len(cues)
json.dump(qa, open(a.out + ".asr.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in qa.items() if k != "asr_text"}, ensure_ascii=False))
