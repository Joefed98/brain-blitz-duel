"""Going Up: a brass and marble tower, four lifts and a secret. The emptiest one climbs highest."""
from kit import *
def tower(s, W, gap, heights, folk, best=None, D=3.2, deck=8, F=1.55):
    """heights: how high each lift is. folk: for each strip of wall, (name, floors reached). A column of windows in your colour is how high you have got."""
    s.sat = 1.08; s.world("e8c890", .30); n = len(heights); X = [(i - (n - 1) / 2) * (W + gap) for i in range(n)]; ivory = s.stuff("ivory", "c4a878", "e2cc9c", .7, .55, .10, fine=.6, coat=.2); br = s.mat("brass", "f0a83c", 1, .32, 0, noise=.05); blk = s.stuff("marble", "023038", "085c66", .9, .35, .02, sharp=.35, coat=.4); z0, z1 = -5, 19
    s.box((0, D / 2 + 1.0, 7), (n * (W + gap) + gap + 30, 1.0, 26), ivory, bevel=0)
    for i, x in enumerate(X):
        h = heights[i]; on = best == i
        s.box((x, D / 2 + .42, 7), (W + .25, .30, 26), blk, bevel=0); s.box((x, D / 2 + .25, 7), (W * .30, .04, 26), s.stuff("shaft", "04505c", "0c848c", .6, .3, .05), bevel=0)
        for sx in (-1, 1): s.box((x + sx * (W / 2 + .10), D / 2 + .10, 7), (.20, .9, 26), br, bevel=.03); s.tube([(x + sx * W * .30, D / 2 - .1, h + 3), (x + sx * W * .30, D / 2 - .1, z1)], .035, s.steel)
        for k in range(-3, 13): s.box((x, D / 2 + .22, k * F), (W, .06, .035), br, bevel=0)
        # the lift: an open brass cage, its lamp in the roof
        s.box((x, 0, h - .22), (W - .1, D, .44), blk, bevel=.04); s.box((x, -D / 2 - .02, h - .22), (W - .1, .06, .50), br, bevel=.02); s.box((x, 0, h + .012), (W - .4, D - .3, .02), s.stuff("liftf", "6b6250", "857a64", 2, .4, .05), bevel=0)
        T = h + 3.75; s.box((x, 0, T), (W - .1, D, .22), br, bevel=.04); [s.box((x, 0, T + .16 + .16 * j), (W * (.72 - .22 * j), D * .7, .16), br, bevel=.03) for j in range(3)]; s.box((x, -.1, T - .13), (W - .9, D - .9, .04), s.glow("ffe6b8", 6), bevel=0); s.area((x, -.1, T - .18), (x, -.1, h), 190, "ffe9c4", W - .9, D - .9); s.area((x, -D * 1.6, T + .4), (x, 0, h + 1), 260, "fff0d8", W, 1)
        for sx in (-1, 1):
            for y in (-D / 2 + .08, D / 2 - .1): s.box((x + sx * (W / 2 - .12), y, h + 1.65), (.13, .13, 3.3), br, bevel=.02)
        for u in np.linspace(-W / 2 + .3, W / 2 - .3, int(W * 2.4)): s.tube([(x + u, D / 2 - .15, h), (x + u, D / 2 - .15, T)], .014, br)
        if on: s.box((x, -D / 2 - .07, h - .22), (W - .3, .03, .30), s.glow("ffdf9a", 5), bevel=0); s.point((x, -D, h - 1.2), 240, "ffcf80", .5)
    # the walls between: one column of windows each, lit as far up as you have climbed
    P = [X[0] - (W + gap) / 2] + [x + (W + gap) / 2 for x in X]; off = s.mat("dark window", "06262c", .2, .15, .6, noise=0)
    for x, L in zip(P, folk):
        for j, (nme, up) in enumerate(L):
            u = x + (j - (len(L) - 1) / 2) * .60
            for k in range(deck):
                z = k * F * .92 - .1; s.box((u, D / 2 + .44, z), (.50, .12, 1.18), br, bevel=.02); s.box((u, D / 2 + .37, z), (.38, .06, 1.06), s.glow(COL[nme], 1.1 if k < up - 1 else 2.0) if k < up else off, bevel=0)
            s.badge(nme, (u, D / 2 + .28, (up - 1) * F * .92 - .1), .23, 1, s.mat("ink", "050608", 0, .5, noise=0))
    s.box((0, D / 2 + .3, deck * F * .92 - .30), (n * (W + gap) + gap + 30, .5, .22), br, bevel=.03)
    s.area((-12, -18, 15), (0, 0, 4), 4600, "ffeccb", 8, 8); s.area((14, -16, 8), (0, 0, 3), 2600, "dfe8f4", 5, 8)
    return X
def pack(s, x, h, names, W, sc, poses, D=2.5):
    n = len(names); per = 1 if n == 1 else 2 if n < 5 else 4; rows = math.ceil(n / per)
    for i, nme in enumerate(names):
        r = i // per; k = min(per, n - r * per); c = i % per; u = (c - (k - 1) / 2) * (W - 1.0) / max(1, per - .35); y = -D * .34 + r * D * .72 / max(1, rows - 1 or 1); s.player(nme, poses[i % len(poses)], (x + u + (.30 if r % 2 and n == 4 else 0), y, h + (.86 if r else 0)), -90 - u * 6, sc, ring=False)
        if r: s.box((x + u + (.30 if n == 4 else 0), y, h + .43), (1.05, .8, .86), s.mats["marble"], bevel=.03)
    for i, nme in enumerate(names): s.badge(nme, (x + (i - (n - 1) / 2) * .56, -1.72, h - .22), .19)
def tv4():
    s = Stage(); W = 3.7; H = [1.1, 4.3, .3, 2.5]; X = tower(s, W, 1.7, H, [[("Sam", 3)], [("Priya", 4)], [], [("Jo", 6)], [("Kit", 5)]], best=1)
    pack(s, X[0], H[0], ["Priya", "Sam"], W, 1.40, ["flail", "stomp"]); pack(s, X[1], H[1], ["Jo"], W, 1.44, ["cheer"]); pack(s, X[3], H[3], ["Kit"], W, 1.44, ["hold"])
    s.cam((0, -21, 5.2), (0, 0, 3.7), 33); s.shoot("up-4")
def tv16():
    s = Stage(); W = 4.7; H = [2.0, -.2, 5.3, 1.5]; G = [["Sam", "Priya", "Jo"], ["Kit", "Nkechi", "Rowan"], ["Dev", "Hana", "Bilal", "Freya"], ["Lu", "Oskar", "Ali"], ["Tamsin", "Marcus", "Bart"]]; K = [3, 2, 5, 4, 1, 3, 2, 6, 3, 5, 7, 2, 4, 3, 1, 4]; it = iter(K)
    X = tower(s, W, 2.1, H, [[(n, next(it)) for n in g] for g in G], best=2)
    pack(s, X[0], H[0], ["Sam", "Hana", "Ali", "Rowan"], W, 1.34, ["stand", "ready", "point"]); pack(s, X[1], H[1], ["Dev", "Priya", "Freya", "Kit", "Bart", "Nkechi", "Bilal"], W, 1.24, ["flail", "stomp", "brace", "hold"]); pack(s, X[2], H[2], ["Lu"], W, 1.44, ["cheer"]); pack(s, X[3], H[3], ["Jo", "Tamsin", "Marcus", "Oskar"], W, 1.34, ["ready", "stand", "brace"])
    s.cam((0, -29, 6.4), (0, 0, 4.0), 35.2); s.shoot("up-16")
def win():
    s = Stage(); W = 4.2; H = [-3, 7.2, 1.6, .4]; X = tower(s, W, 1.8, H, [[("Sam", 3)], [("Jo", 8)], [], [("Priya", 5)], [("Kit", 5)]], best=1); s.player("Jo", "champ", (X[1], -.5, H[1]), -74, 1.5, ring=False); s.badge("Jo", (X[1], -1.72, H[1] - .22), .24); pack(s, X[2], H[2], ["Kit", "Priya", "Sam"], W, 1.36, ["flail", "stomp", "brace"])
    s.cam((X[1] - .6, -13.4, 6.2), (X[1] + 2.4, 0, 7.2), 30, (X[1], -.5, 8.5), 2.4); s.shoot("up-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
