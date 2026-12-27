"""Bring It Down's baked pictures, from the signed mockup's own scenes (new-games-dec26 stage 2c, source/scenes/bringdown.py
and boxes.py) laid out for the game's 390 by 700 street plan. The towers stand, lean and fall as real boxes drawn by the
game, so what is baked here is their walls, their roofs, the lengths they break into, the homes, the ground and the box.
Run: python bringdown_art.py <city|wall0..3|roof0..3|part0..3|rubble|home|homehit|box> <out.png>
1 unit = 10 px; y up; the plan's middle (195, 350) is the origin, the camera 62 units over it."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
BODY = ["#1c2c58", "#2a2358", "#123c55", "#c4cde4"]
def body(k): return mat("body%d" % k, BODY[k], 1.0 if k == 3 else .8, .22 if k == 3 else .16, coat=.5)
def panes(): return [mat("w0", "#000000", 0, .5, "#ffb860", 1.5), mat("w1", "#000000", 0, .5, "#5fc4ff", 1.5), mat("w2", "#000000", 0, .5, "#ff6ac8", 1.4)]
def flat(w, h, scale, samples=32, clear=True): reset(samples, scale, clear, w, h); c = cam_ortho(max(w, h)); return c
def night(): world((.03, .04, .10), 1.0); sun((.35, -.55, -.75), 2.6, (.55, .66, 1), .1); area((-30, 34, 50), (0, 0, 0), 26, 20000, (.8, .5, .95)); area((34, -30, 46), (0, 0, 0), 26, 18000, (.25, .6, 1))
def city():
    I, J = (-2, 6), (-2, 11); r = random.Random(5); box((0, 0, -.5), (140, 220, .9), mat("asph", "#0b0e18", .3, .5, bump=.1, scale=3), 0); pl = mat("plaza", "#202b52", .5, .5, bump=.05, scale=1, wear=.12); pl2 = mat("plaza2", "#18214a", .5, .5, bump=.05, scale=1, wear=.12); kb = mat("kerb", "#3b4670", .6, .5); wh = mat("cw", "#000000", 0, .5, "#fff0d8", 5); rd = mat("cr", "#000000", 0, .5, "#ff3050", 5); ln = mat("rl", "#000000", 0, .5, "#4a6aff", 1.2); U = 9.05
    X = [-18.05 + k * U for k in range(I[0] + 1, I[1])]; Y = [-36.4 + k * 9.1 for k in range(J[0], J[1])]
    for i in range(*I):
        for j in range(*J):
            x, y = -18.05 + (i + .5) * U, -36.4 + (j + .5) * 9.1; box((x, y, 0), (U - 1.5, 7.6, .12), kb, .3, seg=3); box((x, y, .04), (U - 1.75, 7.35, .12), pl if (i + j) % 2 else pl2, .28, seg=3)
            for q in range(5): a, b = r.uniform(-3.2, 3.2), r.uniform(-3.2, 3.2); ball(r.uniform(.16, .3), mat("tree", "#1c7a4c", 0, .9), (x + a, y + b, .25), None, 1)
            k = r.random(); lo = mat("lowr", "#2b3a72", .5, .45, wear=.1); lo2 = mat("lowr2", "#1a2348", .6, .5)
            if k < .45:
                for q in range(r.randint(2, 4)): a, b = r.uniform(-2.6, 2.6), r.uniform(-2.4, 2.4); w_, d_ = r.uniform(1, 2.6), r.uniform(1, 2.4); z = r.uniform(.25, .6); box((x + a, y + b, z / 2), (w_, d_, z), lo if q % 2 else lo2, .06); box((x + a + w_ * .2, y + b, z + .06), (w_ * .3, d_ * .3, .12), lo2, .03)
            elif k < .62: lathe([(2.3, 0), (2.3, .1)], mat("lawn", "#0f3a2a", 0, .9), 40, None, (x, y, .06)); torus(2.3, .08, kb, (x, y, .16)); torus(1.0, .10, mat("pool", "#000000", 0, .4, "#2fb8ff", 1.6), (x, y, .18)); [ball(r.uniform(.25, .4), mat("tree", "#1c7a4c", 0, .9), (x + math.cos(t) * 1.8, y + math.sin(t) * 1.8, .35), None, 1) for t in [q * .7 for q in range(9)]]
            elif k < .78: [box((x - 2.4 + q * 1.2, y, .13), (.08, 5.6, .03), kb, 0) for q in range(5)]; [box((x - 1.8 + (q % 4) * 1.2, y - 2.2 + (q // 4) * 1.5, .22), (.55, 1.0, .22), mat("car%d" % (q % 3), ["#5a6aa0", "#a02a3c", "#c8d0e8"][q % 3], .6, .3), .08) for q in range(16) if r.random() < .6]
            if r.random() < .5: box((x + r.uniform(-2, 2), y + r.uniform(-2, 2), .13), (r.uniform(1, 3), .07, .03), ln, 0)
    for x in X + [X[0] - U, X[-1] + U]:
        for q in range(80): y = r.uniform(-60, 60); d = 1 if r.random() < .5 else -1; box((x + d * .32, y, .08), (.14, .30, .06), wh if d > 0 else rd, 0)
    for y in Y:
        for q in range(48): x = r.uniform(-36, 36); d = 1 if r.random() < .5 else -1; box((x, y + d * .32, .08), (.30, .14, .06), wh if d > 0 else rd, 0)
def wall(k):
    """one face of a tower, 3 wide by 17 high, foot at the picture's foot"""
    r = random.Random(20 + k); fr = mat("frame", "#eef3ff" if k == 3 else "#56639a", 1, .3); W = panes(); st = .62; n = 6; lit = .2 if k == 3 else .42
    box((0, 0, -.5), (3.0, 17.0, 1), body(k), .02); box((0, 0, 3), (12, 40, .01), mat("off", alpha=0), 0) if 0 else None
    for j in range(27):
        row = r.random() < .12
        for i in range(n):
            if not row and r.random() > lit: continue
            box(((i + .5) / n * 3 - 1.5, -8.5 + .4 + j * st, .01), (3 / n * .72, st * .66, .02), W[0 if r.random() < .72 else 1 if r.random() < .6 else 2], 0)
    for j in range(28): box((0, -8.5 + .08 + j * st, .02), (3.0, .05, .04), fr, 0)
    if k in (2, 3): [box((q * 1.36, 0, .05), (.26, 17, .2), fr, .04) for q in (-1, 1)]
    if k == 3: [box((0, -8.5 + 17 * q, .08), (3.0, .34, .2), fr, .04) for q in (.1, .26, .42, .58, .74, .9)]; [cyl((-1.3, -8.5 + 17 * a, .1), (1.3, -8.5 + 17 * (a + .16), .1), .07, fr, n=6) for a in (.1, .42, .74)]
def roof(k):
    r = random.Random(40 + k); fr = mat("frame", "#eef3ff" if k == 3 else "#56639a", 1, .3); dk = mat("roof", "#1d2745" if k != 3 else "#3a4566", .8, .45); box((0, 0, -.2), (3, 3, .4), body(k), .05); box((0, 0, .05), (2.6, 2.6, .1), dk, .03)
    for q in range(3): box((r.uniform(-.8, .8), r.uniform(-.8, .8), .26), (r.uniform(.4, .8), r.uniform(.3, .6), .4), fr, .05)
    if k == 2: lathe([(.95, 0), (.95, .08)], mat("pad", "#2b3560", .5, .5), 28, None, (0, 0, .1)); torus(.8, .07, mat("pd", "#000000", 0, .4, "#8fe8ff", 4), (0, 0, .2))
    if k == 3: [box((a * 1.4, b * 1.4, .1), (.36, .36, .4), fr, .05) for a in (-1, 1) for b in (-1, 1)]; [cyl((-1.2, -1.2 * q, .25), (1.2, 1.2 * q, .25), .12, fr, n=8) for q in (-1, 1)]
def part(k):
    """a length of a fallen tower lying along x"""
    r = random.Random(60 + k); wn = panes(); fr = mat("frame", "#eef3ff" if k == 3 else "#56639a", 1, .3); L = 3.8; box((0, 0, .8), (L * .92, 2.7, 1.7), body(k), .15, None, (0, .04, .03)); 
    for a in range(6):
        for b in range(4):
            if r.random() < .34: box(((a - 2.5) * L * .145, (b - 1.5) * .58, 1.70), (L * .10, .30, .05), wn[0 if r.random() < .8 else 1], 0)
    [box((q * L * .3, 0, 1.68), (.09, 2.6, .08), fr, 0) for q in (-1, 0, 1)]
    if k == 3: [box((0, q * 1.25, .9), (L * .94, .3, 1.8), fr, .05) for q in (-1, 1)]
def rubble():
    r = random.Random(7); rub = mat("rub", "#4a5068", .2, .85, bump=.4, scale=2); gls = mat("rubg", "#24346a", .8, .2); hot = mat("hot", "#ff7a2a", 0, .6, "#ff5a10", 3)
    for i in range(70): z = r.uniform(.12, .6); box((r.gauss(0, 1.15), r.gauss(0, 1.15), z / 2), (z * r.uniform(1, 2), z, z), hot if r.random() < .12 else rub if r.random() < .7 else gls, .03, None, (r.random() * 3, r.random() * 3, r.random() * 3))
def home(hit):
    wl = mat("hw", "#e8dcc4", 0, .7); rf = mat("hr", "#1fae6a", .1, .5, "#2dff9a", .5); wn = panes()[0]; em = mat("hg", "#000000", 0, .4, "#ff2f4a" if hit else "#2dff9a", 5); plate([(-2.0, -2.0), (2.0, -2.0), (2.0, 2.0), (-2.0, 2.0)], .02, .12, mat("lawn", "#0f3a2a", 0, .9), .05); [box((a * 1.95, b * 1.95, .2), (.12 if a else 4, .12 if b else 4, .18), em, 0) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    if hit: r = random.Random(3); [box((r.uniform(-1.3, 1.3), r.uniform(-1.3, 1.3), .3), (r.uniform(.3, 1), r.uniform(.3, .9), .3), rf if q % 2 else wl, .04, None, (r.random(), r.random(), r.random() * 3)) for q in range(22)]; return
    box((0, 0, .6), (2.0, 1.7, 1.1), wl, .05); v = [(-1.2, -1.05, 1.1), (1.2, -1.05, 1.1), (1.2, 1.05, 1.1), (-1.2, 1.05, 1.1), (-1.2, 0, 2.1), (1.2, 0, 2.1)]; recalc(obj("rf", v, [[0, 1, 5, 4], [2, 3, 4, 5], [0, 4, 3], [1, 2, 5], [3, 2, 1, 0]], rf, .04)); [box((a * .5, -1.35, .3), (.5, .5, .06), wn, 0) for a in (-1, 1)]; [ball(.42, mat("tree", "#1c7a4c", 0, .9), (a * 1.45, b * 1.4, .5), None, 2) for a, b in ((1, 1), (-1, 1), (-1, -1))]
def boxart():
    """the performance box: the front of a tower, lit (the mockup's boxes.py)"""
    fr = mat("fr", "#8f9ccc", 1, .28, wear=.1); gl = mat("gl", "#1c2c58", .8, .16, coat=.5); em = mat("cr", "#000000", 0, .4, "#ff8a2a", 7); inn = mat("in", "#060a1a", .4, .3, coat=.8); W = [mat("w%db" % q, "#000000", 0, .5, a, 1.6) for q, a in enumerate(("#ffb860", "#5fc4ff", "#ff6ac8"))]; r = random.Random(4); y0, y1 = -24, 20
    box((0, (y0 + y1) / 2, -2), (31, y1 - y0, 3), gl, .3); box((0, y1 + 2.6, -2.4), (22, 5.6, 3), gl, .3); box((0, y1 + 7, -2.6), (12, 3.6, 3), gl, .3); cyl((0, y1 + 8, -2), (0, y1 + 13, -2), .28, fr, r2=.06); ball(.5, mat("tp", "#000000", 0, .4, "#ff2f4a", 9), (0, y1 + 13, -2), None, 3)
    for x, y, w in ((0, y1, 31.6), (0, y1 + 5.4, 22.6), (0, y1 + 8.8, 12.6)): box((x, y, -.6), (w, .5, 1.4), em, .06)
    for q in (-1, 1): box((q * 15.5, (y0 + y1) / 2, -.6), (1.1, y1 - y0, 1.6), fr, .12); box((q * 14.6, (y0 + y1) / 2 - 1, .1), (.18, y1 - y0 - 3, .3), em, .04)
    p0, p1 = y0 + 7.5, y1 - 4.6
    for j in range(31):
        for i in range(16):
            y = y0 + 1.2 + j * 1.45; x = -13.2 + i * 1.76
            if y < y1 - 1 and not (p0 - .6 < y < p1 + .6 and abs(x) < 13.6) and r.random() < .55: box((x, y, -.45), (1.05, .8, .1), W[0 if r.random() < .72 else r.randint(1, 2)], 0)
    for i in range(12):
        if r.random() < .7: box((-9.7 + i * 1.76, y1 + 2.8, -.85), (1.05, 1.5, .1), W[0], 0)
    plate([(-13.7, p0), (13.7, p0), (13.7, p1), (-13.7, p1)], -.6, .3, inn, .3)
    rub = mat("rub", "#4a5068", .2, .85, bump=.4, scale=2); hot = mat("hot", "#ff7a2a", 0, .6, "#ff5a10", 3)
    for q in range(120): x = r.gauss(0, 9.5); z = r.uniform(.6, 2.2); box((x, y0 + r.uniform(-1.6, 2.4) * (1 - abs(x) / 30), r.uniform(-1, 1.5)), (z * r.uniform(1, 1.8), z, z), hot if r.random() < .10 else rub if r.random() < .7 else gl, .06, None, (r.random() * 3, r.random() * 3, r.random() * 3))
what, out = sys.argv[-2:]
if what == "city":
    reset(22, 2, False, 500, 900); night(); c = cam((0, 0, 62), (0, 0, 0)); c.data.angle = 2 * math.atan(45 / 62); c.rotation_euler = (0, 0, 0); city()
elif what[:4] == "wall": flat(30, 170, 5); night(); wall(int(what[4]))
elif what[:4] == "roof": flat(30, 30, 5, 48); night(); roof(int(what[4]))
elif what[:4] == "part": flat(48, 40, 4, 48); night(); part(int(what[4]))
elif what == "rubble": flat(80, 80, 3, 48); night(); rubble()
elif what[:4] == "home": flat(48, 48, 4, 64); night(); home(what == "homehit")
elif what == "box":
    flat(380, 640, 2, 40); world((.12, .13, .22), 1.0); area((-22, 26, 34), (0, 0, 0), 16, 9000, (1, .88, .74)); area((26, 8, 26), (0, 0, 0), 14, 6000, (.5, .66, 1)); boxart()
render(out)
