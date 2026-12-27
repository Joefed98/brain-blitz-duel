"""Hot Potato: the lights are off. The only light in the room is the thing about to go off, and somebody is holding it."""
from kit import *
HOT = "ff5a1a"
def floor(s, R, cores, size=1.0):
    """One sheet of black glass. The heat goes out through it in rings, and stops where the next one starts."""
    s.world("0a0a12", .35); s.cyl((0, 0, -.35), R + .6, .7, s.mat("obsidian", "06080d", .3, .05, 1, noise=.03, scale=1.2), n=160, bevel=.08); s.cyl((0, 0, -.5), R + .95, .7, s.gold, n=160, bevel=.10); s.cyl((0, 0, -1.0), R + 1.3, .9, s.black, n=160, bevel=.12); s.ring((0, 0, .02), R + .3, .03, s.glow("3aa8ff", 4), 200)
    for k, (x, y) in enumerate(cores):
        for j in range(7):
            r = 1.35 + .62 * j; run = []
            for a in np.linspace(0, 2 * pi, 121):
                q = (x + r * cos(a), y + r * sin(a)); ok = math.hypot(*q) < R + .2 and all(math.hypot(q[0] - u, q[1] - v) > r - .01 for i, (u, v) in enumerate(cores) if i != k)
                if ok: run.append((*q, .012))
                if (not ok or a > 6.28) and run:
                    if len(run) > 2: s.tube(run, .030 * (1 - j / 9), s.glow(HOT, round(13 * (1 - j / 7.5) ** 1.5, 2)))
                    run = []
    for i in range(12):  # tesla posts at the rim, dark until it blows
        a = 2 * pi * i / 12 + .26; x, y = (R + 1.2) * cos(a), (R + 1.2) * sin(a)
        if y < -R * .55: continue
        s.cyl((x, y, .9), .32, 2.6, s.gun, r2=.22, n=24); [s.cyl((x, y, 1.1 + .28 * j), .36, .10, s.copper, n=32) for j in range(4)]; s.ball((x, y, 2.55), .34, s.steel); s.ring((x, y, .1), .46, .03, s.glow("3aa8ff", 5))
    s.cyl((0, 0, -4), 50, .1, s.wet, bevel=0)
    for i in range(16): a = pi * i / 15 * 1.2 - .1 * pi; r = R + 8; s.box((r * cos(a), r * sin(a), 3), (3.2, 1.2, 16), s.black, (0, 0, a + pi / 2), .1); s.box((r * .95 * cos(a), r * .95 * sin(a), 5.5), (.08, .08, 5), s.glow("2a86d8", 3.2), (0, 0, a), 0)
    s.area((12, 12, 11), (0, 0, 1), 1500, "3f8cff", 4, 8).visible_glossy = False; s.area((-14, 10, 9), (0, 0, 1), 1250, "5a6cff", 3, 8).visible_glossy = False; s.area((-4, -14, 14), (0, 0, 0), 420, "a8c4ff", 6, 6)
def core(s, p, k=1., r=.40, n=3):
    """A cracked jewel in a gold cage, running out of patience."""
    p = V(p); s.ball(p, r * .80, s.mat("heart", "ff7a20", 0, .2, 0, lit=5, litcol="ff6a18", noise=0), 1); s.ball(p, r, s.veil("ff7a2a", .7, .5), 2)
    for t in ((0, 0, 0), (pi / 2, 0, 0), (0, pi / 2, 0)): s.ring(p, r * 1.12, .035, s.gold, 40, tilt=t)
    for i in range(5): d = V((RND.gauss(0, 1), RND.gauss(0, 1), RND.gauss(0, 1))).normalized(); s.bolt(p + d * r, p + d * r * RND.uniform(2.0, 3.6), "ffb060", .010, 12, .16, 1, core=False)
    s.point(p, 1500 * k, HOT, .25); s.point(p + V((0, 0, .9)), 350 * k, "ffc890", .2); s.sparks(p, 12, .9, "ffc070")
def at_hands(x, y, yaw, sc, reach=.86, z=1.62): return (x + cos(rad(yaw)) * reach * sc, y + sin(rad(yaw)) * reach * sc, z * sc)
def tv4():
    s = Stage(); x, y = -1.3, -.9; floor(s, 7.2, [(x, y)]); s.player("Dev", "hold", (x, y), -28, 1.42, r=.76); c = at_hands(x, y, -28, 1.42); core(s, c)
    s.player("Sam", "run2", (2.5, .9), 25, 1.42, r=.76); s.player("Jo", "run", (-4.6, 1.4), 150, 1.42, r=.76); s.player("Priya", "brace", (3.1, -3.2), 160, 1.42, r=.76)
    s.mark("fuse", V(c) + V((0, 0, .75))); s.cam((0, -13.4, 6.6), (0, -.3, 1.05), 32); s.shoot("potato-4", exposure=1.15)
def tv16():
    s = Stage(); C = [("Kit", -5.4, -1.9, 20), ("Tamsin", 4.9, -3.0, 150), ("Hana", 1.4, 3.6, -140)]; floor(s, 10.4, [(a, b) for _, a, b, _ in C])
    for i, (n, x, y, w) in enumerate(C): s.player(n, "hold", (x, y), w, 1.22, r=.74); c = at_hands(x, y, w, 1.22); core(s, c, 1.0); s.mark(f"fuse{i}", V(c) + V((0, 0, .7)))
    for n, p, x, y, w in [("Sam", "run", -2.6, -2.6, 10), ("Priya", "run2", -8.0, -3.2, 200), ("Jo", "brace", -5.0, 1.5, -80), ("Nkechi", "flail", -7.6, .8, 150), ("Rowan", "run", 1.9, -4.4, 190), ("Dev", "run2", 7.7, -1.4, 20), ("Bilal", "leap", 5.6, .0, 70), ("Freya", "run", 7.4, -5.0, -20), ("Lu", "run", -1.0, 4.6, 160), ("Oskar", "ready", -.2, .7, -80), ("Ali", "run2", 3.9, 4.6, 15), ("Marcus", "brace", 1.1, 6.8, -90), ("Bart", "run", -4.0, 5.2, 120)]: s.player(n, p, (x, y), w, 1.22, r=.74)
    s.cam((0, -18.8, 12.6), (0, -.6, .2), 33); s.shoot("potato-16", exposure=1.15)
def win():
    s = Stage(); floor(s, 6.0, [(2.6, .6)]); s.player("Priya", "champ", (-1.7, -1.6), -66, 1.4, r=.8); s.player("Dev", "hit", (3.3, .5, .55), 200, 1.2, ring=False); c = (2.3, .4, 1.9)
    s.ball(c, .42, s.glow("fff0d0", 22)); s.ball(c, 1.5, s.veil("ff7a2a", .30, .35), 4); s.ball(c, 2.4, s.veil("ff5a1a", .10, .25), 4); s.sparks(c, 130, 3.6, "ffc070", 40); [s.bolt(c, V(c) + V((RND.gauss(0, 1), RND.gauss(0, 1), RND.gauss(.3, .7))).normalized() * RND.uniform(2, 4), "ffa860", .022, 14, .13, 3) for _ in range(10)]
    s.point(c, 5200, HOT, .5); s.ring((c[0], c[1], .06), 3.0, .05, s.glow(HOT, 18)); s.player("Jo", "flail", (5.4, 2.6), 30, 1.15); s.spot((-6, -9, 7), (-1.7, -1.6, 1.6), 900, "dfe8ff", 24)
    s.cam((-2.6, -9.6, 2.2), (.75, -.6, 1.7), 28, (-1.7, -1.6, 1.8), 2.0); s.shoot("potato-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
