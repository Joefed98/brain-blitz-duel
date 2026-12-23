import sys
from bk import *

reset()
world("#0a1228", 1.0)
con = M("con", "#22305c", 0.8)
rail = M("rail", "#c9d4e6", 0.3, 0.9)
truss = M("truss", "#39456a", 0.45, 0.7)
lampb = M("lampb", "#12182c", 0.5, 0.4)
bulb = M("bulb", emit="#f4f8ff", power=14)
brd = M("brd", "#f1f5fb", 0.3, coat=0.6)
bnavy = M("bnavy", "#142a6b", 0.35, coat=0.6)
edge = M("edge", emit="#4fd2ff", power=4)
goldl = M("goldl", emit="#ffbe4a", power=3)
ice = M("ice", "#e6f1fa", 0.2)
seat = M("seat", "#1c3f94", 0.6)
st = []
A = st.append
SW = 2.35
# "long" (arenalong.py) is the same hall at the game's own length: 28.35 m from the release to the far tee
LONG = "long" in sys.argv
NAME = "arenalong" if LONG else "arena"
Y0, Y1 = (-25.0 if LONG else -6.0), 17.2
SL, SC = (56, -7) if LONG else (30, 6)  # the side stands: length, centre
# the low bumper boards, a line of light along their foot
for s in (-1, 1):
    A(box("b", (0.16, Y1 - Y0, 0.26), (s * (SW + 0.08), (Y0 + Y1) / 2, 0.13), bnavy, 0.03))
    A(box("be", (0.02, Y1 - Y0, 0.02), (s * (SW - 0.004), (Y0 + Y1) / 2, 0.055), edge, 0.004))
    A(box("bt", (0.05, Y1 - Y0, 0.02), (s * (SW + 0.08), (Y0 + Y1) / 2, 0.265), goldl, 0.004))
A(box("be2", (2 * SW + 0.3, 0.16, 0.26), (0, Y1 + 0.08, 0.13), bnavy, 0.03))
A(box("bel", (2 * SW, 0.02, 0.02), (0, Y1 - 0.004, 0.055), edge, 0.004))
A(box("bt2", (2 * SW, 0.05, 0.02), (0, Y1 + 0.08, 0.265), goldl, 0.004))


# posts along the boards, so the eye can count off the length
for i in range(int((Y1 - Y0) / 2.9) + 1 if LONG else 0):
    for s in (-1, 1):
        A(box("bp", (0.24, 0.16, 0.36), (s * (SW + 0.12), Y1 - i * 2.9, 0.18), bnavy, 0.03))
        A(box("bpl", (0.2, 0.11, 0.03), (s * (SW + 0.12), Y1 - i * 2.9, 0.37), goldl, 0.006))


# the stands: a wall, then tiers, at the far end and both sides
def tiers(kind, n=9):
    for i in range(n):
        z = 0.95 + i * 0.52
        if kind == "far":
            A(box("t", (26, 1.0, 0.52), (0, Y1 + 3.1 + i * 0.92, z - 0.26), con, 0))
        else:
            s = kind
            A(box("t", (1.0, SL, 0.52), (s * (SW + 3.3 + i * 0.92), SC, z - 0.26), con, 0))


A(box("wf", (26, 0.14, 1.02), (0, Y1 + 2.5, 0.51), brd, 0.02))
A(box("wfl", (26, 0.03, 0.05), (0, Y1 + 2.42, 1.0), goldl, 0.005))
A(tube("rf", [(-13, Y1 + 2.5, 1.32), (13, Y1 + 2.5, 1.32)], 0.022, rail, smooth=False))
for s in (-1, 1):
    A(box("ws", (0.14, SL, 1.02), (s * (SW + 2.7), SC, 0.51), brd, 0.02))
    A(box("wsl", (0.03, SL, 0.05), (s * (SW + 2.62), SC, 1.0), goldl, 0.005))
    A(
        tube(
            "rs",
            [(s * (SW + 2.7), SC - SL / 2, 1.32), (s * (SW + 2.7), 21, 1.32)],
            0.022,
            rail,
            smooth=False,
        )
    )
    tiers(s, 8)
tiers("far")
# roof trusses with floods
fl = []
for y in ((-17.0, -12.0, -7.0, -2.0) if LONG else ()) + (3.0, 8.0, 13.0, 18.0):
    z = 6.6
    for dz in (0, 0.5):
        A(tube("tr", [(-8, y, z + dz), (8, y, z + dz)], 0.045, truss, smooth=False))
    n = 20
    for i in range(n):
        x = -8 + 16 * i / n
        A(
            tube(
                "td",
                [(x, y, z), (x + 0.4, y, z + 0.5), (x + 0.8, y, z)],
                0.022,
                truss,
                smooth=False,
                bev=3,
            )
        )
    for x in (-3.6, -1.8, 0, 1.8, 3.6):
        A(cyl("lc", 0.24, 0.34, (x, y - 0.06, z - 0.26), lampb, 0.03, (D(24), 0, 0), 28))
        q = cyl(
            "lb",
            0.20,
            0.02,
            (x, y - 0.06 - 0.17 * math.sin(D(24)), z - 0.26 - 0.17 * math.cos(D(24))),
            bulb,
            0,
            (D(24), 0, 0),
            28,
        )
        A(q)
        fl.append([x, y - 0.13, z - 0.43])
ic = box("icef", (2 * SW, Y1 - Y0, 0.02), (0, (Y0 + Y1) / 2, -0.01), ice, 0)
area((0, 6, 5.5), 4, 900, "#eef5ff", (0, 6, 0), sy=14)
LONG or probe("arena", (0, 5.0, 0.6), 512, 32)
import json

json.dump(dict(floods=fl, SW=SW, Y0=Y0, Y1=Y1), open(OUT + "/" + NAME + ".json", "w"))
bl = [o for o in st if o.name.startswith("lb")]
rest = [o for o in st if o not in bl]
export(NAME, [join("hall", rest), join("bulbs", bl)])
