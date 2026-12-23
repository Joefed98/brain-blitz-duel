import sys
from bk import *
import tx


def J(n, *o):
    return join(n, list(o))


tx.wood("p_wal.png", 1024, 1024, 1, "#8a4a22", "#3c1a0a", 7, grain=1.1, joints=False, tone=0.04)


def carbon(n, s, tows=16):
    """A 2 × 2 twill of carbon tows: each one a rounded bundle that catches the light along its own run."""
    y, x = np.mgrid[0:s, 0:s] / s * tows
    i, j = np.floor(x), np.floor(y)
    over = ((i + j) % 4) < 2
    across = np.where(over, x - i, y - j) - 0.5
    along = np.where(over, y - j, x - i) - 0.5
    fib = np.sin(np.where(over, x, y) * 2 * np.pi * 5) * 0.05
    v = 0.62 - 0.9 * across**2 - 0.25 * along**2 + fib
    v = v * np.where(over, 1.0, 0.52)
    a = np.ones((s, s, 3)) * tx.rgb("#7d8186") * np.clip(v, 0.05, 1)[..., None]
    tx.save(a, n)


def feather(n, w, h, base, bars=None, seed=1):
    """One vane of a feather, quill along the bottom: fine barbs swept back, barred like a turkey's if asked."""
    y, x = np.mgrid[0:h, 0:w]
    u, v = x / w, 1 - y / h
    a = np.ones((h, w, 3)) * tx.rgb(base)
    s = u * 1.0 - v * 0.17  # along the feather, following the sweep of the barbs
    if bars:
        wob = 0.018 * tx.noise(h, w, 9, 30, seed)
        b = np.sin((s + wob) * 2 * np.pi * 5.2 + 0.7)
        k = np.clip(b * 2.6 + 0.2, 0, 1)[..., None]
        a = a * (1 - k * 0.86) + tx.rgb(bars) * k * 0.86
    barb = np.sin(s * 2 * np.pi * 64) * 0.5 + np.sin(s * 2 * np.pi * 23 + 1.3) * 0.25
    a *= (1 + 0.13 * barb * np.clip(v * 3, 0, 1))[..., None]
    a *= (0.78 + 0.26 * np.clip(v * 2.2, 0, 1))[..., None]  # denser by the quill
    a = np.where((v < 0.07)[..., None], tx.rgb("#e9dcc0") * 0.9, a)
    tx.save(a, n)


tx.wood("p_mpl.png", 256, 1024, 1, "#e9c48c", "#b98548", 9, grain=0.9, joints=False, tone=0.03)
carbon("p_carbon.png", 512)
feather("p_hen.png", 512, 128, "#efe3cb", "#5a3d26", 4)
feather("p_cock.png", 512, 128, "#e4571f", None, 5)
reset()
ris = M("riser", rough=0.34, coat=0.85, coatr=0.12, tex="p_wal.png")
lam = M("lam", rough=0.4, coat=0.7, tex="p_mpl.png")
acc = M("acc", "#d9a648", 0.24, 1.0)
grip = M("grip", "#2a1a12", 0.62, coat=0.15)
limb = M("limb", rough=0.32, coat=1.0, coatr=0.05, tex="p_carbon.png")
limbk = M("limbk", rough=0.4, coat=0.7, tex="p_mpl.png")
strg = M("string", "#f6e9c8", 0.6)
shaft = M("shaft", "#1c1d20", 0.42, coat=0.35, coatr=0.2)
van = M("vane", rough=0.85, tex="p_cock.png")
vanw = M("vanew", rough=0.85, tex="p_hen.png")
noc = M("nock", "#f2a52c", 0.35, coat=0.5)
stl = M("steel", "#dfe4ea", 0.2, 1.0)
wood = M("wood", rough=0.5, coat=0.3, tex="f_wood.png")
pole = M("pole", "#f6f3ea", 0.4, coat=0.4)
brass = M("brass", "#e9b04a", 0.22, 1.0)
wrap = M("wrap", "#c8202e", 0.3, coat=0.6)


# recurve bow. Frame: x across (thin), y forward (towards the target), z up; grip throat at the origin. Units: metres
def rib(name, pts, w, t, mat):  # a swept flat strip: pts (y,z), width along x w(s), thickness t(s)
    n = len(pts)
    bm = bmesh.new()
    rows = []
    P = [Vector((0, p[0], p[1])) for p in pts]
    for i, p in enumerate(P):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized()
        nn = Vector((0, -d.z, d.y))
        s = i / (n - 1)
        W = w(s) / 2
        T = t(s) / 2
        rows.append(
            [
                bm.verts.new(p + Vector((a * W, 0, 0)) + nn * b_ * T)
                for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))
            ]
        )
    for i in range(n - 1):
        for k in range(4):
            bm.faces.new(
                [rows[i][k], rows[i][(k + 1) % 4], rows[i + 1][(k + 1) % 4], rows[i + 1][k]]
            )
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh(name, bm, mat, bevel=0.0025, seg=3)
    # the grain runs up the bow; the weave is laid flat on the limb
    boxuv(o, {"lam": 6.0, "limb": 15.0, "limbk": 6.0}.get(mat.name, 3.2), None)
    return o


def bez(P, n=24):
    o = []
    for k in range(0, len(P) - 1, 3):
        a, b_, c, d = [Vector(p) for p in P[k : k + 4]]
        for i in range(n + (k + 4 >= len(P))):
            t = i / n
            o.append(
                (
                    a * (1 - t) ** 3
                    + b_ * 3 * t * (1 - t) ** 2
                    + c * 3 * t * t * (1 - t)
                    + d * t**3
                )[:]
            )
    return o


ob = []
for s in (1, -1):
    f = lambda p: [(y, s * z) for y, z in p]
    ob.append(
        rib(
            "ri",
            bez(
                f(
                    [
                        (0.0, 0.0),
                        (0.055, 0.05),
                        (0.075, 0.13),
                        (0.045, 0.20),
                        (0.02, 0.25),
                        (0.01, 0.28),
                        (0.03, 0.335),
                    ]
                )
            ),
            lambda q: 0.034 - 0.004 * q,
            lambda q: 0.050 - 0.018 * math.sin(math.pi * q) + 0.006 * q,
            ris,
        )
    )
    ob.append(
        rib(
            "ria",
            bez(f([(0.0, 0.06), (0.02, 0.10), (0.035, 0.15), (0.012, 0.21)]), 16),
            lambda q: 0.022,
            lambda q: 0.012,
            acc,
        )
    )
    L = bez(
        f(
            [
                (0.030, 0.330),
                (0.045, 0.46),
                (-0.02, 0.62),
                (-0.105, 0.70),
                (-0.150, 0.742),
                (-0.150, 0.790),
                (-0.105, 0.835),
            ]
        ),
        24,
    )
    ob.append(rib("li", L, lambda q: 0.042 - 0.024 * q, lambda q: 0.011 - 0.004 * q, limb))
    ob.append(
        rib(
            "lk",
            [(y + 0.0052, z) for y, z in L],
            lambda q: 0.030 - 0.018 * q,
            lambda q: 0.006,
            limbk,
        )
    )
    ob.append(cyl("bolt", 0.011, 0.040, (0, 0.030, s * 0.325), acc, 0.002, (0, D(90), 0), 24))
g = rib(
    "gr",
    bez([(-0.022, -0.070), (-0.030, -0.03), (-0.040, 0.02), (-0.018, 0.055)], 16),
    lambda q: 0.034,
    lambda q: 0.040 - 0.010 * q,
    grip,
)
boxuv(g, 8.0, 0)
ob.append(g)
ob.append(tube("stab", [(0, 0.06, -0.075), (0, 0.46, -0.075)], 0.0075, ris, smooth=False))
ob.append(cyl("stw", 0.016, 0.05, (0, 0.48, -0.075), acc, 0.004, (D(90), 0, 0), 24))
# the sight: an arm, a ring and a fine bead
ob.append(box("sa", (0.010, 0.13, 0.010), (-0.022, 0.10, 0.135), ris, 0.002))
ob.append(box("sb", (0.05, 0.008, 0.008), (-0.045, 0.160, 0.135), ris, 0.002))
SX = -0.092
ob.append(torus("sr", 0.024, 0.0028, (SX, 0.160, 0.135), acc, (D(90), 0, 0), seg=48))
ob.append(box("sr2", (0.0016, 0.0016, 0.018), (SX, 0.160, 0.149), acc, 0))
ob.append(sph("sbead", 0.0030, (SX, 0.160, 0.135), M("bead", emit="#ff3a2a", power=2), 16))
ob.append(box("rest", (0.030, 0.006, 0.004), (-0.024, 0.03, 0.045), acc, 0.001))
export("bow", [J("bow", *ob)])
# the bow in play: round 1's, with a clear belly for its two lights, gold edges, and no arm or rod out in front
ob = []
for s in (1, -1):
    f = lambda p: [(y, s * z) for y, z in p]
    R = bez(
        f(
            [
                (0.0, 0.0),
                (0.055, 0.05),
                (0.075, 0.13),
                (0.045, 0.20),
                (0.02, 0.25),
                (0.01, 0.28),
                (0.03, 0.335),
            ]
        )
    )
    ob.append(
        rib(
            "ri",
            R,
            lambda q: 0.044 - 0.004 * q,
            lambda q: 0.050 - 0.018 * math.sin(math.pi * q) + 0.006 * q,
            ris,
        )
    )
    # gold along both edges of the belly
    n = len(R)
    for e in (-1, 1):
        pts = []
        for i in range(5, n - 1):
            q = i / (n - 1)
            a, c = R[i - 1], R[i + 1]
            d = Vector((c[0] - a[0], c[1] - a[1])).normalized()
            o = -s * (0.025 - 0.009 * math.sin(math.pi * q) + 0.003 * q)
            pts.append((0.0190 * e, R[i][0] + d.y * o, R[i][1] - d.x * o))
        ob.append(boxuv(tube("edge", pts, 0.0030, lam, bev=4), 6.0, None))
    L = bez(
        f(
            [
                (0.030, 0.330),
                (0.045, 0.46),
                (-0.02, 0.62),
                (-0.105, 0.70),
                (-0.150, 0.742),
                (-0.150, 0.790),
                (-0.105, 0.835),
            ]
        ),
        24,
    )
    ob.append(rib("li", L, lambda q: 0.042 - 0.024 * q, lambda q: 0.011 - 0.004 * q, limb))
    ob.append(
        rib(
            "lk",
            [(y + 0.0052, z) for y, z in L],
            lambda q: 0.030 - 0.018 * q,
            lambda q: 0.006,
            limbk,
        )
    )
    ob.append(cyl("bolt", 0.011, 0.050, (0, 0.030, s * 0.325), acc, 0.002, (0, D(90), 0), 24))
g = rib(
    "gr",
    bez([(-0.022, -0.070), (-0.030, -0.03), (-0.040, 0.02), (-0.018, 0.055)], 16),
    lambda q: 0.044,
    lambda q: 0.040 - 0.010 * q,
    grip,
)
boxuv(g, 8.0, 0)
ob.append(g)
export("bowplay", [J("bowplay", *ob)])
# arrow: point at the origin, along +y back to the nock at -1 (unit length)
v = []
for k in range(3):
    a = D(90 + 120 * k)

    def f(u, w, a=a):
        # low and long: it rises from the front, is tallest near the back, and is cut to a swept shield
        h = (
            0.027
            * w
            * (1 - (1 - min(1, u / 0.72)) ** 2.0) ** 0.75
            * (1 if u < 0.86 else 1 - ((u - 0.86) / 0.14) ** 2 * 0.72)
        )
        tw = (
            a + 0.16 * u + 0.10 * w * w
        )  # a touch of helical, and the natural curl of a wing feather
        return (
            (0.0085 + h) * math.cos(tw),
            -0.735 - 0.185 * u - 0.018 * w * u,
            (0.0085 + h) * math.sin(tw),
        )

    v.append(grid("v", 28, 5, f, van if k == 0 else vanw, uv=lambda u, w: (u, w)))
AR = J(
    "arrow",
    cyl("s", 0.0085, 0.93, (0, -0.505, 0), shaft, 0.0, (D(90), 0, 0), 20),
    cyl("w", 0.0092, 0.05, (0, -0.66, 0), wrap, 0, (D(90), 0, 0), 20),
    cyl("w2", 0.0092, 0.015, (0, -0.62, 0), noc, 0, (D(90), 0, 0), 20),
    lathe(
        "p",
        [
            (0.0088, 0),
            (0.0108, 0.006),
            (0.0108, 0.024),
            (0.0086, 0.045),
            (0.0045, 0.066),
            (0, 0.078),
        ],
        (0, -0.068, 0),
        stl,
        20,
        (D(-90), 0, 0),
    ),
    cyl("n", 0.0092, 0.030, (0, -0.972, 0), noc, 0.002, (D(90), 0, 0), 20),
    *v
)


# half of a split shaft, curling away (for the arrow driven down another)
def half(n, s):
    pts = lambda t: (0, -t * 0.62, 0)
    bm = bmesh.new()
    rows = []
    for i in range(25):
        t = i / 24
        c = s * 0.085 * t**1.7
        y = -t * 0.52 + 0.02 * t**2
        rows.append(
            [
                bm.verts.new((c + s * 0.0085 * math.sin(a), y, 0.0085 * math.cos(a)))
                for a in [math.pi * k / 8 for k in range(9)]
            ]
        )
    for i in range(24):
        for k in range(8):
            bm.faces.new([rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]])
    m = M("splint", "#e6c48a", 0.7)
    o = mesh(n, bm, shaft)
    sd = o.modifiers.new("s", "SOLIDIFY")
    sd.thickness = 0.004
    sd.offset = -1
    o.data.materials.append(m)
    sd.material_offset = 1
    sd.material_offset_rim = 1
    return o


H1, H2 = half("halfa", 1), half("halfb", -1)


# flags: two weights of wind, pole at the origin, cloth flying to +x
def flag(n, amp, droop, seed):
    def f(u, w):
        L = 0.78 * (1 - 0.10 * amp)
        x = 0.02 + u * L * math.cos(droop * u * 0.9)
        z = 1.0 - 0.46 * w * (1 - 0.72 * u) - 0.23 * u * 0.72 - u * u * droop * 0.42
        return (
            x,
            amp
            * (
                0.10 * u * math.sin(u * 8.5 - w * 1.2 + seed) + 0.035 * u * math.sin(u * 17 + w * 2)
            ),
            z,
        )

    return grid(n, 48, 14, f, M("flag", "#ff6a1a", 0.65))


FL = [J("flaghi", flag("f", 1.0, 0.10, 0)), J("flaglo", flag("f", 0.75, 0.95, 1.3))]
PO = J(
    "pole",
    cyl("p", 0.022, 3.0, (0, 0, 1.5), pole, 0.004, seg=20),
    sph("k", 0.040, (0, 0, 3.02), brass, 20),
)
# ground quiver: a brass hoop stand holding a rack of twelve seats, four threes
qs = [
    torus("q1", 0.165, 0.010, (0, 0, 0.60), brass, seg=64),
    torus("q2", 0.165, 0.008, (0, 0, 0.18), brass, seg=64),
    tube("qp", [(0, 0.165, 0.75), (0, 0.165, -0.02)], 0.011, brass, smooth=False),
    cyl("qb", 0.155, 0.016, (0, 0, 0.17), wood, 0.004),
    cyl("qt", 0.155, 0.014, (0, 0, 0.595), wood, 0.004),
] + [
    tube(
        "ql",
        [
            (0.165 * math.cos(a), 0.165 * math.sin(a), 0.62),
            (0.17 * math.cos(a), 0.17 * math.sin(a), 0),
        ],
        0.007,
        brass,
        smooth=False,
    )
    for a in (D(-30), D(210))
]
QV = J("quiver", *qs)
export("flightprops", [AR, H1, H2, *FL, PO, QV])
