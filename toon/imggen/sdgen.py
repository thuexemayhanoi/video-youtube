#!/usr/bin/env python3
"""Image generation on CPU with stable-diffusion.cpp + FLUX.2 [klein] 4B (Apache-2.0), for the Toon Universe styles that
draw with an image generator (Manga Panels, Comic History Cartoon) and for Lemo-Opuscar styles marked ✦.

Two ways to call it:
  sdgen.py "<prompt>" [--aspect 16:9 | -W 1024 -H 576] [--ref img ...] [--out dir] [--name base] [--seed N] [--steps 4]
      Same interface as Lemo-Opuscar core/image/gen_image.py (prompt, --aspect, --ref, --out, --name; prints the saved path),
      so a style's scripts can switch generator by calling this file instead. --ref images condition the new image
      (character/prop consistency: "the same girl as in the reference ..."). --check: exit 0 if binary + models are present.
  sdgen.py --job job.json --out dir
      Runs a list of tasks {"name","prompt","w","h","seed","steps","ref":[names of earlier tasks or paths]} and writes
      report.json with seconds and peak RSS per image.
env: SDCPP_HOME (default ~/sdcpp; see setup_sdcpp.sh), SD_THREADS (default: all cores)
Exit codes as gen_image.py: 0 ok, 2 no image, 4 setup problem.
"""
import argparse, json, os, re, resource, subprocess, sys, time

H = os.environ.get("SDCPP_HOME", os.path.expanduser("~/sdcpp"))
BIN = os.path.join(H, "bin", "sd-cli"); M = os.path.join(H, "models")
MODEL = {"diffusion": "flux-2-klein-4b-Q4_0.gguf", "llm": "Qwen3-4B-Q4_K_M.gguf", "vae": "flux2-vae.safetensors"}


def check():
    miss = [p for p in [BIN] + [os.path.join(M, f) for f in MODEL.values()] if not os.path.exists(p)]
    if miss: print("✗ missing: " + ", ".join(miss) + " — run toon/imggen/setup_sdcpp.sh", file=sys.stderr); return 4
    print(f"✓ stable-diffusion.cpp + FLUX.2 klein 4B ready ({H})"); return 0


def size_for(aspect, area=1024 * 576):
    a = eval(aspect.replace(":", "/")) if aspect else 16 / 9
    w = (area * a) ** .5; h = w / a
    return int(round(w / 16) * 16), int(round(h / 16) * 16)


def gen(prompt, out_png, w, h, refs=(), seed=42, steps=4):
    cmd = [BIN, "--diffusion-model", os.path.join(M, MODEL["diffusion"]), "--llm", os.path.join(M, MODEL["llm"]),
           "--vae", os.path.join(M, MODEL["vae"]), "-p", prompt, "-W", str(w), "-H", str(h), "--steps", str(steps),
           "--cfg-scale", "1.0", "--sampling-method", "euler", "--seed", str(seed), "-o", out_png,
           "-t", os.environ.get("SD_THREADS", str(os.cpu_count()))]
    for r in refs: cmd += ["-r", r]
    t0 = time.time(); before = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    p = subprocess.run(cmd, capture_output=True, text=True)
    sec = time.time() - t0; rss = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    ok = p.returncode == 0 and os.path.exists(out_png) and os.path.getsize(out_png) > 8192
    return {"ok": ok, "sec": round(sec, 1), "peak_rss_gb": round(max(rss, before) / 1e6, 2), "w": w, "h": h, "steps": steps,
            "refs": [os.path.basename(r) for r in refs], "tail": "" if ok else (p.stdout + p.stderr)[-1500:]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt", nargs="?"); ap.add_argument("--check", action="store_true"); ap.add_argument("--job")
    ap.add_argument("--aspect"); ap.add_argument("-W", type=int); ap.add_argument("-H", type=int)
    ap.add_argument("--ref", action="append", default=[]); ap.add_argument("--edit", action="store_true")
    ap.add_argument("--out", default="."); ap.add_argument("--name", default="image")
    ap.add_argument("--seed", type=int, default=42); ap.add_argument("--steps", type=int, default=4)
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
    if not a.prompt: ap.error("prompt required")
    w, h = (a.W, a.H) if a.W and a.H else size_for(a.aspect)
    out = os.path.join(a.out, f"{a.name}_{time.strftime('%Y%m%d-%H%M%S')}.png")
    r = gen(a.prompt, out, w, h, [os.path.abspath(x) for x in a.ref], a.seed, a.steps)
    if not r["ok"]: print(r["tail"], file=sys.stderr); return 2
    print(out); return 0


if __name__ == "__main__":
    sys.exit(main())
