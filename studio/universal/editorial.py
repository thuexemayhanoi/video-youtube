#!/usr/bin/env python3
"""Detect scene cuts, export editable OTIO timeline; no automatic edits or uploads."""
import argparse,json,pathlib,subprocess
from fractions import Fraction
import opentimelineio as otio
from scenedetect import detect, ContentDetector

def analyze(video,out,threshold=27):
    video=pathlib.Path(video).resolve()
    if not video.is_file():raise ValueError("missing video")
    if not 5<=threshold<=80:raise ValueError("invalid threshold")
    p=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-count_frames","-show_entries","stream=avg_frame_rate,r_frame_rate,nb_read_frames","-of","json",str(video)]))["streams"][0]
    rate=Fraction(p["avg_frame_rate"])
    if rate<=0 or rate>120 or rate!=Fraction(p["r_frame_rate"]):raise ValueError("requires a constant frame rate video")
    fps=float(rate);n=int(p["nb_read_frames"])
    if n<=0 or n/fps>3600:raise ValueError("unsupported duration")
    scenes=detect(str(video),ContentDetector(threshold=threshold,min_scene_len=max(2,round(fps*.4))),start_in_scene=True)
    bounds=sorted({0,n,*[max(0,min(n,s.get_frames())) for s,_ in scenes]})
    timeline=otio.schema.Timeline(name=video.stem)
    track=otio.schema.Track(name="Detected cuts",kind=otio.schema.TrackKind.Video)
    timeline.tracks.append(track)
    def rt(frames):return otio.opentime.RationalTime(frames,fps)
    def span(start,length):return otio.opentime.TimeRange(rt(start),rt(length))
    out=pathlib.Path(out);out.mkdir()
    relative=__import__('os').path.relpath(video,out.resolve())
    clips=[]
    for i,(a,b) in enumerate(zip(bounds,bounds[1:])):
        if b<=a:continue
        clip=otio.schema.Clip(name=f"Shot {i+1:03}",media_reference=otio.schema.ExternalReference(target_url=relative,available_range=span(0,n)),source_range=span(a,b-a))
        track.append(clip);clips.append({"shot":i+1,"start_frame":a,"end_frame":b,"seconds":round((b-a)/fps,3)})
    if sum(x["end_frame"]-x["start_frame"] for x in clips)!=n:raise ValueError("timeline coverage failed")
    dest=out/"timeline.otio";otio.adapters.write_to_file(timeline,str(dest))
    check=otio.adapters.read_from_file(str(dest))
    assert abs(check.duration().rescaled_to(fps).value-n)<.001
    report={"status":"PASS_TIMELINE","fps":fps,"frames":n,"shots":clips,"note":"Detected cuts are heuristic. Review transitions and narrative manually. Media is referenced, not embedded."}
    (out/"report.json").write_text(json.dumps(report,indent=2),encoding="utf8")
    return report

if __name__=="__main__":
    ap=argparse.ArgumentParser();ap.add_argument("video");ap.add_argument("out");ap.add_argument("--threshold",type=float,default=27);a=ap.parse_args()
    print(json.dumps(analyze(a.video,a.out,a.threshold)))
