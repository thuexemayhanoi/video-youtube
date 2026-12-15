# Ocean V2 upstream source audit (2026-12-15)

All eight exact README revisions inspected via GitHub. LICENSE inspected at the pinned revisions; aquarium-night LICENSE returned 404 (no permission to copy established). Web Ocean 3D's license text is MIT for its own code, despite API metadata NOASSERTION; third-party asset terms remain separate. AGPL is not a noncommercial license but has copyleft obligations; keep that pipeline separate pending owner/license/model review.

| Reference | License | Described technique | Integration decision |
|---|---|---|---|
| [wayneyip/fishtank](https://github.com/wayneyip/fishtank/tree/df17380f66b12fd9bdcd38baa2aeac2f18d1973b) | MIT | Boids, ray avoidance, procedural caustics and beams | Use original deterministic fixed-step steering and water optics |
| [skywalkerqqq/water-three-js](https://github.com/skywalkerqqq/water-three-js/tree/7d74d52e3b1923d2c3af4bb2d06f888a8ae2ccbf) | MIT | Analytic spectral waves, depth absorption, caustics, marine snow | Use bounded CPU shader and analytic waves; no full-screen extra passes |
| [ProfRino/tideline](https://github.com/ProfRino/tideline/tree/7999581dcd61e158e8277d9b54592b45c790e2b3) | MIT | Gerstner wave field, sea states, storm and underwater world | Add cinematic sea-state surface; approximate weather; no raymarched clouds |
| [StarKnightt/aquarium-night](https://github.com/StarKnightt/aquarium-night/tree/b53f134b2cfa4edc4fe858c6849b93c329ec6f76) | LICENSE not found | Procedural fish skin, body geometry, schooling and cinematic camera | Reference README only; independent procedural skin/rig and camera; do not copy code |
| [unclemattmakes/polyfish](https://github.com/unclemattmakes/polyfish/tree/b4953c364a9007bc309e29a7ec893a6169f189ed) | MIT | Predator/prey, kelp, documentary camera, GPU instancing | Bake limited ecosystem steering paths offline; no WebGPU/WASM/worker stack |
| [2600th/web-ocean-3d](https://github.com/2600th/web-ocean-3d/tree/9a165f2f980700b00ad2863accb033c28c398ed4) | MIT (own code); assets separate | Surface physics, sea states, boats, caustics, cinematic tours | Independent wave/foam and surface-to-underwater scenes; no third-party assets |
| [Catrobat/mArIne3D](https://github.com/Catrobat/mArIne3D/tree/b7176a87205c99ec037e1be53cd693ddf7ba49d5) | AGPL-3.0 | Marine-image reconstruction, biomechanical motion, glTF export | Separate future evaluation only; no AGPL code, model weights or external image download; use original rigs |
| [Mugen87/yuka](https://github.com/Mugen87/yuka/tree/10591304811222d6856020d5de129b39ef43b58d) | MIT | Seek/flee, steering, navigation and perception | Independent deterministic steering behaviors; full runtime dependency not needed |

No external source code, models, textures, fonts, recordings, packages or installer is copied or run by this change. Reference does not mean runtime integration, license clearance for assets, or visual QA. Independent implementations keep three.js r170 / SwiftShader, deterministic frame evaluation and the existing V2 assembler. Do not replace the engine with an interactive WebGPU application.
