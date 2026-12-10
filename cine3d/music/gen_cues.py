"""Generate a style's original cue library with ACE-Step 1.5 (CPU). usage: python gen_cues.py <style> [cue ...] (reads cues_<style>.json)
env: ACESTEP_DIR, ACESTEP_PY, ACESTEP_WRAP, CUES_OUT (default: <this dir>/<style>)"""
import json, os, subprocess, sys, glob, shutil, time
style = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
cues = json.load(open(f"{HERE}/cues_{style}.json"))
AS = os.environ.get("ACESTEP_DIR", "/root/video-kit/src/ACE-Step-1.5"); PY = os.environ.get("ACESTEP_PY", "/root/video-kit/acestep-venv/bin/python")
WRAP = os.environ.get("ACESTEP_WRAP", os.path.join(HERE, "..", "..", "production-kit", "tools", "acestep_cpu.py"))
only = set(sys.argv[2:]); fails = 0
out = os.environ.get("CUES_OUT", f"{HERE}/{style}"); os.makedirs(out, exist_ok=True)
for c in cues:
    if only and c["name"] not in only: continue
    dst = f"{out}/{c['name']}.wav"
    if os.path.exists(dst): print("skip", dst); continue
    tmp = f"{out}/_tmp_{c['name']}"; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    toml = "\n".join([f'config_path = "acestep-v15-turbo"', 'device = "cpu"', 'thinking = false', 'use_cot_metas = false',
        'use_cot_caption = false', 'use_cot_lyrics = false', 'use_cot_language = false', 'offload_to_cpu = false',
        f'caption = "{c["caption"]}"', 'lyrics = "[Instrumental]"', 'instrumental = true', f'duration = {c.get("dur", 60)}',
        f'bpm = {c["bpm"]}', f'keyscale = "{c["key"]}"', 'timesignature = "4"', 'inference_steps = 8', f'seed = {c["seed"]}',
        'use_random_seed = false', 'batch_size = 1', f'save_dir = "{tmp}"', 'audio_format = "wav"'])
    open(f"{tmp}/c.toml", "w").write(toml)
    t = time.time(); r = subprocess.run([PY, WRAP, "-c", f"{tmp}/c.toml"], cwd=AS, capture_output=True, text=True)
    w = glob.glob(f"{tmp}/*.wav")
    if r.returncode or not w: print("FAIL", c["name"], r.returncode, r.stderr[-800:], flush=True); fails += 1; continue
    shutil.move(w[0], dst); shutil.rmtree(tmp); print(f"ok {c['name']} {time.time()-t:.0f}s", flush=True)
sys.exit(1 if fails else 0)
