import sys
from bk import *
import tx, numpy as np
from mathutils import noise
from PIL import Image, ImageDraw


def J(n, *o):
    return join(n, list(o))


# cardboard and book-cover art
a = np.ones((512, 512, 3)) * tx.rgb("#d9a869")
a *= (
    1
    + 0.02 * tx.noise(512, 512, 0.7, 40, 2)[..., None]
    + 0.02 * tx.noise(512, 512, 10, 10, 3)[..., None]
)
tx.save(a, "w_card.png")
im = Image.new("RGB", (64, 512), "#f8f2e2")
d = ImageDraw.Draw(im)
for y in range(0, 512, 6):
    d.line((0, y, 64, y), fill="#dccfb2", width=1)
im.save(tx.OUT + "w_pages.png")
reset()
red = M("binred", "#e8372c", 0.32, coat=0.8, coatr=0.08)
ch = M("chrome", "#e8ecf4", 0.16, 1.0)
inn = M("binin", "#7a1712", 0.6)
card = M("card", rough=0.85, tex="w_card.png")
tape = M("tape", "#f0dcae", 0.35, coat=0.5)
blk = M("blk", "#16181e", 0.4, coat=0.5)
wht = M("wht", "#fbf8f2", 0.35, coat=0.5)
pages = M("pages", rough=0.8, tex="w_pages.png")
teal = M("teal", "#12a594", 0.45, coat=0.4)
led = M("led", emit="#5fe0ff", power=1.5)
alu = M("alu", "#cfd6df", 0.3, 1.0)
oak = M("oak", "#c98d54", 0.4, coat=0.4)
# waste bin, radius 1 at the mouth, height 2
B = J(
    "bin",
    lathe("b", [(0.0, 0), (0.76, 0), (0.79, 0.03), (0.985, 1.93)], mat=red, seg=96),
    lathe("bi", [(0.965, 1.95), (0.77, 0.06), (0, 0.05)], mat=inn, seg=96),
    torus("br", 0.985, 0.040, (0, 0, 1.955), ch, seg=96),
    torus("bb", 0.795, 0.022, (0, 0, 0.045), ch, seg=96),
    *[
        torus("bg", 0.79 + 0.195 * z / 1.93 + 0.004, 0.012, (0, 0, z), red, seg=96, ms=8)
        for z in (0.55, 0.66)
    ],
)


# paper ball, unit radius: crumpled planes with sharp creases, darker in the folds
def paper(name, seed):
    """a sheet screwed up tight: big flat planes meeting in hard creases, a few deep folds between them"""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1)
    rs = np.random.default_rng(seed)
    V = np.array([v.co[:] for v in bm.verts])
    V /= np.linalg.norm(V, axis=1)[:, None]

    def fib(n, j):
        k = np.arange(n) + 0.5
        ph = np.arccos(1 - 2 * k / n)
        th = math.pi * (1 + 5**0.5) * k
        p = np.c_[np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)] + rs.normal(
            0, j, (n, 3)
        )
        return p / np.linalg.norm(p, axis=1)[:, None]

    N1 = fib(30, 0.16)
    d1 = 0.86 + 0.12 * rs.random(30)
    q = np.clip(V @ N1.T, 0.05, None)
    r = np.min(d1 / q, axis=1)
    r = np.minimum(r, 1.10)
    # smaller panes: every pane is its own tilted plane
    N2 = fib(46, 0.12)
    D2 = 1 - V @ N2.T
    o = np.argsort(D2, axis=1)
    a, b_ = o[:, 0], o[:, 1]
    n = len(V)
    da = np.sqrt(2 * D2[np.arange(n), a])
    db = np.sqrt(2 * D2[np.arange(n), b_])
    T = rs.normal(0, 1, (46, 3))
    edge = np.clip((db - da) / 0.10, 0, 1)
    tilt = np.einsum("ij,ij->i", V - N2[a], T[a]) * 0.20
    off = (rs.random(46) - 0.5) * 0.075
    h = (tilt + off[a]) * edge
    fold = -0.055 * np.exp(-((db - da) / 0.035)) * (rs.random(46)[a] > 0.35)
    h = h + fold
    r = r + h
    co = V * r[:, None] * 0.98
    for v, c in zip(bm.verts, co):
        v.co = c
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    m = M("paper", "#ffffff", 0.8)
    o = _f(o, m)
    c = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    t = np.clip((r - 0.80) / 0.17, 0, 1) * 0.75 + np.clip((h + 0.07) / 0.10, 0, 1) * 0.25
    for i in range(n):
        g = 0.60 + 0.40 * t[i]
        c.data[i].color = (g, g * 0.99, g * (0.95 + 0.03 * t[i]), 1)
    o["angle"] = 24
    return o


def _f(o, m):
    coll(o)
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o["angle"] = 24
    return o


P1, P2, P3 = paper("paper0", 1), paper("paper1", 5), paper("paper2", 9)


# two cardboard boxes (unit cube each)
def cbox(n):
    q = box("c", (1, 1, 1), (0, 0, 0.5), card, 0.012)
    boxuv(q, 1.0)
    o = [q]
    o.append(box("t", (0.13, 1.004, 1.004), (0, 0, 0.5), tape, 0.003))
    return J(n, *o)


CB = cbox("box")
# hardback books, a leaning-true stack of five (unit: 1 wide)
cov = [
    M(f"cv{i}", c, 0.42, coat=0.5)
    for i, c in enumerate(["#1f56c9", "#f2b530", "#e8432f", "#12a594", "#5b3bb0"])
]
z = 0
bo = []
R = np.random.default_rng(6)
for i in range(6):
    h = 0.135 + 0.05 * R.random()
    w = 1.0 - 0.05 * R.random()
    dp = 0.72 - 0.04 * R.random()
    r = (R.random() - 0.5) * 0.16
    dx = (R.random() - 0.5) * 0.06
    c = cov[i % 5]
    e = (0, 0, r)

    def at(x, y, zz):
        cs, sn = math.cos(r), math.sin(r)
        return (dx + x * cs - y * sn, x * sn + y * cs, z + zz)

    bo += [
        box("bt", (w, dp, 0.022), at(0, 0, h - 0.011), c, 0.006, e),
        box("bb", (w, dp, 0.022), at(0, 0, 0.011), c, 0.006, e),
    ]
    sp = cyl("bs", h / 2, w, at(0, -dp / 2 + 0.004, h / 2), c, 0.004, (0, D(90), r), 32)
    sp.scale = (1, 0.42, 1)
    bo.append(sp)
    pg = box("pg", (w - 0.05, dp - 0.03, h - 0.04), at(0, 0.012, h / 2), pages, 0, e)
    boxuv(pg, 1.0)
    bo.append(pg)
    for q in (-0.34, 0.34):
        g = cyl(
            "bl",
            h / 2 + 0.003,
            0.03,
            at(q, -dp / 2 + 0.004, h / 2),
            M("foil", "#f6d27a", 0.25, 1.0),
            0,
            (0, D(90), r),
            32,
        )
        g.scale = (1, 0.43, 1)
        bo.append(g)
    z += h
BK = J("books", *bo)
# desk fan (unit: cage radius 1, hub at the origin, facing -y) and its stand
cage = []
for R_ in (0.36, 0.62, 0.86):
    cage.append(
        torus(
            "cr", R_, 0.010, (0, -0.23 * (1 - (R_) ** 2) - 0.02, 0), ch, (D(90), 0, 0), seg=72, ms=6
        )
    )
for i in range(28):
    a = 2 * math.pi * i / 28
    pts = [
        (q * math.cos(a), -0.23 * (1 - q * q) - 0.02, q * math.sin(a))
        for q in (0.16, 0.35, 0.55, 0.75, 0.92, 1.0)
    ]
    cage.append(tube("cw", pts, 0.0075, ch, bev=2, res=3))
    pb = [
        (q * math.cos(a), 0.16 * (1 - q * q) + 0.10, q * math.sin(a))
        for q in (0.25, 0.6, 0.85, 1.0)
    ]
    cage.append(tube("cb", pb, 0.0075, ch, bev=2, res=3))
cage += [
    torus("cr1", 1.0, 0.030, (0, 0.03, 0), ch, (D(90), 0, 0), seg=96),
    lathe(
        "cc",
        [(0.17, 0), (0.17, 0.05), (0.12, 0.075), (0, 0.08)],
        (0, -0.21, 0),
        teal,
        40,
        (D(90), 0, 0),
    ),
    lathe(
        "mot",
        [(0.26, 0), (0.26, 0.30), (0.18, 0.42), (0, 0.45)],
        (0, 0.12, 0),
        teal,
        48,
        (D(-90), 0, 0),
    ),
]
FC = J("fancage", *cage)
bl = []
for i in range(4):
    a0 = i * math.pi / 2

    def f(u, v, a0=a0):
        r = 0.13 + 0.75 * v
        w = (0.30 + 0.75 * math.sin(math.pi * (0.15 + 0.72 * v))) * 0.62
        a = a0 + (u - 0.5) * w / max(r, 0.35) * 0.9 + v * 0.35
        return (r * math.cos(a), -0.02 + (u - 0.5) * 0.17 * (1 - 0.3 * v), r * math.sin(a))

    bl.append(grid("bl", 8, 10, f, teal))
FB = J("fanblades", *bl, cyl("hub", 0.15, 0.12, (0, -0.02, 0), teal, 0.02, (D(90), 0, 0)))
FS = J(
    "fanstand",
    cyl("fs", 0.055, 1.5, (0, 0.20, -0.85), ch, 0.0),
    lathe(
        "fb",
        [(0, 0), (0.52, 0), (0.55, 0.05), (0.50, 0.11), (0.12, 0.16), (0, 0.16)],
        (0, 0.14, -1.62),
        teal,
        64,
    ),
)
# springy pad: a low round trampoline, radius 1
sp = []
for i in range(20):
    a = 2 * math.pi * i / 20
    n = 26
    sp.append(
        tube(
            "sp",
            [
                (
                    lambda r, t: (
                        r * math.cos(a) - 0.028 * math.cos(t) * math.sin(a),
                        r * math.sin(a) + 0.028 * math.cos(t) * math.cos(a),
                        0.30 + 0.028 * math.sin(t),
                    )
                )(0.80 + 0.15 * k / n, k * 2 * math.pi / 5.2)
                for k in range(n + 1)
            ],
            0.0085,
            ch,
            bev=2,
            res=2,
        )
    )
sp += [
    torus("pr", 0.985, 0.050, (0, 0, 0.30), teal, seg=96),
    lathe("pm", [(0.80, 0.285), (0.80, 0.305), (0.72, 0.312), (0, 0.300)], (0, 0, 0), blk, 96),
    lathe("pmr", [(0.56, 0.3135), (0.50, 0.3135)], (0, 0, 0.0), wht, 96),
] + [
    tube(
        "lg",
        [(1.0 * math.cos(a), 1.0 * math.sin(a), 0.29), (1.02 * math.cos(a), 1.02 * math.sin(a), 0)],
        0.026,
        ch,
        smooth=False,
    )
    for a in [2 * math.pi * (i + 0.5) / 6 for i in range(6)]
]
PD = J("pad", *sp)
# robot vacuum, radius 1
RV = J(
    "vac",
    lathe(
        "v",
        [(0.94, 0.04), (1.0, 0.08), (1.0, 0.26), (0.96, 0.31), (0.90, 0.325), (0.60, 0.325)],
        mat=wht,
        seg=96,
    ),
    lathe("v2", [(0.60, 0.325), (0.58, 0.333), (0, 0.335)], mat=blk, seg=96),
    lathe("v3", [(0.24, 0.33), (0.24, 0.40), (0.20, 0.43), (0, 0.435)], mat=wht, seg=48),
    box("vm", (1.2, 0.06, 0.10), (0, -0.96, 0.10), blk, 0.02),
)
VL = J("vacled", torus("vl", 0.60, 0.014, (0, 0, 0.330), led, seg=96))
# glass partition's frame, 1 wide 1 high opening: alu posts and feet
ST = J(
    "stool",
    lathe(
        "so",
        [(0, 0.94), (0.9, 0.94), (1.0, 0.96), (1.0, 1.04), (0.96, 1.07), (0, 1.07)][1:],
        mat=oak,
        seg=72,
    ),
    *[
        tube(
            "sl",
            [
                (0.62 * math.cos(a), 0.62 * math.sin(a), 0.95),
                (0.92 * math.cos(a), 0.92 * math.sin(a), 0),
            ],
            0.055,
            alu,
            smooth=False,
        )
        for a in [D(45 + 90 * i) for i in range(4)]
    ],
)
export("swishprops", [B, P1, P2, P3, CB, BK, FC, FB, FS, PD, RV, VL, ST])
