# CI reliability V1 (2026-12-16)

Origin: Ocean V3 run 49614158897 rendered all six shards successfully. Assembly runner lacked ffprobe, apt update failed because packages.microsoft.com returned HTTP 403, and the old conditional setup did not propagate that failure. The resulting assembly error was spawnSync ffprobe ENOENT. Not a rendering failure.

- Check actual ffmpeg, ffprobe, Python modules, jq; skip apt when present.
- Missing system packages: temporary Ubuntu 24.04 signed official sources and isolated indices; normal signature verification. No global apt source edits or insecure flags. Strict failure if dependencies still missing.
- Smoke test actual H.264/AAC encode, loudnorm and ffprobe. Assemble-only uses pinned Lemo audio without npm/Chromium; render keeps pinned Node and browser cache.
- Fix relative concat paths centrally in assembler. Existing checkpoint SHA and continuity/codec checks preserved.
- Production Cine3D V2 already caches renderer and chunks. Keep its existing recovery path, including self-healing of missing chunks; do not disable Chromium there until recovery is split from render. Separate Ocean V3 recovery imports original six artifacts; no rerender. Validation branch must pass before main merge. No private data or secrets copied; no paid AI API.
- Scope: Cine3D V2 and Ocean recovery first, other workflows require separate audit. Dependencies and runner image still external; not a guarantee against all outages.
