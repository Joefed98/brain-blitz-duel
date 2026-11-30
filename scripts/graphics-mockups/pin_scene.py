"""Graphics mock-up, Pinball: the table in Blender (Cycles CPU), top-down orthographic in the game's own world px (390 x 820,
y down), built from the sim's own geometry (every collision wall as a steel rail, the bumpers, slings, ramp paths, lock and lane
posts), so what is drawn is what collides. The lit inserts, targets, spinner, flippers, ball and HUD are the app's own (overlay).
  python pin_scene.py <state.json> <out.png> [--k=2] [--samples=64] [--wide=390] [--left=0]
"""
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = {a.split("=")[0][2:]: a.split("=")[1] for a in sys.argv[1:] if a.startswith("--") and "=" in a}
st = json.load(open(args[0])); OUT = args[1]
K = float(opt.get("k", 2.0)); SAMPLES = int(opt.get("samples", 64)); WIDE = float(opt.get("wide", 390)); LEFT = float(opt.get("left", 0))
W, H = st["W"], st["H"]; S = 0.1
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TMP, exist_ok=True)
def P(x, y, z=0.0): return Vector((x * S, -y * S, z * S))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.seed = 6
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.cycles.max_bounces = 8; sc.cycles.glossy_bounces = 6; sc.cycles.sample_clamp_indirect = 8
sc.render.resolution_x = int(WIDE * K); sc.render.resolution_y = int(H * K)
sc.view_settings.view_transform = "AgX" if "AgX" in [e.identifier for e in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
sc.view_settings.exposure = float(opt.get("exp", -0.4))
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
wb = sc.world.node_tree.nodes["Background"]; wb.inputs[0].default_value = (0.01, 0.014, 0.03, 1); wb.inputs[1].default_value = 1.0
def hexc(h, a=1.0):
    h = h.lstrip("#"); r, g, b = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    return (f(r), f(g), f(b), a)
def inp(b, *names):
    for n in names:
        if n in b.inputs: return b.inputs[n]
def mat(name, base, rough=0.5, metal=0.0, coat=0.0, coat_r=0.05, emit=None, es=1.0, trans=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base if len(base) == 4 else hexc(base)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    inp(b, "Coat Weight", "Clearcoat").default_value = coat; inp(b, "Coat Roughness", "Clearcoat Roughness").default_value = coat_r
    if trans: inp(b, "Transmission Weight", "Transmission").default_value = trans
    if emit: inp(b, "Emission Color", "Emission").default_value = hexc(emit); inp(b, "Emission Strength").default_value = es
    return m
def put(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
steel = mat("steel", "#C9CED8", rough=0.22, metal=1.0); gold = mat("gold", "#D9B45E", rough=0.2, metal=1.0)
navy_pl = mat("navy_pl", "#0D1A3A", rough=0.25, coat=1.0, coat_r=0.04); rubber = mat("rubber", "#14161C", rough=0.7)

# ---------- the playfield outline (the game's playfieldPath) ----------
A = st["arch"]; WALL_R = 3
pts = []
for i in range(0, 61):
    a = math.pi + math.pi * i / 60
    pts.append((A["cx"] + (A["rx"] - WALL_R) * math.cos(a), A["cy"] + (A["ry"] - WALL_R) * math.sin(a)))
pts += [(st["laneOuter"] - WALL_R, H), (10 + WALL_R, H)]
def board_tex():
    SC = 3; w, h = W * SC, H * SC
    im = Image.new("RGB", (w, h), "#0A1330"); d = ImageDraw.Draw(im)
    g = Image.linear_gradient("L").resize((w, h)).rotate(0)                           # top light, bottom deep
    im = Image.composite(Image.new("RGB", (w, h), "#07102A"), Image.new("RGB", (w, h), "#12214A"), g.point(lambda v: int(v * 0.9))); d = ImageDraw.Draw(im)
    cx, cy = 190 * SC, (228 + 120) * SC
    for r in range(60, 700, 38):                                                       # fine gold rings round the bumper cluster
        d.ellipse((cx - r * SC / 1.0 * 0.5, cy - r * SC * 0.5, cx + r * SC * 0.5, cy + r * SC * 0.5), outline="#A8884A" if r % 76 == 60 else "#14224A", width=2 if r % 76 == 60 else 1)
    for k in range(0, 360, 10):                                                        # sunburst rays, barely there
        a = math.radians(k); d.line((cx, cy, cx + math.cos(a) * 900 * SC, cy + math.sin(a) * 900 * SC), fill="#0F1D44", width=3)
    def plate(x, y, w_, h_, col="#E2C07A", fill="#0B1533"):
        d.rounded_rectangle(((x - w_ / 2) * SC, (y - h_ / 2) * SC, (x + w_ / 2) * SC, (y + h_ / 2) * SC), 8 * SC / 3, fill=fill, outline=col, width=3)
    for i in range(5): plate((st["lanePosts"][i] + st["lanePosts"][i + 1]) / 2, 140, 28, 24)       # J O U L Z lane inserts
    for m in range(4): plate(140 + m * 28, 596, 24, 20)                                              # x2 .. x5
    plate(190, 432, 78, 26)                                                                          # jackpot
    for x in st["targetXs"]: plate(x, st["targetY"] + 0, 24, 14, "#E8752A")
    d.rectangle((st["laneInner"] * SC, 150 * SC, st["laneOuter"] * SC, h), fill="#0B0F1E")          # the shooter lane
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    p = os.path.join(TMP, "pinboard.png"); im.save(p); return p
bm = bmesh.new(); uvl = bm.loops.layers.uv.new("UV")
vs = [bm.verts.new((x * S, -y * S, 0)) for x, y in pts]
f = bm.faces.new(vs)
for l in f.loops: x, y = l.vert.co.x / S, -l.vert.co.y / S; l[uvl].uv = (x / W, 1 - y / H)
me = bpy.data.meshes.new("board"); bm.to_mesh(me); bm.free(); bo = bpy.data.objects.new("board", me); bpy.context.collection.objects.link(bo)
bmat = bpy.data.materials.new("boardm"); bmat.use_nodes = True; t = bmat.node_tree; b = t.nodes["Principled BSDF"]
im_ = t.nodes.new("ShaderNodeTexImage"); im_.image = bpy.data.images.load(board_tex()); im_.interpolation = "Cubic"
t.links.new(im_.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.28; inp(b, "Coat Weight", "Clearcoat").default_value = 0.8; inp(b, "Coat Roughness", "Clearcoat Roughness").default_value = 0.05
put(bo, bmat)
# the cabinet: a steel frame round the playfield and a dark room beyond
bpy.ops.mesh.primitive_plane_add(size=1); fl = bpy.context.active_object; fl.scale = (WIDE * S * 3, H * S * 3, 1); fl.location = P(W / 2, H / 2, -3); put(fl, mat("room", "#070A14", rough=0.6))
outline = pts + [pts[0]]
def rail(a, b, r, h, m, z0=0.0):
    a_, b_ = P(*a), P(*b); d = b_ - a_
    if d.length < 1e-6: return
    bpy.ops.mesh.primitive_cylinder_add(radius=r * S, depth=d.length, vertices=14); o = bpy.context.active_object
    o.location = (a_ + b_) / 2 + Vector((0, 0, (z0 + h / 2) * S)); o.rotation_euler = Vector((0, 0, 1)).rotation_difference(Vector((d.x, d.y, 0))).to_euler()
    # the cylinder stands on its side: lay it down along the segment
    o.rotation_euler = (math.pi / 2, 0, 0); o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector((d.x, d.y, 0)).normalized())
    bpy.ops.object.shade_smooth(); put(o, m); return o
# outer frame (a raised steel lip just outside the playfield outline)
for a, b in zip(outline[:-1], outline[1:]):
    nx, ny = (b[1] - a[1]), -(b[0] - a[0]); n = math.hypot(nx, ny) or 1; nx, ny = nx / n * -9, ny / n * -9
    rail((a[0] + nx * 0.0 - 0, a[1] + ny * 0.0), (b[0], b[1]), 6.5, 14, steel, z0=0.0)

# ---------- every collision wall, drawn as collided ----------
for sgm in st["segs"]:
    k = sgm["kind"]
    if k in (2, 3, 4, 5) and False: continue
    a, b, r = sgm["a"], sgm["b"], max(2.0, sgm["r"])
    if abs(a[0] - b[0]) < 0.01 and abs(a[1] - b[1]) < 0.01: continue
    if k == 0: rail(a, b, r, 8, steel)
    elif k == 2: rail(a, b, r * 1.1, 6, gold)               # sling edge
    # targets, gate and the jackpot standup are drawn by the app's own overlay
# slings: a navy plastic wedge between rails
def tri(pts3, m, z=5.0):
    me = bpy.data.meshes.new("tri"); bm_ = bmesh.new(); vv = [bm_.verts.new((x * S, -y * S, z * S)) for x, y in pts3]; bm_.faces.new(vv)
    bm_.to_mesh(me); bm_.free(); o = bpy.data.objects.new("tri", me); bpy.context.collection.objects.link(o)
    sd = o.modifiers.new("s", "SOLIDIFY"); sd.thickness = 4 * S; return put(o, m)
LS = [[48, 440 + 120], [48, 520 + 120], [95, 545 + 120]]; MID = 181
tri(LS, mat("sling", "#101C42", rough=0.3, coat=1.0)); tri([[2 * MID - x, y] for x, y in LS], mat("sling2", "#101C42", rough=0.3, coat=1.0))

# ---------- pop bumpers ----------
R = st["bumperR"]
for (x, y) in st["bumpers"]:
    bpy.ops.mesh.primitive_cylinder_add(radius=(R + 3) * S, depth=7 * S, vertices=48); o = bpy.context.active_object; o.location = P(x, y, 3.5); bpy.ops.object.shade_smooth(); put(o, steel)
    bpy.ops.mesh.primitive_cylinder_add(radius=(R - 3) * S, depth=9 * S, vertices=48); o = bpy.context.active_object; o.location = P(x, y, 5.5); bpy.ops.object.shade_smooth(); put(o, navy_pl)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=(R - 6) * S, segments=48, ring_count=24); o = bpy.context.active_object; o.scale.z = 0.55; o.location = P(x, y, 10.0); bpy.ops.object.shade_smooth(); put(o, gold)
    bpy.ops.mesh.primitive_torus_add(major_radius=(R - 1) * S, minor_radius=1.0 * S, major_segments=64, minor_segments=10); o = bpy.context.active_object; o.location = P(x, y, 7.2); put(o, mat("ring", "#22E4FF", rough=0.3, emit="#22E4FF", es=5.0))
# ---------- ramps: smoked glass ribbons on steel rails, along the sim's own paths ----------
glass = mat("glass", "#103046", rough=0.06, coat=1.0, trans=0.85)
for path in st["rampPaths"]:
    pp = [Vector(p) for p in path]
    for i in range(len(pp) - 1):
        a, b = pp[i], pp[i + 1]; d = (b - a); n = Vector((-d.y, d.x)).normalized() if d.length else Vector((1, 0))
        for sgn in (-1, 1):
            rail((a.x + n.x * 7 * sgn, a.y + n.y * 7 * sgn), (b.x + n.x * 7 * sgn, b.y + n.y * 7 * sgn), 1.6, 8, steel, z0=5)
        rail((a.x, a.y), (b.x, b.y), 6.5, 2.0, glass, z0=7)
# ---------- the lock cup, the plunger ----------
lx, ly = st["lock"]
bpy.ops.mesh.primitive_cylinder_add(radius=11 * S, depth=2 * S, vertices=48); o = bpy.context.active_object; o.location = P(lx, ly, 0.6); put(o, mat("hole", "#000000", rough=1.0))
bpy.ops.mesh.primitive_torus_add(major_radius=11.5 * S, minor_radius=1.8 * S, major_segments=48, minor_segments=12); o = bpy.context.active_object; o.location = P(lx, ly, 1.4); put(o, gold)
px = st["laneX"]
rail((px, 784), (px, 828), 5.2, 6, steel, z0=3)
bpy.ops.mesh.primitive_uv_sphere_add(radius=7 * S); o = bpy.context.active_object; o.location = P(px, 830, 8); bpy.ops.object.shade_smooth(); put(o, gold)
for k in range(8):
    bpy.ops.mesh.primitive_torus_add(major_radius=4.6 * S, minor_radius=0.9 * S, major_segments=32, minor_segments=8); o = bpy.context.active_object; o.location = P(px, 790 + k * 5, 4); put(o, steel)
# ---------- lights ----------
def area(name, loc, size, size_y, e, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.active_object; l.data.shape = "RECTANGLE"; l.data.size = size; l.data.size_y = size_y; l.data.energy = e; l.data.color = color; l.name = name; return l
area("soft", P(W / 2, H * 0.28, 160), 90, 150, 16000, (0.9, 0.94, 1.0))
area("warm", P(W / 2 - 80, H * 0.62, 150), 70, 90, 6000, (1.0, 0.93, 0.82))
for (xx, yy) in ((-40, 120), (W + 40, 120), (-40, 620), (W + 40, 620)):          # strip lights beside the table, for reflections in the steel
    area("strip", P(xx, yy, 60), 8, 70, 5000, (1.0, 0.97, 0.9))
# ---------- camera (top-down, orthographic, the world's own px) ----------
bpy.ops.object.camera_add(location=P(W / 2 + (WIDE / 2 - LEFT - W / 2) * 0 + (-(LEFT) + (WIDE - W) / 2 - (WIDE - W) / 2 + 0), H / 2, 200)); cam = bpy.context.active_object; sc.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = max(WIDE, H) * S
cx_world = W / 2 + (WIDE / 2 - LEFT - W / 2)   # the frame's centre, in world px (LEFT = margin left of the world)
cam.location = P(cx_world - (0), H / 2, 200)
cam.location.x = (WIDE / 2 - LEFT) * S
sc.render.filepath = OUT; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True); print("rendered", OUT)
