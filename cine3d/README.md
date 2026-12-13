# Cine3D — cinematic 3D animation made in code

A separate production line next to Toon Universe (it shares nothing with `toon/` except the sealed-output helper and does not
change the 60-film project). Films are rendered from code: no AI images, no paid API, no GPU required.

| Part | What | Where |
|---|---|---|
| Engine | three.js r170 (from Lemo-Opuscar v2.0.0, pinned `439b98af`) in headless Chromium, WebGL2 on CPU (SwiftShader) | `engine/` |
| Looks | 5 presets: Stylized 3D Cinematic, Cinematic Low-poly 3D, Cel-shaded 3D, Claymation 3D, Photorealistic CGI | `engine/looks.js`, `presets/*.json` |
| Characters | procedural rigs `kid` and `bot` (colours, hair, hat, scarf, backpack, scale), 20+ actions, 7 expressions, blink, talk | `engine/rig.js` |
| Sets | meadow (night lerp, lantern, fireflies), island (lighthouse, sea), rooftops (city, kite), kitchen (teapot, steam, pour), desk (Poly Haven CC0 models) | `engine/sets.js` |
| Camera | move / orbit / follow / static, eased, fov, focus pulls on characters, shake, roll | `engine/cams.js` |
| Post | half-resolution depth of field, AO, bloom, grade (contrast, saturation, warmth, vignette, grain, letterbox, CA, fade, flash, anime speed lines) | `engine/post.js` |
| Renderer | frames → JPEG → FFmpeg x264, N Chromium pages, segment ranges, stills, timing stats | `tools/render.mjs` |
| Audio | Kokoro TTS voices (offline), procedural SFX on Lemo `sfx.py`, music bed with ducking, EBU R128 −14 LUFS / −1.5 dBTP, mux | `tools/audio.py` |
| Music | 5 cues generated with ACE-Step 1.5 on free runners | `music/cine3d/*.ogg` |
| Benchmark | public scenes without story (characters + set + orbit), workflow `cine3d-render.yml` | `bench/` |

## A film is one JSON file

`films/<id>/film.json` (kept out of the public repo, see `.gitignore`):

```text
id, title, look, set, fps, dur
cast      {id: {kind: kid|bot, colours…, scale}}
blocking  {id: {path [[t,x,y,z]…], face [[t,deg]…], look [[t,yaw,pitch]…], acts [[t0,t1,action,expression]…], idle, lamp}}
shots     [{t0,t1,type: move|orbit|follow|static, from/to/aim | center/r/h/a0/a1 | who/off, fov, focus, ease, shake}]
fx        set keys (night, glow, rise, lampOn, steam, pour, pot, kite…)
attach    [{prop, to: "char.joint", t0, t1, off, rot, scale}]   props move to a hand and back
grade     {fade, flash, speed, warm, letterbox} keys
titles    [{t0,t1,text,sub,pos}]     lines [{t,who,voice,text}]     sfx [{t,name,gain,dur}]     music {cue,gain,duck}
```

Footsteps are added automatically from the walk cycle. Everything is reusable between films: characters, motions, costumes,
sets, cameras, lighting, expressions and effects are parameters, so a new film is a new JSON, not new assets.

## Make a clip

```bash
sh cine3d/setup.sh
cd cine3d
/root/lemo-opuscar/.venv/bin/python tools/audio.py vo  films/<id>/film.json   # voices + lip-sync timing (build/vo.json)
node tools/render.mjs films/<id>/film.json --stills 2,10,20                     # check framing
node tools/render.mjs films/<id>/film.json --workers 2 --out films/<id>/build/<id>.mp4
/root/lemo-opuscar/.venv/bin/python tools/audio.py mix films/<id>/film.json   # SFX + music + VO -> <id>_final.mp4
```

Long films: render segments in parallel (`--from s --to s`) on several machines or runners and join them with the FFmpeg
concat demuxer; frames are deterministic (`render(t)`), so segments cut cleanly.

Measured speed, quality notes and the feasibility of 10–15 minute films: `docs/REPORT.md`. Progress: `CHECKPOINT.md`.

## V2: distributed render (in `main`; runs start from branch `v2-upgrade`)

`tools/plan_v2.mjs` → `tools/render_v2.mjs` (per chunk, cached by content key) → `tools/assemble_v2.mjs` (stream copy) →
`studio/qa/visual_qa.py`. Profiles FAST / BALANCED / HIGH (= v1 picture) / CINEMATIC in `engine/profiles.js`; workflow
`.github/workflows/cine3d-v2.yml` reads a queue file in `v2-queue/`. `tools/render.mjs` (v1) is kept unchanged as the fallback.
Defaults: profile FAST, 8 runners, 1 process per runner. A 10-minute film (stylized, 24 fps) was ready in 75 min at FAST on
8 free runners (on 4 runners: 128 min at FAST, 139–192 min at BALANCED).
How to run it, measurements and rollback: `docs/V2.md`.

## Security

- Film scripts and finished renders are not committed. Runner outputs are encrypted to the owner key (`toon/pipeline/sealed.py seal`).
- No API keys anywhere in Cine3D; nothing is uploaded to paid services.
- Licences: three.js MIT; Lemo-Opuscar code MIT (its LICENSE rule 4; films made with it are ours, commercial included, no credit
  needed; its docs/prompts are CC BY-NC 4.0, so the OPUSCAR 98 prompts are used as reference only, not redistributed);
  Kokoro Apache-2.0; Poly Haven assets CC0; Fredoka font OFL; ACE-Step music MIT.
