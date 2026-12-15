# Ocean Documentary V1 — BÍ ẨN ĐẠI DƯƠNG

**Status: IMPLEMENTED / RUNTIME QA PENDING.** Isolated branch `ocean-documentary-v1`; no merge to main, no production publish, no paid API. All assets in this patch are original procedural approximations. A photoreal preset is not evidence of documentary-grade species realism.

## Included
- Seven sets: reef_shallows, kelp_forest, open_ocean, twilight_zone, abyss_plain, hydrothermal_vents, shipwreck_site.
- `setOptions: {"seed":741,"waterFX":"basic"}`; off/basic/full; bounded particle count 0/180/520, distance fog, shallow fake rays/caustics, kelp sway, vent plume. Deep water has artificial illumination for cinematic readability.
- Six kinds: fish, shark, jellyfish, squid, whale, eel. `cast: {"hero":{"kind":"shark","scale":1.2,"seed":42,"color":"#60788b"}}`. Joint pose is time deterministic; whale tail moves vertically. No imported animal model. Head QA uses an opaque proxy for jellyfish oral disc.
- Actions: idle_swim, cruise, turn_left/right, dive/rise, attack_surge, pulse, tentacle_drift, grab, glide, coil, sway. These are illustrative poses, not full fluid dynamics. Body position follows the authored blocking path. School/target/evade paths are author-time utilities, not autonomous boids or collision detection.
- Cameras: reveal_from_dark, slow_push_through_kelp, follow_predator (requires who), wide_abyss_establish, circling_monster, diver_pov, wreck_discovery. Specify `oceanCamera` per shot; ordinary camera fields may override preset.
- Eight original synthetic cues: underwater_rumble, bubble_drift, distant_whale_call, sonar_ping, metal_creak, vent_ambience, suspense_drone, reveal_sting. Names describe effects, not real hydrophone recordings. Existing mixer and final normalization remain in use.

## Test fixtures (public synthetic examples)
- ocean-demo-001: twilight jellyfish, 30 s.
- ocean-demo-002: shark / wreck, 30 s.
- ocean-demo-003: hydrothermal vents, 30 s.
- bench-reef, bench-wreck, bench-abyss: 10 s each, FAST and BALANCED (6 pairs of runs total).

## Run
From root, install the existing pinned Cine3D CI toolchain (see `cine3d/tools/ci_v2.sh setup` and the V2 workflow env). Node 22+, pinned three.js r170 and Chromium, ffmpeg, NumPy/SciPy/soundfile. No global installs. For the Node tests, make a temporary symlink `cine3d/node_modules` to the pinned Lemo node_modules (if absent).

```sh
node cine3d/ocean/test-ocean.mjs
python3 cine3d/ocean/test_audio.py
bash cine3d/ocean/run-benchmark.sh bench-reef FAST
bash cine3d/ocean/run-benchmark.sh bench-reef BALANCED
bash cine3d/ocean/run-benchmark.sh ocean-demo-001 FAST
```

Runner writes 720p24 MP4 and stills, V2 chunk stats, GNU time elapsed/max RSS (not total process-tree RAM), audio and film/visual/ocean QA under each fixture's build. Run each profile on the same hardware for useful comparisons. For distributed full films use plan_v2/render_v2/assemble_v2; hash includes every engine .js file; keep output directories separate per content version and profile to prevent stale local resume. 1080p and 9:16 are separate acceptance gates. No runtime or visual pass is claimed merely from manifest creation. Synthetic demos use ambience, no TTS; for production narration use the existing Vietnamese voice director with external WAV/VO timing and verify it separately.

## QA / release gate
- Syntax, deterministic set/rig state and six manifest contracts; verify legacy sets/rigs and a legacy render.
- Existing film/visual QA plus ocean luma/path keyframe heuristic. Review actual frames, body/terrain collision, animal scale and anatomy, no excessive particles, no clipped subject, accurate titles. A successful heuristic does not certify all of these.
- Record wall time, frame count, max RSS, runner identity, profile, duration, QA logs, artifact URLs. No fake numbers. Hold all production until visual review and benchmark complete.
- For 250-video matrix: fact-check species, date, depth, wreck coordinates and claims with NOAA/MBARI/Smithsonian/papers as appropriate; distinguish facts, hypotheses, myths; label synthetic footage. No invented discoveries, no copied copyrighted documentary footage or unlicensed assets. Do not publish or batch-render from this branch until approval.

## HOLD
Photorealistic textures/species-certified models, skin deformation, schooling separation / mesh collisions, underwater light physics, ROV/submarine/diver rig, Mosasaurus, giant squid variant and megalodon-specific anatomy, caves/trenches/lost cities, 1080p/vertical framing, real Vietnamese narration integration, scientific editorial QA and 30-model production library. Current primitives are a lightweight MVP; these items are not implemented or validated.
