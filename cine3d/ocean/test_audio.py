import pathlib, sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"tools"))
from ocean_audio import NAMES, cue
import numpy as np
for name in sorted(NAMES):
    a=cue(name,2)
    assert len(a)==96000 and np.isfinite(a).all()
    assert np.max(np.abs(a))<=.721 and np.max(np.abs(a))>.1
    assert np.array_equal(a,cue(name,2))
print("PASS: eight deterministic synthetic audio cues; not mix/film QA")
