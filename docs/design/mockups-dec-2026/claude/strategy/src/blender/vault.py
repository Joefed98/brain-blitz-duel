"""Gemstone's treasure ledge under the board: a violet stone wall with six arched niches, a lamp in each, gold in the corners.
Rendered twice a size, lamps out and lamps lit; the page lights each niche on its own."""
from kit import *
import numpy as np

U = 50.0  # css px to a unit


def arch(cx, w, z0, h, depth, mat, y=0.0):
    """A niche: the arch's inner surface and its back."""
    r, n = w / 2, 14
    prof = [(cx - r, z0), (cx - r, z0 + h - r)] + [(cx - math.cos(k / n * math.pi) * r, z0 + h - r + math.sin(k / n * math.pi) * r) for k in range(1, n)] + [(cx + r, z0 + h - r), (cx + r, z0)]
    m = len(prof)
    V = [(x, y, z) for x, z in prof] + [(x, y + depth, z) for x, z in prof]
    link("niche", V, [(i, i + 1, i + 1 + m, i + m) for i in range(m - 1)] + [tuple(range(m, 2 * m))], mat)
    return prof


def scene(W, H, nh, lit):
    stone = pbr("stone", "#54297E", rough=0.55, coat=0.2)
    inner = pbr("inner", "#6E3E96", rough=0.6)
    gold = pbr("gold", "#FFB52E", metal=1, rough=0.2)
    w, h = W / U, H / U
    pitch, nw, z0 = w / 6, w / 6 * 0.76, 0.26
    # The wall: a sheet with the six arches cut out.
    bpy.ops.mesh.primitive_plane_add(size=1)
    wall = bpy.context.object
    wall.data.clear_geometry()
    import bmesh
    from mathutils.geometry import tessellate_polygon
    V, F = [], []
    for i in range(6):
        cx = -w / 2 + pitch * (i + 0.5)
        p = arch(cx, nw, z0, nh / U, 1.1, inner)
        a, b = cx - pitch / 2 - (1 if i == 0 else 0), cx + pitch / 2 + (1 if i == 5 else 0)
        poly = [(a, -1), (a, h + 2), (b, h + 2), (b, -1), (p[-1][0], -1)] + p[::-1] + [(p[0][0], -1)]
        pts = [Vector((x, 0, z)) for x, z in poly]
        base = len(V)
        V += [tuple(q) for q in pts]
        F += [tuple(base + k for k in t) for t in tessellate_polygon([pts])]
        c = bpy.data.curves.new("trim", "CURVE")
        c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", 0.045, 4
        s = c.splines.new("POLY")
        s.points.add(len(p) - 1)
        for k, (x, z) in enumerate(p): s.points[k].co = (x, -0.03, z, 1)
        o = bpy.data.objects.new("trim", c)
        bpy.context.collection.objects.link(o)
        c.materials.append(gold)
        lampz = z0 + nh / U - 0.17
        on = pbr("lamp", "#FFD27A", emit="#FFC04A", k=9 if lit else 0.0, rough=0.2)
        ball("lamp", 0.085, (cx, 0.22, lampz), on, (1, 1, 1.25), 20)
        cyl("cap", 0.07, 0.07, (cx, 0.22, lampz + 0.12), gold, 16)
        if lit:
            l = area((cx, 0.12, lampz - 0.05), (cx, 0.5, 0), 34 + nh * 0.3, 0.3, (1, 0.66, 0.3))
    link("wall", V, F, stone)
    box("ledge", (w + 2, 2.8, 0.5), (0, 0.2, z0 - 0.25), stone, 0.05)
    box("lip", (w + 2, 0.08, 0.09), (0, -1.21, z0 - 0.04), gold, 0.025)
    rng = np.random.default_rng(11)
    coin = pbr("coin", "#FFC63A", metal=1, rough=0.2)
    if H > 120:
        for side in (-1, 1):
            for i in range(150):
                x = side * (w / 2 - abs(rng.normal(0, 0.36)))
                hgt = max(0, 0.34 * (1 - abs(abs(x) - w / 2) / 0.85))
                cyl("c", 0.105, 0.03, (x, -0.7 + rng.uniform(-0.38, 0.3), z0 + rng.uniform(0, hgt) + 0.02), coin, 18, 0.006, tuple(rng.uniform(-0.5, 0.5, 3)))
    world((0.5, 0.3, 0.72), 0.36)
    area((-3.5, -5, h + 3), (0, 0, h * 0.4), 260, 3, (0.85, 0.75, 1))
    area((3.5, -4, h + 1), (0, 0, h * 0.4), 90, 2, (1, 0.7, 0.95))
    e = 0.2  # a little from above
    cam((0, -12, h / 2 + 12 * math.tan(e) ), (0, 0, h / 2 + 0.0), ortho=max(w, h))


if __name__ == "__main__":
    for W, H, nh in ((390, 264, 142), (375, 123, 54)):
        for lit in (0, 1):
            tag = f"vault-{W}-{'lit' if lit else 'dim'}"
            if not want(tag): continue
            reset(W * 2, H * 2, 40, "AgX - Medium High Contrast")
            scene(W, H, nh, lit)
            render(tag, q=88)
