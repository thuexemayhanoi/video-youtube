# Studio checkpoint

| Date (UTC) | Item | Result | Evidence |
|---|---|---|---|
| 2026-12-10 | Scan 20 repos (README/SKILL/LICENSE/install code) | 6 installed · 1 tool installed (manim) · 12 SKIP · 1 BLOCKED | `SKILLS_REGISTRY.md` |
| 2026-12-10 | `install_skills.sh` (pinned, no overwrite) | added 8, re-run skips all | `~/.claude/skills` |
| 2026-12-10 | Samples: manim 28 s, Remotion 30 s, video-qa probe, film_qa on 12-min film | PASS | `MASTER_MATRIX.xlsx` › Benchmarks |
| 2026-12-10 | Pilot: director pass on Cine3D claymation (DirectorSKILL) | lint 2 WARN → 0; shot 7 fov 34→40, insert marked off-screen line; verified on rendered still | `director_lint.py` |
| 2026-12-10 | Private GitHub repo for studio docs | BLOCKED — integration gets 403 on repo create | owner action |
| 2026-12-12 | V2 upgrade, branch `v2-upgrade` (not merged): Cine3D distributed render + profiles, Toon hook stream copy, `visual_qa.py` | 5-look old/new bench done locally (BALANCED −2…−54 % wall, 2 processes −41…−68 %); hook −18 % wall, −27 % CPU, film picture untouched; 10-min Actions run queued | `cine3d/docs/V2.md`, `CHANGELOG.md` |

## Next
1. Apply `director_lint` gate + `film_qa` to every Cine3D / Toon delivery (scripted).
2. First long pilot (8–15 min) only after owner picks format: 3D series episode, or Comic History.
3. Owner decisions (CHỜ DUYỆT): Remotion licence; create private repo `film-studio-private` and grant the Claude GitHub App.
4. V2: read the Actions result of `cine3d/v2-queue/run.json` (stats.json + bench-<look>.jsonl on the run's release), then the
   owner decides on merging `v2-upgrade` (CHỜ DUYỆT; rollback in `cine3d/docs/V2.md`).
