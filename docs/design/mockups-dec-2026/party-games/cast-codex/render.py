"""Blender Cycles. The rig faces +X. Draw kit in local (right, up, forward) coordinates."""

import bpy as b, sys, math, numpy as np
from mathutils import Vector as V, Matrix
from pathlib import Path
from math import sin, cos, pi

args = sys.argv[sys.argv.index("--") + 1 :]
root = Path(args[0])
palette = [
    "15181e eba40a 17cff5",
    "ffce08 22192f dfff38",
    "009466 9ccbc1 40ffbb",
    "8844ff f7eeff ff84fa",
    "ff5109 ffc474 ffac27",
    "e6eef9 bd163e ff123d",
    "1159ee 6deee9 27edff",
]


def rgb(code):
    return tuple((v / 255) ** 2.2 for v in bytes.fromhex(code)) + (1,)


def surface(k, col, metal=0.35, rough=0.27, lit=0):
    m = b.data.materials.new(k)
    m.use_nodes = True
    q = m.node_tree.nodes.get("Principled BSDF").inputs
    q["Base Color"].default_value = rgb(col)
    q["Metallic"].default_value = metal
    q["Roughness"].default_value = rough
    q["Coat Weight"].default_value = 0.42 if rough < 0.4 else 0.03
    q["Emission Color"].default_value = rgb(col)
    q["Emission Strength"].default_value = lit
    mats[k] = m


def mesh(k, vs, fs, bevel=0, smooth=False):
    m = b.data.meshes.new(k)
    m.from_pydata(vs, [], fs)
    m.update()
    o = b.data.objects.new(k, m)
    scene.collection.objects.link(o)
    m.materials.append(mats[k])
    if smooth:
        m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), dtype=bool))
    if bevel:
        mod = o.modifiers.new("Rolled edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.harden_normals = True
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


class Mount:
    def __init__(self, origin, rot):
        self.p = V(origin)
        self.R = Matrix(rot)

    def __call__(self, x, z, d=0):
        return self.p + self.R @ V((d, x, z))

    def panel(self, k, pts, d, t=0.03, bv=0.006):
        n = len(pts)
        if sum(x * v - z * u for (x, z), (u, v) in zip(pts, pts[1:] + pts[:1])) < 0:
            pts = pts[::-1]
        vs = [self(x, z, w) for w in (d - t / 2, d + t / 2) for x, z in pts]
        return mesh(
            k,
            vs,
            [list(reversed(range(n))), list(range(n, 2 * n))]
            + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)],
            bv,
        )

    def slab(self, k, x, z, d, w, h, t=0.04, r=0.015, a=0):
        r = min(r, w * 0.26, h * 0.26)
        W, H = w / 2, h / 2
        pts = [
            (W - r, H),
            (-W + r, H),
            (-W, H - r),
            (-W, -H + r),
            (-W + r, -H),
            (W - r, -H),
            (W, -H + r),
            (W, H - r),
        ]
        self.panel(
            k,
            [
                (x + u * cos(a) - v * sin(a), z + v * cos(a) + u * sin(a))
                for u, v in pts
            ],
            d,
            t,
            min(0.008, r * 0.5, t * 0.23),
        )

    def rod(self, k, p, q, r):
        A, B = self(*p), self(*q)
        b.ops.mesh.primitive_cylinder_add(
            vertices=32, radius=r, depth=(B - A).length, location=(A + B) / 2
        )
        o = b.context.object
        o.rotation_euler = (B - A).to_track_quat("Z", "Y").to_euler()
        o.data.materials.append(mats[k])
        m = o.modifiers.new("Lip", "BEVEL")
        m.width = min(0.006, r / 5)
        m.segments = 3
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")

    def wire(self, k, pts, r):
        c = b.data.curves.new("Conduit", "CURVE")
        c.dimensions = "3D"
        c.bevel_depth = r
        c.bevel_resolution = 4
        c.use_fill_caps = True
        s = c.splines.new("NURBS")
        s.points.add(len(pts) - 1)
        s.use_endpoint_u = True
        s.order_u = min(4, len(pts))
        for p, v in zip(s.points, pts):
            p.co = (*self(*v), 1)
        o = b.data.objects.new(k, c)
        scene.collection.objects.link(o)
        c.materials.append(mats[k])

    def hoop(self, k, x, z, d, R, t, start=0, end=2 * pi, lean=0):
        self.wire(
            k,
            [
                (x + R * cos(a), z + R * sin(a), d + lean * cos(a))
                for a in np.linspace(start, end, 64)
            ],
            t,
        )


def setup(i, B):
    global scene, mats, C, H, J
    b.ops.wm.read_factory_settings(use_empty=True)
    scene = b.context.scene
    mats = {}
    paint, trim, glow = palette[i].split()
    surface("P", paint, 0.42, 0.24)
    surface("T", trim, 0.56, 0.22)
    surface("G", glow, 0.24, 0.18, 2.6)
    surface("V", glow, 0.62, 0.13, 0.65)
    surface("D", "131824", 0.6, 0.29)
    surface("S", "626e82", 0.8, 0.24)
    surface("K", "080914", 0.05, 0.65)
    surface(
        "F",
        ["151922", "262339", "10272a", "241933", "2e1d21", "291628", "101b37"][i],
        0.08,
        0.57,
    )
    surface(
        "R",
        ["e99b00", "fbcc0b", "015f4c", "5920bf", "e23803", "b00a33", "05329f"][i],
        0.04,
        0.49,
    )
    surface("bolt", "ffb510", 0.45, 0.23, 1.3)
    J = np.load(root / f"{i}.npz")
    C = Mount(J["chs"], J["Rc"])
    H = Mount(J["hed"], J["Rh"])
    for key in J.files:
        if not key.startswith("v_"):
            continue
        n = key[2:]
        if i and n.startswith(
            ("drape", "lining", "print", "bolt", "dark_inset", "trim_clasp")
        ):
            continue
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
        if B and n.startswith(("minefore", "armour_armourchest", "heavy_heavybrow")):
            k = "T" if i in [1, 3, 5] else "D"
        mesh(k, J[key].tolist(), J["f_" + n].tolist(), smooth=True)
    if i:
        kit(i, B)
    J.close()


def studio(tag):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 14
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.resolution_percentage = 100
    scene.world = b.data.worlds.new("Hangar")
    scene.world.color = (0.24, 0.29, 0.4)
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    for pos, power, size, col in [
        ((3, -3, 4), 470, 3, "ffebd9"),
        ((3, 3, 2), 220, 2, "c8dcff"),
        ((-2, 2, 3), 630, 1, "d4edff"),
        ((-2, -2, 2), 400, 0.6, "b6cdff"),
        ((2, -0.6, 0.4), 50, 0.35, "ffffff"),
    ]:
        b.ops.object.light_add(type="AREA", location=pos)
        o = b.context.object
        o.data.energy = power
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
    cam.data.ortho_scale = 2.48
    for view, a in enumerate([0, (-0.62 if tag[0] in "1246" else 0.62)]):
        cam.location = (9 * cos(a), 9 * sin(a), 1.57)
        cam.rotation_euler = (
            (V((0, 0, 1.09)) - cam.location).to_track_quat("-Z", "Y").to_euler()
        )
        if tag == "5a" and view:
            cam.location += V((-sin(a), cos(a), 0)) * 0.13
        scene.render.filepath = str(root / f"{tag}{view}.png")
        b.ops.render.render(write_still=True)


def ribbon(anchor, side, length, width, fall, colour):
    # Bias-cut fabric with a rolled hem, two broad folds and one fine one.
    vs = []
    fs = []
    for j in range(49):
        t = j / 48
        for l in range(21):
            u = l / 20
            wave = sin(11 * u + 2 * t) * 0.032 + sin(21 * u - 3 * t) * 0.009
            vs.append(
                anchor
                + V(
                    (
                        -0.14 - 0.28 * t + wave - 0.08 * sin(pi * t),
                        side
                        * (
                            length * t
                            + (u - 0.5)
                            * width
                            * t
                            * (0.68 if fall < 0.5 or side < 0 else 1.45)
                        ),
                        0.07 * sin(2 * pi * t)
                        - fall * t
                        - (u - 0.5) * width * (0.32 + t)
                        + 0.09 * t * t * cos(u * 5),
                    )
                )
            )
            n = len(vs) - 1
            if j and l:
                fs.append((n - 22, n - 21, n, n - 1))
    o = mesh(colour, vs, fs, smooth=True)
    o.modifiers.new("Cloth", "SOLIDIFY").thickness = 0.009
    for l in (0, 20):
        Mount((0, 0, 0), Matrix.Identity(3)).wire(
            "T", [(p.y, p.z, p.x) for p in vs[l::21]], 0.005
        )


def kit(i, B):
    # Enamel unit insignia, keyed to the equipment
    C.slab("D", 0, 0.045, 0.147, 0.193, 0.163, 0.038, 0.045)

    def stripe(x, z, w, h, a=0):
        C.slab("G", x, z + 0.045, 0.17, w, h, 0.01, 0.006, a)

    if i == 1:
        for x in [-0.042, 0, 0.042]:
            stripe(x, 0, 0.022, 0.1, -0.41)
    if i in [2, 3, 6]:
        C.hoop(
            "G",
            0,
            0.045,
            0.17,
            0.047,
            0.011,
            *{2: (-0.59, pi + 0.59), 3: (0, pi * 2), 6: (0.7, 5.6)}[i],
        )
        if i == 2:
            for s in (-1, 1):
                stripe(s * 0.047, -0.037, 0.042, 0.016)
        else:
            stripe(0, 0, 0.021, 0.044, -0.5)
    if i == 4:
        for s in (-1, 1):
            stripe(0.027 * s, 0.004, 0.021, 0.104, 0.52 * s)
    if i == 5:
        for s in (-1, 1):
            stripe(0.028 * s, 0.02 * s, 0.026, 0.08, -0.49)
    for s, name in [(-1, "R"), (1, "L")]:
        # Strapped thigh guards follow each femur
        u = V(J["hp" + name])
        v = V(J["kn" + name])
        z = (u - v).normalized()
        y = z.cross(V((1, 0, 0))).normalized()
        L = Mount(u.lerp(v, 0.54), Matrix((y.cross(z), y, z)).transposed())
        L.slab("D", s * 0.042, 0, 0.063, 0.128, 0.244, 0.067, 0.033, -s * 0.11)
        L.slab("P", s * 0.048, 0.007, 0.096, 0.111, 0.208, 0.025, 0.032, -s * 0.11)
        for j in range(2):
            L.slab(
                "T",
                s * 0.046,
                0.065 - 0.024 * j,
                0.11,
                0.076,
                0.012,
                0.008,
                0.003,
                -s * 0.11,
            )
        H.rod("D", (s * 0.124, 0, -0.015), (s * 0.154, 0, -0.015), 0.056)
        H.rod("T", (s * 0.154, 0, -0.015), (s * 0.16, 0, -0.015), 0.041)
    if i in [1, 4, 6] or B:
        H.slab("P", 0, 0.083, 0.091, 0.297, 0.037, 0.163, 0.015)
        H.slab("D", 0, 0.069, 0.137, 0.258, 0.015, 0.081, 0.007)
    globals()["gear" + str(i)](B)


def gear1(B):
    if not B:
        ribbon(C(-0.08, 0.21), -1, 0.78, 0.136, 0.08, "R")
        ribbon(C(-0.08, 0.20), -1, 0.62, 0.078, 0.26, "R")
        for j in range(3):
            C.wire(
                "R",
                [
                    (0.16 * cos(t), 0.215 + 0.022 * j - 0.036 * sin(t), 0.145 * sin(t))
                    for t in np.linspace(0, 6.4, 40)
                ],
                0.037,
            )
    for s, n in [(-1, "R"), (1, "L")]:
        L = Mount(J["an" + n], J["Rfoot" + n])
        if B:
            L.rod("D", (s * 0.085, 0.08, -0.22), (s * 0.085, 0.08, 0.06), 0.081)
            for j, k in enumerate(["P", "G", "D", "T"]):
                L.rod(
                    k,
                    (s * 0.085, 0.08, -0.18 + j * 0.052),
                    (s * 0.085, 0.08, -0.14 + j * 0.052),
                    0.089,
                )
            C.slab("P", s * 0.21, 0.18, -0.19, 0.111, 0.43, 0.12, 0.03, -s * 0.52)
            C.slab("G", s * 0.28, 0.31, -0.122, 0.07, 0.071, 0.02, 0.01, -s * 0.52)
        else:
            L.slab("D", s * 0.062, 0.1, -0.09, 0.068, 0.33, 0.106, 0.02)
            L.slab("G", s * 0.062, 0.083, -0.148, 0.048, 0.235, 0.014)
            L.slab("P", s * 0.065, 0.18, -0.12, 0.079, 0.158, 0.076)
            H.rod("T", (s * 0.145, 0.01, 0), (s * 0.15, 0.065, -0.22), 0.019)


def gear2(B):
    for s in [-1, 1]:
        C.slab("D", s * 0.29, 0.157, 0, 0.273, 0.216, 0.294, 0.052, -s * 0.25)
        C.slab("P", s * 0.303, 0.193, 0, 0.284, 0.165, 0.31, 0.043, -s * 0.25)
        C.slab("T", s * 0.309, 0.164, 0.16, 0.20, 0.024, 0.014, 0.008, -s * 0.25)
        if B:
            A = Mount(J["wr" + ("R" if s < 0 else "L")], Matrix.Identity(3))
            A.slab("D", 0, 0.116, 0, 0.262, 0.41, 0.25, 0.064, s * 0.22)
            for j in range(3):
                A.slab(
                    "P",
                    s * (0.03 - j * 0.025),
                    0.014 + j * 0.114,
                    0,
                    0.284,
                    0.101,
                    0.277,
                    0.042,
                    s * 0.22,
                )
                A.slab(
                    "G",
                    s * (0.03 - j * 0.025),
                    0.014 + j * 0.114,
                    0.141,
                    0.155,
                    0.016,
                    0.012,
                )
    if not B:
        for k, w, h, d in [
            ("D", 0.328, 0.656, 0.205),
            ("T", 0.312, 0.631, 0.266),
            ("P", 0.292, 0.602, 0.284),
        ]:
            C.panel(
                k,
                [
                    (0.49 + x * w, z * h - 0.475)
                    for x, z in [
                        (-1, 0.76),
                        (-0.62, 1),
                        (0.62, 1),
                        (1, 0.76),
                        (1, -0.66),
                        (0.63, -0.92),
                        (0, -1),
                        (-0.63, -0.92),
                        (-1, -0.66),
                    ]
                ],
                d,
                0.13 if k == "D" else 0.024,
                0.012,
            )
        C.slab("D", 0.49, -0.44, 0.314, 0.27, 1.14, 0.068, 0.072)
        for j in range(5):
            C.slab("S", 0.49, -0.64 - j * 0.061, 0.359, 0.201, 0.03, 0.02)
        C.hoop("G", 0.49, -0.292, 0.356, 0.102, 0.018, -0.53, pi + 0.53)
        for s in [-1, 1]:
            C.slab("G", 0.49 + s * 0.104, -0.354, 0.359, 0.086, 0.029, 0.016)
            C.slab("G", 0.49 + s * 0.232, -0.45, 0.302, 0.021, 0.79, 0.019)
            for z in [-0.88, -0.01]:
                C.slab("D", 0.49 + s * 0.21, z, 0.31, 0.102, 0.15, 0.045, 0.022)


def gear3(B):
    C.slab("D", 0, 0.024, -0.19, 0.392, 0.426, 0.184)
    if not B:
        for j in range(6):
            a = j * pi / 3 + 0.12
            for k, r, t, d in [
                ("D", 0.605, 0.057, -0.25),
                ("P", 0.605, 0.05, -0.227),
                ("G", 0.57, 0.011, -0.19),
                ("T", 0.646, 0.01, -0.202),
            ]:
                C.hoop(k, 0, 0.062, d, r, t, a, a + 0.92, 0.105)
            C.hoop("S", 0, 0.062, -0.25, 0.605, 0.023, a + 0.90, a + 1.07, 0.105)
        for s in [-1, 1]:
            C.rod("D", (0, 0, -0.25), (s * 0.56, -0.163, -0.25 + s * 0.105), 0.037)
    else:
        for s in [-1, 1]:
            C.rod("S", (0, -0.16, -0.22), (s * 0.437, 0.42, -0.22), 0.054)
            C.slab("P", s * 0.328, 0.257, -0.219, 0.174, 0.653, 0.17, 0.044, -s * 0.54)
            C.slab("G", s * 0.461, 0.477, -0.219, 0.184, 0.069, 0.183, 0.015, -s * 0.54)
            C.slab("T", s * 0.505, 0.552, -0.219, 0.195, 0.108, 0.198, 0.032, -s * 0.54)
    for s, n in [(-1, "R"), (1, "L")]:
        W = Mount(J["wr" + n], J["Rhand" + n])
        for j in range(3):
            W.hoop(["T", "P", "G"][j], 0, 0, -0.1 + 0.034 * j, 0.094, 0.014)


def gear4(B):
    for s in (-1, 1):
        x = 0.212 * s
        C.rod("D", (x, -0.25, -0.225), (x, 0.315, -0.225), 0.104)
        for z, k, h in [
            (-0.19, "P", 0.32),
            (0.147, "T", 0.055),
            (0.212, "G", 0.039),
            (0.26, "D", 0.08),
        ]:
            C.rod(k, (x, z, -0.225), (x, z + h, -0.225), 0.108)
    if not B:
        C.rod("D", (0.47, -0.62, -0.36), (-0.51, 0.64, -0.36), 0.041)
        for j in range(6):
            a = 0.25 + 0.031 * j
            C.rod(
                "T",
                (a, -1.28 * a, -0.36),
                (a + 0.013, -1.28 * (a + 0.013), -0.36),
                0.045,
            )
        pts = [
            (-0.804, 0.422),
            (-0.65, 0.43),
            (-0.49, 0.612),
            (-0.254, 0.78),
            (-0.207, 0.704),
            (-0.366, 0.472),
            (-0.456, 0.304),
            (-0.475, 0.132),
            (-0.626, 0.193),
            (-0.762, 0.319),
        ]
        C.panel("D", pts, -0.36, 0.111, 0.016)
        C.panel(
            "P", [(0.87 * x - 0.065, 0.87 * z + 0.062) for x, z in pts], -0.296, 0.03
        )
        C.wire(
            "G",
            [(-0.79, 0.41, -0.292), (-0.707, 0.235, -0.292), (-0.48, 0.143, -0.292)],
            0.017,
        )
        C.rod("S", (-0.466, 0.502, -0.27), (-0.466, 0.502, -0.242), 0.056)
        C.rod("G", (-0.466, 0.502, -0.24), (-0.466, 0.502, -0.234), 0.029)
    else:
        W = Mount(J["wrR"], Matrix.Identity(3))
        W.wire(
            "D",
            [
                (0, 0.25, 0),
                (-0.28, 0.21, 0),
                (-0.36, -0.21, -0.24),
                (-0.16, -0.34, -0.42),
                (0.22, 0.19, -0.39),
            ],
            0.04,
        )
        W.rod("D", (0, 0.1, -0.17), (0, 0.1, 0.365), 0.142)
        for j, k in enumerate(["P", "P", "G", "D", "G", "D", "G", "P"]):
            W.rod(k, (0, 0.1, -0.14 + j * 0.06), (0, 0.1, -0.09 + j * 0.06), 0.166)
        W.rod("K", (0, 0.1, 0.366), (0, 0.1, 0.377), 0.12)
        W.hoop("G", 0, 0.1, 0.38, 0.083, 0.016)


def gear5(B):
    if not B:
        ribbon(C(0.115, 0.182), 1, 0.418, 0.55, 0.95, "R")
        ribbon(C(0.115, 0.182), 1, 0.275, 0.41, 1.12, "R")
        C.panel(
            "R",
            [
                (-0.255, 0.284),
                (-0.07, 0.29),
                (0.12, 0.26),
                (0.34, 0.322),
                (0.202, 0.083),
                (-0.16, 0.121),
            ],
            -0.085,
            0.076,
        )
        for j in range(3):
            C.wire(
                "R",
                [
                    (
                        0.192 * cos(t),
                        0.203 + 0.026 * j - 0.082 * sin(t) + 0.04 * cos(t),
                        0.164 * sin(t),
                    )
                    for t in np.linspace(0, 6.4, 40)
                ],
                0.035,
            )
        W = Mount(J["wrR"], Matrix.Identity(3))
        for k, r in [("D", 0.044), ("G", 0.017)]:
            W.rod(
                k,
                (-0.018 if k == "D" else -0.05, 0.22, 0),
                (-0.19 if k == "D" else -0.22, -0.57, 0.025),
                r,
            )
        for j in range(4):
            W.slab(
                "T",
                -0.026 - j * 0.014,
                0.132 - j * 0.06,
                0,
                0.132,
                0.031,
                0.10,
                0.01,
                -0.214,
            )
    else:
        for s in [-1, 1]:
            C.rod("D", (s * 0.26, -0.43, -0.22), (-s * 0.4, 0.52, -0.22), 0.046)
            for j, k in enumerate(["P", "T", "P", "G"]):
                x = 0.29 + j * 0.046
                C.rod(
                    k,
                    (s * x, x * 1.44 - 0.052, -0.22),
                    (s * (x + 0.043), x * 1.44 + 0.01, -0.22),
                    0.066,
                )
            C.slab("T", s * 0.305, 0.162, 0, 0.245, 0.139, 0.295, 0.032, -s * 0.38)
        ribbon(C(0, -0.24), -0.26, 0.78, 0.53, 0.9, "R")


def gear6(B):
    C.slab("D", 0, 0.036, -0.212, 0.47, 0.433, 0.238, 0.049)
    if not B:
        for j in range(4):
            C.wire(
                "T" if j == 0 else "P",
                [
                    (
                        -0.44 + 0.195 * cos(t) + 0.094 * sin(t),
                        -0.17 + 0.484 * sin(t),
                        -0.245 - 0.046 * j,
                    )
                    for t in np.linspace(0, 6.4, 56)
                ],
                0.026,
            )
        C.slab("D", -0.375, 0.248, -0.295, 0.348, 0.093, 0.26, 0.022, -0.25)
        C.slab("G", -0.375, 0.248, -0.157, 0.24, 0.027, 0.023, 0.009, -0.25)
        C.rod("D", (0.347, -0.458, -0.213), (-0.432, 0.693, -0.213), 0.04)
        for j in range(7):
            x = -0.263 - j * 0.024
            C.rod(
                "G" if j % 2 else "S",
                (x, -1.48 * x + 0.053, -0.213),
                (x - 0.018, -1.48 * x + 0.08, -0.213),
                0.072,
            )
        C.panel(
            "T",
            [
                (-0.655, 0.55),
                (-0.694, 0.753),
                (-0.41, 0.85),
                (-0.26, 0.722),
                (-0.224, 0.56),
                (-0.35, 0.638),
                (-0.426, 0.708),
                (-0.58, 0.676),
            ],
            -0.21,
            0.082,
            0.015,
        )
        C.slab("D", -0.451, 0.677, -0.158, 0.114, 0.119, 0.033, 0.02, -0.56)
        C.hoop("G", -0.451, 0.677, -0.137, 0.035, 0.008)
    else:
        for s, n in [(-1, "R"), (1, "L")]:
            W = Mount(J["wr" + n], Matrix.Identity(3))
            W.rod("D", (s * 0.087, 0.053, -0.065), (s * 0.087, 0.053, 0.239), 0.119)
            for j in range(6):
                W.hoop(
                    "G" if j == 4 else "P",
                    s * 0.087,
                    0.053,
                    -0.022 + j * 0.04,
                    0.125,
                    0.019,
                )
            W.hoop("T", s * 0.087, 0.053, 0.237, 0.086, 0.02)
            W.wire(
                "T",
                [
                    (0, 0.05, 0),
                    (s * 0.27, -0.14, -0.16),
                    (s * 0.24, 0.15, -0.43),
                    (-s * 0.25, 0.25, -0.46),
                ],
                0.021,
            )
        C.rod("P", (0, 0, -0.2), (0, 0.552, -0.2), 0.103)
        for j in range(5):
            C.hoop("T", 0, 0.18 + j * 0.065, -0.2, 0.163, 0.019)


for tag in args[1:]:
    setup(int(tag[0]), tag[1] == "b")
    studio(tag)
