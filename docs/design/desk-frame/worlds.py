"""The three family worlds behind the framed game screen, for a game with no picture of its own (public/desk-frame/worlds).

  <python with bpy, numpy and Pillow> worlds.py <study|cabinet|club> <out.png> [samples] [scale]        1920 x 1200 at scale 1

Rooms, never a game: nothing here is a piece, a board or a prop from any Joulz game. The board covers the middle third and the
side boards most of the rest, so the detail is at the edges, low and high.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
name, out = sys.argv[1:3]; SM = int(sys.argv[3]) if len(sys.argv) > 3 else 64; K = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
W, H = int(1920 * K), int(1200 * K); R = random.Random(11); pi = math.pi

def study():
    """A reading room at dusk: two walls of books, tall windows, a desk either side."""
    reset(W, H, SM, exposure=.55); world("#182448", .5)
    wood = mat("wood", "#2c3350", .4, col2="#38416a", scale=2.4, stretch=(6, 6, .8), coat=.35); dark = mat("dark", "#151b33", .6); brass = mat("brass", "#c9973f", .26, 1.0)
    floor = mat("floor", "#1d2543", .3, col2="#283259", scale=3, coat=.5); wall = mat("wall", "#22305a", .8, col2="#2b3b6a", scale=1.6, bump=.12)
    sky = mat("sky", "#1a2a66", 1, emit="#4a66c8", power=.9); warm = mat("warm", "#ffd48a", emit="#ffc56a", power=18); paper = mat("paper", "#e6dcc6", .7); rug = mat("rug", "#3a2452", .95, col2="#4b3068", scale=22, bump=.3)
    books = [mat(f"b{i}", c, .6) for i, c in enumerate(("#5a3a7a", "#2f5a86", "#8a5a34", "#3c6a5c", "#7a3440", "#b08a4a", "#41508c"))]
    box(0, 0, -.05, 26, 26, .1, floor, 0); box(0, 6.6, 3.5, 26, .2, 8, wall, 0); cyl(0, 2.6, .005, 2.9, .02, rug, v=96); torus(0, 2.6, .012, 2.75, .02, brass, flat=.4)
    # Three tall windows behind the board.
    for x in (-1.75, 0, 1.75):
        box(x, 6.46, 2.9, 1.15, .06, 3.6, sky, 0); cyl(x, 6.46, 4.7, .575, .06, sky, 0, (pi / 2, 0, 0))
        for dx in (-.6, 0, .6): box(x + dx, 6.4, 2.95, .07 if dx else .035, .12, 3.7, wood, .01)
        for z in (1.1, 2.0, 2.9, 3.8, 4.7): box(x, 6.4, z, 1.2, .1, .045, wood, .01)
        torus(x, 6.4, 4.7, .6, .04, wood, (pi / 2, 0, 0))
    for sgn in (-1, 1):
        # The bookcases, floor to ceiling, turned a little to the room.
        cx, cy, g = 4.75 * sgn, 5.1, -.32 * sgn; c, s = math.cos(g), math.sin(g); P = lambda u, v: (cx + u * c - v * s, cy + u * s + v * c)
        X = lambda u, v, z, sx, sy, sz, m, b=.01: box(*P(u, v), z, sx, sy, sz, m, b, (0, 0, g))
        X(0, .28, 2.7, 4.5, .06, 5.4, dark, 0)
        for u in (-2.25, -.75, .75, 2.25): X(u, 0, 2.7, .12, .6, 5.4, wood, .02); X(u, -.32, 2.7, .05, .04, 5.4, brass, .01)
        for i in range(9): X(0, 0, .3 + i * .63, 4.5, .58, .06, wood, .01)
        X(0, -.05, 5.5, 4.8, .74, .16, wood, .03); X(0, -.05, .1, 4.7, .7, .2, wood, .02)
        for i in range(8):
            z = .33 + i * .63
            for b in (-1.5, 0, 1.5):
                u = b - .64; stop = b + .64 - (R.uniform(.2, .5) if R.random() < .4 else 0)
                while u < stop:
                    w = R.uniform(.045, .1); h = R.uniform(.34, .53); X(u + w / 2, -.02, z + h / 2, w * .94, .36, h, books[R.randrange(7)], .006); u += w
        # A desk with papers and a lamp, low at the edge.
        dx, dy = 3.7 * sgn, 1.9; box(dx, dy, .82, 1.9, .9, .07, wood, .015); box(dx, dy, .68, 1.75, .78, .2, dark, .01)
        for q in (-.85, .85):
            for v in (-.36, .36): box(dx + q, dy + v, .4, .09, .09, .8, wood, .01)
        for i in range(4): box(dx - .3 * sgn + R.uniform(-.12, .12), dy - .1 + R.uniform(-.1, .1), .862 + i * .004, .36, .27, .004, paper, 0, (0, 0, R.uniform(-.5, .5)))
        for i in range(5): box(dx + .62 * sgn, dy + .16, .88 + i * .055, .36, .26, .05, books[(i * 3) % 7], .006, (0, 0, R.uniform(-.2, .2)))
        lx = dx + .1 * sgn; lathe(lx, dy + .22, .855, [(.13, 0), (.13, .03), (.025, .06), (.02, .46)], brass); lathe(lx, dy + .22, 1.28, [(.22, 0), (.19, .12), (.07, .2)], mat("shade", "#2f6a8a", .3, coat=.6)); sph(lx, dy + .22, 1.31, .055, warm); point(lx, dy + .1, 1.2, 34, "#ffbf6a", .08)
        area(4.6 * sgn, 2.2, 5.2, 110, "#ffcf96", 1.8, (4.7 * sgn, 5, 2.6)); area(6 * sgn, -2, 4.6, 150, "#a9bcff", 3, (3.6 * sgn, 4, 1.4))
    area(0, 5.9, 3.4, 420, "#7f9cff", 3.2, (0, 0, .4)); cam((0, -3.9, 1.85), (0, 3, 1.95), 27)

def cabinet():
    """A dark hall after closing: rows of plain cabinets with blank lit screens, one line of light along the ceiling."""
    reset(W, H, SM, exposure=.35); world("#070a1c", .5)
    floor = mat("floor", "#0b0e20", .12, col2="#121632", scale=4, coat=.8); wall = mat("wall", "#141a3a", .7, col2="#1a2148", scale=2); body = mat("body", "#171c38", .35, coat=.5); side = mat("side", "#0f1328", .4, coat=.4); steel = mat("steel", "#8a94b8", .25, 1)
    glow = [mat(f"g{i}", c, emit=c, power=p) for i, (c, p) in enumerate((("#36c8f0", 7), ("#d24bd8", 6), ("#5a6bff", 8)))]; scr = [mat(f"s{i}", c, .4, emit=c, power=1.5) for i, c in enumerate(("#2a6fb8", "#7a3cb0", "#3448b8"))]
    box(0, 0, -.05, 30, 30, .1, floor, 0); box(0, 9, 3, 30, .2, 8, wall, 0); box(0, 2, 5.6, 30, 16, .1, side, 0)
    for z, m in ((4.6, 0), (4.35, 1)): box(0, 8.86, z, 26, .05, .05, glow[m], 0)
    for i in range(-6, 7): box(i * 1.9, 8.84, 2.6, .1, .08, 3.4, side, .02)
    for sgn in (-1, 1):
        for x in (2.6, 5.6): box(x * sgn, 2.5, 5.5, .05, 11, .04, glow[2 if x < 3 else 1], 0)
        for row, (ry, rx, n) in enumerate(((3.1, 3.55, 3), (5.9, 3.0, 4))):
            for i in range(n):
                x = (rx + i * 1.32) * sgn; y = ry + i * -.22; g = -.42 * sgn; c, s = math.cos(g), math.sin(g); k = (i + row) % 3
                X = lambda u, v, z, sx, sy, sz, m, b=.02, t=0: box(x + u * c - v * s, y + u * s + v * c, z, sx, sy, sz, m, b, (t, 0, g))
                X(0, .1, .5, .92, .9, 1.0, body, .03); X(0, .3, 1.5, .92, .5, 1.3, body, .03); X(0, .1, 2.3, .98, .86, .34, body, .03)
                for u in (-.49, .49): X(u, .1, 1.22, .05, 1.0, 2.44, side, .02); X(u, -.42, 1.22, .03, .03, 2.4, glow[k], .005)
                X(0, -.02, 1.66, .78, .04, .66, scr[k], .02, -.18); X(0, -.34, 2.3, .8, .03, .2, scr[(k + 1) % 3], .01); X(0, -.3, 1.07, .9, .5, .07, steel, .02, .16); X(0, -.36, .5, .5, .02, .55, side, .02)
                point(x - .2 * sgn, y - .8, 1.6, 16, ("#54c8ff", "#d27aff", "#7f8cff")[k], .25)
        area(7 * sgn, -2, 4.6, 110, "#6f8cff", 3, (3.6 * sgn, 4, 1)); area(1.8 * sgn, 7.6, 3.4, 90, "#b05cff" if sgn < 0 else "#3ab8ff", 2, (3 * sgn, 9, 2.4))
    cam((0, -4.6, 1.75), (0, 3, 1.95), 27)

def club():
    """A members' lounge in the evening: oxblood panelling, a shelf of cups, armchairs and lamps."""
    reset(W, H, SM, exposure=.7); world("#1c1210", .5)
    wood = mat("wood", "#3f1f16", .34, col2="#5c2f20", scale=2.4, stretch=(6, 6, .8), coat=.5); woodh = mat("woodh", "#381a13", .34, col2="#54291c", scale=2.4, stretch=(.8, 6, 6), coat=.5)
    paper = mat("paper", "#4a1a22", .8, col2="#5a222b", scale=2, bump=.12); brass = mat("brass", "#c9973f", .24, 1.0); silver = mat("silver", "#c4cad8", .2, 1.0); leather = mat("leather", "#1f3048", .4, col2="#29405e", scale=9, bump=.25, coat=.2); carpet = mat("carpet", "#1a2138", .95, col2="#242d4a", scale=26, bump=.4)
    warm = mat("warm", "#fff0cf", emit="#ffd48a", power=15); shade = mat("shade", "#d8b98a", .8, emit="#ffc98a", power=1.1); dark = mat("dark", "#120c0b", .6)
    box(0, 0, -.05, 26, 26, .1, carpet, 0); box(0, 6.6, 3, 26, .2, 7, paper, 0); box(0, 6.45, .75, 26, .08, 1.5, woodh, 0); box(0, 6.4, 1.52, 26, .16, .08, woodh, .02); box(0, 6.4, .1, 26, .14, .2, woodh, .02); box(0, 6.35, 4.72, 26, .3, .16, woodh, .04)
    for i in range(-9, 10): box(i * 1.02, 6.38, .82, .8, .05, 1.0, wood, .03)
    for sgn in (-1, 1):
        for x in (1.95, 6.4): box(x * sgn, 6.36, 3.0, .34, .2, 6, wood, .03); [box(x * sgn, 6.3, z, .46, .3, .12, wood, .03) for z in (1.6, 4.3)]
        # A lit case of cups.
        cx = 4.15 * sgn; box(cx, 6.42, 2.95, 3.0, .06, 2.3, dark, .01)
        for u in (-1.5, 1.5): box(cx + u, 6.25, 2.95, .1, .42, 2.4, wood, .02)
        for z in (1.8, 2.55, 3.3, 4.1): box(cx, 6.25, z, 3.1, .42, .07, wood, .015)
        for z in (1.84, 2.59, 3.34):
            for i in range(5):
                x = cx - 1.16 + i * .58 + R.uniform(-.04, .04); k = R.uniform(.8, 1.05); m = brass if R.random() < .6 else silver; q = R.randrange(2)
                lathe(x, 6.2, z, [(0, 0), (.13, 0), (.13, .07), (.05, .1), (.03, .2), (.1, .26), (.15, .36), (.17, .5), (.15, .5), (.0, .3)] if q else [(0, 0), (.11, 0), (.11, .06), (.03, .1), (.03, .24), (.07, .3), (.12, .46), (.1, .46), (0, .32)], m, s=k)
                if q: [torus(x + d * .17 * k, 6.2, z + .4 * k, .065 * k, .012, m, (pi / 2, 0, 0)) for d in (-1, 1)]
        for z in (2.5, 3.25, 4.04): area(cx, 5.95, z, 9, "#ffd9a0", 1.2, (cx, 6.3, z - .5), .1)
        # An armchair turned to the room, and a standard lamp.
        ax, ay, g = 3.95 * sgn, 3.1, -.45 * sgn; c, s = math.cos(g), math.sin(g); P = lambda u, v: (ax + u * c - v * s, ay + u * s + v * c)
        X = lambda u, v, z, sx, sy, sz, m, b: box(*P(u, v), z, sx, sy, sz, m, b, (0, 0, g))
        X(0, 0, .32, 1.2, .95, .36, leather, .09); X(0, -.06, .55, .78, .8, .2, leather, .09); X(0, .42, .92, 1.1, .26, 1.04, leather, .12)
        for u in (-.53, .53): X(u, -.05, .6, .24, .95, .52, leather, .11)
        for u in (-.45, .45): X(u, -.38, .07, .07, .07, .14, wood, .01); X(u, .38, .07, .07, .07, .14, wood, .01)
        lx, ly = 5.15 * sgn, 4.0; lathe(lx, ly, 0, [(.24, 0), (.24, .04), (.04, .09), (.03, 2.0)], brass); lathe(lx, ly, 1.95, [(.4, 0), (.26, .48)], shade); sph(lx, ly, 2.12, .07, warm); point(lx, ly - .1, 1.85, 85, "#ffc27a", .15); point(lx, ly, 2.6, 40, "#ffc27a", .15)
        area(6.5 * sgn, -2, 4, 130, "#ffc89a", 2.5, (3.6 * sgn, 3.4, .8))
    area(0, 3, 5.4, 90, "#ffe0b8", 1.6, (0, 5, 0)); cam((0, -3.9, 1.85), (0, 3, 1.85), 27)

globals()[name](); save(out)
