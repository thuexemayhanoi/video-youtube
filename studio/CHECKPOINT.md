# Studio checkpoint

| Date (UTC) | Item | Result | Evidence |
|---|---|---|---|
| 2026-12-10 | Scan 20 repos (README/SKILL/LICENSE/install code) | 6 installed · 1 tool installed (manim) · 12 SKIP · 1 BLOCKED | `SKILLS_REGISTRY.md` |
| 2026-12-10 | `install_skills.sh` (pinned, no overwrite) | added 8, re-run skips all | `~/.claude/skills` |
| 2026-12-10 | Samples: manim 28 s, Remotion 30 s, video-qa probe, film_qa on 12-min film | PASS | `MASTER_MATRIX.xlsx` › Benchmarks |
| 2026-12-10 | Pilot: director pass on Cine3D claymation (DirectorSKILL) | lint 2 WARN → 0; shot 7 fov 34→40, insert marked off-screen line; verified on rendered still | `director_lint.py` |
| 2026-12-10 | Private GitHub repo for studio docs | BLOCKED — integration gets 403 on repo create | owner action |
| 2026-12-12 | Round 2: 16 skill repos + MPFB2/Poly Haven/Rhubarb re-verified | 5 PASS (on-demand) · 10 SKIP · 1 BLOCKED (no licence) | `SKILLS_REGISTRY.md` Round 2 |
| 2026-12-12 | Cine3D: 9:16 Shorts stage, Vietnamese font, `face.py` lip-sync, earshot `es:` SFX (all opt-in) | bench still pixel-identical to before (diff 0) | `cine3d/README.md` |
| 2026-12-12 | A/B 45 s "Lợn cưới, áo mới" v0/v1/v2 | film_qa WARN→PASS→PASS; retention 56→65→77; dead 34.1 s→0; render +6.7 % | `studio/docs/UPGRADE_2026-12-12.md`, Drive |

## Next
0. (2026-12-12) Owner reviews clip v2 → only then batch 60 Shorts / 211 folk jokes with the Shorts pipeline (AGENTS.md).
   Before batch: caption size vs Shorts UI zone, beat-snapped cuts, adult characters (three.js rig vs Blender MPFB2) — CHỜ DUYỆT.
1. Apply `director_lint` gate + `film_qa` to every Cine3D / Toon delivery (scripted).
2. First long pilot (8–15 min) only after owner picks format: 3D series episode, or Comic History.
3. Owner decisions (CHỜ DUYỆT): Remotion licence; create private repo `film-studio-private` and grant the Claude GitHub App.
