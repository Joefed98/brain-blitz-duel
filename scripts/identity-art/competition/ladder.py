"""Full ladder. Spark through Lightning use a crystal seat and paired plates.
Storm has its own recessed banks. Crown uses three casts with a rear halo.
Coordinates are in the front plane, with positive Z toward the camera.
"""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *

C = ["FF580E", "1089FF", "FFAD00", "00F49C", "943BFF", "00CAFF", "FF074A"]
D = ["FF2400", "2541FF", "FF6500", "00A294", "500BDD", "135BFF", "B00053"]
E = ["FFBF68", "89DBFF", "FFF093", "98FFDB", "EDADFF", "A2FFFF", "FF95BC"]
steel = mat("7187AD")
jet = mat("293555")
ivory = mat("FFE7BB")
bronze = mat("ED8034")


def start(i):
    global j, c, body, shade, flash, shine, alloy, frost, inner, deep
    j = i
    c = C[i]
    body = mat(c)
    shade = mat(D[i], "glass")
    flash = mat(c, "light")
    shine = mat(E[i], "light")
    frost = mat(E[i])
    inner = mat(D[i], "light")
    deep = mat(D[i])
    alloy = [bronze, silver, gold, silver, mat("C2AAFF"), ivory, gold][i]


def surface(v, f, ms):
    o = mesh(v, f, ms[0], 0)
    m = o.data
    ids = {ms[0]: 0}
    for p, a in zip(m.polygons, ms):
        if a not in ids:
            ids[a] = len(ids)
            m.materials.append(a)
        p.material_index = ids[a]
    return o


def cut(P, z=0.5, sz=1, ox=0, oy=0, rich=1):
    # step cut girdle and brilliant crown
    n = len(P)
    v = []
    f = []
    ms = []

    def layer(scale, height, shift=0):
        for i, (x, y) in enumerate(P):
            a, b = P[(i + 1) % n]
            v.append(
                (
                    ox + sz * scale * (x + (a - x) * shift),
                    oy + sz * scale * (y + (b - y) * shift),
                    z + height * sz,
                )
            )

    layer(1, 0)
    layer(0.94, 0.05)
    layer(0.84, 0.064)
    layer(0.79, 0.05)
    layer(0.75, 0.081)
    layer(0.60, 0.169, 0.32)
    layer(0.34, 0.245, -0.035)
    for k in range(6):
        for i in range(n):
            a = k * n + i
            b = k * n + (i + 1) % n
            if k < 4:
                f.append((a, a + n, b + n, b))
                ms.append([jet, alloy, dark, flash if rich else body][k])
            else:
                f.extend([(a, a + n, b), (b, a + n, b + n)])
                ms.extend(
                    (
                        [
                            body,
                            shade,
                            deep,
                            frost,
                            shade,
                            body,
                            deep,
                            shade,
                            body,
                            flash,
                            shade,
                            deep,
                        ]
                        * 3
                    )[(2 * i + 3 * k) % 12 :][:2]
                    if k == 4
                    else [
                        [deep, body],
                        [body, shade],
                        [shade, inner],
                        [body, deep],
                        [flash, body],
                        [deep, shade],
                        [body, inner],
                        [deep, frost],
                    ][i % 8]
                )
    v.append((ox - 0.021 * sz, oy + 0.03 * sz, z + 0.307 * sz))
    for i in range(n):
        f.append((6 * n + i, len(v) - 1, 6 * n + (i + 1) % n))
        ms.append([flash, inner, body, deep, inner, shine, flash, frost][i % 8])
    surface(v, f, ms)


def drip(x, y, r, z=0.44):
    cut([(0, 1.48), (0.89, 0), (0, -1.4), (-0.89, 0)], z, r, x, y)


def strip(L, R, z, style=0, rise=0.094):
    # mitred sections of a forged rail, from its socket to the rolled lip
    colors = [
        [jet, alloy, dark, deep, body, frost, alloy, steel],
        [dark, alloy, jet, steel, alloy, ivory, alloy, jet],
        [dark, alloy, jet, shade, deep, flash, body, jet],
        [dark, gold, jet, dark, jet, gold, ivory, jet],
        [dark, body, flash, body, flash, shine, frost, body],
        [dark, jet, deep, body, deep, alloy, frost, jet],
    ][style]
    slices = [
        (0, 0),
        (0.052, 0.31),
        (0.17, 0.48),
        (0.215, 0.38),
        (0.54, 1),
        (0.795, 0.74),
        (0.85, 0.745),
        (0.964, 0.39),
        (1, 0),
    ]
    for m in [-1, 1]:
        V = []
        F = []
        M = []
        for h, ((x, y), (a, b)) in enumerate(zip(L, R)):
            for i, (u, v) in enumerate(slices):
                V.append((m * (x + (a - x) * u), y + (b - y) * u, z + v * rise))
                if h * i:
                    n = len(V) - 1
                    p = (n - 10, n - 9, n, n - 1)
                    vs = [V[k] for k in p]
                    u1, u2 = vs[:2]
                    u3 = vs[-1]
                    if (u2[0] - u1[0]) * (u3[1] - u1[1]) < (u2[1] - u1[1]) * (
                        u3[0] - u1[0]
                    ):
                        p = p[::-1]
                    F.append(p)
                    M.append(colors[i - 1])
        surface(V, F, M)


def block(P, z, style=0):
    m = [body, alloy, deep, jet, flash, steel][style]
    pair(P, dark, z, 0.021)
    pair(P, m, z + 0.047, 0.043)


def beam(x, y, u, v, w, z, col):
    a, b = u - x, v - y
    k = 0.5 * w / math.hypot(a, b)
    pair(
        [
            (x - b * k, y + a * k),
            (u - b * k, v + a * k),
            (u + b * k, v - a * k),
            (x + b * k, y - a * k),
        ],
        col,
        z,
        0.003,
        h=0.014,
    )


def inset(x, y, r, z):
    for m in [-1, 1]:
        face(poly(4, r * 1.44), alloy, z, 0.012, x=x * m, y=y)
        drip(m * x, y, r * 0.89, z + 0.022)


def seat():
    # high shoulders, short vertical waist, angled lock below
    L = [
        (0, a - 0.067),
        (w - 0.037, 0.123),
        (0.81 * w - 0.031, -0.144),
        (0, -d + 0.053),
    ]
    R = [(0, a + 0.049), (w + 0.089, 0.156), (0.81 * w + 0.082, -0.19), (0, -d - 0.083)]
    strip(L, R, 0.441, 3 if j == 6 else 1, 0.083)
    cut(
        [
            (0, a),
            (w, 0.136),
            (0.81 * w, -0.157),
            (0, -d),
            (-0.81 * w, -0.157),
            (-w, 0.136),
        ],
        0.558,
        rich=j > 0,
    )


def bastion():
    if j == 0:
        strip(
            [(0.259, 0.19), (0.241, -0.179), (0, -0.589)],
            [(0.482, 0.106), (0.482, -0.187), (0, -0.757)],
            0.21,
            0,
        )
        return
    # foundation folds back at the foot of the crystal
    x = [0, 0.556, 0.758, 0.803, 0.874, 0.928, 1.012][j]
    top = [0, 0.241, 0.474, 0.294, 0.312, 0.456, 0.704][j]
    bottom = [0, -0.382, -0.238, -0.385, -0.318, -0.34, -0.41][j]
    toe = [0, 0.76, 0.856, 1.043, 1.131, 1.235, 1.32][j]
    block(
        [
            (0, 0.365),
            (0.78 * x, top),
            (x, top - 0.124),
            (x, bottom),
            (0.194, -toe + 0.078),
            (0, -toe),
        ],
        -0.01,
        3,
    )
    strip(
        [(0.229, 0.202), (0.22, -0.15), (0, -toe + 0.208)],
        [(x, top - 0.14), (x, bottom), (0, -toe)],
        0.12,
        0 if j < 5 else 3,
        0.154,
    )
    if j == 1:
        strip(
            [(0.271, 0.161), (0.416, -0.04)], [(0.383, 0.333), (0.555, 0.104)], 0.248, 1
        )
        beam(0.485, -0.125, 0.485, -0.294, 0.042, 0.312, flash)
    if j == 2:
        strip(
            [(0.279, 0.31), (0.405, 0.128), (0.35, -0.24)],
            [(0.57, 0.534), (0.758, 0.332), (0.758, -0.149)],
            0.24,
            1,
        )
        beam(0.608, 0.278, 0.608, -0.124, 0.045, 0.354, inner)
    if j >= 3:
        # raised buttress on each side
        h = [0, 0, 0, 0.61, 0.88, 0.821, 1.077][j]
        b = [0, 0, 0, 0.54, 0.595, 0.655, 0.704][j]
        strip(
            [(0.217, h), (0.348, 0.15), (0.266, -0.225), (0.085, -toe + 0.25)],
            [(b, h), (b + 0.052, 0.206), (b + 0.052, -0.32), (0.085, -toe + 0.059)],
            0.237,
            2,
            0.128,
        )
        beam(0.435, h - 0.168, 0.496, 0.173, 0.024, 0.387, shine)
        if j >= 4:
            inset(0.507, -0.133, 0.09, 0.405)
        if j >= 5:
            inset(0.464, 0.399, 0.062, 0.409)
        if j >= 4:
            for k in range(j - 2):
                beam(
                    0.337 + 0.064 * k,
                    h - 0.091,
                    0.337 + 0.064 * k,
                    h - 0.189,
                    0.023,
                    0.39,
                    shine,
                )


def wing():
    # Two wide bands replace the fine Lightning steps in compact slots.
    if not j:
        return
    xx = [0, 0.556, 0.758, 0.803, 0.874, 0.928, 1.012][j]
    width = xx + [0, 0.232, 0.337, 0.50, 0.652, 0.783, 0.913][j]
    count = [0, 1, 2, 2, 3, 3, 4][j]
    y = [0, 0.181, 0.391, 0.57, 0.673, 0.818, 1.015][j]
    pitch = [0, 0.424, 0.292, 0.399, 0.346, 0.41, 0.373][j]
    if mini and j == 5:
        count = 2
        pitch = 0.597
        y = 0.843
    for i in range(count):
        x = width - i * ([0, 0, 0.072, 0.12, 0.119, 0.154, 0.135][j]) * 1.18
        yy = y - i * pitch
        height = (
            pitch - (0.035 if not mini else (0.084 if j == 2 else 0.122))
            if count > 1
            else pitch
        )
        start = xx - 0.164
        rise = [0, 0.111, 0.145, 0.24, 0.226, 0.318, 0.345][j] * 1.35
        if j == 5:
            step = xx + 0.137 - i * 0.089
            L = [
                (start - 0.18, yy - rise),
                (step, yy - 0.189),
                (step, yy + 0.027),
                (x, yy + 0.185),
            ]
            R = [
                (start - 0.18, yy - rise - height),
                (step + 0.118, yy - (0.61 if mini else 0.51)),
                (step + 0.118, yy - (0.408 if mini else 0.209)),
                (x, yy + 0.185 - height),
            ]
        else:
            L = [(start, yy - rise), (x - 0.098, yy), (x, yy)]
            R = [
                (start, yy - rise - height),
                (x - 0.098, yy - height),
                (x, yy - height),
            ]
        style = [0, 1, 2][i]
        if mini:
            pair(L + R[::-1], body if i % 2 == 0 else alloy, -0.116 - i * 0.049, 0.025)
            for (a0, b0), (a1, b1) in zip(L, L[1:]):
                beam(a0, b0 - 0.052, a1, b1 - 0.052, 0.055, -0.061 - i * 0.049, shine)
        else:
            strip(L, R, -0.127 - i * 0.05, style, 0.115)
            if j >= 3:
                v = yy + (0.185 if j == 5 else 0)
                beam(
                    x - 0.067,
                    v - 0.054,
                    x - 0.067,
                    v - height + 0.054,
                    0.026,
                    0.015 - i * 0.05,
                    shine if i % 2 == 0 else flash,
                )


def compact():
    if j:
        x = [0, 0.556, 0.758, 0.803, 0.874, 0.928, 1.012][j]
        toe = [0, 0.76, 0.856, 1.043, 1.131, 1.235, 1.32][j]
        y = [0, 0.161, 0.35, 0.286, 0.438, 0.347, 0.65][j]
        block(
            [
                (0, 0.365),
                (0.81 * x, y + 0.09),
                (x, y),
                (x, -0.295),
                (0.086, -toe),
                (0, -toe),
            ],
            -0.01,
            0,
        )
        strip(
            [(0.239, 0.16), (0.229, -0.13), (0, -toe + 0.18)],
            [(x, y), (x, -0.295), (0, -toe)],
            0.12,
            0,
            0.156,
        )
        if j >= 2:
            h = [0, 0, 0.54, 0.633, 1.015, 0.606, 1.165][j]
            b = [0, 0, 0.601, 0.54, 0.568, 0.642, 0.61][j]
            strip(
                [(0.235, h), (0.263, -0.243), (0.07, -toe + 0.24)],
                [(b, h), (b + 0.046, -0.301), (0.07, -toe + 0.051)],
                0.229,
                1 if j == 2 else 2,
                0.135,
            )
    else:
        strip(
            [(0.259, 0.19), (0.241, -0.179), (0, -0.589)],
            [(0.482, 0.106), (0.482, -0.187), (0, -0.757)],
            0.21,
            0,
        )
    P = [
        (0, a),
        (w, 0.136),
        (0.81 * w, -0.157),
        (0, -d),
        (-0.81 * w, -0.157),
        (-w, 0.136),
    ]
    face(P, dark, 0.462, 0.022, k=1.19)
    face(P, alloy, 0.508, 0.016, k=1.08)
    Q = [(u * 0.958, v * 0.958, 0.556) for u, v in P] + [(-0.074, 0.05, 0.796)]
    surface(
        Q,
        [(6, (i + 1) % 6, i) for i in range(6)],
        [flash, body, deep, shade, flash, shine],
    )


def storm():
    # violet pauldrons, dark recess separating three banks from the gem
    block(
        [
            (0, 0.51),
            (0.615, 0.48),
            (0.839, 0.15),
            (0.839, -0.366),
            (0.17, -1.068),
            (0, -1.13),
        ],
        -0.01,
        3,
    )
    strip(
        [(0.28, 0.24), (0.272, -0.17), (0, -0.868)],
        [(0.844, 0.135), (0.844, -0.37), (0, -1.131)],
        0.112,
        2,
        0.135,
    )
    strip(
        [(0.246, 0.962), (0.415, 0.264), (0.318, -0.292), (0.026, -0.918)],
        [(0.598, 0.962), (0.703, 0.217), (0.665, -0.33), (0.026, -1.076)],
        0.209,
        0,
        0.147,
    )
    if not mini:
        beam(0.405, 0.885, 0.524, 0.33, 0.038, 0.374, shine)
        beam(0.534, -0.311, 0.204, -0.752, 0.024, 0.371, flash)
    # three thick enamel bars with a steel edge
    for i in range(3 if not mini else 2):
        t = 0.53 - i * (0.346 if not mini else 0.51)
        x = 1.541 - i * (0.153 if not mini else 0.218)
        h = 0.27 if not mini else 0.376
        if mini:
            pair(
                [(0.759, t - 0.196), (x, t), (x, t - h), (0.759, t - 0.198 - h)],
                body if not i else deep,
                -0.126,
                0.026,
            )
            beam(0.791, t - 0.24, x - 0.01, t - 0.05, 0.082, -0.056, shine)
        else:
            strip(
                [(0.725, t - 0.193), (x - 0.13, t), (x, t)],
                [(0.725, t - 0.193 - h), (x - 0.13, t - h), (x, t - h)],
                -0.118 - i * 0.033,
                2 if i else 0,
                0.079,
            )
    if mini:
        simple()
    else:
        seat()


def simple():
    P = [
        (0, a),
        (w, 0.136),
        (0.81 * w, -0.157),
        (0, -d),
        (-0.81 * w, -0.157),
        (-w, 0.136),
    ]
    face(P, dark, 0.452, 0.023, k=1.22)
    face(P, alloy, 0.498, 0.019, k=1.08)
    surface(
        [(u * 0.92, v * 0.92, 0.545) for u, v in P] + [(-0.06, 0.064, 0.804)],
        [(6, (i + 1) % 6, i) for i in range(6)],
        [flash, body, deep, shade, flash, shine],
    )


def crown():
    # broad central key and square-cut flanking towers
    block(
        [
            (0.18, 0.654),
            (1.163, 0.654),
            (1.163, -0.346),
            (0.821, -0.789),
            (0.08, -1.171),
        ],
        -0.044,
        3,
    )
    strip(
        [(0.86, 0.422), (0.874, -0.21), (0.382, -0.884)],
        [(1.145, 0.536), (1.145, -0.343), (0.506, -0.989)],
        0.166,
        3,
        0.101,
    )
    block([(0, 1.62), (0.31, 1.62), (0.368, 0.75), (0.34, 0.225), (0, 0.128)], 0.033, 3)
    strip([(0, 1.603), (0, 1.03)], [(0.273, 1.603), (0.319, 0.734)], 0.141, 1, 0.131)
    beam(0, 1.456, 0.226, 1.456, 0.034, 0.302, hot)
    strip(
        [(0.555, 1.348), (0.546, 0.179), (0.351, -0.49)],
        [(1.096, 1.348), (0.994, 0.103), (0.836, -0.385)],
        0.143,
        3,
        0.158,
    )
    strip(
        [(0.616, 1.306), (0.686, 0.726)],
        [(1.068, 1.306), (0.955, 0.726)],
        0.321,
        0,
        0.08,
    )
    inset(0.856, 1.003, 0.102, 0.431)
    for i in range(4):
        y = 0.591 - i * 0.344
        x = 2.012 - 0.195 * i
        h = 0.296
        strip(
            [(0.86, y - 0.073), (x - 0.18, y), (x, y)],
            [(0.86, y - h - 0.073), (x - 0.18, y - h), (x, y - h)],
            -0.146 - i * 0.046,
            [1, 0, 3, 0][i],
            0.103,
        )
        beam(x - 0.12, y - 0.041, x - 0.12, y - h + 0.041, 0.028, 0.036, hot)


def elite():
    seat()
    block(
        [(0, 0.6), (0.905, 0.604), (0.99, -0.291), (0.66, -0.704), (0, -1.326)],
        0.001,
        3,
    )
    strip(
        [(0.175, 0.644), (0.35, 0.115), (0.124, -0.776), (0, -1.09)],
        [(0.645, 0.714), (0.904, 0.16), (0.824, -0.466), (0, -1.343)],
        0.19,
        3,
        0.126,
    )
    strip(
        [(0.187, 0.713), (0.389, 0.105), (0.221, -0.433), (0, -1.126)],
        [(0.472, 0.788), (0.652, 0.092), (0.541, -0.316), (0, -1.266)],
        0.307,
        2,
        0.113,
    )
    inset(0.747, -0.097, 0.103, 0.426)
    for h, c1 in enumerate(["F6A3DB", "AEB2FF", "83FFEA"]):
        beam(
            0.743,
            -0.419 + h * 0.031,
            0.217,
            -1.044 + h * 0.031,
            0.024,
            0.358,
            mat(c1, "light"),
        )

    crown()


def solid(name, c):
    o = b.data.materials.new(name)
    o.use_nodes = True
    e = o.node_tree.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*c, 1)
    o.node_tree.links.new(
        e.outputs[0], o.node_tree.nodes.get("Material Output").inputs[0]
    )
    return o


# Render each source at its model's sampling density. The short names identify
# the compact (lowercase) and large (uppercase) casts in the light pass.
for mini in [False, True]:
    for i in range(6):
        start(i)
        a = [0.59, 0.45, 0.8, 0.57, 0.738, 1.01][j]
        d = [0.69, 0.674, 0.67, 0.89, 0.812, 1.075][j]
        w = [0.37, 0.395, 0.354, 0.405, 0.441, 0.386][j]
        if j == 4:
            storm()
        else:
            if mini:
                compact()
            else:
                bastion()
                seat()
            wing()
        for obj in s.objects:
            if obj.type == "MESH":
                obj.scale.y = [1, 1.21, 1.23, 1.33, 1.32, 1.36][j]
        s.cycles.samples = 12
        shoot(
            ("fffusl" if mini else "FFFFSF")[j] + str(j),
            (384 if j < 3 else 400) if mini else 1072,
            scale=[1.8, 2.25 if mini else 2, 2.48, 3 if mini else 2.99, 3.42, 3.85][j],
        )
for f in ["A", "M", "T"]:
    start(6)
    mini = False
    a = 1.23
    d = 1.18
    w = 0.448
    if f == "A":
        elite()
        for obj in s.objects:
            if obj.type == "MESH":
                obj.scale.y = 1.325
        ring(1.735, 0.074, -0.61, gold, 128, y=-0.123)
        ring(1.776, 0.013, -0.538, hot, 128, y=-0.123)
    else:
        tiny = f == "T"
        ring(
            1.61, 0.165 if tiny else 0.118, -0.5, solid("Honey", (1.9, 0.59, 0.018)), 96
        )
        if not tiny:
            ring(1.656, 0.022, -0.383, hot, 96)
        # One chamfered metal stamping, separated from the rim by air
        p = [
            (0, 1.9),
            (0.204, 1.9),
            (0.36, 0.563),
            (0.941, 1.175),
            (1.168, 1.175),
            (0.975, -0.375),
            (0, -1.201),
        ]
        if tiny:
            p = [
                (0, 1.913),
                (0.25, 1.913),
                (0.381, 0.42),
                (1.133, 1.073),
                (1.133, -0.363),
                (0, -1.145),
            ]
        p += [(-x, y) for x, y in reversed(p[1:-1])]
        face(p, gold, 0.091, 0.046)
        face(p, solid("Sun", (2.35, 0.72, 0.019)), 0.16, 0.021, k=0.945)
        if not tiny:
            pair(
                [(0.584, 0.45), (1.01, 0.909), (0.827, -0.25), (0.37, -0.568)],
                deep,
                0.207,
                0.034,
            )
        P = [
            (0, 1.166 if tiny else 1.283),
            (0.837 if tiny else 0.725, 0.064),
            (0, -1.27),
            (-0.754 if tiny else -0.681, 0.064),
        ]
        face(P, dark, 0.34, 0.017, k=1.075)
        if tiny:
            surface(
                [(x, y, 0.419) for x, y in P] + [(-0.148, 0.048, 0.83)],
                [(4, (i + 1) % 4, i) for i in range(4)],
                [
                    solid("Ruby", (2.6, 0.003, 0.072)),
                    solid("Red", (0.98, 0.001, 0.018)),
                    solid("Wine", (0.41, 0.001, 0.01)),
                    solid("Blush", (3, 0.164, 0.223)),
                ],
            )
        else:
            cut(P, 0.37)
    s.cycles.samples = 12
    shoot("H" + f, 1072 if f == "A" else 400, scale=4.84 if f == "A" else 4.1)
