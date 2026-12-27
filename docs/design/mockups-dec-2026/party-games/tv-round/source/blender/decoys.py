"""Decoys: a hall full of the same Captain. A few of them are people."""
from kit import *
HOT = "ff3090"
def hall(s, w, d, pillars, lit=()):
    s.world("140812", .5); T = 1.8; a = s.mat("tileA", "07080c", .4, .10, 1, noise=.05, scale=1.4); b = s.mat("tileB", "4a4650", .5, .13, 1, noise=.06, scale=1.4)
    nx, ny = int(w / T), int(d / T)
    for i in range(nx):
        for j in range(ny): s.box(((i - (nx - 1) / 2) * T, (j - (ny - 1) / 2) * T, -.1), (T - .03, T - .03, .2), a if (i + j) % 2 else b, bevel=.02)
    s.box((0, 0, -.5), (nx * T + 1.6, ny * T + 1.6, .7), s.gun, bevel=.1); s.box((0, -ny * T / 2 - .5, -.12), (nx * T + 1.4, .06, .05), s.glow(HOT, 10), bevel=0)
    for k, (x, y) in enumerate(pillars):
        on = k in lit; s.cyl((x, y, .12), .95, .26, s.gun, n=8, bevel=.05); s.cyl((x, y, .30), .74, .16, s.gold, n=8, bevel=.03); s.cyl((x, y, 1.75), .34, 2.8, s.jewel(HOT, .30 if on else .08), n=8, bevel=.04); [s.ring((x, y, z), .40, .05, s.gold, 32) for z in (.55, 1.7, 2.8)]; s.cyl((x, y, 3.25), .62, .30, s.gold, r2=.40, n=8, bevel=.04)
        s.gem((x, y, 3.95), .50, s.jewel(HOT, 1.6 if on else .25)); s.ring((x, y, .03), 1.35, .045, s.glow(HOT, 12 if on else 3)); s.point((x, y, 1.5), 300 if on else 60, HOT, .4)
        if on: s.ring((x, y, .03), 1.6, .025, s.glow("fff0f8", 14)); s.cone((x, y, 3.9), (x, y, 14), .2, .7, s.beam(HOT, .35, 1.5))
    # columns and tall windows behind
    Y = d / 2 + 5
    for i in range(13): x = -w * .85 + i * w * 1.7 / 12; s.cyl((x, Y, 5), .75, 16, s.black, n=16); s.box((x, Y - .78, 5), (.05, .03, 13), s.glow("ffb8d8" if i % 2 else HOT, 3), bevel=0); s.box((x + w * .07, Y + 3, 5), (1.7, .05, 11), s.glow("5a1a3c", 1.1), bevel=0); s.box((x + w * .07, Y + 2.9, 5), (.08, .05, 11), s.black, bevel=0)
    s.box((0, Y + 4, 5), (w * 3, .3, 26), s.black); s.cyl((0, 0, -4), 70, .1, s.wet, bevel=0)
    s.area((-w * .5, -d * .9, 13), (0, 0, 0), 1500, "fff0f4", 5, 5); s.area((w * .6, d * .7, 9), (0, 0, 1), 900, "ff9ac8", 3, 9); s.area((-w * .6, d * .7, 9), (0, 0, 1), 1300, "ffcf8a", 3, 9)
def crowd(s, w, d, n, keep, sc, seed=4):
    """The marchers: one suit, one step, all the same. keep: places to leave clear."""
    R = random.Random(seed); P = []; t = 0
    while len(P) < n and t < 40000:
        t += 1; x, y = R.uniform(-w / 2 + .8, w / 2 - .8), R.uniform(-d / 2 + .8, d / 2 - .9)
        if all(math.hypot(x - a, (y - b)) > r for a, b, r in keep) and all(math.hypot(x - a, (y - b) * 1.15) > 1.55 * sc for a, b in P): P.append((x, y))
    for x, y in P: s.fig("captain", R.choice(["march", "march", "march", "stand"]), (x, y), R.choice([0, 0, 180, 180, -90, -90, -45, -135, 90]), sc)
    return P
def unmask(s, name, pose, at, yaw, sc):
    c = COL[name]; x, y = at; s.player(name, pose, (x, y, .5), yaw, sc, r=.85); s.bolt((x + 1.2, y + 1.4, 12), (x, y + .5, 1.9 * sc), c, .045, 12, .05, 3); s.ring((x, y, .04), 1.25, .03, s.glow(c, 8)); s.sparks((x, y + .5, 1.4), 26, 2.0, c, 24); s.point((x - .6, y - 1.6, 2.4), 260, c, .3)
    R = random.Random(9)
    for i in range(16): a = R.uniform(0, 2 * pi); q = R.uniform(.8, 1.7); s.poly([(-.16, -.10), (.12, -.14), (.18, .10), (-.08, .16)], .03, s.black if i % 3 else s.gold, (x + q * cos(a), y + q * sin(a) * .7, 1.4 + R.uniform(-.9, 1.4)), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3)), .01)
def tv4():
    s = Stage(); w, d = 21, 11; P = [(-8.0, 2.9), (8.0, 2.9), (0, 3.6), (-6.4, -2.7), (6.4, -2.7)]; hall(s, w, d, P, (0, 4)); crowd(s, w, d, 38, [(x, y, 1.6) for x, y in P] + [(1.4, -1.6, 2.1), (1.4, -4.2, 1.5)], 1.12); unmask(s, "Kit", "flail", (1.4, -1.5), -70, 1.2)
    s.cam((0, -15.6, 8.2), (0, -.2, 1.25), 33); s.shoot("decoys-4")
def tv16():
    s = Stage(); w, d = 30, 16; P = [(-11.6, 4.6), (11.6, 4.6), (0, 5.4), (-8.6, -3.6), (8.6, -3.6)]; hall(s, w, d, P, (0, 2, 3)); K = [(-3.4, -2.8), (5.0, 1.0), (-12.6, -.4)]; crowd(s, w, d, 88, [(x, y, 1.7) for x, y in P] + [(x, y - .3, 2.0) for x, y in K], 1.12)
    unmask(s, "Priya", "flail", K[0], -60, 1.2); unmask(s, "Dev", "hit", K[1], 200, 1.2); unmask(s, "Lu", "flail", K[2], -40, 1.2); s.cam((0, -24.6, 14.4), (0, .1, .5), 33); s.shoot("decoys-16")
def win():
    s = Stage(); w, d = 21, 11; P = [(1.9, .2), (8.0, 3.4), (-3.4, 4.2), (-8, -2.7), (7.4, -3.4)]; hall(s, w, d, P, range(5)); R = random.Random(2); K = [(1.9, .2, 2.0), (-.9, -1.6, 2.2), (.4, -4, 2.6), (-2.6, -4.4, 2.4)]; crowd(s, w, d, 24, K, 1.12, 8)
    x, y = -.7, -1.6; s.player("Rowan", "champ", (x, y), -64, 1.42, r=.8); s.ring((x, y, .04), 1.55, .03, s.glow("b46bff", 8)); s.point((x - 1.6, y - 1, 1.6), 260, "b46bff", .4); s.sparks((x, y, 1.8), 50, 2.3, "d9a8ff", 30)
    for i in range(20): a = R.uniform(0, 2 * pi); q = R.uniform(1.1, 2.3); s.poly([(-.18, -.12), (.14, -.16), (.20, .12), (-.09, .18)], .03, s.black if i % 3 else s.gold, (x + q * cos(a), y + q * sin(a) * .6, 1.6 + R.uniform(-1.2, 1.7)), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3)), .01)
    s.cam((x - 1.4, -10.6, 2.6), (x + 1.6, 0, 1.95), 28, (x, y, 1.6), 1.8); s.shoot("decoys-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
