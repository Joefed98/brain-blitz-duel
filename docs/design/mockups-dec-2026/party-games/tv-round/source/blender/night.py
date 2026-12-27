"""The end of the night, and each character on their own for the phone."""
from kit import *
def stage(s, W, back=9.):
    """The room between games: dark stone, a warm wall, nothing else to look at."""
    s.world("1c2230", .45); s.box((0, 0, -.2), (W * 3, 40, .4), s.stuff("floor", "1b1f27", "2a303a", .5, .28, .08, coat=.4), bevel=0); w = s.stuff("wall", "343d4b", "434e5e", .4, .7, .12); dk = s.mat("rib", "171b23", .5, .45, noise=.05)
    s.box((0, back + .4, 8), (W * 3, .4, 24), w, bevel=0)
    for i in range(int(W * 1.6)): x = (i - W * .8 + .5) * 1.9; s.box((x, back, 8), (.34, .7, 24), dk, bevel=.04)
    s.area((0, back - 3, .5), (0, back + 2, 9), 1500, "ffc88a", W * 1.4, .8); s.area((-W * .4, -13, 12), (0, 0, 2), 2600, "fff2e2", 7, 6); s.area((W * .5, -11, 8), (0, 0, 2), 1100, "cfe0ff", 5, 7); s.area((0, 6, 14), (0, 0, 3), 2400, "a9c4ea", W, 4)
def column(s, name, x, y, tot, won, k, w, sc, pose, yaw=-90):
    """How tall you stand is your score. The bright top is what the last game gave you."""
    c = COL[name]; h, g = tot * k, won * k; st = s.stuff("pillar", "4a5363", "616c7d", .8, .4, .08, metal=.4); z = h - g
    s.box((x, y, z / 2), (w, w, z), st, bevel=.03); s.box((x, y, z + g / 2), (w, w, g - .03), s.mat("won" + c, c, .3, .32, .5, lit=.32, noise=0), bevel=.03); s.box((x, y, h + .03), (w + .08, w + .08, .07), s.mat("cap", "0b0e14", .3, .3, .5, noise=0), bevel=.02); s.player(name, pose, (x, y, h + .07), yaw, sc, ring=False); s.badge(name, (x, y - w / 2 - .02, max(z - .55, .5)), w * .20, 2.6); s.pts["n_" + name] = (x, y - w / 2, h - g / 2); s.pts["b_" + name] = (x, y - w / 2, 0); s.pts["t_" + name] = (x, y, h + .07 + 2.12 * sc); return h
S4 = [("Sam", 27, 10), ("Jo", 18, 7), ("Priya", 16, 4), ("Kit", 8, 2)]
S16 = [('Rowan', 41, 12), ('Kit', 39, 10), ('Bart', 35, 15), ('Oskar', 35, 2), ('Ali', 34, 6), ('Nkechi', 31, 4), ('Marcus', 30, 11), ('Sam', 27, 9), ('Tamsin', 23, 8), ('Jo', 19, 3), ('Priya', 18, 5), ('Hana', 17, 3), ('Dev', 15, 1), ('Bilal', 12, 7), ('Freya', 11, 1), ('Lu', 9, 2)]
def score4():
    s = Stage(); stage(s, 14); [column(s, n, (i - 1.5) * 3.0, 0, t, w, .125, 1.7, 1.5, ("cheer", "stand", "ready", "stomp")[i]) for i, (n, t, w) in enumerate(S4)]; s.cam((0, -18.6, 3.9), (0, 0, 3.05), 36.5); s.shoot("score-4")
def score16():
    s = Stage(); stage(s, 24); [column(s, n, (i - 7.5) * 1.62, 0, t, w, .125, 1.18, 1.18, ("cheer", "stand", "ready", "stand", "brace")[i % 5] if i else "cheer") for i, (n, t, w) in enumerate(S16)]; s.cam((0, -30, 4.6), (0, 0, 3.35), 40.5); s.shoot("score-16")
def podium():
    s = Stage(); stage(s, 16); br = s.mat("brass", "d9a24a", 1, .22, noise=.05); blk = s.stuff("marble", "0a0b0d", "1d1f22", .9, .12, .02, coat=.8, sharp=.35)
    for x, h, m in ((0, 2.2, br), (-3.5, 1.35, s.steel), (3.5, .85, s.copper)): s.box((x, 0, h / 2), (2.9, 2.6, h), blk, bevel=.05); s.box((x, 0, h + .02), (3.0, 2.7, .12), m, bevel=.03)
    for n, p, x, y, z, w, sc in (("Sam", "champ", 0, 0, 2.3, -84, 1.8), ("Rowan", "stand", -3.5, 0, 1.45, -82, 1.62), ("Kit", "cheer", 3.5, 0, .95, -98, 1.62)): s.player(n, p, (x, y, z), w, sc, ring=False); s.badge(n, (x, -1.34, (z - .1) * .5), .30, 2.6)
    for i, n in enumerate([q for q in NAMES if q not in ("Sam", "Rowan", "Kit")]): sg = -1 if i % 2 else 1; j = i // 2; s.player(n, ("stand", "cheer", "stomp", "ready")[i % 4], (sg * (6.1 + (j % 4) * 1.65 + (.8 if j > 3 else 0)), 1.6 if j < 4 else 3.9, 0 if j < 4 else .8), -90 - sg * 22, 1.35, ring=False)
    s.spot((-4, -13, 11), (0, 0, 3.4), 2600, "fff0d8", 22); s.cam((0, -18.4, 3.6), (0, 0, 2.95), 34); s.shoot("night-podium", check=False)
def faces():
    for w in ("captain", "switch", "relay", "surge", "luna", "veil", "bank"):
        s = Stage(); s.world("0a0c12", .5); s.fig(w, "captain" if w == "captain" else "stand", (0, 0), -72); s.area((-3, -4, 4), (0, 0, 1.4), 420, "fff2e4", 2, 2); s.area((3, 3, 3), (0, 0, 1.4), 600, "9fd0ff", 1.5, 3); s.area((-3, 3, 2.4), (0, 0, 1.4), 420, "ffc98a", 1.5, 3); s.area((0, -4, .4), (0, 0, 1), 60, "bfe0ff", 3, 1); s.cam((0, -5.4, 1.75), (0, 0, 1.62), 138); s.lit = 0; s.shoot("face-" + w, (640, 640), 64, film=True)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
