"""American English sound timing: eSpeak NG says the line and reports when each phoneme starts.
eSpeak NG (GPL-3.0) is only called as a library through espeakng-loader; none of its code is copied and
its robot voice is never heard in a film. The Vietnamese original is motion_v2/speech.py."""

import ctypes as C
import json
import wave
from pathlib import Path


class Event(C.Structure):
    _fields_ = [(k, C.c_int) for k in "kind uid pos length ms sample".split()] + [("user", C.c_void_p), ("phoneme", C.c_char * 8)]


def synth(text, out, voice=b"en-us", rate_wpm=165):
    import espeakng_loader as es

    lib = es.load_library()
    rate = lib.espeak_Initialize(2, 30, es.get_data_path().encode(), 1)
    if rate < 1 or lib.espeak_SetVoiceByName(voice) != 0:
        raise RuntimeError("eSpeak NG has no en-us voice")
    lib.espeak_SetParameter(1, rate_wpm, 0)
    audio, events = [], []

    @C.CFUNCTYPE(C.c_int, C.c_void_p, C.c_int, C.POINTER(Event))
    def callback(w, n, ev):
        if w:
            audio.append(C.string_at(w, n * 2))
        i = 0
        while ev[i].kind:
            if ev[i].kind == 7:
                events.append([ev[i].ms / 1000, ev[i].phoneme.decode()])
            i += 1
        return 0

    lib.espeak_SetSynthCallback(callback)
    data = text.encode() + b"\0"
    if lib.espeak_Synth(data, len(data), 0, 1, 0, 1, None, None):
        raise RuntimeError("eSpeak NG could not read the line")
    lib.espeak_Synchronize()
    pcm = b"".join(audio)
    with wave.open(str(out) + ".wav", "wb") as f:
        f.setparams((1, 2, rate, 0, "NONE", ""))
        f.writeframes(pcm)
    Path(str(out) + ".json").write_text(json.dumps(dict(text=text, seconds=len(pcm) / 2 / rate, phones=events)))
    return events


VOWELS = "aAeEiIoOuU@3V0"


def vowel(p):
    p = p.strip("',:%=_|")
    return bool(p) and p[0] in VOWELS


def lips(p, before=""):
    """One American English sound -> jaw opening, rounding, lips pressed, corners wide."""
    q = p.strip("',%=_|")
    if not q or q[0] in ":;":
        return 0, 0, 0, 0
    if q in ("m", "b", "p"):
        return 0, 0, 0.76, 0                      # lips shut
    if q in ("f", "v"):
        return 0.06, 0, 0.21, 0.18                # lower lip under the teeth
    if q[0] == "w":
        return 0.12, 0.92, 0, 0
    if q[:2] in ("tS", "dZ") or q[0] in "SZ":
        return 0.13, 0.58, 0, 0                   # ch, j, sh: lips pushed forward
    if q[0] == "r":
        return 0.15, 0.50, 0, 0                   # American r is rounded
    if q[0] in "TD":
        return 0.17, 0, 0, 0.18                   # th: tongue between the teeth
    if q.startswith("aI"):
        return 0.60, 0, 0, 0.26
    if q.startswith("aU"):
        return 0.60, 0.34, 0, 0.05
    if q.startswith(("oU", "o")):
        return 0.36, 0.74, 0, 0
    if q[0] == "0":
        return 0.60, 0, 0, 0.10                   # "mom", "lock": American ah, not rounded
    if q[0] == "O":
        return 0.48, 0.48, 0, 0
    if q.startswith("u") or q.startswith("U"):
        return 0.22, 0.80, 0, 0
    if q[0] in "aA":
        return 0.62, 0, 0, 0.18
    if q.startswith("eI"):
        return 0.32, 0, 0, 0.50
    if q[0] in "eE":
        return 0.38, 0, 0, 0.36
    if q[0] == "V":
        return 0.44, 0, 0, 0.12
    if q[0] == "3":
        return 0.24, 0.40, 0, 0
    if q[0] == "i":
        return 0.16, 0, 0, 0.62
    if q[0] == "I":
        return 0.23, 0, 0, 0.42
    if q[0] == "@":
        return 0.27, 0, 0, 0.12
    if q[0] == "h":
        return 0.24, 0, 0, 0.10
    if q[0] in "lL":
        return 0.22, 0, 0, 0.18
    return 0.115, 0, 0, 0.23                      # t d n s z k g ng j
