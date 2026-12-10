"""Sealed inbox: hand private files to one GitHub Actions job without a shared secret.

The repository is public, so artifacts, caches and logs are not private, and a runner cannot read the owner's bundles
(their key is wrapped with toon/keys/toon-pub.pem; only the owner's session holds the private key). Instead:

  runner   python sealed.py recv <release-tag> <name> <outdir> [--timeout 14400]
           makes a throw-away RSA-3072 key pair in memory/tmp, uploads only the PUBLIC key as asset <name>.pub, waits for
           <name>.bundle.enc + <name>.key.enc, decrypts them with its private key and unpacks into <outdir>.
           The private key never leaves the runner and dies with it.
  owner    python sealed.py send <release-tag> <name> <path>... [--wait 3600]
           waits for <name>.pub, packs the paths (tar), encrypts with a fresh AES-256 key, wraps that key with the runner's
           public key and uploads both assets.
  runner   python sealed.py seal <release-tag> <name> <path>...
           packs results and encrypts them to the owner key (toon/keys/toon-pub.pem) → assets <name>.out.enc / .out.key.enc.
  owner    python sealed.py open <release-tag> <name> <outdir> [--wait 14400]
           waits for <name>.out.*, decrypts with the owner's private key (TOON_PRIV, default /root/toon/keys/toon-priv.pem).

Only accounts with write access can add release assets, so nobody else can plant a public key or a payload. The tag is
created by the workflow's first job; asset names are plain ([A-Za-z0-9_.-]).
Crypto is the same as the film bundles: openssl aes-256-cbc -pbkdf2 -iter 200000, key wrapped with RSA-OAEP.
"""
import argparse, os, re, secrets, shutil, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE))
OWNER_PUB = os.path.join(REPO, "toon", "keys", "toon-pub.pem")
PRIV = os.environ.get("TOON_PRIV", "/root/toon/keys/toon-priv.pem")


def sh(*a, inp=None, check=True):
    r = subprocess.run(a, input=inp, capture_output=True)
    if check and r.returncode: raise SystemExit(f"{a[0]} {a[1] if len(a) > 1 else ''} failed: {r.stderr.decode()[-400:]}")
    return r


def assets(tag):
    r = sh("gh", "release", "view", tag, "--json", "assets", "--jq", ".assets[].name", check=False)
    return set(r.stdout.decode().split()) if r.returncode == 0 else set()


def wait_for(tag, names, timeout, every=20):
    t0 = time.time()
    while True:
        have = assets(tag)
        if all(n in have for n in names): return
        if time.time() - t0 > timeout: raise SystemExit(f"timeout waiting for {names} on {tag}")
        time.sleep(every)


def upload(tag, *files):
    for _ in range(6):
        if sh("gh", "release", "upload", tag, *files, "--clobber", check=False).returncode == 0: return
        time.sleep(10)
    raise SystemExit(f"upload to {tag} failed")


def download(tag, d, *names):
    for _ in range(6):
        if sh("gh", "release", "download", tag, "-D", d, "--clobber", *sum((["-p", n] for n in names), []), check=False).returncode == 0: return
        time.sleep(10)
    raise SystemExit(f"download from {tag} failed")


def pack_encrypt(paths, pub, out_enc, out_key):
    d = os.path.dirname(out_enc); k = secrets.token_hex(32); pw, tf = os.path.join(d, ".pw"), os.path.join(d, ".tar")
    with open(os.open(pw, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f: f.write(k)
    sh("tar", "-cf", tf, *paths)
    sh("openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-salt", "-pass", f"file:{pw}", "-in", tf, "-out", out_enc)
    sh("openssl", "pkeyutl", "-encrypt", "-pubin", "-inkey", pub, "-pkeyopt", "rsa_padding_mode:oaep", "-in", pw, "-out", out_key)
    os.remove(pw); os.remove(tf)


def decrypt_unpack(enc, keyenc, priv, outdir):
    d = os.path.dirname(enc); pw, tf = os.path.join(d, ".pw"), os.path.join(d, ".tar")
    with open(os.open(pw, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "wb") as f:
        f.write(sh("openssl", "pkeyutl", "-decrypt", "-inkey", priv, "-pkeyopt", "rsa_padding_mode:oaep", "-in", keyenc).stdout)
    sh("openssl", "enc", "-d", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-pass", f"file:{pw}", "-in", enc, "-out", tf)
    os.makedirs(outdir, exist_ok=True); sh("tar", "-xf", tf, "-C", outdir); os.remove(pw); os.remove(tf)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["recv", "send", "seal", "open"]); ap.add_argument("tag"); ap.add_argument("name")
    ap.add_argument("rest", nargs="*"); ap.add_argument("--timeout", type=float, default=14400); ap.add_argument("--wait", type=float, default=3600)
    a = ap.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", a.name): raise SystemExit("bad name")
    tmp = tempfile.mkdtemp(prefix="sealed-"); os.chmod(tmp, 0o700)
    try:
        n = a.name
        if a.cmd == "recv":
            priv, pub = os.path.join(tmp, "k.pem"), os.path.join(tmp, f"{n}.pub")
            sh("openssl", "genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:3072", "-out", priv)
            sh("openssl", "pkey", "-in", priv, "-pubout", "-out", pub)
            upload(a.tag, pub); print(f"sealed: waiting for {n} on {a.tag}", flush=True)
            wait_for(a.tag, [f"{n}.bundle.enc", f"{n}.key.enc"], a.timeout)
            download(a.tag, tmp, f"{n}.bundle.enc", f"{n}.key.enc")
            decrypt_unpack(os.path.join(tmp, f"{n}.bundle.enc"), os.path.join(tmp, f"{n}.key.enc"), priv, a.rest[0])
            sh("gh", "release", "delete-asset", a.tag, f"{n}.bundle.enc", "-y", check=False)   # one-shot: payload is not kept
            print(f"sealed: {n} unpacked into {a.rest[0]}")
        elif a.cmd == "send":
            wait_for(a.tag, [f"{n}.pub"], a.wait, every=10)
            download(a.tag, tmp, f"{n}.pub")
            pack_encrypt(a.rest, os.path.join(tmp, f"{n}.pub"), os.path.join(tmp, f"{n}.bundle.enc"), os.path.join(tmp, f"{n}.key.enc"))
            upload(a.tag, os.path.join(tmp, f"{n}.bundle.enc"), os.path.join(tmp, f"{n}.key.enc")); print(f"sealed: sent {n}")
        elif a.cmd == "seal":
            pack_encrypt(a.rest, OWNER_PUB, os.path.join(tmp, f"{n}.out.enc"), os.path.join(tmp, f"{n}.out.key.enc"))
            upload(a.tag, os.path.join(tmp, f"{n}.out.enc"), os.path.join(tmp, f"{n}.out.key.enc")); print(f"sealed: {n} results sealed")
        else:
            wait_for(a.tag, [f"{n}.out.enc", f"{n}.out.key.enc"], a.wait, every=30)
            download(a.tag, tmp, f"{n}.out.enc", f"{n}.out.key.enc")
            decrypt_unpack(os.path.join(tmp, f"{n}.out.enc"), os.path.join(tmp, f"{n}.out.key.enc"), PRIV, a.rest[0]); print(f"sealed: opened {n}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
