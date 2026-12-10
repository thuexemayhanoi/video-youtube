"""Write a status record for one episode to branch toon-status (CI only). Records contain numbers, never screenplay text.
usage: python toon/pipeline/ci_status.py <ID> <state> [--log build.log]"""
import datetime, json, os, re, subprocess, sys, tempfile

eid, state = sys.argv[1], sys.argv[2]
log = sys.argv[sys.argv.index("--log") + 1] if "--log" in sys.argv else None
work = os.environ.get("TOON_WORK", ""); epi = os.environ.get("TOON_EPISODES", "")
def load(p):
    try: return json.load(open(p))
    except Exception: return None
w = load(os.path.join(epi, eid, "writer.json")) or {}
rec = {"id": eid, "state": state, "run": os.environ.get("GITHUB_RUN_ID"), "at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
       "writer": {k: w.get(k) for k in ("model", "calls", "errors", "stats")} if w else None,
       "timeline_dur": (open(os.path.join(work, eid, "timeline_dur")).read().strip() if os.path.exists(os.path.join(work, eid, "timeline_dur")) else None),
       "qa": load(os.path.join(work, eid, "out", "qa.json")), "bench": load(os.path.join(work, eid, "out", "bench.json")),
       "mix": load(os.path.join(work, eid, "mix_report.json"))}
if log and os.path.exists(log):  # only our own step markers + errors (no dialogue is ever printed by the pipeline)
    lines = [l.rstrip() for l in open(log, errors="replace") if re.match(r"^\[\d\d:\d\d:\d\d\]|^(voices|timeline):|Error|error|Traceback|exit|Killed", l)]
    rec["log"] = lines[-60:]
d = tempfile.mkdtemp(); repo = os.environ.get("GITHUB_SERVER_URL", "https://github.com") + "/" + os.environ["GITHUB_REPOSITORY"]
tok = os.environ["GH_TOKEN"]
url = repo.replace("https://", f"https://x-access-token:{tok}@") + ".git"
sh = lambda *a: subprocess.run(a, cwd=d, check=False, capture_output=True, text=True)
for attempt in range(6):
    sh("git", "init", "-q"); sh("git", "config", "user.name", "toon-bot"); sh("git", "config", "user.email", "toon-bot@users.noreply.github.com")
    r = sh("git", "fetch", "-q", "--depth", "1", url, "toon-status")
    if r.returncode == 0: sh("git", "checkout", "-q", "-B", "toon-status", "FETCH_HEAD")
    else: sh("git", "checkout", "-q", "--orphan", "toon-status")
    os.makedirs(os.path.join(d, "status"), exist_ok=True)
    json.dump(rec, open(os.path.join(d, "status", f"{eid}.json"), "w"), indent=1)
    sh("git", "add", "status"); sh("git", "commit", "-qm", f"status {eid}: {state}")
    if sh("git", "push", "-q", url, "HEAD:toon-status").returncode == 0: print(f"status {eid}: {state}"); break
    subprocess.run(["sleep", str(3 + attempt * 4)])
