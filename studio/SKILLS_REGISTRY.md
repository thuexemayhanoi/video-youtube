# Studio skills & tools registry

Last verified: 2026-12-11 (round 2 below). Single source for "what is installed, why, and is it allowed". Every row was
cloned at the pinned commit into an isolated scratch dir, read (README / SKILL.md / LICENSE / install code)
and scanned for code, network calls, install hooks and paid-API dependencies before any decision.

Status: **PASS** installed and tested · **EXISTING** already in the stack, re-verified · **SKIP** not
installed (duplicate, paid-first or off-target) · **BLOCKED** cannot be used · **CHỜ DUYỆT** needs owner OK.

## Installed (new this round)

| Skill | Source @ commit | Licence | Install | Test (30–60 s sample) | Status |
|---|---|---|---|---|---|
| cinematic-director 2.1.0 | wuwangzhang1216/DirectorSKILL @ c65ae0d14457 | MIT | vendored `studio/skills/` → `~/.claude/skills` | Pilot director pass on Cine3D *claymation*: lint 2 WARN → 0, repair verified on rendered still (shot 7 fov 34→40) | PASS |
| creator-pipeline-supervisor | ilkaydemiralay/vision_art_creator @ 9b93d2435b36 | MIT | vendored | `media_registry.py` read-only review; used as checklist for STUDIO pipeline | PASS |
| creator-character-designer | vision_art_creator @ 9b93d2435b36 | MIT | vendored | character sheet fields mapped to `studio/continuity/<series>.json` registry | PASS |
| creator-final-cut-editor | vision_art_creator @ 9b93d2435b36 | MIT | vendored (`contact_sheet.py`) | superseded by `studio/qa/film_qa.py` contact sheet | PASS |
| video-qa | iamaanahmad/agents-video-editing-skills @ 46b6dc3e4f8a | MIT | vendored (`probe.py`) | Remotion clip: caught `yuvj420p` + no audio in 1 s | PASS |
| remotion-best-practices / -render / -captions | remotion-dev/skills @ 95b307d6c8b2 | **no licence file** → not vendored, fetched by `install_skills.sh` | local only | 30 s 1080p comic-history render | PASS (CHỜ DUYỆT licence) |

`studio/install_skills.sh` installs all of the above; it **never overwrites** an existing skill dir
(re-run → `added=0 skipped=8`).

## New in-house tools (scripted, 0 tokens per run)

| Tool | Job | Test | Status |
|---|---|---|---|
| `studio/qa/film_qa.py` | one-pass QA: probe, loudness/TP/LRA, black/freeze/silence, contact sheet → JSON + MD, exit 0/2/1 | RH-07 (12:02): 206 s under full load, flagged a 0.7 s dark title card (now WARN, eyeball) | PASS |
| `studio/tools/director_lint.py` | continuity bible + director rules (coverage, shot length, jump cut, 180° axis incl. travel line, speaker in frame, VO overlap, voice consistency, cross-film character drift) | 5 Cine3D films < 1 s each; all flags confirmed on rendered stills | PASS |
| `studio/samples/manim/sky_blue.py` | science explainer sample | see benchmarks | PASS |

## Round 2 (2026-12-11): CPU 3D upgrade tools + 16 skill repos

Vendored files are **not installed as skills** (no always-loaded descriptions, 0 tokens until used). Each one is loaded
for a single step through `studio/CATALOG.md`; licences and upstream commits are in `studio/vendor/SOURCES.md`.

### 3D upgrade tools (installed outside the repo by `cine3d/blender/install_upgrade.sh`)
| Tool | Source @ pin | Licence | Test | Status |
|---|---|---|---|---|
| Blender as Python module | pypi bpy 5.3.1 | GPL (tool) | headless Cycles CPU; 1080p 8 spp + OIDN FAST ≈ 19–35 s/frame | PASS |
| MPFB2 (MakeHuman for Blender) | makehumancommunity/mpfb2 @ 3dd4b202 (2.0.18) | code GPL-3.0, output yours; system assets CC0 | adult character in 6.7 s: 163-bone rig, 37 visemes + 52 ARKit face keys | PASS |
| extra-targets (visemes, face units) | makehumancommunity/extra-targets @ 7eaba345 | CC0 | loaded into MPFB user data | PASS |
| Rhubarb Lip Sync | DanielSWolf/rhubarb-lip-sync v1.14.0 | MIT | vi phonetic ~1 s/line; en pocketSphinx 9 s | PASS (now fallback) |
| Poly Haven | api.polyhaven.com (`fetch_polyhaven.py`, MD5) | CC0 | 23 assets for one set | PASS |
| espeak-ng | Ubuntu apt 1.51 | GPL-3.0 (tool) | Vietnamese IPA for lipsync.py | PASS |
| earshot | Leonxlnx/earshot @ 7a7f7c5c, pip in `~/.cine3d/earshot-venv` | MIT; sounds free for commercial use | 5 film SFX in 17 s, seamless 20 s city loop, CPU, no network | PASS |

### 16 repos vetted (cloned at commit, LICENSE/README/SKILL.md read, code scanned, nothing run)
| Repo @ commit | Licence | Finding | Decision |
|---|---|---|---|
| studioigor/3d-animator-skill @ 16919e10 | MIT | `lipsync.py`: audio + script → 60 fps ARKit curves, coarticulation, jaw from loudness, p/b/m seals, 23 emotion presets, own QA | **PASS, vendored**: 4 Vietnamese lines in 2 s, PP 11/11, chatter 0; replaces Rhubarb as default |
| EL4CTEO/blender-skills @ 6a3a46fe | MIT | 28 skills on Blender 5.3 API; asset QA, shape-key report, light values, rendering notes | **Vendored (5 skills + 5.x API note)**; game-export half skipped |
| DisturbedMediaGroup/claude-animation-skill @ f7db48fb | MIT | timing tables good; `anim_lib.py` uses `action.fcurves` (removed in 5.0) | **Vendored notes only** |
| MartinRapcan/blender-claude-skill @ ae55304c | MIT | lighting presets scaled to subject, 5.x gotchas | **Vendored 2 files** |
| RobLe3/cc-blender-skill @ a2634b58 | MIT | built on blender-mcp (GUI), mascot/logo modelling | SKIP |
| mromidev/claude-blender-skills @ 567116bf | MIT | needs OptiX GPU + GUI socket bridge (unauthenticated code exec on :9876), ElevenLabs (paid), IP-encumbered assets | SKIP (security + cost) |
| Griff2325/cartoon-motion @ 96ea1b04 | MIT | prose for UI mascots, assumes MCP | SKIP |
| JCaraballo113/agent-skills (blender-character) @ bb9c9dc6 | **none** | excellent face-acting ideas, needs blender-mcp | BLOCKED for copying; ideas rewritten in `studio/notes/face-acting.md` |
| arjun988/blender-skills @ 7b6c2b1 | MIT | game-art, `uvx blender-mcp`, Meshy (paid) | SKIP |
| MRCalderon3D/everything-ai-filmmaking @ b1901fb | MIT | strong craft notes; ships PreToolUse hooks; paid providers optional | **Vendored 4 files** (performance direction, render budget, SFX rules, foot-slide check); hooks not taken |
| 62656456/ai-film-skills @ 5fda574 | Apache-2.0 | screenwriting core good; `semantic_review.py` posts to a paid API | **Vendored 2 notes** |
| Leonxlnx/earshot @ 7a7f7c5c | MIT | real CPU sound design, 922 designs | **INSTALLED** (pinned venv) + 1 note vendored |
| Evan1108-Coder/blender-cinematic-modeling-skill @ 526d4a9 | MIT | 46-line generic skill | SKIP |
| qiyascc/ai-skills @ 828c376 | MIT | retention + rhythm analysers (local ffmpeg/cv2); `trading-desk` makes live broker calls | **Vendored 2 scripts** (patched `--max-shot`); rest skipped |
| calesthio/generative-media-skills @ 8c85352 | MIT | mostly paid-provider docs | SKIP (reference only) |
| UnderleveledBuilder/awesome-short-drama-skills @ 8f2168f | CC0 (list) | link list; 48 of 137 entries have no licence | SKIP (lead list only) |

Gap found: no repo teaches joke timing. Written in-house: `studio/notes/comedy-timing.md`.
retention.py on Short AN-01: score 73 (ad defaults) / 92 (`--max-shot 6`); real finding: the hook lands at 4.0 s, target ≤ 1 s.

## Existing stack re-verified (not reinstalled — no duplicates)

| Tool | Where | Licence | Status |
|---|---|---|---|
| FFmpeg 6.1.1 (+ ffmpeg7 in video-kit) | system | LGPL/GPL | EXISTING |
| Lemo-Opuscar engine v2.0.0 @ 439b98af (three.js r170) | /root/lemo-opuscar, plugin skill `lemo-opuscar` | code MIT; docs/prompts CC BY-NC (not redistributed); films belong to the user | EXISTING |
| Cine3D (5 OPUSCAR-style 3D looks) | `cine3d/` | own code | EXISTING (this repo) |
| Toon Universe engine | `toon/` | own code | EXISTING |
| Kokoro TTS (English VO) | Lemo .venv | Apache-2.0 | EXISTING |
| VieNeu-TTS v3 Turbo (Vietnamese VO) | skill `vieneu-tts` | Apache-2.0 | EXISTING |
| ACE-Step 1.5 (music) | /root/video-kit | Apache-2.0 | EXISTING |
| stable-diffusion.cpp (images) | Actions bench | MIT | EXISTING |
| faster-whisper (ASR/QA) | vieneu venv | MIT | EXISTING |

## Evaluated, not installed

| Repo @ commit | Licence | Finding | Decision |
|---|---|---|---|
| ManimCommunity/manim 0.19.0 (repo @ 637c86fd63af) | MIT | needs `libpango1.0-dev`; venv `/root/studio/manim-venv`, no LaTeX needed with `Text` | **PASS** (installed as tool, not a skill) |
| dunkeyyfong/ai-film-director @ eeb6da7bf61e | MIT | docs-only, oriented to paid generators; duplicates cinematic-director | SKIP |
| salomonMuriel/media-production-skills @ 6ba42845c9d3 | MIT | ElevenLabs/OpenAI-first (paid) | SKIP |
| madhavsomani/animation-skills @ d2b562dd4a0a | MIT | persona reels, HeyGen | SKIP |
| MuhammadaliMS/motion-video-director @ d8ce6302ae02 | **none** | no licence = no right to use | BLOCKED |
| jdjf39/video-creator-skills @ 14eff9f5a5d6 | MIT | promo motion graphics, npm postinstall | SKIP |
| savepong/code-motion-skill @ c0215dbc8c92 | MIT | product videos | SKIP |
| vercel-labs/skills @ 2e23a462e251 | MIT | skills CLI; replaced by pinned `install_skills.sh` (no auto-update) | SKIP |
| heygen-com/hyperframes @ 221e7ce5fe2a | Apache-2.0 | HTML video engine, duplicates Lemo/Remotion | SKIP |
| Comfy-Org/ComfyUI @ 9088485f9e8b | GPL-3.0 | GPU-first; duplicates sd.cpp | SKIP |
| ggml-org/whisper.cpp @ 1cffd26ecde9 | MIT | duplicates faster-whisper | SKIP |
| iamaanahmad/agents-video-editing-skills (other 13 skills) | MIT | duplicate existing ffmpeg tooling | SKIP |
| vision_art_creator (other 8 creator-* skills) | MIT | overlap cinematic-director | SKIP |

## Round 3 (2026-12-21): horror voice (giọng ma kinh dị)

In-house, vendored in `studio/skills/` (installed by `install_skills.sh`, never overwrites). Built on `vendor/vieneu-tts`
(VieNeu v3 Turbo presets only, Apache-2.0; v2 voices CC BY-NC are never loaded). Used for 90 horror Shorts on @bianmakinhdi.

| Skill | Job | Test | Status |
|---|---|---|---|
| vietnamese-horror-narration | lines.json → one WAV per line with suspense pauses `...`, `—`, `[pause=1.5]`, `(thở)`; real measured durations; 9-voice horror cast in `references/horror_voice_cast.json` | from this repo: 2 lines (Thái Sơn narrator + Đoan Trang `ma gọi`) in 26 s on CPU; resolves `vendor/vieneu-tts` + `emotional-voice-acting` inside the repo | PASS |
| emotional-voice-acting | ghost-voice FX on any TTS/recorded line: ma gọi (−3 st + reverse echo), possession (double voice), whisper, fear tremble, distant call, phone/radio, cave; numpy/scipy + FFmpeg only | same run; 90 Shorts QA PASS | PASS |

Voice sample (9 voices, 2:18, 64 kbps mono): `studio/samples/horror-voice/mau-9-giong-kinh-di.mp3`.
Known: `ma gọi` lines keep a long reverb tail below −45 dB (inaudible) inside the WAV; trim at assembly if timing must be tight.

## Benchmarks (4 vCPU container, load ≈ 9 from parallel Toon + Cine3D renders)

| Tool | Sample | Output | Wall time | RTF | RAM | Cost |
|---|---|---|---|---|---|---|
| manim 0.19 | "Why is the sky blue?" 28.3 s | 1280x720 30 fps, 0.5 MiB | 24 s | 0.85 | < 1 GB | 0 đ |
| manim 0.19 | same | 1920x1080 60 fps, 1.0 MiB | 78 s | 2.8 | < 1 GB | 0 đ |
| Remotion 4.0.549 | comic-history panels + captions 30 s | 1920x1080 30 fps | 114 s (concurrency 2, Playwright headless shell) | 3.8 | ~1.5 GB | 0 đ |
| Cine3D three.js | 40–46 s 3D clip | 1920x1080 | ~1.35 s/frame (2 pages) | ~40 | ~2 GB | 0 đ |
| film_qa.py | 12:02 film | JSON+MD+sheet | 206 s | 0.29 | < 200 MB | 0 đ |
| director_lint.py | any film.json | bible + lint | < 1 s | – | – | 0 đ |

## Token budget (measured, ≈ chars/4)

| Item | Always loaded | On invoke | Whole tree |
|---|---|---|---|
| 8 new skill descriptions | ≈ 500 tok / session | – | – |
| cinematic-director | – | 8.1 k | 283 k (never load all; route by its table) |
| creator-pipeline-supervisor | – | 4.4 k | 14 k |
| remotion-best-practices | – | 1.2 k | 93 k |
| video-qa | – | 0.7 k | 2 k |
| director pilot actually used | – | 8.1 k + 0.6 k (one section) | vs 283 k ⇒ **−97 %** |
| scripted lint/QA vs LLM review of a film | – | ~0.3 k output | vs ~10–20 k reading frames/JSON |
