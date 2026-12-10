"""Build a Local Audio Lab manifest (approved-local-wav) from the retimed Vietnamese SRT + voice track.
usage: build_audio_manifest.py <picture.mp4> <final.vi.srt> <voice.wav> <audio-assets-dir> <workdir>"""
import hashlib, json, re, subprocess, sys
from pathlib import Path
pic, srt, voice, assets, work = map(Path, sys.argv[1:6]); work.mkdir(parents=True, exist_ok=True)
dur = float(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=duration","-of","csv=p=0",pic]).decode())
def t(s):
    h,m,r = s.split(":"); sec,ms = r.split(","); return int(h)*3600+int(m)*60+int(sec)+int(ms)/1000
cues = []
for b in srt.read_text(encoding="utf-8").strip().split("\n\n"):
    l = b.splitlines(); a,c = l[1].split(" --> "); cues.append([t(a), t(c), " ".join(l[2:])])
# group subtitle fragments into sentences
lines, cur = [], None
for a,c,x in cues:
    cur = [a,c,x] if cur is None else [cur[0], c, cur[2]+" "+x]
    if re.search(r"[.?!]$", x): lines.append(cur); cur = None
if cur: lines.append(cur)
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def asset(p, src, lic, ok, credit): return {"path": Path(p).name, "source": src, "license": lic, "sha256": sha(p), "commercial_ok": ok, "credit": credit}
A, L = {}, []
for i,(a,c,x) in enumerate(lines, 1):
    a0 = max(0.0, a - 0.05); c0 = min(dur - 0.01, c + 0.12)
    out = work / f"vo{i:02d}.wav"
    subprocess.check_call(["ffmpeg","-v","error","-y","-ss",f"{a0:.3f}","-to",f"{c0:.3f}","-i",voice,"-ac","2","-ar","48000",out])
    A[f"vo{i:02d}"] = asset(out, "edge-tts vi-VN-HoaiMyNeural rendered in GitHub Actions (ytstudio), tempo 1.1", "TEST ONLY - Microsoft online TTS terms not cleared", False, "Test voice; replace with approved Vietnamese WAV before publishing")
    L.append({"id": f"vo{i:02d}", "t": round(a0,3), "until": round(min(dur, c0 + 0.2),3), "speaker": "narrator", "text": x, "asset": f"vo{i:02d}"})
for k in range(len(L)-1):  # windows must not overlap
    L[k]["until"] = min(L[k]["until"], L[k+1]["t"])
# music bed trimmed to picture length; foley from make_assets.py (original, no samples)
bed = work / "score.wav"
subprocess.check_call(["ffmpeg","-v","error","-y","-i",assets/"score.wav","-t",f"{dur-0.05:.3f}","-af",f"afade=t=out:st={dur-2.5:.3f}:d=2.4",bed])
A["score"] = asset(bed, "make_assets.py procedural score (Local Audio Lab pilot)", "original", True, "Original pilot audio; no external samples")
for k in ("paper","bell","stamp"):
    p = work / f"{k}.wav"; p.write_bytes((assets/f"{k}.wav").read_bytes())
    A[k] = asset(p, "make_assets.py procedural foley (Local Audio Lab pilot)", "original", True, "Original pilot audio; no external samples")
music = [{"t": 0.0, "asset": "score", "gain_db": -6}]
sfx = [{"t": 0.2, "asset": "paper", "gain_db": -4}, {"t": 15.10, "asset": "bell", "gain_db": -3},
       {"t": 36.33, "asset": "bell", "gain_db": -3}, {"t": round(dur-1.6,2), "asset": "stamp", "gain_db": -2}]
m = {"schema": 1, "duration": round(dur,3), "speech_engine": "approved-local-wav", "lines": L, "music": music, "sfx": sfx, "assets": A}
(work/"manifest.json").write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")
print("duration", dur, "lines", len(L))
