# Universal Film V4 — first integration tranche

Base: ci-reliability-v1 at b29389c7e3f7b32e7118c2d55febb2964b4193f6 (both media dependency tests passed). No changes to main, Studio Unified, Ocean or production workflows.

## Source audit and runtime dependencies
| Upstream | Dependency | License checked | Source evidence |
|---|---|---|---|
| KhronosGroup/glTF-Validator | gltf-validator 2.0.0-dev.3.10 | Apache-2.0 | https://github.com/KhronosGroup/glTF-Validator/tree/bcd52cc4ba5f333b2999a58f67cc05ddf28b4fb1 ; LICENSE inspected at 40a561dad1bfaee4f1adbcb3d0fb0718fdf6b200 |
| donmccurdy/glTF-Transform | core/functions 4.5.1 | MIT | https://github.com/donmccurdy/glTF-Transform/tree/41156dfa2324ac6c44ddf0a40ec0da194c4731d6 |
| pmndrs/cannon-es | 0.20.0 | MIT | https://github.com/pmndrs/cannon-es/tree/8b147715d5f7ec69da2211611daa236d80e88933 |
| AcademySoftwareFoundation/OpenTimelineIO | 0.17.0 | Apache-2.0 | https://github.com/AcademySoftwareFoundation/OpenTimelineIO/tree/4440afaa27b16f81cdf81215ce4d0b08e1424148 |
| Breakthrough/PySceneDetect | 0.6.6 | BSD-3-Clause | https://github.com/Breakthrough/PySceneDetect/tree/30337dd07c3ae399def2d685e3bff3c5c26518b8 (LICENSE reviewed on main, exact release tag not resolved) |

These are direct pinned runtime dependencies; transitive lockfile and full dependency license/security audit remain pending. No external model, motion capture or sound library has been copied. CI must confirm package availability and compatibility. Packages are isolated in studio/universal, not installed in the legacy renderer. No paid API.

## Usage
- asset.mjs: inspect or optimize a local embedded GLB. A manually reviewed rights manifest must supply id, license, source, credit, rightsReviewed:true and SHA-256. The validator cannot prove ownership or commercial rights. Optimization deduplicates/prunes and retains original files; inspect visual/animation equivalence before acceptance.
- physics.mjs: bake rigid-body sphere/box trajectories at 120 Hz, sample at 24/30/60 fps, up to 32 objects/120 seconds. Embed checked path/quaternions and geometry parameters in film.physicsProps. Playback is time-indexed for independent chunks. Ground and body contacts only; no fluid, cloth or hair simulation.
- shot.autoFrame: optional targets, region (head default or body), padding, maxRetreat and maxFov. Fits conservative world bounds and fails when beyond the lens/retreat limits. Does not yet solve walls, occlusion, collision or artistic composition. Legacy shots without the option are unchanged. Vertical stage uses actual output dimensions.
- editorial.py: PySceneDetect hard-cut detection and OTIO timeline of existing source footage. Does not publish or alter footage. Review scene boundaries and ensure media remains available.
- make-pilot.mjs generates a three-second original Cine3D test using the existing kid/bot and baked ball. CI runs unit tests, verifies a synthetic two-scene timeline, renders a portrait pilot, mixes audio, checks output format and QA, and exports a timeline.

## Hold / next
VRM (pixiv/three-vrm, MIT metadata) requires compatible loader/rig and asset permissions. Huey (MIT metadata) needs a real shared worker deployment design; SQLite alone is not a shared GitHub runner queue. Khronos glTF-Sample-Assets has per-model terms: no blanket commercial approval. Do not install these until reviewed. Smart occlusion, motion retargeting, character continuity, workflow orchestration and actual distributed queue remain open. Real Vietnamese lip-sync and Earshot need separate Studio Unified acceptance. Do not merge V4 until actual CI and manual visual QA pass.
