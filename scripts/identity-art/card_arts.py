"""
The card arts on the studio (stage 12 A3, docs/stage12-game-identity/plan.md row A3): the 16 card arts that weren't
yet rendered, or were withdrawn, each lit by the studio's one rig in its material library
(scripts/identity-art/studio.py): real light on real materials, no sparkle, glint, star or rainbow. Each keeps its
item's idea (the shop's art, docs/art/wave-2/items/card-art/) and puts its subject on the card's right, where nothing
is written; the name side is darkened by the card's own shade (scripts/cosmetic-redraws/v3/card-arts.ts).

Card units: 1 unit = 1 card px, the card's box x 0..300, y 0..112 (y down), rendered at 900 x 336 (3x), opaque. Plates
(Diamond Plate, Joulz Navy, the circuits, Frost, Static, Top 500, Neon Wave, Neon Pulse) are seen straight on through the
camera rule (`ortho_box`); the scenes (Neon Skyline, Neon City, Sunset, Grid Runner, Aurora, Royal) through a long lens
(`scene_camera`).

    <bpy venv>/bin/python scripts/identity-art/card_arts.py [card-art id …] [--samples=N] [--scale=0.5] [--out=dir]
    <bpy venv>/bin/python scripts/identity-art/card_arts.py --check [card-art id …]

Writes each art's master (docs/art/blender/card-arts/<id>.webp, quality 92) and publishes it as
public/cosmetics/redrawn/card-art4.<id>.webp (quality 86, under 60 KB). --check renders again and compares with the
masters as render_all.py --check does. `--out` writes PNG previews there instead (nothing published).
"""
import io
import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402

import studio  # noqa: E402
import shop_print  # noqa: E402
from studio import hexc  # noqa: E402

MASTERS = ROOT / "docs/art/blender/card-arts"
NAME_MASTERS = ROOT / "docs/art/blender/name-colours"
# Rendered, not published (none since 4 Dec 2026: Circuit is placed now that every card art has a redraw).
UNPUBLISHED: set[str] = set()
PUBLISHED = ROOT / "public/cosmetics/redrawn"
SAMPLES = 160
W, H = 300.0, 112.0
U = 0.02  # Blender units a card unit
PX = 3  # render px a card unit

# The card arts' glow: neon tubes, lamps and lit windows only, a few px (the studio's spreads as a share of 336 px).
studio.GLOW_NEAR = 0.01
studio.GLOW_FAR = 0.035
studio.GLOW_GAIN = 1.2


def P(x, y, z=0.0):
    """A card point (x right, y down, z toward the viewer, card units) in the world: the card's face is the plane
    y = 0, the camera looks along +y."""
    return Vector(((x - 150.0) * U, -z * U, (56.0 - y) * U))


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mesh(name, verts, faces, mat=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if smooth:
        me.shade_smooth()
    ob = link(bpy.data.objects.new(name, me))
    if mat:
        me.materials.append(mat)
    return ob


def plate(mat, x0=-12, y0=-12, x1=W + 12, y1=H + 12, z=0.0, name="plate"):
    """A flat face of the card (or part of it) at height z."""
    v = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]
    return mesh(name, v, [(0, 3, 2, 1)], mat)


def slab(x0, y0, x1, y1, z0, z1, mat, bevel=0.0, name="slab"):
    """A box raised from the card between heights z0 and z1, its edges bevelled by `bevel` card units."""
    c = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    bpy.ops.mesh.primitive_cube_add(size=1, location=c)
    ob = bpy.context.object
    ob.name = name
    ob.scale = ((x1 - x0) * U, (z1 - z0) * U, (y1 - y0) * U)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width = bevel * U
        b.segments = 3
    ob.data.materials.append(mat)
    return ob


def tube(points, radius, mat, name="tube", closed=False, res=3):
    """A round tube along card points (x, y, z)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius * U
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*P(*p), 1.0)
    sp.use_cyclic_u = closed
    ob = link(bpy.data.objects.new(name, cu))
    ob.data.materials.append(mat)
    return ob


def rounded(points, r, steps=6):
    """A polyline with its corners rounded by radius r (card units), for neon tubes and traces."""
    pts = [np.array(p[:2], float) for p in points]
    z = points[0][2] if len(points[0]) > 2 else 0.0
    out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        d1, d2 = (b - a), (c - b)
        l1, l2 = np.linalg.norm(d1), np.linalg.norm(d2)
        if l1 < 1e-6 or l2 < 1e-6:
            continue
        d1, d2 = d1 / l1, d2 / l2
        rr = min(r, l1 / 2, l2 / 2)
        p0, p1 = b - d1 * rr, b + d2 * rr
        for t in np.linspace(0, 1, steps):
            q = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * b + t * t * p1
            out.append(q)
    out.append(pts[-1])
    return [(float(p[0]), float(p[1]), z) for p in out]


def camera_flat():
    studio.ortho_box((0, 0, W, H), U, origin=(150.0, 56.0), depth=12.0)


def rig(key=1.0, rim=1.0, fill=1.0):
    """The studio rig over the card, sized for its 6 x 2.24 face."""
    studio.rig(scale=2.4, target=(0.0, 0.0, 0.0), key=key, rim=rim, fill=fill)
    # Seen straight on, a flat glossy face mirrors whatever is straight behind the camera: the low fill sits there and
    # would print as a hard grey block across the name's side. It still lights; it is not seen in reflections.
    bpy.data.objects["fill"].visible_glossy = False


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n


def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def bump_from(nt, p, socket, strength, distance=1.0):
    bm = node(nt, "ShaderNodeBump", Strength=strength, Distance=distance)
    nt.links.new(socket, bm.inputs["Height"])
    nt.links.new(bm.outputs["Normal"], p.inputs["Normal"])
    return bm


def emit_plane(name, stops, x0=-14, y0=-14, x1=W + 14, y1=H + 14, z=-6.0, strength=1.0, axis="y"):
    """A backdrop that is a light (a sky): a colour ramp from top (0) to bottom (1) of the card, emission only."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], hexc(stops[0][1])
    el[1].position, el[1].color = stops[-1][0], hexc(stops[-1][1])
    for pos, col in stops[1:-1]:
        e = el.new(pos)
        e.color = hexc(col)
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(sep.outputs[{"y": "Y", "x": "X", "z": "Z"}[axis]], inv.inputs[1])
    nt.links.new(inv.outputs[0], ramp.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    # Generated coordinates run 0..1 over the plane's bounds: y = 1 at the plate's top (card y0) after the inversion.
    v = [P(x0, y1, z), P(x1, y1, z), P(x1, y0, z), P(x0, y0, z)]
    return mesh(name, v, [(0, 1, 2, 3)], m)


def sky_world(stops, strength=1.0):
    """A sky that is the world (seen behind a scene and in its water): a colour ramp over the view's elevation,
    `stops` as (elevation in degrees, colour)."""
    w = bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Generated"], nrm.inputs[0])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(nrm.outputs[0], sep.inputs[0])
    lo, hi = math.sin(math.radians(stops[0][0])), math.sin(math.radians(stops[-1][0]))
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = lo
    mr.inputs["From Max"].default_value = hi
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    pos = lambda d: (math.sin(math.radians(d)) - lo) / (hi - lo)
    el[0].position, el[0].color = 0.0, hexc(stops[0][1])
    el[1].position, el[1].color = 1.0, hexc(stops[-1][1])
    for d, c in stops[1:-1]:
        e = el.new(pos(d))
        e.color = hexc(c)
    nt.links.new(mr.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    return w


def disc(loc, r, mat):
    """A flat disc facing the camera (a sun, a moon), far off."""
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=r, fill_type="NGON", location=loc, rotation=(math.pi / 2, 0, 0))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    return ob


# ================================================================================================= the plates


def diamond_plate():
    """Steel tread plate under a raking light (Joe's direction): raised lozenges in the plate's herringbone, brushed
    steel, the light grazing from the top left so every lozenge throws its own short shadow. No glints."""
    # The plate's sheen is one large softbox behind the camera, mirrored evenly by the rough steel; the studio world is
    # kept faint (seen straight on, its lobes print as hard-edged patches on a flat rough metal).
    studio.world(0.15)
    camera_flat()
    studio.area("softbox", (1.6, -16.0, 0.9), (1.6, 0.0, 0.0), 16, 7.0, "#F4F6FA", size_y=3.4)
    # (Not the brushed finish: its anisotropy needs a tangent these flat meshes don't have, and streaks into blocks.)
    steel = studio.metal("steel", "matte", name="tread.plate", rough=0.42)
    loz = studio.metal("steel", "polished", name="tread.loz", rough=0.3)
    plate(steel)
    # One lozenge: a long rounded bar with a flat crown, 11 x 3 card units, 1.3 high.
    n, L, Wd, Hh = 24, 5.5, 1.5, 1.3
    verts, faces = [], []
    ring = []
    for k in range(n):
        t = k / n * math.tau
        x = L * math.copysign(abs(math.cos(t)) ** 0.5, math.cos(t))
        y = Wd * math.copysign(abs(math.sin(t)) ** 0.8, math.sin(t))
        ring.append((x, y))
    levels = [(0.0, 1.0), (0.55, 0.92), (0.85, 0.74), (1.0, 0.45)]
    for z, s in levels:
        for x, y in ring:
            verts.append(Vector((x * s * U, -z * Hh * U, y * s * U)))
    for li in range(len(levels) - 1):
        for k in range(n):
            a, b = li * n + k, li * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    top = len(levels) - 1
    verts.append(Vector((0, -Hh * U, 0)))
    c = len(verts) - 1
    for k in range(n):
        faces.append((top * n + k, top * n + (k + 1) % n, c))
    me = bpy.data.meshes.new("loz")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.shade_smooth()
    me.materials.append(loz)
    pitch = 13.0
    for j in range(-1, 15):
        for i in range(-1, 25):
            x = i * pitch + (pitch / 2 if j % 2 else 0) + 4
            y = j * pitch * 0.62 + 3
            ob = link(bpy.data.objects.new(f"loz{i}.{j}", me))
            ob.location = P(x, y, 0)
            ob.rotation_euler = (0, math.radians(42 if (i + j) % 2 == 0 else -42), 0)
    # The raking light: long and low from the top left, so the lozenges' left faces light and their right fall away.
    studio.area("rake", P(-120, -30, 60), P(160, 70, 0), 900, 1.2, "#FFF6EA", size_y=5.0)
    rig(key=0.06, rim=0.5, fill=0.1)


def joulz_navy():
    """Navy enamel over an engine-turned plate, as a watch dial: the turning (fine concentric rings from a point off
    the card's right) shows through the translucent navy. One material done well; quiet."""
    studio.world(0.8)
    camera_flat()
    m, nt, p = principled("dial")
    p.inputs["Base Color"].default_value = hexc("#C9CED8")
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = 0.3
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.04
    p.inputs["Coat Tint"].default_value = hexc("#1B2D6E")
    p.inputs["Coat IOR"].default_value = 1.6
    tc = node(nt, "ShaderNodeTexCoord")
    mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Location"].default_value = (-((300 - 150) * U), 0.0, 0.0)  # the rings' centre at card (300, 56)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(mp.outputs["Vector"], ln.inputs[0])
    # Engine turning: fine rings, their phase wobbled by the angle (a barleycorn), as the bump.
    sep = node(nt, "ShaderNodeSeparateXYZ")
    nt.links.new(mp.outputs["Vector"], sep.inputs[0])
    at = nt.nodes.new("ShaderNodeMath")
    at.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Z"], at.inputs[0])
    nt.links.new(sep.outputs["X"], at.inputs[1])
    s1 = nt.nodes.new("ShaderNodeMath")
    s1.operation = "MULTIPLY"
    s1.inputs[1].default_value = 24.0
    nt.links.new(at.outputs[0], s1.inputs[0])
    sn = nt.nodes.new("ShaderNodeMath")
    sn.operation = "SINE"
    nt.links.new(s1.outputs[0], sn.inputs[0])
    wob = nt.nodes.new("ShaderNodeMath")
    wob.operation = "MULTIPLY_ADD"
    wob.inputs[1].default_value = 0.02
    nt.links.new(sn.outputs[0], wob.inputs[0])
    nt.links.new(ln.outputs["Value"], wob.inputs[2])
    rings = nt.nodes.new("ShaderNodeMath")
    rings.operation = "MULTIPLY"
    rings.inputs[1].default_value = 2 * math.pi / 0.11
    nt.links.new(wob.outputs[0], rings.inputs[0])
    sr = nt.nodes.new("ShaderNodeMath")
    sr.operation = "SINE"
    nt.links.new(rings.outputs[0], sr.inputs[0])
    bump_from(nt, p, sr.outputs[0], 0.1, 0.02)
    plate(m)
    rig(key=0.7, rim=0.6, fill=0.5)


def circuit_board(mask, trace, pads, chip_dark, seed, accent=None):
    """A circuit board straight on: solder mask over the board, raised traces running in from the card's right in
    45-degree runs, vias and pads, and one chip in its own package. The traces avoid the name's side."""
    studio.world(0.7)
    camera_flat()
    plate(mask)
    rng = np.random.default_rng(seed)
    runs = []
    rows = [10, 22, 34, 47, 60, 73, 86, 99]
    for y in rows:
        x0 = W + 8
        x1 = rng.uniform(180, 222)
        jog = rng.choice([-1, 1]) * rng.uniform(6, 12)
        y1 = y + jog
        pts = [(x0, y, 0.5), (x1 + 30, y, 0.5), (x1 + 30 - abs(jog), y1, 0.5), (x1, y1, 0.5)]
        runs.append(pts)
    for pts in runs:
        tube(rounded(pts, 3), 1.1, trace, "trace")
        x, y, _ = pts[-1]
        studio_pad(x, y, 3.0, pads)
    # The chip: a black package with its legs, on the right.
    cx, cy = 252, 56
    slab(cx - 22, cy - 18, cx + 22, cy + 18, 0.0, 3.2, chip_dark, bevel=0.6, name="chip")
    for k in range(7):
        yy = cy - 15 + k * 5
        slab(cx - 27, yy - 1.0, cx - 22, yy + 1.0, 0.0, 0.9, pads, bevel=0.2, name="leg")
        slab(cx + 22, yy - 1.0, cx + 27, yy + 1.0, 0.0, 0.9, pads, bevel=0.2, name="leg")
    if accent:
        accent(cx, cy)
    rig(key=0.8, rim=0.8, fill=0.5)


def studio_pad(x, y, r, mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r * U, depth=0.8 * U, location=P(x, y, 0.5), rotation=(math.pi / 2, 0, 0))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    bv = ob.modifiers.new("b", "BEVEL")
    bv.width = 0.3 * U
    bv.segments = 2
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r * 0.4 * U, depth=1.2 * U, location=P(x, y, 0.6), rotation=(math.pi / 2, 0, 0))
    hole = bpy.context.object
    hole.data.materials.append(studio.lacquer())


def circuit():
    """A green board done well (everyday): green solder mask, tinned copper traces and pads, a chip."""
    mask = studio.enamel("#0C3A22", 0.12, "mask.green")
    trace = studio.metal("steel", "polished", name="tin", rough=0.2)
    circuit_board(mask, trace, trace, studio.lacquer(), seed=11)


def gold_circuit():
    """Gold on black (Elite): a black lacquered board, polished gold traces and pads, a chip with a gold lid."""
    mask = studio.enamel("#07080D", 0.05, "mask.black")
    g = studio.gold("polished")

    def lid(cx, cy):
        slab(cx - 12, cy - 9, cx + 12, cy + 9, 3.2, 3.9, studio.gold("polished", rough=0.32), bevel=0.5, name="lid")

    circuit_board(mask, g, g, studio.lacquer(), seed=12, accent=lid)


def neon_circuit():
    """Neon tubes run as circuit traces (cyan and magenta) between polished gold pads, into a polished gold bolt on
    the card's right (Legendary)."""
    studio.world(0.6)
    camera_flat()
    plate(studio.enamel("#080A16", 0.05, "board.ink"))
    cyan = studio.emissive("#2EE6FF", 6.0, glass_colour="#BFF6FF", name="neon.cyan", glow=1.6)
    mag = studio.emissive("#FF3CC8", 6.0, glass_colour="#FFC6EE", name="neon.mag", glow=1.6)
    g = studio.gold("polished")
    runs = [
        ([(W + 6, 18), (230, 18), (216, 32), (192, 32)], cyan),
        ([(W + 6, 94), (240, 94), (226, 80), (196, 80)], mag),
        ([(W + 6, 56), (282, 56)], cyan),
        ([(196, 104), (212, 104), (220, 96)], cyan),
        ([(194, 8), (214, 8)], mag),
    ]
    for pts, m in runs:
        pp = rounded([(x, y, 2.2) for x, y in pts], 4)
        tube(pp, 1.25, m, "neon")
        for x, y in (pts[-1],) + ((pts[0],) if pts[0][0] < W else ()):
            studio_pad(x, y, 3.2, g)
    bolt((252, 56), 0.95, g, depth=4.0)
    rig(key=0.7, rim=0.9, fill=0.4)


# The Joulz bolt's outline (src/design/brand LOGO_PATHS' bolt, simplified), in bolt units about its centre.
BOLT = [(6, -44), (-22, 6), (-3, 6), (-10, 44), (22, -10), (3, -10), (12, -44)]


def bolt(centre, scale, mat, depth=4.0):
    """The Joulz bolt as a solid with bevelled edges, standing `depth` card units off the card."""
    cx, cy = centre
    pts2 = [(cx + x * scale, cy + y * scale) for x, y in BOLT]
    n = len(pts2)
    verts = [P(x, y, 0.4) for x, y in pts2] + [P(x, y, depth) for x, y in pts2]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    ob = mesh("bolt", verts, faces, mat)
    bv = ob.modifiers.new("bevel", "BEVEL")
    bv.width = 1.2 * U
    bv.segments = 4
    bv.limit_method = "ANGLE"
    return ob


def neon_wave():
    """Two neon tubes bent as waves (cyan and violet), crossing on the card's right, on small steel stand-offs over a
    dark panel (Rare)."""
    studio.world(0.6)
    camera_flat()
    plate(studio.enamel("#0A0D1C", 0.08, "panel.navy"))
    cyan = studio.emissive("#33E1FF", 5.5, glass_colour="#C8F7FF", name="neon.cyan", glow=1.5)
    vio = studio.emissive("#9A6BFF", 5.5, glass_colour="#DCCBFF", name="neon.violet", glow=1.5)
    steel = studio.metal("steel", "polished", name="standoff")
    for m, ph in ((cyan, 0.0), (vio, math.pi)):
        pts = []
        for x in np.linspace(182, W + 8, 120):
            a = 21 * min(1, (x - 182) / 40)
            pts.append((float(x), 56 + a * math.sin((x - 182) / 22 + ph), 3.0))
        tube(pts, 1.4, m, "wave")
        for x in (214, 262):
            a = 21 * min(1, (x - 182) / 40)
            y = 56 + a * math.sin((x - 182) / 22 + ph)
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=1.6 * U, depth=3 * U, location=P(x, y, 1.5), rotation=(math.pi / 2, 0, 0))
            bpy.context.object.data.materials.append(steel)
    rig(key=0.6, rim=0.8, fill=0.4)


def neon_pulse():
    """A heartbeat drawn in one neon tube (electric blue), over rings machined into a black-nickel panel round the
    beat's peak (Elite)."""
    studio.world(0.7)
    camera_flat()
    m, nt, p = principled("rings")
    p.inputs["Base Color"].default_value = hexc("#2A2F3C")
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = 0.3
    tc = node(nt, "ShaderNodeTexCoord")
    mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Location"].default_value = (-((236 - 150) * U), 0.0, 0.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(mp.outputs["Vector"], ln.inputs[0])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 2 * math.pi / 0.32
    nt.links.new(ln.outputs["Value"], mul.inputs[0])
    sn = nt.nodes.new("ShaderNodeMath")
    sn.operation = "SINE"
    nt.links.new(mul.outputs[0], sn.inputs[0])
    sh = nt.nodes.new("ShaderNodeMath")
    sh.operation = "POWER"
    sh.inputs[1].default_value = 8.0
    ab = nt.nodes.new("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    nt.links.new(sn.outputs[0], ab.inputs[0])
    nt.links.new(ab.outputs[0], sh.inputs[0])
    bump_from(nt, p, sh.outputs[0], 0.5, 0.01)
    plate(m)
    blue = studio.emissive("#3D8BFF", 6.0, glass_colour="#CFE2FF", name="neon.blue", glow=1.7)
    beat = [(176, 64), (196, 64), (204, 56), (212, 70), (222, 20), (234, 100), (244, 46), (252, 64), (W + 8, 64)]
    tube(rounded([(x, y, 2.6) for x, y in beat], 2.5, steps=5), 1.3, blue, "beat")
    rig(key=0.6, rim=0.9, fill=0.4)


def frost():
    """Frosted glass with an etched fern of ice and a cool rim light (Joe's direction): a dark pane of clear glass over
    night blue, a fern of ice crystals frosted into it on the card's right (each stroke rough, white, translucent),
    picked out by a cool strip grazing from the right. No snowflake sparkle."""
    studio.world(0.5)
    camera_flat()
    # Behind the glass: night blue, lighter towards the fern.
    back = emit_plane("night", [(0.0, "#2A5A9A"), (0.45, "#0C2350"), (1.0, "#02050E")], z=-6.0, strength=0.7, axis="x")
    pane = studio.glass("#DDEBFF", 0.32, "pane")
    slab(-12, -12, W + 12, H + 12, -1.2, 0.0, pane, name="pane")
    m, nt, p = principled("ice.frost")
    p.inputs["Base Color"].default_value = hexc("#A9C8EC")
    p.inputs["Roughness"].default_value = 0.6
    p.inputs["Subsurface Weight"].default_value = 0.6
    p.inputs["Subsurface Radius"].default_value = (0.02, 0.03, 0.05)
    p.inputs["Coat Weight"].default_value = 0.3
    nz = node(nt, "ShaderNodeTexNoise", Scale=400.0, Detail=6.0)
    tc = node(nt, "ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bump_from(nt, p, nz.outputs["Fac"], 0.6, 0.01)
    rng = np.random.default_rng(31)

    def frond(x, y, ang, length, width, depth, curl):
        pts = []
        a = ang
        for k in range(16):
            pts.append((x, y, 0.3))
            step = length / 15
            a += curl
            x += math.cos(a) * step
            y += math.sin(a) * step
        tube(pts, width, m, "frond", res=2)
        bpy.context.scene.collection.objects[-1].scale = (1.0, 0.35, 1.0)
        if depth == 0:
            return
        for k in range(2, 15):
            px, py, _ = pts[k]
            dirn = math.atan2(pts[k][1] - pts[k - 1][1], pts[k][0] - pts[k - 1][0])
            ln = length * 0.4 * (1 - k / 16) ** 0.7
            for side in (-1, 1):
                frond(px, py, dirn + side * math.radians(55) + rng.normal(0, 0.04), ln, width * 0.6, depth - 1, curl * 0.5)

    frond(306, 112, math.radians(-150), 118, 0.6, 2, 0.035)
    frond(306, 30, math.radians(-200), 74, 0.5, 2, -0.03)
    frond(240, 120, math.radians(-100), 46, 0.45, 1, 0.05)
    # The cool rim: a strip from the right, grazing across the pane.
    studio.area("rim.cool", P(W + 90, 40, 14), P(230, 60, 0), 700, 0.5, "#B8D6FF", size_y=5.0)
    rig(key=0.12, rim=0.5, fill=0.1)


def static():
    """Television static on a curved glass screen (Rare): fine grey snow and scanlines behind dark glass, bright on
    the card's right and falling to black under the name, the studio's key a soft reflection on the glass."""
    studio.world(0.6)
    camera_flat()
    m = bpy.data.materials.new("snow")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (260.0, 1.0, 140.0)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    snap = nt.nodes.new("ShaderNodeVectorMath")
    snap.operation = "FLOOR"
    nt.links.new(mp.outputs["Vector"], snap.inputs[0])
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise")
    wn.noise_dimensions = "3D"
    nt.links.new(snap.outputs[0], wn.inputs["Vector"])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    # Brightness: from 0 on the left to full on the right (a smooth ramp), times the snow, times soft scanlines.
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.interpolation_type = "SMOOTHSTEP"
    ramp.inputs["From Min"].default_value = 0.35
    ramp.inputs["From Max"].default_value = 0.95
    nt.links.new(sep.outputs["X"], ramp.inputs["Value"])
    lines = nt.nodes.new("ShaderNodeMath")
    lines.operation = "MULTIPLY"
    lines.inputs[1].default_value = 140 * math.pi
    nt.links.new(sep.outputs["Y"], lines.inputs[0])
    ls = nt.nodes.new("ShaderNodeMath")
    ls.operation = "SINE"
    nt.links.new(lines.outputs[0], ls.inputs[0])
    lm = nt.nodes.new("ShaderNodeMath")
    lm.operation = "MULTIPLY_ADD"
    lm.inputs[1].default_value = 0.25
    lm.inputs[2].default_value = 0.75
    nt.links.new(ls.outputs[0], lm.inputs[0])
    a = nt.nodes.new("ShaderNodeMath")
    a.operation = "MULTIPLY"
    nt.links.new(wn.outputs["Value"], a.inputs[0])
    nt.links.new(ramp.outputs[0], a.inputs[1])
    b = nt.nodes.new("ShaderNodeMath")
    b.operation = "MULTIPLY"
    nt.links.new(a.outputs[0], b.inputs[0])
    nt.links.new(lm.outputs[0], b.inputs[1])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = hexc("#DDE6F4")
    nt.links.new(b.outputs[0], em.inputs[1])
    nt.links.new(em.outputs[0], out.inputs[0])
    plate(m, z=-2.0)
    # The screen's glass: a gently bulged dark pane.
    nx, ny = 64, 24
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = -12 + (W + 24) * i / nx
            y = -12 + (H + 24) * j / ny
            dx, dy = (x - 150) / 190, (y - 56) / 110
            verts.append(P(x, y, 3.0 * (1 - dx * dx) * (1 - dy * dy)))
    for j in range(ny):
        for i in range(nx):
            a0 = j * (nx + 1) + i
            faces.append((a0, a0 + nx + 1, a0 + nx + 2, a0 + 1))
    g = studio.glass("#9FB0C8", 0.04, "crt")
    mesh("crt", verts, faces, g, smooth=True)
    rig(key=0.6, rim=0.6, fill=0.3)


def top_500():
    """Top 500 in its platinum-white and gold: a platinum plate engine-turned in rays from a point on the card's
    right, and a polished gold laurel round that point (Prestige; the second pass's sweep stays)."""
    # The plate's light is a softbox behind the camera (as Diamond Plate's), kept low so the name reads; the rays
    # catch it.
    studio.world(0.15)
    camera_flat()
    studio.area("softbox", (2.0, -16.0, 0.4), (2.0, 0.0, 0.0), 22, 6.0, "#FFFFFF", size_y=3.0)
    m, nt, p = principled("platinum.rays")
    p.inputs["Base Color"].default_value = hexc("#E4E9F2")
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = 0.2
    p.inputs["Specular Tint"].default_value = hexc("#FFFFFF")
    tc = node(nt, "ShaderNodeTexCoord")
    mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Location"].default_value = (-((236 - 150) * U), 0.0, 0.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    sep = node(nt, "ShaderNodeSeparateXYZ")
    nt.links.new(mp.outputs["Vector"], sep.inputs[0])
    at = nt.nodes.new("ShaderNodeMath")
    at.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Z"], at.inputs[0])
    nt.links.new(sep.outputs["X"], at.inputs[1])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 90.0
    nt.links.new(at.outputs[0], mul.inputs[0])
    sn = nt.nodes.new("ShaderNodeMath")
    sn.operation = "SINE"
    nt.links.new(mul.outputs[0], sn.inputs[0])
    bump_from(nt, p, sn.outputs[0], 0.15, 0.02)
    plate(m)
    g = studio.gold("polished")
    cx, cy, R = 236, 56, 36
    for side in (-1, 1):
        stem = []
        for k in range(30):
            t = math.radians(-70 + 140 * k / 29)
            stem.append((cx + side * R * math.cos(t), cy + R * math.sin(t), 1.6))
        tube(stem, 0.9, g, "stem")
        for k in range(2, 28, 2):
            t = math.radians(-70 + 140 * k / 29)
            x, y = cx + side * R * math.cos(t), cy + R * math.sin(t)
            for out in (1, -1):
                leaf(x, y, t, side, out, g)
    # The medallion at the centre: a polished gold disc with a platinum boss.
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=16 * U, depth=2.4 * U, location=P(cx, cy, 1.2), rotation=(math.pi / 2, 0, 0))
    disc = bpy.context.object
    disc.data.materials.append(g)
    bv = disc.modifiers.new("b", "BEVEL")
    bv.width = 1.0 * U
    bv.segments = 4
    bolt((cx, cy), 0.28, studio.metal("platinum", "polished", name="boss"), depth=4.2)
    rig(key=0.8, rim=0.8, fill=0.4)


def leaf(x, y, t, side, out, mat):
    """One laurel leaf: a pointed oval lifted along its spine, set along the wreath's stem."""
    n = 16
    L, Wd = 9.0, 3.2
    tang = (-math.sin(t) * side, math.cos(t))
    norm = (math.cos(t) * side, math.sin(t))
    ang = math.atan2(tang[1], tang[0])
    ang += out * math.radians(38)
    verts = []
    for k in range(n + 1):
        s = k / n
        w = Wd * math.sin(math.pi * s) ** 0.8
        for e in (-1, 0, 1):
            lx, ly = s * L, e * w
            z = 1.6 + (1.4 if e == 0 else 0.5) * math.sin(math.pi * s)
            px = x + lx * math.cos(ang) - ly * math.sin(ang)
            py = y + lx * math.sin(ang) + ly * math.cos(ang)
            verts.append(P(px, py, z))
    faces = []
    for k in range(n):
        a = k * 3
        faces.append((a, a + 3, a + 4, a + 1))
        faces.append((a + 1, a + 4, a + 5, a + 2))
    ob = mesh("leaf", verts, faces, mat, smooth=True)
    sol = ob.modifiers.new("s", "SOLIDIFY")
    sol.thickness = 0.5 * U
    return ob


# ================================================================================================= the scenes


def scene_cam(lens=180.0, height=1.0, tilt=0.0):
    """A long lens over the card's box: the camera 30 units back on -y, the card's face 6 units wide at its target."""
    ob = studio.scene_camera((0.0, -30.0, height), (0.0, 0.0, tilt), lens=lens)
    ob.data.clip_end = 20000.0
    return ob


def ground(mat, z_world=-1.12, depth=40.0):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0.0, depth / 2 - 40, z_world))
    ob = bpy.context.object
    ob.scale = (depth * 2, depth, 1.0)
    ob.data.materials.append(mat)
    return ob


def water(colour="#05070F", rough=0.06):
    m, nt, p = principled("water")
    p.inputs["Base Color"].default_value = hexc(colour)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Specular IOR Level"].default_value = 0.6
    nz = node(nt, "ShaderNodeTexWave", Scale=3.0, Distortion=3.0)
    nz.wave_type = "BANDS"
    nz.bands_direction = "Y"
    tc = node(nt, "ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bump_from(nt, p, nz.outputs["Fac"], 0.08, 0.05)
    return m


def tower(x, w, h, d, mat, y=4.0, base=-1.12):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y + d / 2, base + h / 2))
    ob = bpy.context.object
    ob.scale = (w, d, h)
    bpy.ops.object.transform_apply(scale=True)
    ob.data.materials.append(mat)
    return ob


def windows(x, w, h, base, mat, rng, y=4.0, rate=0.22, cols=None, rows=None, size=(0.05, 0.065)):
    """Lit windows on a tower's face (small lamps, emission)."""
    cols = cols or max(2, int(w / 0.14))
    rows = rows or max(3, int(h / 0.16))
    for r in range(rows):
        for c in range(cols):
            if rng.random() > rate:
                continue
            wx = x - w / 2 + (c + 0.5) * w / cols
            wz = base + 0.12 + (r + 0.5) * (h - 0.24) / rows
            bpy.ops.mesh.primitive_plane_add(size=1, location=(wx, y - 0.002, wz), rotation=(math.pi / 2, 0, 0))
            ob = bpy.context.object
            ob.scale = (size[0], size[1], 1.0)
            ob.data.materials.append(mat)


def neon_outline(x, w, h, base, mat, y=4.0, r=0.012):
    """A neon tube along a tower's roof line and down its sides' top."""
    z = base + h
    pts = [(x - w / 2, y - 0.01, z - 0.2), (x - w / 2, y - 0.01, z), (x + w / 2, y - 0.01, z), (x + w / 2, y - 0.01, z - 0.2)]
    cu = bpy.data.curves.new("neon", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1.0)
    ob = link(bpy.data.objects.new("neon", cu))
    ob.data.materials.append(mat)


def neon_skyline():
    """A night skyline on the card's right over still black water (Legendary): dark glass towers, a few warm lit
    windows, neon tubes along three roof lines (magenta and cyan), a pale moon; the towers and their neon reflected."""
    sky_world([(-3.0, "#2A0E44"), (0.0, "#3A1350"), (0.8, "#1A0B3A"), (2.5, "#05061A")])
    scene_cam(lens=180.0, height=0.2, tilt=0.15)
    ground(water(), z_world=-0.75, depth=4000)
    glassy = studio.enamel("#0A0C18", 0.08, "tower")
    warm = studio.pure_light("#FFC97A", 2.2, name="window", glow=0.4)
    cyan = studio.emissive("#38E8FF", 7.0, glass_colour="#C8F8FF", name="neon.cyan", glow=1.4)
    mag = studio.emissive("#FF46C8", 7.0, glass_colour="#FFC8EE", name="neon.mag", glow=1.4)
    rng = np.random.default_rng(5)
    xs = [0.2, 0.62, 1.0, 1.36, 1.78, 2.12, 2.5, 2.88, 3.3]
    for i, x in enumerate(xs):
        w = rng.uniform(0.26, 0.4)
        h = rng.uniform(0.7, 1.75) * (0.6 + 0.4 * min(1, (x + 0.2) / 1.2))
        tower(x, w, h, 0.4, glassy, base=-0.75)
        windows(x, w, h, -0.75, warm, rng, rate=0.16)
        if i in (2, 5, 7):
            neon_outline(x, w, h, -0.75, mag if i == 5 else cyan)
    moon = studio.pure_light("#F4ECD8", 3.0, name="moon", glow=0.5)
    disc((600 * math.tan(math.radians(4.3)), 600.0, 0.2 + 600 * math.tan(math.radians(1.3))), 600 * math.tan(math.radians(0.32)), moon)
    studio.area("street", (1.5, -4.0, 1.5), (1.5, 4.0, 0.0), 30, 6.0, "#B8C8FF")


def neon_city():
    """Neon City (Elite): towers close up from street level in the violet dusk, their window grids lit in rows of
    magenta and cyan, on a wet black street that carries their light."""
    sky_world([(-4.0, "#3A1050"), (0.0, "#5A1A66"), (2.5, "#2A0E4A"), (6.0, "#0A0420")])
    scene_cam(lens=120.0, height=-0.4, tilt=0.35)
    ground(water("#06060C", 0.12), z_world=-1.05, depth=4000)
    body = studio.enamel("#0B0A18", 0.1, "tower")
    mag = studio.pure_light("#FF4FD0", 3.0, name="win.mag", glow=0.6)
    cyan = studio.pure_light("#3FE6FF", 3.0, name="win.cyan", glow=0.6)
    warm = studio.pure_light("#FFC27A", 2.0, name="win.warm", glow=0.3)
    rng = np.random.default_rng(9)
    for x, w, h, dy, m in ((0.55, 0.42, 1.9, 1.2, cyan), (1.05, 0.5, 2.7, 0.2, mag), (1.62, 0.44, 2.2, 0.8, cyan), (2.15, 0.6, 3.2, 0.0, mag),
                           (2.78, 0.48, 2.4, 0.6, cyan), (3.3, 0.5, 2.9, 0.3, mag), (-0.1, 0.4, 1.4, 1.6, warm)):
        tower(x, w, h, 0.6, body, y=4.0 + dy, base=-1.05)
        windows(x, w, h, -1.05, m, rng, y=4.0 + dy, rate=0.5, size=(0.06, 0.045))
    studio.area("street", (1.5, -4.0, 1.2), (1.5, 4.0, -0.8), 20, 6.0, "#C8B8FF")


def sunset():
    """Sunset (Epic): a low sun sinking into a calm sea on the card's right, cut by the horizon, the sky from violet
    to orange, the sun's road across the water."""
    sky_world([(-2.0, "#C8502E"), (0.0, "#E06A3A"), (0.4, "#B03A48"), (1.1, "#6A1A50"), (2.0, "#2A0C3E"), (2.6, "#0E0620")], strength=0.9)
    scene_cam(lens=180.0, height=0.05, tilt=0.12)
    sea = water("#06040A", 0.16)
    ground(sea, z_world=-0.55, depth=6000)
    sun = studio.pure_light("#FF9A3C", 1.6, name="sun", glow=0.5)
    d = 1500.0
    disc((d * math.tan(math.radians(3.0)), d, -0.55 + d * math.tan(math.radians(0.15))), d * math.tan(math.radians(1.1)), sun)


def grid_runner():
    """Grid Runner (Epic): a neon grid receding to the horizon over a glossy black floor, a low magenta sun, and one
    runner's light trail streaking along the grid towards it."""
    sky_world([(-2.0, "#6A1A5E"), (0.0, "#6A1A5E"), (2.0, "#2A0B44"), (5.0, "#08041A")])
    scene_cam(lens=90.0, height=0.6, tilt=0.15)
    floor = studio.enamel("#05050C", 0.05, "floor")
    ground(floor, z_world=-0.9, depth=4000)
    line = studio.pure_light("#E83AB0", 0.9, name="grid", glow=0.35)
    for k in range(-30, 60):
        x = k * 0.9
        _line([(x, -29, -0.899), (x, 400, -0.899)], 0.007, line)
    for k in range(0, 30):
        y = -29 + (k ** 1.8) * 0.3
        _line([(-60, y, -0.899), (80, y, -0.899)], 0.007, line)
    d = 1500.0
    sun = graded_light("sun", "#FFB04A", "#FF3F8E", 1.4)
    disc((d * math.tan(math.radians(7.0)), d, -0.9 + d * math.tan(math.radians(0.6))), d * math.tan(math.radians(1.15)), sun)
    # The runner: a bright head crossing the grid, its light trail behind it, fading back along its line.
    for k, (x0, x1) in enumerate(((0.9, 1.6), (1.6, 2.3), (2.3, 2.9))):
        tr = studio.pure_light("#3FE8FF", 1.0 + 1.4 * k, name=f"trail{k}", glow=0.4 + 0.4 * k)
        _line([(x0, 6.0, -0.888), (x1, 6.0, -0.888)], 0.012, tr)
    head = studio.pure_light("#E6FDFF", 6.0, name="runner", glow=1.6)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(2.92, 6.0, -0.875))
    bpy.context.object.data.materials.append(head)


def graded_light(name, top, bottom, strength):
    """A lamp's face lit from top to bottom in two colours (a synthwave sun), emission only."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hexc(bottom)
    ramp.color_ramp.elements[1].color = hexc(top)
    nt.links.new(sep.outputs["Y"], ramp.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[1].default_value = strength
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    studio._glow(m, top, 0.4)
    return m


def _line(pts, r, mat):
    cu = bpy.data.curves.new("l", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 1
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1.0)
    ob = link(bpy.data.objects.new("l", cu))
    ob.data.materials.append(mat)
    return ob


def aurora():
    """Aurora (Legendary, Joe's direction): one green-to-teal curtain of light over a dark ridge, no rainbow bands: a
    hanging fold of light, bright at its foot and fading upward, behind a black mountain ridge on the card's right."""
    sky_world([(-3.0, "#0A1C38"), (0.0, "#081830"), (3.0, "#020512")])
    scene_cam(lens=150.0, height=0.0, tilt=0.1)
    # The curtain: a folded vertical sheet, its light a ramp from teal-green at the foot to nothing at the top.
    m = bpy.data.materials.new("curtain")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["UV"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.05, 1.0, 0.28, 1.0)
    el[1].position, el[1].color = 1.0, (0.0, 0.0, 0.0, 1.0)
    mid = el.new(0.3)
    mid.color = (0.0, 0.7, 0.6, 1.0)
    nt.links.new(sep.outputs["Y"], ramp.inputs[0])
    # Soft vertical rays in the curtain (its own structure, never bands of colour).
    wv = node(nt, "ShaderNodeTexNoise", Scale=6.0, Detail=2.0)
    mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (34.0, 0.5, 1.0)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 1.6
    mix.inputs[2].default_value = -0.1
    nt.links.new(wv.outputs["Fac"], mix.inputs[0])
    # The curtain's ends fade (no hard edge): a bump over u.
    sx = nt.nodes.new("ShaderNodeMath")
    sx.operation = "PINGPONG"
    sx.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], sx.inputs[0])
    fu = nt.nodes.new("ShaderNodeMapRange")
    fu.interpolation_type = "SMOOTHSTEP"
    fu.inputs["From Min"].default_value = 0.0
    fu.inputs["From Max"].default_value = 0.3
    nt.links.new(sx.outputs[0], fu.inputs["Value"])
    # AgX lifts faint light, so the ends fade steeply (cubed), and the foot fades in over its lowest tenth.
    fu3 = nt.nodes.new("ShaderNodeMath")
    fu3.operation = "POWER"
    fu3.inputs[1].default_value = 3.0
    nt.links.new(fu.outputs["Result"], fu3.inputs[0])
    fv = nt.nodes.new("ShaderNodeMapRange")
    fv.interpolation_type = "SMOOTHSTEP"
    fv.inputs["From Min"].default_value = 0.0
    fv.inputs["From Max"].default_value = 0.12
    nt.links.new(sep.outputs["Y"], fv.inputs["Value"])
    fuv = nt.nodes.new("ShaderNodeMath")
    fuv.operation = "MULTIPLY"
    nt.links.new(fu3.outputs[0], fuv.inputs[0])
    nt.links.new(fv.outputs["Result"], fuv.inputs[1])
    k = nt.nodes.new("ShaderNodeMath")
    k.operation = "MULTIPLY"
    nt.links.new(mix.outputs[0], k.inputs[0])
    nt.links.new(fuv.outputs[0], k.inputs[1])
    s = nt.nodes.new("ShaderNodeMath")
    s.operation = "MULTIPLY"
    s.inputs[1].default_value = 1.7
    nt.links.new(k.outputs[0], s.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(s.outputs[0], em.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(em.outputs[0], add.inputs[0])
    nt.links.new(tr.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs[0])
    nu, nv = 120, 12
    verts, faces, uvs = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            x = 0.25 + 3.2 * u
            y = 20.0 + 1.6 * math.sin(u * 7.0) + 0.8 * math.sin(u * 17.0 + 1.0)
            z = -0.45 + 2.1 * v + 0.22 * math.sin(u * 11.0) * (1 - 0.5 * v) + 0.1 * math.sin(u * 23.0 + 1.0)
            verts.append((x * 3.0, y, z))
            uvs.append((u, v))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    me = bpy.data.meshes.new("curtain")
    me.from_pydata(verts, [], faces)
    uvl = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            uvl.data[li].uv = uvs[me.loops[li].vertex_index]
    me.shade_smooth()
    me.materials.append(m)
    link(bpy.data.objects.new("curtain", me))
    # The ridge: a black mountain line across the card's lower edge, higher on the right.
    rock = studio.enamel("#020306", 0.6, "ridge")
    xs = np.linspace(-6, 6, 220)
    prof = -0.62 + 0.12 * np.exp(-((xs - 1.6) / 1.2) ** 2) + 0.04 * np.sin(xs * 3.1) + 0.025 * np.sin(xs * 9.3 + 1)
    verts = [(x * 2.0, 8.0, -4.0) for x in xs] + [(x * 2.0, 8.0, p * 2.0) for x, p in zip(xs, prof)]
    n = len(xs)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    mesh("ridge", [Vector(v) for v in verts], faces, rock)


def royal():
    """Royal (Epic): deep royal-blue velvet in soft folds, and a gold coronet resting on it on the card's right, its
    jewels cut glass (sapphire and ruby), its tips pearls."""
    studio.world(0.6)
    studio.scene_camera((0.0, -30.0, 9.0), (0.0, 0.0, 0.0), lens=170.0)
    m, nt, p = principled("velvet")
    p.inputs["Base Color"].default_value = hexc("#060B33")
    p.inputs["Roughness"].default_value = 0.9
    p.inputs["Specular IOR Level"].default_value = 0.2
    p.inputs["Sheen Weight"].default_value = 0.8
    p.inputs["Sheen Roughness"].default_value = 0.25
    p.inputs["Sheen Tint"].default_value = hexc("#3550C8")
    xs = np.linspace(-6, 6, 160)
    ys = np.linspace(-5, 9, 120)
    X, Y = np.meshgrid(xs, ys)
    Z = 0.16 * fbm(X * 0.8, Y * 1.3, 4)
    verts = [Vector((float(x), float(y), float(z))) for x, y, z in zip(X.ravel(), Y.ravel(), Z.ravel())]
    nx = len(xs)
    faces = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(len(ys) - 1) for i in range(nx - 1)]
    mesh("velvet", verts, faces, m, smooth=True)
    coronet((2.0, -0.4, 0.0), 0.72)
    rig(key=0.8, rim=0.9, fill=0.35)


def fbm(X, Y, seed, octaves=4):
    """A smooth seeded height (sums of sine waves in random directions), about -1..1."""
    rng = np.random.default_rng(seed)
    out = np.zeros_like(X)
    amp = 1.0
    for o in range(octaves):
        k = rng.normal(0, 1, (6, 2)) * 2**o
        ph = rng.uniform(0, math.tau, 6)
        out += amp * sum(np.sin(X * k[i, 0] + Y * k[i, 1] + ph[i]) for i in range(6)) / 6
        amp *= 0.45
    return out


def coronet(loc, scale):
    import bmesh

    g = studio.gold("polished")
    x, y, z = loc
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.0 * scale, depth=0.5 * scale, location=(x, y, z + 0.25 * scale))
    band = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(band.data)
    for f in [f for f in bm.faces if abs(f.normal.z) > 0.9]:
        bm.faces.remove(f)
    bm.to_mesh(band.data)
    bm.free()
    sol = band.modifiers.new("solid", "SOLIDIFY")
    sol.thickness = 0.06 * scale
    band.data.materials.append(g)
    bpy.ops.object.shade_smooth()
    pearl = studio.enamel("#E8DFCF", 0.2, "pearl")
    sapphire = studio.glass("#2A4BFF", 0.0, "sapphire")
    ruby = studio.glass("#E0102A", 0.0, "ruby")
    for rz in (0.0, 0.5):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0 * scale, minor_radius=0.05 * scale, location=(x, y, z + rz * scale))
        bpy.context.object.data.materials.append(g)
        bpy.ops.object.shade_smooth()
    for k in range(8):
        a = k * math.tau / 8 + math.pi / 8
        cx, cy = x + math.cos(a) * 0.98 * scale, y + math.sin(a) * 0.98 * scale
        h = (0.75 if k % 2 == 0 else 0.48) * scale
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.2 * scale, radius2=0.03 * scale, depth=h, location=(cx, cy, z + 0.5 * scale + h / 2))
        bpy.context.object.data.materials.append(g)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06 * scale, location=(cx, cy, z + 0.5 * scale + h + 0.04 * scale))
        bpy.context.object.data.materials.append(pearl)
        bpy.ops.object.shade_smooth()
        b = a + math.tau / 16
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.13 * scale, location=(x + math.cos(b) * 1.04 * scale, y + math.sin(b) * 1.04 * scale, z + 0.25 * scale))
        bpy.context.object.data.materials.append(sapphire if k % 2 else ruby)


# ================================================================================================= name colours


def name_bar(kind, colour, core=None, glint="#F2C8FF"):
    """A name colour as a material bar (Chrome's method, 512 x 128): a horizontal rod seen straight on that fills the
    bar's height, clipped to the name's letters by the app (background-clip: text), so each letter takes the rod's
    light from top to bottom. A neon is a glass tube lit inside: its hot pale core facing the viewer, the colour
    deepening to its edges, the key's highlight along its top. Electric Orange is anodised aluminium, finely streaked
    along its length. Gold Leaf is leaf laid over the rod in small beaten squares (Joe, 5 Dec 2026)."""
    studio.world(0.25 if kind == "gem" else 0.8)
    studio.ortho_box((0, 0, 512, 128), 1 / 128, origin=(256.0, 64.0), depth=6.0)
    gem = kind == "gem"
    # A gem is cut: a ten-sided rod, flat-shaded, so each facet runs along the name as its own band of light.
    bpy.ops.mesh.primitive_cylinder_add(vertices=10 if gem else 128, radius=0.5, depth=8.0, location=(0, 0.0, 0), rotation=(0, math.pi / 2, 0))
    rod = bpy.context.object
    if gem:
        rod.rotation_euler[0] = math.pi / 10  # a facet square to the viewer, the table of the cut
    else:
        bpy.ops.object.shade_smooth()
    m, nt, p = principled(f"bar.{kind}")
    if gem:
        # Amethyst lit from within: bright lilac where a facet faces the viewer, deepening to violet at the cut's
        # edges but never dark, a glassy coat over it, and fine inclusions (noise) catching the light.
        p.inputs["Base Color"].default_value = hexc(colour)
        p.inputs["Roughness"].default_value = 0.08
        p.inputs["Coat Weight"].default_value = 0.6
        p.inputs["Coat Roughness"].default_value = 0.04
        p.inputs["Specular IOR Level"].default_value = 0.3
        lw = node(nt, "ShaderNodeLayerWeight", Blend=0.35)
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hexc(core)
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[1].color = hexc(colour)
        ramp.color_ramp.elements[1].position = 0.75
        nt.links.new(lw.outputs["Facing"], ramp.inputs[0])
        nz = node(nt, "ShaderNodeTexNoise", Scale=22.0, Detail=4.0)
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "SCREEN"
        fac = nt.nodes.new("ShaderNodeMath")
        fac.operation = "MULTIPLY"
        nt.links.new(nz.outputs["Fac"], fac.inputs[0])
        fac.inputs[1].default_value = 0.22
        nt.links.new(fac.outputs[0], mix.inputs["Factor"])
        nt.links.new(ramp.outputs[0], mix.inputs["A"])
        mix.inputs["B"].default_value = hexc(glint)
        nt.links.new(mix.outputs["Result"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 0.55
    elif kind == "neon":
        p.inputs["Base Color"].default_value = hexc(colour)
        p.inputs["Roughness"].default_value = 0.2
        p.inputs["Coat Weight"].default_value = 1.0
        p.inputs["Coat Roughness"].default_value = 0.18
        lw = node(nt, "ShaderNodeLayerWeight", Blend=0.5)
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hexc(core)
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[1].color = hexc(colour)
        ramp.color_ramp.elements[1].position = 0.07
        nt.links.new(lw.outputs["Facing"], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 0.65
    elif kind == "leaf":
        # Gold leaf laid over a round rod: polished gold, the leaf in small beaten squares, each tilted a little its own
        # way (a Voronoi cell's random value bends the normal and the roughness), a fine raised seam where leaves overlap,
        # and a soft crinkle over all of it, so the light breaks into small gold facets along the name.
        p.inputs["Base Color"].default_value = hexc(colour)
        p.inputs["Metallic"].default_value = 1.0
        tc = node(nt, "ShaderNodeTexCoord")
        mp = node(nt, "ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1.0, 1.0, 1.0)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        cell = nt.nodes.new("ShaderNodeTexVoronoi")
        cell.distance = "CHEBYCHEV"
        cell.inputs["Scale"].default_value = 5.0
        cell.inputs["Randomness"].default_value = 0.55
        nt.links.new(mp.outputs["Vector"], cell.inputs["Vector"])
        seam = nt.nodes.new("ShaderNodeTexVoronoi")
        seam.feature = "DISTANCE_TO_EDGE"
        seam.distance = "CHEBYCHEV"
        seam.inputs["Scale"].default_value = 5.0
        seam.inputs["Randomness"].default_value = 0.55
        nt.links.new(mp.outputs["Vector"], seam.inputs["Vector"])
        rough = nt.nodes.new("ShaderNodeMapRange")
        rough.inputs["To Min"].default_value = 0.12
        rough.inputs["To Max"].default_value = 0.3
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(cell.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs[0], rough.inputs["Value"])
        nt.links.new(rough.outputs["Result"], p.inputs["Roughness"])
        crinkle = node(nt, "ShaderNodeTexNoise", Scale=22.0, Detail=10.0, Roughness=0.66)
        nt.links.new(mp.outputs["Vector"], crinkle.inputs["Vector"])
        ridge = nt.nodes.new("ShaderNodeMapRange")
        ridge.inputs["From Min"].default_value = 0.0
        ridge.inputs["From Max"].default_value = 0.025
        ridge.inputs["To Min"].default_value = 1.0
        ridge.inputs["To Max"].default_value = 0.0
        nt.links.new(seam.outputs["Distance"], ridge.inputs["Value"])
        h = nt.nodes.new("ShaderNodeMath")
        h.operation = "MULTIPLY_ADD"
        nt.links.new(sep.outputs[1], h.inputs[0])
        h.inputs[1].default_value = 0.6
        nt.links.new(crinkle.outputs["Fac"], h.inputs[2])
        h2 = nt.nodes.new("ShaderNodeMath")
        h2.operation = "MULTIPLY_ADD"
        nt.links.new(ridge.outputs["Result"], h2.inputs[0])
        h2.inputs[1].default_value = 0.25
        nt.links.new(h.outputs[0], h2.inputs[2])
        bump_from(nt, p, h2.outputs[0], 0.35, 0.02)
        p.inputs["Coat Weight"].default_value = 0.25
        p.inputs["Coat Roughness"].default_value = 0.05
    else:
        p.inputs["Base Color"].default_value = hexc(colour)
        p.inputs["Metallic"].default_value = 1.0
        p.inputs["Roughness"].default_value = 0.36
        p.inputs["Coat Weight"].default_value = 0.5
        p.inputs["Coat Roughness"].default_value = 0.08
        tc = node(nt, "ShaderNodeTexCoord")
        mp = node(nt, "ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (3.0, 260.0, 260.0)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nz = node(nt, "ShaderNodeTexNoise", Scale=4.0, Detail=6.0)
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        bump_from(nt, p, nz.outputs["Fac"], 0.12, 0.01)
    rod.data.materials.append(m)
    # The light runs along the rod (a strip above and in front), so its highlight is one even line along the letters'
    # tops, never a hot spot at one end of a name.
    studio.area("strip", (0.0, -3.0, 3.0), (0.0, 0.0, 0.0), 260, 14.0, "#FFF8EE", size_y=0.7)
    studio.area("under", (0.0, -3.0, -3.0), (0.0, 0.0, 0.0), 60, 14.0, "#D9E4FF", size_y=1.2)
    if kind not in ("neon", "gem"):  # a neon's middle is its own light; a front light would print a white band across it
        studio.area("front", (0.0, -6.0, 0.0), (0.0, 0.0, 0.0), 90, 14.0, "#FFFFFF", size_y=2.0)


PRISM_PERIOD = 128  # px: the studio strips behind the prism repeat every 128 px, so the bar repeats along its length
PRISM_W = 1024  # the bar is drawn 200% of the name's width and slides one full length (today's `nc-prism` flow)


def prism_bar():
    """Prism (Joe, 5 Dec 2026: real light, no flat rainbow): a ten-sided cut rod of dichroic glass on the studio, the
    jewellery glass whose colour turns with the angle it is seen at. Each facet shows its own colour from a short
    spectral run (sea teal, blue, violet, rose, gold), lit from within, the run drifting steadily along the rod (once a
    bar, with a little noise), under a glassy coat that takes the strip light's shine. The bar is rendered one period wider and the
    extra period blended into its start (`prism_tile`), so it repeats and slides along the name with today's flow."""
    studio.world(0.25)
    w = PRISM_W + PRISM_PERIOD
    studio.ortho_box((0, 0, w, 128), 1 / 128, origin=(w / 2, 64.0), depth=6.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.5, depth=24.0, location=(0, 0.0, 0), rotation=(0, math.pi / 2, 0))
    rod = bpy.context.object
    # Spun about its own axis first (a facet square to the viewer), then laid along x, so the rod stays level in depth.
    rod.rotation_mode = "ZYX"
    rod.rotation_euler = (0.0, math.pi / 2, math.pi / 10)
    m, nt, p = principled("bar.prism")
    p.inputs["Base Color"].default_value = hexc("#202430")
    p.inputs["Roughness"].default_value = 0.08
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.03
    tc = node(nt, "ShaderNodeTexCoord")
    nz = node(nt, "ShaderNodeTexNoise", Scale=0.45, Detail=1.0)
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    lw = node(nt, "ShaderNodeLayerWeight", Blend=0.5)
    # The angle each facet is seen at, plus the slow drift along the rod, picks its place on the run.
    # A steady drift along the rod runs the whole colour run once a bar (8 units, PRISM_W px), so every hue is on
    # screen wherever the slide is; a little noise keeps it from looking ruled.
    sx = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sx.inputs["Vector"])
    along = nt.nodes.new("ShaderNodeMath")  # the rod's length is its local z (it was a cylinder along z)
    along.operation = "MULTIPLY_ADD"
    nt.links.new(sx.outputs["Z"], along.inputs[0])
    along.inputs[1].default_value = 1 / 8
    wob = nt.nodes.new("ShaderNodeMath")
    wob.operation = "MULTIPLY"
    nt.links.new(nz.outputs["Fac"], wob.inputs[0])
    wob.inputs[1].default_value = 0.25
    nt.links.new(wob.outputs[0], along.inputs[2])
    t = nt.nodes.new("ShaderNodeMath")
    t.operation = "MULTIPLY_ADD"
    nt.links.new(lw.outputs["Facing"], t.inputs[0])
    t.inputs[1].default_value = 1.7  # neighbouring facets a good step apart in colour, as dichroic glass turns
    nt.links.new(along.outputs[0], t.inputs[2])
    fr = nt.nodes.new("ShaderNodeMath")
    fr.operation = "FRACT"
    nt.links.new(t.outputs[0], fr.inputs[0])
    run = nt.nodes.new("ShaderNodeValToRGB")
    stops = [(0.0, "#22E0C8"), (0.2, "#3AA8FF"), (0.4, "#9D7CFF"), (0.6, "#FF6FC0"), (0.8, "#FFB84A"), (1.0, "#22E0C8")]
    run.color_ramp.elements[0].color = hexc(stops[0][1])
    run.color_ramp.elements[1].position = stops[-1][0]
    run.color_ramp.elements[1].color = hexc(stops[-1][1])
    for pos, c in stops[1:-1]:
        run.color_ramp.elements.new(pos).color = hexc(c)
    nt.links.new(fr.outputs[0], run.inputs[0])
    nt.links.new(run.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 1.1
    rod.data.materials.append(m)
    studio.area("strip", (0.0, -3.0, 3.0), (0.0, 0.0, 0.0), 260, 24.0, "#FFFFFF", size_y=0.7)
    studio.area("under", (0.0, -3.0, -3.0), (0.0, 0.0, 0.0), 50, 24.0, "#E6ECFF", size_y=1.2)


FLUX_CYAN = "#00C8F0"  # the cyan end's gas
# Joe's note (5 Dec 2026): the cyan end read pale lilac at card size. Each gas is now held for most of its half and
# crosses by hue (through blue and violet, never a lilac mix), and the white-hot core is a thin line, not a band.
FLUX_HOLD = 0.35  # the share of each half held at pure cyan / magenta before the crossing
FLUX_CORE = 0.1  # the white-hot core's mix towards white where the tube faces the viewer
FLUX_HUE = True  # the crossing by hue


def flux_bar():
    """Neon Flux (5 Dec 2026): a lit neon tube whose gas runs from cyan into magenta and back along its length, once a
    bar, a white-hot core facing the viewer, the colour deepening to the tube's edges, the key's highlight along its
    top (the neon names' tube, `name_bar("neon", ...)`, with the colour changing along x). The bar is twice the
    name's width and repeats along its length (`prism_tile`), so the current flows along the name as it slides."""
    studio.world(0.8)
    w = PRISM_W + PRISM_PERIOD
    studio.ortho_box((0, 0, w, 128), 1 / 128, origin=(w / 2, 64.0), depth=6.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.5, depth=24.0, location=(0, 0.0, 0), rotation=(0, math.pi / 2, 0))
    rod = bpy.context.object
    bpy.ops.object.shade_smooth()
    m, nt, p = principled("bar.flux")
    p.inputs["Roughness"].default_value = 0.2
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.18
    tc = node(nt, "ShaderNodeTexCoord")
    sx = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sx.inputs["Vector"])
    along = nt.nodes.new("ShaderNodeMath")  # the tube's length is its local z: one cyan-magenta-cyan run a bar
    along.operation = "MULTIPLY"
    nt.links.new(sx.outputs["Z"], along.inputs[0])
    along.inputs[1].default_value = 1 / 8
    fr = nt.nodes.new("ShaderNodeMath")
    fr.operation = "PINGPONG"
    nt.links.new(along.outputs[0], fr.inputs[0])
    fr.inputs[1].default_value = 0.5
    gas = nt.nodes.new("ShaderNodeValToRGB")  # each gas held, crossing quickly (the blend reads lilac at card size)
    gas.color_ramp.elements[0].color = hexc(FLUX_CYAN)
    if FLUX_HUE:  # the crossing turns through blue and violet rather than mixing to lilac
        gas.color_ramp.color_mode = "HSV"
        gas.color_ramp.hue_interpolation = "NEAR"
    gas.color_ramp.elements[1].position = 0.5  # (PINGPONG with 0.5 runs 0 to 0.5)
    gas.color_ramp.elements[1].color = hexc("#FF2FB8")
    gas.color_ramp.elements.new(0.5 * FLUX_HOLD).color = hexc(FLUX_CYAN)
    gas.color_ramp.elements.new(0.5 * (1 - FLUX_HOLD)).color = hexc("#FF2FB8")
    nt.links.new(fr.outputs[0], gas.inputs[0])
    nt.links.new(gas.outputs["Color"], p.inputs["Base Color"])
    core = nt.nodes.new("ShaderNodeMix")  # the hot core: pale where the tube faces the viewer
    core.data_type = "RGBA"
    lw = node(nt, "ShaderNodeLayerWeight", Blend=0.5)
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.0
    ramp.inputs["From Max"].default_value = 0.05
    ramp.inputs["To Min"].default_value = FLUX_CORE
    ramp.inputs["To Max"].default_value = 0.0
    nt.links.new(lw.outputs["Facing"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], core.inputs["Factor"])
    nt.links.new(gas.outputs["Color"], core.inputs["A"])
    core.inputs["B"].default_value = hexc("#F4FBFF")
    nt.links.new(core.outputs["Result"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.9
    rod.data.materials.append(m)
    studio.area("strip", (0.0, -3.0, 3.0), (0.0, 0.0, 0.0), 260, 24.0, "#FFF8EE", size_y=0.7)
    studio.area("under", (0.0, -3.0, -3.0), (0.0, 0.0, 0.0), 60, 24.0, "#D9E4FF", size_y=1.2)


FLUX_SATURATION = 2.2  # Neon Flux's gas colour restored after the film look
FLUX_FLOOR = 0.30  # the letters' darkest relative luminance, as Prism's
# The bars that slide along the name (twice its width, repeating): their grade, (saturation, floor), None = Prism's.
SLIDING_BARS = {"name-colour.prism": (None, None), "name-colour.neon-flux": (FLUX_SATURATION, FLUX_FLOOR)}
PRISM_SATURATION = 2.3  # the glass's colour restored after the film look (teal, violet, rose and gold each clear)
PRISM_FLOOR = 0.30  # the letters' darkest relative luminance: dark glass is mixed towards white until it reaches this


def prism_tile(img, saturation=None, floor=None):
    """The extra period blended into the bar's start, so its last pixel runs into its first; the colour restored
    (PRISM_SATURATION); then every pixel's hue kept but mixed towards white until its relative luminance reaches
    PRISM_FLOOR (bright glass, never dark)."""
    from PIL import Image

    a = np.asarray(img).astype(np.float32) / 255
    t = np.linspace(0, 1, PRISM_PERIOD, dtype=np.float32)[None, :, None]
    b = a[:, :PRISM_W].copy()
    b[:, :PRISM_PERIOD] = a[:, PRISM_W:] * (1 - t) + a[:, :PRISM_PERIOD] * t
    lin = np.where(b <= 0.04045, b / 12.92, ((b + 0.055) / 1.055) ** 2.4)
    # The film look desaturates bright colour; give the glass its colour back around each pixel's own luminance.
    y = (lin @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    lin = np.clip(y + (lin - y) * (PRISM_SATURATION if saturation is None else saturation), 0, 1)
    y = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    fl = PRISM_FLOOR if floor is None else floor
    k = np.clip((fl - y) / np.maximum(1 - y, 1e-6), 0, 1)[..., None]
    lin = lin + (1 - lin) * k
    out = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")


NAME_BARS = {
    "name-colour.neon-cyan": lambda: name_bar("neon", "#00B4E6", "#8CEBFF"),
    "name-colour.neon-pink": lambda: name_bar("neon", "#FF2FB8", "#FF9EDD"),
    "name-colour.neon-red": lambda: name_bar("neon", "#FF2236", "#FF9C98"),
    "name-colour.electric-orange": lambda: name_bar("metal", "#FF6A12"),
    "name-colour.amethyst": lambda: name_bar("gem", "#8A3CFF", "#D8A8FF"),
    "name-colour.gold-leaf": lambda: name_bar("leaf", "#F2B23A"),
    "name-colour.emerald-glow": lambda: name_bar("gem", "#0FB86A", "#9DFFC8", "#C8FFE4"),
    "name-colour.sapphire": lambda: name_bar("gem", "#1F5FE0", "#9CC8FF", "#CFE4FF"),
    "name-colour.prism": prism_bar,
    "name-colour.neon-flux": flux_bar,
}


BUILDERS = {
    "card-art.diamond-plate": diamond_plate,
    "card-art.frost": frost,
    "card-art.joulz-navy": joulz_navy,
    "card-art.neon-skyline": neon_skyline,
    "card-art.royal": royal,
    "card-art.static": static,
    "card-art.tier.top-500": top_500,
    "card-art.circuit": circuit,
    "card-art.sunset": sunset,
    "card-art.neon-city": neon_city,
    "card-art.gold-circuit": gold_circuit,
    "card-art.aurora": aurora,
    "card-art.neon-wave": neon_wave,
    "card-art.grid-runner": grid_runner,
    "card-art.neon-pulse": neon_pulse,
    "card-art.neon-circuit": neon_circuit,
}


def showpieces():
    import card_live
    import card_showpieces

    # Step 2's live arts (card_live.py) render the same way as the showpieces.
    card_showpieces.SHOWPIECES.update(card_live.LIVE_ARTS)
    # The shop art build's scenes (24 Dec 2026, shop_arts.py) in place of the earlier ones of the same items.
    import shop_arts

    card_showpieces.SHOWPIECES.update(shop_arts.ARTS)
    NAME_BARS.update({k: v[0] for k, v in shop_arts.NAMES.items()})
    NAME_GEMS.update({k: v[1] for k, v in shop_arts.NAMES.items()})
    return card_showpieces


def layers_of(item):
    """The light layers a showpiece is rendered in beside its base (card_showpieces.py), else none."""
    sp = showpieces().SHOWPIECES.get(item)
    return sp[1] if sp else []


def render(item, samples=SAMPLES, scale=1.0, layer=None):
    from PIL import Image

    sp = showpieces().SHOWPIECES.get(item)
    if sp:
        studio.reset(round(W * PX * scale), round(H * PX * scale), samples=samples, transparent=False)
        bpy.context.scene.cycles.volume_bounces = 1
        sp[0](layer)
        import shop_arts

        if item in shop_arts.ARTS:
            studio.DEVELOP = lambda raw: shop_arts.finish(item, raw, layer)
        try:
            with tempfile.TemporaryDirectory() as tmp:
                png = Path(tmp) / "art.png"
                studio.render(png)
                return Image.open(png).convert("RGB").copy()
        finally:
            studio.DEVELOP = None

    if item in NAME_BARS:
        prism = item in SLIDING_BARS
        studio.reset(round((PRISM_W + PRISM_PERIOD if prism else 512) * scale), round(128 * scale), samples=samples, transparent=False)
        NAME_BARS[item]()
        with tempfile.TemporaryDirectory() as tmp:
            png = Path(tmp) / "bar.png"
            studio.render(png)
            img = Image.open(png).convert("RGB")
            if prism:
                return prism_tile(img, *SLIDING_BARS[item])
            return gem_grade(img, NAME_GEMS[item]) if item in NAME_GEMS else lift(img, NAME_FLOOR)
    else:
        studio.reset(round(W * PX * scale), round(H * PX * scale), samples=samples, transparent=False)
        bpy.context.scene.cycles.volume_bounces = 1
        BUILDERS[item]()
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "art.png"
        studio.render(png)
        return Image.open(png).convert("RGB").copy()


NAME_FLOOR = 0.5  # a name's letters never go dark: the bar's darkest value raised to this (as the second pass's lift)


# A gem name's grade (Joe, 5 Dec 2026: Amethyst bright and glowing, 4.5:1 on every card art): the render's own light
# (its luminance, from its darkest to its brightest point) mapped through the stone's stops, so the facets keep their
# bands of light and the darkest point of the letters is still a bright amethyst (relative luminance 0.26 or more).
NAME_GEMS = {
    "name-colour.amethyst": [(0.0, "#A46CFF"), (0.4, "#B886FF"), (0.7, "#CEA6FF"), (0.9, "#ECD8FF"), (1.0, "#FFF6FF")],
    # Gold leaf: deep warm gold in the leaves turned from the light, rich gold, then the leaf's shine to a pale gold.
    # Sapphire: a cut sapphire lit from within, a deep bright blue in the facets turned away (as deep as 4.5:1 allows
    # under the denser dark edge), cornflower, then the table's ice-blue shine.
    "name-colour.sapphire": [(0.0, "#3E8CFF"), (0.5, "#4290FF"), (0.8, "#5AA2FF"), (0.93, "#A8D2FF"), (1.0, "#E8F3FF")],
    # Emerald Glow: a cut emerald lit from within, deep bright green in the facets turned away, mint where they face.
    "name-colour.emerald-glow": [(0.0, "#14C068"), (0.45, "#1FD277"), (0.75, "#44E592"), (0.92, "#A2FFCC"), (1.0, "#EAFFF4")],
    "name-colour.gold-leaf": [(0.0, "#E3A73A"), (0.35, "#EFBC4E"), (0.65, "#F7CC62"), (0.88, "#FFE59E"), (1.0, "#FFF8DC")],
}


def gem_grade(img, stops):
    from PIL import Image

    a = np.asarray(img).astype(np.float32) / 255
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    y = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    lo, hi = np.percentile(y, 1), np.percentile(y, 99.5)
    t = np.clip((y - lo) / max(hi - lo, 1e-6), 0, 1)
    pos = np.array([p for p, _ in stops], np.float32)
    rgb = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for _, c in stops], np.float32)
    out = np.stack([np.interp(t, pos, rgb[:, k]) for k in range(3)], -1)
    return Image.fromarray((out + 0.5).astype(np.uint8), "RGB")


def lift(img, floor):
    """Levels in HSV: the darkest value raised to `floor`, hue and saturation kept, highlights kept."""
    from PIL import Image

    hsv = np.asarray(img.convert("HSV")).astype(np.float32) / 255
    hsv[..., 2] = floor + (1 - floor) * hsv[..., 2]
    return Image.fromarray((hsv * 255 + 0.5).astype(np.uint8), "HSV").convert("RGB")


def light_layer(base, lit):
    """What a light adds: the lit render less the unlit base, clipped at 0, with the denoiser's last few levels of
    difference dropped (a black layer compresses to almost nothing, and screens over the base as nothing)."""
    from PIL import Image

    d = np.asarray(lit).astype(np.int16) - np.asarray(base).astype(np.int16)
    d = np.clip(d, 0, 255)
    d[d.max(axis=-1) < 4] = 0
    return Image.fromarray(d.astype(np.uint8), "RGB")


def published_name(item, layer=None):
    """card-art.<id> → card-art4.<id>.webp (a layer: card-art4.<id>.<layer>.webp); name-colour.<id> → nc4.<id>.webp."""
    showpieces()
    import shop_arts

    version = 8 if item in shop_print.CARDS else 7 if item in shop_arts.SHINE or item in shop_arts.NAMES else 6 if item in shop_arts.POLISH else 5
    if item in shop_arts.NAMES:
        return f"nc{version}.{item.removeprefix('name-colour.')}.webp"
    if item in shop_arts.ARTS:
        return f"card-art{version}.{item.removeprefix('card-art.')}{'.' + layer if layer else ''}.webp"
    if item in NAME_BARS:
        return f"nc4.{item.removeprefix('name-colour.')}.webp"
    return f"card-art4.{item.removeprefix('card-art.')}{'.' + layer if layer else ''}.webp"


def webp(img, quality):
    b = io.BytesIO()
    img.save(b, "WEBP", quality=img.info.get("webp_quality", quality), method=6)
    return b.getvalue()


MASTER_Q = {
    "card-art.neon-pulse.b": 96,
    "name-colour.chrome": 86,
    "name-colour.sapphire": 96,
}
PUBLIC_Q = {
    # The shine pass (25 Dec 2026): brighter scenes weigh more, so the soft ones take a little less quality.
    **{f"card-art.{k}": q for k, q in {
        "frost": 76, "frost.light": 74, "frost.a": 74, "frost.b": 74, "frost.c": 74,
        "event-horizon.sky": 78, "event-horizon.disc": 80, "event-horizon.a": 78, "event-horizon.b": 78, "event-horizon.c": 78,
        "tier.surge": 82, "tier.surge.through": 82, "tier.surge.spray": 82,
        "emerald": 78, "emerald.heart": 76, "emerald.edge": 76,
    }.items()},
    "card-art.neon-pulse.b": 93,
    "name-colour.amethyst": 93,
    "name-colour.sapphire": 93,
}


def publish(item, layer, im):
    key = f"{item}.{layer}" if layer else item
    im.info.pop("webp_quality", None)
    im = shop_print.finish(item, im)
    q = PUBLIC_Q.get(key, 86)
    while len(data := webp(im, q)) > 78 * 1024:  # the limit is 80 KB a piece (cosmetic-redraws-check)
        q -= 4
    (PUBLISHED / published_name(item, layer)).write_bytes(data)
    print(f"{key}: {len(data) / 1024:.1f} KB")


def shop_samples(item):
    """The shop art build's scenes (shop_arts.py) are denoised from fewer samples: no difference a phone can show."""
    import shop_arts

    return shop_arts.MORE.get(item, shop_arts.SAMPLES) if item in shop_arts.ARTS or item in shop_arts.NAMES else SAMPLES


def main():
    from PIL import Image

    argv = sys.argv[1:]
    check = "--check" in argv
    samples = next((int(a.split("=")[1]) for a in argv if a.startswith("--samples=")), SAMPLES)
    scale = next((float(a.split("=")[1]) for a in argv if a.startswith("--scale=")), 1.0)
    out = next((a.split("=", 1)[1] for a in argv if a.startswith("--out=")), None)
    showpieces()
    items = [a for a in argv if not a.startswith("--")] or list(dict.fromkeys([*BUILDERS, *showpieces().SHOWPIECES, *NAME_BARS]))
    MASTERS.mkdir(parents=True, exist_ok=True)
    NAME_MASTERS.mkdir(parents=True, exist_ok=True)
    if "--publish" in argv:  # the app's files again from the masters, with no render
        for item in items:
            for layer in [None, *layers_of(item)]:
                publish(item, layer, Image.open((NAME_MASTERS if item in NAME_BARS else MASTERS) / f"{item}{'.' + layer if layer else ''}.webp"))
        return
    failed = []
    asked = any(a.startswith("--samples=") for a in argv)
    for item in items:
        if not asked:
            samples = shop_samples(item)
        img = render(item, samples, scale)
        pieces = [(None, img)] + [(ly, light_layer(img, render(item, samples, scale, ly))) for ly in layers_of(item)]
        if item in showpieces().SHINE:
            pieces.append(("shine", showpieces().shine_mask(img)))
        for layer, im in pieces:
            key = f"{item}.{layer}" if layer else item
            if out:
                Path(out).mkdir(parents=True, exist_ok=True)
                im.save(Path(out) / f"{key}.png")
                print(f"{key} → {out}")
                continue
            im.info["webp_quality"] = MASTER_Q.get(key, 92)
            master = (NAME_MASTERS if item in NAME_BARS else MASTERS) / f"{key}.webp"
            if check:
                from render_all import same

                ok, why = same(Image.open(io.BytesIO(webp(im, 92))), Image.open(master))
                print(f"{key}: {'ok' if ok else 'DIFFERS'} ({why})")
                if not ok:
                    failed.append(key)
                continue
            master.write_bytes(webp(im, 92))
            if item in UNPUBLISHED:
                print(f"{key}: master only")
                continue
            publish(item, layer, im)
    if not check and not out:
        import json

        (MASTERS / "live.json").write_text(json.dumps(showpieces().live_json(), indent=1) + "\n")
    if check:
        print("card_arts --check: " + ("FAIL " + ", ".join(failed) if failed else "every art renders as its master"))
        sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
