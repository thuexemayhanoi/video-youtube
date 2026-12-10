#!/usr/bin/env python3
"""Image generation on CPU with stable-diffusion.cpp + FLUX.2 [klein] 4B (Apache-2.0), for the Toon Universe styles that
draw with an image generator (Manga Panels, Comic History Cartoon) and for Lemo-Opuscar styles marked ✦
(Manga Panels, Comic History Cartoon, Text Flash Cuts).

Two ways to call it:
  sdgen.py "<prompt>" [--aspect 16:9 | -W 1024 -H 576] [--ref img ...] [--edit] [--out dir] [--name base] [--seed N]
           [--steps 4] [--retries 1] [--timeout 1800]
      Drop-in for Lemo-Opuscar core/image/gen_image.py: same arguments (--reasoning is accepted and ignored), same output
      <out>/<name>_<date-time>.png with its path printed, same exit codes. A style's scripts switch generator by setting
      GEN to this file (production-kit/env.sh exports it as $LEMO_GEN_IMAGE). --ref images condition the new image
      (character/prop consistency: "the same girl as in the reference ..."); with --edit the first --ref is the image to
      change and, without --aspect, the output keeps its aspect. Every image gets a <name>_<date-time>.json sidecar
      (prompt, seed, refs, model files, licences, seconds) for the film's CREDITS. --check: exit 0 if binary + models are there.
  sdgen.py --job job.json --out dir
      Runs a list of tasks {"name","prompt","w","h","seed","steps","ref":[names of earlier tasks or paths]} and writes
      report.json with seconds and peak RSS per image.
env: SDCPP_HOME (default ~/sdcpp; see setup_sdcpp.sh), SD_BIN (another sd-cli build), SD_DIFFUSION (diffusion model file
     in $SDCPP_HOME/models), SD_EXTRA (extra sd-cli flags), SD_THREADS (default: all cores), SD_AREA (pixels per image for
     --aspect, default 1024*576), SD_NICE (niceness of sd-cli, default 10, so a render running beside it keeps priority)
Exit codes as gen_image.py: 0 ok, 2 no image, 3 wrong aspect, 4 setup problem (missing binary/model/reference, bad argument).
"""
import argparse, hashlib, json, os, resource, struct, subprocess, sys, time
from fractions import Fraction

H = os.environ.get("SDCPP_HOME", os.path.expanduser("~/sdcpp"))
BIN = os.environ.get("SD_BIN") or os.path.join(H, "bin", "sd-cli"); M = os.path.join(H, "models")
MODEL = {"diffusion": os.environ.get("SD_DIFFUSION", "flux-2-klein-4b-Q4_0.gguf"), "llm": "Qwen3-4B-Q4_K_M.gguf",
         "vae": "flux2-vae.safetensors"}
EXTRA = os.environ.get("SD_EXTRA", "").split()   # extra sd-cli flags, e.g. "--attn-type flash"
LICENCES = {"stable-diffusion.cpp": "MIT", "FLUX.2 [klein] 4B": "Apache-2.0", "Qwen3-4B": "Apache-2.0",
            "FLUX.2 VAE": "Apache-2.0"}
MIN_BYTES = 8 * 1024
ASPECT_TOL = 0.05


class Parser(argparse.ArgumentParser):
    """A bad argument is a setup problem: exit 4, as in gen_image.py (argparse's own 2 would read as "no image")."""

    def error(self, message):
        self.print_usage(sys.stderr)
        print(f"{self.prog}: error: {message}", file=sys.stderr)
        sys.exit(4)


def check():
    miss = [p for p in [BIN] + [os.path.join(M, f) for f in MODEL.values()] if not os.path.exists(p)]
    if miss: print("✗ missing: " + ", ".join(miss) + " — run toon/imggen/setup_sdcpp.sh", file=sys.stderr); return 4
    print(f"✓ stable-diffusion.cpp + FLUX.2 klein 4B ready ({H})"); return 0


def parse_aspect(s):
    try:
        w, h = s.split(":")
        v = float(w) / float(h)
        if v > 0: return v
    except (ValueError, ZeroDivisionError):
        pass
    print(f"--aspect is width:height, e.g. 16:9, 2.35:1, 1:1; got {s}", file=sys.stderr); sys.exit(4)


def size_for(aspect, area=None):
    """Width and height (multiples of 16) with the given aspect (float) and about `area` pixels."""
    area = area or int(os.environ.get("SD_AREA", 1024 * 576))
    w = (area * aspect) ** .5; h = w / aspect
    return max(256, int(round(w / 16) * 16)), max(256, int(round(h / 16) * 16))


def image_size(path):
    """(width, height) of a PNG or JPEG from its header; None if unreadable."""
    with open(path, "rb") as f:
        head = f.read(32)
        if head[:8] == b"\x89PNG\r\n\x1a\n": return struct.unpack(">II", head[16:24])
        if head[:2] == b"\xff\xd8":
            f.seek(2)
            while True:
                m = f.read(4)
                if len(m) < 4 or m[0] != 0xFF: return None
                seg = struct.unpack(">H", m[2:4])[0]
                if m[1] in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    h, w = struct.unpack(">HH", f.read(5)[1:5]); return w, h
                f.seek(seg - 2, 1)
    return None


def md5(path):
    with open(path, "rb") as f: return hashlib.md5(f.read()).hexdigest()


def name_seed(name):
    """A stable per-name seed, so re-running a film's generation script redraws the same image."""
    return int(hashlib.sha1(name.encode()).hexdigest()[:8], 16) % 2_000_000_000


def small_refs(refs, out_png):
    """Reference images cost as many tokens as their pixels: on a CPU, SD_REF_AREA (pixels, e.g. 110592 = 288x384)
    shrinks each one to about that area first (needs Pillow; without it the refs are passed as they are)."""
    area = int(os.environ.get("SD_REF_AREA", "0"))
    if not area or not refs: return list(refs)
    try:
        from PIL import Image
    except ImportError:
        return list(refs)
    out = []
    for i, r in enumerate(refs):
        im = Image.open(r).convert("RGB"); s = (area / (im.width * im.height)) ** .5
        if s >= 1: out.append(r); continue
        p = f"{out_png[:-4]}.ref{i}.png"
        im.resize((max(16, int(im.width * s) // 16 * 16), max(16, int(im.height * s) // 16 * 16)), Image.LANCZOS).save(p)
        out.append(p)
    return out


def gen(prompt, out_png, w, h, refs=(), seed=42, steps=4, timeout=None):
    shown = [os.path.basename(r) for r in refs]
    refs = small_refs(refs, out_png)
    cmd = [BIN, "--diffusion-model", os.path.join(M, MODEL["diffusion"]), "--llm", os.path.join(M, MODEL["llm"]),
           "--vae", os.path.join(M, MODEL["vae"]), "-p", prompt, "-W", str(w), "-H", str(h), "--steps", str(steps),
           "--cfg-scale", "1.0", "--sampling-method", "euler", "--seed", str(seed), "-o", out_png,
           "-t", os.environ.get("SD_THREADS", str(os.cpu_count()))]
    for r in refs: cmd += ["-r", r]
    cmd += EXTRA
    nice = int(os.environ.get("SD_NICE", "10"))
    t0 = time.time(); before = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout,
                           preexec_fn=(lambda: os.nice(nice)) if nice else None)
        rc, tail = p.returncode, (p.stdout + p.stderr)[-1500:]
        stages = stage_times(p.stdout + p.stderr)
    except subprocess.TimeoutExpired as e:
        stages = {}
        rc, tail = -9, f"timed out after {timeout} s\n" + ((e.stdout or b"")[-800:].decode(errors="ignore") if isinstance(e.stdout, bytes) else str(e.stdout or "")[-800:])
    sec = time.time() - t0; rss = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    for r in refs:
        if ".ref" in os.path.basename(r) and r.startswith(out_png[:-4]): os.remove(r)
    ok = rc == 0 and os.path.exists(out_png) and os.path.getsize(out_png) >= MIN_BYTES
    return {"ok": ok, "sec": round(sec, 1), "peak_rss_gb": round(max(rss, before) / 1e6, 2), "w": w, "h": h, "steps": steps,
            "seed": seed, "refs": shown, "stages": stages, "tail": "" if ok else tail}


def stage_times(log):
    """sd-cli's own timings ("... completed, taking 12.34s", "loading tensors completed, taking ..."): where the time goes."""
    import re
    out = {}
    for m in re.finditer(r"([A-Za-z_][\w /.-]{2,60}?)\s+(?:completed|done),?\s+(?:taking|in)\s+([\d.]+)\s*(ms|s)\b", log):
        k = m.group(1).strip().split("] ")[-1][-40:]; v = float(m.group(2)) / (1000 if m.group(3) == "ms" else 1)
        out[k] = round(out.get(k, 0) + v, 2)
    return out


def main():
    ap = Parser(description="FLUX.2 klein 4B on CPU via stable-diffusion.cpp (see the docstring).")
    ap.add_argument("prompt", nargs="?"); ap.add_argument("--check", action="store_true"); ap.add_argument("--job")
    ap.add_argument("--aspect"); ap.add_argument("-W", type=int); ap.add_argument("-H", type=int)
    ap.add_argument("--ref", action="append", default=[]); ap.add_argument("--edit", action="store_true")
    ap.add_argument("--out", default="."); ap.add_argument("--name", default="image")
    ap.add_argument("--seed", type=int, help="default: derived from --name (stable across re-runs)")
    ap.add_argument("--steps", type=int, default=4)
    ap.add_argument("--retries", type=int, default=1, help="extra attempts with the next seed after a failure")
    ap.add_argument("--timeout", type=int, default=0, help="seconds per attempt (0 = no limit); Lemo scripts pass 360, "
                    "which is raised to 1800 on CPU")
    ap.add_argument("--reasoning", help="accepted for gen_image.py compatibility; ignored")
    a = ap.parse_args()
    if a.check: return check()
    if check() != 0: return 4
    os.makedirs(a.out, exist_ok=True)
    if a.job:
        J = json.load(open(a.job)); rep = []; made = {}
        for t in J["tasks"]:
            refs = [made.get(r, r) for r in t.get("ref", [])]
            out = os.path.join(a.out, t["name"] + ".png")
            r = gen(J.get("prefix", "") + t["prompt"] + J.get("suffix", ""), out, t.get("w", 1024), t.get("h", 576), refs,
                    t.get("seed", 42), t.get("steps", J.get("steps", 4)))
            r["name"] = t["name"]; rep.append(r); print(json.dumps({k: v for k, v in r.items() if k != "tail"}))
            if r["ok"]: made[t["name"]] = out
            else: print(r["tail"][-600:], file=sys.stderr)
        json.dump(rep, open(os.path.join(a.out, "report.json"), "w"), indent=1)
        return 0 if all(r["ok"] for r in rep) else 2
    if not a.prompt: ap.error("a prompt is needed (or --check / --job)")

    refs = [os.path.abspath(x) for x in a.ref]
    for r in refs:
        if not os.path.isfile(r): print(f"reference not found: {r}", file=sys.stderr); return 4
    if a.edit and not refs: print("--edit needs the image to edit as the first --ref", file=sys.stderr); return 4
    want = parse_aspect(a.aspect) if a.aspect else None
    if a.W and a.H: w, h = a.W, a.H
    elif want: w, h = size_for(want)
    elif a.edit and (sz := image_size(refs[0])): w, h = size_for(sz[0] / sz[1])
    else: w, h = size_for(16 / 9)
    prompt = a.prompt
    if a.edit:   # FLUX.2 reference editing: image 1 is the picture to change, the rest are references for the change
        prompt = ("Edit image 1: change only what is described below and keep everything else in image 1 exactly as it is"
                  + (" (images 2 and later are references for the change)" if len(refs) > 1 else "") + ".\n" + prompt)
    timeout = a.timeout and max(a.timeout, 1800)   # gen_image.py's 360 s is sized for Codex, not a CPU
    seed0 = a.seed if a.seed is not None else name_seed(a.name)
    ref_sums = {md5(r) for r in refs}
    stamp = time.strftime('%Y%m%d-%H%M%S')
    target = os.path.abspath(os.path.join(a.out, f"{a.name}_{stamp}.png"))
    last = ""
    for attempt in range(a.retries + 1):
        r = gen(prompt, target, w, h, refs, seed0 + attempt, a.steps, timeout or None)
        if r["ok"] and md5(target) in ref_sums:
            os.remove(target); r["ok"] = False; r["tail"] = "the result is a copy of a reference"
        if r["ok"]:
            got = image_size(target)
            if want and got and abs(got[0] / got[1] / want - 1) > ASPECT_TOL:   # cannot happen with -W/-H, kept as a guard
                wrong = target.replace(".png", "_wrongaspect.png"); os.replace(target, wrong)
                print(f"aspect {got[0]}x{got[1]} is not {a.aspect}; kept as {wrong}", file=sys.stderr); return 3
            meta = {"backend": "stable-diffusion.cpp", "model": MODEL, "licences": LICENCES, "prompt": a.prompt,
                    "edit": a.edit, "refs": refs, "aspect": a.aspect, **{k: r[k] for k in ("w", "h", "steps", "seed", "sec",
                    "peak_rss_gb")}, "generated": time.strftime('%Y-%m-%dT%H:%M:%S%z')}
            with open(target[:-4] + ".json", "w") as f: json.dump(meta, f, ensure_ascii=False, indent=1)
            print(target); return 0
        last = r["tail"]
        print(f"attempt {attempt + 1} failed (seed {seed0 + attempt}): {last[-300:]}", file=sys.stderr)
    print(f"no image from stable-diffusion.cpp. End of its output:\n{last}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
