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
import studio
from shop_kit import area, ball, bolt_outline, box, bsdf, bump, cam, cyl, grid_mesh, hexc, lamp, lathe, link, lobes, mth, noise, off, point, pos_sep, prism, put, ramp, spot, voronoi, wire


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
    """Dots (starter): every dot is a glass bead now, threaded on two strings that wind round each other, magenta and
    blue, with small beads for rungs, over a black mirror. It comes in from the far dark on the left and passes close by
    on the right. Layers: "all" (every bead, low), then "a", "b", "c": bright beads travelling along the strings."""
    lobes("#010108", [((0.2, -0.4, 1.0), 5.0, "#22255A", 0.8), ((-0.6, 0.6, 0.5), 10, "#5A1450", 0.8), ((0.8, 0.5, 0.4), 10, "#0E4A78", 0.8)])
    cam((0.2, -9.8, 1.5), (3.0, 0, 0.0), lens=40, at=(236, 47))
    pool(-1.5, "#020210", 0.05)
    ax = Vector((1.0, -0.36, 0.05)).normalized()
    side = ax.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(ax)
    R = 1.12
    at = lambda s, a: Vector((3.0, 0, 0)) + ax * s + side * (R * math.cos(a)) + up * (R * math.sin(a))
    cols = (("#FF0A86", "#FF2A9A"), ("#0A78FF", "#19A8FF"))
    mats = {}

    def mat(which, k):
        key = (which, k)
        if key not in mats:
            c = cols[which][0]
            # Coloured glass: deep in the middle, brighter where its edge gathers the light; lit, it glows from inside.
            m, nt, p = bsdf(f"bead{key}", ("#C80468", "#0450C8")[which], rough=0.05, coat=1.0, spec=0.9, emit=c, emit_k=1.0, glow=0.22 * k)
            lw = nt.nodes.new("ShaderNodeLayerWeight")
            lw.inputs[0].default_value = 0.45
            nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MULTIPLY_ADD", lw.outputs["Facing"], 1.5, 0.30), k), p.inputs["Emission Strength"])
            mats[key] = m
        return mats[key]

    step = 0.215
    n = 74
    for i in range(n):
        s = -11.4 + i * step
        a = s * 0.98 + 0.5
        fade = min(1.0, max(0.0, (s + 4.6) / 3.6))
        for w in (0, 1):
            k = 0.0
            if layer == "all":
                k = round(0.55 * fade * fade, 2)
            elif layer and (i // 2) % 3 == "abc".index(layer):
                k = round(1.3 * fade * fade, 2)
            ball(at(s, a + w * math.pi), 0.158, mat(w, k), seg=24)
        if i % 3 == 0:  # a rung: beads from one string to the other, half in each colour
            for j in range(1, 10):
                f = j / 10
                p = at(s, a).lerp(at(s, a + math.pi), f)
                k = round(0.5 * fade * fade, 2) if layer == "all" else 0.0
                ball(p, 0.062, mat(0 if f < 0.5 else 1, k), seg=12)
            wire([at(s, a), at(s, a + math.pi)], 0.014, mat(1, 0.0), res=1)
    area((3.4, -4, 5), (3.4, 0, 0), 150, 1.2, "#E8ECFF")
    area((8, 3, 3), (3.4, 0, 0), 420, 1.0, "#5CA8FF", size_y=4)
    spot((5.5, -6, 1.2), (3.6, 0, 0), 260, "#FF8CD0", 28)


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
    """Charge (earned): one orb, held high over the generator that made it. A stack of glazed insulators and a copper
    ring on a stepped stone base, three steel horns bent round a glass sphere of light, a stormy valley behind.
    Layers: "core" (the orb, and all it lights), "a" and "b" (two sets of lightning, taken in turn)."""
    lobes("#000606", [((0.2, 1, 0.45), 6.0, "#0A4A46", 0.9), ((-0.5, -0.3, 1.0), 6.0, "#1C5A58", 0.5)])
    cam((-2.2, -11.2, 0.35), (0, 0, 1.25), lens=33, at=(237, 58))
    core = layer == "core"
    TOP = Vector((0, 0, 2.62))
    sky(16, [(0.0, "#000807"), (0.45, "#04302E"), (1.0, "#12A08E")], 0.15, 0.40, 3.2, 0.7 if core else 0.32 if layer else 0.2, -16, 6, 1.6, 3.0)
    stone, snt, sp = bsdf("stone", "#3C6664", rough=0.6)
    bump(snt, sp, noise(snt, pos_sep(snt)[0], 5.0, 8.0), 0.5, 0.05)
    steel, _, _ = bsdf("steel", "#7FA8A6", 1.0, 0.26)
    glaze, _, _ = bsdf("glaze", "#0F6A66", rough=0.12, coat=1.0)
    copper, _, _ = bsdf("copper", "#C98A4A", 1.0, 0.22)
    # The base, stepped, with buttresses.
    for r, z, h in ((2.3, -1.55, 0.5), (1.85, -1.1, 0.5), (1.45, -0.65, 0.5)):
        cyl((0, 0, z), r, h, stone, seg=12, bevel=0.05, smooth=False)
    for i in range(6):
        a = i / 6 * math.tau + 0.26
        box((1.75 * math.cos(a), 1.75 * math.sin(a), -0.85), (0.8, 0.34, 1.3), stone, 0.05, (0, -0.35, a))
    # The insulators: a column of glazed skirts.
    prof = [(0.0, -0.45)]
    for i in range(5):
        z = -0.42 + i * 0.25
        r = 0.98 - i * 0.07
        prof += [(0.46, z), (r, z + 0.02), (r + 0.03, z + 0.07), (0.50, z + 0.17)]
    prof += [(0.46, 0.9), (0.0, 0.9)]
    lathe(prof, glaze, sharp=70)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.86, minor_radius=0.21, major_segments=96, minor_segments=32, location=(0, 0, 0.98))
    bpy.context.object.data.shade_smooth()
    bpy.context.object.data.materials.append(copper)
    for i in range(44):  # its windings
        a = i / 44 * math.tau
        c = Vector((0.86 * math.cos(a), 0.86 * math.sin(a), 0.98))
        ring = [c + (Vector((math.cos(a), math.sin(a), 0)) * math.cos(t) + Vector((0, 0, 1)) * math.sin(t)) * 0.225 for t in np.linspace(0, math.tau, 14, endpoint=False)]
        wire(ring, 0.022, copper, closed=True, res=1)
    # The three horns.
    for i in range(3):
        a = i / 3 * math.tau - 0.62
        d = Vector((math.cos(a), math.sin(a), 0))
        t = np.linspace(0, 1, 26)
        pts = [d * (0.95 + 0.95 * math.sin(math.pi * min(x * 0.86, 1)) ** 0.9) + Vector((0, 0, 0.75 + 2.75 * x)) for x in t]
        wire(pts, 0.15, steel, radii=1.0 - 0.86 * t, res=5)
        ball(pts[-1], 0.05, steel, seg=16)
    # The orb: glass, and the light in it.
    R = 0.98
    if layer:
        k = 1.0 if core else 0.22
        m, nt, p = bsdf("plasma", "#063A38", rough=0.1, coat=1.0, emit="#19F5D0", emit_k=1.0)
        pos, _ = pos_sep(nt)
        p.inputs["Base Color"].default_value = hexc("#022A28")
        web = mth(nt, "POWER", mth(nt, "SUBTRACT", 1.0, mth(nt, "MULTIPLY", voronoi(nt, pos, 2.1, "DISTANCE_TO_EDGE"), 5.0)), 3.0)
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs[0].default_value = 0.35
        body = mth(nt, "ADD", mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", web, 0.0), 1.5), mth(nt, "ADD", 0.10, mth(nt, "MULTIPLY", lw.outputs["Facing"], 0.5)))
        nt.links.new(mth(nt, "MULTIPLY", body, k), p.inputs["Emission Strength"])
        studio._glow(m, "#19F5D0", 0.55 * k)
        ball(TOP, R, m, seg=96)
        point(TOP + Vector((0, -1.5, 0.2)), 260 * k, "#22FFD8", 0.7)
        point(TOP + Vector((0, 0, -1.4)), 160 * k, "#22FFD8", 0.4)
        point(TOP + Vector((0.6, 1.8, 0.8)), 700 * k, "#12D8C0", 0.6)
    else:
        ball(TOP, R, off("orb", "#19F5D0"), seg=96)
    if layer in ("a", "b"):
        rng = np.random.default_rng(4 if layer == "a" else 19)
        hot = lamp("arc", "#20FFD8", 2.4, glow=0.9)
        dim = lamp("arc2", "#10DCC0", 1.5, glow=0.6)
        ends = [(-4.6, 1.5, 4.6), (3.2, 1.0, 4.6), (4.2, 0.8, 2.2), (-3.1, 0.6, 1.9), (1.2, 0.5, 5.0), (-1.7, 0.5, 5.0), (3.4, 0.3, 0.4)]
        for j, e in enumerate(ends):
            if (j % 2 == 0) != (layer == "a"):
                continue
            d = (Vector(e) - TOP).normalized()
            pts = _arc(TOP + d * R * 0.96, e, rng)
            wire(pts, 0.034, hot, radii=np.linspace(1.2, 0.35, len(pts)), res=2)
            for q in (9, 17, 23):
                b = pts[q] + Vector((rng.normal() * 1.1, 0.2, rng.normal() * 0.9))
                br = _arc(pts[q], b, rng, n=4)
                wire(br, 0.016, dim, radii=np.linspace(1, 0.3, len(br)), res=1)
    # The valley: sharp hills behind, darker the nearer they are to the name.
    hill, hnt, hp = bsdf("hill", "#0A2422", rough=0.9)
    rng = np.random.default_rng(12)
    for row, (y, h, z) in enumerate(((9.0, 3.4, -1.8), (6.0, 2.0, -1.9))):
        xs = np.linspace(-26, 22, 220)
        zz = sum(np.abs(np.sin(xs * f + rng.uniform(0, 9))) ** 1.4 * a for f, a in ((0.31, 1.0), (0.83, 0.45), (2.1, 0.18), (5.3, 0.07)))
        pts = [(x, z + h * q * (0.45 + 0.55 * min(1, max(0, (x + 9) / 9)))) for x, q in zip(xs, zz)]
        prism([(xs[0], -6)] + [(xs[-1], -6)] + pts[::-1], 0, 0.4, hill, loc=(0, y, 0), rot=(math.pi / 2, 0, 0))
    pool(-1.8, "#010A0A", 0.12, 0.25, 1.6)
    area((-4, -6, 5), (0, 0, 0.6), 420, 2.0, "#CFFFF6")
    area((4.5, 2.5, 3), (0, 0, 0.8), 420, 1.0, "#3CFFE0", size_y=4)


# ================================================================================================= Surge


def surge(layer=None):
    """Surge (earned): a wave, seen from inside its reach as it curls. The face is glassy and lit through from behind,
    foam streaks climb it, the lip throws forward and breaks into spray. Layers: "through" (the sun through the wave's
    wall), "spray" (the foam and drops caught by it)."""
    rng = np.random.default_rng(7)
    thr, spr = layer == "through", layer == "spray"
    lobes("#020A1E", [((0.7, 0.6, 0.5), 5.0, "#1E6AB0", 0.9), ((-0.6, 0.5, 0.5), 6.0, "#0A2A66", 0.7), ((0.2, -0.5, 1.0), 6, "#4F8FD0", 0.45)])
    cam((-4.6, -10.2, 1.6), (0.75, 0.0, 1.5), lens=37, at=(236, 57))
    sky(38, [(0.0, "#01060F"), (0.5, "#062A56"), (1.0, "#2A78B0")], 0.07, 0.40, 3.4, 0.6 if thr else 0.25, -24, 14, 0.8, 5.0)
    # The wave's section, from the trough in front, up its hollow face and over the lip; it travels to the left (-x).
    # curl 0: a swell; curl 1: the lip thrown right over.
    def section(u, curl):
        # An angle that winds as the face climbs: flat, vertical, then over and down.
        ang = -0.05 + (math.pi * (0.60 + 0.92 * curl)) * u**1.35
        return ang

    nu, nv = 150, 150
    v = np.linspace(0, 1, nv)
    u = np.linspace(0, 1, nu)
    X, Y, Z = (np.zeros((nv, nu)) for _ in range(3))
    for j, q in enumerate(v):
        y = -1.6 + 15.0 * q
        curl = 1.0 / (1 + math.exp((y - 5.2) * 0.75))
        big = 1.0 - 0.32 * q
        ang = section(u, curl)
        ds = (7.4 * big) * np.where(u < 0.35, 1.25, 1.0 - 0.45 * (u - 0.35)) / nu
        x = np.cumsum(np.cos(ang) * ds)
        z = np.cumsum(np.sin(ang) * ds)
        k = int(nu * 0.42)
        X[j] = x - x[k] + 2.3 + 0.10 * y + 0.25 * math.sin(y * 0.8)
        Y[j] = y + 0.18 * np.sin(u * 7 + y)
        Z[j] = z - 0.05
    m, nt, p = bsdf("water", "#06486E", rough=0.09, coat=1.0, coat_rough=0.03, spec=0.8)
    t = np.repeat(u[None], nv, 0)
    ob = grid_mesh("wave", X, Y, Z, m)
    paint(ob, "u", t)
    paint(ob, "v", np.repeat(v[:, None], nu, 1))
    U, V = attr(nt, "u"), attr(nt, "v")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(mth(nt, "MULTIPLY", U, 1.6), comb.inputs[0])
    nt.links.new(mth(nt, "MULTIPLY", V, 26.0), comb.inputs[1])
    streak = noise(nt, comb.outputs[0], 3.0, 7.0, 0.62, 0.6)
    fine = noise(nt, pos_sep(nt)[0], 7.0, 6.0)
    foam = mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", mth(nt, "ADD", streak, mth(nt, "MULTIPLY", U, 0.17)), 0.62), 9.0)
    foam = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", foam, 0.0), 1.0)
    body = ramp(nt, [(0.0, "#021A38"), (0.35, "#04496E"), (0.62, "#0BA0B4"), (0.85, "#35E0DA"), (1.0, "#C8FFF8")], U)
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(foam, mix.inputs[0])
    nt.links.new(body, mix.inputs[6])
    mix.inputs[7].default_value = hexc("#E6FBFF")
    nt.links.new(mix.outputs[2], p.inputs["Base Color"])
    nt.links.new(mth(nt, "MULTIPLY_ADD", foam, 0.5, 0.08), p.inputs["Roughness"])
    bump(nt, p, mth(nt, "ADD", mth(nt, "MULTIPLY", streak, 0.8), mth(nt, "MULTIPLY", fine, 0.4)), 0.5, 0.12)
    if thr:  # the wall glows where it is thin: the upper face, most where it turns over
        g = mth(nt, "MULTIPLY", mth(nt, "SINE", mth(nt, "MULTIPLY", mth(nt, "POWER", U, 1.5), math.pi)), mth(nt, "MULTIPLY_ADD", streak, -1.3, 1.25))
        nt.links.new(ramp(nt, [(0.0, "#003C90"), (0.45, "#00A8B8"), (0.8, "#10E8D0"), (1.0, "#6AFFE4")], U), p.inputs["Emission Color"])
        nt.links.new(mth(nt, "MULTIPLY", g, 0.42), p.inputs["Emission Strength"])
    # The sea round it.
    sm, snt, sp = bsdf("sea", "#04203E", rough=0.1, coat=1.0, spec=0.8)
    bump(snt, sp, noise(snt, pos_sep(snt)[0], 1.1, 9.0, 0.6), 0.9, 0.35)
    xs, ys = np.meshgrid(np.linspace(-26, 16, 160), np.linspace(-9, 40, 160))
    zs = 0.10 * np.sin(xs * 1.1 + ys * 0.5) + 0.07 * np.sin(xs * 2.3 - ys * 1.3)
    # The swell the wave is thrown up from, heaped against its back.
    zs = zs + 1.35 * np.exp(-(((xs - 4.6 - 0.1 * ys) / 1.55) ** 2)) / (1 + np.exp(-(ys + 0.9) * 3.5))
    grid_mesh("sea", xs, ys, zs - 0.12, sm)
    # Foam on the lip, spray off it, drops falling into the hollow, and the boil where it lands.
    fm, fnt, fp = bsdf("foam", "#D4F0F8", rough=0.55, sheen=0.3)
    if spr:
        fp.inputs["Emission Color"].default_value = hexc("#8FE8FF")
        fp.inputs["Emission Strength"].default_value = 0.28
    bump(fnt, fp, noise(fnt, pos_sep(fnt)[0], 16.0, 8.0, 0.7), 1.0, 0.05)
    cs, rs, ds_, dr = [], [], [], []
    for _ in range(4200):  # the lip: heads of foam, heaped along its edge and thinning back up the crest
        j = int(rng.beta(1.0, 2.2) * (nv - 1))
        curl = 1.0 / (1 + math.exp((Y[j, 0] - 5.2) * 0.75))
        back = rng.exponential(5.0) * (0.4 + curl)
        i = max(int(nu * 0.72), nu - 1 - int(back))
        near_ = 1 + 0.35 * (j < 10)
        cs.append(np.array([X[j, i], Y[j, i], Z[j, i]]) + rng.normal(size=3) * (0.03, 0.05, 0.04))
        rs.append(rng.uniform(0.022, 0.08) * math.exp(-back / 26) * (0.45 + 0.55 * curl) * near_)
    for _ in range(900):  # and down the near edge, where the curl is seen end on
        i = int(nu * (0.62 + 0.38 * rng.beta(2.2, 1.0)))
        cs.append(np.array([X[0, i], Y[0, i], Z[0, i]]) + rng.normal(size=3) * 0.025)
        rs.append(rng.uniform(0.012, 0.06) * (i / nu) ** 3)
    for _ in range(5200):  # the boil where it lands, low and wide
        y = -2.2 + rng.beta(1, 1.6) * 7
        x = X[0].min() + 0.55 + 0.10 * y + rng.normal() * 0.95
        cs.append((x, y, 0.02 + 0.10 * math.sin(x * 1.1 + y * 0.5) - 0.12 + abs(rng.normal()) * 0.05))
        rs.append(rng.uniform(0.008, 0.042))
    for _ in range(2600):  # spray: off the crest on the wind, and out of the boil
        if rng.random() < 0.6:
            j = int(rng.beta(1.0, 1.8) * (nv - 1))
            i = int(nu * rng.uniform(0.64, 0.98))
            h = rng.exponential(0.32)
            c = np.array([X[j, i], Y[j, i], Z[j, i]]) + np.array([rng.normal() * 0.2 + h * 0.5, rng.normal() * 0.2, h * 0.9])
        else:
            h = rng.exponential(0.3)
            c = np.array([X[0].min() + 0.3 + rng.normal() * 0.6, -1.5 + rng.normal() * 0.8, h])
        ds_.append(c)
        dr.append(rng.uniform(0.005, 0.022) * math.exp(-h * 0.6))
    swarm(cs, rs, fm, sub=2)
    swarm(ds_, dr, fm)
    # The sun, low behind the wave.
    area((7, 9, 5.0), (1, 0, 1.6), 420 if thr else 200, 3.0, "#8FE4FF", glossy=False)
    area((-4, -6, 7), (1, 0, 1.6), 260, 3.0, "#CDE8FF", glossy=False)
    if spr:
        area((-1.0, 3.5, 5.0), (0.5, -1, 2.4), 420, 1.2, "#A8F4FF", glossy=False)
    if thr:
        point((1.6, 1.0, 1.4), 60, "#3CFFE8", 0.5)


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
    """Emerald (shop): a crown of cut crystals bursting from black rock at the water's edge, each face its own green,
    doubled in the water. Layers: "heart" (the light low inside the cluster), "edge" (a cold light along the cut
    edges, which the glint runs over)."""
    heart, edge = layer == "heart", layer == "edge"
    lobes("#010604", [((-0.6, -0.5, 0.8), 6.0, "#CFFFE0", 0.8), ((0.9, 0.2, 0.4), 12.0, "#8CFFB8", 1.2), ((0.3, 1.0, 0.2), 14.0, "#0A5A2C", 0.8), ((-0.9, 0.3, 0.2), 14, "#D8FFE8", 0.6)])
    cam((-1.2, -9.8, 1.35), (0, 0, 1.18), lens=33, at=(240, 56))
    rng = np.random.default_rng(21)
    m, nt, p = bsdf("emerald", "#12E060", rough=0.03, coat=1.0, transmission=0.55, ior=1.5, spec=0.7)
    _, sep = pos_sep(nt)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = 0.4
    nt.links.new(ramp(nt, [(0.0, "#014A20"), (0.45, "#04A046"), (1.0, "#2CF07C")], mth(nt, "DIVIDE", sep.outputs[2], 3.2)), p.inputs["Base Color"])
    if heart:
        k = mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "DIVIDE", sep.outputs[2], 2.6)), 0.0)
        nt.links.new(mth(nt, "MULTIPLY", mth(nt, "POWER", k, 1.6), 0.4), p.inputs["Emission Strength"])
        p.inputs["Emission Color"].default_value = hexc("#10F050")
    spots = [(0.0, 0.0, 3.15, 0.56, 0.02, 0.0), (0.72, -0.25, 2.45, 0.42, 0.30, 0.02), (-0.72, -0.2, 2.3, 0.42, -0.34, 0.03), (0.35, -0.75, 1.65, 0.36, 0.17, -0.3), (-0.38, -0.8, 1.45, 0.33, -0.22, -0.32),
             (1.35, -0.2, 1.75, 0.34, 0.62, 0.0), (-1.38, -0.15, 1.6, 0.33, -0.66, 0.0), (0.95, -0.85, 1.12, 0.27, 0.5, -0.4), (-1.0, -0.85, 1.05, 0.26, -0.5, -0.42), (0.45, 0.6, 2.7, 0.44, 0.22, 0.22),
             (-0.55, 0.6, 2.55, 0.42, -0.24, 0.24), (1.85, -0.35, 1.05, 0.23, 0.95, -0.1), (-1.9, -0.3, 0.95, 0.22, -0.98, -0.1), (0.0, -1.2, 0.85, 0.24, 0.05, -0.62), (1.4, 0.7, 2.0, 0.36, 0.55, 0.2), (-1.3, 0.7, 1.85, 0.34, -0.5, 0.2)]
    for x, y, h, r, lx, ly in spots:
        ob = _crystal(h + 0.3, r, r * 1.75, rng, m)
        ob.location = (x * 0.92, y, -0.28)
        ob.rotation_euler = (-ly, lx, rng.uniform(0, 1))
    # Loose shards in the air and on the rock.
    for _ in range(16):
        a = rng.uniform(0.1, math.pi - 0.1)
        d = rng.uniform(1.9, 3.4)
        ob = _crystal(rng.uniform(0.12, 0.3), rng.uniform(0.03, 0.065), 0.07, rng, m)
        ob.location = (d * math.cos(a) * 0.95, rng.uniform(-0.8, 0.8), 0.7 + d * math.sin(a) * 0.72)
        ob.rotation_euler = tuple(rng.uniform(-1.2, 1.2, 3))
    rock, rnt, rp = bsdf("rock", "#0E1512", rough=0.45, coat=0.5, coat_rough=0.2)
    bump(rnt, rp, noise(rnt, pos_sep(rnt)[0], 6.0, 8.0), 0.6, 0.05)
    for i in range(46):
        a = rng.uniform(0, math.tau)
        d = rng.uniform(1.0, 2.9)
        s = rng.uniform(0.22, 0.6) * (1.25 - d / 4)
        put(K.rock_mesh(i, 1.0), (d * math.cos(a) * 1.15, d * math.sin(a) * 0.62 - 0.1, -0.14 + 0.1 * (2.4 - d)), (s * 1.3, s, s * 0.8), tuple(rng.uniform(0, 3, 3)), rock)
    pool(-0.2, "#010805", 0.05, 0.22, 2.2)
    if heart:
        point((0, -0.35, 0.3), 45, "#30FF50", 0.35)
        point((0, -1.7, 0.35), 26, "#48FF60", 0.3)
        point((0, 1.8, 1.4), 90, "#20FF70", 0.6)
    area((-3.6, -4.5, 5.2), (0, 0, 1.4), 240, 2.0, "#F0FFF6")
    area((4.2, 2.0, 3.4), (0, 0, 1.4), 300, 1.0, "#A8FFD0", size_y=3.5)
    if edge:
        area((3.4, -2.6, 3.8), (0.2, 0, 1.6), 260, 0.5, "#E4FFF0", size_y=3.0)
        area((-3.8, 1.8, 2.2), (0, 0, 1.6), 240, 0.5, "#D0FFE4", size_y=3.5)


# ================================================================================================= Frost


def _flake():
    """One arm of the snowflake along +y, flat: a rib, plates and side branches at sixty degrees. Pairs (outline)."""
    arm = []
    c60, s60 = math.cos(math.pi / 3), math.sin(math.pi / 3)

    def blade(p, d, L, w0, w1):
        n = (-d[1], d[0])
        q = (p[0] + d[0] * L, p[1] + d[1] * L)
        t = (p[0] + d[0] * (L + w1 * 2.2), p[1] + d[1] * (L + w1 * 2.2))
        return [(p[0] + n[0] * w0, p[1] + n[1] * w0), (p[0] - n[0] * w0, p[1] - n[1] * w0), (q[0] - n[0] * w1, q[1] - n[1] * w1), t, (q[0] + n[0] * w1, q[1] + n[1] * w1)]

    arm.append(blade((0, 0.1), (0, 1), 1.62, 0.085, 0.045))
    for y, L in ((0.46, 0.34), (0.80, 0.62), (1.14, 0.46), (1.42, 0.27)):
        for s in (-1, 1):
            d = (s * s60, c60)
            arm.append(blade((0, y), d, L, 0.05, 0.028))
            if L > 0.4:
                for f, l2 in ((0.45, 0.17), (0.75, 0.13)):
                    b = (d[0] * L * f, y + d[1] * L * f)
                    arm.append(blade(b, (0, 1), l2, 0.03, 0.018))
                    arm.append(blade(b, (s * s60, -c60), l2 * 0.8, 0.026, 0.016))
    # A diamond plate near the tip.
    arm.append([(0, 1.5), (0.13, 1.66), (0, 1.98), (-0.13, 1.66)])
    return arm


def frost(layer=None):
    """Frost (shop): a single great snowflake cut from clear ice, standing on a frozen lake among snow, with the cold
    light behind it. Layers: "light" (the light behind and through it), "a", "b", "c" (a glint on its middle, along
    its branches, and at its six tips, so the light runs outwards)."""
    light = layer == "light"
    lobes("#010612", [((0.45, 1.0, 0.15), 16.0, "#0C3E90", 0.8), ((-0.5, -0.5, 0.9), 6.0, "#9CC4F0", 0.5), ((0.9, -0.1, 0.4), 12, "#9CD0FF", 1.0)])
    cam((-2.1, -9.0, 1.35), (0, 0, 1.72), lens=37, at=(238, 54))
    C = Vector((0, 0, 1.92))
    zone = {"a": (0.0, 0.62), "b": (0.62, 1.35), "c": (1.35, 9)}.get(layer)
    ice, nt, p = bsdf("ice", "#5CB4F4", rough=0.05, coat=1.0, transmission=0.45, ior=1.31, spec=0.8)
    pos, _ = pos_sep(nt)
    bump(nt, p, noise(nt, pos, 9.0, 3.0), 0.10, 0.05)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = 0.3
    if light:
        p.inputs["Emission Color"].default_value = hexc("#0E7CFF")
        nt.links.new(mth(nt, "MULTIPLY_ADD", lw.outputs["Facing"], 0.30, 0.03), p.inputs["Emission Strength"])
    elif zone:
        sub = nt.nodes.new("ShaderNodeVectorMath")
        sub.operation = "DISTANCE"
        sub.inputs[1].default_value = C
        nt.links.new(pos, sub.inputs[0])
        d = sub.outputs["Value"]
        mid, half = (zone[0] + min(zone[1], 2.1)) / 2, (min(zone[1], 2.1) - zone[0]) / 2 + 0.12
        k = mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "POWER", mth(nt, "ABSOLUTE", mth(nt, "DIVIDE", mth(nt, "SUBTRACT", d, mid), half)), 2.0)), 0.0)
        p.inputs["Emission Color"].default_value = hexc("#58C8FF")
        nt.links.new(mth(nt, "MULTIPLY", k, 0.42), p.inputs["Emission Strength"])
        studio._glow(ice, "#7CD0FF", 0.0)
    rot = Matrix.Translation(C) @ Matrix.Rotation(math.radians(-16), 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X")
    for i in range(6):
        r = rot @ Matrix.Rotation(i * math.pi / 3, 4, "Z")
        for j, outline in enumerate(_flake()):
            t = 0.075 if j == 0 else 0.052
            ob = prism(outline, -t, t, ice, 0.02, seg=2)
            ob.matrix_world = r
    hexa = lambda s: [(s * math.cos(a), s * math.sin(a)) for a in np.arange(6) / 6 * math.tau]
    for s, t in ((0.40, 0.10), (0.25, 0.15), (0.12, 0.2)):
        ob = prism(hexa(s), -t, t, ice, 0.025)
        ob.matrix_world = rot
    # The lake, its snow and broken plates of ice.
    m, lnt, lp = bsdf("lake", "#04142E", rough=0.09, coat=1.0, spec=0.8)
    lpos, _ = pos_sep(lnt)
    crack = mth(lnt, "MAXIMUM", mth(lnt, "SUBTRACT", 1.0, mth(lnt, "MULTIPLY", voronoi(lnt, lpos, 0.7, "DISTANCE_TO_EDGE"), 34.0)), 0.0)
    lnt.links.new(ramp(lnt, [(0.0, "#04142E"), (1.0, "#5C9CD8")], crack), lp.inputs["Base Color"])
    bump(lnt, lp, noise(lnt, lpos, 1.4, 5.0), 0.15, 0.1)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.35))
    bpy.context.object.data.materials.append(m)
    snow, wnt, wp = bsdf("snow", "#7CA6DC", rough=0.8, sheen=0.4)
    bump(wnt, wp, noise(wnt, pos_sep(wnt)[0], 8.0, 8.0), 0.35, 0.04)
    rng = np.random.default_rng(3)
    xs, ys = np.meshgrid(np.linspace(-14, 9, 200), np.linspace(-6.5, 14, 190))
    base = np.exp(-((xs - 1.2) / 2.7) ** 2) * np.exp(-((ys - 0.7) / 1.5) ** 2) * 0.62 + np.clip((ys - 5) / 7, 0, 1) * (0.7 + 0.6 * np.sin(xs * 0.5 + 1) + 0.25 * np.sin(xs * 1.7))
    base += 0.05 * np.sin(xs * 3 + ys) + 0.04 * np.sin(ys * 5 - xs * 2)
    grid_mesh("snow", xs, ys, base - 0.56, snow)
    for _ in range(26):
        a = rng.uniform(-0.5, math.pi + 0.5)
        d = rng.uniform(0.7, 3.0)
        s = rng.uniform(0.16, 0.5)
        ob = _crystal(rng.uniform(0.5, 1.15) * (1.2 - d / 4), s * 0.42, s * 0.8, rng, ice, sides=5)
        ob.location = (d * math.cos(a) + 0.2, 0.35 - 0.45 * d * math.sin(a) * 0.6 + 0.5, -0.5)
        ob.rotation_euler = (rng.uniform(-0.3, 0.3), 0.5 * math.cos(a) * d / 2, rng.uniform(0, 1))
    pts = np.stack([rng.uniform(-9, 5, 420), rng.uniform(-4, 5, 420), rng.uniform(-0.3, 4.6, 420)], -1)
    fl, _, _ = bsdf("fall", "#CFE6FF", rough=0.8, emit="#8FC4FF", emit_k=0.25 if light else 0.05)
    swarm(pts, rng.uniform(0.006, 0.026, 420), fl)
    area((-3.8, -4.6, 5.0), (0, 0, 1.7), 230, 1.8, "#F2F8FF")
    area((4.2, 1.6, 3.4), (0, 0, 1.8), 260, 0.8, "#A8D8FF", size_y=3.6)
    if light:
        point((0.1, 1.6, 1.9), 150, "#2E8CFF", 0.8)
        point((0.0, -0.5, 0.15), 24, "#58B8FF", 0.4)
        area((0, 7, 2.4), (0, 0, 1.6), 260, 5.0, "#2C86FF", glossy=False)
    if layer == "a":
        point(C + Vector((0, -0.7, 0)), 14, "#CFEFFF", 0.2)


# ================================================================================================= Static


def static(layer=None):
    """Static (pass): a wall of little signal blocks, torn into rows, and out of the noise a bolt. The wall is built
    block by block, each standing out by its own amount; the bolt's blocks stand furthest. Its light comes in two
    colours that don't quite line up. Layers: "bolt" (its white middle), "cyan" and "magenta" (each colour's own bolt
    and torn rows, one a little left, one a little right)."""
    lobes("#010108", [((-0.5, -0.8, 0.7), 5.0, "#6A78C8", 0.35), ((0.9, -0.3, 0.3), 9.0, "#B0309C", 0.4), ((-0.9, -0.2, 0.2), 9, "#1890B0", 0.4)])
    cam((-2.6, -10.5, 0.9), (0, 0, 0), lens=43, at=(236, 56))
    rng = np.random.default_rng(28)

    S = 0.0345
    B = [(x * S * 0.86, y * S) for x, y in ((8, 44), (-27, -7), (-4, -7), (-16, -44), (28, 11), (5, 11), (22, 44))]

    def inside(x, z):
        hit = False
        for i in range(len(B)):
            (x1, z1), (x2, z2) = B[i], B[(i + 1) % len(B)]
            if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1:
                hit = not hit
        return hit

    P = 0.092  # one block
    OFF = {"cyan": -0.20, "magenta": 0.20}
    v, f, kinds = [], [], []
    names = ["dark", "mid", "white", "cyan", "cyan2", "magenta", "magenta2"]
    dark, _, _ = bsdf("dark", "#1A1E40", 0.3, 0.35, coat=0.6, coat_rough=0.15)
    mid, _, _ = bsdf("mid", "#4A5088", 0.4, 0.3, coat=0.6, coat_rough=0.15)
    mats = [dark, mid]
    for n, c, k, on in (("white", "#D8DCFF", 0.6, "bolt"), ("cyan", "#00BCE8", 0.8, "cyan"), ("cyan2", "#0070B0", 0.5, "cyan"), ("magenta", "#FF0090", 0.85, "magenta"), ("magenta2", "#A00890", 0.5, "magenta")):
        mats.append(lamp(n, c, k, glow=0.3 if k > 0.6 else 0.1) if layer == on else off(n, c))

    def block(x0, x1, z, d, kind, lift=0.0):
        g = 0.008
        k = len(v)
        a, b, lo, hi = x0 + g, x1 - g, z - P / 2 + g, z + P / 2 - g
        for y in (-d - lift, 0.6):
            v.extend([(a, y, lo), (b, y, lo), (b, y, hi), (a, y, hi)])
        for q in ((0, 1, 2, 3), (1, 5, 6, 2), (5, 4, 7, 6), (4, 0, 3, 7), (3, 2, 6, 7), (4, 5, 1, 0)):
            f.append(tuple(k + i for i in q))
            kinds.append(kind)

    rows = int(4.9 / P)
    for r in range(rows):
        z = (r - rows / 2 + 0.5) * P
        tear = 0.0
        if rng.random() < 0.28:
            tear = rng.normal() * 0.05
        lum_c, lum_m = rng.random() < 0.42, rng.random() < 0.42
        x = -9.0
        while x < 4.6:
            here = max(0.0, min(1.0, (x + 5.2) / 4.0))  # calm on the name's side
            n = 1 if rng.random() < 0.55 else int(rng.integers(2, 9))
            xm = x + n * P / 2
            kind, d = (0 if rng.random() < 0.72 else 1), rng.random() ** 3 * 0.42 * here + 0.03
            xx = xm - tear
            w = inside(xx, z)
            c = inside(xx - OFF["cyan"], z)
            m = inside(xx - OFF["magenta"], z)
            if w or c or m:
                n, xm = 1, x + P / 2
                xx = xm - tear
                w, c, m = inside(xx, z), inside(xx - OFF["cyan"], z), inside(xx - OFF["magenta"], z)
            if c and m or (w and not c and not m):
                kind, d = 2, 0.40
            elif c:
                kind, d = 3, 0.35
            elif m:
                kind, d = 5, 0.35
            elif any(inside(xx + o, z) for o in (-0.45, -0.32, 0.32, 0.45)):
                kind, d = 0, 0.03  # a dark edge round the bolt, so its shape reads
            else:
                near = math.exp(-((xx) / 1.9) ** 2) * here
                if xx < 0.6 and lum_c and rng.random() < 0.20 * near + 0.05 * here:
                    kind, d = (4 if rng.random() < 0.7 else 3), rng.uniform(0.1, 0.5)
                elif xx > -0.4 and lum_m and rng.random() < 0.22 * near + 0.06 * here:
                    kind, d = (6 if rng.random() < 0.65 else 5), rng.uniform(0.1, 0.5)
            block(x, x + n * P, z, d, kind)
            x += n * P
    ob = K.meshw("wall", v, f, mats=mats, fmat=kinds)
    b = ob.modifiers.new("bevel", "BEVEL")
    b.width, b.segments = 0.008, 1
    area((-2, -5, 5), (0.6, 0, 0), 260, 1.6, "#B8C4FF")
    area((5, -3, 2.5), (0.6, 0, 0), 160, 1.0, "#E0A0FF")
    if layer == "cyan":
        point((-1.4, -1.3, 0.2), 14, "#00D8FF", 0.4)
    if layer == "magenta":
        point((1.5, -1.3, 0.0), 14, "#FF20B0", 0.4)
    if layer == "bolt":
        point((0, -1.4, 0.1), 9, "#E0E0FF", 0.4)


# ================================================================================================= Neon Pulse


def pulse(layer=None):
    """Neon Pulse (pass): one heartbeat after another in bent glass tube, hung over a black mirror, turquoise at the
    ends and hot magenta at the great beat. The trace has real thickness and comes past the viewer at an angle.
    Layers: "line" (the whole tube, low), then "a", "b", "c": the beat's run-in, its peak, and the next beat."""
    lobes("#010108", [((0.4, 1.0, 0.15), 10.0, "#1C0A4C", 0.9), ((-0.3, -0.5, 1.0), 9.0, "#5060A8", 0.4)])
    cam((-1.7, -9.0, 0.95), (0.25, 0, 0.22), lens=41, at=(232, 52))
    pool(-0.86, "#02020C", 0.05, 0.05, 2.0)

    def beat(x, at, k):
        g = lambda c, s, a: a * k * math.exp(-(((x - at) - c) / s) ** 2)
        tri = lambda c, s, a: a * k * max(0.0, 1 - abs((x - at) - c) / s)
        return g(-0.72, 0.17, 0.24) + tri(-0.24, 0.11, -0.42) + tri(0.0, 0.17, 2.05) + tri(0.24, 0.14, -0.98) + g(0.74, 0.22, 0.36)

    beats = ((-5.9, 0.2), (-2.75, 0.34), (0.25, 0.70), (2.85, 0.45))
    fz = lambda x: sum(beat(x, c, k) for c, k in beats)
    xs = np.unique(np.concatenate([np.linspace(-9, 6, 700)] + [c + np.array([-0.35, -0.24, -0.13, 0, 0.17, 0.24, 0.38, 0.1]) for c, _ in beats]))
    stops = [(-9, "#0A2A8A"), (-3.6, "#1450E8"), (-1.6, "#00C8F0"), (-0.75, "#7A3CFF"), (0.0, "#FF12B0"), (0.8, "#C020FF"), (1.8, "#00B8FF"), (3.0, "#00F0D8"), (6, "#00C8F0")]
    col = lambda x: next(((a, b, (x - a[0]) / (b[0] - a[0])) for a, b in zip(stops, stops[1:]) if a[0] <= x <= b[0]), None)

    def mix(x):
        a, b, t = col(min(max(x, -9), 6))
        pa, pb = ([int(q[1][i : i + 2], 16) for i in (1, 3, 5)] for q in (a, b))
        return "#" + "".join(f"{int(round(p + (q - p) * t)):02X}" for p, q in zip(pa, pb))

    zone = {"a": (-3.6, -0.62), "b": (-0.62, 0.98), "c": (0.98, 6)}.get(layer)
    n = 46
    cuts = np.linspace(-9, 6, n + 1)
    # Cut at even steps, so the colour changes along the tube; each piece meets the next.
    for i in range(n):
        q = xs[(xs >= cuts[i] - 1e-6) & (xs <= cuts[i + 1] + 1e-6)]
        q = np.unique(np.concatenate([[cuts[i]], q, [cuts[i + 1]]]))
        x = (cuts[i] + cuts[i + 1]) / 2
        c = mix(x)
        fade = min(1, max(0, (x + 4.6) / 3.8)) ** 1.6
        if layer == "line":
            m = lamp(f"t{i}", c, 0.42 * fade + 0.02, glow=0.3 * fade + 0.02, glass=c)
        elif zone and zone[0] <= x <= zone[1]:
            m = lamp(f"t{i}", c, 1.15 * max(fade, 0.12), glow=0.8 * max(fade, 0.12))
        else:
            m = off(f"t{i}", c)
        wire([(t, 0, fz(t)) for t in q], 0.055, m, res=4)
    # Fine lines on the back wall: the paper the trace is drawn on, in relief.
    rule, _, _ = bsdf("rule", "#10143A", rough=0.4, emit="#1A2A90", emit_k=0.10 if layer == "line" else 0.0)
    for k in range(-26, 20):
        wire([(k * 0.62, 2.4, -1.3), (k * 0.62, 2.4, 4.4)], 0.006, rule, res=1)
    for k in range(10):
        wire([(-16, 2.4, -1.3 + k * 0.62), (12, 2.4, -1.3 + k * 0.62)], 0.006, rule, res=1)
    # Holders, so the tube hangs on something.
    steel, _, _ = bsdf("steel", "#8090B8", 1.0, 0.2)
    for x in (-4.4, -1.5, 1.72, 4.2):
        cyl((x, 0.16, fz(x)), 0.022, 0.32, steel, (math.pi / 2, 0, 0), 16)
        wire([(x, 0.0 + 0.075 * math.cos(a), fz(x) + 0.075 * math.sin(a)) for a in np.linspace(0, math.tau, 16)], 0.014, steel, res=2)
    area((-3, -5, 5), (0, 0, 0), 40, 1.5, "#D0D8FF")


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


def _calm(m, x0=-4.6, x1=-1.7):
    """A light that sinks as it nears the player's name (world x0) and is whole by x1."""
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    _, sep = pos_sep(nt)
    k = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "DIVIDE", mth(nt, "SUBTRACT", sep.outputs[0], x0), x1 - x0), 0.06), 1.0)
    nt.links.new(mth(nt, "MULTIPLY", k, p.inputs["Emission Strength"].default_value), p.inputs["Emission Strength"])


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
    heat = [(6, "#FFE9C4"), (7.4, "#FFB45C"), (9.5, "#FF7A1C"), (12.5, "#FF3A2C"), (16, "#D81C8C"), (20, "#7A1CF0"), (26, "#3A18C0")]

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
                k = {0: 0.62, 1: 0.5}[order] * (1.3 - 0.03 * r) * rng.uniform(0.12, 1.45) ** 1.3
            m = bsdf(f"h{order}{i}", c, rough=0.4, emit=c, emit_k=k, glow=0.25 * k)[0] if layer == "disc" else off(f"h{order}{i}", c)
            _calm(m)
            rad = 0.75 + 0.45 * np.cos(a - math.pi / 2 - 0.2)
            wire(pts, 0.030 * w * (1 + r / 30), m, radii=rad, res=1)
            if layer in ("a", "b", "c") and order == 0:
                ph = "abc".index(layer) / 3 * math.tau
                hotm = lamp(f"k{i}", c, 1.5, glow=0.6)
                _calm(hotm)
                for n in range(2):
                    c0 = (ph + n * math.pi - r * 0.17 + rng.normal() * 0.22) % math.tau
                    d = np.abs((a - c0 + math.pi) % math.tau - math.pi)
                    sel = np.nonzero(d < rng.uniform(0.18, 0.42))[0]
                    if len(sel) > 4 and np.all(np.diff(sel) == 1) and rng.random() < 0.6:
                        L = len(sel)
                        wire([pts[s] + Vector((0, -0.15, 0)) for s in sel], 0.032 * w, hotm, radii=np.sin(np.linspace(0, math.pi, L)) + 0.02, res=1)
    # The shadow itself, and the thin ring of light that circled it.
    black = bsdf("shadow", "#000000", rough=1.0, spec=0.0)[0]
    cyl((0, 0.2, 0), 5.0 * M, 0.02, black, (math.pi / 2, 0, 0), 128)
    ring = [Vector((5.23 * M * math.cos(t), -0.05, 5.23 * M * math.sin(t))) for t in np.linspace(0, math.tau, 160, endpoint=False)]
    wire(ring, 0.022, lamp("photon", "#FFC880", 1.5, glow=0.9) if layer == "disc" else off("photon", "#FFD8A0"), closed=True)
    # Behind: a cloud of violet dust on a wall, and stars.
    sky(12, [(0.0, "#010106"), (0.45, "#1E0850"), (0.8, "#5A1690"), (1.0, "#9C2C98")], 0.17, 0.42, 4.2, 0.9 if layer == "sky" else 0.2, -7, 3)
    pts = np.stack([rng.uniform(-13, 7, 300), np.full(300, 11.0), rng.uniform(-4, 4, 300)], -1)
    st = lamp("star", "#CFC8FF", 2.0 if layer == "sky" else 0.4, glow=0.0)
    swarm(pts, 0.010 + 0.022 * rng.random(300) ** 3, st)


SCENES = {
    "card-art.dots": (dots, ["all", "a", "b", "c"]),
    "card-art.tier.charge": (charge, ["core", "a", "b"]),
    "card-art.tier.surge": (surge, ["through", "spray"]),
    "card-art.emerald": (emerald, ["heart", "edge"]),
    "card-art.frost": (frost, ["light", "a", "b", "c"]),
    "card-art.static": (static, ["bolt", "cyan", "magenta"]),
    "card-art.neon-pulse": (pulse, ["line", "a", "b", "c"]),
    "card-art.event-horizon": (horizon, ["sky", "disc", "a", "b", "c"]),
}
SCENE_GRADE = {"card-art.dots": (1.35,), "card-art.tier.charge": (1.3,), "card-art.tier.surge": (1.25,), "card-art.emerald": (1.25,), "card-art.frost": (1.2,), "card-art.static": (1.3,), "card-art.neon-pulse": (1.35,), "card-art.event-horizon": (1.3,)}
