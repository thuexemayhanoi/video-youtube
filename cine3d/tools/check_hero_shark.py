#!/usr/bin/env python3
"""Structural validation of the generated local GLB. No claim of visual/anatomical approval."""
import hashlib,json,pathlib,struct
root=pathlib.Path(__file__).resolve().parents[1]/"ocean/assets"
r=json.loads((root/"hero-assets.json").read_text())["assets"]["hero_shark_v3"]
b=(root/r["file"]).read_bytes()
magic,v,total=struct.unpack_from("<4sII",b)
assert magic==b"glTF" and v==2 and total==len(b)==r["bytes"]
assert hashlib.sha256(b).hexdigest()==r["sha256"]
n,t=struct.unpack_from("<I4s",b,12)
assert t==b"JSON"
j=json.loads(b[20:20+n]);size,typ=struct.unpack_from("<I4s",b,20+n)
assert typ==b"BIN\0" and size==len(b)-(28+n)
assert j["buffers"][0]["byteLength"]<=size
assert all("uri" not in x for x in j["buffers"]+j["images"])
assert any(x.get("name")=="HeadDetails" for x in j["nodes"])
for v in j["bufferViews"]:
    assert v.get("byteOffset",0)%4==0 and v.get("byteOffset",0)+v["byteLength"]<=size
widths={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}
for x in j["accessors"]:
    v=j["bufferViews"][x["bufferView"]]
    assert x["count"]>0 and x["count"]*widths[x["type"]]*4<=v["byteLength"]
for mesh in j["meshes"]:
    for p in mesh["primitives"]:
        a=j["accessors"][p["attributes"]["POSITION"]]
        assert a["count"]>=3
        ix=j["accessors"][p["indices"]];iv=j["bufferViews"][ix["bufferView"]]
        indices=struct.unpack_from("<"+"I"*ix["count"],b,28+n+iv.get("byteOffset",0))
        assert max(indices)<a["count"] and ix["count"]%3==0
        for m in p.get("targets",[]): assert j["accessors"][m["POSITION"]]["count"]==a["count"]
assert sum(bool(p.get("targets")) for m in j["meshes"] for p in m["primitives"])>=8
assert len(j["images"])==2
print(json.dumps({"status":"PASS_GLB_STRUCTURE","bytes":len(b),"sha256":r["sha256"],"triangles":r["triangles"],"meshes":len(j["meshes"]),"visual_review":"PENDING"}))
