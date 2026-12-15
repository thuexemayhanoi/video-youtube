# Studio unified selected tools

Imported from studio/skills-upgrade-1212 @ dae6228f62d0f737fbe83d68a2146695d6906675. Original LICENSE and SOURCE retained for each package. This is a selective runtime subset, not a full installation of every upstream skill. Other references and optional scripts mentioned by upstream SKILL.md files are deliberately not vendored.

| Tool | Entry | Requirement |
|---|---|---|
| 3d-animator | cine3d/tools/face.py + 3d-animator/scripts/lipsync.py | existing VieNeu stems, cached Whisper small, espeak-ng, numpy/scipy/soundfile |
| Retention Oracle | retention-oracle/scripts/retention.py analyze VIDEO OUT --platform shorts | numpy, OpenCV, PIL, FFmpeg; optional OCR |
| Rhythm Architect | rhythm-architect/scripts/rhythm.py analyze VIDEO OUT | numpy, OpenCV, PIL, FFmpeg |
| Performance Direction | performance-direction/SKILL.md | read only when authoring acting beats |
| Earshot | earshot/SKILL.md | separate pinned CLI, optional opt-in; not an installed sound library |

Do not run optional online/model installers, enable paid APIs, import noncommercial mocap libraries, or overwrite existing agent configuration. Runtime and output licenses are independent of these MIT text/script licenses. Retention and rhythm reports are heuristic editing diagnostics, not actual YouTube retention or monetization predictions.
