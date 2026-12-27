"""Tight Fit's art: three arches of a jade crystal cave, the cave behind them and the carved jade wall, rendered in Blender.

    python scripts/tightfit-art/render.py <raw folder> [name ...]     (needs the bpy module; Blender 5)
    bun scripts/new-games-art.ts                                       (packs the raw pictures into public/tightfit)

The modelling and the lamps are the signed mockup's (PR 986, stage-2/source/scenes/tightfit.py and lib.py): 1 unit is 10 px of
the 390 by 792 play area, the camera straight on 60 units off with its vanishing point at (195, 235). Everything that moves is
flat to the screen, so the game slides an arch or a wall by scaling its picture about that point.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

W, H = 390, 792
P = lambda x, y, z=0: Vector(((x - W / 2) / 10, (H / 2 - y) / 10, z))
Q = P(195, 560)


def hexc(h):
    h = h.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def reset(w, h, spp, clear=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising = spp, True
    s.cycles.max_bounces, s.cycles.caustics_reflective, s.cycles.caustics_refractive = 6, False, False
    s.render.resolution_x, s.render.resolution_y, s.render.film_transparent = w, h, clear
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    wd = bpy.data.worlds.new("w")
    s.world = wd
    wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.015, .07, .065, 1), 1
    MATS.clear()


def cam(ortho, at):
    c = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    c.type, c.ortho_scale, c.clip_end, o.location = "ORTHO", ortho, 2000, (*at, 100)


def area(loc, look, size, power, col, glossy=False):
    d = bpy.data.lights.new("a", "AREA")
    d.energy, d.color, d.size = power, col, size
    o = bpy.data.objects.new("a", d)
    o.visible_glossy = glossy
    o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


MATS = {}


def mat(col, metal=1.0, rough=.3, emit=None, ek=0.0, coat=0.0, bump=0.0, scale=8.0, wear=0.0):
    key = (col, metal, rough, emit, ek, coat, bump, scale, wear)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*hexc(col), 1)
    b.inputs["Metallic"].default_value, b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value = metal, rough, coat
    if emit:
        b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = (*hexc(emit), 1), ek
    if bump or wear:
        tc, n = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, 6
        t.links.new(tc.outputs["Object"], n.inputs["Vector"])
        if bump:
            bp = t.nodes.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            t.links.new(n.outputs[0], bp.inputs["Height"])
            t.links.new(bp.outputs[0], b.inputs["Normal"])
        if wear:
            mr = t.nodes.new("ShaderNodeMapRange")
            mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = .35, .65
            mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = max(.05, rough - wear), min(1, rough + wear)
            t.links.new(n.outputs[0], mr.inputs["Value"])
            t.links.new(mr.outputs[0], b.inputs["Roughness"])
    MATS[key] = m
    return m


def solid(v, f, m, at, rot=(0, 0, 0), bevel=0.0, smooth=False):
    import bmesh
    me = bpy.data.meshes.new("x")
    me.from_pydata(v, [], f)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new("x", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = bevel, 2, "ANGLE", .5
    return o


def box(c, s, m, bevel=.05, rot=(0, 0, 0)):
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2
    v = [(a * x, b * y, d * z) for d in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return solid(v, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], m, c, rot, bevel)


def bolt(x, y, z, r, h, m):
    v = [(r * math.cos(math.pi * k / 3), r * math.sin(math.pi * k / 3), q) for q in (0, h) for k in range(6)]
    solid(v, [[5, 4, 3, 2, 1, 0], [6, 7, 8, 9, 10, 11]] + [[k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k] for k in range(6)], m, (x, y, z), bevel=.06)


Y0, Y1 = Q.y - 14.2, Q.y + 33.2
JADES = (("#1fd6b0", "#0b8f8a"), ("#35e6c8", "#0f9aa6"), ("#5af0b4", "#129a6a"))


def lights(k=1.0):
    area((0, Q.y + 40, 24), (0, Q.y, 0), 30, 9000 * k, (.86, 1, .93))
    area((-20, Q.y - 6, 26), (0, Q.y, -10), 14, 5200 * k, (.25, 1, .85))
    area((20, Q.y + 6, 10), (0, Q.y, -20), 14, 4600 * k, (.3, .9, 1))


def rock(seed=0):
    """Wet cave rock: near black green, its high places catching the light."""
    return mat("#26695f", .05, .5, coat=.12, bump=.9, scale=1.1, wear=.14)


def gem(i):
    """A cut crystal, lit from within: deep where it grows from the rock, near white at its point."""
    key = ("gem", i)
    if key in MATS:
        return MATS[key]
    lit, deep = JADES[i % 3]
    m = bpy.data.materials.new("gem")
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*hexc(deep), 1)
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Metallic"].default_value = .12, .8, .5
    tc, sp, rp, n, ad = (t.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeValToRGB", "ShaderNodeTexNoise", "ShaderNodeMath"))
    n.inputs["Scale"].default_value, n.inputs["Distortion"].default_value = .9, 2
    ad.operation = "MULTIPLY_ADD"
    ad.inputs[1].default_value = .7
    e = rp.color_ramp.elements
    e[0].position, e[1].position = .28, 1.0
    e[0].color, e[1].color = (*[v * .05 for v in hexc(deep)], 1), (*hexc("#d6fff2"), 1)
    e.new(.62).color = (*[v * .45 for v in hexc(lit)], 1)
    e.new(.84).color = (*hexc(lit), 1)
    t.links.new(tc.outputs["Generated"], sp.inputs[0])
    t.links.new(tc.outputs["Object"], n.inputs["Vector"])
    t.links.new(sp.outputs["Z"], ad.inputs[0])
    t.links.new(n.outputs[0], ad.inputs[2])
    mu = t.nodes.new("ShaderNodeMath")
    mu.operation = "MULTIPLY"
    mu.inputs[1].default_value = .72
    t.links.new(ad.outputs[0], mu.inputs[0])
    t.links.new(mu.outputs[0], rp.inputs[0])
    t.links.new(rp.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = .85
    MATS[key] = m
    return m


def shard(at, tip, r, m, sides=6, seed=0):
    """A six sided crystal growing from `at` to `tip`, `r` thick, with a cut point."""
    rnd = random.Random(seed)
    d = Vector(tip) - Vector(at)
    n = d.length
    rot = d.to_track_quat("Z", "Y").to_euler()
    ring = lambda z, q: [(q * math.cos(math.tau * k / sides + .3), q * math.sin(math.tau * k / sides + .3), z) for k in range(sides)]
    v = ring(-r, r * .8) + ring(n * .72, r) + [(rnd.uniform(-.25, .25) * r, rnd.uniform(-.25, .25) * r, n)]
    f = [[k, (k + 1) % sides, sides + (k + 1) % sides, sides + k] for k in range(sides)] + [[sides + k, sides + (k + 1) % sides, 2 * sides] for k in range(sides)] + [list(range(sides))]
    solid(v, f, m, at, rot, bevel=r * .07)


def boulder(at, r, m, seed):
    """A lump of rock: a ball knocked about, its faces left flat."""
    rnd = random.Random(seed)
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    v = [tuple(q.co * (1 + rnd.uniform(-.22, .22))) for q in bm.verts]
    f = [[w.index for w in q.verts] for q in bm.faces]
    bm.free()
    o = solid(v, f, m, at, (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)))
    o.scale = (r * rnd.uniform(.8, 1.25), r * rnd.uniform(.8, 1.25), r * .8)
    return o


# The arch: 64 units wide and 84 tall, its foot a little under the floor; inside it the way is clear for the wall (46 wide).
AW, AH = 64, 84
A0 = Q.y - 18


def arch(seed):
    def go():
        reset(896, 1176, 40)
        cam(84, (0, A0 + AH / 2))
        lights()
        r = random.Random(seed)
        m = rock()
        inner = lambda y: 25.2 if y < Q.y + 26 else 25.2 * math.sqrt(max(0, 1 - ((y - Q.y - 26) / 34) ** 2))
        # Down either side, over the top, and a low sill across the floor.
        n = 30
        for k in range(n):
            for a in (-1, 1):
                y = A0 + 2 + k * (Q.y + 26 - A0) / n * 1.05
                boulder((a * (inner(y) + 4.6 + r.uniform(-.6, 1.2)), y, r.uniform(-2, 1)), r.uniform(3.2, 5), m, r.random())
        for k in range(34):
            t = math.pi * (k + .5) / 34
            R = 1 + 5.4 / 34
            boulder((math.cos(t) * 25.2 * 1.19, Q.y + 26 + math.sin(t) * 34 * R, r.uniform(-2, 1)), r.uniform(3.4, 5.4), m, r.random())
        for k in range(26):
            boulder((-28 + k * 2.25, A0 + 2.4 + r.uniform(-.5, .3), r.uniform(-1, 1)), r.uniform(1.6, 2.4), m, r.random())
        # Crystals: thick at the feet, some out of the sides, some hanging.
        def bunch(x, y, aim, count, long, wide):
            for _ in range(count):
                b = aim + r.gauss(0, .42)
                q = long * r.uniform(.45, 1)
                shard((x + r.uniform(-1.4, 1.4), y + r.uniform(-1.2, 1.2), 2), (x + math.cos(b) * q, y + math.sin(b) * q, 2 + r.uniform(1, 4)), wide * r.uniform(.5, 1), gem(r.randrange(3)), seed=r.random())
        for a in (-1, 1):
            bunch(a * 28.0, A0 + 5, math.pi / 2 + a * -.05, 11, 17, 2.1)
            for y in (Q.y + 3 + r.uniform(-3, 3), Q.y + 18 + r.uniform(-4, 4)):
                bunch(a * 29.5, y, math.pi / 2 + a * r.uniform(.5, 1.0), 5, 8.5, 1.35)
        for t in (r.uniform(.55, .9), r.uniform(1.3, 1.8), r.uniform(2.2, 2.6)):
            bunch(math.cos(t) * 27, Q.y + 26 + math.sin(t) * 36, -math.pi / 2, 4, 10, 1.25)
    return go


def cave():
    """Behind the arches: the cave running on to the light, soft, so what moves in front of it carries the speed."""
    reset(780, 1584, 40, False)
    bg = bpy.context.scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (.004, .02, .02, 1)
    c = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    # Straight on, the vanishing point 235 down a picture 792 tall.
    c.type, c.sensor_fit, c.angle, c.clip_end = "PERSP", "HORIZONTAL", 2 * math.atan(19.5 / 60), 2000
    c.shift_y = -(792 / 2 - 235) / 390
    o.location = (0, 0, 60)
    drop = 32.5
    r = random.Random(5)
    m = rock()
    # The rock is one tube of rings, each corner knocked in or out, its faces left flat.
    N, zs = 44, [30 - 5.5 * k for k in range(68)]
    ring = []
    for z in zs:
        for k in range(N):
            t = math.tau * k / N
            q = 1 + r.uniform(-.13, .10) + .10 * math.sin(t * 3 + z * .06) + .07 * math.sin(t * 5 - z * .11)
            ring.append((math.cos(t) * 36 * q, max(math.sin(t) * 44 * q - 6, -drop - 22 + r.uniform(0, 2)), z + r.uniform(-1.8, 1.8)))
    f = []
    for j in range(len(zs) - 1):
        for k in range(N):
            p, q, u, w = j * N + k, j * N + (k + 1) % N, (j + 1) * N + (k + 1) % N, (j + 1) * N + k
            f += [[p, q, u], [p, u, w]] if (j + k) % 2 else [[p, q, w], [q, u, w]]
    solid(ring, f, m, (0, 0, 0))
    for z in range(10, -330, -11):
        for _ in range(4):
            t = r.choice((r.uniform(-.75, 1.15), r.uniform(1.99, 3.89)))
            x, y, aim = math.cos(t) * 35, max(math.sin(t) * 43 - 6, -drop - 17), t + math.pi
            for _ in range(4):
                b, q = aim + r.gauss(0, .5), r.uniform(4, 11)
                shard((x, y, z), (x + math.cos(b) * q, y + math.sin(b) * q + 2, z + r.uniform(-2, 5)), r.uniform(.8, 1.6), gem(r.randrange(3)), seed=r.random())
        if z % 3 == 1:
            d = bpy.data.lights.new("p", "POINT")
            d.energy, d.color, d.shadow_soft_size = 30000, r.choice(((.2, 1, .75), (.2, .9, 1))), 4
            p = bpy.data.objects.new("p", d)
            p.location = (r.choice((-1, 1)) * 18, r.uniform(-28, 14), z)
            bpy.context.collection.objects.link(p)
    # The pool along the floor, and the daylight at the end.
    box((0, -drop - 17, -150), (84, .4, 420), mat("#0c6a66", .1, .06, coat=1, bump=.12, scale=.35), 0)
    e = bpy.data.materials.new("end")
    e.use_nodes = True
    t = e.node_tree
    t.nodes.clear()
    em, ou = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    em.inputs[0].default_value, em.inputs[1].default_value = (*hexc("#c8fff0"), 1), 9
    t.links.new(em.outputs[0], ou.inputs[0])
    solid([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [[0, 1, 2, 3]], e, (0, 0, -335))


def nephrite(lit="#1f7a66", deep="#0a3a36", scale=.16):
    """Polished jade: cloudy, with a few pale veins deep in it (faint, so the hole's lit edge is the brightest line on a wall)."""
    key = ("jade", lit, deep, scale)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new("jade")
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Metallic"].default_value = .28, .9, .05
    tc, geo, n, w, r1, r2, mx = (t.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeNewGeometry", "ShaderNodeTexNoise", "ShaderNodeTexNoise", "ShaderNodeValToRGB", "ShaderNodeValToRGB", "ShaderNodeMix"))
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Distortion"].default_value = scale, 8, 1.2
    w.inputs["Scale"].default_value, w.inputs["Detail"].default_value, w.inputs["Distortion"].default_value = scale * .4, 3, 1.6
    r1.color_ramp.elements[0].position, r1.color_ramp.elements[1].position = .32, .68
    r1.color_ramp.elements[0].color, r1.color_ramp.elements[1].color = (*hexc(deep), 1), (*hexc(lit), 1)
    r2.color_ramp.elements[0].position, r2.color_ramp.elements[1].position = .485, .515
    r2.color_ramp.elements[0].color = r2.color_ramp.elements[1].color = (0, 0, 0, 1)
    r2.color_ramp.elements.new(.5).color = (1, 1, 1, 1)
    mx.data_type = "RGBA"
    for q in (n, w):
        t.links.new(geo.outputs["Position"], q.inputs["Vector"])
    t.links.new(n.outputs[0], r1.inputs[0])
    t.links.new(w.outputs[0], r2.inputs[0])
    t.links.new(r2.outputs[0], mx.inputs["Factor"])
    t.links.new(r1.outputs[0], mx.inputs["A"])
    mx.inputs["B"].default_value = (*hexc("#3f9a82"), 1)
    t.links.new(mx.outputs["Result"], b.inputs["Base Color"])
    MATS[key] = m
    return m


def wall():
    """The whole wall, straight on, before the game cuts its hole: 46 by 47 units, 18 px a unit. Carved jade in a raised frame."""
    reset(828, 846, 64)
    y0, y1 = Q.y - 14, Q.y + 33
    cam(47, (0, (y0 + y1) / 2))
    lights(.8)
    st, rim, dk, gold = nephrite(), nephrite("#2f9c80", "#135a4e", .22), mat("#06211f", .1, .5), mat("#d9a844", .1, .4, emit="#c98a28", ek=.25)
    box((0, (y0 + y1) / 2, -1.6), (46, 47, 2.6), st, .2)
    cy = (y0 + y1) / 2
    for a in (-1, 1):
        box((a * 21.6, cy, .1), (2.8, 47, 1.3), rim, .35)
        box((0, cy + a * 22.1, .1), (46, 2.8, 1.3), rim, .35)
        box((a * 19.6, cy, -.25), (.34, 41, .3), gold, .08)
        box((0, cy + a * 20.1, -.25), (39.4, .34, .3), gold, .08)
        for b in (-1, 1):
            # Corner bosses, and the stepped key pattern carved inside each corner.
            bolt(a * 21.6, cy + b * 22.1, .6, 1.5, .8, gold)
            shard((a * 21.6, cy + b * 22.1, 1), (a * 21.6, cy + b * 22.1, 2.6), .8, gem(1))
            for k, (u, w) in enumerate(((5.2, .5), (3.4, .5), (1.6, .5))):
                box((a * (17.6 - k * 1.3 + 0), cy + b * (18.2 - u / 2 - k * .2), -.32), (w, u, .25), dk, .06)
                box((a * (17.6 - k * 1.3 - .8), cy + b * (18.2 - k * .2), -.32), (1.8, w, .25), dk, .06)


def card():
    """The performance box: a piece of the wall with its own stepped outline, lit all round. 39 by 57 units, 20 px a unit."""
    reset(780, 1140, 48)
    cam(57, (0, 0))
    area((-14, 26, 34), (0, 0, 0), 18, 8000, (.95, 1, .92))
    area((18, -20, 30), (0, 0, 0), 18, 5000, (.4, 1, .95))
    st, lit, deep = nephrite(), mat("#000000", 0, .4, "#c9ffe9", 7), mat("#04211f", .1, .8)
    u = 6.0
    cells = {(a, b) for a in range(6) for b in range(9) if not ((b in (0, 1) and a in (0, 5)) or (b == 8 and a in (0, 1, 4, 5)) or (b == 0 and a in (1, 4)))}
    for a, b in cells:
        x, y = (a - 2.5) * u, (4 - b) * u
        box((x, y, -.6), (u + .02, u + .02, 3), st, 0)
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            if (a + dx, b + dy) not in cells:
                box((x + dx * u / 2, y - dy * u / 2, 1.0), (.5 if dx else u + .5, .5 if dy else u + .5, .9), lit, .1)
    box((0, -3, 1.1), (31.5, 33.5, .6), deep, 1.2)


SHOTS = {"arch-0": arch(3), "arch-1": arch(8), "arch-2": arch(21), "cave": cave, "wall": wall, "box": card}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or SHOTS:
        SHOTS[name]()
        s = bpy.context.scene
        s.render.filepath = os.path.join(out, name + ".png")
        s.render.threads_mode, s.render.threads = "FIXED", int(os.environ.get("THREADS", "4"))
        bpy.ops.render.render(write_still=True)
