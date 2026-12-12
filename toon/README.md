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
- Proposed, not applied (owner decision): `pipeline/patches/lemo-x264-args.patch` lets Lemo `core/render/video.mjs` take the
  final x264 settings from `LEMO_X264_ARGS`, so the long-film builder can skip its second full encode. A/B on the 15 s clip:
  one encode SSIM 0.943 vs 0.922 for the crf 14 → crf 23 chain, 2 % smaller, and ~56 CPU-s less per 15 s (≈ 45 CPU-min per
  12-min film). The builder and the live queue are outside this branch, so it is not switched on here.

## Credits / licences
- `engine/scifi/toon.js` and adapted drawing helpers: from Lemo-Opuscar (https://github.com/lemomo-ai/lemo-opuscar), MIT licence.
  Lemo-Opuscar docs (CC BY-NC) are not copied into this repo.
- Fonts in `engine/*/fonts/`: Baloo 2, Titan One, VT323 — SIL Open Font License 1.1 (Google Fonts).
- Voices: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT). Music cues: generated with ACE-Step 1.5 (Apache-2.0), original.
- Stories, characters and dialogue: original works written for this channel. All historical stories are fiction.
