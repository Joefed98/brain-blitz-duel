"""Graphics mock-up, Curl Champ: the arena, ice, stones and curler in Blender (Cycles CPU). The camera is the game's own
(curlRev 4's CURL_VIEW_V4: a level pinhole at 664 cm, horizon 163 px above the 390 x 640 world, focal 3204 px), so every
stone and line lands where today's does. Units: 1 Blender unit = 1 m; X across, +Y away from the camera.
  python curl_scene.py <state.json> <out.png> [--k=2.5] [--samples=64] [--wide=390]   (--wide: frame width in world px)
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = {a.split("=")[0][2:]: a.split("=")[1] for a in sys.argv[1:] if a.startswith("--") and "=" in a}
st = json.load(open(args[0])); OUT = args[1]
K = float(opt.get("k", 2.5)); SAMPLES = int(opt.get("samples", 64)); WIDE = float(opt.get("wide", 390)); LEFT = float(opt.get("left", 0))  # --wide: frame width in world px; --left: the frame's margin left of the world
W, H = st["W"], st["H"]; FOCAL = 3204.0; HF = 2129000.0; HOR = -163.0; CAMY = 5863.0
HC = HF / FOCAL  # camera height, cm
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TMP, exist_ok=True)
S = 0.01
def P(x, y, z=0): return Vector((x * S, (CAMY - y) * S, z * S))   # sheet cm -> Blender m

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True; sc.cycles.seed = 3
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.cycles.glossy_bounces = 6; sc.cycles.max_bounces = 8; sc.cycles.sample_clamp_indirect = 8
sc.render.resolution_x = int(WIDE * K); sc.render.resolution_y = int(H * K)
sc.view_settings.view_transform = "AgX" if "AgX" in [e.identifier for e in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
sc.view_settings.exposure = -0.8
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
bgn = sc.world.node_tree.nodes["Background"]; bgn.inputs[0].default_value = (0.006, 0.008, 0.016, 1); bgn.inputs[1].default_value = 1.0

def hexc(h, a=1.0):
    h = h.lstrip("#"); r, g, b = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    return (f(r), f(g), f(b), a)
def inp(b, *names):
    for n in names:
        if n in b.inputs: return b.inputs[n]
def mat(name, base, rough=0.5, metal=0.0, coat=0.0, coat_r=0.05, emit=None, es=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base if len(base) == 4 else hexc(base)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    inp(b, "Coat Weight", "Clearcoat").default_value = coat; inp(b, "Coat Roughness", "Clearcoat Roughness").default_value = coat_r
    if emit:
        inp(b, "Emission Color", "Emission").default_value = hexc(emit); inp(b, "Emission Strength").default_value = es
    return m
def put(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def box(x0, y0, x1, y1, z0, z1, m, bevel=0.0):  # sheet cm
    bpy.ops.mesh.primitive_cube_add(); o = bpy.context.active_object
    a, b_ = P(x0, y0, z0), P(x1, y1, z1)
    o.location = (a + b_) / 2; o.scale = (abs(b_.x - a.x) / 2, abs(b_.y - a.y) / 2, abs(b_.z - a.z) / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel: bv = o.modifiers.new("b", "BEVEL"); bv.width = bevel * S; bv.segments = 2
    return put(o, m)

# ---------- ice marking texture (one sheet pitch wide) ----------
PITCH = 555.0; Y0, Y1 = -360.0, 3400.0; PPCM = 1.4
def ice_tex():
    w, h = int(PITCH * PPCM), int((Y1 - Y0) * PPCM)
    im = Image.new("RGB", (w, h), "#BCCFE0"); d = ImageDraw.Draw(im)
    cx = w / 2
    px = lambda x: cx + x * PPCM; py = lambda y: (y - Y0) * PPCM
    def line(y, wd, col): d.rectangle((0, py(y - wd / 2), w, py(y + wd / 2)), fill=col)
    def house(ty):
        for r, c in ((183, "#1F5CB8"), (122, "#DCE7F2"), (61, "#C8262B"), (15, "#DCE7F2")):
            d.ellipse((px(-r), py(ty - r), px(r), py(ty + r)), fill=c)
    # far house at y = 0, near house at y = 3475 (only its top shows)
    d.rectangle((px(-237.5) - 2, 0, px(237.5) + 2, h), fill="#BCCFE0")
    house(0); house(3475)
    line(0, 2, "#9AA7B8"); line(-183, 2, "#9AA7B8"); line(640, 30, "#C8262B"); line(2835, 30, "#C8262B"); line(3475, 2, "#9AA7B8")
    d.rectangle((px(-1), 0, px(1), h), fill="#B7C3D2")
    # the boards' lane edges are real objects; paint a soft dark sheet edge
    d.rectangle((0, 0, px(-237.5), h), fill="#9FB3C8"); d.rectangle((px(237.5), 0, w, h), fill="#9FB3C8")
    path = os.path.join(TMP, "ice.png"); im.save(path); return path
ice_img = ice_tex()
m_ice = bpy.data.materials.new("ice"); m_ice.use_nodes = True; t = m_ice.node_tree; b = t.nodes["Principled BSDF"]
tc = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping")
img = t.nodes.new("ShaderNodeTexImage"); img.image = bpy.data.images.load(ice_img); img.extension = "REPEAT"; img.interpolation = "Cubic"
t.links.new(tc.outputs["UV"], mp.inputs["Vector"]); t.links.new(mp.outputs["Vector"], img.inputs["Vector"]); t.links.new(img.outputs["Color"], b.inputs["Base Color"])
b.inputs["Roughness"].default_value = 0.3; inp(b, "Coat Weight", "Clearcoat").default_value = 0.3; inp(b, "Coat Roughness", "Clearcoat Roughness").default_value = 0.12
nz = t.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 900; nz.inputs["Detail"].default_value = 4
bm = t.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.05; bm.inputs["Distance"].default_value = 0.001
t.links.new(nz.outputs["Fac"], bm.inputs["Height"]); t.links.new(bm.outputs["Normal"], inp(b, "Coat Normal") or b.inputs["Normal"])
# floor plane: x in [-1700, 1700] (several sheets), y from Y0 to the camera
NX = 6
for i in range(-NX, NX + 1):
    # one plane per sheet pitch so the UV repeats cleanly
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.active_object
    a, c = P(i * PITCH - PITCH / 2, Y1), P(i * PITCH + PITCH / 2, Y0)
    o.location = ((a.x + c.x) / 2, (a.y + c.y) / 2, 0); o.scale = (abs(c.x - a.x), abs(c.y - a.y), 1)
    bpy.ops.object.transform_apply(scale=True)
    me = o.data; me.uv_layers.new()
    for l in me.loops: pass
    put(o, m_ice)
# the plane's UVs: map (0..1, 0..1) as default for primitive_plane

# ---------- boards, rails, neon ----------
navy = mat("navy", "#0B1428", rough=0.35, coat=0.6, coat_r=0.1)
cyan = mat("cyan", "#22E4FF", rough=0.3, emit="#22E4FF", es=9.0)
gold = mat("gold", "#D8B25A", rough=0.22, metal=1.0)
BH = 34.0
for i in range(-NX, NX + 1):
    for sgn in (-1, 1):
        x = i * PITCH + sgn * (237.5 + 8)
        box(x - 4, Y0, x + 4, Y1, 0, BH, navy, bevel=1.0)
        box(x - 0.6 - (3 if sgn > 0 else -3) * 0, Y0, x + 0.6, Y1, BH, BH + 0.8, cyan)
# far end boards with an LED ribbon
ribbon = Image.new("RGB", (4096, 96), "#050A16"); rd = ImageDraw.Draw(ribbon)
try: fnt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 58)
except Exception: fnt = ImageFont.load_default()
for k in range(8):
    rd.text((k * 512 + 150, 20), "JOULZ   ⚡", fill="#E2C07A", font=fnt)
rpath = os.path.join(TMP, "ribbon.png"); ribbon.save(rpath)
m_rib = bpy.data.materials.new("ribbon"); m_rib.use_nodes = True; tt = m_rib.node_tree; bb = tt.nodes["Principled BSDF"]
ri = tt.nodes.new("ShaderNodeTexImage"); ri.image = bpy.data.images.load(rpath)
tt.links.new(ri.outputs["Color"], bb.inputs["Base Color"]); tt.links.new(ri.outputs["Color"], inp(bb, "Emission Color", "Emission")); inp(bb, "Emission Strength").default_value = 1.4; bb.inputs["Roughness"].default_value = 0.4
FAR = -344.0
box(-2000, FAR - 6, 2000, FAR, 0, 95, navy, bevel=1)
bpy.ops.mesh.primitive_plane_add(size=1); rb = bpy.context.active_object; rb.name = "ribbon"
a, c = P(-1500, FAR + 0.4), P(1500, FAR + 0.4)
rb.scale = (3000 * S, 38 * S, 1); rb.rotation_euler = (math.pi / 2, 0, 0); rb.location = (0, P(0, FAR + 0.6).y, 0.62)
put(rb, m_rib)
box(-2000, FAR - 6, 2000, FAR + 1, 95, 99, cyan)

# ---------- stands and crowd ----------
rng = random.Random(21)
PAL = ["#16213A", "#1D2B4A", "#26324A", "#2E3A52", "#3A4660", "#1A1F2C", "#4A5368", "#D8D2C4", "#8E96A8", "#C9A24E", "#0F6E7A", "#55607A"]
WEIGHTS = [10, 10, 9, 8, 6, 8, 5, 3, 4, 2, 2, 4]
mc = bpy.data.meshes.new("crowd"); bmc = bmesh.new()
col_layer = bmc.loops.layers.color.new("Col")
def add_person(x, y, z, c, sc_=1.0):
    from mathutils import Matrix
    T = lambda px, py, pz: Matrix.Translation((px * S, (CAMY - py) * S, pz * S))
    res = bmesh.ops.create_uvsphere(bmc, u_segments=12, v_segments=8, radius=1.0, matrix=T(x, y, z + 26 * sc_) @ Matrix.Diagonal((19 * S * sc_, 12 * S * sc_, 27 * S * sc_, 1)))
    hres = bmesh.ops.create_uvsphere(bmc, u_segments=10, v_segments=6, radius=9.0 * sc_ * S, matrix=T(x, y, z + 62 * sc_))
    hc = rng.choice([(0.30, 0.20, 0.16), (0.40, 0.29, 0.23), (0.18, 0.12, 0.1), (0.5, 0.38, 0.3)]) + (1,)
    for verts, cc in ((res["verts"], c), (hres["verts"], hc)):
        for v in verts:
            for l in v.link_loops: l[col_layer] = cc
ROWS, PER = 15, 46
for r in range(ROWS):
    y = FAR - 70 - r * 88; z = 60 + r * 62
    box(-1700, y - 44, 1700, y + 44, 0, z, navy)
    for k in range(PER):
        x = -1250 + k * (2500 / (PER - 1)) + rng.uniform(-6, 6) + (22 if r % 2 else 0)
        hexv = rng.choices(PAL, WEIGHTS)[0]; c = hexc(hexv)
        add_person(x, y, z, c, rng.uniform(0.92, 1.06))
bmc.to_mesh(mc); bmc.free()
crowd = bpy.data.objects.new("crowd", mc); bpy.context.collection.objects.link(crowd)
mcr = bpy.data.materials.new("crowdm"); mcr.use_nodes = True; tn = mcr.node_tree; bsd = tn.nodes["Principled BSDF"]
ca = tn.nodes.new("ShaderNodeVertexColor"); ca.layer_name = "Col"
tn.links.new(ca.outputs["Color"], bsd.inputs["Base Color"]); bsd.inputs["Roughness"].default_value = 0.7
crowd.data.materials.append(mcr)
# back wall + roof
box(-2200, FAR - 70 - ROWS * 88 - 40, 2200, FAR - 70 - ROWS * 88 - 20, 0, 2600, mat("wall", "#050914", rough=0.8))
bpy.ops.mesh.primitive_plane_add(size=1); rf = bpy.context.active_object; rf.scale = (60, 120, 1); rf.location = (0, P(0, 1500).y, 14); put(rf, mat("roof", "#04070F", rough=0.9))
# roof lights: emissive panels whose reflections fall along the ice
lm = mat("lamp", "#FFF4E2", rough=0.5, emit="#FFF1DA", es=30.0)
for yy in (-250, 300, 900, 1500, 2100, 2700, 3300):
    for xx in (-600, 0, 600):
        bpy.ops.mesh.primitive_plane_add(size=1); l = bpy.context.active_object; l.scale = (1.8, 0.55, 1); l.location = (xx * S, P(0, yy).y, 11.0)
        l.rotation_euler = (math.pi, 0, 0); put(l, lm)
# soft fill from the front for the stands and stones
def area(name, loc, rot, size, e, color=(1, 1, 1), shape="RECTANGLE"):
    bpy.ops.object.light_add(type="AREA", location=loc, rotation=rot); l = bpy.context.active_object; l.data.shape = shape; l.data.size = size; l.data.energy = e; l.data.color = color; l.name = name
area("stands", P(0, FAR + 400, 700), (math.radians(115), 0, 0), 14, 5000, (0.9, 0.93, 1.0))
area("stone", P(300, 3000, 900), (math.radians(20), 0, math.radians(15)), 8, 9000, (1.0, 0.97, 0.92))

bpy.ops.object.light_add(type="SPOT", location=P(0, 1800, 1000)); sp_ = bpy.context.active_object
sp_.data.energy = 3.5e4; sp_.data.spot_size = math.radians(80); sp_.data.spot_blend = 1.0; sp_.data.color = (1.0, 0.97, 0.92)
sp_.rotation_euler = (math.radians(0), 0, 0)
# ---------- stones ----------
def lathe(profile, segs=64):
    me = bpy.data.meshes.new("lathe"); bm_ = bmesh.new()
    verts = [bm_.verts.new((r, 0, z)) for r, z in profile]
    for i in range(len(verts) - 1): bm_.edges.new((verts[i], verts[i + 1]))
    bmesh.ops.spin(bm_, geom=bm_.verts[:] + bm_.edges[:], axis=(0, 0, 1), cent=(0, 0, 0), angle=math.tau, steps=segs)
    bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    bm_.to_mesh(me); bm_.free(); o = bpy.data.objects.new("lathe", me); bpy.context.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = True
    return o
R = 14.5
prof = [(0.0, 3.2), (8.5, 3.2), (11.2, 0.0), (12.8, 0.0), (13.1, 2.6), (R, 5.5), (R, 8.2), (R - 1.2, 10.8), (R - 3.5, 11.6), (0.0, 11.6)]  # cm, base at z=0
def granite():
    m = bpy.data.materials.new("granite"); m.use_nodes = True; t_ = m.node_tree; b_ = t_.nodes["Principled BSDF"]
    n1 = t_.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 260; n1.inputs["Detail"].default_value = 6
    n2 = t_.nodes.new("ShaderNodeTexVoronoi"); n2.inputs["Scale"].default_value = 520
    cr = t_.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = hexc("#383C45"); cr.color_ramp.elements[1].color = hexc("#9BA0AA")
    t_.links.new(n1.outputs["Fac"], cr.inputs["Fac"]); t_.links.new(cr.outputs["Color"], b_.inputs["Base Color"])
    b_.inputs["Roughness"].default_value = 0.12; inp(b_, "Coat Weight", "Clearcoat").default_value = 1.0; inp(b_, "Coat Roughness", "Clearcoat Roughness").default_value = 0.03
    return m
G = granite()
def stone(x, y, mine):
    o = lathe([(r * S, z * S) for r, z in prof]); o.location = P(x, y, 0); put(o, G)
    # polished running band + top crown ring
    hm = mat("handle_g" if mine else "handle_r", "#D8B25A" if mine else "#B3262B", rough=0.25 if mine else 0.35, metal=1.0 if mine else 0.0, coat=0.0 if mine else 0.6, coat_r=0.1)
    bar = lathe([((r) * S, (z) * S) for r, z in [(0, 11.6), (8.5, 11.6), (9.0, 12.2), (8.0, 15.4), (5.2, 16.2), (0, 16.2)]]); bar.location = P(x, y, 0); put(bar, hm)
    ring = bpy.data.objects.new("ring", None)
for s_ in st["stones"]:
    if s_["live"] and s_["y"] < 3000: stone(s_["x"], s_["y"], s_["mine"])
stone(0, st["hogNear"], True)   # the waiting stone on the near hog line

# ---------- the curler (Captain Joulz in a delivery lunge; drawn from simple solids; an approximation of the pose) ----------
suit = mat("suit", "#0A1330", rough=0.4, coat=0.5, coat_r=0.15); gcape = mat("cape", "#C9A24E", rough=0.45, metal=0.7)
def limb(a, b, r0, r1, m):
    r0 *= 1.45; r1 *= 1.45
    a, b = Vector(a) * S, Vector(b) * S; d = b - a
    bpy.ops.mesh.primitive_cone_add(radius1=r0 * S, radius2=r1 * S, depth=d.length, vertices=24); o = bpy.context.active_object
    o.location = (a + b) / 2; o.rotation_euler = Vector((0, 0, 1)).rotation_difference(d).to_euler(); bpy.ops.object.shade_smooth(); put(o, m)
    for p, r in ((a, r0), (b, r1)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r * S, location=p); bpy.ops.object.shade_smooth(); put(bpy.context.active_object, m)
def Cv(x, y, z): return P(x, y, z) / S   # cm scene coords for limb()
cxp, cyp = -26.0, st["hogNear"] + 6   # beside the stone, a little behind it
def Q(dx, dy, z): return tuple(Cv(cxp + dx, cyp + dy, z))
limb(Q(0, 2, 34), Q(-8, -6, 66), 14, 11, suit)        # torso, leaning forward-left
limb(Q(-8, -4, 62), Q(-14, -10, 82), 9, 6.5, suit)    # shoulders to neck
limb(Q(0, 0, 30), Q(-6, 38, 14), 7, 5.5, suit)        # trailing leg, sliding foot
limb(Q(-6, 38, 14), Q(-8, 50, 5), 5.5, 5.5, gcape)    # gold boot
limb(Q(0, 0, 30), Q(10, -26, 26), 8, 6, suit)         # leading leg
limb(Q(10, -26, 26), Q(18, -26, 3), 6, 5.5, suit)
limb(Q(-8, -4, 66), Q(8, -16, 44), 5.5, 4.5, suit)    # arm to the stone's handle
limb(Q(8, -16, 44), Q(26, -22, 20), 4.5, 4.5, suit)
bpy.ops.mesh.primitive_uv_sphere_add(radius=11 * S, location=Vector(Q(-16, -12, 94)) * S); h = bpy.context.active_object; bpy.ops.object.shade_smooth(); put(h, mat("helmet", "#0B1736", rough=0.12, coat=1.0, coat_r=0.03))
bpy.ops.mesh.primitive_torus_add(major_radius=11.4 * S, minor_radius=1.2 * S, location=Vector(Q(-16, -12, 96)) * S); put(bpy.context.active_object, gold)
# cape: a gold sheet swept back from the shoulders
bpy.ops.mesh.primitive_plane_add(size=1, location=Vector(Q(-8, 12, 48)) * S); cp = bpy.context.active_object
cp.scale = (38 * S, 54 * S, 1); cp.rotation_euler = (math.radians(70), 0, math.radians(8)); put(cp, gcape)
sm = cp.modifiers.new("s", "SUBSURF"); sm.levels = 2
# brush
limb(Q(26, -22, 20), Q(70, -26, 2), 1.3, 1.3, mat("brush", "#2C2C30", rough=0.4)); 

# ---------- camera (the game's own) ----------
bpy.ops.object.camera_add(location=(0, 0, HC * S)); cam = bpy.context.active_object; sc.camera = cam
cam.rotation_euler = (math.pi / 2, 0, 0)
cam.data.sensor_fit = "HORIZONTAL"; cam.data.sensor_width = 36.0 * WIDE / W; cam.data.lens = FOCAL / W * 36.0
cam.data.shift_y = -(H / 2 - HOR) / WIDE
cam.data.shift_x = -((LEFT + W / 2) - WIDE / 2) / WIDE
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 3100 * S; cam.data.dof.aperture_fstop = 13
sc.render.filepath = OUT; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True); print("rendered", OUT)
