#!/usr/bin/env python3
"""Join a short new clip (hook, intro, outro, card) to a finished H.264 film WITHOUT re-encoding the film.

The film's picture is stream-copied; only the new clip is encoded, with the film's own x264 settings (read from the x264
SEI the encoder leaves in the first frame), level, frame rate, SAR and BT.709 tags, so both carry byte-identical H.264
headers (SPS/PPS) and the concat demuxer can join them with -c copy. Before anything is used the headers are compared:
if they differ (another encoder, custom matrices, interlace, 2-pass, …) the caller falls back to its old full re-encode.

  python3 streamjoin.py check <a.mp4> <b.mp4>              # same codec contract + headers? (exit 0 yes / 1 no)
  python3 streamjoin.py opts <film.mp4>                    # the x264 options found in the film
Library: encode_like(src, film, out, vf) · same_headers(a, b) · concat_copy([v1, v2], out)
"""
import json, os, re, subprocess, sys

KEYS = ("codec_name", "profile", "level", "width", "height", "pix_fmt", "r_frame_rate", "sample_aspect_ratio",
        "color_range", "color_space", "color_primaries", "color_transfer", "chroma_location", "extradata")
DIRECT = {"0": "none", "1": "spatial", "2": "temporal", "3": "auto"}
PART = {0x1: "i4x4", 0x2: "i8x8", 0x10: "p8x8", 0x20: "p4x4", 0x100: "b8x8"}


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout


def x264_opts(path, limit=8 << 20):
    """The 'options:' string x264 writes into its user-data SEI (plain ASCII inside the first frame)."""
    with open(path, "rb") as f:
        b = f.read(limit)
    m = re.search(rb"x264 - core (\d+).*?options: ([ -~]+)", b)
    if not m: return None
    o = {"core": m.group(1).decode()}
    for kv in m.group(2).decode().split():
        if "=" in kv: k, v = kv.split("=", 1); o[k] = v
    return o


def stream(path, data=False):
    a = ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-of", "json"] + (["-show_data"] if data else []) + [path]
    return json.loads(run(a))["streams"][0]


def x264_params(o):
    """x264 SEI options -> an -x264-params string that reproduces every header-relevant setting (None: cannot match)."""
    if o.get("interlaced", "0") != "0" or o.get("cqm", "0") != "0" or o.get("rc") not in ("crf",) or o.get("sliced_threads", "0") != "0":
        return None
    p = []
    add = lambda k, v: p.append(f"{k}={v}")
    for src, dst in (("cabac", "cabac"), ("ref", "ref"), ("me", "me"), ("subme", "subme"), ("psy", "psy"), ("mixed_ref", "mixed-refs"),
                     ("me_range", "merange"), ("chroma_me", "chroma-me"), ("trellis", "trellis"), ("8x8dct", "8x8dct"),
                     ("fast_pskip", "fast-pskip"), ("nr", "nr"), ("decimate", "dct-decimate"), ("bluray_compat", "bluray-compat"),
                     ("constrained_intra", "constrained-intra"), ("bframes", "bframes"), ("b_pyramid", "b-pyramid"), ("b_adapt", "b-adapt"),
                     ("b_bias", "b-bias"), ("weightb", "weightb"), ("open_gop", "open-gop"), ("weightp", "weightp"), ("keyint", "keyint"),
                     ("keyint_min", "min-keyint"), ("scenecut", "scenecut"), ("rc_lookahead", "rc-lookahead"), ("mbtree", "mbtree"),
                     ("crf", "crf"), ("qcomp", "qcomp"), ("qpmin", "qpmin"), ("qpmax", "qpmax"), ("qpstep", "qpstep"),
                     ("ip_ratio", "ipratio"), ("pb_ratio", "pbratio"), ("vbv_maxrate", "vbv-maxrate"), ("vbv_bufsize", "vbv-bufsize"),
                     ("nal_hrd", "nal-hrd"), ("intra_refresh", "intra-refresh")):
        if src in o: add(dst, o[src])
    if "direct" in o: add("direct", DIRECT.get(o["direct"], o["direct"]))
    if "deblock" in o:
        d = o["deblock"].split(":")
        if d[0] == "1": add("deblock", f"{d[1]},{d[2]}")
        else: add("no-deblock", "1")
    if "psy_rd" in o: add("psy-rd", o["psy_rd"].replace(":", ","))
    if "deadzone" in o: i, j = o["deadzone"].split(","); add("deadzone-inter", i); add("deadzone-intra", j)
    if "aq" in o: m, s = (o["aq"].split(":") + ["1.0"])[:2]; add("aq-mode", m); add("aq-strength", s)
    if "analyse" in o:
        inter = int(o["analyse"].split(":")[1], 16); add("partitions", ",".join(n for b, n in PART.items() if inter & b) or "none")
    return ":".join(p)


def encode_args(film):
    """ffmpeg output args that make libx264 write the same headers as <film> (or None)."""
    o = x264_opts(film); s = stream(film)
    if not o or s.get("codec_name") != "h264": return None
    xp = x264_params(o)
    if xp is None: return None
    a = ["-c:v", "libx264", "-preset", "medium", "-x264-params", xp, "-r", s["r_frame_rate"], "-pix_fmt", s.get("pix_fmt", "yuv420p")]
    if s.get("level", -99) > 0: a += ["-level:v", str(s["level"])]
    for k, f in (("color_range", "-color_range"), ("color_space", "-colorspace"), ("color_primaries", "-color_primaries"), ("color_transfer", "-color_trc")):
        if s.get(k) and s[k] != "unknown": a += [f, s[k]]
    if s.get("chroma_location") and s["chroma_location"] != "unspecified": a += ["-chroma_sample_location", s["chroma_location"]]
    return a


def same_headers(a, b):
    sa, sb = stream(a, True), stream(b, True)
    diff = [k for k in KEYS if sa.get(k) != sb.get(k)]
    return not diff, diff


def encode_like(src_args, film, out, vf):
    """Encode <src> (ffmpeg input args) like <film>; True when the result's headers match the film's exactly."""
    ea = encode_args(film)
    if ea is None: return False, ["film encoder settings unknown"]
    sar = stream(film).get("sample_aspect_ratio")
    tries = [vf + (",setsar=1" if sar == "1:1" else "")] + ([vf] if sar == "1:1" else [])
    diff = []
    for v in tries:   # bounded: with and without an explicit 1:1 SAR (some encoders write it, some leave it unset)
        subprocess.run(["ffmpeg", "-v", "error", "-y", *src_args, "-vf", v, "-an", *ea, "-movflags", "+faststart", out], check=True)
        ok, diff = same_headers(out, film)
        if ok: return True, []
    return False, diff


def concat_copy(videos, out, extra_inputs=(), extra_args=()):
    """Concat demuxer, video stream-copied; extra inputs/args add e.g. a rebuilt audio track."""
    lst = out + ".txt"
    with open(lst, "w") as f:
        for v in videos: f.write("file '%s'\n" % os.path.abspath(v).replace("'", "'\\''"))
    try:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, *extra_inputs, "-map", "0:v", "-c:v", "copy",
                        *extra_args, "-movflags", "+faststart", out], check=True)
    finally:
        os.remove(lst)


def frames(path):
    return int(run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", path]).strip().strip(","))


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "check":
        ok, diff = same_headers(sys.argv[2], sys.argv[3]); print(json.dumps({"same": ok, "differs": diff})); sys.exit(0 if ok else 1)
    if len(sys.argv) >= 3 and sys.argv[1] == "opts":
        o = x264_opts(sys.argv[2]); print(json.dumps({"x264": o, "x264_params": x264_params(o) if o else None}, indent=1)); sys.exit(0)
    sys.exit(__doc__)
