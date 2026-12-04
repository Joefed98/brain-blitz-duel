"""The Daily Puzzle card's hero art (stage 10 PR 10.1, Joe 3 Dec 2026): a completed jigsaw of the Joulz logo.

Twelve pieces (4 x 3) printed with the gold bolt and its two speed lines (LOGO_PATHS in
src/components/brand/logoGeometry.ts) on navy, laid in a slate tray, lit like the art kit's key renders
(docs/design/style-guide/art/key-board.png): soft studio light, a soft shadow, a transparent background.

Writes docs/design/style-guide/art/key-jigsaw.png (640 x 400 RGBA, lossless: a 256-colour palette bands its soft
light), which scripts/home-art.ts cuts into public/home/dailyPuzzle-*.webp. Blender as a Python module (bpy 5.3, from
PyPI, in a venv outside the repo):

    <venv>/bin/python scripts/home-jigsaw/jigsaw.py [--samples=128] [--out=<png>]
    bun scripts/home-art.ts

Fixed geometry, seed and samples. Re-run it only to change the art, then commit the PNG and home-art's output.
"""
import math, os, sys
import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ARGS = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
SAMPLES = int(ARGS.get("samples", "128"))
OUT = ARGS.get("out", os.path.join(ROOT, "docs/design/style-guide/art/key-jigsaw.png"))

COLS, ROWS = 4, 3
# The logo in its 26 x 34 box (logoGeometry.ts), y down.
UPPER = [(19, 0.5), (7, 18.5), (13.5, 18.5), (14.2, 13.5)]
LOWER = [(13.5, 18.5), (8, 33.5), (21, 13.5), (14.2, 13.5)]
TRAIL = (7, 15.6, 1.5)  # y, from, to
LEAD = (27, 11.3, 24.5)


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


# ------------------------------------------------------------------ the printed picture (a mask: 1 bolt, 0.6 lines)
def picture(px=256):
    w, h = COLS * px, ROWS * px
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float64)
    bx, by = (xs + 0.5) / px, (ys + 0.5) / px  # board units, y up (row 0 of the image is the bottom)
    s = 2.55 / 34.0  # the bolt 2.55 units tall
    ox, oy = COLS / 2 - 13 * s, ROWS / 2 + 17 * s  # the box centred on the board
    lx, ly = (bx - ox) / s, (oy - by) / s  # logo coordinates, y down
    mask = np.zeros((h, w))

    def inside(poly):
        res = np.zeros_like(lx, dtype=bool)
        n = len(poly)
        for i in range(n):
            x1, y1 = poly[i]
            x2, y2 = poly[(i + 1) % n]
            cond = ((y1 > ly) != (y2 > ly)) & (lx < (x2 - x1) * (ly - y1) / ((y2 - y1) or 1e-9) + x1)
            res ^= cond
        return res

    mask[inside(UPPER) | inside(LOWER)] = 1.0
    for y, a, b in (TRAIL, LEAD):
        lo, hi = min(a, b), max(a, b)
        # fades from the end nearest the bolt
        t = np.clip(np.where(a > b, (lx - b) / (a - b), (b - lx) / (b - a)), 0, 1)
        line = (np.abs(ly - y) < 0.55) & (lx >= lo) & (lx <= hi)
        mask = np.where(line & (mask < 1), np.maximum(mask, 0.6 * t), mask)
    img = bpy.data.images.new("print", w, h, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    rgba = np.stack([mask, mask, mask, np.ones_like(mask)], axis=-1).astype(np.float32)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


# ------------------------------------------------------------------ jigsaw outlines
def knob_profile():
    pts = [(0.0, 0.0), (0.40, 0.0), (0.42, 0.04), (0.405, 0.10)]
    for k in range(25):
        a = math.radians(215 - 250 * k / 24)
        pts.append((0.5 + 0.115 * math.cos(a), 0.17 + 0.115 * math.sin(a)))
    pts += [(0.595, 0.10), (0.58, 0.04), (0.60, 0.0), (1.0, 0.0)]
    return pts


PROFILE = knob_profile()


def edge(a, b, sign):
    """Points from a to b (global order); sign = +1 knob towards +normal (left of a->b), -1 the other way, 0 straight."""
    if sign == 0:
        return [a, b]
    dx, dy = b[0] - a[0], b[1] - a[1]
    nx, ny = -dy, dx
    return [(a[0] + u * dx + sign * v * nx, a[1] + u * dy + sign * v * ny) for u, v in PROFILE]


def h_sign(r, c):  # the horizontal edge on top of row r (between r and r+1), column c
    return 0 if r == ROWS - 1 else (1 if (r + c) % 2 == 0 else -1)


def v_sign(r, c):  # the vertical edge right of column c (between c and c+1), row r
    return 0 if c == COLS - 1 else (1 if (r + 2 * c) % 3 != 1 else -1)


def piece_outline(r, c):
    x0, y0 = c, r
    # each shared edge is built once in global order (left to right, bottom to top), so both pieces match
    bottom = edge((x0, y0), (x0 + 1, y0), h_sign(r - 1, c) if r > 0 else 0)
    right = edge((x0 + 1, y0), (x0 + 1, y0 + 1), -v_sign(r, c))  # left of upward is -x; knob +x when v_sign>0
    top = list(reversed(edge((x0, y0 + 1), (x0 + 1, y0 + 1), h_sign(r, c))))
    left = list(reversed(edge((x0, y0), (x0, y0 + 1), -v_sign(r, c - 1) if c > 0 else 0)))
    pts = bottom[:-1] + right[:-1] + top[:-1] + left[:-1]
    return pts


# ------------------------------------------------------------------ scene
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.seed = 7
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 640, 400
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"

    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.85, 0.88, 1.0, 1)
    bg.inputs[1].default_value = 0.18

    img = picture()

    # the print: navy with the gold logo
    m = bpy.data.materials.new("print")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / COLS, 1 / ROWS, 1)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Cubic"
    tex.extension = "EXTEND"
    navy = nt.nodes.new("ShaderNodeBsdfPrincipled")
    navy.inputs["Base Color"].default_value = lin("#0E1630")
    navy.inputs["Roughness"].default_value = 0.62
    navy.inputs["Coat Weight"].default_value = 0.08
    navy.inputs["Coat Roughness"].default_value = 0.3
    gold = nt.nodes.new("ShaderNodeBsdfPrincipled")
    gold.inputs["Base Color"].default_value = lin("#C8861A")
    gold.inputs["Metallic"].default_value = 1.0
    gold.inputs["Roughness"].default_value = 0.26
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(navy.outputs["BSDF"], mix.inputs[1])
    nt.links.new(gold.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])

    T = 0.085  # half thickness of a piece
    for r in range(ROWS):
        for c in range(COLS):
            cu = bpy.data.curves.new(f"p{r}{c}", "CURVE")
            cu.dimensions = "2D"
            cu.fill_mode = "BOTH"
            cu.extrude = T
            cu.bevel_depth = 0.028
            cu.bevel_resolution = 4
            cu.offset = -0.014
            sp = cu.splines.new("POLY")
            pts = piece_outline(r, c)
            sp.points.add(len(pts) - 1)
            for p, (x, y) in zip(sp.points, pts):
                p.co = (x, y, 0, 1)
            sp.use_cyclic_u = True
            ob = bpy.data.objects.new(f"p{r}{c}", cu)
            ob.location = (0, 0, T + 0.03)
            ob.data.materials.append(m)
            sc.collection.objects.link(ob)

    # the tray
    bpy.ops.mesh.primitive_cube_add(size=1, location=(COLS / 2, ROWS / 2, -0.03))
    tray = bpy.context.active_object
    tray.scale = (COLS + 0.36, ROWS + 0.36, 0.12)
    bev = tray.modifiers.new("b", "BEVEL")
    bev.width = 0.1
    bev.segments = 6
    tm = bpy.data.materials.new("tray")
    tm.use_nodes = True
    p = tm.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = lin("#3A4466")
    p.inputs["Roughness"].default_value = 0.34
    p.inputs["Coat Weight"].default_value = 0.4
    tray.data.materials.append(tm)
    for poly in tray.data.polygons:
        poly.use_smooth = True

    # the soft shadow
    bpy.ops.mesh.primitive_plane_add(size=40, location=(COLS / 2, ROWS / 2, -0.09))
    bpy.context.active_object.is_shadow_catcher = True

    # light
    def area(name, loc, energy, size, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy, ld.size, ld.color = energy, size, color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        sc.collection.objects.link(lo)
        tr = lo.constraints.new("TRACK_TO")
        tgt = bpy.data.objects.get("aim") or bpy.data.objects.new("aim", None)
        if not tgt.users_collection:
            sc.collection.objects.link(tgt)
            tgt.location = (COLS / 2, ROWS / 2, 0)
        tr.target = tgt
    area("key", (-3.5, -2.5, 6.5), 260, 5.0)
    area("fill", (8.0, -2.0, 3.5), 260, 4.0, (0.92, 0.95, 1.0))
    area("rim", (5.0, 8.0, 4.0), 380, 3.0)

    cam = bpy.data.cameras.new("cam")
    cam.lens = 52
    co = bpy.data.objects.new("cam", cam)
    co.location = (COLS / 2 - 3.1, ROWS / 2 - 6.6, 6.0)
    sc.collection.objects.link(co)
    t = co.constraints.new("TRACK_TO")
    t.target = bpy.data.objects["aim"]
    sc.camera = co
    cam.shift_x = 0.02
    sc.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
    print("wrote", OUT)


build()
