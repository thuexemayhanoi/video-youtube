#!/usr/bin/env python3
"""Owner side of .github/workflows/shorts.yml (parallel Shorts on GitHub Actions).

  shorts_ci.py keyring <batch> <ID>...   builds toon/shorts-queue/<batch>.keyring.enc and prints the queue JSON to commit
  shorts_ci.py fetch [--wait S] <ID>...  downloads release shorts-<ID>, verifies sha256, decrypts with the owner key into
                                         $SHORTS/out/<ID> (never overwrites a finished local Short)

Keyring = tar of <ID>/pass (the one-time AES password of the existing encrypted episode bundle toon-<ID>, unwrapped here
with the owner key), <ID>/metadata.json and <ID>/hook.json (with audio_s = 0: the bundle's final.mp4 has no 2.5 s hook),
encrypted with openssl aes-256-cbc -pbkdf2 -iter 200000 under TOON_RUN_KEY. TOON_RUN_KEY lives in $TOON_RUN_KEY_FILE
(default /root/toon/keys/toon-run.key, outside the repository, mode 600) and in the repository secret of the same name.
Only the REST API is used (works where GraphQL is unavailable).
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE))
PRIV = os.environ.get("TOON_PRIV", "/root/toon/keys/toon-priv.pem")
RUNKEY = os.environ.get("TOON_RUN_KEY_FILE", "/root/toon/keys/toon-run.key")
DELIVER = os.environ.get("DELIVER", "/root/toon/deliver"); SHORTS = os.environ.get("SHORTS", "/root/toon/shorts")
GH = "thuexemayhanoi/video-youtube"


def sh(*a, check=True, **k):
    r = subprocess.run(a, capture_output=True, **k)
    if check and r.returncode: raise SystemExit(f"{a[0]} failed: {r.stderr.decode()[-300:]}")
    return r


def release(tag):
    r = sh("gh", "api", f"repos/{GH}/releases/tags/{tag}", check=False)
    return json.loads(r.stdout) if r.returncode == 0 else None


def asset(tag, name, dest):
    R = release(tag); a = next((a for a in (R or {}).get("assets", []) if a["name"] == name), None)
    if not a: raise SystemExit(f"{tag}: no asset {name}")
    for _ in range(5):
        r = sh("gh", "api", "-H", "Accept: application/octet-stream", f"repos/{GH}/releases/assets/{a['id']}", check=False)
        if r.returncode == 0 and len(r.stdout) == a["size"]: open(dest, "wb").write(r.stdout); return
        time.sleep(10)
    raise SystemExit(f"{tag}: download of {name} failed")


def keyring(batch, ids):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", batch): raise SystemExit("bad batch name")
    if not os.path.exists(RUNKEY):
        fd = os.open(RUNKEY, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        os.write(fd, sh("openssl", "rand", "-hex", "32").stdout.strip()); os.close(fd)
    t = tempfile.mkdtemp(prefix="kr-"); os.chmod(t, 0o700)
    try:
        for i in ids:
            d = os.path.join(t, i); os.makedirs(d)
            asset(f"toon-{i}", f"{i}.key.enc", os.path.join(t, "k.enc"))
            pw = sh("openssl", "pkeyutl", "-decrypt", "-inkey", PRIV, "-pkeyopt", "rsa_padding_mode:oaep", "-in", os.path.join(t, "k.enc")).stdout
            with open(os.open(os.path.join(d, "pass"), os.O_WRONLY | os.O_CREAT, 0o600), "wb") as f: f.write(pw)
            shutil.copy(os.path.join(DELIVER, i, "metadata.json"), d)
            H = json.load(open(os.path.join(DELIVER, i, "hook.json"))); H["audio_s"] = 0.0
            json.dump(H, open(os.path.join(d, "hook.json"), "w"))
        os.remove(os.path.join(t, "k.enc"))
        qd = os.path.join(REPO, "toon", "shorts-queue"); os.makedirs(qd, exist_ok=True)
        tar = sh("tar", "-cf", "-", "-C", t, *ids).stdout
        sh("openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-salt", "-pass", f"file:{RUNKEY}",
           "-out", os.path.join(qd, f"{batch}.keyring.enc"), input=tar)
    finally:
        shutil.rmtree(t, ignore_errors=True)
    print(json.dumps({"ids": ids, "keyring": f"{batch}.keyring.enc"}))


def fetch(ids, wait):
    pend, t0 = list(ids), time.time()
    while pend:
        for i in list(pend):
            out = os.path.join(SHORTS, "out", i)
            if os.path.exists(os.path.join(out, "qa.json")) and '"PASS"' in open(os.path.join(out, "qa.json")).read():
                print(f"{i}: already finished locally, not overwritten", flush=True); pend.remove(i); continue
            R = release(f"shorts-{i}")
            if not R or len(R["assets"]) < 3: continue
            t = tempfile.mkdtemp(prefix="sf-"); os.chmod(t, 0o700)
            try:
                for n in (f"{i}.out.enc", f"{i}.out.key.enc", f"{i}.out.sha256"): asset(f"shorts-{i}", n, os.path.join(t, n))
                sh("sha256sum", "-c", "--quiet", f"{i}.out.sha256", cwd=t)
                pw = os.path.join(t, ".pw")
                with open(os.open(pw, os.O_WRONLY | os.O_CREAT, 0o600), "wb") as f:
                    f.write(sh("openssl", "pkeyutl", "-decrypt", "-inkey", PRIV, "-pkeyopt", "rsa_padding_mode:oaep", "-in", os.path.join(t, f"{i}.out.key.enc")).stdout)
                tar = sh("openssl", "enc", "-d", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-pass", f"file:{pw}", "-in", os.path.join(t, f"{i}.out.enc")).stdout
                os.makedirs(os.path.join(t, "x")); sh("tar", "-xf", "-", "-C", os.path.join(t, "x"), input=tar)
                if os.path.exists(out): shutil.rmtree(out)
                shutil.move(os.path.join(t, "x", i), out)
                qa = json.load(open(os.path.join(out, "qa.json")))
                print(f"FETCHED {i} {qa['status']} " + " · ".join(g["evidence"] for g in qa["gates"]), flush=True); pend.remove(i)
            finally:
                shutil.rmtree(t, ignore_errors=True)
        if pend:
            if time.time() - t0 > wait: print(f"TIMEOUT pending {' '.join(pend)}", flush=True); return 1
            time.sleep(60)
    print("FETCH_DONE", flush=True); return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["keyring", "fetch"]); ap.add_argument("args", nargs="+")
    ap.add_argument("--wait", type=float, default=7200); a = ap.parse_args()
    if a.cmd == "keyring": keyring(a.args[0], a.args[1:])
    else: sys.exit(fetch(a.args, a.wait))
