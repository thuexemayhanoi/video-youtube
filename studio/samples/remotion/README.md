# Remotion 30 s sample (comic-history panels + timed captions)

    npm install --ignore-scripts && npx remotion render src/index.ts ComicHistory out/comic.mp4 \
      --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell \
      --concurrency=2 --pixel-format=yuv420p

Measured 2026-12-10: 30 s 1080p30 in 114 s on a loaded 4 vCPU box (RTF 3.8), 0 đ.
Licence: Remotion is free for individuals and companies of up to 3 people; larger orgs need a company
licence — owner to confirm before production use (CHỜ DUYỆT).
