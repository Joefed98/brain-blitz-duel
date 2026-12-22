import sys
from bk import *

reset()
red = M("red", "#e3122e", 0.18, coat=1.0, coatr=0.03)
wh = M("wh", "#fff4ec", 0.22, coat=0.8)
ch = M("chrome", "#e8ecf4", 0.10, 1.0)
gold = M("gold", "#ffc04a", 0.21, 1.0)
goldd = M("goldd", "#e08a10", 0.3, 1.0)
pearl = M("pearl", "#eef1ff", 0.2, coat=1.0, coatr=0.03)
blk = M("blk", "#0a0b16", 0.18, coat=1.0)
vis = M("visor", emit="#35dcff", power=2.0)
pw = M("pw", emit="#fff0c8", power=1.0)
cap = M("cap", "#1a1f6a", 0.2, coat=1.0)


def J(n, *o):
    return join(n, list(o))


# puck: radius 1, thickness .34
p = J(
    "puck",
    lathe(
        "p",
        [
            (0.90, 0),
            (0.97, 0.03),
            (1.0, 0.09),
            (1.0, 0.25),
            (0.97, 0.31),
            (0.92, 0.34),
            (0.80, 0.34),
            (0.77, 0.322),
            (0.60, 0.322),
            (0.57, 0.34),
            (0, 0.34),
        ],
        mat=red,
        seg=96,
    ),
    lathe("pi", [(0.765, 0.330), (0.605, 0.330)], mat=wh, seg=96),
    torus("pc", 1.0, 0.022, (0, 0, 0.17), ch, seg=96),
    lathe("ps", [(0.34, 0.3415), (0.33, 0.349), (0, 0.352)], mat=wh, seg=64),
)
# striker: radius 1; a deep dish and a tall knob; `ring` is the power light set in its rim
s = J(
    "striker",
    lathe(
        "s",
        [(0.94, 0), (1.0, 0.05), (1.0, 0.20), (0.975, 0.255), (0.92, 0.28), (0.90, 0.28)],
        mat=gold,
        seg=128,
    ),
    lathe(
        "s2",
        [
            (0.80, 0.28),
            (0.77, 0.272),
            (0.70, 0.20),
            (0.58, 0.14),
            (0.46, 0.125),
            (0.385, 0.15),
            (0.35, 0.24),
            (0.335, 0.40),
            (0.345, 0.52),
            (0.385, 0.60),
            (0.40, 0.70),
            (0.375, 0.80),
            (0.30, 0.88),
            (0.17, 0.925),
            (0, 0.935),
        ],
        mat=gold,
        seg=128,
    ),
    lathe("s3", [(0.90, 0.28), (0.885, 0.262), (0.815, 0.262), (0.80, 0.28)], mat=blk, seg=128),
    torus("sb", 0.335, 0.022, (0, 0, 0.33), goldd, seg=72),
)


# keeper: a mallet with a helmet, a wrap-round visor
def arcbox(n, r, z0, z1, a0, a1, mat, t=0.02):
    return lathe(
        n,
        [(r - 0.005, z0), (r + t, z0 + 0.02), (r + t, z1 - 0.02), (r - 0.005, z1)],
        mat=mat,
        seg=48,
        a0=D(a0),
        a1=D(a1),
    )


k = J(
    "keeper",
    lathe("kbt", [(0, 0.0), (0.95, 0)], mat=blk, seg=96),
    torus("kbr", 0.60, 0.05, (0, 0, 0), cap, seg=72),
    lathe(
        "k",
        [
            (0.95, 0),
            (1.0, 0.05),
            (1.0, 0.24),
            (0.96, 0.30),
            (0.88, 0.32),
            (0.72, 0.30),
            (0.58, 0.33),
            (0.52, 0.42),
        ],
        mat=pearl,
        seg=96,
    ),
    lathe("kn", [(0.53, 0.40), (0.50, 0.50), (0.53, 0.60)], mat=ch, seg=72),
    lathe(
        "kh",
        [
            (0.53, 0.58),
            (0.62, 0.64),
            (0.66, 0.76),
            (0.66, 0.98),
            (0.61, 1.12),
            (0.48, 1.23),
            (0.26, 1.30),
            (0, 1.32),
        ],
        mat=pearl,
        seg=96,
    ),
    arcbox("kv", 0.655, 0.78, 1.02, -168, -12, blk, 0.03),
    lathe("kc", [(0.13, 1.30), (0.13, 1.335), (0.10, 1.35), (0, 1.352)], mat=cap, seg=48),
    torus("kr", 1.0, 0.026, (0, 0, 0.15), cap, seg=96),
    lathe(
        "kstripe", [(0.668, 0.70), (0.672, 0.70), (0.672, 0.735), (0.668, 0.735)], mat=cap, seg=96
    ),
)
eye = J(
    "eyes",
    *[
        lathe(
            "e",
            [(0.690, z0), (0.700, z0 + 0.01), (0.700, z1 - 0.01), (0.690, z1)],
            mat=vis,
            seg=16,
            a0=D(a - 13),
            a1=D(a + 13),
        )
        for a in (-112, -68)
        for z0, z1 in [(0.84, 0.96)]
    ]
)
pl = J(
    "pillar",
    lathe("pl", [(1.0, 0), (1.0, 0.10), (0.92, 0.16)], mat=ch, seg=72),
    lathe("pl2", [(0.86, 0.12), (0.86, 0.95)], mat=cap, seg=72),
    lathe(
        "pl3", [(1.0, 0.90), (1.04, 1.0), (1.0, 1.12), (0.85, 1.2), (0, 1.22)], mat=pearl, seg=72
    ),
)
# the shutter's steel slats (unit wide 2, one slat high 1)
sl = J("slat", box("sl", (2, 0.16, 0.94), (0, 0, 0.47), ch, 0.05, seg=4))
export("puckprops", [p, s, k, eye, pl, sl])
