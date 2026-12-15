"""Ocean-specific QA supplements existing film/visual QA. Low light is a warning, not proof of a bad film."""
import argparse, json, subprocess, sys
import numpy as np
ap=argparse.ArgumentParser()
ap.add_argument("film")
ap.add_argument("--manifest", required=True)
ap.add_argument("--out", required=True)
a=ap.parse_args()
f=json.load(open(a.manifest,encoding="utf8"))
raw=subprocess.check_output(["ffmpeg","-v","error","-i",a.film,"-vf","fps=2,scale=160:90,format=gray","-f","rawvideo","-pix_fmt","gray","-"])
n=len(raw)//14400
if not n: raise RuntimeError("no decoded frames")
g=np.frombuffer(raw,dtype=np.uint8).reshape(n,14400)/255.
mean=g.mean(axis=1); lit=(g>.12).mean(axis=1)
dark=np.flatnonzero((mean<.035)&(lit<.01))
# Keyframe-only ground clearance: does not establish mesh/terrain collision absence.
below=[{"id":id,"t":p[0],"y":p[2]} for id,b in f.get("blocking",{}).items() for p in b.get("path",[]) if p[2]<.8]
warnings=[]
if len(dark): warnings.append("very dark samples; review stills and contact sheet")
if below: warnings.append("path keyframes below clearance heuristic")
rep={"samples":n,"sample_fps":2,"mean_luma_min":round(float(mean.min()),4),
     "very_dark_seconds":[float(x)/2 for x in dark],"low_path_keyframes":below,
     "warnings":warnings,"verdict":"WARN" if warnings else "PASS_HEURISTICS_ONLY",
     "manual_review_required":["species anatomy","body/terrain intersections","subject visibility","particle density","CGI truth labels"]}
with open(a.out,"w",encoding="utf8") as o:json.dump(rep,o,indent=2)
print(json.dumps(rep));sys.exit(2 if warnings else 0)
