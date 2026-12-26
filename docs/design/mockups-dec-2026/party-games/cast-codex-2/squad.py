"""The stores crew. Metres, +X forward, +Z up. Blender 4.3 Cycles."""

import sys, math
from pathlib import Path
from math import sin, cos, pi
import bpy as b
import numpy as np
from mathutils import Vector as V, Matrix

# Import only the previous board's geometry helpers, with its job queue empty.
queue = sys.argv[sys.argv.index("--") + 2 :]
sys.argv = sys.argv[: sys.argv.index("--") + 2]
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "cast-codex"))
import render as r
from render import Mount, mesh, rgb, root, surface

names = "captain switch bank luna relay surge veil".split()
# Main enamel, counter-colour, charged glass, woven insulation.
colours = [
    "15181e eba40a 17cff5 151922",
    "cc162c f8dfba 44faff 3b151e",
    "e1880c 313635 92ffbe 262122",
    "e3e9df ec4811 ff8517 2b343f",
    "008664 f7c953 bcff39 093132",
    "1951c6 9af3f7 ffc223 102049",
    "7636b0 de80ff ff4d92 32144c",
]
bolt = [
    (-0.036, 0.150),
    (0.084, -0.018),
    (0.016, -0.018),
    (0.052, -0.158),
    (-0.086, 0.036),
    (-0.018, 0.036),
    (-0.082, 0.150),
]


def stamp(M, x, z, d, size, k="G"):
    M.panel(k, [(x + a * size, z + c * size) for a, c in bolt], d, 0.009, 0.0018)


def paint(k, col):
    surface(k, col, 0.56, 0.35)
    m = r.mats[k]
    tree = m.node_tree

    def node(typ):
        return tree.nodes.new("ShaderNode" + typ)

    def join(a, x, c, y):
        tree.links.new(a.outputs[x], c.inputs[y])

    bs = tree.nodes.get("Principled BSDF")
    tex = node("TexCoord")
    n = node("TexNoise")
    n.inputs["Scale"].default_value = 104
    n.inputs["Detail"].default_value = 4
    join(tex, "Object", n, "Vector")
    patina = node("ValToRGB")
    ramp = patina.color_ramp
    ramp.elements[0].position = 0.27
    ramp.elements[0].color = tuple(v * 0.38 for v in rgb(col)[:3]) + (1,)
    ramp.elements[1].position = 0.58
    ramp.elements[1].color = rgb(col)
    ramp.elements.new(0.66).color = rgb(col)
    ramp.elements.new(0.691).color = rgb("293039")
    ramp.elements.new(0.724).color = rgb("a6a596")
    join(n, "Fac", patina, 0)
    join(patina, "Color", bs, "Base Color")
    bump = node("Bump")
    bump.inputs["Strength"].default_value = 0.28
    bump.inputs["Distance"].default_value = 0.00064
    join(n, "Fac", bump, "Height")
    join(bump, "Normal", bs, "Normal")


def materials():
    p, t, g, f = colours[i].split()
    for k, c in [("P", p), ("T", t), ("D", "242932"), ("S", "716e63")]:
        if i and hero:
            paint(k, c)
        else:
            surface(k, c, 0.42, 0.28)
    surface("edge", "afa795", 0.84, 0.30)
    surface("K", "090c13", 0.12, 0.58)
    surface("F", "191e26", 0.15, 0.62)
    surface("R", f if i else "eda000", 0.07, 0.56)
    surface("G", g, 0.31, 0.16, 2.9)
    surface("bolt", "ffb916", 0.24, 0.21, 1.25)
    surface("V", g, 0.72, 0.135, 0.16 if i else 0.57)
    if i:
        tree = r.mats["V"].node_tree
        norm = tree.nodes.new("ShaderNodeNewGeometry")
        sep = tree.nodes.new("ShaderNodeSeparateXYZ")
        tree.links.new(norm.outputs["Normal"], sep.inputs[0])
        rem = tree.nodes.new("ShaderNodeMapRange")
        rem.inputs[1].default_value = -0.6
        rem.inputs[2].default_value = 0.5
        tree.links.new(sep.outputs[2], rem.inputs[0])
        band = tree.nodes.new("ShaderNodeValToRGB")
        ramp = band.color_ramp
        ramp.elements[0].color = rgb("070c16")
        ramp.elements[1].color = rgb("060a1a")
        for u, c in [(0.27, g), (0.47, g), (0.58, "101628"), (0.76, "31435a")]:
            ramp.elements.new(u).color = rgb(c)
        tree.links.new(rem.outputs[0], band.inputs[0])
        for socket in ("Base Color", "Emission Color"):
            tree.links.new(
                band.outputs[0], tree.nodes.get("Principled BSDF").inputs[socket]
            )


def shell(M, k, rows, N=16, power=0.77, bev=0.008, smooth=False):
    """Loft transverse plate sections. Last value pitches a section at the front."""
    vs = []
    fs = []

    def sp(x):
        return math.copysign(abs(x) ** power, x)

    for row in rows:
        z, w, l, y, *tilt = row
        for j in range(N):
            a = 2 * pi * j / N
            vs.append(
                M(w * sp(sin(a)), z + (tilt or [0])[0] * cos(a), y + l * sp(cos(a)))
            )
    for n in range(len(rows) - 1):
        for j in range(N):
            a = n * N + j
            c = n * N + (j + 1) % N
            fs.append((a, c, c + N, a + N))
    fs.extend([list(reversed(range(N))), list(range(len(vs) - N, len(vs)))])
    return mesh(k, vs, fs, bev, smooth)


def visor(M):
    # Each window has its own upper and lower curves, laid around one helmet seal.
    widths = [0, 1.32, 1.03, 1.53, 1.17, 1.45, 1.22]

    def point(a, u, lift=0):
        q = abs(a)
        top = [
            0,
            0.034 + 0.044 * q,
            0.05 - 0.012 * q,
            0.121 - 0.052 * q,
            0.075 - 0.048 * q,
            0.025 + 0.065 * q,
            0.063 - 0.027 * q,
        ][i]
        bot = [
            0,
            -0.061 + 0.082 * q,
            -0.023 - 0.014 * q,
            -0.097 + 0.048 * q,
            -0.052 + 0.025 * q,
            -0.075 + 0.03 * q,
            -0.081 + 0.104 * q,
        ][i]
        z = bot + u * (top - bot)
        rad = 0.177 + lift - (0.013 if i != 3 else 0.053) * (u * 2 - 1) ** 2
        ang = a * widths[i]
        return rad * sin(ang) * 0.894, z, rad * cos(ang) + 0.009

    for key, off in [("K", -0.004), ("V", 0.002)]:
        vs = []
        fs = []
        for v in range(17):
            for j in range(49):
                a = (j / 24 - 1) * (1.07 if key == "K" else 1)
                x, z, d = point(a, v / 16, off)
                vs.append(M(x, z * (1.24 if key == "K" else 1), d))
                n = len(vs) - 1
                if v and j:
                    fs.append((n - 50, n - 49, n, n - 1))
        o = mesh(key, vs, fs, smooth=True)
        o.modifiers.new("Glass", "SOLIDIFY").thickness = 0.006
    for u in [0, 1]:
        M.wire(
            "D" if u else "S",
            [point(t, u, 0.003) for t in np.linspace(-1, 1, 42)],
            0.011 if u else 0.006,
        )
    for a, c in [(-0.95, -0.54), (0.54, 0.95)]:
        M.wire("G", [point(t, 0.12, 0.004) for t in np.linspace(a, c, 16)], 0.0028)


def helmet():
    shell(
        H,
        "D",
        [
            (-0.146, 0.076, 0.10, 0.002),
            (-0.078, 0.13, 0.135, -0.008),
            (0.015, 0.139, 0.154, -0.014),
            (0.11, 0.122, 0.123, -0.02),
            (0.155, 0.085, 0.09, -0.01),
        ],
        18,
    )
    high = [0, 0.183, 0.165, 0.18, 0.153, 0.174, 0.16][i]
    brim = [0, 0.154, 0.195, 0.098, 0.217, 0.15, 0.15][i]
    shell(
        H,
        "P",
        [
            (0.038 if i != 3 else 0.078, 0.153, brim, -0.012, 0.038),
            (0.106, 0.152, 0.152, -0.017, 0.02),
            (high - 0.018, 0.106, 0.126, -0.025),
            (high, 0.071, 0.088, -0.031),
        ],
        12 if i in (2, 5) else 24,
        0.56 if i == 2 else 0.89,
        0.009,
    )
    visor(H)
    if i != 3:
        shell(
            H,
            "P" if i in (1, 2, 5) else "D",
            [
                (-0.139, 0.075, 0.073, 0.07),
                (-0.112, 0.107, 0.093, 0.064),
                (-0.072, 0.12, 0.086, 0.063, -0.011),
                (-0.025, 0.127, 0.06, 0.05, -0.032),
            ],
            12,
            0.63,
        )
        H.slab("K", 0, -0.092, 0.155, 0.104, 0.056, 0.021, 0.011)
        for j in range(-2, 3):
            H.slab("S", j * 0.017, -0.092, 0.168, 0.008, 0.044, 0.009, 0.002, j * 0.08)
    for s in (-1, 1):
        ear = Mount(
            H(0.142 * s, -0.009, -0.033), H.R @ Matrix.Rotation(s * pi / 2, 3, "Z")
        )
        if i in (3, 4, 6):
            for k, d, rad in [
                ("D", 0.009, 0.077),
                ("P", 0.026, 0.064),
                ("S", 0.039, 0.043),
                ("K", 0.044, 0.034),
            ]:
                ear.rod(k, (0, 0, d - 0.016), (0, 0, d), rad)
            stamp(ear, 0, 0, 0.048, 0.17)
        else:
            ear.slab("D", 0, 0, 0, 0.158, 0.173, 0.048, 0.033, -s * 0.22)
            ear.slab("P", 0, 0.006, 0.026, 0.128, 0.143, 0.025, 0.03, -s * 0.22)
            for j in (-1, 0, 1):
                ear.slab(
                    "K", j * 0.028, 0, 0.041, 0.014, 0.071, 0.009, 0.004, -s * 0.36
                )
        if i == 1:
            ear.panel(
                "P",
                [
                    (s * x, z)
                    for x, z in [
                        (-0.095, 0.017),
                        (0.184, 0.094),
                        (0.157, 0.053),
                        (0.095, 0.04),
                        (0.028, -0.03),
                    ]
                ],
                0.04,
                0.025,
            )
            ear.slab("T", s * 0.063, 0.058, 0.056, 0.203, 0.014, 0.01, 0.003, s * 0.381)
        if i == 2:
            H.slab("P", s * 0.111, 0.011, 0.134, 0.052, 0.166, 0.074, 0.013, -s * 0.15)
            H.slab("S", s * 0.117, 0.037, 0.173, 0.023, 0.039, 0.01)
        if i == 5:
            ear.panel(
                "P",
                [
                    (s * x, z)
                    for x, z in [
                        (-0.078, 0.033),
                        (0.046, 0.076),
                        (0.17, 0.063),
                        (0.19, -0.053),
                        (0.04, -0.113),
                    ]
                ],
                0.027,
                0.038,
            )
            ear.slab("T", s * 0.097, 0.003, 0.05, 0.103, 0.023, 0.012, 0.008, -s * 0.18)
    if i == 1:
        fin = Mount(H(0, 0), H.R @ Matrix.Rotation(pi / 2, 3, "Z"))
        fin.panel(
            "P",
            [(-0.139, 0.088), (-0.04, 0.192), (0.19, 0.234), (0.11, 0.12)],
            0,
            0.041,
        )
        fin.slab("T", 0.056, 0.185, 0, 0.173, 0.015, 0.045, 0.004, 0.18)
    if i in (2, 4):
        H.slab("P", 0, 0.088, 0.126, 0.322 if i == 2 else 0.361, 0.036, 0.18, 0.042)
        H.slab("D", 0, 0.069, 0.188, 0.271, 0.012, 0.062, 0.01)
        H.slab("T", 0, 0.135, -0.017, 0.079, 0.067, 0.298, 0.013)
    if i == 3:
        H.hoop("P", 0, 0.014, 0.031, 0.163, 0.021)
        H.slab("D", 0, 0.163, 0.018, 0.116, 0.064, 0.135)
        for j in range(3):
            H.slab("G", 0.032 * (j - 1), 0.163, 0.088, 0.019, 0.029, 0.006)
    if i == 6:
        hood = [
            (-0.215, -0.208),
            (-0.221, -0.023),
            (-0.183, 0.137),
            (-0.11, 0.202),
            (0, 0.228),
            (0.11, 0.202),
            (0.183, 0.137),
            (0.221, -0.023),
            (0.215, -0.208),
        ]
        for j in range(8):
            H.wire(
                "R",
                [
                    (
                        x * (1 - 0.022 * j),
                        z - 0.007 * j,
                        0.132 - 0.041 * j - 0.06 * abs(x),
                    )
                    for x, z in hood
                ],
                0.048,
            )
        H.wire(
            "T", [(x * 0.91, z - 0.015, 0.174 - 0.08 * abs(x)) for x, z in hood], 0.008
        )


def armour():
    # Underlapping abdominal lames and a broad segmented shoulder yoke.
    for j in range(3):
        C.panel(
            "D" if j != 2 else "P",
            [
                (-0.158, -0.11),
                (-0.119, -0.191),
                (0, -0.224),
                (0.119, -0.191),
                (0.158, -0.11),
            ],
            0.105 + j * 0.014,
            0.051,
            0.008,
        ).location += C.R @ V((0, 0, j * 0.062))
    C.panel(
        "D",
        [
            (-0.215, 0.149),
            (-0.117, 0.195),
            (0, 0.149),
            (0.117, 0.195),
            (0.215, 0.149),
            (0.178, -0.045),
            (0, -0.133),
            (-0.178, -0.045),
        ],
        0.126,
        0.086,
        0.017,
    )
    for s, n in [(-1, "R"), (1, "L")]:
        plate = Mount(
            C(0.112 * s, 0.053, 0.152), C.R @ Matrix.Rotation(s * 0.365, 3, "Z")
        )
        plate.panel(
            "P",
            [
                (x * s, z)
                for x, z in [
                    (-0.095, 0.052),
                    (0.018, 0.141),
                    (0.096, 0.118),
                    (0.115, 0.023),
                    (0.078, -0.062),
                    (-0.066, -0.133),
                ]
            ],
            0,
            0.068,
            0.012,
        )
        plate.slab("T", s * 0.016, 0.048, 0.039, 0.135, 0.021, 0.014, 0.006, s * 0.49)
        for x, z in [(0.073, 0.086), (0.058, -0.04)]:
            plate.rod("S", (x * s, z, 0.03), (x * s, z, 0.043), 0.008)
        plate.slab("D", s * 0.034, 0.113, 0.012, 0.071, 0.122, 0.061, 0.014, -s * 0.34)
        for j in range(3):
            plate.slab(
                "G" if j < i % 3 + 1 else "S",
                s * (0.022 + j * 0.008),
                0.083 + 0.022 * j,
                0.045,
                0.047,
                0.011,
                0.007,
                0.003,
                -s * 0.34,
            )
        # Shoulder bells with different nesting depths and trim
        A = Mount(J["sh" + n], J["Rc"])
        w = [0, 0.131, 0.181, 0.144, 0.135, 0.164, 0.139][i]
        h = [0, 0.132, 0.165, 0.147, 0.123, 0.15, 0.125][i]
        if i == 4 and s < 0:
            w += 0.041
            h += 0.045
        if action in ["climb", "swing"]:
            w *= 0.82
            h *= 0.63
        for j in range(3 if i in [2, 5] else 2):
            z = -0.068 * j
            shell(
                A,
                ["P", "T", "D"][j],
                [
                    (z - 0.047, w, 0.155, 0, -0.018),
                    (z + 0.024, w, 0.153, 0),
                    (z + h * 0.77, w * 0.75, 0.122, -0.002),
                    (z + h, w * 0.33, 0.074, 0),
                ],
                12,
                0.65 if i != 3 else 0.95,
                0.012,
            )
        A.slab("D", 0, 0.008, 0.153, w * 1.27, 0.065, 0.024, 0.014)
        for j in range(3):
            A.slab(
                "G" if j == 2 else "S",
                s * (j - 1) * 0.038,
                0.006,
                0.168,
                0.021,
                0.034,
                0.008,
                0.005,
                -s * 0.31,
            )
        for key, lower, w, zoff in [
            ("hp", "kn", 0.097, -0.08),
            ("kn", "an", 0.085, 0.112),
            ("el", "wr", 0.081, 0.01),
        ]:
            u = V(J[key + n])
            v = V(J[lower + n])
            z = (u - v).normalized()
            y = z.cross(V((1, 0, 0))).normalized()
            L = Mount(u.lerp(v, 0.5), Matrix((y.cross(z), y, z)).transposed())
            # Overlap flexible sleeves without bridging knee or elbow.
            shell(
                L,
                "D",
                [
                    (-0.112, w * 0.82, w * 0.85, 0),
                    (0.081, w * 1.03, w * 1.04, 0),
                    (0.105, w * 0.92, w * 0.98, 0),
                ],
                12,
                0.83,
            )
            L.panel(
                "P" if key != "hp" or i in [1, 2, 3, 5] else "D",
                [
                    (-w, 0.083),
                    (-w * 0.57, 0.121),
                    (w * 0.69, 0.096),
                    (w, -0.066),
                    (0, -0.124),
                    (-w * 0.83, -0.083),
                ],
                w * 0.79,
                0.058,
                0.009,
            )
            for j in range(2):
                L.slab(
                    "T" if j == 0 else "D",
                    0,
                    0.061 - j * 0.025,
                    w * 0.8 + 0.033,
                    1.39 * w,
                    0.014,
                    0.008,
                    0.004,
                    s * 0.137,
                )
            if key == "kn":
                L.slab("P", 0, 0.194, 0.089, 0.157, 0.175, 0.084, 0.037)
                L.slab("D", 0, 0.175, 0.133, 0.109, 0.064, 0.021, 0.015)
                L.slab("S", 0, 0.17, 0.144, 0.079, 0.009, 0.008)
            if key == "el":
                L.slab("G", 0, -0.032, 0.099, 0.019, 0.089, 0.009)
        B = Mount(J["an" + n], J["Rfoot" + n])
        B.slab("P", 0, -0.03, 0.106, 0.143, 0.075, 0.141, 0.022)
        B.slab("D", 0, -0.058, 0.148, 0.137, 0.053, 0.1, 0.017)
        B.slab("T", 0, -0.033, 0.183, 0.1, 0.018, 0.012)
    shell(C, "D", [(-0.362, 0.174, 0.125, 0), (-0.28, 0.171, 0.126, 0)], 16)
    for j in range(-2, 3):
        M = Mount(
            C(0.079 * j, -0.314, 0.137 - 0.015 * j * j),
            C.R @ Matrix.Rotation(0.42 * j, 3, "Z"),
        )
        M.slab("R" if j else "S", 0, 0, 0, 0.076, 0.114, 0.067)
        M.slab("D", 0, 0.021, 0.04, 0.078, 0.044, 0.022)
        M.slab("T", 0, 0.019, 0.052, 0.034, 0.014, 0.008)
    # A live bolt between two contacts, matching the Captain's mark.
    crest = [
        (-0.083, 0.094),
        (0.083, 0.094),
        (0.093, 0.031),
        (0.059, -0.077),
        (0, -0.115),
        (-0.059, -0.077),
        (-0.093, 0.031),
    ]
    C.panel("S", crest, 0.19, 0.042, 0.008)
    C.panel("K", [(x * 0.91, y * 0.91) for x, y in crest], 0.213, 0.014, 0.004)
    stamp(C, 0, 0.002, 0.222, 0.55, "bolt")
    for j in [-1, 1]:
        C.slab("T", j * 0.066, 0.03, 0.224, 0.011, 0.074, 0.008, 0.003, -j * 0.17)
    # Pack includes a high-contrast mark for the rear game camera.
    M = Mount(C(0, 0, -0.184), C.R @ Matrix.Rotation(pi, 3, "Z"))
    M.slab("D", 0, 0.012, 0, 0.385, 0.489, 0.168, 0.065)
    M.slab("P", 0, 0.017, 0.085, 0.331, 0.424, 0.061, 0.049)
    M.slab("K", 0, 0.039, 0.115, 0.188, 0.301, 0.031, 0.044)
    stamp(M, 0, 0.04, 0.135, 0.81, "bolt")
    for s in (-1, 1):
        M.rod("P", (s * 0.169, -0.158, 0.081), (s * 0.169, 0.19, 0.081), 0.05)
        for j in range(3):
            M.slab("G", s * 0.155, 0.128 - j * 0.074, 0.134, 0.061, 0.042, 0.013)
        if i == 4 and s == 1:
            for j in range(2):
                x = 0.203 + 0.064 * j
                M.rod("D", (x, 0, 0), (x, 0.54 - 0.112 * j, 0), 0.019)
                M.rod("G", (x, 0.518 - 0.112 * j, 0), (x, 0.55 - 0.112 * j, 0), 0.022)
                M.rod("P", (x, 0.07, 0), (x, 0.33 - 0.074 * j, 0), 0.035)
        if i == 3:
            M.rod("T", (s * 0.208, -0.171, 0), (s * 0.208, 0.261, 0), 0.061)
            M.wire(
                "D",
                [
                    (s * 0.208, 0.248, 0),
                    (s * 0.255, 0.35, 0.01),
                    (s * 0.115, 0.285, -0.149),
                    (s * 0.121, 0.25, -0.25),
                ],
                0.019,
            )
        if i == 5:
            M.slab("P", s * 0.19, 0.108, 0.007, 0.119, 0.539, 0.17, 0.029, -s * 0.28)
            for j in range(4):
                M.slab(
                    "T",
                    s * (0.209 + 0.013 * j),
                    0.198 + 0.046 * j,
                    0.103,
                    0.147,
                    0.019,
                    0.038,
                    0.006,
                    -s * 0.28,
                )
    if i in [1, 4, 6]:
        for j in range(4):
            C.wire(
                "R",
                [
                    (
                        0.191 * cos(a),
                        0.179 + 0.031 * j - 0.048 * sin(a) + 0.033 * cos(a + j * 0.51),
                        0.164 * sin(a),
                    )
                    for a in np.linspace(0, 6.5, 48)
                ],
                0.038,
            )
        if i == 6:
            for s in [-1, 1]:
                C.panel(
                    "R",
                    [
                        (s * x, z)
                        for x, z in [
                            (0.05, -0.298),
                            (0.167, -0.31),
                            (0.316, -0.792),
                            (0.091, -0.904),
                        ]
                    ],
                    -0.14,
                    0.021,
                )
    else:
        shell(C, "D", [(0.163, 0.204, 0.171, 0), (0.233, 0.185, 0.164, 0, -0.047)], 18)
        shell(
            C,
            "T",
            [(0.224, 0.19, 0.169, 0, -0.047), (0.244, 0.189, 0.169, 0, -0.047)],
            18,
        )


def build():
    global C, H, J
    b.ops.wm.read_factory_settings(use_empty=True)
    r.scene = b.context.scene
    r.mats = {}
    materials()
    J = np.load(root / (action + ".npz"))
    C = Mount(J["chs"], J["Rc"])
    H = Mount(J["hed"], J["Rh"])
    for key in J.files:
        if not key.startswith("v_"):
            continue
        n = key[2:]
        k = "P"
        for prefix, m in [
            ("cloth", "F"),
            ("trim", "T"),
            ("heavy", "D"),
            ("seam", "K"),
            ("glove", "K"),
            ("boot", "D"),
            ("seal", "K"),
            ("sole", "K"),
            ("dark", "K"),
            ("visor", "V"),
            ("light", "G"),
            ("bolt", "bolt"),
            ("drape", "R"),
            ("lining", "R"),
            ("print", "K"),
            ("armour_armourbelt", "D"),
        ]:
            if n.startswith(prefix):
                k = m
                break
        mesh(k, J[key].tolist(), J["f_" + n].tolist(), smooth=True)
    if i:
        helmet()
        armour()
    build = [
        (1, 1, 1),
        (0.97, 0.94, 0.987),
        (1.105, 1.19, 0.964),
        (1, 0.986, 1.025),
        (0.99, 1.02, 0.958),
        (1.015, 1.075, 1.055),
        (0.96, 0.94, 1.047),
    ][i]
    b.context.view_layer.update()
    for o in list(r.scene.objects):
        if i and hero and o.data.materials[0].name in ("P", "T", "D"):
            for mod in o.modifiers:
                if mod.type == "BEVEL":
                    o.data.materials.append(r.mats["edge"])
                    mod.material = 1
        o.matrix_world = Matrix.Diagonal((*build, 1)) @ o.matrix_world
    return build


def studio(tag, scale):
    scene = r.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 14
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.resolution_percentage = 100
    scene.world = b.data.worlds.new("Hangar")
    scene.world.color = (0.135, 0.162, 0.234)
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    for pos, power, size, col in [
        ((3, -3, 4), 310, 2.3, "ffebd9"),
        ((3, 3, 2), 90, 2, "c8dcff"),
        ((-2, 2, 3), 480, 1, "d4edff"),
        ((-2, -2, 2), 360, 0.6, "b6cdff"),
        ((2, -0.6, 0.4), 18, 0.35, "ffffff"),
    ]:
        b.ops.object.light_add(type="AREA", location=pos)
        o = b.context.object
        o.data.energy = power * (0.48 if action == "run" and pos[0] < 0 else 1)
        o.data.color = rgb(col)[:3]
        o.data.shape = "RECTANGLE"
        o.data.size = size
        o.data.size_y = 3
        o.rotation_euler = (
            (V((0, 0, 1.25)) - o.location).to_track_quat("-Z", "Y").to_euler()
        )
    b.ops.object.camera_add()
    cam = scene.camera = b.context.object
    cam.data.type = "ORTHO"
    import json
    from bpy_extras.object_utils import world_to_camera_view

    def shoot(label, az, elev, target, span, w, h, samples):
        cam.data.ortho_scale = span
        cam.location = V(target) + V((9 * cos(az), 9 * sin(az), elev))
        cam.rotation_euler = (
            (V(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        )
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        scene.cycles.samples = samples
        scene.cycles.sample_clamp_indirect = 2
        scene.cycles.sample_clamp_direct = 7
        scene.render.filepath = str(root / (tag + "-" + label + ".png"))
        b.context.view_layer.update()
        if not hero:
            points = {}
            for n in ["L", "R"]:
                hand = V(J["wr" + n]) + V(J["Rhand" + n][:, 0]) * 0.071
                p = world_to_camera_view(
                    scene, cam, V(tuple(a * b for a, b in zip(hand, scale)))
                )
                points[n] = [p.x * w, (1 - p.y) * h]
            (root / (tag + "-" + label + ".json")).write_text(json.dumps(points))
        b.ops.render.render(write_still=True)

    if not hero:
        shoot(
            action,
            {"swing": -1.19, "climb": 1.635, "run": -2.85, "float": -0.29}[action],
            2.48 if action == "run" else 0.5,
            (0, 0, 1.16),
            2.96,
            224,
            240,
            8 if action == "run" else 4,
        )
    else:
        a = [-0.33, -0.44, 0.33, 0.41, -0.47, 0.46, -0.37][i]
        if mode == "proof":
            shoot(
                "proof",
                a,
                0.38,
                tuple(V(J["hed"] * scale) - V((0, 0, 0.167))),
                1.12,
                354,
                342,
                4,
            )
        else:
            shoot("full", a, 0.47, (0, 0, 1.112), 2.44, 600, 1024, 10)
            if i:
                shoot(
                    "portrait",
                    a * 1.43,
                    0.14,
                    tuple(V(J["hed"] * scale) - V((0, 0, 0.183))),
                    1.167,
                    820,
                    780,
                    16,
                )


for job in queue:
    mode, who = job.split("-")
    i = names.index(who)
    hero = mode in ["proof", "studio"]
    for action in (
        [who]
        if hero
        else (["run"] if mode == "rear" else ["swing", "climb", "run", "float"])
    ):
        scale = build()
        studio(who, scale)
        J.close()
