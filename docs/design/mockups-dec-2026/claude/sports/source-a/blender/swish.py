import sys
from bk import *
import tx, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter

# Round 4: the after-hours office. The floor in front of you is the playing field; the bin stands on the raised level
# under the window, so a throw climbs most of the screen.
Q = "draft" in sys.argv
tx.wood("w_floor.png", 2048, 2048, 10, "#8a5a36", "#4b2c18", 11, grain=0.8, gap=0.4, tone=0.07)
tx.wood("w_desk.png", 1024, 1024, 1, "#8f5630", "#4a2712", 21, grain=0.9, joints=False, tone=0.03)


def view(n, w, h):  # the city at dusk outside the glass: soft layers, lit windows
    R = np.random.default_rng(4)
    a = np.zeros((h, w, 3))
    t = np.linspace(0, 1, h)[:, None]
    stops = [
        (0, "#0d1b45"),
        (0.34, "#27408a"),
        (0.55, "#7d5a9c"),
        (0.68, "#e8835c"),
        (0.76, "#ffbe6e"),
        (1, "#ffcf8a"),
    ]
    for i in range(3):
        a[..., i] = np.interp(t[:, 0], [s[0] for s in stops], [tx.rgb(s[1])[i] for s in stops])[
            :, None
        ]
    cl = np.clip(tx.noise(h, w, 20, 130, 8) * 0.6 + tx.noise(h, w, 8, 40, 9) * 0.25 - 0.36, 0, 1)
    glow = np.exp(-((t - 0.62) ** 2) / 0.03)
    a += (tx.rgb("#ff9a72") - a) * (cl * glow * 1.3).clip(0, 1)[..., None]
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    for lay, (col, win, y0, hm, step, on) in enumerate(
        [
            ("#8a6a9a", "#ffcf96", 0.78, 0.20, 70, 0.25),
            ("#4a4a86", "#ffc67c", 0.86, 0.30, 104, 0.4),
            ("#1c2650", "#ffd38a", 0.98, 0.40, 150, 0.5),
        ]
    ):
        d = ImageDraw.Draw(im)
        x = -20
        while x < w:
            bw = int(step * (0.55 + R.random() * 0.7))
            top = int(h * y0 - h * hm * (0.35 + R.random() * 0.65))
            d.rectangle((x, top, x + bw, h), fill=col)
            s = 9 + lay * 5
            for yy in range(top + 12, h, s + 7):
                for xx in range(x + 7, x + bw - s, s + 4):
                    if R.random() < on:
                        d.rectangle((xx, yy, xx + s * 0.62, yy + s * 0.7), fill=win)
            x += bw + int(R.random() * step * 0.3)
        im = im.filter(ImageFilter.GaussianBlur(2.2 - lay * 0.4))
    im.save(tx.OUT + n)


view("w_view.png", 2048, 1024)
reset()
world("#35406e", 0.35)
mt = dict(
    floor=M("floor", rough=0.32, coat=0.4, coatr=0.16, tex="w_floor.png"),
    desk=M("desk", rough=0.36, coat=0.45, coatr=0.12, tex="w_desk.png"),
    wall=M("wall", "#16403f", 0.82),
    white=M("white", "#d9d2c4", 0.45, coat=0.3),
    navy=M("navy", "#1a2f5c", 0.8),
    rug=M("rug", "#143564", 0.95),
    rugl=M("rugl", "#e0a850", 0.85),
    frame=M("frame", "#14161c", 0.4, 0.3),
    leaf=M("leaf", "#2c7a44", 0.5, coat=0.25),
    leafd=M("leafd", "#1b5732", 0.5, coat=0.25),
    pot=M("pot", "#b9793f", 0.45, coat=0.4),
    soil=M("soil", "#24170f", 0.95),
    coral=M("coral", "#c1452c", 0.7),
    teal=M("teal", "#14746c", 0.7),
    scr=M("scr", emit="#6fc0ff", power=0.9),
    view=M("view", emit="#ffffff", power=0.8, tex="w_view.png"),
    lamp=M("lamp", emit="#ffdca0", power=5.0),
    led=M("led", emit="#ffbf66", power=3.2),
    ceil=M("ceil", "#1b2c33", 0.9),
    brass=M("brass", "#d69a45", 0.25, 1.0),
    chrome=M("chrome", "#c8ccd4", 0.2, 1.0),
    black=M("black", "#101218", 0.4, coat=0.4),
)
st = []
A = st.append
HW, BY, LV = 2.05, 4.6, 0.5  # half the room's width, the window wall, the raised level
A(
    grid(
        "floor",
        2,
        2,
        lambda u, v: ((u - 0.5) * 6, -3.2 + v * 5.4, 0),
        mt["floor"],
        uv=lambda u, v: (u * 1.7, v * 1.55),
    )
)
A(
    grid(
        "view",
        2,
        2,
        lambda u, v: ((u - 0.5) * 13, BY + 2.2, -1.6 + v * 6.5),
        mt["view"],
        uv=lambda u, v: (u, v),
    )
)
# two broad steps the width of the room, a strip of light under each edge
for i, (y, z) in enumerate(((1.42, 0.25), (1.84, LV))):
    s = grid(
        "lvl",
        2,
        2,
        lambda u, v, y=y, z=z: ((u - 0.5) * 2 * HW, y + v * (BY - y), z),
        mt["floor"],
        uv=lambda u, v, y=y: (u * 1.16, v * (BY - y) * 0.29 + 0.3 * i),
    )
    A(s)
    A(box("ris", (2 * HW, 0.02, 0.25), (0, y + 0.03, z - 0.125), mt["desk"], 0))
    A(box("nose", (2 * HW, 0.07, 0.035), (0, y + 0.005, z - 0.016), mt["desk"], 0.01))
    A(box("led", (2 * HW - 0.1, 0.012, 0.012), (0, y + 0.018, z - 0.045), mt["led"], 0))
# window wall: slim frames, a panelled sill; side walls
for x in (-2.05, -0.72, 0.72, 2.05):
    A(box("mul", (0.07, 0.12, 3.4), (x, BY, 1.7), mt["frame"], 0.01))
A(box("sill", (4.2, 0.34, 0.05), (0, BY - 0.12, 0.98), mt["desk"], 0.014))
A(box("dado", (4.2, 0.06, 0.5), (0, BY - 0.03, 0.73), mt["wall"], 0))
for i in range(42):
    A(box("slat", (0.05, 0.035, 0.45), (-HW + 0.05 + i * 0.1, BY - 0.07, 0.725), mt["desk"], 0.006))
A(box("mulh", (4.2, 0.09, 0.05), (0, BY, 2.22), mt["frame"], 0.01))
A(box("head", (4.2, 0.25, 0.35), (0, BY, 3.27), mt["wall"], 0.02))
for s in (-1, 1):
    A(box("sw", (0.12, 9, 3.6), (s * (HW + 0.06), 0.8, 1.8), mt["wall"], 0))
    A(box("sk", (0.03, 6, 0.10), (s * (HW - 0.01), -1.6, 0.05), mt["desk"], 0.005))
A(box("ceil", (4.3, 9, 0.1), (0, 0.8, 3.42), mt["ceil"], 0))
# the rug is the pitch: deep blue, one brass line
RX, RY, RC = 1.62, 1.16, 0.06
el = lambda k, n=96: [
    (math.cos(2 * math.pi * i / n) * RX * k, math.sin(2 * math.pi * i / n) * RY * k)
    for i in range(n)
]
A(poly("rug", el(1), 0.018, mt["rug"], 0.006, (0, RC, 0.0)))
A(tube("rugl", [(x, RC + y, 0.018) for x, y in el(0.93)], 0.014, mt["rugl"], cyc=True, bev=3))


def plant(x, y, z0, s, seed):
    R = np.random.default_rng(seed)
    A(
        lathe(
            "pot",
            [
                (0, 0),
                (0.17 * s, 0),
                (0.21 * s, 0.36 * s),
                (0.22 * s, 0.38 * s),
                (0.19 * s, 0.38 * s),
                (0.185 * s, 0.33 * s),
            ],
            (x, y, z0),
            mt["pot"],
            40,
        )
    )
    A(cyl("soil", 0.186 * s, 0.01, (x, y, z0 + 0.335 * s), mt["soil"], 0))
    for i in range(24):
        a = i * 2.4 + R.random() * 0.5
        L = (0.50 + R.random() * 0.50) * s
        w = (0.085 + R.random() * 0.05) * s
        tilt = 0.2 + R.random() * 0.75
        up = z0 + 0.62 * s * (1 - tilt * 0.35)

        def f(u, v, a=a, L=L, w=w, tilt=tilt, up=up):
            r = L * v * math.sin(tilt)
            z = up + L * (v * math.cos(tilt) - 0.42 * v * v * tilt)
            ww = w * math.sin(math.pi * min(1, v * 0.94 + 0.05)) ** 0.8 * (2 * u - 1)
            return (
                x + r * math.cos(a) - ww * math.sin(a),
                y + r * math.sin(a) + ww * math.cos(a),
                z + abs(2 * u - 1) * 0.03 * s,
            )

        A(grid("lf", 4, 9, f, mt["leaf"] if i % 3 else mt["leafd"]))
        A(
            tube(
                "stem",
                [(x, y, z0 + 0.33 * s), (x + 0.02 * math.cos(a), y + 0.02 * math.sin(a), up)],
                0.007 * s,
                mt["leafd"],
                bev=2,
                res=2,
            )
        )


plant(-1.55, 3.75, LV, 1.25, 3)
# a sideboard on the right with a lamp and books, a screen glowing at the back
A(box("sb", (0.95, 0.42, 0.62), (1.55, 4.15, LV + 0.36), mt["desk"], 0.015))
A(box("sbt", (1.0, 0.46, 0.03), (1.55, 4.15, LV + 0.685), mt["black"], 0.008))
R = np.random.default_rng(9)
x = 1.22
while x < 1.62:
    w, h = 0.035 + R.random() * 0.035, 0.22 + R.random() * 0.1
    A(
        box(
            "bk",
            (w, 0.18, h),
            (x, 4.12, LV + 0.70 + h / 2),
            mt[["coral", "teal", "navy", "white", "rugl"][R.integers(5)]],
            0.004,
        )
    )
    x += w + 0.003
A(cyl("lb", 0.07, 0.02, (1.80, 4.1, LV + 0.71), mt["brass"], 0.004))
A(cyl("ls", 0.012, 0.22, (1.80, 4.1, LV + 0.82), mt["brass"], 0.002))
A(cyl("lsh", 0.13, 0.17, (1.80, 4.1, LV + 0.98), mt["lamp"], 0.01, r2=0.09))
# three brass pendants in a row over the raised level
lamps = []
for i, x in enumerate((-1.12, 0, 1.12)):
    z, y = 2.36, 3.45
    A(
        lathe(
            f"shade{i}",
            [
                (0.03, 0.20),
                (0.07, 0.19),
                (0.17, 0.12),
                (0.235, 0.0),
                (0.228, 0.0),
                (0.162, 0.112),
                (0.06, 0.178),
                (0.0, 0.18),
            ],
            (x, y, z),
            mt["brass"],
            56,
        )
    )
    A(sph(f"lamp{i}", 0.085, (x, y, z + 0.055), mt["lamp"], 24))
    A(tube("pw", [(x, y, z + 0.2), (x, y, 3.4)], 0.007, mt["black"], bev=2, smooth=False))
    lamps.append([x, y, z])
    l = area((x, y - 0.02, z - 0.02), 0.32, 34, "#ffce8c", (x, y - 0.1, 0), spread=150)
# the desk you throw from
dk = box("mydesk", (3.4, 1.5, 0.07), (0, -2.28, 0.965), mt["desk"], 0.022, seg=4)
boxuv(dk, 0.55, 2, swap=True)
A(dk)
# light: the last of the day through the window, two warm pools down the room, a soft key from behind the player
area((0, BY - 0.25, 1.9), 3.8, 70, "#ffb487", (0, 0.4, 0.2), sy=2.2)
area((-0.5, 0.3, 3.2), 1.0, 62, "#ffdcae", (-0.1, 0.4, 0), sy=1.4, spread=120)
area((0.6, -3.4, 3.0), 2.0, 60, "#cfe0ff", (0, 1.2, 0.4))
json.dump(dict(lamps=lamps), open(OUT + "/swish.json", "w"))
if Q:
    shot(S + "/out/swish-bl.png", (0, -2.7, 2.25), (0, 0.6, 0.64), 62, 390, 792, 24)
    sys.exit()
probe("swish", (0, 0.6, 0.9), 512, 48)
lightmap("swish", st, 1536, 20)
lp = [o for o in st if o.name.startswith("lamp")]
vw = [o for o in st if o.name.startswith("view")]
rest = [o for o in st if o not in lp + vw]
export(
    "swish",
    [join("room", rest), join("view", vw)] + [join(f"lamp{i}", [o]) for i, o in enumerate(lp)],
)
