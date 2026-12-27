"""Jump Start: the reactor. A live arm sweeps the floor at shin height. Get off the floor."""
from kit import *
RED, AMB = "ff2408", "ffa21a"
def reactor(s, R, arm, high=None):
    s.world("101724", .6); a, b = s.stuff("plateA", "2b323d", "39424f", .8, .46, .10, metal=.7), s.stuff("plateB", "333b47", "434d5b", .8, .42, .10, metal=.7); dark = s.mat("dk", "0c0f15", .7, .4, noise=.05)
    s.cyl((0, 0, -.42), R + 1.7, .6, dark, n=160, bevel=.08); s.ring((0, 0, -.10), R + 1.72, .045, s.glow("9fc4e8", 3), 160)
    for k, (r0, r1, n) in enumerate(((2.55, (R + 2) * .52, 16), ((R + 2) * .52 + .05, R - 1.25, 24), (R - 1.2, R + 1.6, 32))):
        for i in range(n): q = 2 * pi / n; s.ringseg(r0, r1, i * q + .008, (i + 1) * q - .008, .12, a if (i + k) % 2 else b, bevel=.025, n=3)
    # the core sits low, so nobody is ever behind it
    s.cyl((0, 0, .15), 2.45, .4, dark, bevel=.08); s.cyl((0, 0, .42), 2.05, .22, s.steel, bevel=.05); [s.ring((0, 0, .62 + .17 * i), 1.62 - .07 * i, .085, s.copper, 72) for i in range(4)]; s.cyl((0, 0, 1.0), 1.30, .8, dark); s.cyl((0, 0, 1.44), 1.42, .14, s.steel, bevel=.05)
    d = s.ball((0, 0, 1.46), 1.12, s.glass, 4); d.scale = (1, 1, .55); [s.bolt((0, 0, 1.5), (.95 * cos(t), .95 * sin(t), 1.62), "8fd0ff", .022, 9, .14, 1, seed=t) for t in np.arange(6) * 1.05]; s.point((0, 0, 1.8), 90, "a8d8ff", .3)
    def sweep(a, z, col, both):
        for k in ((0, pi) if both else (0,)):
            t = a + k; d = V((cos(t), sin(t), 0)); p, q = d * 1.9 + V((0, 0, z)), d * (R + 1.35) + V((0, 0, z)); L = (q - p).length; m = (p + q) / 2
            s.box(tuple(d * 1.75 + V((0, 0, z))), (1.0, .66, .60), s.steel, (0, 0, t), .08); s.box(tuple(q), (.5, .60, .60), s.steel, (0, 0, t), .06); s.cyl(tuple(m), .15, L, s.glow(col, 11), rot=(0, pi / 2, t), bevel=0, n=20); s.box(tuple(m - V((0, 0, .24))), (L, .20, .12), dark, (0, 0, t), .03)
            if z < 1:  # the floor it is about to cross
                for j in range(7): b = t - .05 * (j + .6); s.ringseg(2.6, R + 1.5, b - .021, b + .021, .004, s.veil(col, .62 * (1 - j / 7) ** 1.5, .9), (0, 0, .02), bevel=0, n=2)
            else: [s.ringseg(2.6, R + 1.5, t - .05 * (j + .6) - .021, t - .05 * (j + .6) + .021, .004, s.veil(col, .30 * (1 - j / 6), .9), (0, 0, .02), bevel=0, n=2) for j in range(6)]
            s.area(tuple(m + V((0, 0, .3))), tuple(m - V((0, 0, 1))), 26 * L, col, L, .3)
    sweep(arm, .62, RED, True)
    if high is not None: sweep(high, 2.6, AMB, False)
    # the hall: ribs in the mist
    for i in range(16):
        t = pi * i / 15 * 1.3 - .15 * pi; f = R + 15; x, y = f * cos(t), f * sin(t); s.box((x, y, 2), (2.6, 1.6, 26), s.mat("rib", "2b3644", .4, .55, noise=.05), (0, 0, t + pi / 2), .1)
    s.area((0, R + 9, 12), (0, R + 16, 0), 5200, "8fb4dc", 34, 3); s.area((-R - 9, 4, 10), (-R - 15, 6, 0), 1800, "8fb4dc", 3, 16); s.area((R + 9, 4, 10), (R + 15, 6, 0), 1800, "8fb4dc", 3, 16)
    s.cyl((0, 0, -8), 70, .1, s.mat("deep", "10151e", .4, .3, .4), bevel=0); s.fog = ("16202e", R + 16, R + 48, .9)
    s.area((-10, -12, 15), (0, 0, 0), 2300, "eef4ff", 5, 5); s.area((13, 10, 11), (0, 0, 0), 1900, "9cc4f0", 4, 8); s.area((0, 0, 17), (0, 0, 0), 1500, "e6f0ff", 7, 7)
def put(s, n, t, R, pose, sc, z=0, face=None, lives=3, **k): x, y = R * cos(t), R * sin(t); s.player(n, pose, (x, y, z), -90 - 34 * cos(t) if face is None else face, sc, lives=(lives, 3), **k)
def tv4():
    s = Stage(); R = 4.9; s.eye = (0, -15, 10); arm = rad(-33); reactor(s, R, arm, rad(205))
    put(s, "Sam", rad(-33), R, "jump", 1.62, 1.05, -115); put(s, "Priya", rad(-135), R, "ready", 1.62, lives=2); put(s, "Kit", rad(38), R, "brace", 1.62); x, y = R * cos(rad(140)), R * sin(rad(140)); put(s, "Jo", rad(140), R, "ready", 1.62, lives=1)
    s.cam((0, -15.6, 11.0), (0, -.15, .75), 47); s.shoot("jump-4")
def tv16():
    s = Stage(); R = 8.2; s.eye = (0, -20, 15); arm = rad(-56.3); reactor(s, R, arm, rad(35)); Q = random.Random(4)
    for i, n in enumerate(NAMES):
        t = 2 * pi * (i + .5) / 16 - pi / 2; d = (t - arm) % pi; hot = d < .16 or d > pi - .16; put(s, n, t, R, "jump" if hot and n != "Bilal" else "hit" if n == "Bilal" else ("brace", "ready", "stand")[i % 3], 1.42, 1.0 if hot else 0, lives=1 if n == "Bilal" else Q.choice((3, 3, 2, 2, 1)), r=.74)
        if n == "Bilal": s.sparks((R * cos(t), R * sin(t), .9), 40, 1.6, "ffb27a", r=.016)
    s.cam((0, -23.6, 14.0), (0, -1.1, .2), 46.5); s.shoot("jump-16")
def win():
    s = Stage(); R = 4.9; s.eye = (0, -13, 2); reactor(s, R, rad(-90)); s.player("Sam", "champ", (0, -R, 1.05), -80, 1.6, r=.95); s.player("Priya", "fly", (-4.8, -1.6, 2.2), 60, 1.35, tilt=(0, 12), ring=False); s.player("Kit", "hit", (4.8, -1.2, 1.9), -140, 1.35, ring=False); s.sparks((0, -R + .5, .65), 50, 2.2, "ffc27a", r=.016)
    s.spot((0, -13, 8), (0, -R, 1.8), 1100, "fff4e6", 24); s.cam((-1.9, -13.6, 2.3), (.55, 0, 2.5), 30, (0, -R, 2.2), 2.2); s.shoot("jump-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
