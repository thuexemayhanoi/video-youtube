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

## Credits / licences
- `engine/scifi/toon.js` and adapted drawing helpers: from Lemo-Opuscar (https://github.com/lemomo-ai/lemo-opuscar), MIT licence.
  Lemo-Opuscar docs (CC BY-NC) are not copied into this repo.
- Fonts in `engine/*/fonts/`: Baloo 2, Titan One, VT323 — SIL Open Font License 1.1 (Google Fonts).
- Voices: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT). Music cues: generated with ACE-Step 1.5 (Apache-2.0), original.
- Stories, characters and dialogue: original works written for this channel. All historical stories are fiction.
