# Toon Universe — 60 original animated films (code-made)

Pipeline: `episodes/<ID>/screenplay.json` → `pipeline/voices.py` (Kokoro TTS, offline) → `pipeline/timeline.py`
(measured timing, shots, blocking) → `engine/<style>/` page rendered by Lemo-Opuscar `core/render/video.mjs` →
`pipeline/mix.py` (dialogue + ducked music cues + procedural SFX) → `mux.sh` (−14 LUFS) → `pipeline/post.py`
(SRT, chapters, YouTube metadata, 11 QA gates). One command: `sh toon/pipeline/make_episode.sh <ID>`.

Scale-out: commit screenplays, then push `toon/queue/<batch>.json` = `{"ids": [...]}`; `.github/workflows/toon.yml`
renders each ID on a free runner and publishes release `toon-<ID>`; status lands on branch `toon-status`.

- `matrix.json` — the 60-topic Master Matrix (IDs, styles, SEO fields). IDs are never changed; styles change only by owner decision and keep a trace
  (2026-12-11: CH-01..10 → Mid-century Cartoon, MG-01..10 → 80s Cel Anime; fields `Restyled from` / `Phong cách gốc`).
- `pipeline/restyle.py` — moves a finished screenplay onto the code-animated engine (cast looks → rig parameters, set
  descriptions → engine sets, props → drawable props) without changing a word of dialogue; `engine/scifi/sets3.js` holds the
  storybook-kingdom and school/town sets, `rig.js` the hats, beards, armour, robes, animals it needs.
- `drive.json` — Google Drive folder IDs ("TOON UNIVERSE – 60 FILMS" + 6 style folders).
- `CHECKPOINT.md` — per-episode status (Drive-verified = DONE).

## Encodes (V2, branch `v2-upgrade`)

Video generations of one episode today: Lemo render (`video.mjs`, crf 14 intermediate) → `mux.sh` (grain, BT.709, final
quality) → `hook.py` (hook + whole film encoded again, size-capped). `loudfix.sh` touches audio only; `fitsize.sh` re-encodes
only when the hook step failed and the file is too big.
- `pipeline/hook.py` (V2): only the 2.5 s hook is encoded, with the film's own x264 settings read from the film
  (`pipeline/streamjoin.py`), and joined to the untouched film picture with the concat demuxer (`-c copy`); the audio is
  rebuilt as before (hook + film, true-peak limiter, AAC 256k). Falls back to the old full re-encode when the headers cannot
  be matched, the frame count is off, or the file would be over 380 MiB (grainy styles; the cap needs an encode);
  `HOOK_REENCODE=1` forces the old path. `hook.json` records `join`.
  Measured, 15 s film: old 56.9 s wall / 117.8 CPU-s and the film picture re-encoded (PSNR 50.3 dB vs before); V2 46.7 s /
  85.5 CPU-s, film picture bit-identical (frame md5), A/V offset 0.5 ms in both, −14.6 LUFS / −1.9 dBTP in both, hook QA PASS
  in both. The saving grows with length (~0.07 CPU-s per film frame: ≈ 25 CPU-min for a 12-min film, linear estimate).
- Applied (owner decision 2026-12-13): `pipeline/patches/lemo-x264-args.patch` lets Lemo `core/render/video.mjs` take the
  final x264 settings from `LEMO_X264_ARGS` (+4/−1 lines). Unset, Lemo is unchanged: a 2 s render with the original and the
  patched `video.mjs` gave byte-identical MP4s. First A/B on the 15 s clip: one encode SSIM 0.943 vs 0.922 for the
  crf 14 → crf 23 chain, 2 % smaller, ~56 CPU-s less per 15 s.
  - Local long films: the patch is applied to the local Lemo checkout with `git apply`; the private long-film builder
    (kept outside the repo) passes its delivery x264 settings as `LEMO_X264_ARGS`, with the colour conversion
    `scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv` (Lemo frames are full-range JPEG), and at the
    mix step copies the video stream and only muxes the audio. A render that is not tagged BT.709 (unpatched Lemo) still
    gets the old re-encode. `LF_ONE_ENCODE=0` restores the old two-encode path.
  - Measured on TQ-L01 (7:31, 13,531 frames, same machine, `nice -n 19`, 4 workers, scratch output): render 839 s vs 879 s,
    mix 103 s vs 434 s, render + mix **943 s vs 1313 s (−28 %)**; video 1.20 vs 1.26 Mbit/s. Picture against the delivered
    file: SSIM 0.9949 / PSNR 46.9 dB (per-frame min 0.9865); the old path on the same day gives 0.9960 / 49.2 dB (the
    delivered file was made at crf 20 by an earlier builder, today's builder uses crf 23). New picture + delivered sound:
    film QA PASS on every check (451.0 s, −14.0 LUFS, −1.3 dBTP). Visual QA reports the held title/end cards as "frozen", as it
    does for the delivered file (3 runs vs 15+), so it is not a regression.
  - Actions (branch `lf-queue`): `longfilms.yml` applies the patch after cloning Lemo (idempotent: "applied" / "already
    applied", fails if it does not fit the pinned Lemo). The updated builder travels only inside the encrypted bundle
    `longfilms-queue/lf-02.bundle.enc` (same AES packing and key as `lf-01`); a queue file picks it with
    `"bundle": "lf-02.bundle.enc"`, and `lf-01` still renders the old way. The push carried no queue file and started no run.
  - Rollback: `git -C <lemo> apply -R pipeline/patches/lemo-x264-args.patch` (or `git checkout core/render/video.mjs`),
    `LF_ONE_ENCODE=0`, or the `lf-01` bundle.

## Credits / licences
- `engine/scifi/toon.js` and adapted drawing helpers: from Lemo-Opuscar (https://github.com/lemomo-ai/lemo-opuscar), MIT licence.
  Lemo-Opuscar docs (CC BY-NC) are not copied into this repo.
- Fonts in `engine/*/fonts/`: Baloo 2, Titan One, VT323 — SIL Open Font License 1.1 (Google Fonts).
- Voices: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT). Music cues: generated with ACE-Step 1.5 (Apache-2.0), original.
- Stories, characters and dialogue: original works written for this channel. All historical stories are fiction.
