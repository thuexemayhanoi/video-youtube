"""Owner-side driver for .github/workflows/toon-art.yml: draws one film's art on parallel runners, wave by wave.

  python art_drive.py <ID> <workdir with screenplay.json>  [--max-workers 20]

Wave = every missing image whose references already exist (character bodies, sets, inserts first; busts and the cover,
which reference the bodies, next). For each wave: plan the missing images (art.py plan), spread them over up to 20
workers (balanced by expected minutes), push toon/artq/<ID>-<wave>-<time>.json, send each worker its tasks + reference
drawings through the sealed inbox, then open the sealed results into <workdir>/art/gen. Stops when nothing is missing or
a wave makes no progress twice. Needs the owner's private key (TOON_PRIV) and `gh` with release write access.
"""
import argparse, json, os, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE)); PY = sys.executable
SEALED = os.path.join(HERE, "sealed.py")
MIN = lambda t: 28 if t.get("ref") else 18


def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)


def run(*a, **k): return subprocess.run(a, check=True, **k)


def plan(sp, wd):
    run(PY, os.path.join(HERE, "art.py"), "plan", sp, wd, stdout=subprocess.DEVNULL)
    return json.load(open(os.path.join(wd, "art", "job.json")))


def push_queue(name, workers):
    f = os.path.join(REPO, "toon", "artq", f"{name}.json"); os.makedirs(os.path.dirname(f), exist_ok=True)
    json.dump({"workers": workers}, open(f, "w"))
    run("git", "-C", REPO, "add", f)
    run("git", "-C", REPO, "commit", "-q", "-m", f"art queue {name} ({workers} workers)\n\n"
        "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_013UkT9wCo7HtFMzW9JuHZLz")
    for i in range(4):
        if subprocess.run(["git", "-C", REPO, "push", "-q", "origin", "main"]).returncode == 0: return
        subprocess.run(["git", "-C", REPO, "pull", "-q", "--rebase", "origin", "main"]); time.sleep(5 * (i + 1))
    raise SystemExit("push failed")


def wave(ID, sp, wd, n, max_workers):
    J = plan(sp, wd); gen = os.path.join(wd, "art", "gen"); names = {t["name"] for t in J["tasks"]}
    ready = [t for t in J["tasks"] if not any(r in names for r in t.get("ref", []))]
    if not J["tasks"]: return 0, 0
    if not ready: raise SystemExit("no task is ready (missing reference outside the plan)")
    W = min(max_workers, len(ready)); bins = [[] for _ in range(W)]; load = [0] * W
    for t in sorted(ready, key=MIN, reverse=True):
        i = load.index(min(load)); bins[i].append(t); load[i] += MIN(t)
    name = f"{ID}-{n}-{time.strftime('%H%M%S')}"; tag = f"art-{name}"; stage = os.path.join(wd, "art", "send", name)
    for i, b in enumerate(bins):
        d = os.path.join(stage, f"w{i}"); os.makedirs(os.path.join(d, "refs"), exist_ok=True)
        for t in b:
            nr = []
            for r in t.get("ref", []):
                shutil.copy(r, os.path.join(d, "refs", os.path.basename(r))); nr.append("in/refs/" + os.path.basename(r))
            if nr: t["ref"] = nr
        json.dump({"steps": J.get("steps", 4), "tasks": b}, open(os.path.join(d, "job.json"), "w"), indent=1)
    log(f"wave {n}: {len(ready)} of {len(J['tasks'])} missing images on {W} workers (longest ~{max(load)} min) → {tag}")
    push_queue(name, W)

    def one(i):
        d = os.path.join(stage, f"w{i}")
        run(PY, SEALED, "send", tag, f"w{i}", "job.json", "refs", "--wait", "14400", cwd=d, stdout=subprocess.DEVNULL)
        log(f"  w{i}: tasks sent")
        o = os.path.join(stage, f"o{i}")
        run(PY, SEALED, "open", tag, f"w{i}", o, "--wait", str(4 * 3600), stdout=subprocess.DEVNULL)
        got = 0
        for f in os.listdir(os.path.join(o, "out")):
            if f.endswith(".png") and ".ref" not in f: shutil.move(os.path.join(o, "out", f), os.path.join(gen, f)); got += 1
        log(f"  w{i}: {got}/{len(bins[i])} images back"); return got

    with ThreadPoolExecutor(W) as ex: got = sum(ex.map(one, range(W)))
    subprocess.run(["gh", "release", "delete", tag, "-y", "--cleanup-tag"], cwd=REPO, capture_output=True)
    shutil.rmtree(stage, ignore_errors=True)
    return len(J["tasks"]), got


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("ID"); ap.add_argument("wd"); ap.add_argument("--max-workers", type=int, default=20)
    a = ap.parse_args(); sp = os.path.join(a.wd, "screenplay.json"); os.makedirs(os.path.join(a.wd, "art", "gen"), exist_ok=True)
    stall = 0
    for n in range(1, 8):
        missing, got = wave(a.ID, sp, a.wd, n, a.max_workers)
        if not missing: log("art complete"); return 0
        stall = stall + 1 if got == 0 else 0
        if stall >= 2: log("two waves without progress; stopping"); return 2
    return 2


if __name__ == "__main__":
    sys.exit(main())
