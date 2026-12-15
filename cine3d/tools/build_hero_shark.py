#!/usr/bin/env python3
"""Build the original Ocean V3 shark, offline, using only Python stdlib.
No third-party art, model, photograph or texture. Anatomical illustration, not a scan.
GLB: embedded PBR maps, vertex colors, continuous swimming morphs, head details.
"""
import hashlib, json, math as m, pathlib, struct, zlib
from math import sin, cos, pi
ROOT=pathlib.Path(__file__).resolve().parents[1]/"ocean/assets"
ROOT.mkdir(parents=True,exist_ok=True)
B=bytearray()
D={"asset":{"version":"2.0","generator":"Ocean V3 original procedural asset builder","copyright":"Original procedural geometry and textures; no third-party assets"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":"HeroShark","children":[]}],"meshes":[],"materials":[],"bufferViews":[],"accessors":[],"images":[],"textures":[],"samplers":[{"magFilter":9729,"minFilter":9987,"wrapS":10497,"wrapT":10497}]}
def view(data,target=None):
    while len(B)%4:B.append(0)
    o=len(B); B.extend(data)
    v={"buffer":0,"byteOffset":o,"byteLength":len(data)}
    if target:v["target"]=target
    D["bufferViews"].append(v)
    return len(D["bufferViews"])-1
def acc(rows,typ="VEC3",index=False,bounds=False):
    vals=[x for r in rows for x in r] if not index else rows
    n=len(rows); ncomp=1 if index else len(rows[0])
    data=struct.pack("<"+("I" if index else "f")*len(vals),*vals)
    a={"bufferView":view(data,34963 if index else 34962),"componentType":5125 if index else 5126,"count":n,"type":"SCALAR" if index else typ}
    if bounds:
        a["min"]=[min(r[i] for r in rows) for i in range(ncomp)]
        a["max"]=[max(r[i] for r in rows) for i in range(ncomp)]
    D["accessors"].append(a);return len(D["accessors"])-1
def png(n,fn):
    def chunk(t,x):return struct.pack(">I",len(x))+t+x+struct.pack(">I",zlib.crc32(t+x)&0xffffffff)
    raw=b"".join(b"\0"+bytes(c for x in range(n) for c in fn(x,y)) for y in range(n))
    return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",n,n,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(raw,9))+chunk(b"IEND",b"")
def height(x,y):return .25*sin(x*.84+sin(y*.25)*.8)+.17*cos(y*1.1+x*.22)+.12*sin(x*1.7+y*.79)
def enc(v):return max(0,min(255,round(v)))
def normal(x,y):
    a=(height(x+1,y)-height(x-1,y))*.14;b=(height(x,y+1)-height(x,y-1))*.14
    l=m.sqrt(a*a+b*b+1);return tuple(enc(127.5*(1+v/l)) for v in (-a,-b,1))
def rough(x,y):return (255,enc(126+32*sin(x*.11)*cos(y*.13)+21*height(x,y)),0)
for name,fn in [("Original micro-skin normals",normal),("Original roughness",rough)]:
    i=len(D["images"]);D["images"].append({"name":name,"mimeType":"image/png","bufferView":view(png(128,fn))});D["textures"].append({"source":i,"sampler":0})
def mat(name,color,roughness=.5,skin=False):
    p={"name":name,"doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":[*color,1],"metallicFactor":0,"roughnessFactor":roughness}}
    if skin:
        p["pbrMetallicRoughness"]["metallicRoughnessTexture"]={"index":1}
        p["normalTexture"]={"index":0,"scale":.23}
    D["materials"].append(p);return len(D["materials"])-1
SKIN=mat("Countershaded shark skin",[1,1,1],1,True)
DARK=mat("Gill slit",[.018,.028,.032],.85)
EYE=mat("Dark shark eye",[.012,.017,.020],.17)
MOUTH=mat("Subtle mouth crease",[.037,.048,.052],.68)
def norm(v):
    l=m.sqrt(sum(x*x for x in v));return tuple(x/max(l,1e-12) for x in v)
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def skincolor(y,z,ang=0):
    # linear RGB (dark slate dorsum, pale but not pure white belly)
    q=max(0,min(1,(y+.43)/.34));q=q*q*(3-2*q)
    dark=(.075,.117,.145);pale=(.48,.53,.53)
    noise=1+.075*sin(z*17+ang*9)*cos(z*24-ang*5)
    return tuple(max(.01,min(.78,(a*q+b*(1-q))*noise)) for a,b in zip(dark,pale))
def primitive(name,pos,idx,material,colors=None,uv=None,morph=True,parent=0):
    ns=[[0.,0.,0.] for _ in pos]
    for i in range(0,len(idx),3):
        a,b,c=idx[i:i+3];n=cross(sub(pos[b],pos[a]),sub(pos[c],pos[a]))
        for j in (a,b,c):
            for k in range(3):ns[j][k]+=n[k]
    attrs={"POSITION":acc(pos,bounds=True),"NORMAL":acc([norm(x) for x in ns])}
    if colors:attrs["COLOR_0"]=acc(colors)
    if uv:attrs["TEXCOORD_0"]=acc(uv,"VEC2")
    p={"attributes":attrs,"indices":acc(idx,index=True),"material":material}
    if morph:
        A=[];C=[]
        for x,y,z in pos:
            # wave grows posteriorly; all meshes share it so fins and body stay attached
            w=.34*max(0,min(1,(1.0-z)/3.4))**1.65;k=(z-1)*1.45
            A.append((w*cos(k),0,0));C.append((w*sin(k),0,0))
        p["targets"]=[{"POSITION":acc(A,bounds=True)},{"POSITION":acc(C,bounds=True)}]
    mesh={"name":name,"primitives":[p]}
    if morph:mesh["weights"]=[0,0]
    D["meshes"].append(mesh);D["nodes"].append({"name":name,"mesh":len(D["meshes"])-1})
    D["nodes"][parent].setdefault("children",[]).append(len(D["nodes"])-1)
# Cross-section table: z, horizontal radius, vertical radius, vertical center.
S=[(-2.30,.014,.025,.0),(-2.06,.065,.09,.0),(-1.65,.14,.18,.015),(-1.16,.25,.29,.025),(-.55,.42,.43,.03),(.05,.49,.51,.035),(.60,.45,.46,.02),(1.12,.35,.36,-.005),(1.60,.25,.24,-.035),(2.03,.12,.115,-.07),(2.28,.008,.012,-.085)]
def section(z):
    for i in range(len(S)-1):
        a,b=S[i],S[i+1]
        if z<=b[0]+1e-6:
            u=max(0,min(1,(z-a[0])/(b[0]-a[0])))
            # piecewise Catmull-Rom for gently changing cross sections
            p=S[max(0,i-1)];n=S[min(len(S)-1,i+2)]
            def cubic(k):
                x,y=a[k],b[k];s0=(y-p[k])*.5;s1=(n[k]-x)*.5
                return (2*u**3-3*u*u+1)*x+(u**3-2*u*u+u)*s0+(-2*u**3+3*u*u)*y+(u**3-u*u)*s1
            return max(.008,cubic(1)),max(.01,cubic(2)),cubic(3)
    return S[-1][1:]
def surface(z,a,offset=.0):
    rx,ry,y=section(z);return ((rx+offset)*cos(a),y+(ry+offset)*sin(a),z)
N=80;M=44;P=[];C=[];U=[];I=[]
for i in range(N+1):
    z=S[0][0]+(S[-1][0]-S[0][0])*i/N
    for j in range(M+1):
        a=2*pi*j/M;P.append(surface(z,a));C.append(skincolor(sin(a),z,a));U.append((j/M,i/N))
        if i<N and j<M:
            k=i*(M+1)+j;I.extend([k,k+1,k+M+1,k+1,k+M+2,k+M+1])
primitive("Continuous fusiform trunk",P,I,SKIN,C,U)
# Swept thick fins: elliptical sections along a curved span; not flat triangular plates.
def fin(name,stations,axis,side=1):
    pos=[];col=[];uv=[];idx=[];n=10
    for j,(cx,cy,cz,chord,thick) in enumerate(stations):
        for k in range(n+1):
            a=k/n*2*pi
            if axis=="vertical":p=(cx+thick*cos(a),cy,cz+chord*sin(a))
            else:p=(cx,cy+thick*cos(a),cz+chord*sin(a))
            pos.append(p);col.append(skincolor(.35 if axis=="vertical" else cos(a)*.4,p[2],a));uv.append((k/n,j/(len(stations)-1)))
            if j<len(stations)-1 and k<n:
                v=j*(n+1)+k;idx.extend([v,v+1,v+n+1,v+1,v+n+2,v+n+1] if (axis=="vertical") == (side<0) else [v,v+n+1,v+1,v+1,v+n+1,v+n+2])
    primitive(name,pos,idx,SKIN,col,uv)
fin("Swept dorsal",[(0,.39,-.12,.49,.10),(0,.65,-.16,.34,.07),(0,.94,-.32,.18,.037),(0,1.12,-.51,.006,.006)],"vertical")
for side in [-1,1]:
    fin("Pectoral "+str(side),[(side*.36,-.2,.65,.43,.095),(side*.68,-.26,.42,.35,.065),(side*1.04,-.39,.08,.23,.032),(side*1.38,-.48,-.25,.008,.006)],"horizontal",side)
    fin("Pelvic "+str(side),[(side*.16,-.17,-1.15,.24,.045),(side*.36,-.25,-1.30,.15,.025),(side*.57,-.36,-1.53,.007,.006)],"horizontal",side)
fin("Upper caudal",[(0,.02,-2.13,.23,.075),(0,.35,-2.30,.23,.05),(0,.71,-2.54,.16,.03),(0,.99,-2.72,.008,.005)],"vertical")
fin("Lower caudal",[(0,-.02,-2.13,.19,.07),(0,-.31,-2.27,.18,.043),(0,-.62,-2.48,.10,.025),(0,-.83,-2.60,.006,.004)],"vertical",-1)
fin("Second dorsal",[(0,.13,-1.54,.22,.047),(0,.29,-1.63,.11,.025),(0,.40,-1.78,.006,.005)],"vertical")
D["nodes"].append({"name":"HeadDetails","children":[]});head=len(D["nodes"])-1;D["nodes"][0]["children"].append(head)
def ellipsoid(name,center,radii,material):
    p=[];idx=[];M=16;N=10
    for i in range(N+1):
        a=pi*i/N
        for j in range(M+1):
            b=2*pi*j/M;p.append(tuple(c+r*v for c,r,v in zip(center,radii,(sin(a)*cos(b),cos(a),sin(a)*sin(b)))))
            if i<N and j<M:
                k=i*(M+1)+j;idx.extend([k,k+1,k+M+1,k+1,k+M+2,k+M+1])
    primitive(name,p,idx,material,morph=False,parent=head)
def strip(name,pts,width,material):
    p=[];idx=[]
    for i,(x,y,z) in enumerate(pts):
        p.extend([(x,y,z-width),(x,y,z+width)])
        if i<len(pts)-1:
            k=i*2;idx.extend([k,k+1,k+2,k+1,k+3,k+2])
    primitive(name,p,idx,material,morph=False,parent=head)
for side in [-1,1]:
    a=.14 if side==1 else pi-.14;eye=surface(1.52,a,.009)
    ellipsoid("Eye "+str(side),eye,(.032,.047,.055),EYE)
    for g in range(5):
        pts=[]
        for i in range(10):
            u=i/9;aa=.33-.94*u if side==1 else pi-(.33-.94*u);z=.82-g*.105-.055*sin(u*pi)
            pts.append(surface(z,aa,.007))
        strip("Gill "+str(side)+" "+str(g),pts,.009,DARK)
    pts=[surface(1.37+.61*i/12,(-.60-.32*i/12) if side==1 else pi+.60+.32*i/12,.009) for i in range(13)]
    strip("Closed mouth crease "+str(side),pts,.008,MOUTH)
while len(B)%4:B.append(0)
D["buffers"]=[{"byteLength":len(B)}]
j=json.dumps(D,separators=(",",":"),ensure_ascii=True).encode()
j+=b" "*((-len(j))%4)
glb=struct.pack("<4sII",b"glTF",2,12+8+len(j)+8+len(B))+struct.pack("<I4s",len(j),b"JSON")+j+struct.pack("<I4s",len(B),b"BIN\0")+B
p=ROOT/"hero-shark-v3.glb";p.write_bytes(glb)
meta={"schema":1,"assets":{"hero_shark_v3":{"file":p.name,"sha256":hashlib.sha256(glb).hexdigest(),"bytes":len(glb),"license":"original procedural asset; no third-party content","source":"tools/build_hero_shark.py","kind":"shark","facing":"+Z","head":"HeadDetails","morphs":2,"triangles":sum(D["accessors"][x["primitives"][0]["indices"]]["count"]//3 for x in D["meshes"])}}}
(ROOT/"hero-assets.json").write_text(json.dumps(meta,indent=2)+"\n")
print(json.dumps(meta))
