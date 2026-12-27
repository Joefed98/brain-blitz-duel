"""Decoys: a pale marble hall full of the same Captain. A few of them are people."""
from kit import *
def hall(s, w, d, pillars, lit=()):
    s.sat = 1.06; s.world("bcdcf4", .40); T = 2.6; a = s.stuff("mA", "b0a890", "cfc6ac", .45, .16, .02, coat=.6, sharp=.3, fine=.1); b = s.stuff("mB", "4c8c8c", "7cb4ac", .45, .16, .02, coat=.6, sharp=.3, fine=.1); wall = s.stuff("mW", "a8c4c4", "c4d8d4", .3, .6, .06, fine=.4); col = s.stuff("mC", "0a4a58", "1c7c84", .5, .16, .04, coat=.7, sharp=.2, fine=.2); dk = s.stuff("mD", "14171b", "272b31", .8, .2, .04, coat=.5)
    nx, ny = int(w / T) + 4, int(d / T) + 3
    for i in range(nx):
        for j in range(ny): s.box(((i - (nx - 1) / 2) * T, (j - (ny - 1) / 2) * T, -.1), (T - .02, T - .02, .2), a if (i + j) % 2 else b, bevel=.008)
    for k, (x, y) in enumerate(pillars):  # five black stones, each with a lamp on top
        on = k in lit; s.cyl((x, y, .14), 1.0, .28, dk, n=8, bevel=.04); s.cyl((x, y, 1.5), .48, 2.6, dk, n=8, bevel=.04); s.cyl((x, y, 2.88), .66, .18, s.gold, n=8, bevel=.03); s.ball((x, y, 3.36), .40, s.glow("fff3d8", 7) if on else s.mat("cold", "41464d", .1, .1, 1, noise=0), 3)
        if on: s.point((x, y, 3.4), 160, "ffe9c0", .4)
    Y = d / 2 + 4.5
    for i in range(12): x = (i - 5.5) * w * 1.5 / 11; s.cyl((x, Y, 5), .85, 14, col, n=48); s.cyl((x, Y, .3), 1.15, .6, s.gold, n=48); s.box((x + w * .068, Y + 3.2, 6), (w * .075, .1, 9), s.glow("5cb8f4", 1.5), bevel=0); s.box((x + w * .068, Y + 3.1, 6), (.10, .1, 9), dk, bevel=0)
    s.box((0, Y + 3.4, 5), (w * 3, .3, 26), wall, bevel=0); s.area((-w * .5, d * .9, 14), (0, 0, 0), 6400, "ffdca0", 5, 9); s.area((w * .4, -d * 1.3, 15), (0, 0, 0), 2600, "e4f2ff", 9, 6)
def crowd(s, w, d, n, keep, sc, seed=4):
    """The marchers: one suit, one step, all the same. keep: places to leave clear."""
    R = random.Random(seed); P = []; t = 0
    while len(P) < n and t < 40000:
        t += 1; x, y = R.uniform(-w / 2 + .8, w / 2 - .8), R.uniform(-d / 2 + .8, d / 2 - .9)
        if all(math.hypot(x - a, (y - b)) > r for a, b, r in keep) and all(math.hypot(x - a, (y - b) * 1.05) > 1.62 * sc for a, b in P): P.append((x, y))
    for x, y in P: s.fig("captain", R.choice(["march", "march", "march", "stand"]), (x, y), R.choice([0, 0, 180, 180, -90, -90, -45, -135, 90]), sc)
def shards(s, x, y, n=18, seed=9, q0=.9, q1=1.9, h=1.0):
    R = random.Random(seed)
    for i in range(n): a = R.uniform(0, 2 * pi); q = R.uniform(q0, q1); s.poly([(-.17, -.11), (.13, -.15), (.19, .11), (-.08, .17)], .03, s.mat("shard", "0b0c10", .6, .2, 1, noise=0) if i % 3 else s.gold, (x + q * cos(a), y + q * sin(a) * .7, 1.5 + h * R.uniform(-1.1, 1.5)), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3)), .01)
def unmask(s, name, pose, at, yaw, sc): s.player(name, pose, at, yaw, sc, r=.92); shards(s, *at[:2]); s.spot((at[0] + 1, at[1] - 5, 13), (*at[:2], 1), 2200, "ffffff", 14, .3)
def tv4():
    s = Stage(); w, d = 20, 10.5; P = [(-7.6, 2.9), (7.6, 2.9), (0, 3.7), (-5.8, -2.5), (6.0, -2.6)]; s.eye = (0, -16, 9); hall(s, w, d, P, (0, 4)); crowd(s, w, d, 36, [(x, y, 1.7) for x, y in P] + [(1.2, -1.4, 2.6)], 1.16); unmask(s, "Kit", "flail", (1.2, -1.4), -75, 1.42)
    s.cam((0, -16.2, 9.4), (0, -.2, .9), 37); s.shoot("decoys-4")
def tv16():
    s = Stage(); w, d = 27, 14.5; P = [(-10.6, 4.6), (10.6, 4.6), (0, 5.4), (-7.6, -3.4), (8.0, -3.6)]; s.eye = (0, -22, 14); hall(s, w, d, P, (0, 2, 3)); K = [(-2.6, -2.6), (4.4, 1.4), (-10.6, .2)]; crowd(s, w, d, 70, [(x, y, 1.8) for x, y in P] + [(x, y, 2.5) for x, y in K], 1.18)
    unmask(s, "Priya", "flail", K[0], -70, 1.42); unmask(s, "Dev", "hit", K[1], -120, 1.42); unmask(s, "Lu", "flail", K[2], -60, 1.42); s.cam((0, -22.6, 15.0), (0, -.1, .4), 38); s.shoot("decoys-16")
def win():
    s = Stage(); w, d = 21, 11; P = [(2.3, .4), (8.0, 3.4), (-3.4, 4.2), (-8, -2.7), (7.4, -3.4)]; s.eye = (0, -12, 3); hall(s, w, d, P, range(5)); K = [(2.3, .4, 2.0), (-.9, -1.6, 2.6), (.4, -4, 2.8), (-2.6, -4.4, 2.6)]; crowd(s, w, d, 22, K, 1.16, 8)
    x, y = -.9, -1.7; s.player("Rowan", "champ", (x, y), -64, 1.6, r=.9); shards(s, x, y, 24, 2, 1.2, 2.5, 1.2); s.cam((x - 1.2, -11.6, 2.8), (x + 1.7, 0, 2.0), 29, (x, y, 1.6), 2.4); s.shoot("decoys-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
