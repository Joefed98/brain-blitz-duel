"""Blender pick studio. Use one Captain mesh, one pose and fixed orthographic cameras."""

from pathlib import Path
import sys, math
from math import sin, cos, pi
import bpy as b
from mathutils import Matrix, Vector as V
import numpy as np

jobs = sys.argv[sys.argv.index("--") + 2 :]
sys.argv = sys.argv[: sys.argv.index("--") + 2]
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "cast-codex-2"))
import squad as prev
from squad import Mount, r, mesh, shell, stamp, surface, rgb, root

J = np.load(root / "captain.npz")
H = Mount(J["hed"], J["Rh"])
C = Mount(J["chs"], J["Rc"])
prev.J, prev.C, prev.H, prev.action = J, C, H, "captain"
# Finish: reflectance, roughness, metal fraction and anisotropy.
metals = [
    None,
    ("b27240", 0.323, 0.88, 0.08),
    ("d5dee2", 0.31, 0.94, 0.84),
    ("606975", 0.305, 0.83, 0.19),
    ("14161b", 0.15, 0.43, 0.01),
    ("edb94c", 0.221, 0.93, 0.26),
    ("95a0a9", 0.39, 0.85, 0.1),
    ("b8735c", 0.245, 0.92, 0.6),
    ("abbbc7", 0.115, 0.99, 0.08),
]
lights = ["", "12dcff", "ffae0f", "ff1422", "effaff"]


def metal(k, f):
    col, roughness, metallic, anis = metals[f]
    surface(k, col, metallic, roughness)
    tree = r.mats[k].node_tree
    bs = tree.nodes.get("Principled BSDF")
    if "Anisotropic" in bs.inputs:
        bs.inputs["Anisotropic"].default_value = anis
    bs.inputs["Coat Weight"].default_value = 0.68 if f == 4 else 0.12

    def node(t):
        return tree.nodes.new("ShaderNode" + t)

    def link(a, x, c, y):
        tree.links.new(a.outputs[x], c.inputs[y])

    coord = node("TexCoord")
    stretch = node("VectorMath")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = (
        (0.39, 0.25, 4.6) if f == 2 else ((0.6, 0.36, 19) if f == 7 else (1, 1, 1))
    )
    link(coord, "Object", stretch, 0)
    noise = node("TexNoise")
    noise.inputs["Scale"].default_value = 84
    noise.inputs["Detail"].default_value = 3
    link(stretch, 0, noise, "Vector")
    wear = node("TexNoise")
    wear.inputs["Scale"].default_value = 155
    wear.inputs["Detail"].default_value = 2
    link(coord, "Object", wear, "Vector")
    patina = node("ValToRGB")
    ramp = patina.color_ramp
    ramp.elements[0].position = 0.24
    ramp.elements[0].color = tuple(x * 0.56 for x in rgb(col)[:3]) + (1,)
    ramp.elements[1].position = 0.59
    ramp.elements[1].color = rgb(col)
    ramp.elements.new(0.703 if f != 1 else 0.66).color = rgb(col)
    ramp.elements.new(0.737 if f != 1 else 0.685).color = rgb(
        "3e4446" if f != 1 else "334e4a"
    )
    ramp.elements.new(0.77).color = rgb("d4d1c7")
    link(wear, 0, patina, 0)
    link(patina, 0, bs, "Base Color")
    rub = node("MapRange")
    rub.inputs[3].default_value = roughness - 0.123
    rub.inputs[4].default_value = roughness + 0.108
    link(noise, 0, rub, 0)
    link(rub, 0, bs, "Roughness")
    bump = node("Bump")
    bump.inputs["Distance"].default_value = 0.00048
    bump.inputs["Strength"].default_value = 0.08 if f in (4, 8) else 0.23
    link(noise, 0, bump, "Height")
    link(bump, 0, bs, "Normal")
    if f == 2:
        grain = node("ValToRGB")
        gr = grain.color_ramp
        gr.elements[0].position = 0.33
        gr.elements[0].color = rgb("606b73")
        gr.elements[1].position = 0.64
        gr.elements[1].color = rgb("ffffff")
        link(noise, 0, grain, 0)
        mix = node("MixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 0.67
        link(patina, 0, mix, 1)
        link(grain, 0, mix, 2)
        link(mix, 0, bs, "Base Color")
    if f == 6:
        # Raised lozenges in two alternating directions in object space.
        sep = node("SeparateXYZ")
        link(coord, "Object", sep, 0)

        def mathnode(op, a, c):
            m = node("Math")
            m.operation = op
            for u, v in enumerate([a, c]):
                if isinstance(v, (int, float)):
                    m.inputs[u].default_value = v
                else:
                    tree.links.new(v, m.inputs[u])
            return m.outputs[0]

        x = mathnode("ADD", sep.outputs[1], mathnode("MULTIPLY", sep.outputs[0], 0.29))
        z = sep.outputs[2]

        def ridge(a, c):
            def wave(q):
                return mathnode(
                    "ABSOLUTE", mathnode("SINE", mathnode("MULTIPLY", q, 39), 0), 0
                )

            return mathnode(
                "MAXIMUM",
                0,
                mathnode(
                    "SUBTRACT",
                    0.965,
                    mathnode("ADD", wave(a), mathnode("MULTIPLY", wave(c), 2.14)),
                ),
            )

        u = mathnode("ADD", x, z)
        v = mathnode("SUBTRACT", x, z)
        a = ridge(u, v)
        c = ridge(mathnode("ADD", v, 0.04028), mathnode("ADD", u, 0.04028))
        raised = node("Bump")
        raised.inputs["Distance"].default_value = 0.0064
        raised.inputs["Strength"].default_value = 0.78
        tread = mathnode("MAXIMUM", a, c)
        tree.links.new(tread, raised.inputs["Height"])
        tread_colour = node("ValToRGB")
        gr = tread_colour.color_ramp
        gr.elements[0].color = rgb("313942")
        gr.elements[1].position = 0.19
        gr.elements[1].color = rgb("ffffff")
        tree.links.new(tread, tread_colour.inputs[0])
        mix = node("MixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 0.96
        link(patina, 0, mix, 1)
        link(tread_colour, 0, mix, 2)
        link(mix, 0, bs, "Base Color")
        link(bump, 0, raised, "Normal")
        link(raised, 0, bs, "Normal")


def materials(f, l):
    prev.i = 2
    prev.hero = False
    prev.colours[2] = "525967 9da5ad " + lights[l] + " 171c22"
    prev.materials()
    metal("P", f)
    surface("T", "788391", 0.85, 0.29)
    surface("S", "989fa7", 0.8, 0.23)
    surface("D", "232931", 0.62, 0.32)
    surface("edge", "b2bac1" if f not in (1, 5, 7) else "ffd08c", 0.92, 0.25)
    surface("G", lights[l], 0.18, 0.21, 3.25)
    r.mats["bolt"] = r.mats["G"]
    bs = r.mats["V"].node_tree.nodes.get("Principled BSDF")
    bs.inputs["Emission Strength"].default_value = 0.92


def custom_window(h):
    def point(a, t, pad=0):
        q = abs(a)
        top, bot, width = {
            7: (0.076 - 0.049 * q, 0.008 - 0.069 * q, 1.38),
            8: (0.047 + 0.031 * q, -0.007 - 0.015 * q, 1.52),
            9: (0.092 - 0.051 * q, -0.102 + 0.115 * q, 0.91),
            10: (0.073 - 0.014 * q, -0.056 + 0.03 * q, 1.25),
            11: (0.04 + 0.024 * q, -0.032 - 0.04 * q, 1.42),
            12: (0.06 - 0.032 * q, -0.079 + 0.094 * q, 1.63),
        }[h]
        rad = 0.185 + pad - 0.009 * (2 * t - 1) ** 2
        return (
            0.89 * rad * sin(width * a),
            bot + t * (top - bot),
            rad * cos(width * a) + 0.012,
        )

    for k, p in [("K", -0.005), ("V", 0)]:
        vs = []
        fs = []
        for y in range(17):
            for x in range(49):
                a = x / 24 - 1
                u, z, d = point(a * (1.056 if p else 1), y / 16, p)
                vs.append(H(u, z * (1.25 if p else 1), d))
                n = len(vs) - 1
                if x and y:
                    fs.append((n - 50, n - 49, n, n - 1))
        mesh(k, vs, fs, smooth=True).modifiers.new(
            "Laminated", "SOLIDIFY"
        ).thickness = 0.006
    for t, k in [(0, "S"), (1, "P")]:
        H.wire(
            k,
            [point(a, t, 0.003) for a in np.linspace(-1, 1, 50)],
            0.006 if not t else 0.012,
        )
    for s in [-1, 1]:
        H.wire(
            "G",
            [point(s * q, 0.12, 0.004) for q in np.linspace(0.42, 0.95, 15)],
            0.0025,
        )


def head(h):
    if h <= 6:
        prev.i = h
        r.mats["R"] = r.mats["P"]
        prev.helmet()
        r.mats["R"] = r.mats["F"]
        return
    square = h in (8, 10)
    shell(
        H,
        "D",
        [
            (-0.144, 0.084, 0.094, 0.018),
            (-0.08, 0.138, 0.14, 0),
            (0.058, 0.151, 0.14, -0.015),
            (0.136, 0.107, 0.115, -0.02),
        ],
        16,
        0.59 if square else 0.9,
    )
    shell(
        H,
        "P",
        [
            (0.054, 0.163, 0.165, -0.019, 0.026),
            (0.097, 0.156, 0.16, -0.02),
            (0.142, 0.13, 0.128, -0.023),
            (0.16, 0.085, 0.087, -0.026),
        ],
        12 if square else 24,
        0.51 if square else 0.99,
    )
    shell(
        H,
        "P",
        [
            (-0.148, 0.08, 0.075, 0.065),
            (-0.126, 0.112, 0.093, 0.059),
            (-0.064, 0.129, 0.09, 0.058),
            (-0.03, 0.138, 0.081, 0.042),
        ],
        12,
        0.64,
    )
    custom_window(h)
    for s in [-1, 1]:
        M = Mount(
            H(s * 0.138, -0.011, -0.042), H.R @ Matrix.Rotation(s * pi / 2, 3, "Z")
        )
        M.slab("D", 0, 0, 0.01, 0.135, 0.162, 0.045, 0.03)
        for j in range(3):
            H.slab(
                "K",
                s * (0.053 + j * 0.016),
                -0.102,
                0.152 - 0.007 * j,
                0.009,
                0.043,
                0.009,
                0.003,
                -s * 0.4,
            )
        if h == 7:
            M.slab("P", 0, 0, 0.034, 0.129, 0.188, 0.044, 0.022, -s * 0.39)
            if s < 0:
                for j in range(2):
                    M.rod(
                        "S",
                        (0.058 * j, 0.028, 0.037),
                        (0.058 * j + 0.019, 0.276 - 0.06 * j, 0.037),
                        0.011,
                    )
                    M.rod(
                        "P",
                        (0.058 * j, 0.028, 0.037),
                        (0.058 * j + 0.011, 0.18 - 0.05 * j, 0.037),
                        0.021,
                    )
                M.slab("K", 0, 0, 0.062, 0.079, 0.083, 0.015)
                stamp(M, 0, 0, 0.07, 0.208)
        if h == 8:
            for j in range(3):
                M.slab(
                    "P",
                    0,
                    0.041 - 0.059 * j,
                    0.046,
                    0.213,
                    0.052,
                    0.085,
                    0.018,
                    -s * 0.12,
                )
            H.slab("P", s * 0.105, 0.115, 0, 0.092, 0.117, 0.262, 0.021)
            H.slab("D", s * 0.106, 0.133, 0.132, 0.064, 0.038, 0.02)
        if h == 9:
            M.panel(
                "P",
                [
                    (s * x, z)
                    for x, z in [
                        (-0.104, -0.107),
                        (-0.082, 0.101),
                        (0.05, 0.141),
                        (0.178, -0.064),
                        (0.12, -0.113),
                    ]
                ],
                0.029,
                0.05,
            )
            M.rod("T", (0, 0, 0.053), (0, 0, 0.068), 0.041)
        if h == 10:
            M.rod("P", (0, 0, 0.016), (0, 0, 0.068), 0.066)
            M.rod("K", (0, 0, 0.068), (0, 0, 0.074), 0.04)
            H.slab("P", s * 0.142, -0.016, 0.15, 0.059, 0.272, 0.072, 0.015, s * 0.06)
        if h == 11:
            for k, d, rad in [
                ("K", 0.024, 0.109),
                ("P", 0.062, 0.103),
                ("S", 0.074, 0.081),
                ("D", 0.084, 0.071),
                ("P", 0.093, 0.052),
            ]:
                M.rod(k, (0, 0, d - 0.022), (0, 0, d), rad)
            M.hoop("G", 0, 0, 0.095, 0.037, 0.003)
            stamp(M, 0, 0, 0.098, 0.16, "T")
            M.wire(
                "P",
                [(0, -0.055, 0.074), (0, -0.14, 0.063), (-s * 0.19, -0.132, -0.064)],
                0.015,
            )
        if h == 12:
            H.panel(
                "P",
                [
                    (s * x, z)
                    for x, z in [
                        (0, 0.069),
                        (0.095, 0.145),
                        (0.259, 0.126),
                        (0.172, 0.044),
                        (0.104, 0.031),
                    ]
                ],
                0.033,
                0.211,
                0.009,
            )
            H.slab("D", s * 0.185, 0.077, 0.141, 0.102, 0.017, 0.016, 0.004, s * 0.32)
            H.panel(
                "P",
                [
                    (s * x, z)
                    for x, z in [
                        (0.08, -0.081),
                        (0.187, 0.001),
                        (0.155, -0.135),
                        (0.018, -0.144),
                    ]
                ],
                0.078,
                0.097,
            )
    if h == 7:
        H.slab("P", -0.066, 0.144, 0.018, 0.078, 0.078, 0.24, 0.02, 0.21)
    if h == 8:
        H.slab("D", 0, -0.087, 0.15, 0.198, 0.096, 0.035)
        for j in range(3):
            H.slab("P", 0, -0.056 - j * 0.029, 0.172, 0.188 - j * 0.029, 0.016, 0.016)
    if h == 9:
        fin = Mount(H(0, 0), H.R @ Matrix.Rotation(pi / 2, 3, "Z"))
        fin.panel(
            "P",
            [
                (-0.153, 0.08),
                (-0.104, 0.208),
                (0.199, 0.285),
                (0.182, 0.221),
                (0.062, 0.109),
            ],
            0,
            0.061,
        )
        fin.slab("K", 0.036, 0.197, 0, 0.238, 0.025, 0.064, 0.006, 0.255)
        for s in [-1, 1]:
            H.slab("P", s * 0.106, -0.013, 0.109, 0.049, 0.217, 0.068, 0.01, -s * 0.33)
    if h == 10:
        H.slab("P", 0, 0.106, 0.166, 0.326, 0.095, 0.088)
        H.slab("P", 0, -0.1, 0.163, 0.313, 0.098, 0.084)
        for j in [-1, 0, 1]:
            H.slab("D", j * 0.071, -0.098, 0.207, 0.053, 0.013, 0.012)
        for j in [-1, 1]:
            H.slab("S", j * 0.055, 0, 0.201, 0.012, 0.143, 0.018)
    if h == 11:
        H.slab("P", 0, 0.131, -0.004, 0.115, 0.092, 0.299, 0.025)
        for j in range(3):
            H.slab("D", 0, 0.171, -0.091 + j * 0.061, 0.079, 0.025, 0.018)
    if h == 12:
        H.panel(
            "P",
            [
                (-0.054, -0.065),
                (0, -0.108),
                (0.054, -0.065),
                (0.034, -0.159),
                (0, -0.175),
                (-0.034, -0.159),
            ],
            0.145,
            0.046,
        )


def armour(weight):
    i = 2
    action = "stand"
    # Underlapping abdominal lames and a broad segmented shoulder yoke.
    for j in range(weight - 1):
        C.panel(
            "D" if j != 2 else "P",
            [
                (-0.158, -0.11),
                (-0.119, -0.191),
                (0, -0.224),
                (0.119, -0.191),
                (0.158, -0.11),
            ],
            0.119 + j * 0.014,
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
        w = [0, 0.097, 0.133, 0.166, 0.207][weight]
        h = [0, 0.074, 0.118, 0.15, 0.188][weight]
        for j in range(weight):
            z = -0.068 * j
            shell(
                A,
                ["P", "T", "D", "P"][j],
                [
                    (z - 0.047, w, 0.155, 0, -0.018),
                    (z + 0.024, w, 0.153, 0),
                    (z + h * 0.77, w * 0.75, 0.122, -0.002),
                    (z + h, w * 0.33, 0.074, 0),
                ],
                12,
                0.87 if weight < 3 else 0.55,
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
            if weight == 1 and key == "hp":
                continue
            w *= [0, 0.85, 1, 1.17, 1.34][weight]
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
    for s, n in [(-1, "R"), (1, "L")]:
        C.wire(
            "G",
            [
                (0.074 * s, -0.065, 0.198),
                (0.146 * s, -0.018, 0.179),
                (0.187 * s, 0.009, 0.162),
            ],
            0.0042,
        )
        C.wire(
            "G",
            [
                (0.073 * s, 0.121, 0.203),
                (0.116 * s, 0.144, 0.187),
                (0.17 * s, 0.166, 0.166),
            ],
            0.0038,
        )
        if weight >= 3:
            A = Mount(J["sh" + n], J["Rc"])
            A.slab("P", s * 0.127, -0.109, 0, 0.107, 0.215, 0.241, 0.037, s * 0.2)
            C.slab("P", s * 0.153, -0.231, 0.073, 0.101, 0.201, 0.147, 0.035, -s * 0.15)
            C.slab("D", s * 0.161, -0.21, 0.152, 0.086, 0.082, 0.02)
        if weight == 4:
            C.slab(
                "P", s * 0.195, -0.418, -0.021, 0.148, 0.289, 0.248, 0.042, s * 0.189
            )
            C.slab("P", s * 0.175, 0.154, 0.02, 0.121, 0.176, 0.283, 0.027, -s * 0.51)
            A = Mount(J["el" + n], J["Rc"])
            A.slab("P", -s * 0.054, -0.112, 0, 0.19, 0.248, 0.212, 0.041, -s * 0.388)
            for j in range(3):
                A.slab("D", -s * 0.067, -0.122 + j * 0.036, 0.11, 0.126, 0.02, 0.015)
    if weight == 4:
        shell(C, "P", [(0.13, 0.245, 0.187, 0), (0.241, 0.218, 0.191, 0, -0.064)], 16)
    elif weight >= 2:
        shell(C, "D", [(0.167, 0.175, 0.145, 0), (0.213, 0.166, 0.146, 0, -0.034)], 18)


def setup(h=1, f=3, l=1, k=0, weight=2):
    b.ops.wm.read_factory_settings(use_empty=True)
    r.scene = b.context.scene
    r.mats = {}
    if h == 0:
        prev.i = 0
        prev.materials()
    else:
        materials(f, l)
    for key in J.files:
        if not key.startswith("v_"):
            continue
        n = key[2:]
        if h and not n.startswith(
            ("cloth", "boot", "sole", "glove", "seal", "mine", "armour_armourchest")
        ):
            continue
        m = "P"
        for prefix, mat in [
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
                m = mat
                break
        mesh(m, J[key].tolist(), J["f_" + n].tolist(), smooth=True)
    if h:
        head(h)
        armour(weight)
        if k:
            kit(k)
        for o in r.scene.objects:
            if o.data.materials[0] in (r.mats["P"], r.mats["D"]):
                for mod in o.modifiers:
                    if mod.type == "BEVEL":
                        o.data.materials.append(r.mats["edge"])
                        mod.material = 1
    scene = r.scene
    scene.render.engine = "CYCLES"
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.cycles.sample_clamp_direct = 7
    scene.cycles.sample_clamp_indirect = 2
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.world = b.data.worlds.new("Steel")
    scene.world.color = (0.135, 0.16, 0.22)
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    for pos, power, w, height, col in [
        ((3, -3, 4), 355, 2.3, 3, "ffedd8"),
        ((3, 3, 2), 84, 1, 3, "c8dcff"),
        ((-2, 2, 3), 485, 1, 3, "d4edff"),
        ((-2, -2, 2), 310, 0.6, 3, "b6cdff"),
        ((2, -0.6, 0.4), 22, 0.35, 3, "ffffff"),
        ((1, 0, 4), 80, 2, 0.46, "ffffff"),
    ]:
        b.ops.object.light_add(type="AREA", location=pos)
        o = b.context.object
        o.data.energy = power
        o.data.color = rgb(col)[:3]
        o.data.shape = "RECTANGLE"
        o.data.size = w
        o.data.size_y = height
        o.rotation_euler = (
            (V((0, 0, 1.37)) - o.location).to_track_quat("-Z", "Y").to_euler()
        )
    b.ops.object.camera_add()
    scene.camera = b.context.object
    scene.camera.data.type = "ORTHO"


def shoot(label, az, z, span, w, h, samples, env=1, tilt=0.33):
    scene = r.scene
    cam = scene.camera
    cam.data.ortho_scale = span
    cam.location = (9 * cos(az), 9 * sin(az), z + tilt)
    cam.rotation_euler = (
        (V((0, 0, z)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.cycles.samples = samples
    for o in scene.objects:
        if o.type == "LIGHT":
            if "power" not in o:
                o["power"] = o.data.energy
            o.data.energy = o["power"] * env
    scene.world.color = (0.135 * env, 0.16 * env, 0.22 * env)
    scene.render.filepath = str(root / (label + ".png"))
    b.ops.render.render(write_still=True)


def kit(k):
    M = Mount(C(0, 0, -0.178), C.R @ Matrix.Rotation(pi, 3, "Z"))
    if k in (1, 5, 7, 8):
        M.slab("D", 0, 0, 0, 0.34, 0.392, 0.14, 0.06)
        M.slab("P", 0, 0, 0.077, 0.273, 0.333, 0.045, 0.042)
        stamp(M, 0, 0, 0.108, 0.58)
    if k == 1:
        for s in [-1, 1]:
            x = s * 0.184
            M.rod("D", (x, -0.262, 0.052), (x, 0.312, 0.052), 0.059)
            for z, h, t, rad in [
                (-0.244, 0.114, "P", 0.084),
                (-0.114, 0.207, "S", 0.067),
                (0.103, 0.167, "P", 0.084),
                (0.281, 0.016, "G", 0.063),
            ]:
                M.rod(t, (x, z, 0.052), (x, z + h, 0.052), rad)
            for j in range(5):
                z = -0.113 + j * 0.043
                M.rod("G", (x, z, 0.052), (x, z + 0.014, 0.052), 0.072)
            M.wire(
                "D",
                [
                    (x, -0.236, 0.054),
                    (x, -0.354, 0.056),
                    (s * 0.103, -0.302, 0.092),
                    (s * 0.085, -0.155, 0.08),
                ],
                0.014,
            )
    elif k == 2:
        # Short diagonal half-cape. Top seam is fixed at the shoulder blade.
        vs = []
        fs = []
        for j in range(45):
            t = j / 44
            for a in range(35):
                u = a / 34
                x = 0.012 + 0.25 * u + t * (0.382 * u - 0.022)
                z = 0.16 + 0.045 * u - t * (1.198 - 0.37 * u) + 0.015 * sin(11 * u) * t
                d = 0.04 + 0.284 * t + 0.041 * sin(21 * u + 1.6 * t) * (0.6 + t)
                vs.append(M(x, z, d))
                q = len(vs) - 1
                if a and j:
                    fs.append((q - 36, q - 35, q, q - 1))
        o = mesh("F", vs, fs, smooth=True)
        o.modifiers.new("Hem", "SOLIDIFY").thickness = 0.008
        for a in (1, 31, 33):
            pts = [M.R.transposed() @ (p - M.p) for p in vs[a::35]]
            M.wire("G" if a == 31 else "P", [(p.y, p.z, p.x) for p in pts], 0.007)
        M.slab("P", 0.153, 0.164, 0.092, 0.299, 0.099, 0.097, 0.022, 0.17)
        stamp(M, 0.157, 0.164, 0.146, 0.266)
    elif k == 3:
        A = Mount(J["shR"], J["Rc"])
        for j in range(3):
            A.panel(
                "P" if j != 1 else "D",
                [
                    (x - 0.04 * j, z - 0.065 * j)
                    for x, z in [
                        (0.097, 0.078),
                        (-0.121, 0.243),
                        (-0.295, 0.089),
                        (-0.245, -0.094),
                        (-0.059, -0.134),
                    ]
                ],
                0,
                0.37 - 0.03 * j,
                0.016,
            )
        A.slab("S", -0.128, 0.061, 0.186, 0.142, 0.154, 0.019, 0.04)
        A.slab("K", -0.128, 0.061, 0.203, 0.119, 0.132, 0.022, 0.037)
        stamp(A, -0.128, 0.061, 0.221, 0.343)
        for j in range(3):
            A.slab(
                "G",
                -0.299 + j * 0.035,
                -0.033 - j * 0.058,
                0.196 - j * 0.015,
                0.075,
                0.012,
                0.009,
                0.003,
                0.412,
            )
    elif k == 4:
        a, c = V(J["elR"]), V(J["wrR"])
        z = (a - c).normalized()
        y = z.cross(V((1, 0, 0))).normalized()
        A = Mount(a.lerp(c, 0.53), Matrix((y.cross(z), y, z)).transposed())
        A.rod("K", (0, -0.161, 0), (0, 0.143, 0), 0.116)
        for j in range(5):
            z = -0.143 + j * 0.054
            A.rod("G", (0, z, 0), (0, z + 0.014, 0), 0.12)
            A.rod("P", (0, z + 0.014, 0), (0, z + 0.05, 0), 0.138 - 0.005 * j)
        A.slab("D", -0.06, 0, 0.114, 0.107, 0.296, 0.06)
        A.slab("P", -0.06, 0, 0.149, 0.086, 0.232, 0.021)
        stamp(A, -0.06, 0, 0.164, 0.48)
    elif k == 5:
        for j in range(3):
            x = 0.16 + 0.072 * j
            z = 0.656 - 0.096 * j
            M.rod("S", (x, -0.052, 0), (x, z, 0), 0.012)
            M.rod("P", (x, -0.097, 0), (x, z * 0.7, 0), 0.03)
            M.rod("G", (x, z, 0), (x, z + 0.04, 0), 0.018)
        M.slab("D", 0.204, 0, 0.012, 0.253, 0.175, 0.118)
        M.slab("P", 0.222, 0.026, 0.08, 0.196, 0.107, 0.04)
        M.slab("G", 0.222, 0.026, 0.105, 0.133, 0.014, 0.015)
    elif k == 6:
        for s in [-1, 1]:
            A = Mount(C(0.206 * s, -0.381, 0), C.R @ Matrix.Rotation(s * 0.261, 3, "X"))
            A.slab("D", 0, -0.186, 0, 0.136, 0.521, 0.156, 0.031)
            for j in range(3):
                A.slab("P", 0, -0.147 * j, 0, 0.149, 0.13, 0.183, 0.031)
                A.slab("K", 0, -0.147 * j, 0.095, 0.094, 0.089, 0.026)
                A.slab("G", 0, -0.147 * j, 0.111, 0.063, 0.014, 0.014)
            A.wire(
                "S",
                [
                    (0, -0.366, 0),
                    (0, -0.536, -0.03),
                    (-s * 0.105, -0.38, -0.14),
                    (-s * 0.1, -0.031, -0.179),
                ],
                0.015,
            )
    elif k == 7:
        for s in [-1, 1]:
            pts = [
                (-0.10, -0.094),
                (0.008, -0.126),
                (0.508, 0.369),
                (0.542, 0.556),
                (0.347, 0.359),
            ]
            for j in range(2):
                M.panel(
                    "P" if j == 0 else "D",
                    [(x * s, z - 0.153 * j) for x, z in pts],
                    0.113,
                    0.069,
                    0.01,
                )
                M.slab(
                    "G",
                    s * 0.358,
                    0.251 - 0.153 * j,
                    0.151,
                    0.378,
                    0.014,
                    0.013,
                    0.004,
                    s * 0.814,
                )
    elif k == 8:
        for radius, width, t in [
            (0.441, 0.026, "D"),
            (0.47, 0.015, "P"),
            (0.43, 0.009, "G"),
        ]:
            for j in range(4):
                M.hoop(
                    t,
                    0,
                    0.155,
                    0.149,
                    radius,
                    width,
                    j * pi / 2 + 0.029,
                    (j + 1) * pi / 2 - 0.029,
                )
        for s in [-1, 1]:
            M.rod("P", (0, 0, 0.106), (0.41 * s, -0.042, 0.152), 0.03)
            M.slab("S", s * 0.446, 0.155, 0.15, 0.09, 0.134, 0.096)
            M.slab("G", s * 0.446, 0.155, 0.202, 0.03, 0.067, 0.016)


def panel(job):
    index = int(job[1:])
    family = job[0]
    if family == "H":
        setup(index)
        for v, a in enumerate([0, -0.694]):
            shoot(job + str(v), a, 1.825, 0.639, 406, 406, 10)
        shoot(job + "s", -0.28, 1.08, 2.42, 150, 226, 5)
    if family == "F":
        setup(1, index)
        shoot(job, -0.49, 1.635, 1.066, 610, 566, 24 if index == 6 else 14)
    if family == "L":
        setup(1, 3, index)
        for v, d in enumerate([0.089, 1.8]):
            shoot(job + str(v), -0.49, 1.635, 1.066, 536, 496, 10, d)
    if family == "K":
        setup(k=index)
        angle = [0, 2.64, 2.55, -0.48, -0.48, 2.53, -0.48, 2.71, 2.71][index]
        shoot(
            job,
            angle,
            1.36 if index in (2, 6) else 1.555,
            1.97 if index in (2, 6) else 1.656,
            478,
            580,
            9,
        )
    if family == "B":
        setup(1 if index else 0, weight=index)
        shoot(job, -0.38, 1.095, 2.374, 484, 788, 10)
    if family == "P":
        setup(
            *[(0, 3, 1, 0, 0), (1, 1, 2, 2, 1), (8, 6, 1, 4, 4), (6, 4, 3, 8, 2)][index]
        )
        shoot(job, -0.38, 1.095, 2.374, 560, 850, 11)


for job in jobs:
    panel(job)
