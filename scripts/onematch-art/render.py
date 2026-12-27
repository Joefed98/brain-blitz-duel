"""One Match's art: the dark wooden bench with embers in its seams, the four boards, and every bomb part, rendered in Blender and saved as webp.

    python scripts/onematch-art/render.py <raw folder> [name ...]     (needs the bpy module; Blender 5)
    bun scripts/new-games-art.ts                                       (packs the raw pictures into public/onematch)

One square is a metre. The camera is the signed mockup's (PR 1003, source/match.py): 16 m off, 77 degrees up, so one metre at the
board's middle is the same size in every picture; src/lib/arcade/onematchView.ts projects with the same numbers. A part is
rendered as it stands at the middle of the board, alone on a clear film, cut by the parts in front of it.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

TAU = math.tau
EL, DIST = math.radians(77), 16
GOLD, ORANGE, VIOLET = "#FFC04A", "#FF8A2B", "#A88BFF"
C = bpy.context


def reset(w, h, metres, spp=64, clear=True, look=(0, 0, 0)):
    """A clean scene; `metres` is what the picture's width covers at the look-at point."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising = spp, True
    s.cycles.max_bounces, s.cycles.transparent_max_bounces = 6, 12
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = clear
    s.view_settings.view_transform, s.view_settings.exposure = "Khronos PBR Neutral", -.05
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    MATS.clear()
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    s.collection.objects.link(cam)
    s.camera = cam
    cam.location = Vector(look) + Vector((0, -DIST * math.cos(EL), DIST * math.sin(EL)))
    cam.rotation_euler = (math.pi / 2 - EL, 0, 0)
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.angle = 2 * math.atan(metres / 2 / DIST)
    wd = bpy.data.worlds.new("w")
    s.world = wd
    wd.use_nodes = True
    t = wd.node_tree
    bg = t.nodes["Background"]
    bg.inputs[1].default_value = .5
    tc, sp, rp = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeSeparateXYZ"), t.nodes.new("ShaderNodeValToRGB")
    mr = t.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1
    t.links.new(tc.outputs["Generated"], sp.inputs[0])
    t.links.new(sp.outputs["Z"], mr.inputs["Value"])
    t.links.new(mr.outputs[0], rp.inputs[0])
    e = rp.color_ramp.elements
    e[0].color, e[1].color = lin("#0a0503"), lin("#3a2114")
    m = rp.color_ramp.elements.new(.5)
    m.color = lin("#1a0e08")
    t.links.new(rp.outputs[0], bg.inputs[0])
    for loc, k, col, size in (((-4, 3, 9), 1150, "#fff0dc", 4), ((4, -6, 5), 520, "#ff9a4a", 3), ((0, 8, 5), 520, "#ffd9b0", 3)):
        d = bpy.data.lights.new("a", "AREA")
        d.energy, d.color, d.size = k, lin(col)[:3], size
        o = bpy.data.objects.new("a", d)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)


def lin(h):
    h = h.lstrip("#")
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return (*(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)), 1)


MATS = {}


def mat(col, rough=.4, metal=0.0, coat=0.0, bump=0.0, bs=40, rv=0.0, vs=3, emit=None, ek=0.0, var2=None, stretch=None):
    key = (col, rough, metal, coat, bump, bs, rv, vs, emit, ek, var2, stretch)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(col)
    b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value, b.inputs["Coat Weight"].default_value = rough, metal, coat
    if emit:
        b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = lin(emit), ek
    tc = t.nodes.new("ShaderNodeTexCoord")
    mp = t.nodes.new("ShaderNodeMapping")
    if stretch:
        mp.inputs["Scale"].default_value = stretch
    t.links.new(tc.outputs["Object"], mp.inputs[0])

    def noise(scale):
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, 6
        t.links.new(mp.outputs[0], n.inputs["Vector"])
        return n.outputs[0]

    if bump:
        bp = t.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, .02
        t.links.new(noise(bs), bp.inputs["Height"])
        t.links.new(bp.outputs[0], b.inputs["Normal"])
    if rv:
        mr = t.nodes.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = .3, .7
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = max(.05, rough - rv), rough + rv
        t.links.new(noise(vs), mr.inputs["Value"])
        t.links.new(mr.outputs[0], b.inputs["Roughness"])
    if var2:
        mx = t.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs["A"].default_value, mx.inputs["B"].default_value = lin(col), lin(var2)
        t.links.new(noise(vs), mx.inputs["Factor"])
        t.links.new(mx.outputs["Result"], b.inputs["Base Color"])
    MATS[key] = m
    return m


def glow(col, k):
    key = ("glow", col, k)
    if key not in MATS:
        m = bpy.data.materials.new("g")
        m.use_nodes = True
        t = m.node_tree
        t.nodes.clear()
        e, o = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
        e.inputs[0].default_value, e.inputs[1].default_value = lin(col), k
        t.links.new(e.outputs[0], o.inputs[0])
        MATS[key] = m
    return MATS[key]


STEEL = lambda: mat("#aab6cc", .22, .95, coat=.4)
GUN = lambda: mat("#33291f", .38, .8)
GRAIN = (9, .55, 9)  # wood: noise drawn out along the plank
BRASS = lambda: mat("#d9a441", .24, .95, coat=.4)


def mesh(verts, faces, m, at=(0, 0, 0), rot=(0, 0, 0), parent=None, smooth=False, bevel=0.0):
    import bmesh
    me = bpy.data.meshes.new("x")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new("x", me)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = at, rot, parent
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 3, "ANGLE"
    if smooth:
        o.modifiers.new("e", "EDGE_SPLIT").split_angle = .7
    return o


def empty(at=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new("e", None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = at, rot, parent
    return o


def box(x, y, z, m, at=(0, 0, 0), rot=(0, 0, 0), parent=None, bevel=.02):
    v = [(a * x / 2, b * y / 2, c * z / 2) for c in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    return mesh(v, f, m, at, rot, parent, bevel=bevel)


def lathe(prof, m, n=48, **k):
    v = [(r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), z) for r, z in prof for i in range(n)]
    f = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(prof) - 1) for i in range(n)]
    f += [list(range(n)), [(len(prof) - 1) * n + i for i in range(n)]]
    return mesh(v, f, m, smooth=True, **k)


cyl = lambda r, h, m, n=32, **k: lathe([(r, -h / 2), (r, h / 2)], m, n, **k)


def torus(R, r, m, n=56, q=12, **k):
    v = [((R + r * math.cos(TAU * j / q)) * math.cos(TAU * i / n), (R + r * math.cos(TAU * j / q)) * math.sin(TAU * i / n), r * math.sin(TAU * j / q)) for i in range(n) for j in range(q)]
    f = [[i * q + j, ((i + 1) % n) * q + j, ((i + 1) % n) * q + (j + 1) % q, i * q + (j + 1) % q] for i in range(n) for j in range(q)]
    return mesh(v, f, m, smooth=True, **k)


def ball(r, m, sc=(1, 1, 1), **k):
    n, u = 24, 48
    v = [(r * sc[0] * math.sin(math.pi * j / n) * math.cos(TAU * i / u), r * sc[1] * math.sin(math.pi * j / n) * math.sin(TAU * i / u), r * sc[2] * math.cos(math.pi * j / n)) for j in range(n + 1) for i in range(u)]
    f = [[j * u + i, j * u + (i + 1) % u, (j + 1) * u + (i + 1) % u, (j + 1) * u + i] for j in range(n) for i in range(u)]
    o = mesh(v, f, m, smooth=True, **k)
    return o


def tube(pts, r, m, q=8, **k):
    pts = [Vector(p) for p in pts]
    v = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = d.orthogonal().normalized() if i == 0 else (a - d * a.dot(d)).normalized()
        b = d.cross(a)
        v += [p + (a * math.cos(TAU * j / q) + b * math.sin(TAU * j / q)) * r for j in range(q)]
    f = [[i * q + j, i * q + (j + 1) % q, (i + 1) * q + (j + 1) % q, (i + 1) * q + j] for i in range(len(pts) - 1) for j in range(q)]
    return mesh(v, f, m, smooth=True, **k)


def plate(pts, h, m, **k):
    n = len(pts)
    return mesh([(x, y, 0) for x, y in pts] + [(x, y, h) for x, y in pts], [list(range(n)), list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], m, **k)


def hold(objs):
    """These only cut what is behind them."""
    for o in objs:
        o.is_holdout = True


# ------------------------------------------------------------------ the parts

def body():
    iron = mat("#4a4a52", .26, .85, coat=.6, bump=.25, bs=60, rv=.12, vs=5)
    out = [cyl(.36, .06, GUN(), 48), ball(.315, iron, at=(0, 0, .30)), torus(.317, .022, STEEL(), at=(0, 0, .30)), cyl(.10, .06, BRASS(), 24, at=(0, 0, .56 + .03))]
    out.append(tube([(0, 0, .60), (.02, .02, .68), (.07, .03, .73), (.12, 0, .76)], .022, mat("#cbb58a", .9)))
    out.append(ball(.026, glow(GOLD, 9), at=(.125, 0, .765)))
    return out


def nozzle(k, hot=False):
    """A brass throat on the side the blast comes out of, its rim lit, with an arrow over it for reading from above."""
    q = empty((0, 0, .27), (0, 0, [math.pi / 2, 0, -math.pi / 2, math.pi][k]))
    side = dict(rot=(0, math.pi / 2, 0), parent=q)
    c = "#ffa63a"
    lathe([(.17, .22), (.115, .29), (.11, .32), (.205, .47), (.180, .47), (.09, .32), (.001, .31)], BRASS(), 32, **side)
    torus(.192, .022, glow(c, 3 if hot else 1.9), 36, 8, at=(.472, 0, 0), **side)
    cyl(.085, .01, glow(c, 3 if hot else 1.6), 20, at=(.33, 0, 0), **side)
    plate([(.36, .13), (.47, 0), (.36, -.13), (.27, -.13), (.38, 0), (.27, .13)], .012, glow("#ffc45a", 2), at=(0, 0, .215), parent=q)


def turntable():
    torus(.44, .026, glow(GOLD, 5), at=(0, 0, .05))
    for i in range(12):
        a = TAU * i / 12
        box(.09, .035, .06, BRASS(), at=(math.cos(a) * .44, math.sin(a) * .44, .07), rot=(0, 0, a), bevel=.01)


def coil():
    n = 90
    tube([(math.cos(t) * (.31 + .004 * t), math.sin(t) * (.31 + .004 * t), .34 + .017 * t) for t in (TAU * 2.3 * i / n for i in range(n + 1))], .022, glow(VIOLET, 4.5))


def scorch(seed):
    r = random.Random(seed)
    cyl(.36, .03, GUN(), 40)
    n = 40
    edge = [(math.cos(TAU * i / n) * d, math.sin(TAU * i / n) * d) for i in range(n) for d in [.36 + r.uniform(-.06, .10)]]
    plate(edge, .008, mat("#050406", .95, bump=1, bs=20), at=(0, 0, .03))
    for _ in range(7):
        a, d = r.uniform(0, TAU), r.uniform(.04, .32)
        ball(r.uniform(.008, .020), glow(ORANGE, 2.4), at=(math.cos(a) * d, math.sin(a) * d, .045))
    for _ in range(4):
        a = r.uniform(0, TAU)
        tube([(math.cos(a) * d + r.gauss(0, .02), math.sin(a) * d + r.gauss(0, .02), .046) for d in (.03 + .06 * i for i in range(6))], .006, glow("#ff5a14", 1.8), 6)


def dull():
    """The lamps light the wood, and are not seen in its polish."""
    for o in bpy.context.scene.collection.objects:
        if o.type == "LIGHT":
            o.visible_glossy = False


def deck():
    """The bench: charred planks running away from the player, embers alight in the seams between them."""
    r = random.Random(11)
    woods = [mat(a, .55, bump=.9, bs=5, vs=2.4, rv=.12, var2=b, stretch=GRAIN) for a, b in (("#4a2a18", "#160b06"), ("#38200f", "#120905"), ("#563219", "#20110a"), ("#2c190d", "#0e0704"))]
    dull()
    for i in range(-5, 6):
        y = -12 + r.uniform(0, 3)
        while y < 12:
            long = r.uniform(3.4, 6.5)
            box(1.36, long - .07, .2, r.choice(woods), at=(i * 1.42, y + long / 2, -.46 + r.uniform(-.03, .03)), rot=(0, r.gauss(0, .008), 0), bevel=.05)
            for q in (.22, long - .22):
                for a in (-.42, .42):
                    cyl(.05, .04, mat("#6b5a48", .5, .9), 12, at=(i * 1.42 + a, y + q, -.355))
            y += long
    # The bed under the planks: dark, with the fire only here and there.
    m = bpy.data.materials.new("bed")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o, n, rp, tc = (t.nodes.new(k) for k in ("ShaderNodeEmission", "ShaderNodeOutputMaterial", "ShaderNodeTexNoise", "ShaderNodeValToRGB", "ShaderNodeTexCoord"))
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = .55, 4
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .50, .72
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = lin("#0c0200"), lin("#ff4a08")
    e.inputs[1].default_value = 2.6
    t.links.new(tc.outputs["Object"], n.inputs["Vector"])
    t.links.new(n.outputs[0], rp.inputs[0])
    t.links.new(rp.outputs[0], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    box(60, 60, .1, m, at=(0, 0, -.62), bevel=0)


def board(w, h):
    """A tray of inlaid squares, two woods by turns, in a dark frame with an ember let into its edge."""
    tiles = [mat(a, .42, coat=.45, bump=.5, bs=6, vs=2.2, rv=.1, var2=b, stretch=(.55, 9, 9)) for a, b in (("#6b3f22", "#38200f"), ("#4e2c17", "#28150a"))]
    dull()
    line = glow("#1a0802", 1)
    box(w + .40, h + .40, .24, mat("#3a1d0e", .35, coat=.7, bump=.4, bs=6, var2="#1a0b05", stretch=GRAIN), at=(0, 0, -.16), bevel=.07)
    for i in range(w):
        for j in range(h):
            box(.96, .96, .10, tiles[(i + j) % 2], at=(i - (w - 1) / 2, j - (h - 1) / 2, -.055), bevel=.03)
    for x in range(w + 1):
        box(.018, h, .02, line, at=(x - w / 2, 0, -.045), bevel=0)
    for y in range(h + 1):
        box(w, .018, .02, line, at=(0, y - h / 2, -.045), bevel=0)
    for s in (-1, 1):
        box(.05, h + .30, .06, glow("#ff6a10", 1.35), at=(s * (w / 2 + .13), 0, -.02), bevel=.01)
        box(w + .30, .05, .06, glow("#ff6a10", 1.35), at=(0, s * (h / 2 + .13), -.02), bevel=.01)
        for t in (-1, 1):
            cyl(.08, .08, mat("#e0a94a", .4), 6, at=(s * (w / 2 + .13), t * (h / 2 + .13), -.0))


def matchstick(lit=True):
    """The match lying flat to the picture, its head up: the wood is cut to length as it burns."""
    wood = mat("#e0b87a", .75, bump=.5, bs=30, vs=6, var2="#b98647", stretch=(8, 8, .7))
    q = empty((0, 0, 0), (-EL, 0, 0))
    r, l, ch = .085, 3.3, .42
    top = 1.7
    box(r * 2, r * 2, l - ch, wood, at=(0, 0, top - (l + ch) / 2), parent=q, bevel=.015)
    box(r * 1.8, r * 1.8, ch, mat("#0b0808", .95, bump=1.5, bs=24), at=(0, 0, top - ch / 2), rot=(0, 0, .06), parent=q)
    if lit:
        torus(r * 1.02, .02, glow("#ff5a14", 2), 20, 6, at=(0, 0, top - ch), parent=q)
    ball(1, mat("#1a0a08", .9, bump=2, bs=20, emit="#ff4a10", ek=.8 if lit else 0), (r * 1.5, r * 1.5, r * 2.0), at=(0, 0, top + .02), parent=q)


def matchbox():
    """The performance box: the box the matches came out of, front on. 4.0 by 5.8 units, 195 px a unit."""
    s = bpy.context.scene
    c = s.camera
    c.location, c.rotation_euler = (0, 0, 20), (0, 0, 0)
    c.data.type, c.data.ortho_scale = "ORTHO", 4.0
    for o in list(s.collection.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o)
    for loc, look, k, col, size in (((-2.5, 4.5, 6), (0, 0, 0), 330, "#fff0dc", 2.6), ((3, -4, 5), (0, -.5, 0), 150, "#ffd79a", 2.4), ((0, 5, 1.6), (0, 1, .1), 70, "#ffffff", 2)):
        d = bpy.data.lights.new("a", "AREA")
        d.energy, d.color, d.size = k, lin(col)[:3], size
        o = bpy.data.objects.new("a", d)
        o.location = loc
        o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        o.visible_glossy = k != 150
        s.collection.objects.link(o)
    box(3.30, 1.5, .5, mat("#c9a877", .8, bump=.3, bs=40), at=(0, 2.02, -.30), bevel=.04)
    box(3.10, 1.4, .4, mat("#140904", .8), at=(0, 2.02, -.16), bevel=.03)
    r = random.Random(4)
    wood = mat("#e0b87a", .75, bump=.4, bs=30, vs=6, var2="#b98647")
    for i in range(11):
        x, y, used = -1.36 + i * .272, 2.45 + r.uniform(-.05, .05), i > 5
        box(.11, 1.5, .11, wood, at=(x, y - .75, .06), rot=(0, 0, r.gauss(0, .02)), bevel=.01)
        ball(1, mat("#17100e", .95, bump=2, bs=22) if used else mat("#d8283a", .55, bump=.6, bs=40, emit="#ff3a20", ek=.15), (.095, .14, .095), at=(x, y + .03, .07))
    box(3.56, 4.60, .52, mat("#5a2a12", .45, coat=.6, bump=.5, bs=6, vs=2.2, var2="#2a1007", stretch=GRAIN), at=(0, -.42, 0), bevel=.05)
    for x, y, a, b in ((-1.66, -.42, .028, 4.36), (1.66, -.42, .028, 4.36), (0, -2.60, 3.35, .028), (0, 1.76, 3.35, .028)):
        box(a, b, .03, BRASS(), at=(x, y, .262), bevel=.005)
    box(3.30, .20, .02, mat("#6b2f24", .95, bump=2.5, bs=90, vs=30, var2="#2a100c"), at=(0, 1.60, .262), bevel=.004)
    for x in (-1.2, -.4, .5):
        for _ in range(8):
            a, d = r.uniform(0, TAU), r.uniform(.02, .16)
            box(.03, .008, .006, glow(ORANGE, 8), at=(x + math.cos(a) * d, 1.60 + math.sin(a) * d * .5, .30), rot=(0, 0, a), bevel=0)
    for i in range(3):
        y = -.42 - i * .60
        box(3.15, .55, .06, STEEL(), at=(0, y, .31), bevel=.05)
        box(3.09, .49, .06, glow(ORANGE, 2.4), at=(0, y, .315), bevel=.05)
        box(3.06, .46, .07, mat("#120804", .12, coat=1), at=(0, y, .32), bevel=.05)


PART, SPAN = 300, 1.5  # a part's picture: 300 px for 1.5 m


def part(fn, cut=None):
    def go():
        reset(PART, PART, SPAN)
        if cut:
            hold(cut())
        fn()
    return go


SHOTS = {
    "deck": lambda: (reset(1170, 1500, 13, 48, False), deck()),
    **{f"board-{w}x{h}": (lambda w=w, h=h: (reset(780, 1080, max(w + .62, (h + .5) * .78), 64), board(w, h))) for w, h in ((4, 4), (5, 5), (5, 6), (5, 7))},
    "body": part(body),
    **{f"arm-{k}": part(lambda k=k: nozzle(k), body) for k in range(4)},
    "loose": part(turntable, body),
    "slow": part(coil, lambda: body()[:1]),
    **{f"scorch-{i}": part(lambda i=i: scorch(i + 3)) for i in range(4)},
    "match": lambda: (reset(160, 1000, .62), matchstick()),
    "box": lambda: (reset(780, 1131, 4.0), matchbox()),
    "match-out": lambda: (reset(160, 1000, .62), matchstick(False)),
}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or SHOTS:
        SHOTS[name]()
        bpy.context.scene.render.filepath = os.path.join(out, name + ".png")
        bpy.context.scene.render.threads_mode, bpy.context.scene.render.threads = "FIXED", int(os.environ.get("THREADS", "4"))
        bpy.ops.render.render(write_still=True)
