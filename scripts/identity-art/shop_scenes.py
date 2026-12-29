"""
The shop art build's card arts, part two (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): Dots, Charge, Surge,
Emerald, Frost, Static, Neon Pulse and the new Event horizon. Same rules as shop_arts.py, which lists them: a modelled,
lit place seen through a lens, its subject on the card's right, `layer` naming the light that is on (None: all out).
"""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

import shop_kit as K
import shop_shine as shine
import studio
from shop_kit import _calm, halo_wall, ridged, area, ball, bolt_outline, box, bsdf, bump, cam, cyl, grid_mesh, hexc, lamp, lathe, link, lobes, mth, noise, off, point, pos_sep, prism, put, ramp, spot, voronoi, wire


def swarm(centres, radii, mat, sub=1, name="swarm", stretch=None):
    """Thousands of little round things in one mesh (spray, sparks, snow)."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1.0)
    ob = bpy.context.object
    v = np.array([p.co[:] for p in ob.data.vertices])
    f = np.array([p.vertices[:] for p in ob.data.polygons])
    bpy.data.objects.remove(ob)
    c, r = np.asarray(centres, float), np.asarray(radii, float).reshape(-1, 1, 1)
    vv = (c[:, None] + v[None] * r * (np.asarray(stretch) if stretch is not None else 1.0)).reshape(-1, 3)
    ff = (f[None] + (np.arange(len(c)) * len(v))[:, None, None]).reshape(-1, 3)
    return K.meshw(name, vv, ff.tolist(), mat, smooth=True)


def paint(ob, name, values):
    """A number on every vertex, for the material to read (attr)."""
    a = ob.data.attributes.new(name, "FLOAT", "POINT")
    a.data.foreach_set("value", np.asarray(values, np.float32).ravel())


def attr(nt, name):
    n = nt.nodes.new("ShaderNodeAttribute")
    n.attribute_name = name
    return n.outputs["Fac"]


def sky(y, stops, scale=0.16, cut=0.44, gain=4.0, k=0.5, x0=-8.0, x1=3.0, dist=1.2, seed=0.0):
    """A wall of cloud far behind: soft noise in colour, fading to nothing by x0 (the name's side)."""
    m = bpy.data.materials.new("sky")
    m.use_nodes = True
    nt = m.node_tree
    e = nt.nodes.new("ShaderNodeEmission")
    pos, sep = pos_sep(nt)
    off_ = nt.nodes.new("ShaderNodeVectorMath")
    off_.operation = "ADD"
    off_.inputs[1].default_value = (seed, seed * 0.7, 0)
    nt.links.new(pos, off_.inputs[0])
    n1 = noise(nt, off_.outputs[0], scale, 9.0, 0.6, dist)
    right = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "DIVIDE", mth(nt, "SUBTRACT", sep.outputs[0], x0), x1 - x0), 0.0), 1.0)
    q = mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", n1, cut), gain), 0.0), right)
    nt.links.new(ramp(nt, stops, q), e.inputs["Color"])
    e.inputs["Strength"].default_value = k
    nt.links.new(e.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    bpy.ops.mesh.primitive_plane_add(size=90, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(m)


def pool(z, colour="#02030A", rough=0.06, wave=0.0, scale=3.0, size=80.0):
    """Still black water, or polished stone: it gives back whatever stands on it."""
    m, nt, p = bsdf("pool", colour, rough=rough, spec=0.9, coat=1.0, coat_rough=rough)
    if wave:
        bump(nt, p, noise(nt, pos_sep(nt)[0], scale, 3.0), wave, 0.05)
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z))
    bpy.context.object.data.materials.append(m)
    return m


# ================================================================================================= Dots


def dots(layer=None):
    """Dots (starter): every dot is a polished glass bead, threaded on two strings that wind round each other, magenta
    and blue, with small beads for rungs, over a black mirror that draws their light down in streaks. It comes in from
    the far dark on the left and passes close by on the right. Layers: "all" (every bead, low), then "a", "b", "c":
    bright beads travelling along the strings."""
    lobes("#010106", [((0.25, -0.55, 0.8), 60.0, "#FFFFFF", 26.0), ((-0.7, -0.4, 0.5), 40, "#FFB8E8", 9.0), ((0.9, 0.1, 0.3), 24, "#7CC8FF", 4.0), ((0.2, 0.2, -1.0), 6, "#1C0C50", 1.0), ((0.4, 1.0, 0.1), 10, "#1C1460", 0.7)])
    cam((0.0, -9.8, 1.35), (2.9, 0, -0.22), lens=41, at=(232, 53))
    pool(-1.42, "#04041A", 0.12, 0.30, 4.0)
    ax = Vector((1.0, -0.30, 0.05)).normalized()
    side = ax.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(ax)
    R = 1.08
    at = lambda s, a: Vector((3.0, 0, 0)) + ax * s + side * (R * math.cos(a)) + up * (R * math.sin(a))
    cols = (("#FF10B0", "#E010A0"), ("#0C90FF", "#0C64E0"))
    mats = {}

    def mat(which, k):
        key = (which, k)
        if key not in mats:
            # Coloured glass, deep in the middle and gathering light at its edge; lit, it glows from inside.
            m, nt, p = bsdf(f"bead{key}", cols[which][1], 0.35, 0.10, coat=1.0, coat_rough=0.02, spec=1.0, emit=cols[which][0], emit_k=1.0)
            lw = nt.nodes.new("ShaderNodeLayerWeight")
            lw.inputs[0].default_value = 0.45
            nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MULTIPLY_ADD", mth(nt, "POWER", lw.outputs["Facing"], 1.6), 1.7, 0.10), k), p.inputs["Emission Strength"])
            mats[key] = m
        return mats[key]

    beads = {}
    step, r = 0.172, 0.128
    n = 94
    for i in range(n):
        s = -11.4 + i * step
        a = s * 1.05 + 0.35
        fade = min(1.0, max(0.0, (s + 4.6) / 3.6))
        for w in (0, 1):
            k = 0.0
            if layer == "all":
                k = round(1.0 * fade * fade, 2)
            elif layer and (i // 2) % 3 == "abc".index(layer):
                k = round(2.4 * fade * fade, 2)
            beads.setdefault((w, k), []).append((at(s, a + w * math.pi), r))
        if i % 3 == 0:  # a rung: beads from one string to the other, half in each colour
            for j in range(1, 13):
                f = j / 13
                k = round(1.3 * fade * fade, 2) if layer == "all" else 0.0
                beads.setdefault((0 if f < 0.5 else 1, k), []).append((at(s, a).lerp(at(s, a + math.pi), f), 0.050 if j % 3 else 0.068))
            wire([at(s, a), at(s, a + math.pi)], 0.010, mat(1, 0.0), res=1)
    for (w, k), q in beads.items():
        swarm([c for c, _ in q], [z for _, z in q], mat(w, k), sub=4)
    halo_wall(6, (3.4, 0.2), 3.2, "#2A0C80", 0.62 if layer == "all" else 0.06, 0.0, core="#7A1CA8")
    area((3.4, -4, 5), (3.4, 0, 0), 120, 0.7, "#F0F4FF")
    area((8, 3, 3), (3.4, 0, 0), 420, 1.0, "#5CA8FF", size_y=4)


# ================================================================================================= Charge


def _arc(a, b, rng, jag=0.16, n=5):
    """A lightning path between two points: halved and pushed aside, over and over."""
    pts = [Vector(a), Vector(b)]
    d = (pts[1] - pts[0]).length
    for lv in range(n):
        out = [pts[0]]
        for p, q in zip(pts, pts[1:]):
            out += [(p + q) / 2 + Vector(rng.normal(size=3)) * d * jag * 0.5**lv * 0.5, q]
        pts = out
    return pts


def charge(layer=None):
    """Charge (earned): one great orb of green-blue lightning, held high over the citadel that made it. A stepped tower
    of buttresses with light in every slot, a broken ring round the orb on leaning pylons, bridges out to the cliffs,
    and a storm all round. Layers: "core" (the orb, and all it lights), "a" and "b" (two sets of lightning, taken in
    turn)."""
    lobes("#000405", [((0.2, 1, 0.45), 6.0, "#0A5A50", 0.9), ((-0.5, -0.6, 0.8), 14.0, "#4CB4B8", 0.9), ((0.9, 0.2, 0.3), 20.0, "#30E0B0", 1.2)])
    cam((-2.0, -16.8, 0.34), (0.05, 0, 1.42), lens=25, at=(231, 51))
    core = layer == "core"
    k0 = 1.0 if core else 0.10 if layer else 0.0
    TOP = Vector((0, 0, 3.12))
    R = 1.37
    sky(20, [(0.0, "#000A0C"), (0.35, "#04403E"), (0.7, "#10947C"), (1.0, "#6CFFD0")], 0.13, 0.41, 3.4, 1.0 if core else 0.8 if layer else 0.62, -24, 3, 2.2, 3.0)
    halo_wall(9, (0, 3.05), 3.6, "#06704C", 0.42 * k0 + 0.03, 0.55, 2.0, core="#14C878")
    # Its light in the wet air: round the orb, and low mist lit from above.
    if core:
        halo_wall(-3.2, (0, 2.6), 1.9, "#0CB070", 0.018, 0.0, 0.0, core="#30F0A0")
    halo_wall(-3.4, (0.4, -1.0), 3.6, "#0A6A60", 0.13 if core else 0.05, 0.0, 0.0, flat=0.22, core="#1CA088")
    stone, snt, sp = bsdf("stone", "#3C6464", rough=0.36, coat=0.9, coat_rough=0.16)
    bump(snt, sp, noise(snt, pos_sep(snt)[0], 5.0, 9.0, 0.6), 0.7, 0.05)
    steel, _, _ = bsdf("steel", "#6C9C98", 1.0, 0.17)
    slot = lamp("slot", "#1CF088", 1.5) if core else off("slot", "#20FF90")
    pour = lamp("pour", "#10E47C", 0.9) if core else off("pour", "#20FF90")
    fire = lamp("fire", "#FFA23C", 2.6)  # lamps left burning in the windows, the one warm thing here
    # The tower: storeys that step in, each ringed with buttresses, lit slots between them.
    z = -1.3
    for i, (r, h) in enumerate(((1.75, 0.75), (1.38, 0.72), (1.05, 0.70), (0.76, 0.62), (0.55, 0.40))):
        cyl((0, 0, z + h / 2), r, h, stone, seg=16, bevel=0.03, smooth=False, r2=r * 0.93)
        cyl((0, 0, z + h), r * 1.06, 0.07, steel, seg=48, bevel=0.015)
        n = (16, 14, 12, 10, 8)[i]
        for j in range(n):
            a = (j + 0.5) / n * math.tau
            c, s = math.cos(a), math.sin(a)
            box((r * 1.0 * c, r * 1.0 * s, z + h / 2 + 0.02), (0.20, 0.10, h * 1.05), stone, 0.02, (0, -0.10, a))
            a2 = j / n * math.tau
            c, s = math.cos(a2), math.sin(a2)
            box((r * 0.985 * c, r * 0.985 * s, z + h * 0.5), (0.03, 0.055, h * 0.56), slot, 0.006, (0, 0, a2))
        z += h
    box((0, -1.62, -0.55), (0.10, 0.5, 2.0), slot, 0.01, (math.radians(-14), 0, 0))  # the fall of light down its front
    lathe([(0.0, z - 0.1), (0.5, z - 0.1), (0.62, z + 0.10), (0.44, z + 0.18), (0.30, z + 0.05), (0.0, z)], steel, seg=64)
    # Pylons leaning out and back in, and the broken ring they carry.
    for i in range(4):
        a = (-2.55, -0.55, 0.7, 2.4)[i]
        d = Vector((math.cos(a), math.sin(a), 0))
        t = np.linspace(0, 1, 26)
        pts = [d * (2.25 - 0.60 * x + 0.10 * math.sin(math.pi * x)) + Vector((0, 0, -1.2 + 3.9 * x)) for x in t]
        wire(pts, 0.17, stone, radii=1.0 - 0.6 * t, res=2)
        wire([p + d * -0.13 + Vector((0, 0, 0.02)) for p in pts[6:]], 0.022, slot, res=1)
        ball(pts[-1], 0.13, steel, seg=24)
    for a0, a1 in ((-2.75, -1.75), (-0.95, 0.35), (0.6, 1.9), (2.15, 3.2)):
        al = np.linspace(a0, a1, 34)
        for r, w, zz, m_ in ((1.62, 0.085, 0.0, steel), (1.62, 0.028, 0.10, slot), (1.50, 0.04, -0.07, stone)):
            wire([(r * math.cos(q), r * math.sin(q), 2.72 + zz) for q in al], w, m_, res=3)
    # A processional stair between luminous channels, flanked by stepped
    # sanctuaries. The terraces retreat in depth towards the generator.
    for i in range(18):
        y, z = -3.5 + 0.155*i, -1.20 + 0.115*i
        w = 0.96 - 0.023*i
        box((0, y, z), (w*2, 0.24, 0.18), stone, 0.02)
        for sign in (-1, 1):
            box((sign*w, y, z+0.12), (0.16, 0.23, 0.23), steel, 0.018)
            box((sign*w, y, z+0.24), (0.07, 0.24, 0.025), slot, 0.006)
        box((0, y - 0.125, z + 0.02), (0.10 + 0.004 * (17 - i), 0.02, 0.17), pour, 0.004)  # light poured down the stair
        box((0, y, z + 0.095), (0.10 + 0.004 * (17 - i), 0.22, 0.012), pour, 0.004)
    for sign in (-1, 1):
        for dist, y, height in ((2.35, -0.6, 1.35), (3.2, 0.25, 2.4), (4, 1.8, 1.65)):
            x = sign*dist
            box((x, y, height/2-1), (0.75, 0.86, height+2), stone, 0.05)
            for dx in (-0.26, 0, 0.26):
                box((x+dx, y-0.45, height/2-0.24), (0.10, 0.12, height+0.52), steel, 0.018)
                box((x+dx, y-0.515, height*0.72), (0.014, 0.024, height*0.34), slot, 0.004)
            for k in range(6):
                w = 0.74 - k*0.11
                box((x, y, height+k*0.17), (w, w, 0.18), stone if k%2 else steel, 0.025)
            cyl((x, y, height+1.2), 0.07, 0.9, steel, seg=6, r2=0.01)
            ball((x, y, height+1.66), 0.035, slot, seg=12)
            for q in range(5):
                box((x + (-0.13, 0.13, -0.13, 0.13, 0.13)[q], y - 0.445, height * (0.12 + 0.17 * q)), (0.026, 0.02, 0.05), fire, 0.004)
    # Two segmented stone crescents, broken parapets and narrow falls below the ledges.
    ruins = np.random.default_rng(237)
    for sign in (-1, 1):
        for j, a in enumerate(np.linspace(-0.91, 0.88, 13)):
            if j == (9 if sign < 0 else 11):
                continue
            x, z = sign * 2.08 * math.cos(a), 3.05 + 2.08 * math.sin(a)
            box((x, 0.14, z), (0.48 - j * 0.019, 0.65, 0.30), stone, 0.035, (0, -sign*a, 0))
            box((x, -0.20, z), (0.07, 0.04, 0.26), slot, 0.01, (0, -sign*a, 0))
        for i in range(16):
            x = sign * (1.25 + i * 0.31)
            y = -1.1 + i * 0.09
            for j in range(int(ruins.integers(1, 5))):
                box((x, y, -0.65 + 0.19*j), (0.30, 0.62, 0.18), stone, 0.024,
                    (0, ruins.uniform(-0.13, 0.13), 0))
            if i in (3, 4, 8, 13):
                wire([(x, y-0.33, -0.55), (x, y-0.46, -0.74), (x, y-0.53, -2.1)],
                     0.046, pour, radii=[1, 0.84, 0.24])
    # The orb: glass, the plasma's threads in it, and the star at its middle.
    m, nt, p = bsdf("plasma", "#02302A", rough=0.06, coat=1.0, emit="#10F07C", emit_k=0.0)
    pos, _ = pos_sep(nt)
    if layer:
        w1 = mth(nt, "POWER", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "MULTIPLY", mth(nt, "ABSOLUTE", mth(nt, "SUBTRACT", noise(nt, pos, 1.5, 8.0, 0.62, 1.2), 0.5)), 24.0)), 0.0), 2.0)
        w2 = mth(nt, "POWER", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "MULTIPLY", mth(nt, "ABSOLUTE", mth(nt, "SUBTRACT", noise(nt, pos, 3.4, 8.0, 0.6, 0.8), 0.52)), 16.0)), 0.0), 2.0)
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs[0].default_value = 0.35
        mid = mth(nt, "POWER", mth(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 14.0)
        body = mth(nt, "ADD", mth(nt, "ADD", mth(nt, "MULTIPLY", w1, 11.0), mth(nt, "MULTIPLY", w2, 1.5)), mth(nt, "ADD", mth(nt, "MULTIPLY", mth(nt, "POWER", mid, 2.0), 26.0), mth(nt, "MULTIPLY_ADD", mth(nt, "POWER", lw.outputs["Facing"], 3.0), 1.5, 0.10)))
        nt.links.new(mth(nt, "MULTIPLY", body, k0 * 0.30), p.inputs["Emission Strength"])
        point(TOP + Vector((-0.9, -2.2, -1.6)), 190 * k0, "#1CFF90", 0.3)
        point(TOP + Vector((0, -0.6, -1.35)), 170 * k0, "#1CFF98", 0.3)
        point(TOP + Vector((0.6, 1.8, 0.8)), 300 * k0, "#12E090", 0.6)
        point((0, -2.6, -0.9), 90 * k0, "#1CFF90", 0.3)
    ball(TOP, R, m, seg=128)
    if layer in ("a", "b"):
        rng = np.random.default_rng(4 if layer == "a" else 19)
        hot, dim = lamp("arc", "#2CFF90", 5.0), lamp("arc2", "#14F07C", 1.3)
        ends = [(-5.4, 1.5, 4.5), (3.2, 1.0, 5.0), (4.4, 0.8, 2.5), (-3.8, 0.6, 2.1), (1.2, 0.5, 5.4), (-1.9, 0.5, 5.4), (3.4, 0.3, 0.7), (-2.6, -0.4, 0.7), (3.9, 0.5, 4.2), (-3.4, 0.5, 3.6)]
        for j, e in enumerate(ends):
            if (j % 2 == 0) != (layer == "a"):
                continue
            d = (Vector(e) - TOP).normalized()
            pts = _arc(TOP + d * R * 0.96, e, rng, 0.2)
            wire(pts, 0.019, hot, radii=np.linspace(1.3, 0.35, len(pts)), res=1)
            for q in (5, 9, 14, 18, 23, 27):
                b = pts[q] + Vector((rng.normal() * 0.6, 0.6, rng.normal() * 0.5))
                br = _arc(pts[q], b, rng, 0.22, 4)
                wire(br, 0.011, dim, radii=np.linspace(1, 0.25, len(br)), res=1)
    # The cliffs: sheer rock round the citadel, ranges behind, bridges across to it.
    cliff, hnt, hp = bsdf("cliff", "#345A5C", rough=0.62, coat=0.35, coat_rough=0.3)
    bump(hnt, hp, noise(hnt, pos_sep(hnt)[0], 4.5, 11.0, 0.75), 1.0, 0.30)
    xs, ys = np.meshgrid(np.linspace(-15, 11, 420), np.linspace(-6, 15, 330))
    r_ = np.hypot(xs, ys * 1.1)
    away = np.clip((r_ - 2.3) / 1.4, 0, 1)
    rg = ridged(xs * 1.0 + 4, ys, 12, 7, 0.36)
    up = np.where(ys > 0, 1.0, 0.55) * (0.35 + 0.65 * np.clip((xs + 5) / 6, 0, 1))
    zs = -2.1 + away * rg * 3.6 * up + np.clip((ys - 4) / 6, 0, 1) * rg * 3.2 * up
    zs = np.where(zs > -1.4, zs + 0.18 * np.round((zs + 1.4) / 0.5) - 0.12 * (zs + 1.4), zs)  # ledges
    grid_mesh("cliff", xs, ys, zs, cliff)
    for a, L in ((math.pi - 0.25, 3.6), (0.12, 3.4), (-0.62, 3.0)):
        d = Vector((math.cos(a), math.sin(a), 0))
        for zz, w, t in ((-0.55, 0.26, 0.10),):
            box(d * (1.5 + L / 2) + Vector((0, 0, zz)), (L, w, t), stone if w > 0.1 else slot, 0.01, (0, 0, a))
        for q in np.linspace(0.6, L - 0.3, 4):
            box(d * (1.5 + q) + Vector((0, 0, -1.4)), (0.13, 0.2, 1.6), stone, 0.02, (0, 0, a))
    pool(-1.75, "#010C0C", 0.06, 0.35, 2.2)
    area((-7, 4.5, 6), (0, 0, 0.8), 3400, 1.6, "#5CC8E8", glossy=False)
    area((-5, -7, 5), (0, 0, 0.4), 620, 1.4, "#5CB4D0", glossy=False)
    area((5.0, 2.5, 4), (0, 0, 1.0), 900, 1.0, "#30E8C0", size_y=4)


# ================================================================================================= Surge


def surge(layer=None):
    """Surge (earned): a breaking wave, drawn by its own flow. Water runs along the trough, up the hollow face, over and
    down into the lip; the face is cut along those lines, so the light rides them, and the foam is torn off along them.
    Laid out in the card's own units, seen square on. Layers: "through" (the sun through the wave), "spray" (foam)."""
    from scipy.ndimage import gaussian_filter, map_coordinates

    rng = np.random.default_rng(41)
    thr, spr = layer == "through", layer == "spray"
    lobes("#020A1E", [((-0.5, -0.5, 0.8), 14.0, "#D8F4FF", 2.4), ((0.8, -0.2, 0.5), 6.0, "#1C78D8", 1.2), ((0.0, 0.4, 1.0), 5.0, "#2C6CC0", 0.8), ((-0.9, -0.3, -0.2), 8, "#0A3A8C", 0.7)])
    cam((0, -60, 0), (0, 0, 0), lens=72)
    at = lambda x, y, z=0.0: np.broadcast_arrays((np.asarray(x) - 150) / 10, -np.asarray(z) / 10, (56 - (112 - (112 - np.asarray(y)) * 0.91)) / 10)
    sky(20, [(0.0, "#020816"), (0.5, "#0A3270"), (1.0, "#3C8CD0")], 0.13, 0.34, 3.0, 1.7 if thr else 0.45, -3, 9, 0.9, 5.0)

    def curve(pts, n):
        p = np.array(pts, float)
        d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        from scipy.interpolate import CubicSpline

        return CubicSpline(d / d[-1], p)(np.linspace(0, 1, n))

    def streaks(shape, along, across, seed):
        q = gaussian_filter(np.random.default_rng(seed).normal(size=shape), (along, across))
        return q / q.std()

    def coat(name, stops, glow_stops, k, rough=0.08, spec=0.9):
        m, nt, p = bsdf(name, "#0A5AC0", rough=rough, coat=1.0, coat_rough=rough, spec=spec, emit="#FFFFFF", emit_k=0.0)
        def a_(n):
            q = nt.nodes.new("ShaderNodeAttribute")
            q.attribute_name = n
            return q.outputs["Fac"]
        nt.links.new(ramp(nt, stops, a_("q")), p.inputs["Base Color"])
        nt.links.new(ramp(nt, glow_stops, a_("q")), p.inputs["Emission Color"])
        nt.links.new(mth(nt, "MULTIPLY", a_("e"), k), p.inputs["Emission Strength"])
        return m

    def sheet(name, X, Y, Z, q, e, m):
        a, b, c = at(X, Y, Z)
        ob = grid_mesh(name, a, b, c, m)
        for key, v in (("q", q), ("e", e)):
            ob.data.attributes.new(key, "FLOAT", "POINT").data.foreach_set("value", np.clip(v, 0, 4).astype(np.float32).ravel())
        return ob

    WATER = [(0.0, "#010C22"), (0.22, "#02386E"), (0.42, "#0474B0"), (0.60, "#06B8C0"), (0.76, "#3CF0DC"), (0.90, "#C8FFFA"), (1.0, "#FFFFFF")]
    LIGHT = [(0.0, "#000C38"), (0.25, "#0050A8"), (0.48, "#00B0D0"), (0.68, "#10FFD8"), (0.88, "#A0FFF4"), (1.0, "#F0FFFF")]
    water = coat("wave", WATER, LIGHT, 1.9 if thr else 0.14)
    N, M = 620, 260
    back = curve([(352, 128), (338, 84), (322, 44), (301, 14), (277, -3), (252, -7), (229, 0), (211, 14), (200, 31), (196, 49)], N)
    face = curve([(150, 107), (190, 104), (222, 99), (245, 88), (257, 72), (258, 56), (249, 44), (235, 39), (218, 41), (205, 49), (199, 58)], N)
    t, u = np.linspace(0, 1, N)[:, None], np.linspace(0, 1, M)[None]
    sway = 0.018 * np.sin(t * 9 + u * 5) + 0.012 * np.sin(t * 21 + u * 11)
    w = np.clip(u + sway * np.sin(u * math.pi), 0, 1)
    X, Y = (back[:, i : i + 1] * (1 - w) + face[:, i : i + 1] * w for i in (0, 1))
    # The hollow: high at the back, falling away into the tube, then up again to the edge that catches the light.
    deep = 26 * (1 - u) ** 1.2 - 13 * np.sin(u * math.pi) ** 1.5 + 7 * u**4
    fine, mid_, broad = streaks((N, M), 60, 0.9, 1), streaks((N, M), 80, 3.0, 2), streaks((N, M), 70, 11, 3)
    Z = deep * (0.35 + 0.65 * np.sin(np.clip(t * 1.15, 0, 1) * math.pi * 0.5)) + 0.22 * fine + 0.85 * mid_ + 1.6 * broad
    # Thin water glows: brightest where the wave stands up and folds, deep blue in its shoulder.
    fold = np.exp(-(((t - 0.62) / 0.30) ** 2))
    q = 0.17 + 0.60 * fold * np.exp(-(((u - 0.72) / 0.33) ** 2)) + 0.20 * np.exp(-(((u - 0.97) / 0.05) ** 2)) * t + 0.045 * fine + 0.075 * mid_ + 0.06 * broad
    lace = np.clip((streaks((N, M), 26, 2.0, 5) + 0.7 * fine - 0.5 - 7.5 * (u - 0.02) * (1.35 - t)) * 0.8, 0, 1) * np.clip((t - 0.30) / 0.2, 0, 1)
    lines = np.clip(fine * 0.9 + mid_ * 0.7 - 1.9, 0, 1) * np.clip((t - 0.05) / 0.2, 0, 1)
    q = np.clip(q + 0.75 * lace + 0.55 * lines, 0, 1)
    e = np.clip(q * 1.1, 0, 1) ** 1.5 * (0.25 + 0.75 * fold) * np.clip((X - 186) / 34, 0.05, 1)
    sheet("wave", X, Y, Z, q, e, water)
    # The far wall of the tube, seen through its mouth: dark, with the light running round it.
    a = np.linspace(-0.6, 2 * math.pi - 0.6, 220)[:, None]
    r = np.linspace(0.02, 1.12, 90)[None]
    q2 = (0.22 + 0.44 * r**1.6) * (0.86 + 0.22 * np.cos(a - 4.4)) + 0.05 * streaks((220, 90), 26, 4.0, 9)
    sheet("tube", 234 + 27 * r * np.cos(a), 70 + 33 * r * np.sin(a), -16 - 26 * (1 - r) ** 1.0 + 0 * a, q2, q2 * 0.8, water)
    # The sea it rises from: long swells to the left, and the foot of the wave, streaked with foam.
    yy, xx = np.linspace(0, 1, 120)[:, None], np.linspace(-6, 306, 560)[None]
    chop = streaks((120, 560), 2.2, 16, 12) * 0.6 + streaks((120, 560), 5, 34, 13)
    q3 = 0.10 + 0.05 * chop + 0.30 * np.exp(-(((xx - 238) / 44) ** 2)) * (1 - yy) + 0.9 * np.clip(streaks((120, 560), 1.4, 14, 14) - 1.5, 0, 1) * np.clip((xx - 150) / 70, 0, 1)
    sheet("sea", np.broadcast_to(xx, chop.shape), 92 + 26 * yy + 1.5 * chop * yy + 3.0 * np.sin(xx / 21) * (1 - yy), -14 + 40 * yy + 2.2 * chop, q3, q3 * 0.4 * np.clip((xx - 170) / 50, 0, 1), water)

    # Foam. Billows heaped along the back, torn into strands along the flow, and fine spray thrown off them.
    foam = bsdf("foam", "#F0FAFF", rough=0.8, spec=0.2, emit="#C8F0FF", emit_k=0.34 if spr else 0.04)[0]
    shade = bsdf("foam.shade", "#8CC8EE", rough=0.8, spec=0.2, emit="#4CB0EC", emit_k=0.26 if spr else 0.03)[0]
    lump = gaussian_filter(np.random.default_rng(77).normal(size=(160, 420)), 3.0)
    lump = lump / lump.std()
    heap = lambda x, y: map_coordinates(lump, [np.clip(np.asarray(y) + 24, 0, 159), np.clip(np.asarray(x), 0, 419)], order=1)
    tan = np.gradient(back, axis=0)
    tan /= np.linalg.norm(tan, axis=1)[:, None]
    nr = np.stack([tan[:, 1], -tan[:, 0]], -1)
    puff = gaussian_filter(rng.normal(size=N), 7)
    puff = np.clip(puff / puff.std() * 0.5 + 1.0, 0.2, 2.2)
    cs, rs = [], []
    n = 34000
    i = (np.clip(0.36 + 0.64 * rng.beta(2.2, 1.0, n), 0, 0.999) * N).astype(int)
    d = rng.gamma(1.6, 1.0, n) * 1.9 * puff[i] * (0.35 + 0.9 * i / N)
    side = rng.normal(size=(n, 2)) * 0.6
    p = back[i] + nr[i] * (d - 3.2)[:, None] + side - tan[i] * (d * rng.uniform(0, 1.3, n))[:, None]
    cs.append(np.stack(at(p[:, 0], p[:, 1], 25 + rng.uniform(-1, 2, n) - d * 0.3 + 5.5 * heap(p[:, 0], p[:, 1])), -1))
    rs.append((0.16 + 1.15 * rng.random(n) ** 5) * np.exp(-d * 0.10))
    # The lip, breaking: strands of white water thrown forward and falling.
    for k in range(70):
        j = int((0.80 + 0.20 * rng.random() ** 0.7) * (N - 1))
        root = back[j] * (1 - (h := rng.random() * 0.9)) + face[j] * h
        L = rng.uniform(5, 19) * (0.4 + 0.6 * (j / N - 0.8) / 0.2)
        g = np.linspace(0, 1, 60)[:, None]
        go = tan[j] * rng.uniform(0.6, 1.1) + np.array([-0.55, 0.0]) * rng.random()
        path = root + go * L * g + np.array([0, 1.0]) * L * rng.uniform(0.3, 0.9) * g**2 + rng.normal(size=(60, 2)) * (0.25 + 0.9 * g)
        cs.append(np.stack(at(path[:, 0], path[:, 1], 24 + rng.uniform(-6, 6)), -1))
        rs.append((1.0 - 0.8 * g[:, 0]) * rng.uniform(0.3, 1.0) + 0.12)
    # Where it lands: a burst climbing off the trough, and white water running along the foot.
    n = 17000
    a = np.radians(rng.normal(100, 38, n))
    d = rng.gamma(1.25, 1.0, n) * 9.0
    fan = 1 + 0.35 * np.sin(a * 11) + 0.2 * np.sin(a * 23 + 1)
    x, y = 206 + np.cos(a) * d * fan * 1.25 + rng.normal(size=n) * 3.0, 100 - np.sin(a) * d * fan * 0.95 + 5 * rng.random(n)
    cs.append(np.stack(at(x, y, 26 + rng.uniform(-1, 3, n) + 6.0 * heap(x + 90, y)), -1))
    rs.append((0.14 + 1.25 * rng.random(n) ** 6) * np.exp(-d * 0.028))
    n = 11000
    x = rng.uniform(196, 306, n)
    y = 109 - (3.5 + 3.0 * np.sin(x / 8.5) + 6 * np.clip((x - 262) / 40, 0, 1) ** 1.5) * rng.random(n) ** 1.6 + 4 * rng.random(n)
    cs.append(np.stack(at(x, y, 34 + rng.uniform(-1, 2, n) + 5.0 * heap(x + 40, y)), -1))
    rs.append(0.18 + 1.3 * rng.random(n) ** 5)
    n = 2600  # and drops blown back off the crest
    x, y = 222 - rng.gamma(1.1, 1.0, n) * 22, rng.uniform(-4, 98, n)
    cs.append(np.stack(at(x, y, 20 + rng.uniform(-10, 14, n)), -1))
    rs.append((0.10 + 0.62 * rng.random(n) ** 4) * np.clip((x - 120) / 80, 0.25, 1))
    C, R = np.concatenate(cs), np.concatenate(rs) / 10
    # The hollows between the billows, and the undersides, are in blue shadow.
    low = heap(C[:, 0] * 10 + 150, 56 - C[:, 2] * 10) + rng.normal(size=len(C)) * 0.35 < -0.55
    swarm(C[~low], R[~low], foam, sub=1)
    swarm(C[low], R[low], shade, sub=1, name="shade")
    area((-4, -9, 15), (8, 0, 1), 1500, 1.6, "#E8F6FF")
    area((16, -6, 8), (9, 0, 0), 700, 3.0, "#3C90FF")
    area((2, -10, -8), (7, 0, 0), 160, 3.0, "#18C8D8")


# ================================================================================================= Emerald

def _crystal(h, r, tip, rng, mat, sides=6):
    """A hexagonal stone, its faces each a little off, its point off-centre and cut."""
    a = np.arange(sides) / sides * math.tau
    rr = r * (1 + rng.uniform(-0.12, 0.12, sides))
    b = np.stack([rr * 0.86 * np.cos(a), rr * 0.86 * np.sin(a), np.zeros(sides)], -1)
    t = np.stack([rr * np.cos(a), rr * np.sin(a), h - tip * (1 + rng.uniform(-0.35, 0.35, sides))], -1)
    o = np.array([rng.uniform(-0.25, 0.25) * r, rng.uniform(-0.25, 0.25) * r])
    e = rr[:, None] * 0.16
    p = np.stack([o[0] + e[:, 0] * np.cos(a), o[1] + e[:, 0] * np.sin(a), np.full(sides, h) + rng.uniform(-0.03, 0.03, sides) * r], -1)
    v = np.concatenate([b, t, p])
    f = [tuple(range(sides))[::-1], tuple(range(2 * sides, 3 * sides))]
    for i in range(sides):
        k = (i + 1) % sides
        f += [(i, k, sides + k, sides + i), (sides + i, sides + k, 2 * sides + k, 2 * sides + i)]
    ob = K.meshw("crystal", v, f, mat)
    m = ob.modifiers.new("bevel", "BEVEL")
    m.width, m.segments = 0.018, 2
    return ob


def emerald(layer=None):
    """Emerald (shop): a burst of cut crystals out of dark rock at the water's edge. A white-green light is buried under
    them and comes up through the stone, out between the rocks and across the water; the air behind is full of it.
    Layers: "heart" (that light), "edge" (a cold light along every cut edge, which the glint runs over)."""
    heart, edge = layer == "heart", layer == "edge"
    lobes("#000402", [((-0.7, -0.6, 0.55), 40.0, "#C8FFD0", 4.0), ((0.9, -0.35, 0.35), 40.0, "#4CFF7C", 3.0), ((0.3, 1.0, 0.2), 10.0, "#1C8A2C", 0.9), ((-0.2, -0.5, 1.0), 20, "#D8FFE8", 2.2), ((0.1, -1.0, -0.3), 12, "#0A3C14", 0.8)])
    cam((-1.0, -11.8, 2.2), (0, 0, 1.30), lens=31.5, at=(229, 57))
    rng = np.random.default_rng(21)
    # Every face keeps its own depth of green, near black beside clear, and the whole stone burns yellow at its foot.
    m = shine.stone("emerald", 0.55 if heart else 0.05, "#001206", "#027A28", "#1CE040", cells=2.6, split=0.42, hot="#A8FF60", body=0.05, faces=True)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    _, sep = pos_sep(nt)
    if heart:
        k = mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "DIVIDE", sep.outputs[2], 2.3)), 0.0)
        own, face = p.inputs["Emission Strength"].links[0].from_socket, p.inputs["Emission Color"].links[0].from_socket
        warm = nt.nodes.new("ShaderNodeMix")
        warm.data_type = "RGBA"
        nt.links.new(mth(nt, "MULTIPLY", mth(nt, "POWER", k, 1.5), 0.9), warm.inputs["Factor"])
        nt.links.new(face, warm.inputs["A"])
        nt.links.new(ramp(nt, [(0.0, "#08C030"), (0.55, "#5CF020"), (1.0, "#F0FF50")], k), warm.inputs["B"])
        nt.links.new(warm.outputs["Result"], p.inputs["Emission Color"])
        nt.links.new(mth(nt, "ADD", own, mth(nt, "MULTIPLY", mth(nt, "POWER", k, 2.4), mth(nt, "MULTIPLY_ADD", own, 1.6, 0.35))), p.inputs["Emission Strength"])
    line = lamp("line", "#7CFF90", 0.45) if edge else off("line", "#58D880")
    spots = [(0.0, 0.0, 3.58, 0.74, 0.16, 0.0), (0.80, -0.25, 2.22, 0.45, 0.54, 0.02), (-0.80, -0.2, 2.08, 0.44, -0.56, 0.03), (0.38, -0.8, 1.75, 0.38, 0.24, -0.3), (-0.42, -0.85, 1.55, 0.35, -0.30, -0.32),
             (1.45, -0.2, 2.0, 0.36, 0.78, 0.0), (-1.5, -0.15, 1.9, 0.35, -0.82, 0.0), (1.05, -0.9, 1.25, 0.29, 0.66, -0.4), (-1.1, -0.9, 1.2, 0.28, -0.66, -0.42), (0.5, 0.6, 2.9, 0.44, 0.26, 0.22),
             (-0.6, 0.6, 2.75, 0.42, -0.28, 0.24), (2.0, -0.35, 1.35, 0.25, 1.08, -0.1), (-2.05, -0.3, 1.25, 0.24, -1.12, -0.1), (0.0, -1.3, 0.9, 0.26, 0.05, -0.62), (1.5, 0.7, 2.3, 0.36, 0.66, 0.2), (-1.4, 0.7, 2.2, 0.34, -0.62, 0.2),
             (2.4, 0.1, 1.0, 0.18, 1.25, 0.0), (-2.4, 0.1, 0.95, 0.18, -1.28, 0.0)]
    for x, y, h, r, lx, ly in spots:
        M = Matrix.LocRotScale(Vector((x * 0.72, y, -0.30)), Matrix.Rotation(lx, 3, "Y") @ Matrix.Rotation(-ly, 3, "X") @ Matrix.Rotation(rng.uniform(0, 1), 3, "Z"), None)
        _gem(h + 0.3, r, r * 1.8, rng, m, line, M)
    for _ in range(26):  # shards thrown into the air
        a = rng.uniform(0.15, math.pi - 0.15)
        d = rng.uniform(2.2, 3.9)
        M = Matrix.LocRotScale(Vector((d * math.cos(a) * 0.98, rng.uniform(-1.4, 0.8), 0.5 + d * math.sin(a) * 0.78)), Matrix.Rotation(rng.uniform(-1.6, 1.6), 3, "Y") @ Matrix.Rotation(rng.uniform(-1, 1), 3, "X"), None)
        q = rng.uniform(0.5, 1.4)
        _gem(0.30 * q, 0.062 * q, 0.10 * q, rng, m, line, M)
    rock, rnt, rp = bsdf("rock", "#1C2A1E", rough=0.7)
    bump(rnt, rp, noise(rnt, pos_sep(rnt)[0], 5.0, 9.0, 0.65), 1.0, 0.08)
    for i in range(70):
        a = rng.uniform(0, math.tau)
        d = rng.uniform(1.15, 3.6)
        s = rng.uniform(0.18, 0.5) * (1.25 - d / 5.2)
        put(K.rock_mesh(i, 1.0), (d * math.cos(a) * 1.15, d * math.sin(a) * 0.6 - 0.1, -0.16 + 0.12 * (2.4 - d)), (s * 1.35, s, s * 0.9), tuple(rng.uniform(0, 3, 3)), rock)
    pool(-0.24, "#010A04", 0.035, 0.23, 2.6)
    halo_wall(9, (0.0, 0.5), 3.1, "#0A5A0C", 0.85 if heart else 0.04, 0.9, 1.0, 2.4, core="#C8FF30")
    halo_wall(2.6, (0.0, 0.2), 1.6, "#48D810", 0.8 if heart else 0.0, 0.85, 4.0, core="#F8FF80")
    if heart:
        point((0, -1.75, 0.22), 90, "#A8FF30", 0.04)
        point((-1.5, -1.5, 0.25), 45, "#70FF30", 0.04)
        point((1.5, -1.5, 0.25), 45, "#70FF30", 0.04)
        point((0, 1.9, 1.6), 260, "#80FF40", 0.5)
    area((-3.6, -4.5, 5.2), (0, 0, 1.4), 90, 1.6, "#A0FFB4")
    area((4.2, 2.0, 3.4), (0, 0, 1.4), 170, 1.0, "#70FF90", size_y=3.5)


# ================================================================================================= Frost


def _flake():
    """One arm of the snowflake along +y: a rib, long side branches at sixty degrees with branches of their own."""
    c60, s60 = math.cos(math.pi / 3), math.sin(math.pi / 3)
    arm = [_blade((0, 0.08), (0, 1), 1.82, 0.071, 0.013, 0.076)]
    for y, L, w in ((0.42, 0.26, 0.032), (0.64, 0.49, 0.046), (0.83, 0.80, 0.054), (1.13, 0.41, 0.034), (1.28, 0.58, 0.045), (1.54, 0.29, 0.029)):
        for s in (-1, 1):
            d = (s * s60, c60)
            arm.append(_blade((0, y), d, L, w, w * 0.18, 0.048))
            if L > 0.45:
                for g, l2 in ((0.42, 0.24), (0.72, 0.18)):
                    b = (d[0] * L * g, y + d[1] * L * g)
                    arm.append(_blade(b, (0, 1), l2, 0.024, 0.005, 0.026))
                    arm.append(_blade(b, (s * s60, -c60), l2 * 0.85, 0.023, 0.004, 0.025))
    return arm


def frost(layer=None):
    """Frost (shop): one great snow crystal cut from clear ice, every blade with its own ridge, standing over a field of
    ice shards before a range of snow peaks, the cold light burning at its heart and in the air behind it.
    Layers: "light" (the heart, the light behind and through it), "a", "b", "c" (a glint on its middle, along its
    branches, and at its six tips, so the light runs outwards)."""
    light = layer == "light"
    lobes("#01040E", [((0.45, 1.0, 0.15), 16.0, "#0C3E90", 0.9), ((-0.5, -0.6, 0.8), 14.0, "#E8F4FF", 2.2), ((0.9, -0.3, 0.5), 22, "#BFE0FF", 3.0), ((-0.9, -0.2, -0.1), 18, "#2C74D8", 1.0)])
    cam((-1.9, -9.6, 0.95), (0.05, 0, 1.86), lens=30, at=(231, 45))
    C = Vector((0, 0, 1.96))
    zone = {"a": (0.0, 0.62), "b": (0.62, 1.35), "c": (1.35, 9)}.get(layer)
    ice, nt, p = bsdf("ice", "#A8D8FF", rough=0.045, coat=1.0, transmission=0.45, ior=1.33, spec=0.9)
    # Clear ice is never one tone: each facet holds its own depth of blue beside one that is nearly white.
    geo_, wn = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeTexWhiteNoise")
    snap = nt.nodes.new("ShaderNodeVectorMath")
    snap.operation, snap.inputs[1].default_value = "SNAP", (0.05, 0.05, 0.05)
    nt.links.new(geo_.outputs["True Normal"], snap.inputs[0])
    nt.links.new(snap.outputs[0], wn.inputs["Vector"])
    nt.links.new(ramp(nt, [(0.0, "#0C4CC0"), (0.4, "#48A8FF"), (0.75, "#C8EEFF"), (1.0, "#FFFFFF")], wn.outputs["Value"]), p.inputs["Base Color"])
    pos, _ = pos_sep(nt)
    bump(nt, p, noise(nt, pos, 7.0, 4.0), 0.16, 0.05)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = 0.35
    if light:
        p.inputs["Emission Color"].default_value = hexc("#1878FF")
        nt.links.new(mth(nt, "MULTIPLY_ADD", lw.outputs["Facing"], 0.75, 0.06), p.inputs["Emission Strength"])
    elif zone:
        sub = nt.nodes.new("ShaderNodeVectorMath")
        sub.operation = "DISTANCE"
        sub.inputs[1].default_value = C
        nt.links.new(pos, sub.inputs[0])
        d = sub.outputs["Value"]
        mid, half = (zone[0] + min(zone[1], 2.1)) / 2, (min(zone[1], 2.1) - zone[0]) / 2 + 0.12
        k = mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "POWER", mth(nt, "ABSOLUTE", mth(nt, "DIVIDE", mth(nt, "SUBTRACT", d, mid), half)), 2.0)), 0.0)
        p.inputs["Emission Color"].default_value = hexc("#A8DCFF")
        nt.links.new(mth(nt, "MULTIPLY", k, 0.24), p.inputs["Emission Strength"])
    rot = Matrix.Translation(C) @ Matrix.Rotation(math.radians(-20), 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Rotation(math.radians(5), 4, "Z")
    for i in range(6):
        r = rot @ Matrix.Rotation(i * math.pi / 3, 4, "Z")
        for v, f in _flake():
            K.meshw("blade", v, f, ice).matrix_world = r
        # The plates between the arms.
        a = math.pi / 6
        v, f = _blade((0, 0.1), (0, 1), 0.24, 0.085, 0.06, 0.08)
        K.meshw("plate", v, f, ice).matrix_world = r @ Matrix.Rotation(a, 4, "Z")
    star = lamp("star", "#8CCBFF", 4.0) if light else off("star", "#8CCBFF")
    ball(C + Vector((0.02, -0.16, 0)), 0.113, star, seg=24)
    chips = np.random.default_rng(62)
    for _ in range(75):
        a, radius = chips.uniform(0, math.tau), chips.uniform(1.52, 2.65)
        v, f = _blade((0, radius), (0, 1), chips.uniform(0.04, 0.24), 0.029, 0.003, 0.039)
        K.meshw("splinter", v, f, ice).matrix_world = rot @ Matrix.Rotation(a, 4, "Z")
    # The field: ice shards leaning out of the snow from under the crystal, bigger nearer the viewer.
    rng = np.random.default_rng(5)
    for i in range(64):
        a = rng.uniform(-0.15, math.pi + 0.15)
        d = rng.uniform(0.35, 3.6)
        s = rng.uniform(0.25, 0.62) * (1.15 - d / 6)
        x, y = 0.25 + d * math.cos(a) * 1.15, 0.5 - rng.uniform(-0.9, 1.5)
        ob = _crystal(rng.uniform(0.8, 2.3) * s * 1.3, s * 0.21, s * 0.7, rng, ice, sides=5)
        ob.location = (x, y, -0.55)
        ob.rotation_euler = (rng.uniform(-0.25, 0.35), 0.62 * math.cos(a) * min(1, d / 1.6) + rng.normal() * 0.12, rng.uniform(0, 1))
    # Snow and peaks: ridged rock under snow, climbing behind and to the right.
    snow, wnt, wp = bsdf("snow", "#C4DCFA", rough=0.75, sheen=0.4)
    spos, _ = pos_sep(wnt)
    bump(wnt, wp, noise(wnt, spos, 5.0, 9.0, 0.62), 0.55, 0.06)
    geo = wnt.nodes.new("ShaderNodeNewGeometry")
    gs = wnt.nodes.new("ShaderNodeSeparateXYZ")
    wnt.links.new(geo.outputs["Normal"], gs.inputs[0])
    wnt.links.new(ramp(wnt, [(0.0, "#0C1830"), (0.50, "#1C3254"), (0.72, "#7CA0D0"), (1.0, "#C4DCF8")], gs.outputs[2]), wp.inputs["Base Color"])
    xs, ys = np.meshgrid(np.linspace(-16, 12, 330), np.linspace(-6.5, 16, 260))
    far = np.clip((ys - 1.6) / 4.5, 0, 1)
    side = 0.34 + 0.66 * np.clip((xs + 3.5) / 5.5, 0, 1)
    zs = ridged(xs + 3, ys, 4, 6, 0.24) * 4.6 * far * side + ridged(xs, ys, 9, 5, 0.6) * 0.5 - 0.95
    zs += 0.7 * np.exp(-(((xs - 3.4) / 1.5) ** 2)) * np.exp(-(((ys + 1.2) / 1.6) ** 2))
    grid_mesh("snow", xs, ys, zs, snow)
    _, wsep = pos_sep(wnt)
    dim = mth(wnt, "MINIMUM", mth(wnt, "MAXIMUM", mth(wnt, "DIVIDE", mth(wnt, "ADD", wsep.outputs[0], 5.0), 4.5), 0.05), 1.0)
    src = wp.inputs["Base Color"].links[0].from_socket
    sc = wnt.nodes.new("ShaderNodeVectorMath")
    sc.operation = "SCALE"
    wnt.links.new(src, sc.inputs[0])
    wnt.links.new(dim, sc.inputs["Scale"])
    wnt.links.new(sc.outputs[0], wp.inputs["Base Color"])
    # Snow on the wind: flakes, and the long streaks of the near ones.
    fl, _, _ = bsdf("fall", "#DDEEFF", rough=0.8, emit="#9CCBFF", emit_k=0.32 if light else 0.03)
    pts = np.stack([rng.uniform(-9, 5, 900), rng.uniform(-4, 6, 900), rng.uniform(-0.6, 4.8, 900)], -1)
    swarm(pts, rng.uniform(0.004, 0.020, 900), fl)
    for _ in range(90):
        q = Vector((rng.uniform(-3.4, 4), rng.uniform(-3, 3), rng.uniform(-0.3, 4.6)))
        L = rng.uniform(0.08, 0.42)
        wire([q, q + Vector((L, 0, -0.45 * L)), q + Vector((2 * L, 0, -0.7 * L))], rng.uniform(0.003, 0.008), fl, radii=[0.2, 1, 0.2], res=1)
    halo_wall(12, (0.2, 2.3), 4.2, "#0A2C8C", 0.75 if light else 0.08, 0.45, 2.0, core="#2C80FF")
    halo_wall(2.5, (0.0, 1.96), 1.25, "#1858F0", 0.6 if light else 0.0, 0.5, 5.0, core="#58B0FF")
    area((-3.8, -4.6, 5.0), (0, 0, 1.7), 420, 1.2, "#F4FAFF")
    area((4.2, 1.6, 3.4), (0, 0, 1.8), 420, 0.8, "#A8D8FF", size_y=3.6)
    area((8, 2, 8), (2, 7, 1), 1500, 3.0, "#8CC0FF", glossy=False)
    if light:
        point((0.1, 1.2, 1.9), 60, "#4CA4FF", 0.5)
        point((0.2, -0.9, 0.1), 40, "#6CC0FF", 0.4)


# ================================================================================================= Static


def static(layer=None):
    """Static (pass): a signal torn apart. Behind, a wall of thin bars, dark and lit, thrown sideways in rows; in front,
    a great bolt drawn twice in glass tube, cyan and magenta, the two pulled off each other and sliced by the same
    tears; all of it doubled in a wet black floor. Layers: "bolt" (the white-hot core of both tubes and the glass
    between), "cyan" and "magenta" (each colour's own tube and torn bars)."""
    lobes("#010108", [((-0.5, -0.8, 0.7), 8.0, "#6A78C8", 0.5), ((0.9, -0.3, 0.3), 9.0, "#B0309C", 0.5), ((-0.9, -0.2, 0.2), 9, "#1890B0", 0.5)])
    cam((-1.7, -10.5, 0.35), (0.05, 0, 0.0), lens=42, at=(228, 53))
    rng = np.random.default_rng(28)
    S = 0.041
    B = [(x * S, y * S * 0.9 + 0.12) for x, y in ((9, 44), (-25, -5), (-3, -5), (-15, -46), (27, 9), (5, 9), (21, 44))]
    tears = [(-0.98, -0.90, 0.26), (-0.42, -0.36, -0.20), (0.66, 0.74, -0.28), (1.20, 1.25, 0.2)]
    pull = lambda z: sum(d for a, b, d in tears if a <= z < b)

    def outline(dx, dz):
        n, out = len(B), []
        for i in range(n):
            (x0, z0), (x1, z1) = B[i], B[(i + 1) % n]
            k = max(2, int(math.dist((x0, z0), (x1, z1)) / 0.02))
            out += [(x0 + (x1 - x0) * q / k + dx, z0 + (z1 - z0) * q / k + dz) for q in range(k)]
        return [(x + pull(z), z) for x, z in out]

    for name, c, dx, dz, y in (("cyan", "#00D8FF", -0.24, -0.02, -0.55), ("magenta", "#FF14B4", 0.24, 0.05, -0.75)):
        on = layer == name
        tube = lamp(name, c, 3.4) if on else off(name, c)
        core = lamp("core", "#FFFFFF" if layer == "bolt" else c, 2.6) if layer == "bolt" else off("core", c)
        pts = outline(dx, dz)
        wire([(x, y, z) for x, z in pts], 0.042, tube, closed=True, res=3)
        wire([(x, y - 0.045, z) for x, z in pts], 0.013, core, closed=True, res=2)
        # A pane of tinted glass inside each tube, cut into the same slices.
        pane, pnt, pp = bsdf("pane" + name, "#04101C" if name == "cyan" else "#1A0418", rough=0.12, coat=1.0, emit=c, emit_k=0.0)
        if on:  # the picture inside it: blocks of the signal, some nearly out, some burning
            _, sp = pos_sep(pnt)
            at_, wn = pnt.nodes.new("ShaderNodeCombineXYZ"), pnt.nodes.new("ShaderNodeTexWhiteNoise")
            row = mth(pnt, "FLOOR", mth(pnt, "MULTIPLY", sp.outputs[2], 15.0))
            pnt.links.new(mth(pnt, "FLOOR", mth(pnt, "MULTIPLY", mth(pnt, "ADD", sp.outputs[0], mth(pnt, "MULTIPLY", row, 0.37)), 3.2)), at_.inputs[0])
            pnt.links.new(row, at_.inputs[1])
            pnt.links.new(at_.outputs[0], wn.inputs["Vector"])
            g = mth(pnt, "MULTIPLY_ADD", mth(pnt, "POWER", wn.outputs["Value"], 2.2), 0.85, 0.10)
            pnt.links.new(g, pp.inputs["Emission Strength"])
        zs = sorted({round(v, 4) for t in tears for v in t[:2]} | {-3.0, 3.0})
        for lo, hi in zip(zs, zs[1:]):
            poly = [(x + dx, z + dz) for x, z in B]
            for lim, sg in ((lo, 1), (hi, -1)):  # clip the outline to the slice
                nxt = []
                for (x0, z0), (x1, z1) in zip(poly, poly[1:] + poly[:1]):
                    a, b = (z0 - lim) * sg >= 0, (z1 - lim) * sg >= 0
                    if a:
                        nxt.append((x0, z0))
                    if a != b:
                        t = (lim - z0) / (z1 - z0)
                        nxt.append((x0 + (x1 - x0) * t, lim))
                poly = nxt
                if not poly:
                    break
            if len(poly) > 2 and abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1]))) > 1e-4:
                d = pull((lo + hi) / 2)
                K.meshw("pane", [(x + d, y + 0.06, z) for x, z in poly], [tuple(range(len(poly)))], pane)
    # The wall of bars.
    names = (("dark", "#0C0F26"), ("mid", "#1E2450"))
    mats = [bsdf(n, c, 0.3, 0.3, coat=0.7, coat_rough=0.12)[0] for n, c in names]
    for c, k, on in (("#00C8F0", 1.7, "cyan"), ("#0A58C8", 0.8, "cyan"), ("#FF10A0", 1.9, "magenta"), ("#8A18D8", 0.8, "magenta"), ("#DCE4FF", 1.6, "bolt")):
        mats.append(lamp("bar" + c, c, k) if layer == on else off("bar" + c, c))
    v, f, kinds = [], [], []
    P = 0.062
    for r in range(int(4.6 / P)):
        z = -1.36 + (r + 0.5) * P
        burst = 1.0 if rng.random() < 0.55 else 0.30  # some rows are torn, most hold
        x = -9.0
        while x < 5.2:
            n = rng.choice((1, 1, 2, 3, 5, 9, 14)) * 0.075
            xm = x + n / 2
            here = max(0.0, min(1.0, (xm + 4.4) / 3.6)) ** 1.5
            near_ = math.exp(-((xm - 0.2) / 2.2) ** 2)
            kind, d = (0 if rng.random() < 0.7 else 1), rng.random() ** 3 * 0.35 * here + 0.02
            if rng.random() < burst * here * (0.16 + 0.62 * near_):
                left = 1 / (1 + math.exp((xm - 0.35) * 1.7))
                kind = (2 if rng.random() < 0.55 else 3) if rng.random() < left else (4 if rng.random() < 0.55 else 5)
                if rng.random() < 0.07:
                    kind = 6
                d = rng.uniform(0.05, 0.42)
            k = len(v)
            a, b, lo, hi = x + 0.006, x + n - 0.006, z - P / 2 + 0.007, z + P / 2 - 0.007
            for y in (0.35 - d, 0.8):
                v.extend([(a, y, lo), (b, y, lo), (b, y, hi), (a, y, hi)])
            for q in ((0, 1, 2, 3), (1, 5, 6, 2), (5, 4, 7, 6), (4, 0, 3, 7), (3, 2, 6, 7), (4, 5, 1, 0)):
                f.append(tuple(k + i for i in q))
                kinds.append(kind)
            x += n
    K.meshw("wall", v, f, mats=mats, fmat=kinds)
    pool(-1.38, "#010108", 0.10, 0.35, 5.0)
    area((-2, -5, 5), (0.6, 0, 0), 120, 1.6, "#B8C4FF")
    if layer == "cyan":
        point((-1.3, -1.4, 0.2), 26, "#00D8FF", 0.4)
    if layer == "magenta":
        point((1.5, -1.4, 0.0), 26, "#FF20B0", 0.4)


# ================================================================================================= Neon Pulse


def pulse(layer=None):
    """Neon Pulse (pass): heartbeats in thin glass tube with a white-hot core, one after another across the dark, blue
    into magenta into turquoise, over black water that carries every one of them down in ripples.
    Layers: "line" (the whole tube, low), then "a", "b", "c": the beat's run-in, its peak, and the next beat."""
    lobes("#010108", [((0.4, 1.0, 0.15), 10.0, "#1C0A4C", 0.9)])
    cam((-1.2, -10.9, 1.42), (0.0, 0, 0.0), lens=35, at=(228, 49))
    pool(-0.76, "#02020E", 0.11, 0.16, 2.6)

    def beat(x, at, k):
        g = lambda c, s, a: a * k * math.exp(-(((x - at) - c) / s) ** 2)
        tri = lambda c, s, a: a * k * max(0.0, 1 - abs((x - at) - c) / s)
        return g(-0.52, 0.10, 0.34) + tri(-0.17, 0.075, -0.40) + tri(0.0, 0.115, 2.1) + tri(0.165, 0.095, -1.02) + g(0.50, 0.12, 0.36)

    beats = ((-4.9, 0.42), (-3.2, 0.50), (-1.45, 0.64), (0.25, 0.76), (1.85, 0.56), (3.5, 0.5))
    fz = lambda x: sum(beat(x, c, k) for c, k in beats)
    xs = np.unique(np.concatenate([np.linspace(-9, 6, 1500)] + [c + np.array([-0.245, -0.17, -0.095, 0, 0.115, 0.165, 0.26, 0.07]) for c, _ in beats]))
    stops = [(-9, "#0A2A8A"), (-3.6, "#1C3CFF"), (-2.2, "#7A2CFF"), (-1.45, "#D81CFF"), (-0.9, "#6A3CFF"), (-0.5, "#00B8FF"), (-0.12, "#8A2CFF"), (0.25, "#C81CFF"), (0.7, "#8A2CFF"), (1.15, "#0090FF"), (1.85, "#00DCFF"), (2.8, "#1C6CFF"), (6, "#7A2CFF")]

    def mix(x):
        x = min(max(x, -9), 6)
        a, b = next((a, b) for a, b in zip(stops, stops[1:]) if a[0] <= x <= b[0])
        t = (x - a[0]) / (b[0] - a[0])
        pa, pb = ([int(q[1][i : i + 2], 16) for i in (1, 3, 5)] for q in (a, b))
        return "#" + "".join(f"{int(round(p + (q - p) * t)):02X}" for p, q in zip(pa, pb))

    zone = {"a": (-3.2, -0.55), "b": (-0.55, 1.05), "c": (1.05, 6)}.get(layer)
    cuts = np.linspace(-9, 6, 91)
    for i in range(len(cuts) - 1):
        q = xs[(xs >= cuts[i] - 1e-6) & (xs <= cuts[i + 1] + 1e-6)]
        q = np.unique(np.concatenate([[cuts[i]], q, [cuts[i + 1]]]))
        x = (cuts[i] + cuts[i + 1]) / 2
        c = mix(x)
        fade = min(1, max(0, (x + 4.4) / 3.6)) ** 1.7
        k = 0.8 * fade + 0.02 if layer == "line" else 2.3 * max(fade, 0.10) if zone and zone[0] <= x <= zone[1] else 0
        path = [(t, 0, fz(t)) for t in q]
        wire(path, 0.041, lamp(f"t{i}", c, k, glass=c) if k else off(f"t{i}", c), res=3)
        wire([(x_, -0.041, z_) for x_, _, z_ in path], 0.0105, lamp(f"w{i}", "#FFE8FF", k * 0.8) if k else off(f"w{i}", c), res=1)
    # Light in the air round the great beat, and motes in it.
    halo_wall(6, (0.9, 0.6), 2.4, "#1C0C80", 0.7 if layer == "line" else 0.04, 0.0, core="#5C18B8")
    rng = np.random.default_rng(4)
    pts = np.stack([rng.uniform(-3.2, 4, 220), rng.uniform(-1.5, 3, 220), rng.uniform(-0.9, 2.1, 220)], -1)
    swarm(pts, 0.003 + 0.011 * rng.random(220) ** 3, lamp("mote", "#8C5CFF", 1.8) if layer == "line" else off("mote", "#8C5CFF"))
    area((-3, -5, 5), (0, 0, 0), 30, 1.5, "#D0D8FF")


# ================================================================================================= Event horizon


def _bent(rs, incl, order=0, na=361):
    """How a ring of radius r (in units of the hole's mass) round a black hole looks from far away: for every angle on
    the sky, how far out its light arrives, its path bent by the hole (Schwarzschild; order 1 is the light that went
    under the hole first). Each ring as (angle, distance), solved from the light's own paths."""
    bs = np.concatenate([np.linspace(0.6, 5.19, 260), 5.196 + np.geomspace(1e-4, 34, 700)])
    ph = np.linspace(0, 3 * math.pi, 3000)
    h = ph[1] - ph[0]
    u, du = np.zeros_like(bs), 1 / bs
    U = np.zeros((len(ph), len(bs)))
    dead = np.zeros(len(bs), bool)
    f = lambda q: -q + 3 * q * q
    for i in range(1, len(ph)):
        k1, l1 = du, f(u)
        k2, l2 = du + h / 2 * l1, f(u + h / 2 * k1)
        k3, l3 = du + h / 2 * l2, f(u + h / 2 * k2)
        k4, l4 = du + h * l3, f(u + h * k3)
        u = np.where(dead, u, u + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4))
        du = np.where(dead, du, du + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4))
        dead |= (u > 0.6) | (u < 0)
        U[i] = np.where(u < 0, 0, u)
    al = np.linspace(0, math.tau, na)
    g = np.arccos(np.clip(np.cos(al) / np.sqrt(np.cos(al) ** 2 + 1 / math.tan(incl) ** 2), -1, 1))
    want = g if order == 0 else math.tau - g
    out = np.zeros((len(rs), na))
    for j, w in enumerate(want):
        row = np.array([U[min(int(w / h), len(ph) - 1)]])[0]
        for i, r in enumerate(rs):
            t = 1 / r
            # u falls as the path passes further out: the last crossing going outwards.
            k = np.nonzero((row[:-1] >= t) & (row[1:] < t))[0]
            if len(k):
                k = k[-1]
                out[i, j] = bs[k] + (bs[k + 1] - bs[k]) * (row[k] - t) / max(row[k] - row[k + 1], 1e-12)
            else:
                out[i, j] = np.nan
    # The hole's own numbers come in steps; the light's paths don't.
    ker = np.exp(-((np.arange(-7, 8) / 3.0) ** 2))
    ker /= ker.sum()
    for i in range(len(rs)):
        if np.isfinite(out[i]).all():
            q = out[i, :-1]
            q = np.convolve(np.concatenate([q[-7:], q, q[:7]]), ker, "valid")
            out[i] = np.append(q, q[0])
    return al, out


def horizon(layer=None):
    """Event horizon (new, A): a black hole wearing its own light. The disc is hundreds of threads of hot gas, and each
    thread is laid where its light would really arrive (the paths round the hole are solved, not drawn), so the far
    side of the disc rises over the top and the underside shows below. Stars and a violet cloud behind.
    Layers: "disc" (every thread, low), "a", "b", "c" (bright knots chasing round), "sky"."""
    lobes("#010106", [((0.3, 1.0, 0.2), 4.0, "#12062E", 0.9)])
    cam((0, -40, 0), (0, 0, 0), lens=100, at=(245, 55))
    M = 0.33  # one mass, in scene units: the shadow is 5.2 of them
    tilt = Matrix.Rotation(math.radians(-17), 4, "Y")
    rng = np.random.default_rng(17)
    incl = math.radians(80)
    rs = np.sort(np.concatenate([np.linspace(6.0, 12, 60), np.linspace(12, 20, 52)]))
    rs = rs + rng.normal(size=len(rs)) * 0.07
    lit = layer in ("disc", "a", "b", "c")
    heat = [(6, "#FFE2B8"), (7.2, "#FFB468"), (9.0, "#FF7E34"), (11.5, "#F0503C"), (14, "#C83C78"), (17, "#8A34B8"), (20, "#5A28C0"), (26, "#3A18A0")]

    def hot(r):
        for (a, ca), (b, cb) in zip(heat, heat[1:]):
            if r <= b:
                t = max(0, (r - a) / (b - a))
                q = [int(ca[i : i + 2], 16) * (1 - t) + int(cb[i : i + 2], 16) * t for i in (1, 3, 5)]
                return "#" + "".join(f"{int(x):02X}" for x in q)
        return heat[-1][1]

    for order in (0, 1):
        rr = rs if order == 0 else rs[::3]
        al, bb = _bent(rr, incl, order)
        for i, r in enumerate(rr):
            b = bb[i]
            ok = np.isfinite(b)
            if ok.sum() < 40:
                continue
            a, q = al[ok], b[ok] * M
            # Angle 0 is the near side of the disc, below; up the picture is z.
            x, z = np.sin(a) * q, -np.cos(a) * q
            depth = -0.75 * np.cos(a) + (0.5 if order else 0) + rng.uniform(-0.1, 0.1)
            pts = [tilt @ Vector((x[k], depth[k], z[k])) for k in range(len(a))]
            c = hot(r)
            # The side turning towards the viewer is the brighter one (the left, by the name: kept in hand).
            w = rng.uniform(0.35, 1.25) * (1.15 if r < 9 else 0.85) * (0.8 if order else 1.0)
            k = 0.0
            if layer == "disc":
                k = {0: 0.42, 1: 0.36}[order] * (1.45 - 0.05 * r) * rng.uniform(0.10, 1.5) ** 1.8
            # Gas, not metal: it gives no highlight back to the lamps that light the rocks.
            m = bsdf(f"h{order}{i}", c if layer == "disc" else "#020104", rough=1.0, spec=0.0, emit=c, emit_k=k, glow=0.25 * k)[0]
            _calm(m)
            rad = 0.75 + 0.45 * np.cos(a - math.pi / 2 - 0.2)
            whole = bool(ok.all())  # (a thread that goes all the way round is joined up: no seam at the near side)
            wire(pts[:-1] if whole and (pts[0] - pts[-1]).length < 1e-4 else pts, 0.030 * w * (1 + r / 30), m, radii=rad, res=1, closed=whole)
            if layer in ("a", "b", "c") and order == 0:
                ph = "abc".index(layer) / 3 * math.tau
                hotm = lamp(f"k{i}", c, 1.1, glow=0.6)
                _calm(hotm)
                for n in range(2):
                    c0 = (ph + n * math.pi - r * 0.17 + rng.normal() * 0.22) % math.tau
                    d = (a - c0 + math.pi) % math.tau - math.pi
                    sel = np.nonzero(np.abs(d) < rng.uniform(0.18, 0.42))[0]
                    if whole:  # (the last point is the first one again: two in one place would kink the knot)
                        sel = sel[sel < len(a) - 1]
                    sel = sel[np.argsort(d[sel])]
                    if len(sel) > 4 and np.all((np.diff(sel) % len(a)) <= 2) and rng.random() < 0.6:
                        L = len(sel)
                        wire([pts[s] + Vector((0, -0.15, 0)) for s in sel], 0.032 * w, hotm, radii=np.sin(np.linspace(0, math.pi, L)) + 0.02, res=1)
    # The shadow itself, and the thin ring of light that circled it.
    black = bsdf("shadow", "#000000", rough=1.0, spec=0.0)[0]
    cyl((0, 0.2, 0), 5.0 * M, 0.02, black, (math.pi / 2, 0, 0), 128)
    ring = [Vector((5.23 * M * math.cos(t), -0.05, 5.23 * M * math.sin(t))) for t in np.linspace(0, math.tau, 160, endpoint=False)]
    wire(ring, 0.022, lamp("photon", "#FFC890", 2.2, glow=0.9) if layer == "disc" else off("photon", "#FFD8A0"), closed=True)
    # Behind: a cloud of violet dust on a wall, and stars.
    sky(12, [(0.0, "#010106"), (0.40, "#260A5C"), (0.75, "#6A1CA0"), (1.0, "#E05CC8")], 0.22, 0.34, 4.0, 1.9 if layer == "sky" else 0.25, -7, 2, 2.6)
    halo_wall(11.5, (0.2, 0.0), 4.4, "#2A0878", 0.55 if layer == "sky" else 0.05, 0.0, 0.0, 1.8, core="#8C24B0")
    # Rocks torn loose, falling in past the viewer, their lit sides towards the disc.
    rk, rnt, rp = bsdf("debris", "#4A3A4C", rough=0.75)
    bump(rnt, rp, noise(rnt, pos_sep(rnt)[0], 7.0, 8.0, 0.65), 1.0, 0.05)
    for i in range(60):
        big = i < 7
        a = rng.uniform(-0.75, -0.05) if big else rng.uniform(-1.1, 0.7)
        d = rng.uniform(2.9, 3.9)
        q = tilt @ Vector((d * math.cos(a), rng.uniform(-4, -2), d * math.sin(a) * 0.62 - 0.1))
        s = rng.uniform(0.09, 0.24) if big else 0.012 + 0.05 * rng.random() ** 3
        put(K.rock_mesh(i % 9, 1.0), q, (s, s * 0.8, s * 0.7), tuple(rng.uniform(0, 3, 3)), rk)
    point((1.2, -3.4, 0.2), 160, "#FF9A50", 0.5)
    area((5, -7, -3), (3, -3, -1.5), 60, 1.0, "#9C5CFF")
    pts = np.stack([rng.uniform(-13, 7, 700), np.full(700, 11.0), rng.uniform(-4, 4, 700)], -1)
    st = lamp("star", "#CFC8FF", 2.0 if layer == "sky" else 0.4, glow=0.0)
    swarm(pts, 0.006 + 0.026 * rng.random(700) ** 4, st)


def _blade(p, d, L, w0, w1, t):
    """One blade of ice: a flat outline with a ridge standing along its middle, front and back, so it has facets."""
    n = (-d[1], d[0])
    q = (p[0] + d[0] * L, p[1] + d[1] * L)
    tip = (p[0] + d[0] * (L + w1 * 3.2), p[1] + d[1] * (L + w1 * 3.2))
    rim = [(p[0] - n[0] * w0, p[1] - n[1] * w0), (q[0] - n[0] * w1, q[1] - n[1] * w1), tip, (q[0] + n[0] * w1, q[1] + n[1] * w1), (p[0] + n[0] * w0, p[1] + n[1] * w0)]
    v = [(x, y, 0.0) for x, y in rim] + [(p[0], p[1], t), (q[0], q[1], t), (p[0], p[1], -t), (q[0], q[1], -t)]
    f = [(0, 1, 6, 5), (1, 2, 6), (2, 3, 6), (3, 4, 5, 6)]
    return v, f + [tuple(8 if i == 6 else 7 if i == 5 else i for i in g[::-1]) for g in f]


def _gem(h, r, tip, rng, mat, edge, M):
    """A cut crystal and the bright line along each of its edges."""
    ob = _crystal(h, r, tip, rng, mat)
    ob.modifiers.clear()
    ob.matrix_world = M
    v = [M @ q.co for q in ob.data.vertices]
    n = 6
    w = max(0.0035, r * 0.011)
    for i in range(n):
        k = (i + 1) % n
        wire([v[n + i], v[2 * n + i]], w, edge, res=1)
        wire([v[n + i], v[n + k]], w * 0.8, edge, res=1)
        wire([v[i].lerp(v[n + i], 0.25), v[n + i]], w, edge, radii=[0.1, 1], res=1)
        wire([v[2 * n + i], v[2 * n + k]], w * 0.8, edge, res=1)
    return ob


SCENES = {
    "card-art.tier.surge": (surge, ["through", "spray"]),
    "card-art.dots": (dots, ["all", "a", "b", "c"]),
    "card-art.tier.charge": (charge, ["core", "a", "b"]),
    "card-art.emerald": (emerald, ["heart", "edge"]),
    "card-art.frost": (frost, ["light", "a", "b", "c"]),
    "card-art.static": (static, ["bolt", "cyan", "magenta"]),
    "card-art.neon-pulse": (pulse, ["line", "a", "b", "c"]),
    "card-art.event-horizon": (horizon, ["sky", "disc", "a", "b", "c"]),
}
# K.develop's settings, where a scene needs its own.
# The shine pass (25 Dec 2026): developed by shop_shine.develop, with a layer's glints (card x, y, size, colour, core).
SHINE = {
    "card-art.tier.charge": {
        "look": dict(ev=0.0, bloom=0.30, start=0.95, sat=1.12, clarity=0.4, pop=0.4, quiet=[(76, 30, 252, 49, 9, 0.45)]),
        "glints": {"core": [(231, 28, 7, "#90FFC8", 0.6)]},
    },
    "card-art.circuit": {"look": dict(bloom=0.5, start=0.7, sat=1.2, clarity=0.45, pop=0.5)},
    "card-art.dots": {"look": dict(ev=0.2, bloom=0.6, start=0.6, sat=1.12, clarity=0.4, pop=0.4)},
    "card-art.emerald": {"look": dict(bloom=0.5, start=0.7, sat=1.2, clarity=0.45, pop=0.6)},
    "card-art.frost": {"look": dict(bloom=0.5, start=0.7, sat=1.2, clarity=0.45, pop=0.5)},
    "card-art.static": {"look": dict(bloom=0.5, start=0.6, sat=1.2, clarity=0.3, pop=0.4)},
    "card-art.neon-city": {"look": dict(ev=0.6, bloom=0.7, start=0.5, sat=1.2, clarity=0.3, pop=0.4)},
    "card-art.lava": {"look": dict(bloom=0.6, start=0.7, sat=1.15, clarity=0.45, pop=0.5)},
    "card-art.neon-pulse": {"look": dict(ev=-0.2, bloom=0.9, start=0.4, sat=1.2, clarity=0.2, pop=0.4)},
    "card-art.grid": {"look": dict(ev=0.0, bloom=0.7, start=0.5, sat=1.15, clarity=0.3, pop=0.4)},
    "card-art.tier.surge": {"look": dict(ev=0.3, bloom=0.6, start=0.65, sat=1.2, clarity=0.3, pop=0.4)},
    "card-art.event-horizon": {"look": dict(ev=0.2, bloom=0.5, start=0.7, sat=1.15, clarity=0.35, pop=0.4)},
    "card-art.maple-dusk": {"look": dict(ev=0.1, bloom=0.4, start=0.8, sat=1.12, clarity=0.4, pop=0.4)},
}

LOOK = {
    "card-art.dots": {"bloom": 0.34, "start": 0.55, "sat": 1.12},
    "card-art.neon-pulse": {"bloom": 0.42, "start": 0.5, "sat": 1.12},
}
