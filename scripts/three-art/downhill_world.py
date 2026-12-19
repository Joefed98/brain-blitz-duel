# Downhill's Blender renders behind its three.js scene (moved from Joe's signed-off gallery, #724,
# docs/mockups/downhill-gallery/blender/downhill_world.py, unchanged but for where it writes). Renders, with Cycles on the
# CPU, into the folder given by --out=<dir> (default: a "downhill-renders" folder beside the project), as PNGs that
# scripts/three-art/downhill.py --renders=<dir> packs into public/3d/downhill/ as WebP:
#   dh-range.png      the lit mountain range at golden hour (sun low, ahead and to the left), transparent sky, the far
#                     peaks hazed into the sky's colour by distance (aerial perspective in the shader)
#   dh-pine-<n>.png   four snow-laden pines, lit by the same low sun, seen from a little above (the chase camera's pitch)
# Run with bpy as a module (no Blender binary needed):  python downhill_world.py [range|pines] [--fast]
# Everything is procedural from fixed seeds, so the same script gives the same pictures.
import math, os, sys
import numpy as np
import bpy
from mathutils import Vector

OUT = next((a[6:] for a in sys.argv[1:] if a.startswith("--out=")), os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "downhill-renders"))
os.makedirs(OUT, exist_ok=True)
FAST = "--fast" in sys.argv
WHAT = [a for a in sys.argv[1:] if not a.startswith("--")] or ["range", "pines"]

# the light, shared with the three.js scene (downhillScene.js SUN_DIR): low from the left, 11 degrees up.
# Blender: the camera looks along +Y, +X is right, +Z up.
SUN_AZ = math.radians(100)  # left of the view direction (a little behind you)
SUN_EL = math.radians(11)
TO_SUN = Vector((-math.sin(SUN_AZ) * math.cos(SUN_EL), math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL)))
SUN_RGB = (1.0, 0.56, 0.3)
SKY_RGB = (0.26, 0.4, 0.82)
HAZE_RGB = (0.62, 0.62, 0.78)  # the sky's colour just above the range in the page's sky dome


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24 if FAST else 96
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.cycles.max_bounces = 4
    w = bpy.data.worlds.new("sky")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*SKY_RGB, 1)
    bg.inputs[1].default_value = 0.55
    sc.world = w
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 9.0
    sun.data.color = SUN_RGB
    sun.data.angle = math.radians(1.2)
    sun.rotation_euler = (-TO_SUN).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(sun)
    return sc


def node(nt, kind, loc=(0, 0), **inputs):
    n = nt.nodes.new(kind)
    n.location = loc
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n


# ---------------------------------------------------------------- noise (numpy, seeded)
def value_noise(shape, cells, rnd):
    h, w = shape
    gy, gx = cells
    g = rnd.random((gy + 3, gx + 3))
    ys = np.linspace(0, gy, h, endpoint=False)
    xs = np.linspace(0, gx, w, endpoint=False)
    y0 = ys.astype(int); x0 = xs.astype(int)
    fy = ys - y0; fx = xs - x0
    sy = fy * fy * (3 - 2 * fy); sx = fx * fx * (3 - 2 * fx)
    a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x0 + 1)]
    c = g[np.ix_(y0 + 1, x0)]; d = g[np.ix_(y0 + 1, x0 + 1)]
    top = a + (b - a) * sx[None, :]
    bot = c + (d - c) * sx[None, :]
    return top + (bot - top) * sy[:, None]


def ridged(shape, base, octaves, seed):
    rnd = np.random.default_rng(seed)
    out = np.zeros(shape); amp = 1.0; tot = 0; prev = np.ones(shape)
    for o in range(octaves):
        cy, cx = base[0] * 2 ** o, base[1] * 2 ** o
        n = 1 - np.abs(2 * value_noise(shape, (cy, cx), rnd) - 1)
        n = n * n
        out += n * amp * (0.5 + 0.5 * prev)
        prev = n
        tot += amp
        amp *= 0.5
    return out / tot


def grid_mesh(name, X, Y, Z):
    h, w = Z.shape
    verts = np.stack([X, Y, Z], -1).reshape(-1, 3)
    idx = np.arange(h * w).reshape(h, w)
    faces = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist(), [], faces.tolist())
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mountain_material(name, haze_near, haze_far, rock, snow_line):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = node(nt, "ShaderNodeOutputMaterial", (900, 0))
    geo = node(nt, "ShaderNodeNewGeometry", (-900, 0))
    sep = node(nt, "ShaderNodeSeparateXYZ", (-700, 0))
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    tex = node(nt, "ShaderNodeTexNoise", (-900, -250), Scale=0.011, Detail=8.0)
    nt.links.new(geo.outputs["Position"], tex.inputs["Vector"])
    jit = nt.nodes.new("ShaderNodeMath")
    jit.operation = "MULTIPLY_ADD"
    jit.inputs[1].default_value = 0.34
    jit.inputs[2].default_value = -0.17
    nt.links.new(tex.outputs["Fac"], jit.inputs[0])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(sep.outputs["Z"], add.inputs[0])
    nt.links.new(jit.outputs[0], add.inputs[1])
    ramp = node(nt, "ShaderNodeValToRGB", (-300, 0))
    el = ramp.color_ramp.elements
    el[0].position = snow_line; el[0].color = (*rock, 1)
    el[1].position = snow_line + 0.06; el[1].color = (0.93, 0.95, 1.0, 1)
    nt.links.new(add.outputs[0], ramp.inputs[0])
    bsdf = node(nt, "ShaderNodeBsdfPrincipled", (0, 0), Roughness=0.55)
    nt.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
    # aerial perspective: towards the haze colour with distance from the camera
    cam = node(nt, "ShaderNodeCameraData", (-300, 300))
    mr = node(nt, "ShaderNodeMapRange", (-100, 300))
    mr.inputs["From Min"].default_value = haze_near
    mr.inputs["From Max"].default_value = haze_far
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.7
    nt.links.new(cam.outputs["View Distance"], mr.inputs["Value"])
    em = node(nt, "ShaderNodeEmission", (0, -250), Strength=1.0)
    em.inputs["Color"].default_value = (*HAZE_RGB, 1)
    mix = node(nt, "ShaderNodeMixShader", (500, 0))
    nt.links.new(mr.outputs[0], mix.inputs[0])
    nt.links.new(bsdf.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


def render_range():
    sc = reset()
    W, H = (1600, 400) if FAST else (3200, 800)
    sc.render.resolution_x, sc.render.resolution_y = W, H
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = (0, -1400, 60)
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.angle = math.radians(62)
    cam.data.clip_end = 20000
    cam.rotation_euler = (math.radians(90 + 5.2), 0, 0)
    # three layers far to near: a high range with big peaks, a middle range, a low near ridge
    layers = [
        ("far", 2600, 900, 600, 7, 0.82, 0.28, (0.13, 0.12, 0.14)),
        ("mid", 1900, 520, 360, 11, 0.70, 0.33, (0.1, 0.09, 0.11)),
        ("near", 1500, 300, 190, 23, 0.58, 0.38, (0.07, 0.065, 0.08)),
    ]
    for li, (name, wid, dep, peak, seed, sharp, snow_line, rock) in enumerate(layers):
        nx, ny = (320, 110) if FAST else (640, 220)
        xs = np.linspace(-wid, wid, nx)
        ys = np.linspace(0, dep, ny)
        X, Y = np.meshgrid(xs, ys)
        R = ridged((ny, nx), (3, 9), 6, seed)
        rnd = np.random.default_rng(seed + 100)
        # a few big horns along the crest
        horns = np.zeros_like(X)
        for k in range(5 if name == "far" else 4):
            hx = rnd.uniform(-wid * 0.85, wid * 0.85)
            hy = dep * rnd.uniform(0.45, 0.7)
            r = rnd.uniform(120, 260) * (1.4 if name == "far" else 1)
            horns += rnd.uniform(0.6, 1.0) * np.exp(-(((X - hx) / r) ** 2 + ((Y - hy) / (r * 0.8)) ** 2))
        crest = np.exp(-(((Y - dep * 0.6) / (dep * 0.36)) ** 2))
        Z = peak * (0.25 + 0.75 * R ** sharp * 1.6) * crest + peak * 0.9 * horns * (0.6 + 0.4 * R)
        Z -= 40
        off = {"far": 2400, "mid": 1500, "near": 800}[name]
        ob = grid_mesh("range_" + name, X, Y + off, Z)
        ob.data.materials.append(mountain_material("m_" + name, 2300, 6200, rock, snow_line))
    sc.render.filepath = os.path.join(OUT, "dh-range.png")
    bpy.ops.render.render(write_still=True)
    print("wrote", sc.render.filepath)


# ---------------------------------------------------------------- pines
def star_cone(name, r, h, pts, seed, droop=0.18, jag=0.32):
    rnd = np.random.default_rng(seed)
    verts = [(0, 0, h)]
    rings = 3
    for k in range(1, rings + 1):
        f = k / rings
        z = h * (1 - f) - droop * h * f * f
        for i in range(pts * 2):
            a = i / (pts * 2) * math.tau + rnd.uniform(-0.08, 0.08)
            rr = r * f * (1 if i % 2 == 0 else 1 - jag) * rnd.uniform(0.85, 1.12)
            verts.append((rr * math.cos(a), rr * math.sin(a), z + (0 if i % 2 == 0 else droop * 0.4 * h * f)))
    faces = []
    n = pts * 2
    for i in range(n):
        faces.append((0, 1 + i, 1 + (i + 1) % n))
    for k in range(rings - 1):
        a0 = 1 + k * n
        b0 = 1 + (k + 1) * n
        for i in range(n):
            faces.append((a0 + i, b0 + i, b0 + (i + 1) % n, a0 + (i + 1) % n))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def flat_mat(name, rgb, rough, sss=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.4, 0.5, 0.7)
    return m


def render_pines():
    sc = reset()
    sc.render.resolution_x, sc.render.resolution_y = (128, 256) if FAST else (256, 512)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 13.2
    el = math.radians(16)
    cam.location = (0, -60 * math.cos(el), 6.3 + 60 * math.sin(el))
    cam.rotation_euler = (math.pi / 2 - el, 0, 0)
    needle = flat_mat("needle", (0.014, 0.04, 0.035), 0.85)
    snow = flat_mat("snow", (0.9, 0.93, 1.0), 0.5, sss=0.15)
    bark = flat_mat("bark", (0.07, 0.04, 0.03), 0.9)
    variants = [(10, 1.0, 0.95), (11, 0.86, 0.8), (9, 1.08, 1.0), (12, 0.8, 0.7)]  # tiers, width, snow cover
    for vi, (tiers, wide, cover) in enumerate(variants):
        for ob in list(sc.collection.objects):
            if ob.type == "MESH":
                bpy.data.objects.remove(ob)
        rnd = np.random.default_rng(300 + vi)
        trunk = bpy.data.objects.new("trunk", bpy.data.meshes.new("trunk"))
        sc.collection.objects.link(trunk)
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.28, radius2=0.12, depth=3.0)
        bm.to_mesh(trunk.data)
        trunk.location = (0, 0, 1.2)
        trunk.data.materials.append(bark)
        H = 11.0
        for k in range(tiers):
            f = k / (tiers - 1)
            z = 1.0 + f * (H - 2.4)
            r = wide * (3.0 * (1 - f) ** 1.1 + 0.35)
            h = 1.9 - 0.5 * f
            c = star_cone(f"t{k}", r, h, 9 + int(4 * (1 - f)), 10 * vi + k)
            c.location = (rnd.uniform(-0.08, 0.08), 0, z)
            c.rotation_euler = (0, 0, rnd.uniform(0, 6.28))
            c.data.materials.append(needle)
            if rnd.random() < cover + 0.15:
                s = star_cone(f"s{k}", r * rnd.uniform(0.86, 0.97), h * 0.62, 9, 500 + 10 * vi + k, droop=0.16, jag=0.4)
                s.location = (c.location.x + rnd.uniform(-0.15, 0.15), rnd.uniform(-0.2, 0.05), z + h * 0.16)
                s.rotation_euler = (0, 0, rnd.uniform(0, 6.28))
                s.data.materials.append(snow)
        top = star_cone("top", 0.45 * wide, 1.6, 6, 900 + vi)
        top.location = (0, 0, H - 1.2)
        top.data.materials.append(needle)
        sc.render.filepath = os.path.join(OUT, f"dh-pine-{vi}.png")
        bpy.ops.render.render(write_still=True)
        print("wrote", sc.render.filepath)


if "range" in WHAT:
    render_range()
if "pines" in WHAT:
    render_pines()
