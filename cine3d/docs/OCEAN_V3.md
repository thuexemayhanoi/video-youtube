# Ocean Documentary V3 – Cinematic Realism (2026-12-15)

Branch: ocean-documentary-v3 (isolated from main and V2). V2 run 49589365954: unit plus 11/11 render jobs passed; demo 002 was 720p24. That film was visually inspected and still looked like a simple CGI game. This version aims to improve the same shark/shipwreck scene, not merely increase output resolution.

## Committed changes
- Original GLB generator: Python stdlib, embedded normal/roughness textures, tapered continuous shark mesh, dorsal/pectoral/pelvic/caudal fins, eyes, five gill slits per side, mouth crease; synchronized posterior morphs. No external imagery, assets or model weights. This is an artistic approximation, not a scanned or scientifically validated animal.
- Local allowlisted GLB loader: hash, length, format and embedded-resource checks, deterministic time-based pose, cache fingerprint includes asset files. Generate assets with python3 cine3d/tools/build_hero_shark.py; verify with python3 cine3d/tools/check_hero_shark.py. Generated binaries are workflow artifacts, not yet committed files.
- New optional cinematicWreck setting: curved damaged hull, torn panels, exposed ribs, wheelhouse, rust and sediment textures, instanced rubble, moving vegetation, soft light shafts. Legacy scenes keep prior defaults.
- Comparison film ocean/ocean-demo-002-v3/film.json uses original soundtrack, duration and subject; refined camera, clearance and lighting. Differences include geometry, lens, light and output resolution, so not a controlled single-variable experiment.
- 1080p / 30fps / 900 frames, BALANCED, 6 independent CPU shards. No paid AI API. Existing V2 assembler may re-encode only if segment codec headers differ; record mode in assembly JSON.
- CI preflight generates and structurally verifies assets twice, regression tests, real stills with strict shader checks, then renders six shards and assembles/mixes/validates. No existing production workflow changed. Technical PASS does not certify visual realism. Final human review still required.
- External commercial GLB sources not yet imported: file-level license, download and rig compatibility not verified. Broader marine library, physical volumetric scattering, collision mesh and 9:16 framing remain HOLD.
