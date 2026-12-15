# Studio checkpoint

| Date (UTC) | Item | Result | Evidence |
|---|---|---|---|
| 2026-12-10 | Scan 20 repos (README/SKILL/LICENSE/install code) | 6 installed · 1 tool installed (manim) · 12 SKIP · 1 BLOCKED | `SKILLS_REGISTRY.md` |
| 2026-12-10 | `install_skills.sh` (pinned, no overwrite) | added 8, re-run skips all | `~/.claude/skills` |
| 2026-12-10 | Samples: manim 28 s, Remotion 30 s, video-qa probe, film_qa on 12-min film | PASS | `MASTER_MATRIX.xlsx` › Benchmarks |
| 2026-12-10 | Pilot: director pass on Cine3D claymation (DirectorSKILL) | lint 2 WARN → 0; shot 7 fov 34→40, insert marked off-screen line; verified on rendered still | `director_lint.py` |
| 2026-12-10 | Private GitHub repo for studio docs | BLOCKED — integration gets 403 on repo create | owner action |
| 2026-12-12 | V2 upgrade, branch `v2-upgrade`: Cine3D distributed render + profiles, Toon hook stream copy, `visual_qa.py` | 5-look old/new bench done locally (BALANCED −2…−54 % wall, 2 processes −41…−68 %); hook −18 % wall, −27 % CPU, film picture untouched; 10-min Actions run queued | `cine3d/docs/V2.md`, `CHANGELOG.md` |
| 2026-12-13 | V2 on GitHub Actions; main fast-forwarded to the V2 branch (`c3cf911`) after owner approval | 5-look bench 5/5 (after a fix); 10-min film on 4 runners: BALANCED 191.6 min (≈ 139 min with simultaneous starts), FAST 128.1 min → 30–90 min target **not met**; QA PASS; music-gap, occlusion and planner fixes | `cine3d/docs/V2.md` § Measured on GitHub Actions |
| 2026-12-13 | Owner decisions: 8 render jobs + FAST default (`cine3d-v2.yml`, `plan_v2.mjs`); LEMO_X264_ARGS patch applied for long films (local Lemo, private builder, `lf-queue` workflow + bundle `lf-02`) | 10-min film on 8 runners, FAST: **75.0 min** first render → film (run 49077337711; estimate 60–78), film_qa + visual_qa PASS → 30–90 min target met; TQ-L01 one encode: render + mix −28 % (943 vs 1313 s), SSIM 0.9949 vs delivered, film QA PASS; unpatched Lemo output byte-identical | `cine3d/docs/V2.md`, `toon/README.md` § Encodes, `CHANGELOG.md` |

## Next
1. Apply `director_lint` gate + `film_qa` to every Cine3D / Toon delivery (scripted).
2. First long pilot (8–15 min) only after owner picks format: 3D series episode, or Comic History.
3. Owner decisions (CHỜ DUYỆT): Remotion licence; create private repo `film-studio-private` and grant the Claude GitHub App.
4. V2: done — 8 render jobs, FAST default; 10-min film in 75 min (measured once; depends on the CPUs drawn). Proposed next:
   chunks pulled from a shared queue instead of fixed bins (fast runners idle after 27–38 min); music-gap fix for long films.

## 2026-12-16 — Unified studio V1
- Selective integration of Studio/Opus3D onto latest main in studio-unified-v1; measured facial curves, optional foley, 7 adult roles/court, retention/rhythm tools with source licenses.
- Runtime validation queued separately. Synthetic curve test is not real speech QA. No production merge. See docs/UNIFIED_V1.md.
