"""Graphics mock-up, Cue Ball: the table, balls and cue in Blender (Cycles CPU, top-down orthographic, the game's own
world units: 390 x 740, y down). Reads state.json from pool_state.ts. Mock-up tooling only.
  python scripts/graphics-mockups/pool_scene.py <state.json> <out.png> [--turn=0|1] [--k=3] [--samples=48]
"""
import bpy, json, math, sys, os, random
from PIL import Image, ImageDraw, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = {a.split("=")[0][2:]: a.split("=")[1] for a in sys.argv[1:] if a.startswith("--") and "=" in a}
state = json.load(open(args[0])); OUT = args[1]
TURN = int(opt.get("turn", 0)); K = float(opt.get("k", 3)); SAMPLES = int(opt.get("samples", 48)); MX = float(opt.get("mx", 0))
W, H = state["W"], state["H"]
U = 0.1  # one world unit in Blender units
def P(x, y, z=0): return (x * U, -y * U, z * U)
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TMP, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.cycles.seed = 7
sc.render.resolution_x = int((W + 2 * MX) * K); sc.render.resolution_y = int(H * K); sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "Filmic" if "Filmic" in [e.identifier for e in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "AgX"
sc.view_settings.look = "None"; sc.view_settings.exposure = -0.15
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.01, 0.012, 0.02, 1); bg.inputs[1].default_value = 1.0

def hexc(h, a=1.0):
    h = h.lstrip("#"); r, g, b = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    return (f(r), f(g), f(b), a)

def mat(name, base, rough=0.5, metal=0.0, coat=0.0, coat_r=0.05, extra=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base if len(base) == 4 else hexc(base)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for k in ("Coat Weight", "Clearcoat"):
        if k in b.inputs: b.inputs[k].default_value = coat; break
    for k in ("Coat Roughness", "Clearcoat Roughness"):
        if k in b.inputs: b.inputs[k].default_value = coat_r; break
    if extra: extra(m, b)
    return m

def put(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m); return obj

def box(name, x0, y0, x1, y1, z0, z1, m, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add()
    o = bpy.context.active_object; o.name = name
    o.location = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    o.scale = ((x1 - x0) * U / 2, (y1 - y0) * U / 2, (z1 - z0) * U / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL"); bv.width = bevel * U; bv.segments = 3; bv.limit_method = "ANGLE"
    return put(o, m)

# ---------- materials ----------
def noise_bump(scale, strength, rough_node=None):
    def f(m, b):
        t = m.node_tree; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 8
        bm = t.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = strength
        t.links.new(n.outputs["Fac"], bm.inputs["Height"]); t.links.new(bm.outputs["Normal"], b.inputs["Normal"])
    return f
cloth = mat("cloth", "#0F6844", rough=0.9, extra=noise_bump(900, 0.25))
cloth_c = mat("cloth_c", "#0F5A3A", rough=0.95, extra=noise_bump(900, 0.25))
def wood_f(m, b):
    t = m.node_tree; tc = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1, 14, 1)
    w = t.nodes.new("ShaderNodeTexWave"); w.wave_type = "BANDS"; w.inputs["Scale"].default_value = 18; w.inputs["Distortion"].default_value = 6; w.inputs["Detail"].default_value = 3
    cr = t.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = hexc("#2A0D07"); cr.color_ramp.elements[1].color = hexc("#6A2A12")
    t.links.new(tc.outputs["Object"], mp.inputs["Vector"]); t.links.new(mp.outputs["Vector"], w.inputs["Vector"])
    t.links.new(w.outputs["Color"], cr.inputs["Fac"]); t.links.new(cr.outputs["Color"], b.inputs["Base Color"])
wood = mat("wood", "#3A140B", rough=0.38, coat=0.55, coat_r=0.28, extra=wood_f)
brass = mat("brass", "#D8B25A", rough=0.22, metal=1.0)
pearl = mat("pearl", "#F2EEE4", rough=0.18, coat=1.0, coat_r=0.05)
leather = mat("leather", "#0A0A0C", rough=0.7)
hole = mat("hole", "#000000", rough=1.0)
def floor_f(m, b):
    t = m.node_tree; tc = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, math.radians(45))
    br = t.nodes.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 3.0; br.inputs["Mortar Size"].default_value = 0.012
    br.inputs["Color1"].default_value = hexc("#241208"); br.inputs["Color2"].default_value = hexc("#321A0C"); br.inputs["Mortar"].default_value = hexc("#0B0604")
    br.inputs["Brick Width"].default_value = 0.5; br.inputs["Row Height"].default_value = 0.25
    t.links.new(tc.outputs["Object"], mp.inputs["Vector"]); t.links.new(mp.outputs["Vector"], br.inputs["Vector"]); t.links.new(br.outputs["Color"], b.inputs["Base Color"])
floor = mat("floor", "#241208", rough=0.7, coat=0.0, extra=floor_f)

# ---------- room ----------
bpy.ops.mesh.primitive_plane_add(size=1); fl = bpy.context.active_object; fl.scale = (60, 90, 1); fl.location = P(W / 2, H / 2, -4); put(fl, floor)
CL, CR, CT, CB = 32, 358, 58, 698; RAIL = 24; MY = (CT + CB) / 2
RT = 7  # rail top height above the bed
# bed
box("bed", CL - 2, CT - 2, CR + 2, CB + 2, -2, 0, cloth)
# rails (wood): leave the pocket mouths to the discs on top
O = RAIL
for (x0, y0, x1, y1) in [(CL - O, CT - O, CR + O, CT), (CL - O, CB, CR + O, CB + O), (CL - O, CT - O, CL, CB + O), (CR, CT - O, CR + O, CB + O)]:
    box("rail", x0, y0, x1, y1, -2, RT, wood, bevel=2.2)
# cushions: raised cloth noses along each side, mitred by the pocket gaps
CU = 8; GAP_C = 24; GAP_S = 20
def cush(x0, y0, x1, y1): box("cushion", x0, y0, x1, y1, 0, 5.5, cloth_c, bevel=2.4)
cush(CL + GAP_C, CT, CR - GAP_C, CT + CU); cush(CL + GAP_C, CB - CU, CR - GAP_C, CB)
cush(CL, CT + GAP_C, CL + CU, MY - GAP_S); cush(CL, MY + GAP_S, CL + CU, CB - GAP_C)
cush(CR - CU, CT + GAP_C, CR, MY - GAP_S); cush(CR - CU, MY + GAP_S, CR, CB - GAP_C)
# pockets: black mouth with a brass ring and a leather collar
pockets = [(CL - 4, CT - 4, 16), (CR + 4, CT - 4, 16), (CL - 7, MY, 14), (CR + 7, MY, 14), (CL - 4, CB + 4, 16), (CR + 4, CB + 4, 16)]
for (px_, py_, r) in pockets:
    bpy.ops.mesh.primitive_cylinder_add(radius=(r + 4) * U, depth=0.2 * U, vertices=64); c = bpy.context.active_object; c.location = P(px_, py_, RT + 0.6); put(c, leather)
    bpy.ops.mesh.primitive_cylinder_add(radius=(r + 0.5) * U, depth=0.4 * U, vertices=64); c = bpy.context.active_object; c.location = P(px_, py_, RT + 0.9); put(c, hole)
    bpy.ops.mesh.primitive_torus_add(major_radius=(r + 2.6) * U, minor_radius=1.9 * U, major_segments=64, minor_segments=16); t = bpy.context.active_object; t.location = P(px_, py_, RT + 1.2); put(t, brass)
# diamond sights (pearl) along the rails
def diamond(x, y):
    bpy.ops.mesh.primitive_cube_add(); d = bpy.context.active_object; d.scale = (2.6 * U, 2.6 * U, 0.5 * U); d.rotation_euler = (0, 0, math.radians(45)); d.location = P(x, y, RT + 0.2); put(d, pearl)
    bv = d.modifiers.new("b", "BEVEL"); bv.width = 0.3 * U; bv.segments = 2
for i in range(1, 8):
    if i == 4: pass
    x = CL + (CR - CL) * i / 8
    if i != 4:
        diamond(x, CT - O / 2); diamond(x, CB + O / 2)
for i in range(1, 8):
    y = CT + (CB - CT) * i / 8
    if i != 4:
        diamond(CL - O / 2, y); diamond(CR + O / 2, y)
# baulk line + spot as a faint chalk mark on the bed
bpy.ops.mesh.primitive_plane_add(size=1); bl = bpy.context.active_object; bl.scale = ((CR - CL) * U, 0.35 * U, 1); bl.location = P(W / 2, CB - 128, 0.02)
put(bl, mat("chalk", "#2F8B63", rough=0.9))

# ---------- balls ----------
R = 9.5  # the app's drawn ball radius
COL = {1: "#F2C230", 2: "#1F4FBF", 3: "#D22B2B", 4: "#5B2A86", 5: "#E8752A", 6: "#1E7A3E", 7: "#7A1F2A", 8: "#111114"}
def ball_tex(shown):
    key = os.path.join(TMP, f"ball{shown}.png")
    w, h = 1024, 512
    n = shown if shown != 0 else None
    col = COL[(shown - 8) if shown > 8 else shown] if n else "#F4F1E8"
    im = Image.new("RGB", (w, h), "#F6F3EA" if (n and n > 8) or not n else col)
    d = ImageDraw.Draw(im)
    if n and n > 8: d.rectangle((0, int(h * 0.27), w, int(h * 0.73)), fill=col)
    try: f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 128)
    except Exception: f = ImageFont.load_default()
    if n:
        for cx in (0, w * 0.5, w):  # two patches, 180 degrees apart (u = .5 faces +X, u = 0 / 1 faces -X)
            cy = h / 2
            d.ellipse((cx - 92, cy - 92, cx + 92, cy + 92), fill="#F8F6EE")
            tw = d.textlength(str(n), font=f)
            d.text((cx - tw / 2, cy - 74), str(n), fill="#101014", font=f)
    else:
        for cx, cy in ((0, h * 0.5), (w * 0.5, h * 0.5), (w, h * 0.5)):
            d.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), fill="#C23B2E")
    im.save(key); return key
def ball_mat(shown, cue=False):
    m = bpy.data.materials.new(f"ball{shown}"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    img = t.nodes.new("ShaderNodeTexImage"); img.image = bpy.data.images.load(ball_tex(0 if cue else shown)); img.interpolation = "Smart"
    t.links.new(img.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.16
    for k in ("Coat Weight", "Clearcoat"):
        if k in b.inputs: b.inputs[k].default_value = 1.0; break
    for k in ("Coat Roughness", "Clearcoat Roughness"):
        if k in b.inputs: b.inputs[k].default_value = 0.02; break
    return m
rng = random.Random(11)
for bl_ in state["balls"]:
    cue = bl_["id"] == 0
    bpy.ops.mesh.primitive_uv_sphere_add(radius=R * U, segments=96, ring_count=48); s = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    s.location = P(bl_["x"], bl_["y"], R)
    # texture patch (u = .25 / .75, equator) faces +X / -X; pole along Z.  Turn it so a patch faces the camera (+Z) with
    # the number upright, plus a little natural yaw.
    yaw = -90 + rng.uniform(-25, 25) + (90 if TURN else 0)
    s.rotation_euler = (0, math.radians(-90), math.radians(yaw))
    put(s, ball_mat(bl_["shown"], cue))
# cue ball: no number
# ---------- cue stick ----------
a = state["aim"]; cx, cy = state["cue"]["x"], state["cue"]["y"]
ux, uy = a["dx"], a["dy"]; pull = 14 + 26 * a["power"]  # the tip's gap behind the cue ball
tipx, tipy = cx - ux * (R + pull), cy - uy * (R + pull)
L = 560; tilt = math.radians(5)
def cyl(r0, r1, length, m, off, name):
    bpy.ops.mesh.primitive_cone_add(radius1=r0 * U, radius2=r1 * U, depth=length * U, vertices=48)
    c = bpy.context.active_object; c.name = name; bpy.ops.object.shade_smooth(); put(c, m)
    return c
tex_ang = math.atan2(-uy, -ux)
def stick_part(r0, r1, d0, d1, m, name):
    ln = d1 - d0; mid = (d0 + d1) / 2
    c = cyl(r0, r1, ln, m, 0, name)
    # axis (cone's +Z) points away from the ball along (-ux, -uy), tilted up by `tilt`
    dxw, dyw = -ux * math.cos(tilt), -uy * math.cos(tilt); dzw = math.sin(tilt)
    c.location = P(tipx + dxw * mid, tipy + dyw * mid, R + 2.5 + dzw * mid)
    # rotate +Z onto (dx, -dy, dz) in Blender coordinates
    import mathutils
    v = mathutils.Vector((dxw, -dyw, dzw)); c.rotation_euler = mathutils.Vector((0, 0, 1)).rotation_difference(v).to_euler()
    return c
maple = mat("maple", "#E9CF9B", rough=0.3, coat=0.6, extra=None)
walnut = mat("walnut", "#2A140C", rough=0.3, coat=0.8)
blue = mat("chalk_tip", "#3B6FD0", rough=0.9)
white = mat("ferrule", "#F3F0E6", rough=0.3)
stick_part(1.8, 2.0, 0, 2.0, blue, "tip")
stick_part(2.0, 2.2, 2.0, 5.0, white, "ferrule")
stick_part(2.2, 3.4, 5.0, 300, maple, "shaft")
stick_part(3.4, 3.8, 300, 306, brass, "joint")
stick_part(3.8, 4.8, 306, L, walnut, "butt")
# ---------- lights + camera ----------
def area(name, loc, size, energy, color=(1, 1, 1), shape="RECTANGLE"):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.active_object; l.data.shape = shape; l.data.size = size; l.data.energy = energy; l.data.color = color; l.name = name
    tc = l.constraints.new("TRACK_TO"); tc.target = TARGET; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"; return l
bpy.ops.object.empty_add(location=P(W / 2, H / 2, 0)); TARGET = bpy.context.active_object
# two soft lights off the table's axis, so the varnish reflects dark rather than a hot spot, and a gentle top wash
area("key", P(-90, H * 0.30, 230), 60, 14000, (1.0, 0.96, 0.9))
area("rim", P(W + 90, H * 0.70, 230), 60, 9000, (0.9, 0.95, 1.0))
area("top", P(W / 2, H / 2, 260), 300, 7000, (1, 1, 1))
area("balls", P(W / 2, H * 0.3, 150), 220, 9000, (1.0, 0.98, 0.94))
bpy.ops.object.camera_add(location=P(W / 2, H / 2, 120)); cam = bpy.context.active_object
cam.data.type = "ORTHO"; cam.data.ortho_scale = H * U; cam.rotation_euler = (0, 0, 0)
sc.camera = cam
sc.render.filepath = OUT; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
print("rendered", OUT)
