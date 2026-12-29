import bpy as b, math, sys, os
from math import sin, cos, pi
from mathutils import Vector

b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.render.engine = "CYCLES"
s.cycles.samples = 12
s.cycles.use_denoising = False
s.cycles.max_bounces = 0
s.render.film_transparent = True
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Very High Contrast"
b.ops.object.camera_add(location=(0, 0, 9))
cam = s.camera = b.context.object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.8
# Matcap lighting in linear scene space. Two studio strips over a midnight horizon.
from functools import lru_cache


@lru_cache(None)
def mat(c, kind="metal"):
    a = b.data.materials.new(c + kind)
    a.use_nodes = True
    N = a.node_tree.nodes
    L = a.node_tree.links.new
    N.clear()

    def node(t):
        return N.new("ShaderNode" + t)

    def vec(op, x, y):
        q = node("VectorMath")
        q.operation = op
        L(x, q.inputs[0])
        if isinstance(y, tuple):
            q.inputs[1].default_value = y
        else:
            L(y, q.inputs[1])
        return q.outputs[1 if op == "DOT_PRODUCT" else 0]

    rgb = tuple((int(c[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
    q = node("NewGeometry")
    normal = q.outputs["Normal"]
    pos = q.outputs["Position"]
    # Shape the highlights around the actual bevels and facets
    ray = vec(
        "ADD",
        vec("MULTIPLY", normal, (0.64, 0.73, 0.18)),
        vec("MULTIPLY", pos, (0.21, 0.32, 0.01)),
    )
    u = vec("DOT_PRODUCT", ray, (-0.51, 1, 0.045))
    t = node("Math")
    t.operation = "ADD"
    t.inputs[1].default_value = 0.50
    L(u, t.inputs[0])
    ramp = node("ValToRGB")
    R = ramp.color_ramp
    R.elements.remove(R.elements[1])
    R.interpolation = "LINEAR"
    if kind == "metal":
        steps = [
            (0, 0.22, 0),
            (0.14, 1, 0),
            (0.23, 2, 0.15),
            (0.29, 0.48, 0),
            (0.39, 0.12, 0),
            (0.46, 0.24, 0),
            (0.48, 0.95, 0),
            (0.6, 1.42, 0.03),
            (0.665, 4, 0.87),
            (0.696, 1.1, 0.012),
            (0.87, 0.51, 0),
            (0.965, 4.1, 1.6),
            (1, 0.61, 0),
        ]
    elif kind == "glass":
        steps = [
            (0, 0.21, 0),
            (0.18, 0.92, 0.006),
            (0.38, 0.27, 0),
            (0.48, 0.038, 0),
            (0.57, 0.08, 0),
            (0.76, 0.65, 0.006),
            (0.78, 0.9, 0.045),
            (1, 0.32, 0.04),
        ]
    elif kind == "light":
        steps = [(0, 2.9, 0.04), (0.5, 4.2, 0.06), (0.75, 7, 0.54), (1, 3, 0.1)]
    elif kind == "ink":
        steps = [(0, 0.23, 0), (0.47, 0.22, 0), (0.7, 1, 0), (1, 3, 0.015)]
    elif kind == "satin":
        steps = [(0, 0.48, 0), (0.47, 0.78, 0), (0.7, 1.22, 0.03), (1, 1.9, 0.05)]
    for i, (p, v, w) in enumerate(steps):
        e = R.elements.new(p) if i else R.elements[0]
        e.color = (*[k * v + w for k in rgb], 1)
    L(t.outputs[0], ramp.inputs[0])
    em = node("Emission")
    L(ramp.outputs[0], em.inputs[0])
    L(em.outputs[0], node("OutputMaterial").inputs[0])
    return a


ink = mat("23305A", "ink")
dark = mat("152038", "ink")
gold = mat("FFAD29")
silver = mat("B2D4FF")
hot = mat("FFECAA", "light")
white = mat("DDFBFF", "light")


def shoot(name, w=640, h=None, scale=2.8):
    cam.data.ortho_scale = scale
    s.render.resolution_x = w
    s.render.resolution_y = h or w
    s.render.filepath = os.path.abspath("raw/" + name + ".png")
    b.ops.render.render(write_still=True)
    for o in list(s.objects):
        if o.type == "MESH":
            b.data.objects.remove(o, do_unlink=True)


def mesh(V, F, a, r):
    m = b.data.meshes.new(a.name)
    m.from_pydata(V, [], F)
    m.update()
    o = b.data.objects.new(a.name, m)
    s.collection.objects.link(o)
    m.materials.append(a)
    if r:
        q = o.modifiers.new("Polished bevel", "BEVEL")
        q.width = r
        q.segments = 3
        q.harden_normals = True
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


def face(P, a, z=0, r=0.025, h=0.09, k=1, x=0, y=0):
    if sum(u * j - v * i for (u, v), (i, j) in zip(P, P[1:] + P[:1])) < 0:
        P = P[::-1]
    n = len(P)
    return mesh(
        [(u * k + x, v * k + y, t) for t in [z - h, z] for u, v in P],
        [list(reversed(range(n))), list(range(n, n * 2))]
        + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)],
        a,
        r,
    )


def poly(n, r=1, t=0):
    return [
        (r * sin(i * 2 * pi / n + t), r * cos(i * 2 * pi / n + t)) for i in range(n)
    ]


def ring(R, w, z, a, n=64, x=0, y=0):
    b.ops.mesh.primitive_torus_add(
        major_radius=R,
        minor_radius=w,
        major_segments=n,
        minor_segments=10,
        location=(x, y, z),
    )
    o = b.context.object
    o.data.materials.append(a)
    b.ops.object.shade_smooth()


def pair(P, a, z, r=0.012, **kw):
    for i in [1, -1]:
        face([(i * x, y) for x, y in P], a, z, r, **kw)


def star(n, r=0.44, v=0.5, t=0):
    return [
        (x * (1 if i % 2 == 0 else v), y * (1 if i % 2 == 0 else v))
        for i, (x, y) in enumerate(poly(n * 2, r, t))
    ]


def spin(P, t):
    return [(x * cos(t) + y * sin(t), y * cos(t) - x * sin(t)) for x, y in P]


def facet(P, z, a, k=1, x=0, y=0, depth=0.11):
    V = [(u * k + x, v * k + y, z) for u, v in P] + [(x, y, z + depth)]
    mesh(V, [(len(P), i, (i + 1) % len(P)) for i in range(len(P))], a, 0)


def arc(R, w, lo, hi, z, a, n=30, x=0, y=0):
    P = [
        (r * sin(lo + i * (hi - lo) / n), r * cos(lo + i * (hi - lo) / n))
        for r, idx in [(R, range(n + 1)), (R - w, reversed(range(n + 1)))]
        for i in idx
    ]
    face(P, a, z, 0.006, h=0.026, x=x, y=y)


def badge(P, m, c, z=0.1, k=1, x=0, y=0):
    for j, (kk, f) in enumerate(
        [(1, m), (0.91, dark), (0.855, mat(c, "light")), (0.812, ink)]
    ):
        face(P, f, z + j * 0.038, 0.02 if j != 2 else 0.006, k=k * kk, x=x, y=y)
    facet(P, z + 0.12, mat(c, "glass"), k * 0.78, x, y, 0.16)


bolt = [
    (0.04, 0.48),
    (0.35, 0.48),
    (0.075, 0.085),
    (0.33, 0.085),
    (-0.26, -0.51),
    (-0.083, -0.092),
    (-0.34, -0.092),
]
crown = [
    (-0.5, 0.25),
    (-0.195, 0.04),
    (0, 0.41),
    (0.195, 0.04),
    (0.5, 0.25),
    (0.37, -0.23),
    (-0.37, -0.23),
]
gem = [(-0.47, 0.14), (-0.26, 0.36), (0.26, 0.36), (0.47, 0.14), (0, -0.45)]
up = [(-0.45, -0.04), (0, 0.36), (0.45, -0.04), (0.45, -0.3), (0, 0.07), (-0.45, -0.3)]


def sig(j, z=0.53, k=1, a=white, y=0, cut=False):
    def stamp(P, f=1, dy=0, dx=0):
        for h, g, m in [
            (0, 1.21, dark),
            (0.04, 1.06, gold if a == hot else silver),
            (0.084, 0.96, a),
        ]:
            face(
                P,
                m,
                z + h,
                0.014,
                k=f * k * g,
                x=dx * k,
                y=y + dy * k - 0.022 * (1 - h / 0.084),
            )

    if j == 0:
        stamp(star(4, 0.47, 0.39))
    if j == 1:
        for i in [-1, 1]:
            stamp(
                [(-0.019, 0.37), (0.194, 0.37), (0.019, -0.37), (-0.194, -0.37)],
                0.95,
                0.046 * i,
                0.171 * i,
            )
    if j == 2:
        stamp(bolt)
    if j == 3:
        for i in [-1, 1]:
            stamp(up, 0.83, i * 0.178)
    if j == 4:
        for i in range(3):
            arc(
                0.447 * k,
                0.149 * k,
                2 * pi * i / 3 + 0.04,
                2 * pi * i / 3 + 1.55,
                z + 0.055,
                a,
                y=y,
            )
            face(
                spin(
                    [(0.018, 0.445), (-0.12, 0.26), (0.18, 0.065), (0.142, 0.325)],
                    i * 2 * pi / 3,
                ),
                a,
                z + 0.074,
                0.008,
                k=k,
                y=y,
            )
        face(poly(32, 0.117 * k), a, z + 0.095, 0.008, y=y)
    if j == 5:
        for i in [-1, 1]:
            stamp(bolt, 0.7, 0.085 * i, 0.175 * i)
    if j == 6:
        stamp(crown, 0.92, 0.045)
        stamp(
            [(-0.34, 0.055), (0.34, 0.055), (0.305, -0.055), (-0.305, -0.055)],
            0.91,
            -0.286,
        )
    if j == 7:
        stamp(gem)
        if not cut:
            return
        for P in [
            [(-0.362, 0.144), (-0.199, 0.29), (-0.116, 0.144)],
            [(-0.094, 0.144), (0, 0.291), (0.094, 0.144)],
            [(0.116, 0.144), (0.199, 0.29), (0.362, 0.144)],
            [(-0.349, 0.078), (-0.122, 0.078), (-0.066, -0.263)],
            [(0.349, 0.078), (0.122, 0.078), (0.066, -0.263)],
        ]:
            face(P, mat("6037D9", "glass"), z + 0.108, 0.004, k=k, y=y, h=0.016)
    if j == 8:
        stamp(star(5, 0.48, 0.53))
    if j == 9:
        ring(0.394 * k, 0.051 * k, z + 0.06, a, y=y)
        ring(0.18 * k, 0.046 * k, z + 0.066, a, y=y)
        face(poly(32, 0.078 * k), hot, z + 0.081, 0.009, y=y)
        # A gold dart stops in the outer band
        P = [
            (0.16, 0.17),
            (0.254, 0.42),
            (0.307, 0.365),
            (0.445, 0.528),
            (0.567, 0.54),
            (0.556, 0.413),
            (0.381, 0.281),
            (0.442, 0.236),
        ]
        face(P, dark, z + 0.141, 0.013, k=k, y=y)
        face(P, hot, z + 0.187, 0.009, k=0.89 * k, x=0.04 * k, y=y + 0.029 * k)
