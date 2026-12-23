import sys
from bk import *
import tx, json
from PIL import Image, ImageDraw

Q = len(sys.argv) > 1 and sys.argv[1] == "draft"
tx.wood("r_maple.png", 1024, 2048, 14, "#ffdfae", "#dba164", 3, grain=0.8, gap=0.3, tone=0.05)


# the board's enamel: a sunburst of two creams from under the ring, with fine gold rules
def sun(n, s, c0, c1, rays, cx, cy, rule=None):
    im = Image.new("RGB", (s * 2, s * 2), c0)
    d = ImageDraw.Draw(im)
    for i in range(rays):
        a0 = 2 * math.pi * i / rays
        a1 = a0 + math.pi / rays
        R = s * 4
        d.polygon(
            [
                (cx * s * 2, cy * s * 2),
                (cx * s * 2 + R * math.cos(a0), cy * s * 2 + R * math.sin(a0)),
                (cx * s * 2 + R * math.cos(a1), cy * s * 2 + R * math.sin(a1)),
            ],
            fill=c1,
        )
        if rule:
            for a in (a0, a1):
                d.line(
                    [
                        (cx * s * 2, cy * s * 2),
                        (cx * s * 2 + R * math.cos(a), cy * s * 2 + R * math.sin(a)),
                    ],
                    fill=rule,
                    width=5,
                )
    im.resize((s, s), Image.LANCZOS).save(tx.OUT + n)


V = 2.35
HW = 0.985
sun("r_face.png", 1024, "#fff1d2", "#f7d9a4", 20, 0.5, 1 - 1.55 / V, "#d79a34")
sun("r_dais.png", 1024, "#c4102f", "#8a0a2a", 12, 0.5, 0.5, "#ffc45a")
reset()
world("#0a0614", 1)
mt = dict(
    maple=M("maple", rough=0.22, coat=0.6, coatr=0.08, tex="r_maple.png"),
    lac=M("lac", "#b0102e", 0.32, 0.0, coat=1.0, coatr=0.04),
    lacd=M("lacd", "#4a0818", 0.35, 0.0, coat=1.0),
    face=M("face", rough=0.25, coat=0.7, tex="r_face.png"),
    cream=M("cream", "#ffeccb", 0.28, coat=0.6),
    gold=M("gold", "#ffb93c", 0.18, 1.0),
    chrome=M("chrome", "#e8ecf4", 0.12, 1.0),
    dais=M("dais", rough=0.25, coat=1.0, tex="r_dais.png"),
    black=M("black", "#050308", 0.6),
    pink=M("pink", "#ff5f86", 0.5, coat=0.3),
    navy=M("navy", "#141034", 0.35, coat=0.8),
    step1=M("s1", "#ffdc9a", 0.3, coat=0.6),
    step2=M("s2", "#ffb03a", 0.3, coat=0.6),
    step3=M("s3", "#ff7030", 0.3, coat=0.6),
    step4=M("s4", "#e51f48", 0.3, coat=0.6),
    warm=M("warm", emit="#ffc878", power=7),
    cy=M("cy", emit="#2fe2ff", power=7),
    mg=M("mg", emit="#ff3fa0", power=7),
    wht=M("wht", emit="#fff3dc", power=6),
    signglow=M("signglow", emit="#ff7a3c", power=5),
)
TH = D(52)
O = Vector((0, 1.22, 0.10))
RX = Matrix.Rotation(TH, 4, "X")


def bd(o):  # an object built in board space (x, up the board, off the board) → the world
    o.matrix_world = Matrix.Translation(O) @ RX @ o.matrix_basis
    return o


st = []
A = st.append
# lane, gutter rails
A(
    boxuv(
        box("lane", (1.74, 4.4, 0.08), (0, -1.14, -0.04), mt["maple"], 0), 1 / 1.74, 2, off=(0.5, 0)
    )
)
for s in (-1, 1):
    A(box("rail", (0.13, 4.5, 0.20), (s * 0.935, -1.15, 0.06), mt["lac"], 0.025))
    A(
        tube(
            "rt",
            [(s * 0.935, -3.4, 0.175), (s * 0.935, 1.05, 0.175)],
            0.022,
            mt["chrome"],
            smooth=False,
        )
    )
    A(box("wall", (0.16, 7.0, 0.9), (s * 1.10, -0.2, -0.28), mt["lac"], 0.03))
    A(box("wt", (0.05, 4.5, 0.03), (s * 1.10, -1.2, 0.18), mt["gold"], 0.008))
hump = lathe(
    "hump",
    [(0, -0.87), (0.13, -0.87), (0.13, 0.87), (0, 0.87)],
    (0, 1.06, -0.03),
    mt["lac"],
    48,
    (0, D(90), 0),
)
A(hump)
A(box("slot", (1.74, 0.34, 0.05), (0, 1.19, 0.0), mt["lacd"], 0.01))
A(box("lip", (1.74, 0.03, 0.03), (0, 0.925, 0.03), mt["gold"], 0.008))


# board and its steps
def bx(n, s, l, m, b=0.01):
    return A(bd(box(n, s, l, m, b))) or st[-1]


f = grid("face", 2, 2, lambda u, v: ((u - 0.5) * 2 * HW, v * V, 0), mt["face"])
bd(f)
A(f)


def step(n, r, cv, h0, h1, m, lip):
    A(
        bd(
            lathe(
                n,
                [(r + 0.004, h0), (r + 0.004, h1 - 0.012), (r - 0.012, h1), (0, h1)],
                (0, cv, 0),
                m,
                96,
            )
        )
    )
    A(bd(torus(n + "l", r, 0.011, (0, cv, h1 - 0.002), lip, seg=96)))


A(
    bd(
        lathe(
            "curb",
            [(0.885, 0), (0.885, 0.07), (0.87, 0.085), (0.845, 0.085), (0.83, 0.07), (0.83, 0)],
            (0, 0.90, 0),
            mt["lac"],
            96,
        )
    )
)
A(bd(torus("curbl", 0.858, 0.012, (0, 0.90, 0.087), mt["gold"], seg=96)))
for i, (r, c, m) in enumerate(
    [(0.70, 0.90, "step1"), (0.56, 0.95, "step2"), (0.43, 1.0, "step3"), (0.30, 1.05, "step4")]
):
    step(f"st{i}", r, c, i * 0.055, (i + 1) * 0.055, mt[m], mt["gold"])
# pockets: a well with a fat chrome and gold mouth
for s in (-1, 1):
    A(
        bd(
            lathe(
                "pk",
                [(0.150, 0.045), (0.146, -0.10), (0.13, -0.22), (0, -0.22)],
                (s * 0.785, 2.12, 0.004),
                mt["black"],
                64,
            )
        )
    )
    A(
        bd(
            lathe(
                "pkm",
                [
                    (0.215, 0),
                    (0.212, 0.05),
                    (0.195, 0.075),
                    (0.17, 0.075),
                    (0.152, 0.05),
                    (0.150, 0.0),
                ],
                (s * 0.785, 2.12, 0),
                mt["gold"],
                72,
            )
        )
    )
for s in (-1, 1):
    A(
        bd(
            lathe(
                "pkd",
                [(0.153, 0.012), (0.12, 0.008), (0, 0.006)],
                (s * 0.785, 2.12, 0),
                mt["black"],
                48,
            )
        )
    )
# back cushion, cabinet sides up the board
A(bd(box("cush", (1.96, 0.13, 0.16), (0, V - 0.005, 0.08), mt["pink"], 0.05)))
A(bd(box("cushb", (2.02, 0.06, 0.22), (0, V + 0.09, 0.09), mt["gold"], 0.015)))
for s in (-1, 1):
    A(bd(box("side", (0.15, 2.95, 0.62), (s * 1.075, 1.28, 0.02), mt["lac"], 0.035)))
    A(bd(box("sidet", (0.055, 2.9, 0.03), (s * 1.075, 1.28, 0.335), mt["gold"], 0.01)))
    A(
        bd(
            tube(
                "neon",
                [(s * 0.985, 0.05, 0.27), (s * 0.985, 2.28, 0.27)],
                0.020,
                mt["cy"],
                smooth=False,
            )
        )
    )
    A(
        tube(
            "neonl",
            [(s * 0.862, -3.3, 0.05), (s * 0.862, 0.9, 0.05)],
            0.016,
            mt["mg"],
            smooth=False,
        )
    )
# the lamp bar (nine balls) and the marquee
A(bd(box("bar", (2.3, 0.27, 0.16), (0, 2.56, 0.12), mt["navy"], 0.04)))
A(bd(box("barl", (2.3, 0.02, 0.02), (0, 2.43, 0.21), mt["gold"], 0.006)))
A(bd(box("barl2", (2.3, 0.02, 0.02), (0, 2.69, 0.21), mt["gold"], 0.006)))
LX = [(i - 4) * 0.222 for i in range(9)]
for x in LX:
    A(
        bd(
            lathe(
                "soc",
                [
                    (0.098, 0),
                    (0.098, 0.02),
                    (0.088, 0.035),
                    (0.078, 0.035),
                    (0.074, 0.01),
                    (0.06, -0.01),
                    (0, -0.012),
                ],
                (x, 2.56, 0.20),
                mt["chrome"],
                40,
            )
        )
    )


def arch(w, h, r, n=28, lift=0.16):
    p = [(-w, 0), (w, 0), (w, h)]
    for i in range(1, n):
        t = i / n
        x = w - 2 * w * t
        p.append((x, h + lift * math.sin(math.pi * t)))
    p.append((-w, h))
    return p


mq = lambda o: (
    setattr(
        o,
        "matrix_world",
        Matrix.Translation(O)
        @ RX
        @ Matrix.Translation((0, 2.72, 0.02))
        @ Matrix.Rotation(D(8), 4, "X")
        @ o.matrix_basis,
    ),
    o,
)[1]
A(mq(poly("mqb", arch(1.15, 0.337, 0, lift=0.10), 0.22, mt["lac"], 0.03)))
A(mq(poly("mqg", arch(1.09, 0.302, 0, lift=0.094), 0.03, mt["gold"], 0.01, loc=(0, 0.02, 0.205))))
A(mq(poly("mqf", arch(1.0, 0.237, 0, lift=0.085), 0.03, mt["navy"], 0.01, loc=(0, 0.055, 0.222))))
WORD = 1.732  # the lettering, edge to edge, in a panel 2.0 wide
sign = mq(
    glyph_text(
        "sign",
        "RINGER",
        0.157,
        0.05,
        mt["wht"],
        0.005,
        (0.006, 0.162, 0.27),
        shear=0.14,
        grow=-0.003,
        width=WORD - 0.028,
    )
)
signb = mq(
    glyph_text(
        "signb",
        "RINGER",
        0.157,
        0.03,
        mt["mg"],
        0.005,
        (0.006, 0.162, 0.252),
        shear=0.14,
        grow=0.011,
        width=WORD,
    )
)
for o in (sign, signb):
    o["angle"] = 50
A(sign)
A(signb)
# bulbs (drawn live; here as soft emitters so their light is in the bake)
bulbs = []


def bulb(M4, grp):
    p = (M4) @ Vector((0, 0, 0))
    bulbs.append([round(p.x, 4), round(p.y, 4), round(p.z, 4), grp])


B = Matrix.Translation(O) @ RX
MQ = B @ Matrix.Translation((0, 2.72, 0.02)) @ Matrix.Rotation(D(8), 4, "X")
ar = arch(1.045, 0.269, 0, n=60, lift=0.090)
per = [Vector((x, y)) for x, y in [(-1.045, 0.0)] + [(1.045, 0.0)] + ar[2:]]
per = per + [per[0]]
L = [0]
[L.append(L[-1] + (per[i + 1] - per[i]).length) for i in range(len(per) - 1)]
n = 40
for k in range(n):
    s = L[-1] * k / n
    i = max(j for j in range(len(L)) if L[j] <= s + 1e-9)
    i = min(i, len(per) - 2)
    t = (s - L[i]) / max(1e-9, L[i + 1] - L[i])
    p = per[i].lerp(per[i + 1], t)
    bulb(MQ @ Matrix.Translation((p.x, p.y + 0.02, 0.245)), "m")
for s in (-1, 1):
    for k in range(17):
        bulb(B @ Matrix.Translation((s * 1.075, 0.0 + k * 0.16, 0.365)), "s")
    for k in range(18):
        bulb(Matrix.Translation((s * 1.10, 0.75 - k * 0.2, 0.215)), "l")
em = []
for x, y, z, g in bulbs:
    em.append(sph("b", 0.024, (x, y, z), mt["warm"], 8))
json.dump(
    dict(
        bulbs=bulbs,
        O=list(O),
        th=TH,
        lamps=[list(B @ Vector((x, 2.56, 0.232))) for x in LX],
        pk=[list(B @ Vector((s * 0.785, 2.12, 0))) for s in (-1, 1)],
        dais=[0, 1.55],
    ),
    open(OUT + "/ringer.json", "w"),
)
# surroundings: floor and dim neighbours
A(box("fl", (14, 14, 0.02), (0, 0, -0.75), M("carpet", "#1a1030", 0.9), 0))
for s in (-1, 1):
    A(box("nb", (1.7, 4.2, 2.6), (s * 2.35, 1.6, 0.5), mt["navy"], 0.05))
    A(
        tube(
            "nbn",
            [(s * 1.45, -0.5, 0.5), (s * 1.45, -0.5, 1.82), (s * 1.45, 3.6, 1.82)],
            0.02,
            mt["mg"],
            smooth=False,
        )
    )
    A(
        tube(
            "nbc",
            [(s * 1.62, -0.52, 0.5), (s * 1.62, -0.52, 1.70), (s * 3.0, -0.52, 1.70)],
            0.02,
            mt["cy"],
            smooth=False,
        )
    )
# ring: dais and six cups, in board space about the ring's own centre
DC = B @ Matrix.Translation((0, 1.55, 0))
ring = []


def rg(o):
    o.matrix_world = DC @ o.matrix_basis
    ring.append(o)
    return o


rg(
    lathe(
        "dais",
        [(0.755, 0.0), (0.755, 0.285), (0.735, 0.305), (0.69, 0.305)],
        (0, 0, 0),
        mt["lac"],
        96,
    )
)
dt = grid(
    "daist",
    48,
    1,
    lambda u, v: (
        0.70 * (1 - v) * math.cos(2 * math.pi * u),
        0.70 * (1 - v) * math.sin(2 * math.pi * u),
        0.3075,
    ),
    mt["dais"],
    uv=lambda u, v: (
        0.5 + 0.5 * (1 - v) * math.cos(2 * math.pi * u),
        0.5 + 0.5 * (1 - v) * math.sin(2 * math.pi * u),
    ),
)
rg(dt)
rg(torus("daisl", 0.725, 0.022, (0, 0, 0.306), mt["gold"], seg=96))
rg(
    lathe(
        "hub",
        [(0.15, 0.30), (0.15, 0.33), (0.12, 0.352), (0.06, 0.362), (0, 0.364)],
        (0, 0, 0),
        mt["gold"],
        64,
    )
)
CR = 0.49
r = 0.198
for i in range(6):
    a = D(90) + i * math.pi / 3
    c = (CR * math.cos(a), CR * math.sin(a), 0.30)
    g = i == 0
    body = [(r * 0.80, 0), (r * 0.86, 0.07), (r * 0.97, 0.15), (r * 1.0, 0.165)]
    rg(lathe(f"cupo{i}", body, c, mt["gold"] if g else mt["cream"], 56))
    rg(
        lathe(
            f"lip{i}",
            [
                (r * 1.0, 0.160),
                (r * 1.05, 0.172),
                (r * 1.05, 0.190),
                (r * 1.0, 0.202),
                (r * 0.92, 0.202),
                (r * 0.88, 0.188),
                (r * 0.88, 0.165),
            ],
            c,
            mt["gold"] if g else mt["chrome"],
            64,
        )
    )
    rg(
        lathe(
            f"cupi{i}",
            [(r * 0.885, 0.185), (r * 0.80, 0.09), (r * 0.70, 0.025), (r * 0.4, 0.014), (0, 0.012)],
            c,
            (
                M("goldin", "#ffb52e", 0.3, 0.35, coat=0.5)
                if g
                else M("cupin", "#fff4e0", 0.4, coat=0.4)
            ),
            56,
        )
    )
# room lights: a soft top light so the enamel reads, cool kicks from the sides
area((0, 1.2, 5.2), 2.4, 105, "#fff0dc", (0, 1.7, 1.0))
area((0, -1.6, 2.2), 1.2, 42, "#ffe9cc", (0, -0.6, 0), spread=100)
area((-3, -1, 3.4), 1.2, 60, "#ff5fb0", (0, 1.5, 1))
area((3, -1, 3.4), 1.2, 60, "#3fd0ff", (0, 1.5, 1))
if Q:
    shot(S + "/out/ringer-bl.png", (0, -3.75, 5.75), (0, 1.70, 1.28), 35.5, 390, 792, 24)
    shot(S + "/out/ringer-bl2.png", (0, -3.75, 5.75), (0, 1.72, 1.32), 30, 375, 615, 24)
    sys.exit()
probe("ringer", (0, 0.35, 1.15), 512, 64)
lightmap("ringer", st, 2048, 26, extra_uv_scale={"fl": 0.12})
lightmap("ringer-ring", ring, 1024, 40)


def named(name, obs):
    return join(name, obs)


sg = [o for o in st if o.name.startswith("sign")]
rest = [o for o in st if o not in sg]
nb = [o for o in rest if o.name.startswith("neon")]
rest = [o for o in rest if o not in nb]
S1 = join("cab", rest)
S2 = join("sign", sg)
S3 = join("neon", nb)
R1 = join("ring", ring)
R1.matrix_world = DC.inverted() @ R1.matrix_world  # ring about its own centre
export("ringer", [S1, S2, S3, R1])
# props
ball = sph("ball", 1, (0, 0, 0), M("ballm", "#1257ff", 0.08, coat=1.0, coatr=0.02), 64)
export("ringer-props", [ball])
