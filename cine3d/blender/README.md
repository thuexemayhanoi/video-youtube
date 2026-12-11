# Cine3D · Blender upgrade pipeline (CPU only)

Realistic adult characters (MPFB2), Poly Haven sets, Cycles on CPU, lip sync from the voice track.
It sits beside the three.js engine (`cine3d/engine`, `tools/render.mjs`); nothing in that engine changed.
Use it for films where faces and acting matter (drama, dialogue, folk-joke reactions); keep three.js for
stylised looks, crowds and anything that needs < 2 s/frame.

## Install (each new machine or session; idempotent)
```sh
sh cine3d/blender/install_upgrade.sh          # bpy 5.3.1 venv, MPFB2 2.0.18, MakeHuman CC0 assets,
                                              # visemes + ARKit face units, Rhubarb 1.14.0, Poly Haven assets
sh cine3d/blender/install_upgrade.sh check    # verify only
apt-get install -y espeak-ng                  # Vietnamese phonemes for lipsync.py
```
Network it needs: github.com, pypi.org, files.makehumancommunity.org, api.polyhaven.com, dl.polyhaven.org.
Sound effects (optional): `python3 -m venv ~/.cine3d/earshot-venv && ~/.cine3d/earshot-venv/bin/pip install
"git+https://github.com/Leonxlnx/earshot.git@7a7f7c5c70d4a763a1eca4b3666af7c77e313f97"`.

## One film, step by step
Keep the film folder outside the repo (e.g. `~/.cine3d/work/<film>/`): script, voice, face curves and film.json are private.

1. **Character**: write `characters/<id>.json` (MPFB macros, skin, hair, clothes; adult proportions), then
   `~/.cine3d/blender-venv/bin/python cine3d/blender/build_character.py cine3d/blender/characters/<id>.json <film>/<id>.blend`
   (~7 s; 163-bone rig, 37 visemes + 52 ARKit face keys, textures packed).
2. **Set**: reuse `sets/apartment_night.py` or write a new `sets/<name>.py` with `build(sc, **args)` and an
   `<name>.assets.json` list of Poly Haven ids; `fetch_polyhaven.py sets/<name>.assets.json` downloads them (CC0).
3. **Voice**: `vtts synth script.md --cast cast.json -o voice --name <id>` (VieNeu, QA PASS), stems in `voice/stems/`.
4. **Face curves (lip sync + emotion)**: word times with faster-whisper (VieNeu venv, feed it a 16 kHz numpy array,
   not a path), then
   `python3 studio/vendor/3d-animator/scripts/lipsync.py --manifest face/lines.json --out-dir face/`
   (`lines.json`: id, audio, text with an English tag such as `[sadly]`, `lang: vi`, words). Gate: `face/qa.md`
   says "QA problems: none". Fallback: `rhubarb -r phonetic` → `lips/*.json`.
5. **film.json**: `set{name,args}`, `actor{blend,prefix,base_pose}`, `acting[{t,pose:[[bone,axis,deg]…]}]` (delta on the
   base pose from `poses/`), `face[{t,keys}]` (ARKit names), `lines[{t,face,gain}]` (gain 0.6 for quiet speech),
   `blink`, `breath`, `shots[{t0,t1,from,to,from2,lens,fstop}]`, where a point can be `{"bone":"head","off":[x,y,z]}`.
   The camera keeps tracking that bone to the shot's end. Add `render`, `render_preview` and `render_draft`.
6. **Review cheaply**: `render_film.py film.json --q preview --out preview` (384×216, ~0.6 s/frame → a 46 s film in
   ~12 min) and `--q draft --stills 12,27.5` (960×540, ~6 s per still). Fix framing and acting here, not in the final.
7. **Final**: `render_film.py film.json --out frames` → JPEG frames; the last line prints `s_per_frame`.
   Encode: `ffmpeg -framerate 24 -i frames/f_%04d.jpg -i mix.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac …`.
8. **QA**: `python3 studio/qa/film_qa.py <film>.mp4` (exit 0/2/1) + a contact-sheet look.

## Render settings (measured on 4 vCPU Xeon 2.1 GHz, no GPU)
| Setting | Value | Why |
|---|---|---|
| Resolution / spp | 1920×1080, 8 spp, adaptive threshold 0.1 | 64 spp cost 275 s/frame; 8 spp + denoise is clean on skin |
| Denoiser | OIDN, prefilter FAST | ACCURATE prefilter adds 6–7 s/frame for no visible gain |
| Light paths | max 3, diffuse 2, glossy 2, fast GI (AO bounces 1) | 2 full bounces cost +44 % on the wide shot |
| Persistent data, texture limit 2048 | on | sync drops from ~5 s to ~0 on later frames |
| SSS skin | on | no measurable cost |
| Colour | AgX Medium High Contrast, exposure −0.25 | |
Measured: close-up ~19–35 s/frame, wide ~19 s/frame at final quality. A 46 s film is about 5–6 h on this machine,
so split long films by shot across machines (each shot range with `--from/--to`).

## Looks on one set (Thánh Gióng test, `sets/giong_field.py`)
A set can carry several looks; `set.args.look` picks materials, lights and line art. Tests only — the 6 Master
Matrix styles are unchanged.
| Look | How | 720p, 4 vCPU |
|---|---|---|
| `cinematic` | Poly Haven PBR, misty pure-sky HDRI (warm, 0.42), low sun as rim, emission-only volume fire with absorption | ~10 s/frame |
| `lacquer` (sơn mài) | black void, coated base colours + voronoi gold leaf, cinnabar leaves, warm area lights | ~7 s/frame |
| `dongho` (tranh Đông Hồ) | flat emission colours on paper, Freestyle ink (leaves excluded via `no_ink` collection), Standard view, on twos (`render.step: 2`) | ~30 s/frame (Freestyle is single-threaded: run it beside another render with `threads: 1`) |
Free-standing actors: `actor.loc` instead of a seat anchor; acting keys take `loc`/`rot` (whole actor) and `cut: true`.
The set's `animate()` hook adds a bone-parented costume kit and makes a prop follow a hand from `grip_t`
(location only, so a long pole stays upright).

## Licences
MPFB2 code GPL-3.0 (a tool: what it produces is yours); MakeHuman system assets and extra-targets CC0; Rhubarb MIT;
Poly Haven CC0; lipsync.py MIT (studioigor); earshot MIT; Dancing Script font OFL. Commercial use is allowed for all.
