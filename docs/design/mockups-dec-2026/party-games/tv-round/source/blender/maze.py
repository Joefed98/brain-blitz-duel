"""Blast Maze: steel pillars, glass crates, and a charge with your name on it."""
from kit import *
T = 1.7
def maze(s, nx, ny, crates, blast=(), powers=()):
    s.world("08142e", .5); w, h = nx * T, ny * T; P = lambda i, j: ((i - (nx - 1) / 2) * T, (j - (ny - 1) / 2) * T); fl = s.mat("mfloor", "0c1c44", .75, .20, 1, noise=.05)
    s.box((0, 0, -.65), (w + 2.6, h + 2.6, .9), s.black, bevel=.12); s.box((0, 0, -.18), (w + .1, h + .1, .1), s.glow("1c6dff", 2.4), bevel=0)
    for i in range(nx):
        for j in range(ny):
            x, y = P(i, j); s.box((x, y, -.1), (T - .055, T - .055, .2), fl if (i + j) % 2 else s.mat("mfloor2", "0a1636", .75, .24, 1, noise=.05), bevel=.03)
            if i % 2 and j % 2:
                s.box((x, y, .55), (T * .82, T * .82, 1.1), s.gun, bevel=.10); s.box((x, y, 1.12), (T * .56, T * .56, .10), s.black, bevel=.04); s.cyl((x, y, 1.19), .20, .10, s.steel, n=6); s.box((x, y - T * .415, .38), (T * .5, .02, .06), s.glow("38b6ff", 11), bevel=0); s.box((x - T * .415, y, .38), (.02, T * .5, .06), s.glow("38b6ff", 11), bevel=0)
    for i, j in crates:
        x, y = P(i, j); s.box((x, y, .52), (T * .70, T * .70, 1.0), s.jewel("2a6cff", .10), bevel=.07); s.ball((x, y, .5), .20, s.mat("spark", "bfe4ff", 0, .3, lit=2.4, noise=0), 1)
        for sx in (-1, 1):
            for sy in (-1, 1): s.box((x + sx * T * .35, y + sy * T * .35, .52), (.10, .10, 1.06), s.steel, bevel=.02)
        for z in (.04, 1.02): [s.box((x + a * T * .35, y + b * T * .35, z), (T * .72 if b else .09, .09 if b else T * .72, .09), s.steel, bevel=.02) for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0))]
    for (i, j), arms, col in blast:
        x, y = P(i, j); s.ball((x, y, .6), .42, s.glow("ffffff", 12)); s.point((x, y, 1.2), 520, col, .3)
        for dx, dy, n in arms:
            e = (x + dx * T * (n + .35), y + dy * T * (n + .35), .55); s.cyl(((x + e[0]) / 2, (y + e[1]) / 2, .55), .30, T * (n + .35), s.veil(col, .55, .6), rot=(pi / 2 if dy else 0, pi / 2 if dx else 0, 0), bevel=0, n=24)
            for k in range(3): s.bolt((x, y, .6), e, col, .034, 11, .05, 3)
            for k in range(n + 1): s.box((x + dx * T * k, y + dy * T * k, .012), (T * .92, T * .92, .012), s.veil(col, .22, .9), bevel=0)
            s.sparks(e, 20, 1.3, "bfe6ff"); s.point(e, 120, col, .2)
    for (i, j), kind in powers:
        x, y = P(i, j); s.ball((x, y, .75), .46, s.veil("ffc24a", .5, .4)); s.gem((x, y, .8), .30, s.jewel("ffb020", 2.2)); s.ring((x, y, .05), .55, .03, s.glow("ffc24a", 9))
    for a, b, l, r in ((0, h / 2 + .75, w + 2.6, 0), (0, -h / 2 - .75, w + 2.6, 0), (w / 2 + .75, 0, h + 2.6, 1), (-w / 2 - .75, 0, h + 2.6, 1)):
        k = (.7, l, .75) if r else (l, .7, .75); s.box((a, b, .1), k, s.gun, bevel=.10); s.box((a, b, .50), (.07, l - .5, .05) if r else (l - .5, .07, .05), s.glow("38b6ff", 12), bevel=0)
    s.cyl((0, 0, -7), 70, .1, s.wet, bevel=0)
    for i in range(12): x = -w * .9 + i * w * 1.8 / 11; s.box((x, h / 2 + 7, 0), (2.0, 2.0, RND.uniform(6, 13)), s.black, bevel=.1); s.box((x + .4, h / 2 + 5.95, 1.6), (.07, .05, 4), s.glow("2a7cff" if i % 3 else "ffb84a", 6), bevel=0)
    s.area((-w * .6, -h, 13), (0, 0, 0), 1700, "dfeaff", 5, 5); s.area((w * .8, h * .7, 9), (0, 0, 0), 2200, "4a8cff", 3, 9); s.area((-w * .8, h * .7, 8), (0, 0, 0), 1200, "ffb46a", 3, 8)
    return P
def bomb(s, p, name, r=.44): 
    x, y = p; c = COL[name]; s.ball((x, y, r + .04), r, s.mat("shell", "0d1119", .9, .14, 1, noise=.02)); s.ball((x, y, r + .04), r * 1.08, s.veil(c, .30, .4)); s.ring((x, y, r + .04), r * 1.03, .045, s.glow(c, 18)); s.cyl((x, y, 2 * r + .06), .13, .14, s.gold, n=20); s.ball((x, y, 2 * r + .20), .08, s.glow("fff2c0", 40), 2); s.ring((x, y, .02), .62, .035, s.glow(c, 10)); s.point((x, y, 1.2), 60, c, .1)
def tv4():
    s = Stage(); C = [(0, 4), (3, 4), (8, 4), (6, 3), (0, 2), (10, 2), (9, 4), (3, 2), (4, 0), (0, 1), (10, 1)]
    P = maze(s, 11, 5, C, [((6, 2), ((1, 0, 1), (-1, 0, 2), (0, 1, 1), (0, -1, 2)), "4fc0ff")], [((2, 0), 0)])
    for n, p, i, j, w in [("Sam", "run", 2, 3, 175), ("Kit", "plant", 7.6, 0, 200), ("Rowan", "run2", 9, 2.2, 10), ("Priya", "hit", 7.5, 2.3, 190)]: x, y = P(i, j); s.player(n, p, (x, y, .3 if p == "hit" else 0), w, 1.32, r=.70, top=1.75 if p == "plant" else 2.25)
    bomb(s, P(6.4, .0), "Kit", .5); bomb(s, P(2, 2), "Sam", .5); s.cam((0, -12.6, 10.6), (0, -.35, .35), 35); s.shoot("maze-4")
def tv16():
    s = Stage(); R = random.Random(5); nx, ny = 17, 9; blast = [((4, 4), ((1, 0, 2), (-1, 0, 1), (0, 1, 2), (0, -1, 1)), "4fc0ff"), ((12, 6), ((1, 0, 2), (-1, 0, 2), (0, -1, 2)), "4fc0ff"), ((10, 0), ((1, 0, 2), (-1, 0, 1), (0, 1, 2)), "4fc0ff")]
    pl = [("Sam", "leap", 7.2, 4, 0), ("Priya", "run", 2, 2, 90), ("Jo", "plant", 2, 7.8, 180), ("Kit", "run2", 9, 4, 180), ("Nkechi", "brace", 14, 2.6, -90), ("Rowan", "hit", 12.7, 0, 180), ("Dev", "run", 6, 8, 0), ("Hana", "run2", 0, 6, 90), ("Bilal", "ready", 12, 2.2, -90), ("Freya", "run", 7.4, 0, 180), ("Lu", "plant", 7.6, 2, 0), ("Oskar", "run", 0, 8, 0), ("Ali", "run2", 10, 8, 180), ("Tamsin", "hit", 15, 6, 0), ("Marcus", "run", 4, 0, 180), ("Bart", "ready", 15, 8, -90)]
    bad = {(round(i) + a, round(j) + b) for _, _, i, j, _ in pl for a, b in ((0, 0), (1, 0), (-1, 0), (0, -1))} | {(i + dx * k, j + dy * k) for (i, j), arms, _ in blast for dx, dy, n in arms for k in range(n + 1)}
    C = [(i, j) for i in range(nx) for j in range(ny) if not (i % 2 and j % 2) and (i, j) not in bad and R.random() < .5]; P = maze(s, nx, ny, C, blast, [((6, 6), 0), ((14, 4), 0)])
    for n, p, i, j, w in pl: x, y = P(i, j); s.player(n, p, (x, y, .3 if p in ("hit", "leap") else 0), w, 1.28, r=.66, top=1.75 if p == "plant" else 2.25)
    for n, i, j in [("Jo", 3.3, 8), ("Lu", 8.8, 2), ("Dev", 5, 8), ("Marcus", 5.1, 0)]: bomb(s, P(i, j), n, .52)
    s.cam((0, -20.2, 18.5), (0, -.65, 0), 34); s.shoot("maze-16")
def win():
    s = Stage(); C = [(0, 6), (3, 6), (8, 6), (10, 6), (0, 3), (2, 4), (9, 4), (12, 3), (2, 2), (10, 1), (6, 6), (5, 4)]; P = maze(s, 13, 7, C, [((7, 2), ((1, 0, 2), (-1, 0, 1), (0, 1, 3)), "4fc0ff")]); x, y = P(4, 2); s.player("Kit", "champ", (x, y - .2), -58, 1.5, r=.7); x, y = P(8.6, 2); s.player("Rowan", "fly", (x + .4, y, 1.2), 200, 1.2, ring=False)
    s.sparks((P(8, 2)[0], y, 1), 60, 1.8, "bfe6ff"); s.cam((P(4, 2)[0] - 2.2, -9.0, 2.5), (P(4, 2)[0] + 1.9, 0, 1.5), 28, (P(4, 2)[0], P(4, 2)[1], 1.6), 1.8); s.shoot("maze-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
