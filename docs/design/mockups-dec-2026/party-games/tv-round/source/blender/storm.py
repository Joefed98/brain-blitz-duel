"""Join the Storm: get off the red. If it gets you, you are the storm."""
from kit import *
RED = "ff2a24"
def roof(s, w, d, lanes=(), marks=(), hits=(), cells=()):
    s.world("0c1230", .6); 
    for i in range(int(w / 2.2)):
        for j in range(int(d / 2.2)): s.box((-w / 2 + 1.1 + i * 2.2, -d / 2 + 1.1 + j * 2.2, -.1), (2.15, 2.15, .2), s.wet, bevel=.03)
    for x, y, a, b in ((0, -d / 2 - .35, w + 1.4, .7), (0, d / 2 + .35, w + 1.4, .7), (-w / 2 - .35, 0, .7, d), (w / 2 + .35, 0, .7, d)): s.box((x, y, .12), (a, b, .62), s.gun, bevel=.08); s.box((x, y, .45), (a - .3, .06, .04) if a > b else (.06, b, .04), s.glow("5a7cff", 11), bevel=0)
    s.box((0, 0, -6), (w + 1, d + 1, 11.4), s.black, bevel=.1)
    for x, y, r in marks: s.cyl((x, y, .012), r, .012, s.veil(RED, .16, .9), bevel=0); s.ring((x, y, .03), r, .05, s.glow(RED, 18)); s.ring((x, y, .03), r * .62, .025, s.glow(RED, 12)); s.point((x, y, .7), 60, RED, .3); [s.box((x + r * 1.0 * cos(a), y + r * sin(a), .03), (.5, .05, .03), s.glow(RED, 18), (0, 0, a), 0) for a in (0, pi / 2, pi, 3 * pi / 2)]
    for x, k in lanes:
        s.box((x, 0, .012), (k, d - .1, .012), s.veil(RED, .13, .9), bevel=0); [s.box((x + u * k / 2, 0, .03), (.06, d - .1, .03), s.glow(RED, 18), bevel=0) for u in (-1, 1)]; s.area((x, 0, 1.2), (x, 0, 0), 110, RED, k, d)
        for j in range(int(d / .9)): y = -d / 2 + .5 + j * .9; s.poly([(-k * .34, -.18), (0, .18), (k * .34, -.18), (k * .34, .04), (0, .40), (-k * .34, .04)], .01, s.glow(RED, 5), (x, y, .032), bevel=0)
    for x, y, c in hits:
        s.bolt((x + RND.uniform(-2, 2), y + 1.0, 13), (x, y, .05), c, .07, 18, .055, 4); s.ring((x, y, .05), 1.0, .05, s.glow(c, 22)); s.ring((x, y, .04), 1.7, .025, s.glow(c, 10)); s.sparks((x, y, .15), 60, 2.0, "d8e4ff", 30, .9); s.point((x, y, 1.6), 700, c, .4)
    for x, y in cells: s.gem((x, y, .75), .30, s.jewel("ffb020", 2.4), rot=(.2, .1, 0)); s.ring((x, y, .03), .42, .025, s.glow("ffc24a", 10)); s.point((x, y, .8), 40, "ffc24a", .1)
    # the city, and the weather
    R = random.Random(3)
    for i in range(46):
        x, y = R.uniform(-48, 48), R.uniform(d / 2 + 9, d / 2 + 38); h = R.uniform(6, 26) - 6; ww = R.uniform(3, 6); s.box((x, y, h / 2 - 9), (ww, ww, h + 18), s.black, bevel=.05)
        for _ in range(12): s.box((x + R.uniform(-.4, .4) * ww, y - ww / 2 - .02, h - R.uniform(.6, 11)), (R.choice((.18, .5, .9)), .02, .14), s.glow(R.choice(("ffca80", "ffca80", "7fb4ff")), 2.6), bevel=0)
    for i in range(300): x, y, z = R.uniform(-w * .7, w * .7), R.uniform(-d, d * .9), R.uniform(0, 11); s.tube([(x, y, z), (x + .07, y, z - R.uniform(.35, .8))], .0055, s.glow("8fa8e0", 1.1))
    for x in (-w * .75, w * .2, w * .82): s.bolt((x, d / 2 + 30, 26), (x + R.uniform(-5, 5), d / 2 + 30, -2), "93a8ff", .16, 14, .09, 6, seed=x)
    s.area((-13, -13, 14), (0, 0, 0), 1100, "dfe6ff", 5, 5); s.area((13, 10, 10), (0, 0, 1), 2000, "6a7cff", 3, 9).visible_glossy = False; s.area((-14, 9, 8), (0, 0, 1), 900, "ffb87a", 3, 7).visible_glossy = False
def disc(s, n, x, y, z, tx, ty, sc, pose="aim"):
    """Struck: up on a disc, with one strike to spend."""
    c = COL[n]; w = math.degrees(math.atan2(ty - y, tx - x)); s.cyl((x, y, z - .10), 1.15 * sc, .20, s.gun, r2=1.0 * sc, bevel=.05); s.cyl((x, y, z - .32), .7 * sc, .3, s.black, r2=.95 * sc); s.ring((x, y, z - .08), 1.14 * sc, .05, s.glow(c, 16)); s.cone((x, y, z - .4), (x, y, z - 2.4), .5 * sc, .9 * sc, s.beam(c, .8, 1.2)); s.player(n, pose, (x, y, z), w, sc, ring=False)
    a, b = V((x, y, z - .3)), V((tx, ty, .06)); L = (b - a).length; [s.tube([tuple(a.lerp(b, t)), tuple(a.lerp(b, t + .022))], .035, s.glow(c, 18)) for t in np.arange(.10, .96, .05)]
    s.ring((tx, ty, .05), .85, .05, s.glow(c, 18)); s.ring((tx, ty, .05), .30, .04, s.glow(c, 18)); [s.box((tx + .85 * cos(q), ty + .85 * sin(q), .05), (.4, .05, .03), s.glow(c, 18), (0, 0, q), 0) for q in np.arange(4) * pi / 2]
def tv4():
    s = Stage(); roof(s, 15.4, 8.8, [(2.6, 1.9)], [(-3.6, -1.8, 1.35)], [(5.7, 3.0, "8fa4ff")], [(.2, -2.9), (-.6, 2.4), (5.6, -2.5)]); disc(s, "Rowan", -3.9, 4.0, 3.2, -.9, -.9, 1.35)
    s.player("Sam", "run", (-5.7, -1.0), 175, 1.42, r=.8); s.player("Priya", "leap", (.9, .9), 200, 1.42, r=.8); s.player("Kit", "run2", (5.0, -1.9), -30, 1.42, r=.8); s.cam((0, -14.9, 7.6), (0, 0, 1.85), 32); s.shoot("storm-4")
def tv16():
    s = Stage(); roof(s, 22, 11, [(-1.0, 2.0)], [(-7.2, -2.4, 1.4), (6.4, -3.4, 1.4)], [(9.0, 2.6, "8fa4ff"), (-5.0, 3.4, "8fa4ff")], [(-9.6, .4), (2.4, -4.4), (3.6, 3.6), (-3.4, -4.4)])
    disc(s, "Rowan", -8.6, 6.6, 4.4, -4.2, -1.2, 1.1); disc(s, "Bilal", -2.4, 7.2, 4.8, 2.4, -.6, 1.1); disc(s, "Tamsin", 4.0, 7.0, 4.6, 5.2, 1.6, 1.1); disc(s, "Lu", 10.0, 6.4, 4.2, 8.4, -.4, 1.1, "point")
    for n, p, x, y, w in [("Sam", "run", -9.6, -2.8, 180), ("Priya", "leap", .9, -2.4, 0), ("Jo", "run2", -5.6, -4.2, -30), ("Kit", "run", 8.4, -4.4, -10), ("Nkechi", "run2", -2.8, 1.6, 170), ("Dev", "run", 1.2, 2.2, 10), ("Hana", "leap", 4.6, -1.6, 160), ("Freya", "brace", -9.4, 2.6, -60), ("Oskar", "run", 7.0, 1.0, 0), ("Ali", "run2", -4.4, -1.8, 200), ("Marcus", "flail", 6.2, 4.0, -90), ("Bart", "run", 3.8, -4.0, 200)]: s.player(n, p, (x, y), w, 1.24, r=.70)
    s.cam((0, -20.6, 12.8), (0, .55, 1.2), 33); s.shoot("storm-16")
def win():
    s = Stage(); roof(s, 15.4, 8.8, [], [(3.4, .2, 1.4)], [(3.4, .2, "ff8a7a")], [(-4.6, .6)]); s.player("Sam", "champ", (-1.1, -1.9), -62, 1.5, r=.75); disc(s, "Rowan", -4.4, 4.6, 3.3, -4.6, 1.6, 1.3); disc(s, "Kit", 6.2, 4.8, 3.6, 5.8, 1.9, 1.3); disc(s, "Priya", 1.3, 5.0, 4.0, 3.4, .2, 1.3, "point")
    s.cam((-3.0, -10.6, 2.3), (.9, 0, 2.55), 27, (-1.1, -1.9, 1.8), 2.4); s.shoot("storm-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
