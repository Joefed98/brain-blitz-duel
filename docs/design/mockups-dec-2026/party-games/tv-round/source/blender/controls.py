"""What is under your thumbs: the stick, the jewel buttons, the big pads, the lift keys, the slider and the dial."""
from kit import *
def bench(size, span, tilt=13, w="1a2030"):
    """A camera looking almost straight down. span: how many units the width of the picture covers."""
    s = Stage(); s.world(w, 1.1); s.lit = 0; L = 110; d = span * L / 36 * max(1, size[0] / size[1]) if size[0] >= size[1] else span * L / 36 * (size[1] / size[0]) ; d = span * L / 36 * (1 if size[0] >= size[1] else size[1] / size[0])
    s.cam((0, -d * sin(rad(tilt)), d * cos(rad(tilt))), (0, 0, 0), L); k = span / 4
    s.area((-3 * k, 4 * k, 6 * k), (0, 0, 0), 420 * k * k, "ffffff", 3 * k, 1.2 * k); s.area((4 * k, 1 * k, 4 * k), (0, 0, 0), 200 * k * k, "9fc8ff", 1 * k, 4 * k); s.area((0, -5 * k, 3 * k), (0, 0, 0), 90 * k * k, "ffd9a8", 5 * k, 1 * k); return s
def rr(w, h, r, n=8): return [(sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for a in np.linspace(a0, a0 + pi / 2, n)]
def loop(s, pts, z, t, m): return s.tube([(x, y, z) for x, y in pts], t, m, True)
def go(s, name, size): s.shoot(name, size, 48, film=True, bloom=.35, vig=0)
BOLT = [(-.036, .150), (.084, -.018), (.016, -.018), (.052, -.158), (-.086, .036), (-.018, .036), (-.082, .150)][::-1]
def stick(col, name, dx=.30, dy=.26):
    s = bench((760, 760), 4.6); s.cyl((0, 0, -.12), 2.0, .24, s.gun, n=128, bevel=.06); s.cyl((0, 0, .0), 1.86, .10, s.mat("dish", "070a11", .6, .22, 1, noise=.03), n=128, bevel=.03); s.ring((0, 0, .06), 1.90, .045, s.steel, 128); s.ring((0, 0, .055), 1.66, .030, s.glow(col, 9), 128); s.ring((0, 0, .055), 1.18, .008, s.glow(col, 3), 128)
    for a in np.arange(4) * pi / 2: s.poly([(.12, -.10), (.26, 0), (.12, .10)], .02, s.glow(col, 7), (1.28 * cos(a), 1.28 * sin(a), .07), (0, 0, a), 0)
    x, y = dx, dy; s.cyl((x * .6, y * .6, .16), .42, .4, s.black, n=64); s.cyl((x, y, .42), .92, .34, s.steel, r2=.84, n=128, bevel=.08); s.cyl((x, y, .60), .74, .08, s.mat("cap", "39435a", .85, .30, .6, noise=.05), n=128, bevel=.03); s.ring((x, y, .62), .78, .035, s.gold, 128); s.poly([(a * 3.4, b * 3.4) for a, b in BOLT], .03, s.glow("ffc24a", 2.2), (x, y, .665), bevel=.01); go(s, "stick-" + name, (760, 760))
def button(col, name, charge=0):
    s = bench((620, 620), 3.6); s.cyl((0, 0, -.10), 1.52, .24, s.gun, n=128, bevel=.06); s.ring((0, 0, .04), 1.45, .04, s.steel, 128); s.ring((0, 0, .03), 1.28, .028, s.glow(col, 10), 128, *((pi / 2, pi / 2 - 2 * pi * charge) if charge else (0, 2 * pi)))
    if charge: s.ring((0, 0, .03), 1.28, .05, s.glow("ffffff", 8), 128, pi / 2 - 2 * pi * charge, pi / 2)
    s.cyl((0, 0, .06), 1.12, .22, s.black, n=128, bevel=.05); g = s.mat("btn" + col, col, .1, .06, 1, lit=.38, noise=0); s.gem((0, 0, .16), 1.02, g, .1, 16, flat=.66); s.point((0, 0, 1.4), 24, col, .2); go(s, "button-" + name, (620, 620))
def pad(col, name, glyph):
    W, H = 3.5, 4.3; s = bench((820, 1000), 3.9, 8); s.poly(rr(W, H, .5), .3, s.gun, (0, 0, .0), bevel=.07); s.poly(rr(W - .24, H - .24, .42), .1, s.black, (0, 0, .05), bevel=.03); loop(s, rr(W - .42, H - .42, .36), .07, .026, s.glow(col, 9)); s.poly(rr(W - .60, H - .60, .30), .14, s.mat("plate" + col, col, .15, .20, 1, lit=.07, noise=.04), (0, 0, .14), bevel=.06)
    m = s.glow("ffffff", 3.4)
    if glyph == "jump": [s.poly([(-.62, -.14), (0, .42), (.62, -.14), (.62, .20), (0, .78), (-.62, .20)], .05, m, (0, .28 - .62 * i, .20), bevel=.01) for i in range(2)]
    if glyph == "run": [s.poly([(-.42, -.62), (-.08, -.62), (.42, 0), (-.08, .62), (-.42, .62), (.08, 0)], .05, m, (-.62 + .62 * i, .1, .20), bevel=.01) for i in range(3)]
    for x in (-1, 1): [s.cyl((x * (W / 2 - .13), y * (H / 2 - .5), .04), .05, .04, s.steel, n=6, bevel=0) for y in (-1, 1)]
    go(s, "pad-" + name, (820, 1000))
def key(t, on):
    c = "ffc24a" if on else "4aa8ff"; s = bench((560, 560), 3.5, 9); s.poly(rr(3.1, 3.1, .42), .3, s.gold if on else s.gun, (0, 0, 0), bevel=.07); s.poly(rr(2.84, 2.84, .34), .1, s.black, (0, 0, .05), bevel=.03); loop(s, rr(2.62, 2.62, .28), .07, .026, s.glow(c, 12 if on else 4)); s.poly(rr(2.40, 2.40, .22), .14, s.mat("k" + c, "6a4408" if on else "0c1626", .3, .18, 1, lit=.25 if on else 0, noise=.03), (0, 0, .04 if on else .14), bevel=.06); s.text(t, (0, 0, .10 if on else .18), 1.5, s.glow("fff0c8" if on else "cfe4ff", 5 if on else 2.4), (0, 0, 0)); go(s, f"key-{t}{'-on' if on else ''}", (560, 560))
def slider(col, name, off=.45):
    s = bench((1000, 560), 6.9, 12); A = np.linspace(rad(228), rad(312), 60); R, cy = 4.6, 4.5; s.ringseg(R - .68, R + .68, A[0], A[-1], .26, s.gun, (0, cy, 0), bevel=.07, n=60); s.ringseg(R - .52, R + .52, A[1], A[-2], .08, s.mat("dish", "070a11", .6, .22, 1, noise=.03), (0, cy, .03), bevel=.02, n=60); s.ring((0, cy, .05), R, .012, s.glow(col, 4), 60, A[2], A[-3])
    m = rad(270 + 34 * off); s.ringseg(R - .66, R + .66, m - .24, m + .24, .34, s.mat("sh" + col, col, .2, .12, 1, lit=.30, noise=0), (0, cy, .26), bevel=.08, n=16); s.ring((0, cy, .30), R + .48, .035, s.glow(col, 14), 20, m - .2, m + .2); s.ring((0, cy, .30), R - .48, .035, s.glow(col, 14), 20, m - .2, m + .2); [s.box(((R) * cos(m + u), cy + R * sin(m + u), .28), (.03, .7, .05), s.steel, (0, 0, m + u + pi / 2), .01) for u in (-.05, 0, .05)]; go(s, "slider-" + name, (1000, 520))
def dial(col, name, a=62):
    s = bench((820, 820), 4.8); s.cyl((0, 0, -.12), 2.1, .24, s.gun, n=128, bevel=.06); s.ring((0, 0, .06), 2.02, .045, s.steel, 128); s.cyl((0, 0, 0), 1.92, .1, s.mat("dish", "070a11", .6, .22, 1, noise=.03), n=128, bevel=.03); s.ringseg(.5, 1.8, rad(a - 17), rad(a + 17), .01, s.veil(col, .5, .9), (0, 0, .07), bevel=0); s.ring((0, 0, .07), 1.8, .035, s.glow(col, 14), 20, rad(a - 17), rad(a + 17)); s.ring((0, 0, .06), 1.8, .010, s.glow(col, 3), 128)
    for i in range(24): q = 2 * pi * i / 24; s.box((1.62 * cos(q), 1.62 * sin(q), .06), (.14, .02, .02), s.steel, (0, 0, q), 0)
    s.cyl((0, 0, .26), .86, .5, s.gun, r2=.78, n=128, bevel=.08); s.ring((0, 0, .5), .70, .035, s.gold, 128); s.gem((0, 0, .50), .60, s.mat("eye" + col, col, .1, .06, 1, lit=.6, noise=0), .1, 16, flat=.6); s.poly([(.9, -.14), (1.22, 0), (.9, .14)], .08, s.gold, (0, 0, .30), (0, 0, rad(a)), .02); go(s, "dial-" + name, (820, 820))
def sticks(): [stick(COL[n], n, *d) for n, d in (("Sam", (.34, .20)), ("Priya", (-.30, .22)), ("Jo", (-.36, -.1)), ("Kit", (.36, .06)), ("Nkechi", (.38, .02)), ("Rowan", (.1, .36)), ("Dev", (-.1, -.36)))]
def buttons(): [button(c, n, k) for n, c, k in (("ruby", "ff3038", 0), ("amber", "ff9a1a", 0), ("cyan", "22c8ff", 0), ("violet", "9a4dff", .72), ("emerald", "18d890", 0), ("rose", "ff4fa0", 0), ("blue", "2a78ff", 0), ("gold", "ffc030", 0))]
def pads(): pad("c07a08", "jump", "jump"); pad("7d8aa3", "run", "run"); [key(t, t == "B") for t in "ABCD"]
def rails(): slider("8fe9ff", "Hana"); dial("ff2a2a", "eye"); stick(COL["Jo"], "still", 0, 0)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
