import sys
from bk import *
import tx, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter

Q = "draft" in sys.argv
tx.wood("w_floor.png", 2048, 2048, 10, "#e9c79a", "#b98a58", 11, grain=0.7, gap=0.35, tone=0.05)
tx.wood("w_desk.png", 1024, 1024, 1, "#c98d54", "#8d552a", 21, grain=0.9, joints=False, tone=0.03)


def view(
    n, w, h
):  # the city by the sea outside the glass: soft layers, a big wheel on the pier far off
    R = np.random.default_rng(4)
    a = np.zeros((h, w, 3))
    t = np.linspace(0, 1, h)[:, None, None]
    a[:] = tx.rgb("#5fb2f2") * (1 - t) + tx.rgb("#d8efff") * t
    cl = np.clip(
        tx.noise(h, w, 26, 110, 8) * 0.5 + tx.noise(h, w, 9, 34, 9) * 0.28 - 0.25, 0, 1
    ) * np.clip(1.15 - t[..., 0] * 1.1, 0, 1)
    a += (255 - a) * (cl[..., None] * 0.75)
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    hz = int(h * 0.70)
    d.rectangle((0, hz, w, h), fill="#7fc0e2")
    for lay, (col, win, y0, hm, step) in enumerate(
        [
            ("#a9cbe6", "#c3dcef", hz, 0.26, 74),
            ("#7ba7cb", "#a9cbe4", int(h * 0.76), 0.30, 104),
            ("#4b7ba6", "#8ab8da", int(h * 0.86), 0.30, 150),
        ]
    ):
        x = -20
        while x < w:
            bw = int(step * (0.55 + R.random() * 0.7))
            bh = int(h * hm * (0.35 + R.random() * 0.65))
            d.rectangle((x, y0 - bh, x + bw, h), fill=col)
            for yy in range(y0 - bh + 12, h, 18 + lay * 5):
                d.rectangle((x + 7, yy, x + bw - 7, yy + 4 + lay), fill=win)
            x += bw + int(R.random() * step * 0.35)
        im = im.filter(ImageFilter.GaussianBlur(1.6 - lay * 0.3))
        d = ImageDraw.Draw(im)
    cx, cy, r = int(w * 0.30), int(h * 0.60), int(h * 0.135)
    for i in range(16):
        q = 2 * math.pi * i / 16
        d.line((cx, cy, cx + r * math.cos(q), cy + r * math.sin(q)), fill="#f2f8fc", width=2)
        d.ellipse(
            (
                cx + r * math.cos(q) - 7,
                cy + r * math.sin(q) - 7,
                cx + r * math.cos(q) + 7,
                cy + r * math.sin(q) + 7,
            ),
            fill=["#ff7a59", "#ffc24a"][i % 2],
        )
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline="#f2f8fc", width=4)
    im.filter(ImageFilter.GaussianBlur(1.3)).save(tx.OUT + n)


view("w_view.png", 2048, 1024)
reset()
world("#cfe6ff", 0.55)
mt = dict(
    floor=M("floor", rough=0.34, coat=0.35, coatr=0.15, tex="w_floor.png"),
    desk=M("desk", rough=0.38, coat=0.4, coatr=0.12, tex="w_desk.png"),
    wall=M("wall", "#f3ede2", 0.85),
    white=M("white", "#fbf8f2", 0.4, coat=0.3),
    navy=M("navy", "#1d3a6e", 0.8),
    rug=M("rug", "#234a86", 0.95),
    rugl=M("rugl", "#f0c56a", 0.9),
    frame=M("frame", "#23262e", 0.4, 0.3),
    leaf=M("leaf", "#3f9a52", 0.55, coat=0.2),
    leafd=M("leafd", "#2b7a42", 0.55, coat=0.2),
    pot=M("pot", "#f0ece4", 0.5, coat=0.4),
    soil=M("soil", "#3a2618", 0.95),
    coral=M("coral", "#ff6b4a", 0.75),
    teal=M("teal", "#1fa79a", 0.75),
    scr=M("scr", emit="#8fd3ff", power=1.0),
    view=M("view", emit="#ffffff", power=0.92, tex="w_view.png"),
    lamp=M("lamp", emit="#fff1d8", power=4.0),
    ceil=M("ceil", "#f7f3ea", 0.9),
    chrome=M("chrome", "#e8ecf4", 0.18, 1.0),
    black=M("black", "#15171c", 0.4, coat=0.4),
)
st = []
A = st.append
A(
    grid(
        "floor",
        2,
        2,
        lambda u, v: ((u - 0.5) * 9, -3.2 + v * 9, 0),
        mt["floor"],
        uv=lambda u, v: (u * 2.6, v * 2.6),
    )
)
BY = 4.6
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
# window wall: slim frames, a low sill; side walls
for x in (-3.3, -1.65, 0, 1.65, 3.3):
    A(box("mul", (0.07, 0.12, 3.4), (x, BY, 1.7), mt["frame"], 0.01))
A(box("sill", (7, 0.30, 0.34), (0, BY - 0.02, 0.17), mt["white"], 0.02))
A(box("mulh", (7, 0.09, 0.06), (0, BY, 2.35), mt["frame"], 0.01))
A(box("head", (7, 0.25, 0.35), (0, BY, 3.27), mt["white"], 0.02))
for s in (-1, 1):
    A(box("sw", (0.12, 9, 3.6), (s * 2.95, 0.8, 1.8), mt["wall"], 0))
    A(box("sk", (0.03, 9, 0.12), (s * 2.88, 0.8, 0.06), mt["white"], 0.005))
A(box("ceil", (6.2, 9, 0.1), (0, 0.8, 3.42), mt["ceil"], 0))
A(
    poly(
        "rug",
        [
            (math.cos(2 * math.pi * i / 72) * 1.42, math.sin(2 * math.pi * i / 72) * 1.18)
            for i in range(72)
        ],
        0.018,
        mt["rug"],
        0.006,
        (0, 0.70, 0.0),
    )
)
A(
    tube(
        "rugl",
        [
            (
                math.cos(2 * math.pi * i / 72) * 1.34,
                0.70 + math.sin(2 * math.pi * i / 72) * 1.10,
                0.018,
            )
            for i in range(72)
        ],
        0.014,
        mt["rugl"],
        cyc=True,
        bev=3,
    )
)


# desks in the background with one screen each, a chair pushed in
def bdesk(x, y, s, col):
    A(box("bt", (1.35, 0.70, 0.045), (x, y, 0.74), mt["desk"], 0.012))
    for dx in (-0.6, 0.6):
        A(box("bl", (0.045, 0.62, 0.72), (x + dx, y, 0.36), mt["white"], 0.01))
    A(box("bs", (0.72, 0.03, 0.42), (x + 0.1 * s, y + 0.18, 1.08), mt["black"], 0.012))
    A(box("bse", (0.67, 0.004, 0.37), (x + 0.1 * s, y + 0.163, 1.08), mt["scr"], 0))
    A(box("bsf", (0.05, 0.04, 0.16), (x + 0.1 * s, y + 0.2, 0.82), mt["chrome"], 0.006))
    A(box("bsb", (0.26, 0.18, 0.012), (x + 0.1 * s, y + 0.18, 0.768), mt["chrome"], 0.004))
    A(box("cs", (0.46, 0.44, 0.08), (x, y - 0.42, 0.48), mt[col], 0.035))
    A(box("cb", (0.44, 0.07, 0.50), (x, y - 0.66, 0.80), mt[col], 0.035, (D(-8), 0, 0)))
    A(cyl("cp", 0.028, 0.36, (x, y - 0.42, 0.26), mt["chrome"], 0.004))
    for i in range(5):
        q = 2 * math.pi * i / 5
        A(
            box(
                "cf",
                (0.28, 0.035, 0.03),
                (x + 0.13 * math.cos(q), y - 0.42 + 0.13 * math.sin(q), 0.06),
                mt["black"],
                0.008,
                (0, 0, q),
            )
        )


bdesk(-1.95, 3.15, 1, "coral")
bdesk(1.95, 3.2, -1, "teal")


# plants
def plant(x, y, s, seed):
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
            (x, y, 0),
            mt["pot"],
            40,
        )
    )
    A(cyl("soil", 0.186 * s, 0.01, (x, y, 0.335 * s), mt["soil"], 0))
    for i in range(24):
        a = i * 2.4 + R.random() * 0.5
        L = (0.50 + R.random() * 0.50) * s
        w = (0.085 + R.random() * 0.05) * s
        tilt = 0.25 + R.random() * 0.85
        up = 0.62 * s * (1 - tilt * 0.35)

        def f(u, v, a=a, L=L, w=w, tilt=tilt, up=up):
            r = L * v * math.sin(tilt) * (1.0)
            z = up + L * (v * math.cos(tilt) - 0.42 * v * v * tilt)
            ww = w * math.sin(math.pi * min(1, v * 0.94 + 0.05)) ** 0.8 * (2 * u - 1)
            fold = abs(2 * u - 1) * 0.03 * s
            return (
                x + r * math.cos(a) - ww * math.sin(a),
                y + r * math.sin(a) + ww * math.cos(a),
                z + fold,
            )

        A(grid("lf", 4, 9, f, mt["leaf"] if i % 3 else mt["leafd"]))
        A(
            tube(
                "stem",
                [(x, y, 0.33 * s), (x + 0.02 * math.cos(a), y + 0.02 * math.sin(a), up)],
                0.007 * s,
                mt["leafd"],
                bev=2,
                res=2,
            )
        )


plant(-1.42, 2.20, 1.35, 3)
plant(2.35, 1.9, 1.5, 5)
# shelf on the right with books and boxes of colour
for z in (0.9, 1.45, 2.0):
    A(box("sh", (0.30, 1.7, 0.035), (2.72, 1.0, z), mt["desk"], 0.008))
R = np.random.default_rng(9)
for z in (0.9, 1.45, 2.0):
    y = 0.25
    while y < 1.7:
        w = 0.035 + R.random() * 0.04
        h = 0.24 + R.random() * 0.12
        A(
            box(
                "bk",
                (0.2, w, h),
                (2.72, y, z + 0.02 + h / 2),
                mt[["coral", "teal", "navy", "white", "rugl"][R.integers(5)]],
                0.004,
            )
        )
        y += w + 0.004
# three long pendant lights
lamps = []
for i, y in enumerate((0.95, 2.15, 3.35)):
    A(box("pl", (2.3, 0.10, 0.07), (0, y, 2.72), mt["black"], 0.02))
    A(box(f"lamp{i}", (2.2, 0.075, 0.012), (0, y, 2.682), mt["lamp"], 0.004))
    for x in (-0.9, 0.9):
        A(tube("pw", [(x, y, 2.75), (x, y, 3.4)], 0.005, mt["black"], bev=2, smooth=False))
    lamps.append([0, y, 2.67])
# the desk you throw from
dk = box("mydesk", (3.4, 1.5, 0.07), (0, -2.28, 0.965), mt["desk"], 0.022, seg=4)
boxuv(dk, 0.55, 2, swap=True)
A(dk)
# light: sky through the window, soft fill from the room
area((0, BY - 0.2, 1.9), 6, 120, "#dcefff", (0, 0, 0.6), sy=2.8)
area((0, 0.6, 2.62), 2.4, 46, "#fff3e0", (0, 0.6, 0), sy=3.0)
area((0, -3.6, 2.6), 2.4, 30, "#fff6ea", (0, 0.6, 0.6))
json.dump(dict(lamps=lamps), open(OUT + "/swish.json", "w"))
if Q:
    shot(S + "/out/swish-bl.png", (0, -2.62, 1.78), (0, 0.85, 0.86), 67, 390, 792, 20)
    sys.exit()
probe("swish", (0, 0.3, 0.7), 512, 48)
lightmap("swish", st, 1536, 20)
lp = [o for o in st if o.name.startswith("lamp")]
vw = [o for o in st if o.name.startswith("view")]
rest = [o for o in st if o not in lp + vw]
export(
    "swish",
    [join("room", rest), join("view", vw)] + [join(f"lamp{i}", [o]) for i, o in enumerate(lp)],
)
