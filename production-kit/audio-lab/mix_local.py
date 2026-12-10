#!/usr/bin/env python3
"""Opt-in, local-only audio postprocessing for a Lemo-Opuscar picture lock."""
import argparse, hashlib, json, math, re, subprocess, sys, time
from pathlib import Path
import numpy as np

SR = 48000
OK = {"Apache-2.0", "MIT", "CC0-1.0", "CC-BY-4.0", "original", "written-commercial-permission"}

def run(*args, capture=False):
    return subprocess.run([str(a) for a in args], check=True, capture_output=capture)

def info(path):
    return json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format",
                          "-of", "json", path, capture=True).stdout)

def decode(path, max_seconds):
    buf = run("ffmpeg", "-nostdin", "-v", "error", "-i", path, "-vn",
              "-map", "0:a:0", "-t", f"{max_seconds:.8f}", "-ar", SR, "-ac", 2,
              "-f", "f32le", "pipe:1", capture=True).stdout
    return np.frombuffer(buf, dtype="<f4").reshape(-1, 2).copy()

def write_wav(path, x):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-f", "f32le", "-ar",
                    str(SR), "-ac", "2", "-i", "pipe:0", "-c:a", "pcm_f32le",
                    str(path)], check=True, input=x.astype("<f4",copy=False).tobytes())

def local_asset(base, row):
    assert isinstance(row, dict) and set(("path", "license", "source", "sha256", "commercial_ok", "credit")) <= row.keys(), "Asset provenance missing"
    assert row["license"] in OK and row["commercial_ok"] is True and row["source"], "Asset not approved for commercial use"
    if row["license"] in ("CC-BY-4.0","written-commercial-permission"):
        assert row["credit"], "Attribution or permission record required"
    p = (base / row["path"]).resolve()
    assert p.is_relative_to(base) and p.is_file(), "Audio asset must be a local project file"
    with p.open("rb") as f:
        assert hashlib.file_digest(f,"sha256").hexdigest() == row["sha256"], f"Asset hash mismatch: {p.name}"
    return p

def finite(v, lo, hi):
    assert isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) and lo<=v<=hi, f"Value out of range: {v}"
    return v

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--video", required=True, type=Path, help="Existing silent picture lock; no network inputs")
    ap.add_argument("--manifest", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path, help="New folder for MP4, stems, and QA (no overwrite)")
    ap.add_argument("--tts-python", type=Path, default=Path(sys.executable))
    args=ap.parse_args()
    base=args.manifest.resolve().parent; m=json.loads(args.manifest.read_text())
    lib=Path(__file__).resolve().parents[2]
    dur=finite(m["duration"],1,1200); n=round(SR*dur)
    pic=args.video.resolve(); assert pic.is_file() and pic.suffix.lower()==".mp4"
    p=info(pic)
    assert len(p["streams"])==1 and p["streams"][0]["codec_type"]=="video" and p["streams"][0]["codec_name"]=="h264", "Export a silent H.264 picture lock first"
    st=p["streams"][0]
    assert abs(float(st["duration"])-dur)<0.045, "Video/manifest duration mismatch"
    fr=st["avg_frame_rate"].split("/")
    fps=float(fr[0])/float(fr[1])
    assert args.out.parent.is_dir() and not args.out.exists(), "Output must be a fresh directory"
    assert m.get("schema")==1 and m.get("speech_engine") in ("kokoro-en","approved-local-wav"), "No automatic online or language fallback"
    voice=[]; ends=set()
    for x in m["lines"]:
        ident=x["id"]
        assert re.fullmatch(r"[a-z0-9_-]{1,40}",ident) and ident not in ends, "Duplicate or unsafe voice ID"
        ends.add(ident)
        t,b=finite(x["t"],0,dur),finite(x["until"],0,dur)
        assert b>t and x.get("text") and x.get("speaker"), "Invalid dialogue cue"
        if m["speech_engine"]=="kokoro-en":
            assert x.get("lang") in ("en-us","en-gb") and re.fullmatch(r"[ab][fm]_[a-z_]+",x["voice"]), "Kokoro English stock voices only"
            finite(x["speed"],.7,1.3)
        else:
            local_asset(base,m["assets"][x["asset"]])
        voice.append(x)
    assert voice==sorted(voice,key=lambda x:x["t"]) and all(a["until"]<=b["t"] for a,b in zip(voice,voice[1:])), "Dialogue cue windows overlap"
    assetpath={k:local_asset(base,v) for k,v in m["assets"].items()}
    for role in ("music","sfx"):
        for x in m[role]:
            finite(x["t"],0,dur); assert x["t"]<dur and x["asset"] in assetpath
            finite(x.get("gain_db",0),-48,6)
    out=args.out.resolve(); out.mkdir()
    provenance={"assets":m["assets"], "speech_engine":m["speech_engine"],"scope":"Local-only; no usage permission implied for any unlisted asset."}
    if m["speech_engine"]=="kokoro-en":
        tts_dir=lib/"core/tts"
        expected={
          "kokoro-v1.0.onnx":"7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
          "voices-v1.0.bin":"bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d"}
        for fn, expected_sha in expected.items():
            with (tts_dir/fn).open("rb") as f:
                assert hashlib.file_digest(f,"sha256").hexdigest()==expected_sha, f"Unverified Kokoro file: {fn}"
        vo_dir=out/"lines"; items=out/"lines.json"
        items.write_text(json.dumps([{k:x[k] for k in ("id","text","voice","lang","speed")} for x in voice], ensure_ascii=False))
        t0=time.monotonic()
        run(args.tts_python.absolute(),lib/"core/tts/tts.py",items,vo_dir)
        provenance.update({"model":"Kokoro-82M v1.0 ONNX","model_url":"https://huggingface.co/hexgrad/Kokoro-82M","license":"Apache-2.0","model_hashes":expected,"synth_wall_seconds":round(time.monotonic()-t0,2)})
    (out/"provenance.json").write_text(json.dumps(provenance,ensure_ascii=False,indent=2))
    stems={k:np.zeros((n,2),np.float32) for k in ("voice","music","sfx")}
    cap=[]
    def place(role,a,start):
        i=round(start*SR)
        assert 0<len(a)<=n-i, f"{role} cue empty or beyond last frame"
        assert np.isfinite(a).all()
        stems[role][i:i+len(a)]+=a
    for x in voice:
        src=vo_dir/(x["id"]+".wav") if m["speech_engine"]=="kokoro-en" else assetpath[x["asset"]]
        d=float(info(src)["format"]["duration"]); window=x["until"]-x["t"]
        assert .15<d<=window, f"{x['id']}: {d:.2f}s doesn't fit {window:.2f}s; rewrite or retime, not truncation"
        a=decode(src,window); peak=float(np.abs(a).max())
        assert peak>.01, f"Silent dialogue: {x['id']}"
        rms=float(np.sqrt(np.mean(a*a)))
        a*=min(.52/peak, .13/rms, 10)
        place("voice",a,x["t"])
        cap.append({"id":x["id"],"speaker":x["speaker"],"t0":x["t"],"t1":round(x["t"]+len(a)/SR,4),"text":x["text"],"voice":x.get("voice"),"duration":round(d,4)})
    applied=[]
    for role in ("music","sfx"):
        for x in m[role]:
            pth=assetpath[x["asset"]]
            assert float(info(pth)["format"]["duration"]) <= dur-x["t"]+.002, f"{role} clip goes past picture duration"
            a=decode(pth,dur-x["t"])
            place(role,a*(10**(x.get("gain_db",0)/20)),x["t"])
            applied.append({"role":role,"asset":x["asset"],"t":x["t"],"duration":round(len(a)/SR,5)})
    for k,v in stems.items():
        write_wav(out/(k+".wav"),v)
    graph=(f"[0:a]apad=pad_dur=3[key];[1:a]apad=pad_dur=2[bed];[bed][key]sidechaincompress=threshold=0.046:ratio=7:attack=24:release=320:link=maximum:detection=rms:makeup=1,atrim=end_sample={n}[duck]")
    run("ffmpeg","-nostdin","-v","error","-filter_complex_threads","1","-i",out/"voice.wav","-i",out/"music.wav",
        "-filter_complex",graph,"-map","[duck]","-c:a","pcm_f32le",out/"music-ducked.wav")
    duck_probe=info(out/"music-ducked.wav")["streams"][0]
    assert int(duck_probe["duration_ts"])==n, "Ducked bed duration mismatch"
    run("ffmpeg","-nostdin","-v","error","-i",out/"voice.wav","-i",out/"music-ducked.wav","-i",out/"sfx.wav",
        "-filter_complex","[0:a][1:a][2:a]amix=inputs=3:normalize=0[m]", "-map","[m]",
        "-c:a","pcm_f32le",out/"mix.wav")
    (out/"cues.json").write_text(json.dumps({"duration":dur,"dialogue":cap,"events":applied},ensure_ascii=False,indent=2))
    run(args.tts_python.absolute(),lib/"core/render/srt.py",_srt_input(out,cap),out/"captions.srt")
    # Reuse the native two-pass master, with a tiny timing proxy so picture is not re-encoded.
    proxy, mastered = out/"_timing.mp4", out/"_master.mp4"
    run("ffmpeg","-nostdin","-v","error","-f","lavfi","-i",
        f"color=black:size=32x32:rate={st['avg_frame_rate']}","-t",str(dur),
        "-an","-c:v","libx264","-pix_fmt","yuv420p",proxy)
    run("sh",lib/"core/render/mux.sh",proxy,out/"mix.wav",mastered,str(fps),"0")
    run("ffmpeg","-nostdin","-v","error","-i",pic,"-i",mastered,"-map","0:v:0",
        "-map","1:a:0","-c","copy","-movflags","+faststart",out/"video.mp4")
    proxy.unlink()
    mastered.unlink()
    def frame_hash(path):
        return run("ffmpeg","-v","error","-i",path,"-map","0:v:0","-c","copy",
                   "-f","hash","-hash","sha256","-",capture=True).stdout.decode().strip()
    picture_hash = frame_hash(pic)
    assert picture_hash == frame_hash(out/"video.mp4"), "Video bitstream changed"
    provenance["untouched_picture_bitstream_sha256"] = picture_hash
    (out/"provenance.json").write_text(json.dumps(provenance,ensure_ascii=False,indent=2))
    final=info(out/"video.mp4")
    assert len(final["streams"])==2 and abs(float(final["format"]["duration"])-dur)<=.05
    for f in ("width","height","avg_frame_rate","nb_frames"):
        assert final["streams"][0].get(f)==st.get(f), f"Picture altered: {f}"
    (out/"probe.json").write_text(json.dumps(final,indent=2))
    print(out/"video.mp4")

def _srt_input(out,cap):
    p=out/"subtitle-input.json"
    p.write_text(json.dumps([dict(t0=x["t0"],t1=x["t1"],text=x["text"]) for x in cap],ensure_ascii=False))
    return p

if __name__=="__main__":
    if not __debug__:
        raise SystemExit("Validation requires Python without -O")
    try: main()
    except (AssertionError,FileNotFoundError,KeyError,ValueError,subprocess.CalledProcessError) as exc:
        sys.exit(f"Local audio stopped: {exc}")
