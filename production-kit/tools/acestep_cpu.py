"""Run ACE-Step 1.5's cli.py on a 15 GB-RAM CPU box without editing the upstream repo.
The fp32 DiT (+ text encoder) stays resident during VAE decode and the process is OOM-killed there.
This wrapper frees them just before decoding (the CLI makes one generation per run, so they are not needed again).
usage (from the ACE-Step-1.5 dir):  $ACESTEP_PY /path/to/acestep_cpu.py -c config.toml
"""
import gc, os, runpy, sys
sys.path.insert(0, os.getcwd())
from acestep.core.generation.handler import generate_music_decode as gmd

def _find_owner():
    for name in dir(gmd):
        obj = getattr(gmd, name)
        if isinstance(obj, type) and "_decode_generate_music_pred_latents" in vars(obj):
            return obj
    raise SystemExit("acestep_cpu: decode method not found (upstream changed)")

Owner = _find_owner()
_orig = Owner._decode_generate_music_pred_latents

def _decode_lean(self, *a, **k):
    for attr in ("model", "text_encoder"):
        if getattr(self, attr, None) is not None:
            setattr(self, attr, None)
    gc.collect()
    print("[acestep_cpu] freed DiT + text encoder before VAE decode", flush=True)
    return _orig(self, *a, **k)

Owner._decode_generate_music_pred_latents = _decode_lean
sys.argv = ["cli.py"] + sys.argv[1:]
runpy.run_path("cli.py", run_name="__main__")
