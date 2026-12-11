# Shorts on GitHub Actions (parallel, free runners)

Workflow: `.github/workflows/shorts.yml` — up to 10 free `ubuntu-24.04` runners, one Short (1080x1920, 40–55 s) per runner,
same `toon/pipeline/shorts.sh` encoder settings and 7 QA gates as a local run.

## One-time setup (owner)
Repository secret **`TOON_RUN_KEY`** (Settings → Secrets and variables → Actions). Its value lives only in the owner's
session at `/root/toon/keys/toon-run.key` (mode 600, outside the repo). Rotate: delete that file, rebuild the keyring, update the secret.

## Per batch (owner session)
1. `python3 toon/pipeline/shorts_ci.py keyring <batch> <ID>...` → writes `toon/shorts-queue/<batch>.keyring.enc`
   (per episode: the one-time AES password of its encrypted bundle `toon-<ID>`, metadata.json, hook.json with `audio_s: 0`)
   and prints the queue JSON.
2. Commit the keyring, then commit the printed JSON as `toon/shorts-queue/<batch>.json` → the push to `main` starts the run.
3. `python3 toon/pipeline/shorts_ci.py fetch <ID>...` → waits for release `shorts-<ID>`, verifies sha256, decrypts with the
   owner key into `/root/toon/shorts/out/<ID>` (a Short already finished locally is never overwritten).
4. Drive copy (≤ 6.6 MiB, 2-pass x264) + SEO pack + `captions.en.srt` → folder WONDER TOON – 30 SHORTS.

## Security
- Trigger: push to `main` of this repository only; no `pull_request*` / `workflow_run`, so forks and untrusted PRs never see the secret.
- Permissions: `contents: write` only (to publish the encrypted result release).
- Inputs and all intermediate files live outside the checkout and are wiped; caches are restore-only (public tools);
  no artifacts; logs show only timestamps, timing and QA numbers.
- Output leaves the runner only as AES-256 encrypted to `toon/keys/toon-pub.pem`; the owner private key never leaves the owner session.
- Already rendered IDs (release `shorts-<ID>` exists) are skipped; IDs given to Actions are listed in the local
  `claimed_actions.txt` so the local queue skips them.
