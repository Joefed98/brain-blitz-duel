"""Jump Start: a live arm sweeps round the reactor core. Get off the floor."""
from kit import *

def reactor(s, R, pads, arm, high=None, dead=()):
    """The core and its floor. pads: (name, angle, height off the floor)."""
    s.world("0a1526", .55)
    # the drum everybody stands on
    s.cyl((0, 0, -.62), R + 1.35, 1.2, s.black, n=128, bevel=.10); s.cyl((0, 0, -.95), R + 1.75, .5, s.gun, n=128, bevel=.08); s.ring((0, 0, -.68), R + 1.78, .035, s.glow("2fc4ff", 9), 160)
    s.ring((0, 0, .02), R + 1.18, .030, s.glow("2fc4ff", 10), 160)
    n = 48
    for i in range(n):  # floor plates with charge running between them
        a = 2 * pi * i / n; w = 2 * pi / n
        for r0, r1 in ((2.7, R * .46 + 1.1), (R * .46 + 1.18, R - 1.0), (R - .92, R + 1.05)): s.ringseg(r0, r1, a + .012, a + w - .012, .10, s.gun if (i + int(r0)) % 3 else s.steel if i % 6 == 0 else s.black, (0, 0, .03), bevel=.02, n=2)
        if i % 4 == 0: s.box((cos(a + w / 2) * (R * .5 + 1), sin(a + w / 2) * (R * .5 + 1), -.02), (R - 2.2, .05, .06), s.glow("1b8fe0", 5), (0, 0, a + w / 2), 0)
    # the core: glass, gold bands, and what is inside it
    s.cyl((0, 0, .25), 2.45, .5, s.gun, bevel=.10); s.cyl((0, 0, .62), 2.1, .34, s.gold, bevel=.06); s.ring((0, 0, .50), 2.42, .045, s.glow("ff3a2a", 10)); s.cyl((0, 0, .86), 1.75, .22, s.black, bevel=.04)
    H = 3.4
    s.cyl((0, 0, .9 + H / 2), 1.32, H, s.glass, bevel=0); s.cyl((0, 0, .9 + H / 2), 1.22, H * .99, s.veil("2a9cff", .10), bevel=0)
    for z in (1.0, 2.6, 4.25): s.cyl((0, 0, z), 1.46, .20, s.gold if z in (1.0, 4.25) else s.steel, bevel=.04)
    for i in range(6): a = i * pi / 3 + .3; s.cyl((1.44 * cos(a), 1.44 * sin(a), .9 + H / 2), .07, H, s.steel, n=16)
    for i in range(7): s.bolt((RND.uniform(-.3, .3), RND.uniform(-.3, .3), 1.0), (RND.uniform(-.5, .5), RND.uniform(-.5, .5), 4.2), "4fc3ff", .030, 9, .09, 2, seed=i)
    s.cyl((0, 0, 4.7), 1.9, .8, s.gun, r2=1.2, bevel=.06); s.cyl((0, 0, 8), .8, 6, s.black); s.point((0, 0, 3.2), 240, "46b8ff", .1)
    for a in (.5, 1.75, 2.6): s.tube([(.7 * cos(a), .7 * sin(a), 5.2), (3 * cos(a), 3 * sin(a), 8.2), (9 * cos(a), 9 * sin(a), 8.8), (18 * cos(a), 18 * sin(a), 12)], .22, s.black)
    # the arm: two ends of one beam at shin height, live from hub to rim
    def sweep(a, z, col, both=True):
        for k in ((0, pi) if both else (0,)):
            d = V((cos(a + k), sin(a + k), 0)); p, q = d * 2.35 + V((0, 0, z)), d * (R + .95) + V((0, 0, z)); L = (q - p).length; m = (p + q) / 2
            s.box(tuple(d * 2.2 + V((0, 0, z))), (.9, .62, .52), s.gold, (0, 0, a + k), .06); s.box(tuple(d * (R + .95) + V((0, 0, z))), (.42, .44, .46), s.steel, (0, 0, a + k), .06)
            s.cyl(tuple(m), .085, L, s.glow(col, 34), rot=(0, pi / 2, a + k), bevel=0, n=20); s.cyl(tuple(m), .20, L, s.veil(col, 1.6, .55), rot=(0, pi / 2, a + k), bevel=0, n=24)
            for j in range(5): s.bolt(p.lerp(q, j / 5), p.lerp(q, (j + 1) / 5), "ffb0a0", .018, 40, .16, 1, seed=j + a, core=False)
            for j in range(1, 6):  # where it has just been
                b = a + k + .055 * j; s.ringseg(2.6, R + .8, b - .024, b + .024, .004, s.veil(col, .30 / j, .9), (0, 0, z), bevel=0, n=2)
            s.area(tuple(m + V((0, 0, .3))), tuple(m - V((0, 0, 1))), 30 * L, col, L, .3); s.point(tuple(q), 60, col, .2)
    sweep(arm, .62, "ff3324")
    if high is not None: sweep(high, 2.05, "ffb21e", False)
    # everybody's pad
    for nme, a, up in pads:
        x, y = R * cos(a), R * sin(a); s.cyl((x, y, .06), 1.02 if len(pads) < 8 else .92, .16, s.steel, bevel=.04); s.cyl((x, y, .13), .84 if len(pads) < 8 else .76, .06, s.black, bevel=.02)

def hall(s, far=26, cols=("2fb8ff", "2fb8ff", "ffb84a")):
    """The machine hall round the drum."""
    for i in range(18):
        a = pi * i / 17 * 1.3 - .15 * pi; x, y = far * cos(a), far * sin(a)
        s.box((x, y, 4), (3.4, 1.4, 26), s.black, (0, 0, a + pi / 2), .1); s.box((x * .965, y * .965, 4), (.12, .12, 22), s.glow(cols[i % 3], 5), (0, 0, a), 0)
        for z in range(-6, 16, 3): s.box((x * .955, y * .955, z), (2.4, .5, .35), s.gun, (0, 0, a + pi / 2), .05)
    s.cyl((0, 0, -9), 40, .2, s.wet, bevel=0)
    for r in (13, 17, 22): s.ring((0, 0, -8.8), r, .06, s.glow("1b6fd0", 5), 120)
    s.area((-14, -16, 14), (0, 0, 0), 1700, "bcd8ff", 5, 5); s.area((16, 8, 10), (0, 0, 1), 1900, "5ab4ff", 3, 8); s.area((-15, 13, 9), (0, 0, 1), 1500, "ffb163", 3, 8); s.area((0, 0, 15), (0, 0, 0), 900, "d8ecff", 6, 6)

def out(a): return math.degrees(a)

def tv4():
    s = Stage(); R = 5.0; arm = rad(-38); P = [("Sam", rad(-38), 0), ("Priya", rad(-142), 0), ("Jo", rad(142), 0), ("Kit", rad(38), 0)]
    reactor(s, R, P, arm, rad(182)); hall(s)
    s.player("Sam", "jump", (R * cos(P[0][1]), R * sin(P[0][1]), .62), -112, 1.32, floor=.14, r=.86); s.player("Priya", "ready", (R * cos(P[1][1]), R * sin(P[1][1]), .14), -78, 1.32, floor=.14, r=.86)
    s.player("Kit", "brace", (R * cos(P[3][1]), R * sin(P[3][1]), .14), -120, 1.32, floor=.14, r=.86); x, y = R * cos(P[2][1]), R * sin(P[2][1])
    s.player("Jo", "fly", (x - .5, y + .1, 1.0), -30, 1.32, floor=.14, r=.86, top=2.0); s.sparks((x, y, .9), 60, 1.5, "ffb27a"); s.bolt((x - .1, y - .2, .7), (x - .6, y, 2.0), "ff6a50", .03, 34, .14, 3)
    s.cam((0, -13.6, 6.6), (0, -.25, 1.25), 33); s.shoot("jump-4")

def tv16():
    s = Stage(); R = 8.2; arm = rad(-56); P = [(n, 2 * pi * (i + .5) / 16 - pi / 2, 0) for i, n in enumerate(NAMES)]; reactor(s, R, P, arm, rad(35)); hall(s, 30)
    for i, (n, a, _) in enumerate(P):
        d = (a - arm) % pi; x, y = R * cos(a), R * sin(a); face = -90 + 38 * -cos(a) + RND.uniform(-12, 12); pose, z = ("jump", .66) if d < .16 or d > pi - .16 else ("brace" if i % 2 else "ready", .14)
        if n in ("Freya", "Bilal"): pose, z = "fly", .9
        s.player(n, pose, (x, y, z), face, 1.16, floor=.14, r=.78)
        if pose == "fly": s.sparks((x, y, 1), 26, 1.2, "ffb27a")
    s.cam((0, -19.4, 12.8), (0, -1.35, .4), 34); s.shoot("jump-16")

def win():
    s = Stage(); R = 5.0; arm = rad(-90); P = [("Sam", rad(-90), 0), ("Priya", rad(180), 0), ("Jo", rad(90), 0), ("Kit", rad(0), 0)]; reactor(s, R, P, arm); hall(s)
    s.player("Sam", "champ", (0, -R, 1.05), -80, 1.5, floor=.14, r=.95); s.player("Priya", "fly", (-4.6, -1.6, 2.0), 60, 1.3, floor=.14, tilt=(0, 12)); s.player("Kit", "hit", (4.7, -1.4, 1.8), -140, 1.3, floor=.14)
    s.sparks((0, -R + .5, .65), 44, 2.2, "ffd27a"); s.sparks((-4.5, -1.4, 1.5), 26, 1.4, "ff9a7a"); s.sparks((4.6, -1.2, 1.5), 26, 1.4, "ff9a7a")
    s.spot((0, -13, 8), (0, -R, 1.8), 900, "fff0d0", 24)
    s.cam((-1.8, -13.4, 2.0), (.45, 0, 2.6), 30, (0, -R, 2.2), 1.6); s.shoot("jump-win", exposure=1.0)

if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
