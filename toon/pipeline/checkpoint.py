"""Update one row of toon/CHECKPOINT.md (one row per episode id; added if missing).
usage: python toon/pipeline/checkpoint.py <ID> <status> [qa] [runtime] [drive_url]"""
import datetime, json, os, re, sys
P = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "CHECKPOINT.md")
eid, status = sys.argv[1], sys.argv[2]; qa, rt, drive = (sys.argv[3:6] + ["—"] * 3)[:3]
style = next((r["Preset slug"] for r in json.load(open(os.path.join(os.path.dirname(P), "matrix.json"))) if r["ID"] == eid), "")
row = f"| {eid} | {style} | {status} | {qa} | {rt} | {drive} | {datetime.datetime.now(datetime.timezone.utc):%Y-%m-%d %H:%M}Z |"
L = open(P).read().splitlines(); i = next((k for k, l in enumerate(L) if l.startswith(f"| {eid} |")), None)
if i is None:
    last = max(k for k, l in enumerate(L) if l.startswith("|")); L.insert(last + 1, row)
else: L[i] = row
open(P, "w").write("\n".join(L) + "\n"); print(row)
