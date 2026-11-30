"""Graphics mock-up, Home Run: the stadium, turf, plate and mound in Blender (Cycles CPU) from the game's own camera
(homerun.renderer.ts: 16 ft behind the plate, 9 ft up, level, focal 832 px for the 390 px world, horizon at row 163).
The frame is the *unwarped* world, wide and tall enough that the game's own view warp (hvY / hvSX) can be applied
afterwards (hr_compose.py). 1 Blender unit = 10 ft; X to first base, Y toward centre field, Z up.
  python hr_scene.py <out.png> [--k=1.5] [--samples=64]
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = {a.split("=")[0][2:]: a.split("=")[1] for a in sys.argv[1:] if a.startswith("--") and "=" in a}
OUT = args[0]; K = float(opt.get("k", 1.5)); SAMPLES = int(opt.get("samples", 64))
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TMP, exist_ok=True)
CX, YH, F, CAM_H, CAM_BACK, CAM_X = 195.0, 163.0, 832.0, 9.0, 16.0, -1.21
SRC_X0, SRC_X1, SRC_ROWS = float(opt.get("x0", -250)), float(opt.get("x1", 640)), 893.0      # the unwarped frame: world px columns and rows
WIDE = SRC_X1 - SRC_X0
S = 0.1
def V(x, z, y=0.0): return Vector((x * S, z * S, y * S))      # feet: x right, z toward CF, y up
def at_px(px, row, d):                                          # a field point d ft in front of the camera plane that lands on world px (px, row)
    z = d - CAM_BACK; x = (px - CX) * d / F + CAM_X; y = CAM_H - (row - YH) * d / F
    return x, z, y

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.seed = 4
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.cycles.max_bounces = 6; sc.cycles.sample_clamp_indirect = 6
sc.render.resolution_x = int(WIDE * K); sc.render.resolution_y = int(SRC_ROWS * K)
sc.view_settings.view_transform = "AgX" if "AgX" in [e.identifier for e in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
sc.view_settings.exposure = float(opt.get("exp", -1.3))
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
def img_mat(name, path, rough=0.7, emit=0.0, interp="Linear", ext="EXTEND"):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    im = t.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(path); im.interpolation = interp; im.extension = ext
    t.links.new(im.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough
    if emit > 0:
        t.links.new(im.outputs["Color"], inp(b, "Emission Color", "Emission")); inp(b, "Emission Strength").default_value = emit
    return m
def put(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def quad(p0, p1, p2, p3, m, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
    me = bpy.data.meshes.new("q"); me.from_pydata([tuple(p) for p in (p0, p1, p2, p3)], [], [(0, 1, 2, 3)]); me.update()
    me.uv_layers.new(name="UV")
    for i, l in enumerate(me.loops): me.uv_layers[0].data[l.index].uv = uv[i]
    o = bpy.data.objects.new("q", me); bpy.context.collection.objects.link(o); return put(o, m)
def label(text, w, h, fg="#E2C07A", bg="#070B16", size=0.7):
    im = Image.new("RGB", (w, h), bg); d = ImageDraw.Draw(im)
    d.rectangle((2, 2, w - 3, h - 3), outline=fg, width=max(2, h // 18))
    try: f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(h * size))
    except Exception: f = ImageFont.load_default()
    tw = d.textlength(text, font=f); d.text(((w - tw) / 2, h * (0.5 - size * 0.58)), text, fill=fg, font=f)
    p = os.path.join(TMP, "lab_" + "".join(c for c in text if c.isalnum()) + ".png"); im.save(p); return p

# ---------- turf and dirt (painted in feet, 0.25 ft a pixel) ----------
XR, ZR = (-520.0, 520.0), (-40.0, 560.0); PPF = 2.0
def turf_tex():
    w, h = int((XR[1] - XR[0]) * PPF), int((ZR[1] - ZR[0]) * PPF)
    im = Image.new("RGB", (w, h), "#1E6A3A"); d = ImageDraw.Draw(im)
    P = lambda x, z: ((x - XR[0]) * PPF, (ZR[1] - z) * PPF)
    for k, z0 in enumerate(range(-40, 560, 20)):      # mowing bands across the field
        d.rectangle((0, P(0, z0 + 20)[1], w, P(0, z0)[1]), fill="#1F7040" if k % 2 else "#1A6034")
    dirt, dirt2 = "#8A5A33", "#7A4C2A"
    def circ(cx, cz, r, c): a = P(cx - r, cz + r); b = P(cx + r, cz - r); d.ellipse((a[0], a[1], b[0], b[1]), fill=c)
    circ(0, 60.5, 95, dirt)                                                   # the infield skin
    d.polygon([P(0, 20), P(52, 63.6), P(0, 107), P(-52, 63.6)], fill="#1D6838")  # the grass inside the paths
    for bx, bz in ((63.6, 63.6), (-63.6, 63.6), (0, 127.3)): circ(bx, bz, 13, dirt)
    circ(0, 0, 14, dirt); circ(0, 60.5, 9.5, dirt2)
    for k in range(0, 360, 6):                                                  # raked texture
        pass
    path = os.path.join(TMP, "turf.png"); im.save(path); return path
def detail_tex():                                                               # the plate area at 0.04 ft a pixel
    SPAN = 30.0; PP = 25.0; n = int(SPAN * PP)
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    P = lambda x, z: ((x + SPAN / 2) * PP, (SPAN / 2 - z) * PP)
    def line(a, b, w=0.4): d.line([P(*a), P(*b)], fill=(240, 240, 236, 255), width=int(w * PP))
    for sx in (-1, 1):                                                          # batter's boxes 4 x 6 ft
        x0, x1 = (1.0, 5.0) if sx > 0 else (-5.0, -1.0)
        pts = [(x0, -3), (x1, -3), (x1, 3), (x0, 3), (x0, -3)]
        for a, b in zip(pts, pts[1:]): line(a, b, 0.22)
    plate = [(-0.71, 0.0), (0.71, 0.0), (0.71, 0.71), (0.0, 1.42), (-0.71, 0.71)]
    d.polygon([P(x, z - 0.0) for x, z in plate], fill=(248, 248, 244, 255))
    p = os.path.join(TMP, "plate.png"); im.save(p); return p, SPAN
tp = turf_tex()
m_turf = img_mat("turf", tp, rough=0.9)
bpy.ops.mesh.primitive_plane_add(size=1); g = bpy.context.active_object
g.location = V((XR[0] + XR[1]) / 2, (ZR[0] + ZR[1]) / 2); g.scale = ((XR[1] - XR[0]) * S, (ZR[1] - ZR[0]) * S, 1); put(g, m_turf)
dp, SPAN = detail_tex()
dm = img_mat("plate", dp, rough=0.6); dm.blend_method = "BLEND" if hasattr(dm, "blend_method") else None
t_ = dm.node_tree; bsd = t_.nodes["Principled BSDF"]; imn = [n for n in t_.nodes if n.type == "TEX_IMAGE"][0]; t_.links.new(imn.outputs["Alpha"], bsd.inputs["Alpha"])
bpy.ops.mesh.primitive_plane_add(size=1); dd = bpy.context.active_object; dd.location = V(0, 0, 0.02); dd.scale = (SPAN * S, SPAN * S, 1); put(dd, dm)
# the mound: a low dirt rise with the rubber
bpy.ops.mesh.primitive_cylinder_add(radius=9 * S, depth=0.8 * S, vertices=48); mo = bpy.context.active_object; mo.location = V(0, 60.5, 0.4); put(mo, mat("mound", "#8F6038", rough=0.95))
bpy.ops.mesh.primitive_cube_add(); rb = bpy.context.active_object; rb.scale = (1.0 * S, 0.25 * S, 0.05 * S); rb.location = V(0, 60.5, 0.85); put(rb, mat("rubber", "#F2F0E8", rough=0.5))
# the foul lines out to where the frame loses them
for sx in (-1, 1):
    bpy.ops.mesh.primitive_cube_add(); fl = bpy.context.active_object; ln = 160
    fl.scale = (ln * S / 2, 0.3 * S, 0.01 * S); fl.rotation_euler = (0, 0, math.radians(45 * sx)); fl.location = V(sx * ln / 2 * 0.7071, ln / 2 * 0.7071, 0.03); put(fl, mat("line", "#F4F4EE", rough=0.7))

# ---------- the stadium ----------
def crowd_tex(w, h, rows, seed):
    rnd = random.Random(seed); im = Image.new("RGB", (w, h), "#070B16"); d = ImageDraw.Draw(im)
    pal = ["#202C48", "#2A3858", "#34415F", "#3E4B6A", "#1A2238", "#5B6580", "#D9D3C4", "#8E96A8", "#C9A24E", "#17606B", "#46526E"]
    wt = [10, 10, 9, 8, 8, 4, 2, 4, 2, 2, 5]
    rh = h / rows; cols = int(w / (rh * 0.62))
    for r in range(rows):
        y0 = r * rh
        d.rectangle((0, y0 + rh * 0.78, w, y0 + rh), fill="#0B1020")            # the tread
        for c in range(cols):
            x = (c + 0.5 + (0.5 if r % 2 else 0)) * (w / cols)
            col = rnd.choices(pal, wt)[0]
            d.rounded_rectangle((x - rh * 0.27, y0 + rh * 0.34, x + rh * 0.27, y0 + rh * 0.86), rh * 0.12, fill=col)
            d.ellipse((x - rh * 0.14, y0 + rh * 0.12, x + rh * 0.14, y0 + rh * 0.4), fill=rnd.choice(["#5B4034", "#7C5A47", "#B08A6E", "#3A2A24", "#D1A98C"]))
    p = os.path.join(TMP, f"crowd{seed}.png"); im.save(p); return p
def fence(theta):  # ft at an angle from the centre line: deepest in centre, bending to the camera past the poles
    t = abs(theta) / 12.7
    return max(150.0, 400.0 - 38.0 * min(t, 1.0) ** 2 - (max(0.0, t - 1.0) ** 1.6) * 120.0)
def ring_mesh(profile, th0, th1, steps, tex_u_per_ft, tex_v, m, name, flipn=False):
    """A surface swept round the plate: profile = [(r_ft offset from the fence, height)]; texture runs along the arc."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); uv = bm.loops.layers.uv.new("UV")
    rows = []; arc = 0.0; prev = None
    for i in range(steps + 1):
        th = th0 + (th1 - th0) * i / steps; r0 = fence(th); a = math.radians(th)
        col = []
        for (dr, hh) in profile:
            r = max(60.0, r0 + dr); col.append(bm.verts.new(V(r * math.sin(a), r * math.cos(a) , hh)))
        pos = (r0 * math.sin(a), r0 * math.cos(a))
        if prev: arc += math.hypot(pos[0] - prev[0], pos[1] - prev[1])
        prev = pos; rows.append((col, arc))
    for i in range(steps):
        (c0, u0), (c1, u1) = rows[i], rows[i + 1]
        for j in range(len(profile) - 1):
            f = bm.faces.new((c0[j], c1[j], c1[j + 1], c0[j + 1]) if not flipn else (c0[j], c0[j + 1], c1[j + 1], c1[j]))
            vs = [(u0, j), (u1, j), (u1, j + 1), (u0, j + 1)] if not flipn else [(u0, j), (u0, j + 1), (u1, j + 1), (u1, j)]
            for l, (u, jj) in zip(f.loops, vs): l[uv].uv = (u * tex_u_per_ft, jj / (len(profile) - 1) * tex_v)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return put(o, m)
TH0, TH1 = -70, 70
wall = img_mat("wall", os.path.join(TMP, "wallpad.png") if False else turf_tex(), 0.8)  # placeholder, replaced below
wall_m = mat("wallm", "#0C3B26", rough=0.45, coat=0.4)
ring_mesh([(0, 0), (0, 10)], TH0, TH1, 140, 0.1, 1, wall_m, "wall")
ring_mesh([(0, 10), (0, 10.8)], TH0, TH1, 140, 0.1, 1, mat("wtop", "#E2C07A", rough=0.3, metal=1.0), "walltop")
cm1 = img_mat("crowd1", crowd_tex(2048, 512, 12, 1), rough=0.85)
cm2 = img_mat("crowd2", crowd_tex(2048, 640, 15, 2), rough=0.85)
navy = mat("navy", "#0A1124", rough=0.5, coat=0.3)
# lower deck: rakes up and back from just behind the wall; a fascia; the upper deck; the roof soffit
ring_mesh([(14, 14), (74, 46)], TH0, TH1, 140, 1 / 70.0, 1, cm1, "lower")
ring_mesh([(14, 10), (14, 14)], TH0, TH1, 140, 0.1, 1, navy, "lowerlip")
ring_mesh([(74, 46), (74, 60)], TH0, TH1, 140, 0.1, 1, navy, "fascia")
ring_mesh([(118, 64), (200, 118)], TH0, TH1, 140, 1 / 78.0, 1, cm2, "upper")
ring_mesh([(74, 60), (118, 64)], TH0, TH1, 140, 0.1, 1, navy, "concourse")
ring_mesh([(200, 118), (210, 160)], TH0, TH1, 140, 0.1, 1, navy, "backwall")
ring_mesh([(210, 160), (60, 150), (14, 112)], TH0, TH1, 140, 0.1, 1, mat("roof", "#05080F", rough=0.8), "roof", flipn=True)
# the gold ribbon on the fascia (a thin lit band) and a navy outfield ad ribbon on the wall
ring_mesh([(73.6, 52), (73.6, 55)], TH0, TH1, 140, 0.1, 1, mat("ribbon", "#E2C07A", rough=0.3, emit="#E2C07A", es=1.6), "ribbon_l")
ring_mesh([(-0.3, 4.5), (-0.3, 6.5)], TH0, TH1, 140, 0.1, 1, mat("wallband", "#0A1730", rough=0.4, coat=0.5), "wallband")

# foul poles
for sx in (-1, 1):
    bx, bz, by = at_px(195 + sx * 180, 168, 410)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.5 * S, depth=70 * S, vertices=16); pl = bpy.context.active_object; pl.location = V(bx, bz, 35); put(pl, mat("pole", "#E2C07A", rough=0.3, metal=1.0, emit="#E2C07A", es=0.4))
# signs on the stands and the radar board, at the world rectangles the game draws them in (rows above the wall are unwarped)
def board(rect, d, text, size=0.62):
    x0, y0, x1, y1 = rect
    a = at_px(x0, y0, d); b = at_px(x1, y0, d); c = at_px(x1, y1, d); e = at_px(x0, y1, d)
    quad(V(*[a[0], a[1], a[2]]), V(b[0], b[1], b[2]), V(c[0], c[1], c[2]), V(e[0], e[1], e[2]), img_mat("s" + text, label(text, 240, 90, size=size), rough=0.4, emit=0.9), uv=((0, 1), (1, 1), (1, 0), (0, 0)))
# (the stands face the plate, so a plane at constant depth d is a fair stand-in for a sign hung from the fascia)
board((127, 105, 175, 127), 548, "DEEP"); board((70, 140, 119, 157), 468, "450 CLUB", 0.5); board((267, 142, 318, 158), 468, "JOULZ"); board((219, 38, 252, 53), 640, "LIGHTS", 0.5)
rd = at_px(284, 38, 560), at_px(381, 38, 560), at_px(381, 77, 560), at_px(284, 77, 560)
quad(V(*rd[0]), V(*rd[1]), V(*rd[2]), V(*rd[3]), mat("radar", "#04060C", rough=0.2, coat=1.0), uv=((0, 0), (1, 0), (1, 1), (0, 1)))
# floodlight banks on the roof truss
lamp = mat("lamp", "#FFF3DE", rough=0.5, emit="#FFF0D6", es=18.0)
for px_ in (30, 110, 195, 280, 360, 440, -50, -130, 520):
    x, z, y = at_px(px_, 16, 640)
    for r in range(2):
        quad(V(x - 14, z, y + r * 7), V(x + 14, z, y + r * 7), V(x + 14, z, y + r * 7 + 5), V(x - 14, z, y + r * 7 + 5), lamp)
    # each bank lights the field
    bpy.ops.object.light_add(type="AREA", location=V(x, z - 60, y - 6)); l = bpy.context.active_object; l.data.shape = "RECTANGLE"; l.data.size = 40 * S; l.data.size_y = 20 * S
    l.data.energy = 9000; l.data.color = (1.0, 0.96, 0.9)
    tc = l.constraints.new("TRACK_TO"); tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
    bpy.ops.object.empty_add(location=V(x * 0.3, 120, 0)); tc.target = bpy.context.active_object
# a broad soft key for the infield and the stands
bpy.ops.object.light_add(type="AREA", location=V(0, 90, 150)); l = bpy.context.active_object; l.data.size = 260 * S; l.data.energy = 25000; l.rotation_euler = (0, 0, 0)

# ---------- the camera ----------
bpy.ops.object.camera_add(location=V(CAM_X, -CAM_BACK, CAM_H)); cam = bpy.context.active_object; sc.camera = cam
cam.rotation_euler = (math.pi / 2, 0, 0)
cam.data.sensor_fit = "HORIZONTAL"; cam.data.sensor_width = 36.0 * WIDE / 390.0; cam.data.lens = F / 390.0 * 36.0
cam.data.shift_x = -((CX - SRC_X0) - WIDE / 2) / WIDE; cam.data.shift_y = -(SRC_ROWS / 2 - YH) / WIDE
sc.render.filepath = OUT; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True); print("rendered", OUT)
