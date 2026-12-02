"""Game tile mock-ups v3 (2 Dec 2026): one rendered hero object per game, three option styles.
  A  Studio    the object in 3/4 view on the dark navy studio floor, category light pooled behind it, gold accents
  B  Colour    the object on a lacquered field of its own category colour, gold and ivory pieces
  C  Close-up  a low macro crop with shallow focus, category rim light
No text is baked in: the gallery sets the name as live text. Run with bpy in a venv outside the repo:
  python render.py [game[:style] ...]   ->  out/<game>-<style>.png (416 px)
Env: TILE_SAMPLES (default 64), ARCHIVO_TTF (a static Archivo 800 / wdth 125 instance, for Box Six's digits and the ball numbers)."""
import bpy, math, os, sys, random
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT = os.path.join(HERE, "out"); TMP = os.path.join(OUT, "_tex"); os.makedirs(TMP, exist_ok=True)
FONT = os.environ.get("ARCHIVO_TTF", "")
SAMPLES = int(os.environ.get("TILE_SAMPLES", "64"))
GAMES = ["sudoku", "unblock", "breaker", "pool", "freecell", "skyline"]
STYLES = ["a", "b", "c"]
CAT = {"sudoku": "#2ED3B7", "unblock": "#B26BFF", "breaker": "#36E2F5", "pool": "#4CC24A", "freecell": "#FF5C93", "skyline": "#FF4D4D"}
GOLD = "#E2C07A"

def lin(h):
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1.0)
def mix(a, b, t):
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02X%02X%02X" % tuple(round(pa[k] + (pb[k] - pa[k]) * t) for k in range(3))

_m = {}
def mat(name, col, metal=0.0, rough=0.4, coat=0.0, emit=None, es=0.0, spec=0.5):
    if name in _m: return _m[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes["Principled BSDF"]
    n.inputs["Base Color"].default_value = lin(col); n.inputs["Metallic"].default_value = metal
    n.inputs["Roughness"].default_value = rough
    if "Specular IOR Level" in n.inputs: n.inputs["Specular IOR Level"].default_value = spec
    if coat: n.inputs["Coat Weight"].default_value = coat; n.inputs["Coat Roughness"].default_value = 0.08
    if emit: n.inputs["Emission Color"].default_value = lin(emit); n.inputs["Emission Strength"].default_value = es
    _m[name] = m; return m
def gold(): return mat("gold", "#F0CF86", 1.0, 0.24)
def tex_mat(name, path, rough=0.45, coat=0.25):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path); t.extension = "EXTEND"
    nt.links.new(t.outputs["Color"], n.inputs["Base Color"]); n.inputs["Roughness"].default_value = rough
    if coat: n.inputs["Coat Weight"].default_value = coat
    return m

def _bevel(o, w, seg=4):
    if w > 0:
        b = o.modifiers.new("bv", "BEVEL"); b.width = w; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    try: bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    except Exception: pass
def box(c, s, m, bev=0.04, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.active_object
    o.scale = s; bpy.ops.object.transform_apply(scale=True); o.rotation_euler = rot
    o.data.materials.append(m); _bevel(o, min(bev, min(s) * 0.45)); return o
def cyl(c, r, d, m, rot=(0, 0, 0), bev=0.02, v=96):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=c, rotation=rot); o = bpy.context.active_object
    o.data.materials.append(m); _bevel(o, min(bev, d * 0.45)); return o
def sph(c, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r, location=c, rotation=rot); o = bpy.context.active_object
    bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
_font = None
def text(s, c, size, depth, m, rot=(0, 0, 0)):
    global _font
    cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.size = size; cu.extrude = depth; cu.bevel_depth = size * 0.012
    cu.align_x = "CENTER"; cu.align_y = "CENTER"
    if FONT:
        _font = _font or bpy.data.fonts.load(FONT); cu.font = _font
    o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o); o.location = c; o.rotation_euler = rot
    o.data.materials.append(m); return o

def cut(o):  # make o a child-less object we can parent groups to
    return o
def group(objs, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new("g", None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = rot; return e

# ----------------------------------------------------------------------------------------------- scene
def scene(cat, style):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()
    global _font; _font = None
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8; sc.render.resolution_x = sc.render.resolution_y = 416
    try: sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
    except Exception:
        try: sc.view_settings.look = "Punchy"
        except Exception: pass
    w = bpy.data.worlds.new("w"); w.use_nodes = True; sc.world = w
    studio = os.path.join(bpy.utils.system_resource("DATAFILES"), "studiolights", "world", "studio.exr")
    nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(studio)
    bg = nt.nodes["Background"]; bg.inputs["Strength"].default_value = 0.35; nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    floor = {"a": lambda: mat("floor_a", "#0C1430", 0, 0.45, 0),
             "b": lambda: mat("floor_b", mix(cat, "#05070D", 0.42), 0, 0.5, 0, mix(cat, "#05070D", 0.38), 0.32),
             "c": lambda: mat("floor_c", mix(cat, "#05070D", 0.84), 0, 0.4, 0)}[style]()
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.03)); bpy.context.active_object.data.materials.append(floor)
    return sc

def area(loc, size, energy, col, target=(0, 0, 0)):
    d = bpy.data.lights.new("a", "AREA"); d.size = size; d.energy = energy; d.color = lin(col)[:3]
    o = bpy.data.objects.new("a", d); bpy.context.collection.objects.link(o); o.location = loc; o.visible_camera = False
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def lights(cat, style, k=1.0, target=(0, 0, 0)):
    area((-9, -6, 16), 12, 2600 * k, "#FFF6EA", target)          # big soft key, top left front
    area((10, 9, 8), 8, 1100 * k, "#C9DEFF", target)             # cool rim from behind right
    area((6, -14, 5), 12, 260 * k, "#FFE9C8", target)            # warm fill from the front
    area((0, 14, 15), 18, 900 * k, "#FFFFFF", target)            # broad softbox high behind: what gold and lacquer reflect
    tint = {"a": 2600, "b": 500, "c": 2200}[style] * k
    area((-10, 12, 4), 7, tint, cat, target)                     # category light pooled behind

def camera(loc, target, lens=50, dof=None):
    cam = bpy.data.cameras.new("cam"); cam.lens = lens; cam.sensor_width = 36
    o = bpy.data.objects.new("cam", cam); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if dof:
        cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(dof[0]) - Vector(loc)).length; cam.dof.aperture_fstop = dof[1]
    bpy.context.scene.camera = o

# ----------------------------------------------------------------------------------------------- Box Six
GRID = [[1, 0, 3, 0, 5, 6], [4, 5, 0, 1, 0, 3], [0, 3, 1, 0, 6, 0], [6, 0, 5, 3, 0, 1], [0, 1, 0, 6, 3, 0], [3, 6, 0, 5, 0, 2]]
def sudoku(style, cat):
    ink_teal = mat("teal_ink", cat, 0, 0.3, 0.6, cat, 0.6)
    navy = mat("cell", "#1A2A55", 0, 0.32, 0.7); slate = mat("slate", "#0E1730", 0, 0.4, 0.4)
    dark = mat("dark_ink", "#081018", 0, 0.3, 0.4)
    if style == "a":
        c, g = 1.5, 0.12
        def X(i): return (i - 2.5) * (c + g) + (0.12 if i >= 3 else -0.12)
        def Y(j): return (2.5 - j) * (c + g) + (0.0 if j % 2 else 0) + ((-0.12 if j >= 2 else 0) + (-0.12 if j >= 4 else 0)) + 0.12
        box((0, 0, 0.25), (6 * (c + g) + 0.9, 6 * (c + g) + 1.1, 0.5), slate, 0.12)
        for j in range(6):
            for i in range(6):
                selc = (i, j) == (2, 2)
                box((X(i), Y(j), 0.62), (c, c, 0.32), gold() if selc else navy, 0.08)
                v = GRID[j][i] or (4 if selc else 0)
                if v: text(str(v), (X(i), Y(j), 0.78), 1.3, 0.08, dark if selc else ink_teal)
        lights(cat, style)
        camera((0.3, -6.2, 8.0), (0.2, 0.9, 0), 50)
    elif style == "b":   # one 3 x 2 box of Box Six, numbered 1-6, in gold and ivory on the teal field
        c, g = 2.6, 0.22; ivory = mat("ivory", "#F1ECE0", 0, 0.28, 0.6)
        vals = [[1, 2, 3], [4, 5, 6]]
        for j in range(2):
            for i in range(3):
                x, y = (i - 1) * (c + g), (0.5 - j) * (c + g)
                isg = (i, j) == (2, 1)
                box((x, y, 0.45), (c, c, 0.9), gold() if isg else ivory, 0.22)
                text(str(vals[j][i]), (x, y, 0.92), 2.05, 0.1, dark if isg else mat("deep_teal", mix(cat, "#04120F", .55), 0, .3, .5))
        lights(cat, style)
        camera((0, -6.6, 9.6), (0, 0.05, 0.4), 50)
    else:                # macro on a corner of the grid, a gold cell with a big 6 in focus
        c, g = 1.5, 0.12
        box((0, 0, 0.25), (14, 14, 0.5), slate, 0.12)
        for j in range(-4, 5):
            for i in range(-4, 5):
                x, y = i * (c + g), j * (c + g); selc = (i, j) == (0, 0)
                box((x, y, 0.62), (c, c, 0.32), gold() if selc else navy, 0.08)
                v = 6 if selc else GRID[(j + 6) % 6][(i + 6) % 6]
                if v: text(str(v), (x, y, 0.78), 1.3, 0.08, dark if selc else ink_teal)
        lights(cat, style, 0.9)
        camera((0.9, -4.6, 4.6), (0.2, 0.9, 0.7), 50, ((0, 0, 0.8), 2.2))

# ----------------------------------------------------------------------------------------------- Gridlock
def car(x, y, length, horiz, paint, scale=1.0, rot=None):
    glass = mat("glass", "#0B1020", 0.2, 0.06, 1.0); rubber = mat("rubber", "#0C0D10", 0, 0.7)
    lamp = mat("lamp", "#FFF4D6", 0, 0.2, 0, "#FFF4D6", 6); chrome = mat("chrome", "#D9DEE8", 1, 0.12)
    W = 1.0; L = length; objs = []
    objs.append(box((0, 0, 0.42), (L, W, 0.46), paint, 0.17))
    objs.append(box((-0.05 * L, 0, 0.8), (L * 0.52, W * 0.82, 0.38), glass, 0.15))
    objs.append(box((-0.05 * L, 0, 1.0), (L * 0.46, W * 0.7, 0.04), paint, 0.02))
    for sx in (-1, 1):
        for sy in (-1, 1):
            objs.append(cyl((sx * L * 0.3, sy * W * 0.48, 0.24), 0.22, 0.16, rubber, (math.pi / 2, 0, 0)))
        objs.append(box((L / 2 - 0.02, sx * 0.3, 0.48), (0.06, 0.18, 0.09), lamp, 0.02))
    objs.append(box((L / 2 + 0.01, 0, 0.32), (0.06, 0.8, 0.07), chrome, 0.02))
    g = group(objs, (x, y, 0)); g.rotation_euler = (0, 0, (0 if horiz else math.pi / 2) if rot is None else rot); g.scale = (scale,) * 3
    return g
def unblock(style, cat):
    paint_g = mat("paint_gold", "#D9B160", 0.85, 0.22, 1.0)
    p1 = mat("paint_cat", cat, 0.25, 0.3, 1.0); p2 = mat("paint_deep", mix(cat, "#0A0620", 0.5), 0.3, 0.3, 1.0)
    p3 = mat("paint_ivory", "#EDE8DC", 0.1, 0.3, 1.0); p4 = mat("paint_slate", "#3A4A78", 0.3, 0.3, 1.0)
    tray = mat("tray", "#121A34", 0, 0.45, 0.3); cellm = mat("cellm", "#1B2548", 0, 0.5, 0.2)
    c = 1.4
    def board(n=6, exit_row=2):
        box((0, 0, -0.2), (n * c + 1.0, n * c + 1.0, 0.4), tray, 0.15)
        for j in range(n):
            for i in range(n):
                box(((i - 2.5) * c, (2.5 - j) * c, 0.02), (c - 0.08, c - 0.08, 0.06), cellm, 0.02)
        half = n * c / 2 + 0.25
        for side in (-1, 1):
            box((0, side * half, 0.25), (n * c + 1.0, 0.5, 0.5), tray, 0.12)
        ey = (2.5 - exit_row) * c
        box((-half, 0, 0.25), (0.5, n * c + 1.0, 0.5), tray, 0.12)
        top = n * c / 2 + 0.5; lo, hi = ey - c / 2, ey + c / 2
        box((half, (top + hi) / 2, 0.25), (0.5, top - hi, 0.5), tray, 0.12)
        box((half, (lo - top) / 2, 0.25), (0.5, lo + top, 0.5), tray, 0.12)
        box((half + 0.2, ey + c / 2 + 0.05, 0.55), (0.6, 0.1, 0.1), gold(), 0.03)
        box((half + 0.2, ey - c / 2 - 0.05, 0.55), (0.6, 0.1, 0.1), gold(), 0.03)
        return ey
    def P(i, j): return ((i - 2.5) * c, (2.5 - j) * c)
    if style == "a":
        ey = board()
        car(P(2.5, 2)[0] + 0.7, ey, 2 * c - 0.2, True, paint_g)          # the gold car, nearing the exit
        x, y = P(1, 0.5); car(x, y, 2 * c - 0.2, False, p1)
        x, y = P(5, 1); car(x, y, 3 * c - 0.2, False, p3)
        x, y = P(0.5, 4); car(x, y, 2 * c - 0.2, True, p4)
        x, y = P(3, 4.5); car(x, y, 2 * c - 0.2, False, p2)
        x, y = P(4.5, 5); car(x, y, 2 * c - 0.2, True, p1)
        lights(cat, style); camera((1.0, -6.6, 8.4), (0.5, 0.2, 0), 50)
    elif style == "b":   # a jam on a lacquered purple board: the gold car blocked, close 3/4
        tray = mat("tray_p", mix(cat, "#0A0620", .35), 0, .3, .8); cellm = mat("cellm_p", mix(cat, "#0A0620", .55), 0, .35, .6)
        ey = board()
        car(P(1.5, 2)[0], ey, 2 * c - 0.2, True, paint_g)
        x, y = P(3, 1.5); car(x, y, 3 * c - 0.2, False, p3)
        x, y = P(4.5, 3); car(x, y, 2 * c - 0.2, True, p2)
        x, y = P(0, 4.5); car(x, y, 2 * c - 0.2, False, p4)
        x, y = P(5, 0.5); car(x, y, 2 * c - 0.2, False, p3)
        lights(cat, style, 0.9); camera((-3.4, -6.6, 6.6), (0.2, 0.6, 0.4), 50)
    else:                # macro: the gold car's nose coming out through the exit
        ey = board()
        car(4.6, ey, 2 * c - 0.2, True, paint_g)
        x, y = P(5, 1); car(x, y, 3 * c - 0.2, False, p1)
        x, y = P(4, 3.5); car(x, y, 2 * c - 0.2, False, p3)
        lights(cat, style, 0.9); camera((8.6, -3.6, 2.6), (3.6, ey + 0.3, 0.6), 50, ((5.0, ey, 0.6), 2.8))

# ----------------------------------------------------------------------------------------------- Breaker
def breaker(style, cat):
    shades = [mix(cat, "#05070D", .45), mix(cat, "#05070D", .25), cat, mix(cat, "#FFFFFF", .35)]
    glow = mat("ball", "#F4FDFF", 0, 0.1, 0, "#BFF6FF", 1.6)
    bw, bh, g = 2.0, 0.85, 0.16
    def wall(rows, cols, z, gaps=(), ms=None, tilt=0.0):
        out = []
        for r in range(rows):
            for k in range(cols):
                if (r, k) in gaps: continue
                m = ms[r] if ms else mat(f"brick{r}", shades[r % 4], 0, 0.22, 0.9)
                x = (k - (cols - 1) / 2) * (bw + g); y = (rows - 1 - r) * (bh + g)
                out.append(box((x, y, z), (bw, bh, 0.7), m, 0.12))
        return out
    if style == "a":
        wall(4, 5, 0.35, gaps={(3, 1), (3, 2), (2, 2)})
        sph((-0.7, -0.9, 0.7), 0.45, glow)
        box((0.2, -2.7, 0.25), (3.2, 0.5, 0.5), gold(), 0.22)
        lights(cat, style); camera((0, -6.2, 7.6), (0, 0.9, 0), 50)
    elif style == "b":
        ms = [mat("bi0", "#F1ECE0", 0, .25, .8), mat("bi1", mix(cat, "#FFFFFF", .55), 0, .22, .9), mat("bi2", GOLD, 1, .22), mat("bi3", mix(cat, "#FFFFFF", .2), 0, .2, .9)]
        wall(4, 5, 0.35, gaps={(3, 2), (2, 2), (3, 3)}, ms=ms)
        sph((0.6, -0.8, 0.8), 0.55, mat("chrome", "#E8EEF6", 1, 0.06))
        box((-0.4, -2.7, 0.25), (3.2, 0.5, 0.5), gold(), 0.22)
        lights(cat, style); camera((0, -5.8, 8.0), (0, 0.9, 0), 50)
    else:                # macro: the glowing ball breaking a brick, pieces flying
        wall(3, 5, 0.35, gaps={(2, 2)})
        rnd = random.Random(7); m = mat("brick2", shades[2], 0, 0.22, 0.9)
        for k in range(9):
            s = rnd.uniform(.2, .45)
            box((rnd.uniform(-1.1, 1.1), rnd.uniform(-1.4, 0.2), rnd.uniform(0.5, 1.8)), (s, s * .7, s * .6), m, .05,
                (rnd.random() * 3, rnd.random() * 3, rnd.random() * 3))
        sph((0.0, -1.1, 0.75), 0.38, glow)
        lights(cat, style, 0.9); camera((0.5, -5.8, 2.6), (0, 0.1, 0.6), 50, ((0, -1.1, 0.75), 2.4))

# ----------------------------------------------------------------------------------------------- Cue Ball
POOL = {1: "#E8B923", 2: "#1D4FB8", 3: "#C8281E", 4: "#5B2E91", 5: "#E8721C", 6: "#1E7A44", 7: "#7A1F2A", 8: "#08090C"}
def pball(x, y, r, n, felt_z=0.0, rot=(0, 0, 0)):
    if n == 0: return sph((x, y, felt_z + r), r, mat("cueball", "#F6F3EA", 0, 0.08, 1.0))
    b = sph((x, y, felt_z + r), r, mat(f"pb{n}", POOL[n], 0, 0.08, 1.0))
    ivory = mat("spot", "#F6F3EA", 0, 0.1, 1.0)
    d = cyl((0, 0, r * 0.985), r * 0.46, r * 0.03, ivory, bev=0.0); d.parent = b
    t = text(str(n), (0, -0.01 * r, r * 1.0), r * 0.55, r * 0.006, mat("num", "#101114", 0, .3)); t.parent = b
    b.rotation_euler = rot; return b
def pool(style, cat):
    felt = mat("felt", "#1B7A3E" if style != "b" else mix(cat, "#0D3A1C", .35), 0, 0.95, 0, spec=0.2)
    wal = mat("walnut", "#3A2416", 0, 0.3, 0.8); r = 0.75
    if style == "a":     # the rack on the felt, a walnut rail and a pocket behind
        box((0, 0, -0.05), (40, 40, 0.1), felt, 0.0)
        box((0, 6.0, 0.4), (40, 1.6, 0.9), wal, 0.25)
        cyl((-3.2, 5.0, 0.0), 0.95, 0.2, mat("pocket", "#030304", 0, .9), bev=0)
        rows = [[1], [2, 8], [3, 6, 4], [7, 5, 2, 1]]
        for k, row in enumerate(rows):
            for i, n in enumerate(row):
                pball((i - (len(row) - 1) / 2) * 2 * r * 1.01, 2.0 - k * r * 1.75, r, n, 0, (math.radians(-14), 0, 0))
        pball(0.9, -2.9, r, 0)
        lights(cat, style); camera((0, -7.0, 8.0), (0, 0.9, 0), 50)
    elif style == "b":   # cue ball, the 8 and the cue's tip on the green field
        box((0, 0, -0.05), (40, 40, 0.1), felt, 0.0)
        pball(-0.7, -0.4, 1.15, 0)
        pball(1.9, 2.0, 1.15, 8, 0, (math.radians(-18), 0, math.radians(-12)))
        ang = math.radians(-128); L = 12
        def along(d, z=1.15): return (-0.7 + math.cos(ang) * d, -0.4 + math.sin(ang) * d, z + d * 0.1)
        rot = (0, math.radians(90 - 5.7), ang)
        cyl(along(1.45), 0.26, 0.18, mat("chalk", "#2F6FD1", 0, .9), rot, 0.03)
        cyl(along(1.9), 0.28, 0.7, mat("ferrule", "#F3EEE2", 0, .25, .5), rot, 0.02)
        cyl(along(1.9 + 0.35 + L / 2), 0.33, L, mat("maple", "#D9B380", 0, .3, .8), rot, 0.0)
        lights(cat, style); camera((0.2, -5.6, 7.6), (0.5, 0.9, 0.6), 50)
    else:                # macro: the cue ball close and low, the 8 soft behind
        box((0, 0, -0.05), (40, 40, 0.1), felt, 0.0)
        pball(0.0, 0.0, r, 0)
        pball(1.3, 3.2, r, 8, 0, (math.radians(-35), 0, math.radians(-20)))
        pball(-1.6, 4.6, r, 3, 0, (math.radians(-35), 0, math.radians(15)))
        lights(cat, style, 0.8); camera((0.4, -3.8, 1.5), (0.4, 1.4, 0.7), 50, ((0, 0, 0.75), 2.0))

# ----------------------------------------------------------------------------------------------- Free Cell
def card_img(idx):
    from PIL import Image
    p = os.path.join(TMP, f"card{idx}.png")
    if not os.path.exists(p):
        at = Image.open(os.path.join(REPO, "public", "cards-board", "cards.webp")).convert("RGB")
        c, r = idx % 8, idx // 8
        at.crop((c * 204 + 2, r * 298 + 2, c * 204 + 202, r * 298 + 296)).save(p)
    return p
def card(idx, x, y, z, rot_z=0.0, w=2.2, tilt=(0, 0)):
    h = w * 294 / 200
    body = box((0, 0, 0), (w, h, 0.04), mat("cardedge", "#EDE7DA", 0, .5), 0.015)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0.0205)); f = bpy.context.active_object
    f.scale = (w * 0.985, h * 0.99, 1); f.data.materials.append(tex_mat(f"face{idx}", card_img(idx))); f.parent = body
    body.location = (x, y, z); body.rotation_euler = (tilt[0], tilt[1], rot_z); return body
def freecell(style, cat):
    if style == "a":     # a fan of three court cards on the blue felt
        box((0, 0, -0.05), (40, 40, 0.1), mat("bfelt", "#123A66", 0, .95, 0, spec=.2), 0)
        for i, idx in enumerate((10, 25, 51)):       # J spades, K hearts, K clubs
            a = math.radians(18 - i * 18)
            card(idx, -math.sin(a) * 2.6 - 0.1, math.cos(a) * 2.6 - 3.0, 0.05 + i * 0.05, a, 2.7)
        lights(cat, style); camera((0, -5.6, 7.6), (0, 0.2, 0), 50)
    elif style == "b":   # a cascade K-Q-J-10 in alternating colours, a gold free cell beside it
        for i, idx in enumerate((51, 24, 10, 22)):    # K clubs, Q hearts, J spades, 10 hearts
            card(idx, -0.6, 2.3 - i * 1.0, 0.05 + i * 0.06, math.radians(-4), 2.6)
        fr = 2.6 * 1.47
        for dx, dy, sx, sy in ((0, fr / 2, 2.8, .12), (0, -fr / 2, 2.8, .12), (1.4, 0, .12, fr), (-1.4, 0, .12, fr)):
            box((3.0 + dx, 1.4 + dy, 0.06), (sx, sy, 0.12), gold(), 0.04)
        card(13, 3.0, 1.4, 0.08, math.radians(3), 2.4)   # an ace of hearts in the free cell
        lights(cat, style); camera((0.6, -5.4, 8.4), (1.1, 0.1, 0), 50)
    else:                # macro: the king of hearts, low and close, the column behind
        box((0, 0, -0.05), (40, 40, 0.1), mat("bfelt", "#0F2E52", 0, .95, 0, spec=.2), 0)
        for i, idx in enumerate((50, 37, 12)):
            card(idx, 0.3 - i * 0.2, 3.6 - i * 1.3, 0.05 + i * 0.05, math.radians(4 - i * 3), 2.8)
        card(25, 0.0, -0.2, 0.25, math.radians(-6), 2.8)
        lights(cat, style, 0.9); camera((0.6, -4.6, 3.6), (0.1, 0.4, 0.3), 50, ((0, -0.2, 0.3), 2.6))

# ----------------------------------------------------------------------------------------------- High Rise
def floor_block(x, y, z, w, d, h, body, rot=0.0, lit=True):
    win = mat("win", "#FFD58A", 0, .2, 0, "#FFC56A", 3.5) if lit else mat("windark", "#1A2236", 0.2, 0.1, 1.0)
    trim = gold(); objs = [box((0, 0, 0), (w, d, h), body, 0.06), box((0, 0, h / 2 - 0.04), (w + 0.12, d + 0.12, 0.08), trim, 0.02)]
    n = 4
    for k in range(n):
        objs.append(box(((k - (n - 1) / 2) * w / n, -d / 2 - 0.01, 0), (w / n * 0.38, 0.04, h * 0.58), win, 0.01))
        objs.append(box((w / 2 + 0.01, (k - (n - 1) / 2) * d / n, 0), (0.04, d / n * 0.38, h * 0.58), win, 0.01))
    return group(objs, (x, y, z), (0, 0, rot))
def skyline(style, cat):
    stone = mat("stone", "#E9E3D6", 0, .4, .3); dark = mat("darkstone", "#1B2440", 0.1, .35, .6)
    redb = mat("redb", mix(cat, "#2A0A0A", .25), 0, .3, .8)
    cable = mat("cable", "#2A2F3A", 0.8, .3)
    if style == "a":     # the stack on a plaza, the next floor hanging from the crane hook, dusk light
        bodies = [dark, dark, redb, dark, dark, redb]
        offs = [0, .12, -.08, .18, -.05, .1]
        h = 0.9
        box((0, 0, 0.15), (6, 6, 0.3), mat("plaza", "#141B30", 0, .5, .3), 0.08)
        for k in range(6): floor_block(offs[k], 0, 0.3 + h / 2 + k * h, 3.0, 2.4, h, bodies[k])
        floor_block(0.7, 0, 0.3 + h / 2 + 7.2 * h, 3.0, 2.4, h, redb)
        cyl((0.7, 0, 0.3 + 8.2 * h + 3), 0.03, 6, cable, bev=0)
        box((0.7, 0, 0.3 + 7.75 * h), (0.5, 0.3, 0.2), gold(), 0.05)
        lights(cat, style, 1.1, (0, 0, 3)); camera((4.8, -10.0, 2.4), (0.3, 0, 4.2), 50)
    elif style == "b":   # ivory floors with gold trim against a red dusk
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 14, 10), rotation=(math.pi / 2, 0, 0))
        bpy.context.active_object.data.materials.append(mat("sky", mix(cat, "#2A0710", .35), 0, .9, 0, mix(cat, "#2A0710", .2), 0.45))
        h = 0.9; offs = [0, .15, -.1, .1, -.12]
        for k in range(5): floor_block(offs[k], 0, h / 2 + k * h, 3.0, 2.4, h, stone, 0, False)
        floor_block(-0.4, 0, h / 2 + 6.3 * h, 3.0, 2.4, h, stone, 0, False)
        cyl((-0.4, 0, 6.8 * h + 3), 0.03, 6, cable, bev=0)
        lights(cat, style, 1.0, (0, 0, 3)); camera((5.6, -11.0, 1.6), (0, 0, 3.6), 50)
    else:                # macro: the hanging floor and its hook, the stack top soft below
        h = 0.9
        for k in range(4): floor_block(0.1 * (k % 2), 0, h / 2 + k * h, 3.0, 2.4, h, dark if k % 3 else redb)
        floor_block(0.5, -0.2, h / 2 + 5.3 * h, 3.0, 2.4, h, redb, math.radians(6))
        cyl((0.5, -0.2, 5.8 * h + 3.2), 0.035, 6, cable, bev=0)
        hook = box((0.5, -0.2, 5.83 * h), (0.6, 0.35, 0.22), gold(), 0.06)
        lights(cat, style, 1.0, (0, 0, 4)); camera((3.4, -6.2, 4.1), (0.4, 0, 4.4), 50, ((0.5, -0.2, 4.8), 2.4))

BUILD = {"sudoku": sudoku, "unblock": unblock, "breaker": breaker, "pool": pool, "freecell": freecell, "skyline": skyline}
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    jobs = []
    for a in (args or GAMES):
        g, _, s = a.partition(":")
        jobs += [(g, x) for x in (s or "".join(STYLES))]
    for g, s in jobs:
        scene(CAT[g], s); BUILD[g](s, CAT[g])
        sc = bpy.context.scene; sc.render.filepath = os.path.join(OUT, f"{g}-{s}.png")
        bpy.ops.render.render(write_still=True); print("rendered", g, s, flush=True)
