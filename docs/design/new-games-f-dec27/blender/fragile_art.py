"""Fragile's baked pictures, from the signed mockup's own scene (new-games-dec26 stage 2c, source/scenes/fragile.py) laid out
for the game's 390 by 700 world. Run: python fragile_art.py <hall|rail|ring64|ring54|ring48|ring44|box> <out.png>
1 unit = 10 px; y up; the world's middle (195, 350) is the origin."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
def Q(x, y, z=0): return Vector(((x - 195) / 10, (350 - y) / 10, z))
def studio():
    world((.04, .05, .12), 1.0, (.16, .16, .34)); sun((.4, -.6, -.7), 1.2, (1, .88, .76), .1); area((-24, 24, 18), (0, 5, 0), 18, 6500, (.45, .6, 1)); area((26, -22, 16), (0, -8, 0), 16, 4200, (.9, .35, .9))
def frame(x0, y0, x1, y1, scale=2, samples=28, clear=True):
    """an orthographic picture of a part of the world (px)"""
    reset(samples, scale, clear, x1 - x0, y1 - y0); c = cam_ortho(max(x1 - x0, y1 - y0)); m = Q((x0 + x1) / 2, (y0 + y1) / 2); c.location = (m.x, m.y, 100); return c
def hall():
    r = random.Random(6); a = mat("pan", "#2c3a70", .7, .34, bump=.06, scale=.8, wear=.16); b = mat("pan2", "#222d5c", .7, .38, bump=.06, scale=.8, wear=.16); rb = mat("ribw", "#46527e", 1, .3, wear=.1); em = mat("hl", "#000000", 0, .4, "#3a6bff", 2.4); dim = mat("hl2", "#000000", 0, .4, "#7a4aff", 1.2); dk = mat("dk", "#2b3148", .9, .42, wear=.1)
    box((0, 0, -8), (80, 130, .4), mat("bk", "#05070f", .3, .6), 0)
    for i in range(7):
        for j in range(-1, 11): x, y = (i - 3) * 8.4, (j - 5) * 10.6; box((x, y, -7), (8.0, 10.2, .8), a if (i + j) % 2 else b, .3); [cyl((x + q * 3.4, y + w * 4.4, -6.6), (x + q * 3.4, y + w * 4.4, -6.3), .18, rb, n=8) for q in (-1, 1) for w in (-1, 1)]
    gt = mat("grl", "#0a1024", .7, .5); fanm = mat("fan", "#222c55", .95, .3, wear=.1)
    for q, y in ((-1, 14), (1, 0), (-1, -14), (1, 25)):
        c = Vector((q * 8.4, y + 1, -6.4)); lathe([(3.6, 0), (3.6, .5), (3.1, .7), (3.1, 0)], fanm, 48, None, c); lathe([(3.1, .05), (.1, .05)], gt, 48, None, c); [plate([(math.cos(t) * .5, math.sin(t) * .5), (math.cos(t + .1) * 3, math.sin(t + .1) * 3), (math.cos(t + .55) * 3, math.sin(t + .55) * 3), (math.cos(t + .5) * .5, math.sin(t + .5) * .5)], .1, .3, fanm, .05).__setattr__("location", c) for t in [k * 1.047 for k in range(6)]]; lathe([(.7, 0), (.7, .5), (.4, .7)], rb, 24, None, c)
    for y in (-22, -7, 8, 22): [cyl((q * 6.0 + k * .8, y - 5, -6.3), (q * 6.0 + k * .8, y + 5, -6.3), .22, rb, n=12) for q in (-.35, .35) for k in range(2)]
    for x in (-16.8, 16.8): cyl((x, -60, -5.6), (x, 60, -5.6), .9, rb, n=24); box((x, 0, -4.6), (.16, 110, .1), em, 0); [torus(1.05, .22, dk, (x, -54 + q * 9, -5.6), (math.pi / 2, 0, 0)) for q in range(13)]
    for q in range(5): y = -23 + q * 13; n = 40; [cyl((math.cos(math.pi * k / n) * 14, y + math.sin(math.pi * k / n) * 5, -6.2), (math.cos(math.pi * (k + 1) / n) * 14, y + math.sin(math.pi * (k + 1) / n) * 5, -6.2), .26, rb, n=10) for k in range(n)]; [box((math.cos(math.pi * k / 10) * 13.2, y + math.sin(math.pi * k / 10) * 4.4, -6.1), (.5, .16, .1), dim, 0, None, (0, 0, math.pi * k / 10 + 1.57)) for k in range(1, 10)]
def deck():
    """the spikes' tips are at y 652; the rack holds the next globe at (195, 660); the machine's front runs on below"""
    st = mat("st", "#8d97b4", 1, .30, wear=.12); dk = mat("dk", "#2b3148", .9, .42, wear=.1); hot = mat("fl", "#000000", 0, .5, "#ff3020", 5); gd = mat("gd", "#e0a83c", 1, .2, wear=.06); em = mat("hl", "#000000", 0, .4, "#3a6bff", 2.4); pn = mat("pan", "#2c3a70", .7, .34, bump=.06, scale=.8, wear=.16)
    y = Q(0, 652).y - 1.15; box((0, y - 1.9, 0), (60, 3.4, 5), dk, .3); box((0, y - .2, 2.2), (60, .5, 1.2), st, .12); [box((x, y - .15, 2.9), (4.0, .16, .1), hot, 0) for x in (-26, -21.4, -16.6, -11.8, -7.2, 7.2, 11.8, 16.6, 21.4, 26)]
    [cyl((k * 1.9, y, 1.4), (k * 1.9, y + 1.15, 1.4), .36, st, n=10, r2=.02) for k in range(-15, 16) if abs(k * 1.9) > 4.6]
    plate([(-5.0, y - 3.6), (5.0, y - 3.6), (4.4, y + .1), (3.1, y + .6), (-3.1, y + .6), (-4.4, y + .1)], 1.6, 3.6, st, .25); torus(2.9, .3, gd, (0, y - .1, 3.4), (1.25, 0, 0)); box((0, y - 2.2, 3.7), (5.4, .5, .3), hot, .1)
    for k in range(-4, 5): box((k * 7.2, y - 9.6, .2), (6.7, 11.4, 4.6), pn if k % 2 else dk, .4, seg=3); [box((k * 7.2, y - 6.2 - q * 1.5, 2.55), (4.6, .55, .3), dk if k % 2 else pn, .12) for q in range(5)]; [cyl((k * 7.2 + a * 2.7, y - 14.6, 2.4), (k * 7.2 + a * 2.7, y - 14.6, 2.8), .22, st, n=10) for a in (-1, 1)]
    box((0, y - 3.95, 2.0), (60, .22, 1.2), em, 0); box((0, y - 15.8, 1), (60, .8, 5), st, .15); box((0, y - 20, 0), (60, 7, 4), dk, .3)
    point((0, y + 3, 9), 200, (1, .85, .6), 1); area((0, y - 6, 16), (0, y, 3), 10, 420, (1, .85, .65))
def rail():
    st = mat("st", "#8d97b4", 1, .30, wear=.12); dk = mat("dk", "#2b3148", .9, .42, wear=.1); gd = mat("gd", "#e0a83c", 1, .2, wear=.06); y = Q(0, 78).y
    for d, m, h in ((1.0, st, .5), (-1.0, st, .5), (0, dk, 1.3)): box((0, y + d * .8, -.8), (70, h, .8), m, .12)
    for q in range(-16, 17): ball(.18, gd, (q * 2.1, y, -.3), None, 2)
def ring(w):
    """W is the ring's half width: a globe whose middle is inside it goes in"""
    gd = mat("gd", "#e0a83c", 1, .2, wear=.06); st = mat("st", "#8d97b4", 1, .30, wear=.12); em = mat("rg", "#000000", 0, .4, "#ffcf5a", 9); c = Q(195, 78); W_ = w / 10
    g = grp(c, (1.22, 0, 0)); torus(W_ + .1, .42, gd, par=g, n=96, k=20); torus(W_ - .30, .12, em, (0, 0, .12), par=g, n=96); torus(W_ + .1, .1, em, (0, 0, .46), par=g, n=96)
    for q in range(12): t = q * math.pi / 6; box((math.cos(t) * (W_ + .55), math.sin(t) * (W_ + .55), 0), (.6, .5, .5), st, .08, g, (0, 0, t))
    for a in (-1, 1): box((c.x + a * (W_ + .9), c.y, 0), (1.0, 2.8, 1.6), gd, .2); box((c.x + a * (W_ + .9), c.y, .85), (.3, 1.6, .1), em, .03)
def boxart():
    """the performance box: one great globe under a brass collar (the mockup's boxes.py)"""
    br = mat("br", "#e0a83c", 1, .22, wear=.06); em = mat("em", "#000000", 0, .4, "#ffcf5a", 8); c = Vector((0, -2.6, 0)); inn = mat("in", "#0a0f26", .1, .55, "#1a1440", .5); ball(18.0, inn, (0, c.y, -18), None, 6); torus(18.0, .34, mat("rim", "#bfe6ff", .2, .1, "#7fd8ff", 1.6, coat=1), (0, c.y, -16), n=160)
    lathe([(5.4, 0), (5.7, 1.6), (4.6, 2.4), (4.6, 4.4), (5.2, 5.0), (5.2, 6.4), (3.0, 7.4)], br, 64, None, (0, c.y + 16.2, -10), (-math.pi / 2, 0, 0)); torus(2.6, .62, br, (0, c.y + 25.6, -10)); [torus(4.75, .16, em, (0, c.y + 16.2 + q, -10), (math.pi / 2, 0, 0)) for q in (3.0, 3.8)]
    for t0, t1, w, R in ((2.0, 2.9, .5, 16.6), (5.4, 6.0, .3, 16.8)):
        n = 30; [cyl((math.cos(t0 + (t1 - t0) * q / n) * R, c.y + math.sin(t0 + (t1 - t0) * q / n) * R, -4), (math.cos(t0 + (t1 - t0) * (q + 1) / n) * R, c.y + math.sin(t0 + (t1 - t0) * (q + 1) / n) * R, -4), w * math.sin(math.pi * (q + .5) / n), mat("hi", "#000000", 0, .4, "#eafaff", 2.4), n=8) for q in range(n)]
what, out = sys.argv[-2:]
if what == "hall": frame(-55, -30, 445, 870, clear=False); studio(); hall(); deck()
elif what == "rail": frame(-55, 56, 445, 100); studio(); rail()
elif what.startswith("ring"): w = int(what[4:]); frame(195 - w - 24, 38, 195 + w + 24, 118, 3, 48); studio(); ring(w)
elif what == "box":
    frame(5, 56, 385, 566, 2, 40); world((.12, .13, .22), 1.0); area((-22, 26, 34), (0, 0, 0), 16, 9000, (1, .88, .74)); area((26, 8, 26), (0, 0, 0), 14, 6000, (.5, .66, 1)); boxart()
render(out)
