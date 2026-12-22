import sys
from bk import *
import tx, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter

Q = "draft" in sys.argv


# grass: mown stripes, blades of light and dark
def grass(n, s):
    a = np.ones((s, s, 3)) * tx.rgb("#74ad42")
    fine = tx.noise(s, s, 2.6, 0.8, 3)
    mid = tx.noise(s, s, 8, 8, 4)
    big = tx.noise(s, s, 60, 60, 5)
    a *= (1 + 0.075 * fine + 0.04 * mid + 0.06 * big)[..., None]
    y = tx.noise(s, s, 4, 2, 8)
    a += np.clip(y - 1.1, 0, 2)[..., None] * tx.rgb("#c9c24a") * 0.08
    tx.save(a, n)


grass("f_grass.png", 1024)
tx.wood("f_wood.png", 512, 1024, 1, "#b9814a", "#6d4322", 5, grain=1.1, joints=False)


def straw(n, s):  # the butt's coiled straw, seen face on: rings of rope
    y, x = np.mgrid[0:s, 0:s]
    cx = (s - 1) / 2
    r = np.hypot(x - cx, y - cx) / cx
    an = np.arctan2(y - cx, x - cx)
    w = np.abs(((r * 17) % 1) - 0.5) * 2
    tw = np.sin(an * 220 * np.clip(r, 0.2, 1) + np.floor(r * 17) * 1.7 + w * 2.2)
    a = np.ones((s, s, 3)) * tx.rgb("#e0b968")
    a *= (1.08 - 0.55 * w**3 + 0.10 * tw + 0.05 * tx.noise(s, s, 1.4, 1.4, 6))[..., None]
    tx.save(a, n)


straw("f_straw.png", 1024)
F = [
    "#f7f4ea",
    "#f7f4ea",
    "#23242a",
    "#23242a",
    "#2b8fe0",
    "#2b8fe0",
    "#e53a34",
    "#e53a34",
    "#ffd02e",
    "#ffd02e",
]


def face(n, s):
    im = Image.new("RGB", (s * 2, s * 2), "#f7f4ea")
    d = ImageDraw.Draw(im)
    c = s
    for i, col in enumerate(F):
        r = s * (1 - i / 10) * 0.985
        d.ellipse(
            (c - r, c - r, c + r, c + r),
            fill=col,
            outline="#f7f4ea" if i in (3,) else "#2a2a30",
            width=5,
        )
    r = s * 0.05 * 0.985
    d.ellipse((c - r, c - r, c + r, c + r), outline="#5a4a10", width=4)
    q = s * 0.012
    d.line((c - q, c, c + q, c), fill="#5a4a10", width=4)
    d.line((c, c - q, c, c + q), fill="#5a4a10", width=4)
    im.resize((s, s), Image.LANCZOS).save(tx.OUT + n)


face("f_face.png", 1024)


def leaves(n, s, cols, seed, count=1500):
    im = Image.new("RGBA", (s * 2, s * 2), (0, 0, 0, 0))
    R = np.random.default_rng(seed)
    d = ImageDraw.Draw(im)
    for i in range(count):
        a = R.random() * 6.283
        r = (R.random() ** 0.5) * s * 0.86
        x, y = s + r * math.cos(a), s + r * math.sin(a) * 0.92
        l = (24 + R.random() * 26) * s / 512 * 1.25
        w = l * 0.42
        t = R.random() * 6.283
        sh = 0.86 + 0.26 * (1 - (y / (2 * s))) + 0.06 * R.normal()
        c = tx.rgb(cols[R.integers(len(cols))]) * np.clip(sh, 0.4, 1.25)
        p = [
            (x + l * math.cos(t), y + l * math.sin(t)),
            (x - w * math.sin(t), y + w * math.cos(t)),
            (x - l * math.cos(t), y - l * math.sin(t)),
            (x + w * math.sin(t), y - w * math.cos(t)),
        ]
        d.polygon(p, fill=(*[int(v) for v in np.clip(c, 0, 255)], 255))
    im = im.resize((s, s), Image.LANCZOS)
    im.save(tx.OUT + n)


leaves("f_leaf.png", 512, ["#7db650", "#6fa947", "#8fc45c", "#649e42"], 2)


def sky(n, w, h):
    t = np.linspace(0, 1, h)[:, None, None]
    a = np.zeros((h, w, 3))
    a[:] = tx.rgb("#3f97e8") * (1 - t) ** 1.0 + tx.rgb("#cfe9fb") * t
    c = (
        tx.noise(h, w, 34, 150, 8) * 0.55
        + tx.noise(h, w, 12, 46, 9) * 0.30
        + tx.noise(h, w, 4, 13, 12) * 0.10
    )
    m = np.clip(c - 0.35, 0, 1) ** 0.8
    sh = np.clip(c - np.roll(c, -14, 0), -0.3, 0.3)
    a += (tx.rgb("#ffffff") - a) * np.clip(m * 1.25, 0, 1)[..., None]
    a -= np.clip(sh, 0, 1)[..., None] * m[..., None] * 70
    tx.save(a, n)


sky("f_sky.png", 2048, 1024)
reset()
world("#bfe0ff", 0.9)
mt = dict(
    grass=M("grass", rough=0.95, tex="f_grass.png"),
    wood=M("wood", rough=0.6, coat=0.15, tex="f_wood.png"),
    straw=M("straw", rough=0.9, tex="f_straw.png"),
    face=M("face", rough=0.6, coat=0.1, tex="f_face.png"),
    white=M("white", "#fbf9f2", 0.45, coat=0.3),
    brass=M("brass", "#e9b04a", 0.25, 1.0),
    bark=M("bark", "#6a4a30", 0.9),
    hill1=M("hill1", "#6fa04c", 0.95),
    hill2=M("hill2", "#5b8f58", 0.95),
    hedge=M("hedge", "#3f7a32", 0.95),
    mat=M("mat", "#2f6b3a", 0.9),
    rope=M("rope", "#e8d6a8", 0.8),
    red=M("red", "#e5402e", 0.5, coat=0.4),
    iron=M("iron", "#30343c", 0.4, 0.8),
)
st = []
A = st.append
# ground in mown bands
for i in range(16):
    y = -4 + i * 2.2
    g = grid(
        "ground",
        2,
        1,
        lambda u, v, y=y: ((u - 0.5) * 46, y + v * 2.2, 0),
        mt["grass"] if i % 2 else M("grass2", "#ffffff", 0.95, tex="f_grass.png"),
        uv=lambda u, v, y=y: (u * 30, (y + v * 2.2) * 0.65),
    )
    A(g)


# far hills
def hill(n, y, h, seed, m, w=70):
    R = np.random.default_rng(seed)
    ph = R.random(5) * 6.28
    A(
        grid(
            n,
            60,
            6,
            lambda u, v: (
                (u - 0.5) * w,
                y + v * 9,
                (
                    h
                    * (
                        0.55
                        + 0.25 * math.sin(u * 7 + ph[0])
                        + 0.16 * math.sin(u * 17 + ph[1])
                        + 0.05 * math.sin(u * 41 + ph[2])
                    )
                )
                * math.sin(min(1, v * 1.3) * math.pi / 2)
                - 0.1,
            ),
            m,
        )
    )


hill("hillb", 44, 6.5, 3, mt["hill2"], 110)
hill("hilla", 33, 3.4, 7, mt["hill1"], 80)
# target stand: an A-frame of round timber, the straw butt, the paper face
TY = 9.0
TZ = 1.42
TR = 0.98


def log(n, p, q, r, m="wood", r2=None):
    p, q = Vector(p), Vector(q)
    L = (q - p).length
    o = cyl(n, r, L, ((p + q) / 2)[:], mt[m], 0.012, (0, 0, 0), 28, r2)
    o.rotation_euler = (q - p).to_track_quat("Z", "Y").to_euler()
    boxuv(o, 2.0, None)
    A(o)
    return o


lean = D(-9)


def tl(x, y, z):
    c, s = math.cos(lean), math.sin(lean)
    return (x, TY + y * c - z * s, TZ + y * s + z * c)


for s in (-1, 1):
    log("leg", tl(s * 0.60, 0.18, 1.28), (s * 0.98, TY - 0.02, -0.05), 0.062)
log("leg", tl(0, 0.20, 1.24), (0, TY + 1.45, -0.05), 0.058)
log("bar", tl(-0.98, 0.10, -1.02), tl(0.98, 0.10, -1.02), 0.060)
log("bar2", tl(-0.72, 0.16, 1.06), tl(0.72, 0.16, 1.06), 0.05)
bt = lathe(
    "butt",
    [(0, -0.12), (TR * 0.94, -0.12), (TR, -0.08), (TR, 0.08), (TR * 0.965, 0.115), (0, 0.12)],
    (0, 0, 0),
    mt["straw"],
    96,
)
bt.data.update()


def planar(o, ax, r):
    me = o.data
    L = me.uv_layers.new(name="uv") if "uv" not in me.uv_layers else me.uv_layers["uv"]
    for p in me.polygons:
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            L.data[li].uv = (0.5 + v.x / (2 * r), 0.5 + v.y / (2 * r))


planar(bt, 2, TR)
bt.rotation_euler = (D(90) + lean * -1 * -1, 0, 0)
bt.location = (0, TY, TZ)
A(bt)
fc = lathe("face", [(TR * 0.80, 0.0), (0, 0.0)], (0, 0, 0), mt["face"], 96)
planar(fc, 2, TR * 0.80)
fc.rotation_euler = bt.rotation_euler
fc.location = tl(0, -0.1235, 0)
A(fc)
for a in (45, 135, 225, 315):
    p = tl(TR * 0.76 * math.cos(D(a)), -0.128, TR * 0.76 * math.sin(D(a)))
    A(sph("pin", 0.016, p, mt["brass"], 16))
# shooting line, lane ropes on short posts
A(box("line", (9, 0.09, 0.012), (0, -0.55, 0.004), mt["white"], 0))
for s in (-1, 1):
    for i in range(6):
        y = 1.2 + i * 1.9
        A(cyl("post", 0.045, 0.62, (s * 1.95, y, 0.31), mt["white"], 0.012, seg=20))
        A(sph("knob", 0.052, (s * 1.95, y, 0.64), mt["brass"], 16))
        if i < 5:
            A(
                tube(
                    "rope",
                    [
                        (s * 1.95, y + 1.9 * t, 0.56 - 0.13 * math.sin(math.pi * t))
                        for t in (0, 0.25, 0.5, 0.75, 1)
                    ],
                    0.014,
                    mt["rope"],
                    bev=2,
                )
            )
# hedge behind the range
for i in range(26):
    x = (i - 12.5) * 1.15
    R = np.random.default_rng(100 + i)
    A(
        sph(
            "hedge",
            1,
            (x, 15.4 + R.random() * 0.5, 0.5),
            mt["hedge"],
            20,
            (0.95, 0.75, 0.85 + R.random() * 0.35),
        )
    )
# trees: a trunk, a crown of leaf cards on puffs
json.dump(
    dict(
        T=[0, TY, TZ],
        R=TR,
        FR=TR * 0.80,
        lean=lean,
        tl=[list(tl(1, 0, 0)), list(tl(0, 1, 0)), list(tl(0, 0, 1)), list(tl(0, 0, 0))],
    ),
    open(OUT + "/flight.json", "w"),
)
sun((-0.55, 0.62, -0.95), 3.2, "#fff1d6", 1.2)
if Q:
    shot(S + "/out/flight-bl.png", (0, -2.2, 1.62), (0, 9, 1.62), 42, 390, 792, 16)
    sys.exit()
"noprobe" in sys.argv or probe("flight", (0, -1.4, 1.5), 512, 24)
gd = [o for o in st if o.name.startswith("ground")]
hl = [o for o in st if o.name.startswith("hill")]
hd = [o for o in st if o.name.startswith("hedge")]
# the target and its stand are one piece, so it can stand at any distance
tg = [o for o in st if o.name.split(".")[0] in ("leg", "bar", "bar2", "butt", "face", "pin")]
rest = [o for o in st if o not in gd + hl + hd + tg]
bpy.data.objects.remove(hd[0]) if False else None
export("flight", [join("ground", gd), join("hills", hl), join("things", rest), join("target", tg)])
