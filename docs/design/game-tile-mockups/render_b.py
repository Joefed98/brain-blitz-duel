"""Version B: the same layout as A, extruded and rendered in Blender (Cycles, soft studio light, champagne gold and lacquer).
Run with a venv that has `pip install bpy` (outside the repo):  python render_b.py [game ...]   ->  b/<game>.png (416 px)."""
import bpy, bmesh, math, os, sys, glob
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from tiles import *

SAMPLES = int(os.environ.get("B_SAMPLES", "96"))
U = 0.1  # tile unit -> Blender unit

def lin(h):
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1.0)

def P(x, y, z=0.0): return Vector(((x - 50) * U, -(y - 50) * U, z * U))

_mats = {}
def mat(name, base, metal=0.0, rough=0.4, coat=0.0, emit=None, emit_s=0.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes["Principled BSDF"]
    n.inputs["Base Color"].default_value = lin(base)
    n.inputs["Metallic"].default_value = metal
    n.inputs["Roughness"].default_value = rough
    if "Coat Weight" in n.inputs: n.inputs["Coat Weight"].default_value = coat; n.inputs["Coat Roughness"].default_value = 0.12
    if emit:
        n.inputs["Emission Color"].default_value = lin(emit); n.inputs["Emission Strength"].default_value = emit_s
    _mats[name] = m
    return m

def role_mat(game, role):
    c = CAT[game]
    table = {
        "cat": (c, 0, .36, .35), "cat_dark": (mix(c, PLATE, .42), 0, .34, .5), "cat_mid": (mix(c, PLATE, .2), 0, .32, .55),
        "cat_hi": (mix(c, "#FFFFFF", .3), 0, .30, .6), "slate": (SLATE, 0, .38, .4), "cell": ("#26376B", 0, .36, .45),
        "well": ("#0B1226", 0, .7, 0), "ink": ("#050608", 0, .3, .3), "plate": ("#0A1022", 0, .55, .1),
    }
    if role in ("gold", "gold_hi"): return mat("gold", GOLD, 1.0, .22)
    if role == "gun": return mat("gun", "#141C30", .75, .28, .2)
    if role == "ball": return mat("ball", "#EAFDFF", 0, .15, 0, "#BFF6FF", 4.0)
    b, m, r, co = table[role]
    return mat(f"{game}-{role}", b, m, r, co)

def link(o):
    bpy.context.collection.objects.link(o); return o

def finish(o, m, bevel=0.0, smooth=True):
    o.data.materials.append(m)
    if bevel > 0:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 4; b.limit_method = "ANGLE"; b.angle_limit = math.radians(35)
    if smooth:
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40)); o.select_set(False)
    return o

def extrude(pts, z0, t, m, bevel_cap=0.035):
    mesh = bpy.data.meshes.new("m"); bm = bmesh.new()
    vs = [bm.verts.new(P(x, y, z0)) for x, y in pts]
    face = bm.faces.new(vs)
    if face.normal.z < 0: bm.faces.ensure_lookup_table(); face.normal_flip()
    ret = bmesh.ops.extrude_face_region(bm, geom=[face])
    vv = [e for e in ret["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, t * U), verts=vv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh); bm.free()
    return finish(link(bpy.data.objects.new("o", mesh)), m, min(bevel_cap, t * U * 0.38))

def rrect_pts(x, y, w, h, r, n=7):
    pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts

def circ_pts(cx, cy, r, n=72): return [(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n)]

def sphere(cx, cy, r, zc, m, squash=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r * U, location=P(cx, cy, zc))
    o = bpy.context.active_object; o.scale.z = squash; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o

def torus(cx, cy, R, w, z, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R * U, minor_radius=w * U, major_segments=96, minor_segments=16, location=P(cx, cy, z))
    o = bpy.context.active_object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o

def clay(it, m):
    R = it["R"]
    prof = [(0.0, 0.0), (R * .96, 0.0), (R, .5), (R, 2.0), (R * .95, 2.5), (R * .82, 2.9), (R * .7, 3.0), (R * .66, 2.6), (R * .6, 3.0), (R * .3, 3.15), (0.0, 3.2)]
    mesh = bpy.data.meshes.new("clay"); bm = bmesh.new()
    vs = [bm.verts.new((x * U, 0, z * U)) for x, z in prof]
    for a, b in zip(vs, vs[1:]): bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=64)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh); bm.free()
    o = link(bpy.data.objects.new("clay", mesh)); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth(); o.select_set(False)
    o.rotation_euler = (math.radians(it["tilt"]), 0, math.radians(-it["rot"]))
    o.location = P(it["cx"], it["cy"], it["z0"] + R * math.sin(math.radians(it["tilt"])) * 0.95 + 1.0)
    return o

EXTRA = {}   # role -> material, for render_b2
HOOKS = {}   # kind -> function(item), for render_b2

def build(game, items=None, pre=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    if pre: pre()
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8; sc.render.resolution_x = sc.render.resolution_y = 416
    sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = -0.35
    # world: a dim studio sky so metals have something to reflect
    w = bpy.data.worlds.new("w"); w.use_nodes = True; sc.world = w
    studio = os.path.join(bpy.utils.system_resource("DATAFILES"), "studiolights", "world", "studio.exr")
    nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(studio)
    bg = nt.nodes["Background"]; bg.inputs["Strength"].default_value = 0.22
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    # plate
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); pl = bpy.context.active_object
    pl.data.materials.append(mat("plate", "#050915", 0, .95, 0))
    c = CAT[game]
    for it in (items if items is not None else layout(game)):
        k, role = it["k"], it["role"]; m = EXTRA[role] if role in EXTRA else role_mat(game, role)
        if k == "rrect": extrude(rrect_pts(it["x"], it["y"], it["w"], it["h"], it["r"]), it["z0"], it["t"], m)
        elif k == "circle": extrude(circ_pts(it["cx"], it["cy"], it["r"]), it["z0"], it["t"], m)
        elif k == "poly": extrude(it["pts"] if not isinstance(it["pts"], list) else it["pts"], it["z0"], it["t"], m)
        elif k == "sphere":
            r = it["r"]
            if role == "ball": sphere(it["cx"], it["cy"], r, it["z0"] + r + 3.2, m)
            else: sphere(it["cx"], it["cy"], r, it["z0"] + r * .8, m, .8)
        elif k == "spike":
            zc = it["z0"] + 16.5 * .8
            L = it["r1"] - it["r0"]; mid = (it["r0"] + it["r1"]) / 2
            bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=it["w"] / 2 * U, radius2=0.5 * U, depth=L * U,
                                            location=P(it["cx"] + math.cos(it["a"]) * mid, it["cy"] + math.sin(it["a"]) * mid, zc))
            o = bpy.context.active_object; o.rotation_euler = (0, math.radians(90), -it["a"]); bpy.ops.object.shade_smooth(); o.data.materials.append(m)
            sphere(it["cx"] + math.cos(it["a"]) * it["r1"], it["cy"] + math.sin(it["a"]) * it["r1"], 2.0, zc, mat("tip", c, 0, .25, .6, c, 1.2))
        elif k == "band": torus(it["cx"], it["cy"], it["r"], .9, it["z0"] + 16.5 * .8, m)
        elif k == "ring": torus(it["cx"], it["cy"], it["r"], it["w"] / 2 * 1.2, it["w"] / 2 * 1.2, m)
        elif k == "tick":
            a = math.radians(it["a"])
            bpy.ops.mesh.primitive_cube_add(size=1, location=P(it["cx"], it["cy"], .9)); o = bpy.context.active_object
            o.scale = (it["len"] * U, it["w"] * U, 1.8 * U); o.rotation_euler = (0, 0, -a); o.data.materials.append(m)
            bv = o.modifiers.new("b", "BEVEL"); bv.width = .02; bv.segments = 3
        elif k == "clay": clay(it, m)
        elif k in HOOKS: HOOKS[k](it, m)
    # lights: a big soft key top-left, a cool rim, a category-tinted spot on the plate
    def area(name, loc, size, energy, colour):
        d = bpy.data.lights.new(name, "AREA"); d.size = size; d.energy = energy; d.color = colour[:3]
        o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
        direction = Vector((0, 0, 0)) - Vector(loc); o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    area("key", (-6, 5, 13), 9, 1500, (1, .97, .92, 1))
    area("rim", (8, 5, 7), 7, 500, lin("#BCD9FF"))
    area("fill", (0, -10, 7), 10, 120, lin("#FFE7C4"))
    area("tint", (-9, 8, 3), 6, 1200, lin(c))
    cam = bpy.data.cameras.new("cam"); cam.lens = 85; cam.sensor_width = 36
    co = bpy.data.objects.new("cam", cam); bpy.context.collection.objects.link(co)
    t = math.radians(13); h = 27.0
    co.location = (0, -h * math.sin(t), h * math.cos(t)); co.rotation_euler = (t, 0, 0); sc.camera = co
    return sc

if __name__ == "__main__":
    out = os.path.join(HERE, "b"); os.makedirs(out, exist_ok=True)
    for g in (sys.argv[1:] or ORDER):
        sc = build(g); sc.render.filepath = os.path.join(out, g + ".png"); bpy.ops.render.render(write_still=True); print("rendered", g, flush=True)
