# Render GLB (xuất từ phim Opus3D) bằng Blender Cycles — ảnh poster/thumbnail/insert chân thực hơn.
#   $BLENDER_PY tools/blender/render_glb.py <scene.glb> <scene.json> <out.png> [--samples 64] [--res 1920x1080] [--hdri assets/hdri/x.hdr]
# BLENDER_PY = python có module bpy (cài: uv venv … && uv pip install bpy==5.3.1). Không GPU: Cycles CPU (~25 s/khung 960×540, 32 spp, 2 vCPU).
import bpy, sys, json, math, os, time
a = sys.argv[1:]; glb, meta_p, out = a[0], a[1], a[2]
opt = lambda k, d: a[a.index(k) + 1] if k in a else d
meta = json.load(open(meta_p)); KIT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W, H = map(int, opt('--res', '1920x1080').split('x')); spp = int(opt('--samples', 64))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
cam = next((o for o in bpy.data.objects if o.type == 'CAMERA'), None)
if not cam: sys.exit('GLB không có camera')
sc.camera = cam
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = float(meta.get('focus') or 5)
cam.data.dof.aperture_fstop = float(opt('--fstop', 4.0))
# nắng: glTF (KHR_lights_punctual) → đặt lại cường độ hợp lý cho Cycles
for o in bpy.data.objects:
    if o.type == 'LIGHT' and o.data.type == 'SUN':
        o.data.energy = 3.0 * float(meta.get('sunI', 3)) / 3.4; o.data.angle = math.radians(1.5)
    elif o.type == 'LIGHT': o.data.energy = min(o.data.energy, 500)
# trời: HDRI CC0 (Poly Haven) nếu có
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree
bg = nt.nodes['Background']
hdri = opt('--hdri', os.path.join(KIT, 'assets', 'hdri', (meta.get('hdri') or 'kloofendal_48d_partly_cloudy_puresky') + '_1k.hdr'))
if os.path.exists(hdri):
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdri); nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = float(opt('--env', 1.0))
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = W, H
try: sc.view_settings.view_transform = 'AgX'
except Exception: pass
sc.view_settings.exposure = math.log2(float(meta.get('exposure', 1)))
sc.render.filepath = out
t = time.time(); bpy.ops.render.render(write_still=True)
print(f'RENDER {out} {W}x{H} {spp}spp {time.time() - t:.1f}s')
