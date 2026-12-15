# Ocean Documentary V2 (2026-12-15)

Status: CODE COMMITTED / RUNTIME AND VISUAL QA PENDING. Branch ocean-documentary-v2 inherits V1; no merge to main.

## Upgrades
- All eight upstream projects have exact commit references and license decisions in OCEAN_SOURCES.md and ocean/sources.json. They were studied as references; no external source or assets were copied, no full vendor package is embedded.
- 10 ocean sets: original seven + ocean_trench, sunken_city, surface_weather.
- 11 rig types: original six + ray, octopus, turtle, mosasaur, and ROV. Catalog has 32 illustrative species presets, with continuous body mesh, dorsal/ventral vertex colors, selected patterns, morph-wave deformation, and articulated fins/tails. Not validated zoological anatomy or 32 imported photoreal models.
- Seeded fixed-step flocking: cohesion, alignment, separation, goal seeking, predator flee, sphere avoidance, bounded precomputed paths. Optional oceanSchool in film manifest. It is not a guaranteed mesh collision solver; limited to 40 fish per school and 120 s per scene.
- Lightweight water optics: animated seabed light-web shader, exponential color attenuation, six analytic sea states, foam approximation, rain streaks and light pulses. No physical refraction, FFT, planar reflections, or raymarched volumetric cloud system. Underwater and surface scenes remain separate.
- Two more camera presets: surface_skimming and trench_descent. ROV with animated thrusters and forward spotlight for deep-sea visuals.
- V1 run 49580426722: unit success; all nine render jobs failed at assembly (relative concat paths). Logs confirm each 30 s demo rendered 720/720 frames. Corrected absolute input chunk paths in V2 benchmark script; pending runtime retest. No finished V1 demo passed QA.
- Added tests for catalog, steering and shader smoke via render fixtures. V2 validation covers six original paired benchmark cases, three 30 s demos, plus surface and species study. Review the MP4/contact sheets, actual motion, luma and scientific accuracy before production.

## Usage
Use existing Cine3D V2 tools from this branch. No paid API or GPU required by the implementation; CPU cost and visual quality must be measured. Example cast item:
  {"kind":"shark","species":"great_white","scale":1.2,"seed":42}
For school scenes:
  {"oceanSchool":{"count":16,"seed":80,"origin":[0,2.8,0],"bounds":[5,1.5,5],"prefix":"reef"}}
To render a test:
  bash cine3d/ocean/run-benchmark.sh bench-reef FAST
  bash cine3d/ocean/run-benchmark.sh bench-surface BALANCED
Use distinct build directories per revision. Existing V1-style paths/cameras remain supported.

## Gates
Keep original channel workflows untouched. Verify unit, 720p render/assembler/audio, legacy smoke, FAST/BALANCED paired measurement, human visual review; then 1080p and 9:16, narration integration, fact-checking and 5-long + 20-Short pilot.
HOLD: physically accurate water, species-validated anatomy, full imported glTF library, terrain-level mesh collision, AGPL reconstruction stack, unlicensed aquarium code, real footage licensing, actual render QA. No bulk production until accepted.
