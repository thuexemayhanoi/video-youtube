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

## Next
1. Apply `director_lint` gate + `film_qa` to every Cine3D / Toon delivery (scripted).
2. First long pilot (8–15 min) only after owner picks format: 3D series episode, or Comic History.
3. Owner decisions (CHỜ DUYỆT): Remotion licence; create private repo `film-studio-private` and grant the Claude GitHub App.
4. V2 (CHỜ DUYỆT): allow ~8 parallel render jobs to reach a 10-min film in ≤ 90 min (FAST est. 60–78 min, BALANCED
   73–95 min; measure once before relying on it). Rollback: `cine3d/docs/V2.md` § Rollback.
