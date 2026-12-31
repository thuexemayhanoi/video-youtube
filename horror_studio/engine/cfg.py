"""One place for picture size and rate. HS_QUALITY=final (1920x1080, delivery), preview (960x540) or
test (640x360). Every pixel constant in the engine was tuned at 720 lines: multiply by K."""

import os

FPS = 30
SIZES = {"final": (1920, 1080), "preview": (960, 540), "test": (640, 360)}
QUALITY = os.environ.get("HS_QUALITY", "final")
W, H = SIZES[QUALITY]
K = H / 720
