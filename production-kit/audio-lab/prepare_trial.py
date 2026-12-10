"""Create and patch an isolated COPY of a full Lemo-Opuscar checkout."""
import argparse, hashlib, shutil, tarfile
from pathlib import Path
SKIP={".git",".venv","node_modules","__pycache__"}
BLOCK="""

## Optional: auditable local-only audio
When the owner requests the Local Audio Lab, use the project's silent H.264 picture at picture lock. Read
`tools/local-audio/GUIDE.md` and run its manifest-based opt-in workflow. Use the existing Kokoro files and
runtime plus the existing FFmpeg. Do not use an online service or install a second TTS stack automatically.
Keep style files and original project outputs intact. This optional workflow does not alter the style registry.
"""
def digest(p):
    if p.is_symlink(): return ("link",str(p.readlink()))
    with p.open("rb") as f: return ("file",hashlib.file_digest(f,"sha256").hexdigest())
def inventory(p):
    return {f.relative_to(p).as_posix():digest(f) for f in p.rglob("*") if f.is_symlink() or f.is_file()}
def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("--source",type=Path,required=True)
    a.add_argument("--trial",type=Path,required=True)
    a.add_argument("--backup",type=Path,required=True)
    opt=a.parse_args()
    s,t,b=map(lambda p:p.resolve(),(opt.source,opt.trial,opt.backup))
    if not s.is_dir() or any(not (s/p).is_file() for p in ["AGENTS.md","core/tts/tts.py","core/render/mux.sh","plugin/skills/lemo-opuscar/SKILL.md"]):
        a.error("Point --source at the full Lemo-Opuscar library, not the plugin stub")
    if s==t or t.is_relative_to(s) or b.is_relative_to(s) or b.is_relative_to(t) or t.exists() or b.exists() or b.suffixes[-2:]!=[".tar",".gz"]:
        a.error("Trial and backup must be new, separate paths outside the original library")
    count=len([p for p in (s/"styles").glob("*/style.json") if not p.parent.name.startswith("_")])
    if not count: a.error("No style registry found")
    baseline=inventory(s/"styles")
    shutil.copytree(s,t,symlinks=True,ignore=lambda path,names:set(names)&SKIP)
    if baseline!=inventory(t/"styles"): raise RuntimeError("Style copy mismatch; no patch applied")
    with tarfile.open(b,"x:gz",compresslevel=1) as f: f.add(t,arcname=t.name)
    with tarfile.open(b,"r:gz") as f:
        archived={x.name.split("/styles/",1)[1]:x for x in f if "/styles/" in x.name and (x.isfile() or x.issym())}
        if archived.keys()!=baseline.keys(): raise RuntimeError("Backup files mismatch")
        for k,m in archived.items():
            d=("link",m.linkname) if m.issym() else ("file",hashlib.file_digest(f.extractfile(m),"sha256").hexdigest())
            if d!=baseline[k]: raise RuntimeError("Backup style checksum mismatch: "+k)
    dst=t/"tools/local-audio"
    skill=t/"plugin/skills/lemo-opuscar/SKILL.md"
    if dst.exists() or dst.is_symlink() or skill.is_symlink() or (t/"tools").is_symlink():
        raise RuntimeError("Conflicting/symlinked integration path; no patch applied")
    dst.mkdir()
    for f in ("mix_local.py","GUIDE.md"): shutil.copy2(Path(__file__).with_name(f),dst/f)
    with skill.open("a",encoding="utf-8") as w: w.write(BLOCK)
    if baseline!=inventory(t/"styles") or baseline!=inventory(s/"styles"):
        raise RuntimeError("Style inventory changed")
    print(f"Ready: {count} unchanged styles. Trial={t}; pre-change backup={b}.")
if __name__=="__main__": main()
