"""American English voices on this machine: Kokoro-82M (Apache-2.0) through ONNX Runtime.
Synthetic preset voices only; no real person is imitated or cloned.

Emotion comes from three places: the words and punctuation, the speed, and the voice treatments that
video-youtube already has (studio/skills/emotional-voice-acting/scripts/voice_fx.py, used unchanged)."""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
SR = 24000
# mood -> (speed, treatment, how much)
MOOD = {"calm": (0.96, None, 0), "uneasy": (0.95, None, 0), "dread": (0.86, None, 0), "fear": (1.02, "fear", 0.35), "terror": (1.10, "panic", 0.40),
        "grief": (0.84, "sob", 0.25), "denial": (1.04, None, 0), "hollow": (0.80, None, 0)}
WAYS = {"tape": ("phone", 0.75), "phone": ("phone", 0.9), "whisper": ("whisper", 0.7), "behind_door": ("distant", 0.55), "ghost": ("ghost", 0.5), "inner": ("inner_voice", 0.6)}


class Voice:
    def __init__(self, models, work):
        self.models, self.work, self.k = Path(models) / "kokoro", Path(work) / "voice", None
        self.work.mkdir(parents=True, exist_ok=True)

    def _net(self):
        if self.k is None:
            from kokoro_onnx import Kokoro

            pack = self.work / "voices.npz"
            if not pack.exists():
                np.savez(pack, **{f.stem: np.fromfile(f, np.float32).reshape(-1, 1, 256) for f in sorted((self.models / "voices").glob("*.bin"))})
            self.k = Kokoro(str(self.models / "onnx" / "model.onnx"), str(pack))
        return self.k

    def say(self, text, voice="af_sarah", mood="calm", way=None, speed=1.0):
        """-> dict(wav path, seconds, phones). Kept by content: the same line is never spoken twice."""
        import soundfile as sf

        sp, fx, amt = MOOD[mood]
        if way:
            fx, amt = WAYS[way]
        key = hashlib.sha256(json.dumps(["en3", text, voice, mood, way, speed]).encode()).hexdigest()[:16]
        wav, meta = self.work / f"{key}.wav", self.work / f"{key}.json"
        if not meta.exists():
            x, sr = self._net().create(text, voice=voice, speed=round(sp * speed, 3), lang="en-us")
            x = np.asarray(x, np.float32).ravel()
            on = np.flatnonzero(np.abs(x) > 0.012 * np.abs(x).max())
            x = x[max(0, on[0] - int(0.03 * sr)):on[-1] + int(0.12 * sr)]
            from engine.act import phones

            ph, miss = phones(x, sr, text)
            y = x.astype(np.float64)
            if fx:
                y = treat(y, sr, fx, amt)
            else:
                from scipy.signal import resample_poly

                y = resample_poly(y, 2, 1)
            y = y / (np.abs(y).max() + 1e-9) * 0.89
            sf.write(wav, y, SR * 2, subtype="PCM_24")
            sf.write(str(wav)[:-4] + ".dry.wav", x, sr, subtype="PCM_16")
            meta.write_text(json.dumps(dict(text=text, voice=voice, mood=mood, way=way, seconds=round(len(x) / sr, 3), phones=ph, misfit=round(miss, 2))))
        return dict(json.loads(meta.read_text()), wav=str(wav), dry=str(wav)[:-4] + ".dry.wav")


def treat(x, sr, preset, amount):
    """The repository's own voice treatments, called without changing them."""
    p = str(REPO / "studio" / "skills" / "emotional-voice-acting" / "scripts")
    if p not in sys.path:
        sys.path.insert(0, p)
    import voice_fx
    from scipy.signal import resample_poly

    return np.asarray(voice_fx.apply(resample_poly(x, voice_fx.SR // 1000, sr // 1000), preset, amount, 1))
