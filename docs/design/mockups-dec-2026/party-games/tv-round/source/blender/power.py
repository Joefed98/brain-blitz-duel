"""Power Grab: carry cells on your helmet to a dock. Tall stacks pay, and tall stacks fall."""
from kit import *
C = "35e0ff"
def cell(s, at, r=.34, rot=(0, 0, 0), k=16):
    x, y, z = at; M = Euler(rot).to_matrix(); p = lambda a: tuple(V(at) + M @ V(a)); s.cyl(p((0, 0, 0)), r, .30, s.black, rot=rot, n=24, bevel=.02); s.cyl(p((0, 0, 0)), r * 1.03, .11, s.glow(C, k), rot=rot, n=24, bevel=0); [s.cyl(p((0, 0, z)), r * 1.06, .06, s.steel, rot=rot, n=24, bevel=.012) for z in (-.12, .12)]; s.cyl(p((0, 0, .165)), r * .42, .05, s.gold, rot=rot, n=16, bevel=.01)
def stack(s, x, y, z, n, sc=1., lean=0.):
    for i in range(n): cell(s, (x + lean * i * i * .012, y, z + i * .345 * sc), .34 * sc, (0, lean * .04 * i, 0))
    if n: s.point((x, y, z + n * .2), 26 * n, C, .3)
def hall(s, w, d, docks):
    s.world("06202a", .4); fl = s.mat("pf", "141a22", .8, .20, .8, noise=.05, scale=1.4)
    for i in range(int(w / 1.6)):
        for j in range(int(d / 1.6)): x, y = -w / 2 + .8 + i * 1.6, -d / 2 + .8 + j * 1.6; s.box((x, y, -.1), (1.56, 1.56, .2), fl if (i + j) % 5 else s.gun, bevel=.025)
    for y in (-d / 2 - .3, d / 2 + .3): s.box((0, y, .02), (w + 1.2, .5, .5), s.gun, bevel=.08); s.box((0, y - .26 if y < 0 else y - .26, .12), (w, .03, .06), s.glow(C, 9), bevel=0)
    for x in (-w / 2 - .3, w / 2 + .3): s.box((x, 0, .02), (.5, d + 1, .5), s.gun, bevel=.08); s.box((x, 0, .29), (.06, d, .03), s.glow(C, 9), bevel=0)
    # the line the cells come out on
    s.box((0, 0, .02), (1.7, d, .10), s.black, bevel=.03); [s.box((sx * .92, 0, .10), (.14, d, .22), s.copper, bevel=.04) for sx in (-1, 1)]
    for j in range(int(d / .5)): s.cyl((0, -d / 2 + .25 + j * .5, .08), .09, 1.6, s.steel, rot=(0, pi / 2, 0), n=16, bevel=0)
    for j in range(int(d / 1.7)): cell(s, (0, -d / 2 + .9 + j * 1.7, .36))
    # coils and transformers along the back
    y0 = d / 2 + 3.2
    for i, x in enumerate(np.linspace(-w * .62, w * .62, 7)):
        if i % 2 == 0:
            s.cyl((x, y0, 1.8), 1.15, 4.6, s.black, n=48); [s.cyl((x, y0, z), 1.34, .15, s.copper, n=48, bevel=.05) for z in np.arange(-.2, 3.8, .24)]; s.ball((x, y0, 4.7), .85, s.steel); s.ring((x, y0, 4.05), 1.2, .06, s.glow(C, 11))
        else: s.box((x, y0 + .6, 1.6), (2.6, 1.6, 4.4), s.gun, bevel=.12); [s.box((x + u, y0 - .24, 1.6), (.12, .10, 3.4), s.steel, bevel=.02) for u in np.linspace(-1, 1, 7)]; s.box((x, y0 - .32, 3.55), (1.6, .03, .16), s.glow("ffb84a", 9), bevel=0)
    X = np.linspace(-w * .62, w * .62, 7); s.bolt((X[0] + .8, y0, 4.9), (X[2] - .8, y0, 4.9), "7fe6ff", .06, 30, .07, 4, seed=3); s.bolt((X[4] + .8, y0, 4.9), (X[6] - .8, y0, 4.9), "7fe6ff", .06, 30, .07, 4, seed=8); s.greeble(-w, w, y0 + 3, -1, 13, 70, 1.6, (C, "ffb84a"), 4); s.box((0, 0, -1.2), (w + 1.6, d + 1.6, 1.8), s.black, bevel=.1); s.cyl((0, 0, -5), 60, .1, s.wet, bevel=0)
    for x, y in docks:
        s.cyl((x, y, .05), 1.7, .16, s.gold, bevel=.05); s.cyl((x, y, .13), 1.5, .06, s.black, bevel=.02); [s.ring((x, y, .17), r, .035, s.glow("ffc24a", 15)) for r in (1.32, .92, .5)]; s.cone((x, y, .1), (x, y, 4.6), 1.5, 1.7, s.beam("ffb53a", .22, 1.3)); s.point((x, y, 1.6), 260, "ffc24a", .5)
        for a in (.8, 2.35, 3.9, 5.5): s.box((x + 1.72 * cos(a), y + 1.72 * sin(a), .4), (.22, .22, .8), s.gun, (0, 0, a), .04); s.box((x + 1.72 * cos(a), y + 1.72 * sin(a), .83), (.14, .14, .05), s.glow("ffc24a", 18), (0, 0, a), 0)
    s.area((-13, -14, 13), (0, 0, 0), 1500, "ffffff", 5, 5); s.area((13, 9, 9), (0, 0, 0), 1500, C, 3, 8); s.area((-13, 9, 8), (0, 0, 0), 1500, "ff9a52", 3, 8)
def carry(s, n, pose, x, y, w, k, sc, lean=0., r=.8): s.player(n, pose, (x, y), w, sc, r=r, top=2.25 + k * .345); dx, dy = {"run": (.42, 0), "run2": (.42, 0), "leap": (.4, 0)}.get(pose, (.08, 0)); stack(s, x + dx * cos(rad(w)) * sc, y + dx * sin(rad(w)) * sc, 2.17 * sc, k, sc, lean)
def spill(s, p, n, r=1.6):
    for i in range(n): a = 2 * pi * i / n + .4; q = r * RND.uniform(.4, 1.1); cell(s, (p[0] + q * cos(a), p[1] + q * sin(a) * .8, p[2] + RND.uniform(-.9, 1.0)), .34, (RND.uniform(0, 3), RND.uniform(0, 3), 0))
    s.sparks(p, 40, 1.5, "bff4ff"); s.point(p, 260, C, .3)
def tv4():
    s = Stage(); hall(s, 15.2, 8.4, [(-5.6, 2.0), (5.6, -2.0)]); carry(s, "Jo", "march", -3.4, 2.7, 190, 6, 1.42, 1.2); carry(s, "Priya", "run", 2.7, .9, -28, 3, 1.42, -1); s.player("Dev", "shove", (-3.9, -2.3), 8, 1.42, r=.8); s.player("Rowan", "hit", (-1.35, -2.1, .3), -170, 1.42, r=.8); spill(s, (-.9, -2.2, 2.0), 4)
    s.cam((0, -14.8, 8.0), (0, -.2, 1.25), 33); s.shoot("power-4")
def tv16():
    s = Stage(); hall(s, 22.4, 11.2, [(-8.6, 3.0), (8.6, -3.0)])
    for n, p, x, y, w, k in [("Sam", "march", 6.2, -2.8, 0, 7), ("Priya", "run", -5.6, 2.6, 170, 4), ("Jo", "run2", -2.6, 4.4, 200, 2), ("Kit", "march", 3.8, 2.4, -60, 5), ("Hana", "run", -8.4, -.6, 80, 3), ("Freya", "march", -3.0, -.6, 160, 5), ("Ali", "run2", 5.6, 4.6, -90, 1), ("Bart", "run", 1.9, -4.2, 60, 0), ("Nkechi", "run", 8.8, .9, -100, 2), ("Oskar", "ready", 9.9, 3.6, -120, 0), ("Tamsin", "march", -9.6, 4.6, -60, 0), ("Marcus", "run", -1.8, 2.2, 0, 0)]: carry(s, n, p, x, y, w, k, 1.24, RND.uniform(-1, 1), .72)
    for n, p, x, y, w in [("Rowan", "shove", -7.4, -3.7, 10), ("Dev", "hit", -5.4, -3.6, -170), ("Bilal", "shove", 3.4, -.9, 5), ("Lu", "fly", 5.6, -.5, -170)]: s.player(n, p, (x, y, .25 if p in ("hit", "fly") else 0), w, 1.12, r=.76)
    spill(s, (-5.2, -3.6, 1.9), 5); spill(s, (5.4, -.5, 1.9), 4); s.cam((0, -20.4, 13.6), (0, -.45, .7), 34); s.shoot("power-16")
def win():
    s = Stage(); hall(s, 15.2, 8.4, [(0, -1.2)]); s.player("Jo", "champ", (-.1, -1.5, .16), -80, 1.5, floor=.18, r=.7, ring=True, tag=True)
    for i in range(9): a = i * .72; cell(s, (2.1 * cos(a), -.9 + 1.6 * sin(a), 1.0 + i * .52), .34, (.5 * sin(a), .5 * cos(a), 0), 20)
    s.bolt((0, -1.2, 2.9), (0, 3, 7.8), "7fe6ff", .06, 34, .09, 4, seed=2); s.player("Priya", "stomp", (4.0, .6), -150, 1.2); s.player("Dev", "squash", (-4.2, .4), -30, 1.2); s.sparks((0, -.6, .6), 40, 2.4, "ffd27a")
    s.cam((-1.4, -10.6, 1.9), (.35, 0, 2.35), 27, (0, -1.3, 2), 2.0); s.shoot("power-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
