"""Thánh Gióng: bamboo grove at the edge of a village field at dawn, the iron horse, fire breath.
Three looks on one layout (tests only, not Master Matrix styles):
  cinematic — Poly Haven PBR, misty dawn HDRI, warm low sun as rim
  lacquer   — Vietnamese lacquer painting (sơn mài): black ground, cinnabar red, gold leaf, glossy
  dongho    — Đông Hồ woodblock print: flat emission colours on điệp paper, black Freestyle lines
Layout: actor at the origin facing -Y; grove behind (+Y); horse at HORSE_AT facing -Y.
"""
import bpy, bmesh, math, os, random
import scene_lib as L
from mathutils import Vector, Matrix

HORSE_AT = (-0.6, 9.0, 0.0)
HORSE_H = 3.4                          # rearing height (m) of the scaled statue
GRIP = (-0.62, -0.08)                  # x, y of the bamboo Gióng pulls out (his right hand side: -X)
ANCHORS = {"seat_hip": (0, 0, 1.13), "horse": HORSE_AT}

PALETTE = {  # Đông Hồ mineral colours
    "paper": (0.93, 0.87, 0.74), "red": (0.72, 0.12, 0.07), "yellow": (0.93, 0.70, 0.18),
    "green": (0.16, 0.42, 0.25), "indigo": (0.13, 0.20, 0.36), "black": (0.05, 0.04, 0.035), "brown": (0.42, 0.24, 0.12),
    "skin": (0.95, 0.74, 0.55),
}
LOOK = {"name": "cinematic"}


# ---------- materials per look ----------
def emit_flat(name, rgb, grain=0.0):
    """Flat print colour (dongho): emission, optional paper grain."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links
    for x in list(n): n.remove(x)
    o = n.new("ShaderNodeOutputMaterial"); e = n.new("ShaderNodeEmission"); e.inputs[0].default_value = (*rgb, 1)
    e.inputs[1].default_value = 1.0; l.new(e.outputs[0], o.inputs[0])
    if grain:
        tc = n.new("ShaderNodeTexCoord"); nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 60
        nz.inputs["Detail"].default_value = 8; l.new(tc.outputs["Object"], nz.inputs["Vector"])
        mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = grain
        mix.inputs[6].default_value = (*rgb, 1); l.new(nz.outputs["Fac"], mix.inputs[7]); l.new(mix.outputs[2], e.inputs[0])
    return m


def lacquer(name, rgb, gold=0.0, rough=0.12):
    """Sơn mài: glossy coat over a base, optional gold-leaf flakes (voronoi cells)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links
    b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = 0.35
    b.inputs["Coat Weight"].default_value = 1.0; b.inputs["Coat Roughness"].default_value = rough
    if gold:
        tc = n.new("ShaderNodeTexCoord"); v = n.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 14
        l.new(tc.outputs["Object"], v.inputs["Vector"])
        nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3.0; l.new(tc.outputs["Object"], nz.inputs["Vector"])
        mt = n.new("ShaderNodeMath"); mt.operation = "GREATER_THAN"; mt.inputs[1].default_value = 1 - gold
        mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
        l.new(v.outputs["Color"], mul.inputs[0]); l.new(nz.outputs["Fac"], mul.inputs[1]); l.new(mul.outputs[0], mt.inputs[0])
        mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs[6].default_value = (*rgb, 1)
        mix.inputs[7].default_value = (1.0, 0.72, 0.30, 1); l.new(mt.outputs[0], mix.inputs[0]); l.new(mix.outputs[2], b.inputs["Base Color"])
        l.new(mt.outputs[0], b.inputs["Metallic"])
    return m


def mat(role):
    """One material per role, chosen by the active look."""
    lk = LOOK["name"]; P = PALETTE
    if lk == "dongho":
        rgb = {"ground": P["paper"], "bamboo": P["green"], "node": P["black"], "leaf": P["green"], "rock": P["brown"],
               "iron": P["black"], "mound": P["brown"]}[role]
        return emit_flat("dh_" + role, rgb, grain=0.25 if role in ("ground",) else 0.12)
    if lk == "lacquer":
        return {"ground": lambda: lacquer("lq_ground", (0.012, 0.008, 0.006), gold=0.06),
                "bamboo": lambda: lacquer("lq_bamboo", (0.75, 0.48, 0.14), gold=0.5, rough=0.08),
                "node": lambda: lacquer("lq_node", (0.30, 0.03, 0.02)),
                "leaf": lambda: lacquer("lq_leaf", (0.55, 0.05, 0.03), gold=0.25),
                "rock": lambda: lacquer("lq_rock", (0.05, 0.02, 0.015), gold=0.1),
                "iron": lambda: lacquer("lq_iron", (0.06, 0.04, 0.03), gold=0.45, rough=0.06),
                "mound": lambda: lacquer("lq_mound", (0.08, 0.02, 0.01), gold=0.05)}[role]()
    return {"ground": lambda: L.pbr("ground", "forest_leaves_02", scale=40, tint=(0.50, 0.62, 0.32), bump=0.5),
            "bamboo": lambda: L.pbr("bamboo", "bamboo_veneer", scale=0.6, tint=(0.55, 0.78, 0.30), bump=0.2),
            "node": lambda: L.flat("node", (0.18, 0.20, 0.08), 0.6),
            "leaf": lambda: leaf_mat(),
            "rock": lambda: L.flat("rock", (0.25, 0.24, 0.20), 0.9),
            "iron": lambda: iron_mat(),
            "mound": lambda: L.pbr("mound", "forest_leaves_02", scale=4, tint=(0.45, 0.36, 0.26), bump=0.8)}[role]()


def leaf_mat():
    m = bpy.data.materials.new("leaf"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.20, 0.36, 0.08, 1); b.inputs["Roughness"].default_value = 0.55
    b.inputs["Subsurface Weight"].default_value = 0.0; b.inputs["Transmission Weight"].default_value = 0.25
    return m


def iron_mat():
    """Cast iron with glowing cracks (voronoi distance-to-edge) — the horse is alive inside."""
    m = L.pbr("iron", "rusty_metal_02", scale=3, tint=(0.10, 0.09, 0.085), rough_mul=0.9, bump=0.8)
    nt = m.node_tree; n = nt.nodes; l = nt.links; b = n["Principled BSDF"]; b.inputs["Metallic"].default_value = 0.7
    tc = n.new("ShaderNodeTexCoord"); v = n.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"
    v.inputs["Scale"].default_value = 5.0; l.new(tc.outputs["Object"], v.inputs["Vector"])
    cr = n.new("ShaderNodeMapRange"); cr.inputs["From Min"].default_value = 0.0; cr.inputs["From Max"].default_value = 0.05
    cr.inputs["To Min"].default_value = 1.0; cr.inputs["To Max"].default_value = 0.0; l.new(v.outputs["Distance"], cr.inputs["Value"])
    b.inputs["Emission Color"].default_value = (1.0, 0.38, 0.06, 1); l.new(cr.outputs[0], b.inputs["Emission Strength"])
    cr.inputs["To Min"].default_value = 3.0
    return m


# ---------- geometry ----------
def stalk(name, base, height, r, lean, rnd, m_b, m_n, segs=0.42):
    """Bamboo culm with node rings; returns the object (origin at the base)."""
    bm = bmesh.new(); n_seg = int(height / segs); ring = 10
    prev = None
    for i in range(n_seg + 1):
        z = i * segs; rr = r * (1 - 0.35 * z / height)
        for k in (0, 1) if i else (0,):
            zz = z + (0.02 if k else 0); rad = rr * (1.08 if k == 0 and i else 1.0)
            cur = [bm.verts.new((rad * math.cos(a * 2 * math.pi / ring), rad * math.sin(a * 2 * math.pi / ring), zz)) for a in range(ring)]
            if prev:
                for a in range(ring):
                    bm.faces.new((prev[a], prev[(a + 1) % ring], cur[(a + 1) % ring], cur[a]))
            prev = cur
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(m_b); me.materials.append(m_n)
    for p in me.polygons:                         # node rings: the short (2 cm) bands only
        zs = [me.vertices[v].co.z for v in p.vertices]
        if max(zs) - min(zs) < 0.03: p.material_index = 1
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cylinder_project(); bpy.ops.object.mode_set(mode="OBJECT")
    o.select_set(False); bpy.ops.object.shade_smooth()
    o.location = base; o.rotation_euler = (lean[0], lean[1], rnd.uniform(0, 6.28))
    return o


def leaf_cluster(m_leaf, rnd, n=70):
    bm = bmesh.new()
    for _ in range(n):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.2))).normalized()
        base = d * rnd.uniform(0.05, 0.55); ln = rnd.uniform(0.16, 0.26); w = ln * 0.12
        tip = base + Vector((d.x, d.y, d.z - 0.6)).normalized() * ln
        side = d.cross(Vector((0, 0, 1))).normalized() * w
        mid = (base + tip) / 2 + Vector((0, 0, -0.02))
        vs = [bm.verts.new(base), bm.verts.new(mid + side), bm.verts.new(tip), bm.verts.new(mid - side)]
        bm.faces.new(vs)
    me = bpy.data.meshes.new("leaves"); bm.to_mesh(me); bm.free(); me.materials.append(m_leaf); return me


def no_ink():
    c = bpy.data.collections.get("no_ink")
    if c is None: c = bpy.data.collections.new("no_ink"); bpy.context.scene.collection.children.link(c)
    return c


def grove(rnd, m_b, m_n, me_leaf, n=46):
    stalks = []; ni = no_ink()
    for i in range(n):
        while True:
            x, y = rnd.uniform(-4.5, 7.5), rnd.uniform(1.2, 9.0)
            if not (y > 5.0 and x > -3.6): break          # keep the horse clearing and the S3 camera lane open
        h = rnd.uniform(6.5, 10.5); r = rnd.uniform(0.045, 0.075)
        lean = (rnd.uniform(-0.08, 0.08), rnd.uniform(-0.12, 0.04))
        s = stalk(f"bamboo{i:02d}", (x, y, 0), h, r, lean, rnd, m_b, m_n); stalks.append(s)
        for j in range(rnd.randint(6, 10)):
            z = h * rnd.uniform(0.45, 1.0); c = bpy.data.objects.new(f"lv{i:02d}_{j}", me_leaf)
            ni.objects.link(c); c.parent = s
            a = rnd.uniform(0, 6.28); c.location = (0.35 * math.cos(a), 0.35 * math.sin(a), z)
            c.rotation_euler = (rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), a); c.scale = (rnd.uniform(0.9, 1.6),) * 3
    return stalks


BASE_TOP = [None]


def horse(m_iron):
    root = L.append_model("horse_statue_01", res="2k")
    for o in root.children:                           # drop the display base (its own material slot)
        if o.type != "MESH": continue
        bi = [i for i, sl in enumerate(o.material_slots) if sl.material and "base" in sl.material.name]
        if bi:
            BASE_TOP[0] = max((o.matrix_world @ o.data.vertices[v].co).z
                              for p in o.data.polygons if p.material_index in bi for v in p.vertices)
            bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
            top = BASE_TOP[0] + 0.0025                    # the plate's upper face is in the horse material
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in bi or
                                       (f.normal.z > 0.9 and all(v.co.z < top for v in f.verts))], context="FACES")
            BASE_TOP[0] = 0.0178                          # the plate top is sculpted (up to 0.0184): sink it; hooves go ~8 cm into the soil
            bm.to_mesh(o.data); bm.free()
    meshes = [o for o in root.children if o.type == "MESH"]
    for o in meshes:
        o.data.materials.clear(); o.data.materials.append(m_iron)
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shade_smooth(); o.select_set(False)
    bpy.context.view_layer.update()
    zs = [(o.matrix_world @ v.co) for o in meshes for v in o.data.vertices]
    zmin = min(p.z for p in zs); zmax = max(p.z for p in zs); s = HORSE_H / (zmax - zmin)
    # mouth: most forward (-X in statue space) vertex among the top 30 %
    top = [p for p in zs if p.z > zmax - 0.3 * (zmax - zmin)]; mouth = min(top, key=lambda p: p.x)
    root.scale = (s,) * 3; root.rotation_euler = (0, 0, math.radians(90))
    root.location = (HORSE_AT[0], HORSE_AT[1], -(BASE_TOP[0] if BASE_TOP[0] is not None else zmin) * s - 0.01)
    bpy.context.view_layer.update()
    mw = root.matrix_world @ mouth
    return root, Vector(mw)


def fire_volume_mat():
    """Emission-only volume (no scattering: cheap on CPU) shaped by animated 4D noise along the cone."""
    m = bpy.data.materials.new("fire_vol"); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links
    for x in list(n): n.remove(x)
    o = n.new("ShaderNodeOutputMaterial"); tc = n.new("ShaderNodeTexCoord")
    nz = n.new("ShaderNodeTexNoise"); nz.noise_dimensions = "4D"; nz.inputs["Scale"].default_value = 6.0
    nz.inputs["Detail"].default_value = 10; nz.inputs["Roughness"].default_value = 0.62; nz.inputs["Distortion"].default_value = 0.4
    l.new(tc.outputs["Generated"], nz.inputs["Vector"])
    nz.inputs["W"].driver_add("default_value").driver.expression = "frame/24*3.0"
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sep.inputs[0])
    rad = n.new("ShaderNodeVectorMath"); rad.operation = "DISTANCE"; l.new(tc.outputs["Generated"], rad.inputs[0])
    rad.inputs[1].default_value = (0.5, 0.5, 0.08); l.new(tc.outputs["Generated"], rad.inputs[0])   # hot spot at the mouth
    rf = n.new("ShaderNodeMapRange"); l.new(rad.outputs["Value"], rf.inputs["Value"])   # core hot, edges cool
    rf.inputs["From Min"].default_value = 0.0; rf.inputs["From Max"].default_value = 0.85
    rf.inputs["To Min"].default_value = 1.0; rf.inputs["To Max"].default_value = 0.0
    fade = n.new("ShaderNodeMapRange"); l.new(sep.outputs["Z"], fade.inputs["Value"])   # hot at the mouth, dying at the tip
    fade.inputs["From Min"].default_value = 0.05; fade.inputs["From Max"].default_value = 0.9
    fade.inputs["To Min"].default_value = 1.0; fade.inputs["To Max"].default_value = 0.0
    mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; l.new(nz.outputs["Fac"], mul.inputs[0]); l.new(fade.outputs[0], mul.inputs[1])
    mul2 = n.new("ShaderNodeMath"); mul2.operation = "MULTIPLY"; l.new(mul.outputs[0], mul2.inputs[0]); l.new(rf.outputs[0], mul2.inputs[1])
    pw = n.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 0.6; l.new(mul2.outputs[0], pw.inputs[0])
    ramp = n.new("ShaderNodeValToRGB"); l.new(pw.outputs[0], ramp.inputs[0]); cr = ramp.color_ramp
    cr.elements[0].position = 0.30; cr.elements[0].color = (0, 0, 0, 1)
    cr.elements[1].position = 0.72; cr.elements[1].color = (1.0, 0.66, 0.16, 1)
    e = cr.elements.new(0.40); e.color = (0.60, 0.03, 0.0, 1); e = cr.elements.new(0.53); e.color = (1.0, 0.28, 0.0, 1)
    em = n.new("ShaderNodeEmission"); em.inputs[1].default_value = 22; l.new(ramp.outputs[0], em.inputs[0])
    ab = n.new("ShaderNodeVolumeAbsorption"); ab.inputs["Color"].default_value = (0.02, 0.01, 0.005, 1)   # smoke-dark body
    dn = n.new("ShaderNodeMapRange"); l.new(pw.outputs[0], dn.inputs["Value"]); dn.inputs["From Min"].default_value = 0.25
    dn.inputs["From Max"].default_value = 0.5; dn.inputs["To Max"].default_value = 12.0; l.new(dn.outputs[0], ab.inputs["Density"])
    ad = n.new("ShaderNodeAddShader"); l.new(em.outputs[0], ad.inputs[0]); l.new(ab.outputs[0], ad.inputs[1])
    l.new(ad.outputs[0], o.inputs["Volume"]); return m


def fire(at, direction):
    """Fire breath: two stretched cones with animated 4D noise emission + a flickering light."""
    m = bpy.data.materials.new("fire"); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links
    for x in list(n): n.remove(x)
    o = n.new("ShaderNodeOutputMaterial"); tc = n.new("ShaderNodeTexCoord")
    nz = n.new("ShaderNodeTexNoise"); nz.noise_dimensions = "4D"; nz.inputs["Scale"].default_value = 3.5
    nz.inputs["Detail"].default_value = 6; l.new(tc.outputs["Generated"], nz.inputs["Vector"])
    d = nz.inputs["W"].driver_add("default_value").driver; d.expression = "frame/24*2.4"
    grad = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], grad.inputs[0])
    mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; l.new(nz.outputs["Fac"], mul.inputs[0]); l.new(grad.outputs["Z"], mul.inputs[1])
    ramp = n.new("ShaderNodeValToRGB"); l.new(mul.outputs[0], ramp.inputs[0])
    ramp.color_ramp.elements[0].position = 0.18; ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    lq = LOOK["name"] == "lacquer"                    # sơn mài: cinnabar and gold leaf instead of hot white
    ramp.color_ramp.elements[1].position = 0.55; ramp.color_ramp.elements[1].color = (0.95, 0.62, 0.12, 1) if lq else (1.0, 0.62, 0.15, 1)
    e = ramp.color_ramp.elements.new(0.32); e.color = (0.55, 0.03, 0.0, 1) if lq else (0.9, 0.12, 0.01, 1)
    em = n.new("ShaderNodeEmission"); em.inputs[1].default_value = 0.9 if LOOK["name"] == "lacquer" else 5
    l.new(ramp.outputs[0], em.inputs[0])
    tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    a = n.new("ShaderNodeMath"); a.operation = "GREATER_THAN"; a.inputs[1].default_value = 0.26; l.new(mul.outputs[0], a.inputs[0])
    l.new(a.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
    if LOOK["name"] == "cinematic": m = fire_volume_mat()
    objs = []
    for i, (ln, r) in enumerate([(2.6, 0.55), (1.8, 0.32)] if LOOK["name"] != "cinematic" else [(4.2, 0.5)]):
        if LOOK["name"] == "cinematic":       # ellipsoid plume: soft edges on every side; generated z=0 at the mouth
            bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0); c = bpy.context.object
            c.scale = (r, r, ln / 2); bpy.ops.object.transform_apply(scale=True)
        else:
            bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.04, radius2=r, depth=ln, location=(0, 0, 0)); c = bpy.context.object
        c.name = f"fire{i}"; c.data.materials.append(m)
        c.rotation_euler = Vector(direction).to_track_quat("Z", "Y").to_euler()
        c.location = Vector(at) + Vector(direction).normalized() * (ln / 2 - (0.25 if LOOK["name"] == "cinematic" else -0.05)); objs.append(c)
        bpy.ops.object.shade_smooth()
    bpy.ops.object.light_add(type="POINT", location=Vector(at) + Vector(direction).normalized() * 1.0)
    lt = bpy.context.object; lt.name = "fire_light"; lt.data.color = (1.0, 0.45, 0.12); lt.data.shadow_soft_size = 0.4
    dr = lt.data.driver_add("energy").driver; dr.expression = "2600*(0.8+0.2*sin(frame*1.7)*sin(frame*0.53))"
    objs.append(lt); return objs


def hills(look, rnd=None):
    """Far ring of low hills (aerial perspective faked in the material) so the horizon is not a hard edge."""
    rnd = random.Random(9); bm = bmesh.new(); n = 160; R = 140
    ring = []
    for i in range(n):
        a = i * 2 * math.pi / n; h = 6 + 9 * abs(math.sin(a * 3.1)) * rnd.uniform(0.6, 1.0) + rnd.uniform(0, 3)
        ring.append((bm.verts.new((R * math.cos(a), R * math.sin(a), -1)), bm.verts.new((R * math.cos(a), R * math.sin(a), h))))
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]; bm.faces.new((a[0], b[0], b[1], a[1]))
    me = bpy.data.meshes.new("hills"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("hills", me); bpy.context.scene.collection.objects.link(o); o.location = (0, 10, 0)
    col = {"cinematic": (0.42, 0.45, 0.50), "lacquer": (0.03, 0.01, 0.005), "dongho": PALETTE["green"]}[look]
    m = emit_flat("hills_" + look, col) if look != "lacquer" else lacquer("hills_lq", col, gold=0.04)
    if look == "cinematic":
        e = m.node_tree.nodes["Emission"]; e.inputs[1].default_value = 0.55
    o.data.materials.append(m)
    if look in ("dongho", "lacquer"): o.hide_render = True   # paper / black lacquer void, no horizon
    return o


# ---------- build ----------
def build(sc, look="cinematic", seed=3):
    LOOK["name"] = look; rnd = random.Random(seed)
    ground = mat("ground")
    bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 10, 0)); g = bpy.context.object; g.name = "ground"
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.smart_project(); bpy.ops.object.mode_set(mode="OBJECT")
    g.data.materials.append(ground)
    m_b, m_n, m_leaf = mat("bamboo"), mat("node"), mat("leaf")
    me_leaf = leaf_cluster(m_leaf, rnd)
    grove(rnd, m_b, m_n, me_leaf)
    # the bamboo Gióng uproots: right beside him, a small mound at its foot
    hero = stalk("hero_bamboo", (GRIP[0], GRIP[1], 0), 7.2, 0.07, (0, 0, 0), rnd, m_b, m_n)
    for j in range(7):
        c = bpy.data.objects.new(f"hero_lv{j}", me_leaf); no_ink().objects.link(c); c.parent = hero
        a = j * 0.9; c.location = (0.3 * math.cos(a), 0.3 * math.sin(a), 4.0 + j * 0.45); c.scale = (1.3,) * 3
    # root clump: comes out of the soil with the culm
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.26, location=(GRIP[0], GRIP[1], 0.02)); rc = bpy.context.object
    rc.name = "hero_roots"; rc.scale = (1.0, 1.0, 0.7); rc.data.materials.append(mat("mound"))
    dsp = rc.modifiers.new("lumps", "DISPLACE"); tx = bpy.data.textures.new("lumps", "CLOUDS"); tx.noise_scale = 0.12; dsp.texture = tx; dsp.strength = 0.12
    rc.parent = hero; rc.matrix_parent_inverse = hero.matrix_world.inverted()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.42, location=(GRIP[0], GRIP[1], -0.26)); md = bpy.context.object
    md.name = "hero_mound"; md.scale = (1, 1, 0.55); md.data.materials.append(mat("mound"))
    rocks = L.append_model("rock_moss_set_01", (-3.4, 2.8, 0), rot=(0, 0, 40), scale=1.0)
    rk = mat("rock") if look != "cinematic" else None
    for o in rocks.children:
        if rk and o.type == "MESH": o.data.materials.clear(); o.data.materials.append(rk)
    hroot, mouth = horse(mat("iron"))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(HORSE_AT[0] + 0.1, HORSE_AT[1] + 0.9, -0.12))
    hm = bpy.context.object; hm.name = "horse_mound"; hm.scale = (1.5, 1.9, 0.22); hm.data.materials.append(mat("mound"))
    hills(look)
    fdir = Vector((0.0, -1.0, 0.25))
    fire(mouth, fdir)
    ANCHORS["mouth"] = tuple(mouth); ANCHORS["hero"] = hero.name; ANCHORS["horse_root"] = hroot.name
    lights(sc, look)
    return ANCHORS


def lights(sc, look):
    wd = bpy.data.worlds.new("w_" + look); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes["Background"]
    if look == "cinematic":
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(os.path.join(L.PH, "hdris", "kloofendal_misty_morning_puresky_2k.hdr"))
        mp = nt.nodes.new("ShaderNodeMapping"); tc = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], env.inputs[0])
        mp.inputs["Rotation"].default_value[2] = math.radians(200)
        warm = nt.nodes.new("ShaderNodeMix"); warm.data_type = "RGBA"; warm.blend_type = "MULTIPLY"; warm.inputs[0].default_value = 1
        warm.inputs[7].default_value = (1.0, 0.80, 0.62, 1)                     # dawn: warm, low, dramatic
        nt.links.new(env.outputs[0], warm.inputs[6]); nt.links.new(warm.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = 0.42
        bpy.ops.object.light_add(type="SUN", location=(0, 20, 6)); s = bpy.context.object; s.name = "sun"
        s.data.energy = 5.5; s.data.color = (1.0, 0.66, 0.38); s.data.angle = math.radians(2)
        s.rotation_euler = (math.radians(-78), 0, math.radians(165))       # low, from behind: rim + long shadows
        bpy.ops.object.light_add(type="AREA", location=(-2.5, -4.0, 2.4)); f = bpy.context.object; f.name = "fill"
        f.data.size = 3; f.data.energy = 260; f.data.color = (0.75, 0.82, 1.0); L.look_at(f, (0, 0, 1.3))
        sc.view_settings.look = "AgX - Medium High Contrast"
    elif look == "lacquer":
        bg.inputs[0].default_value = (0.02, 0.004, 0.002, 1); bg.inputs[1].default_value = 0.6
        H = HORSE_AT
        for nm, loc, e, col, tgt in [("key", (-3, -4, 4), 900, (1.0, 0.9, 0.78), (0, 0, 1.2)),
                                     ("rim", (3, 5, 3.5), 1400, (1.0, 0.78, 0.45), (0, 0, 1.4)),
                                     ("rim2", (-3, 6, 3), 700, (1.0, 0.5, 0.25), (0, 0, 1.4)),
                                     ("h_key", (H[0] + 5, H[1] - 3, 4.5), 2600, (1.0, 0.88, 0.7), (H[0], H[1], 2.0)),
                                     ("h_rim", (H[0] - 3, H[1] + 4, 4.0), 2200, (1.0, 0.7, 0.35), (H[0], H[1], 2.4))]:
            bpy.ops.object.light_add(type="AREA", location=loc); o = bpy.context.object; o.name = nm
            o.data.size = 2.0; o.data.energy = e; o.data.color = col; L.look_at(o, tgt)
        sc.view_settings.look = "AgX - High Contrast"
    else:  # dongho: emission only, paper background, black lines
        bg.inputs[0].default_value = (*PALETTE["paper"], 1); bg.inputs[1].default_value = 1.0
        sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
        sc.render.use_freestyle = True; sc.render.line_thickness_mode = "ABSOLUTE"; sc.render.line_thickness = 2.2
        fs = sc.view_layers[0].freestyle_settings; ls = fs.linesets[0]
        ls.select_by_visibility = True; ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True
        ls.select_by_collection = True; ls.collection = no_ink(); ls.collection_negation = "EXCLUSIVE"   # leaves: flat colour, no ink
        fs.crease_angle = math.radians(120)
        if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new("print_ink")
        ls.linestyle.color = PALETTE["black"]; ls.linestyle.thickness = 2.2


def style_actor(prefix, look):
    """Per-look costume and skin for the MPFB actor."""
    if look == "cinematic":
        for o in bpy.data.objects:
            if o.name.startswith(prefix + "clothes_male_worksuit"):
                o.data.materials.clear(); m = L.pbr("tunic", "rusty_metal_02", scale=6, tint=(0.16, 0.13, 0.11), rough_mul=1.4, bump=0.3)
                m.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = 0.4; o.data.materials.append(m)
        return
    P = PALETTE
    roles = {"body": "skin", "worksuit": "red", "shoes": "black", "hair": "black", "eyebrow": "black", "eyelashes": "black",
             "high-poly": "black", "teeth": "paper", "tongue": "red"}
    for o in bpy.data.objects:
        if o.type != "MESH" or not o.name.startswith(prefix): continue
        role = next((r for k, r in roles.items() if k in o.name), "skin")
        if look == "dongho":
            m = emit_flat(f"dh_{o.name}", P[role], grain=0.08)
        else:
            rgb = {"skin": (0.62, 0.36, 0.20), "red": (0.50, 0.04, 0.02), "black": (0.02, 0.015, 0.01), "paper": (0.9, 0.85, 0.7)}[role]
            m = lacquer(f"lq_{o.name}", rgb, gold=0.35 if role == "red" else 0.0, rough=0.2 if role == "skin" else 0.1)
        n = len(o.data.materials); o.data.materials.clear()
        for _ in range(max(1, n)): o.data.materials.append(m)


def attach(o, rig, bone):
    """Bone-parent an object keeping its current world transform (rig evaluated at the current frame)."""
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone]; pm = rig.matrix_world @ pb.matrix @ Matrix.Translation((0, pb.length, 0))
    w = o.matrix_world.copy(); o.parent = rig; o.parent_type = "BONE"; o.parent_bone = bone
    o.matrix_parent_inverse = pm.inverted(); o.matrix_world = w


def warrior_kit(rig, look):
    """Procedural costume cues: red headband with tails, sash belt, shoulder plates (bone-parented)."""
    P = PALETTE
    red = {"cinematic": lambda: L.flat("kit_red", (0.45, 0.04, 0.03), 0.6), "lacquer": lambda: lacquer("kit_red", (0.55, 0.04, 0.02), gold=0.2),
           "dongho": lambda: emit_flat("kit_red", P["red"])}[look]()
    plate = {"cinematic": lambda: iron_plate(), "lacquer": lambda: lacquer("kit_plate", (0.7, 0.45, 0.12), gold=0.7, rough=0.08),
             "dongho": lambda: emit_flat("kit_plate", P["yellow"])}[look]()
    rest_pose = {pb.name: pb.matrix_basis.copy() for pb in rig.pose.bones}
    for pb in rig.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update(); W = rig.matrix_world
    def bone_pt(b, f=0.5): pb = rig.pose.bones[b]; return W @ (pb.head + (pb.tail - pb.head) * f)
    # headband around the forehead
    h = bone_pt("head", 0.42); bpy.ops.mesh.primitive_torus_add(major_radius=0.098, minor_radius=0.014, location=h)
    hb = bpy.context.object; hb.name = "kit_headband"; hb.scale = (1.0, 1.12, 0.9); hb.rotation_euler = (math.radians(-8), 0, 0)
    hb.data.materials.append(red); bpy.ops.object.shade_smooth()
    for side in (-1, 1):                       # two short tails at the back of the head
        bpy.ops.mesh.primitive_cube_add(size=1, location=(h.x + side * 0.03, h.y + 0.14, h.z - 0.09)); t = bpy.context.object
        t.name = f"kit_tail{side}"; t.scale = (0.035, 0.008, 0.2); t.rotation_euler = (math.radians(20), 0, math.radians(side * 8))
        t.data.materials.append(red); attach(t, rig, "head")
    attach(hb, rig, "head")
    # sash belt at the waist
    w = bone_pt("spine05", 0.5) if "spine05" in rig.pose.bones else bone_pt("spine04", 0.0)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.035, location=w); bl = bpy.context.object
    bl.name = "kit_sash"; bl.scale = (1.0, 0.72, 1.0); bl.data.materials.append(red); bpy.ops.object.shade_smooth()
    attach(bl, rig, "spine05" if "spine05" in rig.pose.bones else "spine04")
    # shoulder plates
    for sd in ("L", "R"):
        p = bone_pt(f"upperarm01.{sd}", 0.15)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.095, location=(p.x, p.y, p.z + 0.02)); sp = bpy.context.object
        sp.name = f"kit_plate_{sd}"; sp.scale = (1.15, 1.0, 0.55); sp.data.materials.append(plate); bpy.ops.object.shade_smooth()
        attach(sp, rig, f"upperarm01.{sd}")
    for pb in rig.pose.bones: pb.matrix_basis = rest_pose[pb.name]
    bpy.context.view_layer.update()


def iron_plate():
    m = L.pbr("kit_plate", "rusty_metal_02", scale=2, tint=(0.25, 0.22, 0.2), rough_mul=0.8, bump=0.5)
    m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.8; return m


def animate(sc, rig, prefix, F, t2f):
    """Film hooks: costume per look; the hero bamboo follows the right hand from `grip_t`."""
    look = F["set"].get("args", {}).get("look", "cinematic"); style_actor(prefix, look)
    sc.frame_set(1); warrior_kit(rig, look)
    ht = F.get("horse_t")                       # the iron horse (and its fire) only exists from this cut on
    if ht is not None:
        hf = int(round(t2f(ht)))
        for o in bpy.data.objects:
            if o.name.startswith(("fire", "horse_statue", "horse_mound")):
                for f, v in ((1, True), (hf, False)):
                    o.hide_render = v; o.keyframe_insert("hide_render", frame=f)
    gt = F.get("grip_t")
    if gt is None: return
    hero = bpy.data.objects["hero_bamboo"]; f = int(round(t2f(gt)))
    sc.frame_set(f); bpy.context.view_layer.update()
    pb = rig.pose.bones["wrist.R"]; hand = rig.matrix_world @ pb.matrix
    # move the bamboo so that its culm passes through the palm at grip time
    palm = hand @ Vector((0, (pb.tail - pb.head).length * 0.9, 0))
    hero.location.x, hero.location.y = palm.x, palm.y
    bpy.context.view_layer.update()
    # follow the hand's position only: the culm stays upright (a 7 m pole swinging with the wrist reads wrong)
    c = hero.constraints.new("CHILD_OF"); c.target = rig; c.subtarget = "wrist.R"
    for ax in ("x", "y", "z"):
        setattr(c, f"use_rotation_{ax}", False); setattr(c, f"use_scale_{ax}", False)
    c.inverse_matrix = Matrix.Translation(-(rig.matrix_world @ pb.head))
    c.set_inverse_pending = False
    c.influence = 0.0; c.keyframe_insert("influence", frame=f - 1); c.influence = 1.0; c.keyframe_insert("influence", frame=f)
    for fc in L.fcurves(hero):
        for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
