"""Graphics mock-up, Top Bins: the stadium, pitch, ad boards and goal net in Blender (Cycles CPU) from the game's own camera
(freekick.ts fkCamera / fkProject: 2.2 m up, level, focal 800 px for the 390 px world, horizon at row 300). Metres; X across,
Y toward the goal, Z up. The goal frame, wall, keeper, Captain and ball are the app's own (overlay).
  python fk_scene.py <state.json> <out.png> [--k=1.5] [--samples=64] [--wide=390] [--left=0]
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = {a.split("=")[0][2:]: a.split("=")[1] for a in sys.argv[1:] if a.startswith("--") and "=" in a}
st = json.load(open(args[0])); OUT = args[1]
K = float(opt.get("k", 1.5)); SAMPLES = int(opt.get("samples", 64)); WIDE = float(opt.get("wide", 390)); LEFT = float(opt.get("left", 0))
W, H, CAMH = st["W"], st["H"], float(st["camH"]); cam_ = st["cam"]
F, HOR = float(st["focal"]) * 1.4, 190.0   # the stage zooms the camera 1.4x about the horizon (FK_VIEW_K, FK_VIEW_HZ)
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TMP, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.seed = 5
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.cycles.max_bounces = 6; sc.cycles.sample_clamp_indirect = 6
sc.render.resolution_x = int(WIDE * K); sc.render.resolution_y = int(H * K)
sc.view_settings.view_transform = "AgX" if "AgX" in [e.identifier for e in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
sc.view_settings.exposure = float(opt.get("exp", -0.9))
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
wb = sc.world.node_tree.nodes["Background"]; wb.inputs[0].default_value = (0.004, 0.007, 0.02, 1); wb.inputs[1].default_value = 1.0
def hexc(h, a=1.0):
    h = h.lstrip("#"); r, g, b = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    return (f(r), f(g), f(b), a)
def inp(b, *names):
    for n in names:
        if n in b.inputs: return b.inputs[n]
def mat(name, base, rough=0.6, metal=0.0, emit=None, es=1.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base if len(base) == 4 else hexc(base)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    inp(b, "Coat Weight", "Clearcoat").default_value = coat
    if emit: inp(b, "Emission Color", "Emission").default_value = hexc(emit); inp(b, "Emission Strength").default_value = es
    return m
def img_mat(name, path, rough=0.7, emit=0.0, ext="EXTEND"):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    im = t.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(path); im.extension = ext; im.interpolation = "Cubic"
    t.links.new(im.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough
    if emit > 0: t.links.new(im.outputs["Color"], inp(b, "Emission Color", "Emission")); inp(b, "Emission Strength").default_value = emit
    return m
def put(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def P(x, z, y=0.0): return Vector((x, z, y))
def quad(p0, p1, p2, p3, m, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
    me = bpy.data.meshes.new("q"); me.from_pydata([tuple(p) for p in (p0, p1, p2, p3)], [], [(0, 1, 2, 3)]); me.update(); me.uv_layers.new(name="UV")
    for i, l in enumerate(me.loops): me.uv_layers[0].data[l.index].uv = uv[i]
    o = bpy.data.objects.new("q", me); bpy.context.collection.objects.link(o); return put(o, m)

# ---------- pitch ----------
XR, ZR = (-110.0, 110.0), (-130.0, 40.0); PPM = 8
def pitch_tex():
    w, h = int((XR[1] - XR[0]) * PPM), int((ZR[1] - ZR[0]) * PPM)
    im = Image.new("RGB", (w, h), "#12582F"); d = ImageDraw.Draw(im)
    X = lambda x: (x - XR[0]) * PPM; Z = lambda z: (ZR[1] - z) * PPM
    for k, z0 in enumerate(range(-130, 40, 5)):
        d.rectangle((X(-34), Z(z0 + 5), X(34), Z(z0)), fill="#17663A" if k % 2 else "#13602F")
    d.rectangle((0, 0, X(-34), h), fill="#0E4526"); d.rectangle((X(34), 0, w, h), fill="#0E4526"); d.rectangle((0, 0, w, Z(0) if False else Z(0) - 1 if False else 0), fill="#0E4526")
    d.rectangle((X(-34), Z(0), X(34), Z(0) + (Z(-130) - Z(0)) * 0), fill=None)
    d.rectangle((0, Z(0), w, Z(-0.0)), fill=None)
    line = "#E9EFE6"; lw = max(2, int(0.14 * PPM))
    def ln(a, b): d.line((X(a[0]), Z(a[1]), X(b[0]), Z(b[1])), fill=line, width=lw)
    ln((-34, 0), (34, 0)); ln((-34, 0), (-34, -130)); ln((34, 0), (34, -130))
    ln((-20.16, 0), (-20.16, -16.5)); ln((20.16, 0), (20.16, -16.5)); ln((-20.16, -16.5), (20.16, -16.5))
    ln((-9.16, 0), (-9.16, -5.5)); ln((9.16, 0), (9.16, -5.5)); ln((-9.16, -5.5), (9.16, -5.5))
    d.ellipse((X(-0.18), Z(-11) - 0.18 * PPM, X(0.18), Z(-11) + 0.18 * PPM), fill=line)
    r = 9.15  # the penalty arc, outside the box
    pts = []
    for a in range(-65, 66, 3):
        x = r * math.sin(math.radians(a)); z = -11 - r * math.cos(math.radians(a))
        if z < -16.5: pts.append((X(x), Z(z)))
    d.line(pts, fill=line, width=lw)
    p = os.path.join(TMP, "pitch.png"); im.save(p); return p
pm = img_mat("pitch", pitch_tex(), rough=0.85)
bpy.ops.mesh.primitive_plane_add(size=1); g = bpy.context.active_object; g.location = P((XR[0] + XR[1]) / 2, (ZR[0] + ZR[1]) / 2); g.scale = (XR[1] - XR[0], ZR[1] - ZR[0], 1); put(g, pm)

# ---------- the goal's net (the frame itself is the app's own overlay) ----------
GH, GW = st["goalH"], st["goalHalfW"]; DEPTH = 2.0
net = mat("net", "#D9DEE6", rough=0.6)
def net_panel(c0, c1, c2, c3, nu, nv):
    me = bpy.data.meshes.new("net"); bm = bmesh.new()
    vs = [[None] * (nv + 1) for _ in range(nu + 1)]
    def lerp(a, b, t): return Vector(a) * (1 - t) + Vector(b) * t
    for i in range(nu + 1):
        for j in range(nv + 1):
            a = lerp(c0, c1, i / nu); b = lerp(c3, c2, i / nu); vs[i][j] = bm.verts.new(lerp(a, b, j / nv))
    for i in range(nu):
        for j in range(nv): bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("netp", me); bpy.context.collection.objects.link(o)
    w = o.modifiers.new("w", "WIREFRAME"); w.thickness = 0.014; w.use_even_offset = True
    return put(o, net)
net_panel(P(-GW, DEPTH, 0), P(GW, DEPTH, 0), P(GW, DEPTH, GH * 0.82), P(-GW, DEPTH, GH * 0.82), 44, 14)   # back
net_panel(P(-GW, 0, GH), P(GW, 0, GH), P(GW, DEPTH, GH * 0.82), P(-GW, DEPTH, GH * 0.82), 44, 6)           # top
for sx in (-1, 1): net_panel(P(sx * GW, 0, 0), P(sx * GW, DEPTH, 0), P(sx * GW, DEPTH, GH * 0.82), P(sx * GW, 0, GH), 6, 14)  # sides
# the goal frame's inside edge and the goal-line shadow come from the overlay

# ---------- stadium ----------
def crowd_tex(w, h, rows, seed):
    rnd = random.Random(seed); im = Image.new("RGB", (w, h), "#060A15"); d = ImageDraw.Draw(im)
    pal = ["#202C48", "#2A3858", "#34415F", "#3E4B6A", "#1A2238", "#5B6580", "#D9D3C4", "#8E96A8", "#C9A24E", "#17606B", "#46526E", "#8A1F2B"]
    wt = [10, 10, 9, 8, 8, 4, 2, 4, 2, 2, 5, 3]
    rh = h / rows; cols = int(w / (rh * 0.62))
    for r in range(rows):
        y0 = r * rh; d.rectangle((0, y0 + rh * 0.78, w, y0 + rh), fill="#0A0F1E")
        for c in range(cols):
            x = (c + 0.5 + (0.5 if r % 2 else 0)) * (w / cols); col = rnd.choices(pal, wt)[0]
            d.rounded_rectangle((x - rh * 0.27, y0 + rh * 0.34, x + rh * 0.27, y0 + rh * 0.86), rh * 0.12, fill=col)
            d.ellipse((x - rh * 0.14, y0 + rh * 0.12, x + rh * 0.14, y0 + rh * 0.4), fill=rnd.choice(["#5B4034", "#7C5A47", "#B08A6E", "#3A2A24", "#D1A98C"]))
    p = os.path.join(TMP, f"crowd{seed}.png"); im.save(p); return p
def sweep(path_pts, profile, m, uscale, vtile=1.0):
    """A surface swept along a plan polyline (x, z) with a (dist-from-line outward normal, height) profile."""
    me = bpy.data.meshes.new("sw"); bm = bmesh.new(); uv = bm.loops.layers.uv.new("UV"); cols = []; arc = 0.0
    for i, (x, z) in enumerate(path_pts):
        a = path_pts[max(0, i - 1)]; b = path_pts[min(len(path_pts) - 1, i + 1)]
        tx, tz = b[0] - a[0], b[1] - a[1]; n = math.hypot(tx, tz) or 1; nx, nz = tz / n, -tx / n   # right-hand normal
        if i: arc += math.hypot(x - path_pts[i - 1][0], z - path_pts[i - 1][1])
        cols.append(([bm.verts.new(P(x + nx * d, z + nz * d, h)) for d, h in profile], arc))
    for i in range(len(path_pts) - 1):
        (c0, u0), (c1, u1) = cols[i], cols[i + 1]
        for j in range(len(profile) - 1):
            f = bm.faces.new((c0[j], c1[j], c1[j + 1], c0[j + 1]))
            for l, (u, jj) in zip(f.loops, [(u0, j), (u1, j), (u1, j + 1), (u0, j + 1)]): l[uv].uv = (u * uscale, jj / (len(profile) - 1) * vtile)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("sw", me); bpy.context.collection.objects.link(o); return put(o, m)
navy = mat("navy", "#0A1124", rough=0.5, coat=0.3)
cm1 = img_mat("crowd1", crowd_tex(2048, 512, 12, 1), rough=0.85, ext="REPEAT"); cm2 = img_mat("crowd2", crowd_tex(2048, 640, 14, 2), rough=0.85, ext="REPEAT")
# the ring round the pitch, in plan: behind the goal (z > 0) it runs straight; along the touchlines it runs down the pitch
plan = [(120, -150), (52, -120), (46, -30), (46, 8), (30, 12), (-30, 12), (-46, 8), (-46, -30), (-52, -120), (-120, -150)]
# ad boards (low ribbon with gold lettering) and a navy lip
ribbon = Image.new("RGB", (4096, 96), "#06101F"); rd = ImageDraw.Draw(ribbon)
try: fnt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 60)
except Exception: fnt = ImageFont.load_default()
for k in range(7): rd.text((k * 585 + 60, 18), "JOULZ  ⚡  JOULZ", fill="#E2C07A", font=fnt)
rp = os.path.join(TMP, "boards.png"); ribbon.save(rp)
rm = img_mat("ribbon", rp, rough=0.35, emit=0.9, ext="REPEAT")
sweep([(x, z) for x, z in plan], [(0, 0), (0, 1.0)], rm, 1 / 14.0)
sweep([(x, z) for x, z in plan], [(0, 1.0), (0.4, 1.05)], mat("lip", "#E2C07A", rough=0.3, metal=1.0), 0.1)
# lower tier, concourse, upper tier, roof (rake in metres from the boards)
sweep(plan, [(1.2, 1.1), (16, 9.0)], cm1, 1 / 26.0)
sweep(plan, [(16, 9.0), (16, 11.5)], navy, 0.1)
sweep(plan, [(24, 12.5), (54, 30.0)], cm2, 1 / 30.0)
sweep(plan, [(16, 11.5), (24, 12.5)], navy, 0.1)
sweep(plan, [(54, 30.0), (60, 46.0)], navy, 0.1)
sweep(plan, [(60, 46.0), (6, 38.0), (1.2, 18.0)], mat("roof", "#05080F", rough=0.8), 0.1)
sweep(plan, [(16, 11.2), (16, 11.6)], mat("gold", "#E2C07A", rough=0.3, emit="#E2C07A", es=1.4), 0.1)
# floodlight masts at the four corners, and banks on the roof edge
lamp = mat("lamp", "#FFF3DE", rough=0.5, emit="#FFF0D6", es=22.0)
for (x, z) in ((-52, 14), (52, 14), (-56, -60), (56, -60), (0, 14)):
    for r in range(3):
        quad(P(x - 3, z, 33 + r * 1.4), P(x + 3, z, 33 + r * 1.4), P(x + 3, z, 34.2 + r * 1.4), P(x - 3, z, 34.2 + r * 1.4), lamp)
    bpy.ops.object.light_add(type="AREA", location=P(x * 0.9, z - 10, 36)); l = bpy.context.active_object; l.data.shape = "RECTANGLE"; l.data.size = 8; l.data.size_y = 4
    l.data.energy = 90000; l.data.color = (1.0, 0.96, 0.9)
    bpy.ops.object.empty_add(location=P(x * 0.1, -22, 0)); tc = l.constraints.new("TRACK_TO"); tc.target = bpy.context.active_object; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
bpy.ops.object.light_add(type="AREA", location=P(0, -12, 60)); l = bpy.context.active_object; l.data.size = 70; l.data.energy = 90000

# ---------- the camera (the game's own: fkCamera + fkProject) ----------
bpy.ops.object.camera_add(location=P(cam_["cx"], cam_["cz"], CAMH)); cam = bpy.context.active_object; sc.camera = cam
theta = math.atan2(cam_["fx"], cam_["fz"]); cam.rotation_euler = (math.pi / 2, 0, -theta)
cam.data.sensor_fit = "HORIZONTAL"; cam.data.sensor_width = 36.0 * WIDE / W; cam.data.lens = F / W * 36.0
cam.data.shift_x = -((LEFT + W / 2) - WIDE / 2) / WIDE; cam.data.shift_y = -(H / 2 - HOR) / WIDE
sc.render.filepath = OUT; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True); print("rendered", OUT)
