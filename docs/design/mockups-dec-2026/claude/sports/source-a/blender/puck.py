import sys
from bk import *
import json
from PIL import Image, ImageDraw

Q = len(sys.argv) > 1 and sys.argv[1] == "draft"
reset()
world("#0b0a20", 1)
mt = dict(
    surf=M("surf", "#1550d8", 0.10, coat=1.0, coatr=0.03),
    rail=M("rail", "#151a4d", 0.28, coat=1.0, coatr=0.03),
    hood=M("hood", "#1c1f63", 0.26, coat=1.0, coatr=0.03),
    chrome=M("chrome", "#e8ecf4", 0.14, 1.0),
    gold=M("gold", "#ffb93c", 0.2, 1.0),
    black=M("black", "#04040a", 0.5),
    dark=M("dark", "#0a0b1c", 0.35, coat=0.6),
    floor=M("floor", "#0d0c22", 0.18, coat=1.0),
    mint=M("mint", emit="#5dffa6", power=7),
    mg=M("mg", emit="#ff3fa0", power=8),
    cy=M("cy", emit="#2fd8ff", power=7),
    am=M("am", emit="#ffb04a", power=6),
    vio=M("vio", emit="#8a5bff", power=6),
    dcy=M("dcy", emit="#1c8fb8", power=1.1),
    dmg=M("dmg", emit="#b8307a", power=1.1),
    dam=M("dam", emit="#b87430", power=1.1),
    dvio=M("dvio", emit="#5a3fc0", power=1.2),
)
HW, HL, RH = 1.0, 1.8, 0.13
GH = 0.40
st = []
A = st.append


def rr(hx_, hy, r, n=8):
    out = []
    for cx, cy, a0 in (
        (hx_ - r, hy - r, 0),
        (-hx_ + r, hy - r, 90),
        (-hx_ + r, -hy + r, 180),
        (hx_ - r, -hy + r, 270),
    ):
        for i in range(n + 1):
            a = D(a0 + 90 * i / n)
            out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


sf = grid(
    "surf",
    2,
    2,
    lambda u, v: ((u - 0.5) * 2 * HW, (v - 0.5) * 2 * HL, 0),
    mt["surf"],
    uv=lambda u, v: (u, v),
)
A(sf)
# rails: a fat rounded lacquer frame, a chrome cap line, a neon tube tucked under its inner lip
W = 0.20
for s in (-1, 1):
    A(
        box(
            "r",
            (W, 2 * HL + 2 * W, RH + 0.2),
            (s * (HW + W / 2), 0, RH / 2 - 0.1),
            mt["rail"],
            0.045,
            seg=5,
        )
    )
    A(
        box(
            "rc",
            (0.030, 2 * HL + 0.1, 0.012),
            (s * (HW + W * 0.52), 0, RH + 0.002),
            mt["chrome"],
            0.005,
        )
    )
    A(box("rs", (0.55, 2 * HL + 0.9, 0.5), (s * (HW + W + 0.2), 0, -0.34), mt["hood"], 0.06))
    A(
        tube(
            "sn",
            [(s * (HW + W + 0.12), -2.3, -0.055), (s * (HW + W + 0.12), 2.1, -0.055)],
            0.018,
            mt["mg"],
            smooth=False,
        )
    )
A(
    box(
        "rn",
        (2 * HW + 2 * W, W, RH + 0.2),
        (0, -HL - W / 2, RH / 2 - 0.1),
        mt["rail"],
        0.045,
        seg=5,
    )
)
A(box("rnc", (2 * HW, 0.03, 0.012), (0, -HL - W * 0.52, RH + 0.002), mt["chrome"], 0.005))
for s in (-1, 1):
    A(
        box(
            "rf",
            (HW - GH + 0.0, W, RH + 0.2),
            (s * (GH + (HW - GH) / 2), HL + W / 2, RH / 2 - 0.1),
            mt["rail"],
            0.03,
            seg=4,
        )
    )
nz = RH * 0.60
ne = []
for s in (-1, 1):
    ne.append(
        tube(
            "neon",
            [(s * (HW - 0.004), -HL, nz), (s * (HW - 0.004), HL, nz)],
            0.017,
            mt["mint"],
            smooth=False,
        )
    )
    ne.append(
        tube(
            "neon",
            [(s * HW, HL - 0.004, nz), (s * (GH + 0.03), HL - 0.004, nz)],
            0.017,
            mt["mint"],
            smooth=False,
        )
    )
ne.append(
    tube("neon", [(-HW, -HL + 0.004, nz), (HW, -HL + 0.004, nz)], 0.017, mt["mint"], smooth=False)
)
for o in ne:
    A(o)
# the goal hood: a curved lacquer housing across the far end, the mouth cut in it, a lamp bar above
hw = 1.30
pr = (
    [(-hw, 0)]
    + [(hw, 0)]
    + [(hw - 0.02, 0.50)]
    + [(hw * math.cos(D(a)) * 0.985, 0.50 + 0.30 * math.sin(D(a))) for a in range(12, 169, 6)]
    + [(-hw + 0.02, 0.50)]
)
hole = (
    [(-GH, 0.0005), (GH, 0.0005), (GH, 0.17)]
    + [(GH - 0.05 + 0.05 * math.cos(D(a)), 0.17 + 0.05 * math.sin(D(a))) for a in range(15, 91, 15)]
    + [(-GH + 0.05 - 0.05 * math.sin(D(a)), 0.17 + 0.05 * math.cos(D(a))) for a in range(0, 91, 15)]
)
hy = HL + W
A(poly("hood", pr, 0.34, mt["hood"], 0.035, (0, hy + 0.34, 0), (D(90), 0, 0), (hole,), seg=5))
fr = (
    [(-GH - 0.012, 0.0), (-GH - 0.012, 0.19)]
    + [
        (-GH + 0.03 - 0.042 * math.sin(D(a)), 0.19 + 0.042 * math.cos(D(a)))
        for a in range(75, -1, -15)
    ][::1]
    + [
        (GH - 0.03 + 0.042 * math.sin(D(a)), 0.19 + 0.042 * math.cos(D(a)))
        for a in range(0, 91, 15)
    ]
    + [(GH + 0.012, 0.0)]
)
A(tube("goaln", [(x, hy - 0.006, z) for x, z in fr], 0.022, mt["mg"], smooth=False))
A(box("gin", (2 * GH - 0.004, 0.7, 0.004), (0, hy + 0.2, -0.02), mt["dark"], 0))
A(box("gbk", (2 * GH + 0.1, 0.02, 0.4), (0, hy + 0.52, 0.1), mt["dark"], 0))
A(box("gmid", (2 * GH, W + 0.02, 0.02), (0, HL + W / 2, -0.01), mt["surf"], 0))
for s in (-1, 1):
    A(box("gs", (0.02, 0.62, 0.3), (s * (GH + 0.012), hy + 0.2, 0.1), mt["dark"], 0))
top = [(hw * math.cos(D(a)) * 0.93, 0.50 + 0.255 * math.sin(D(a))) for a in range(6, 175, 4)]
A(tube("hoodn", [(x, hy - 0.008, z) for x, z in top], 0.014, mt["cy"], smooth=False))
A(
    poly(
        "lb",
        [(-1.12, 0.335), (1.12, 0.335), (1.12, 0.545), (-1.12, 0.545)],
        0.03,
        mt["black"],
        0.012,
        (0, hy + 0.005, 0),
        (D(90), 0, 0),
    )
)
LX = [(i - 4.5) * 0.216 for i in range(10)]
for x in LX:
    A(
        lathe(
            "soc",
            [
                (0.094, 0),
                (0.094, 0.018),
                (0.084, 0.032),
                (0.074, 0.032),
                (0.070, 0.008),
                (0, -0.004),
            ],
            (x, hy - 0.02, 0.44),
            mt["chrome"],
            40,
            (D(90), 0, 0),
        )
    )
# the hall behind: glossy floor, a line of machines, long ceiling tubes seen in the floor
A(box("fl", (16, 16, 0.02), (0, 4, -0.95), mt["floor"], 0))
cols = ["cy", "mg", "am", "vio", "cy", "mg"]
for i in range(6):
    x = (i - 2.5) * 1.30
    m = mt[cols[i]]
    A(box("ac", (1.0, 0.8, 2.3), (x, 5.2, 0.2), mt["hood"], 0.05))
    A(box("acb", (0.86, 0.03, 0.62), (x, 4.785, 0.60), mt["black"], 0.02))
    A(box("acs", (0.70, 0.02, 0.44), (x, 4.762, 0.60), mt["d" + cols[i]], 0.03))
    A(box("acd", (0.92, 0.3, 0.10), (x, 4.68, 0.10), mt["dark"], 0.02))
    A(tube("acn", [(x - 0.5, 4.78, -0.9), (x - 0.5, 4.78, 1.3)], 0.012, m, smooth=False))
# lights
area((0, -0.2, 3.6), 2.2, 70, "#eef4ff", (0, 0.2, 0))
area((-2.8, 0.6, 2.2), 1.0, 34, "#ff5fb0", (0, 0.8, 0))
area((2.8, 0.6, 2.2), 1.0, 34, "#3fd0ff", (0, 0.8, 0))
area((0, 0.2, 2.3), 1.0, 26, "#fff2e0", (0, hy, 0.4), spread=110)
json.dump(
    dict(lamps=[[x, hy - 0.036, 0.44] for x in LX], hy=hy, GH=GH), open(OUT + "/puck.json", "w")
)
CAMS = ((0, -2, 1.4), (0, -0.30, 0))
if Q:
    shot(S + "/out/puck-bl.png", (0, -2.0, 1.42), (0, -0.26, 0), 72, 390, 792, 20)
    sys.exit()
probe("puck", (0, -0.2, 0.35), 512, 64)
lightmap("puck", st, 1536, 20)
nn = [o for o in st if o.name.startswith("neon")]
s0 = [sf]
gn = [o for o in st if o.name.startswith(("goaln", "hoodn"))]
rest = [o for o in st if o not in nn + s0 + gn]
S1 = join("table", rest)
S2 = join("neon", nn)
S3 = join("goaln", gn)
export("puck", [S1, S2, S3, sf])
