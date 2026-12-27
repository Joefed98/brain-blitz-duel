"""Bring It Down's baked pictures, from the signed mockup's own scenes (new-games-dec26 stage 2c, source/scenes/bringdown.py
and boxes.py) laid out for the game's 390 by 700 street plan. The towers stand, lean and fall as real boxes drawn by the
game, so what is baked here is their walls, their roofs, the lengths they break into, the homes, the ground and the box.
Run: python bringdown_art.py <city|wall0..3|roof0..3|part0..3|rubble|home|homehit|box> <out.png>
1 unit = 10 px; y up; the plan's middle (195, 350) is the origin, the camera 62 units over it."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
BODY = ["#b9ada0", "#a59f98", "#c8a78c", "#8fa3ad"]
def body(k): return mat("body%d" % k, BODY[k], 1.0 if k == 3 else 0, .3 if k == 3 else .82, bump=0 if k == 3 else .28, scale=2.2, wear=0 if k == 3 else .1)
def panes(): return [mat("w0", "#000000", 0, .5, "#ffb45a", 1.9), mat("w1", "#0e3f48", .6, .1, "#1d7f86", .16), mat("w2", "#7a4a3a", .5, .12, "#ff9a78", .75)]
FR = lambda k: "#e6eef0" if k == 3 else "#8d857b"
def flat(w, h, scale, samples=32, clear=True): reset(samples, scale, clear, w, h); c = cam_ortho(max(w, h)); return c
def dusk():
    """the last sun, low from the lower left and peach, against a teal sky"""
    world((.16, .42, .46), 1.15); sun((.55, .66, -.50), 6.5, (1, .60, .36), .05); area((34, 40, 46), (0, 0, 0), 30, 12000, (.25, .85, .9)); bpy.context.scene.view_settings.exposure = .55
def city():
    I, J = (-2, 6), (-2, 11); r = random.Random(5); U = 9.05; box((0, 0, -.5), (140, 220, .9), mat("asph", "#1f4247", 0, .75, bump=.12, scale=3), 0)
    pl = mat("plaza", "#a98f7c", 0, .85, bump=.12, scale=1.4); pl2 = mat("plaza2", "#8f8880", 0, .85, bump=.12, scale=1.4); pl3 = mat("plaza3", "#6f8a86", 0, .85, bump=.12, scale=1.4); kb = mat("kerb", "#cdb9a6", 0, .8); wh = mat("cw", "#000000", 0, .5, "#ffe9c4", 4); rd = mat("cr", "#000000", 0, .5, "#ff5a48", 4); ln = mat("rl", "#e8d6c2", 0, .8); seam = mat("seam", "#75695f", 0, .9); tr = [mat("tree%d" % q, c, 0, .9, bump=.5, scale=4) for q, c in enumerate(("#2f6b4a", "#4a7a3e", "#b0693a"))]
    wat = mat("water", "#0f6a72", .1, .08, "#1f9a98", .10, bump=.5, scale=1.6, coat=1)
    X = [-18.05 + k * U for k in range(I[0] + 1, I[1])]; Y = [-36.4 + k * 9.1 for k in range(J[0], J[1])]
    for i in range(*I):
        for j in range(*J):
            x, y = -18.05 + (i + .5) * U, -36.4 + (j + .5) * 9.1; box((x, y, 0), (U - 1.5, 7.6, .16), kb, .3, seg=3); box((x, y, .05), (U - 1.85, 7.25, .16), (pl, pl2, pl3)[(i * 2 + j) % 3], .28, seg=3)
            [box((x + q * 1.45, y, .135), (.045, 7.0, .01), seam, 0) for q in (-2, -1, 0, 1, 2)]; [box((x, y + q * 1.45, .135), (U - 2.1, .045, .01), seam, 0) for q in (-2, -1, 0, 1, 2)]
            for q in range(6): a, b = r.uniform(-3.2, 3.2), r.uniform(-3.2, 3.2); ball(r.uniform(.22, .42), r.choice(tr), (x + a, y + b, .35), None, 2)
            k = r.random(); lo = mat("lowr", "#c9b7a4", 0, .85, bump=.2, scale=3); lo2 = mat("lowr2", "#8a8079", 0, .85, bump=.2, scale=3)
            if k < .45:
                for q in range(r.randint(2, 4)): a, b = r.uniform(-2.6, 2.6), r.uniform(-2.4, 2.4); w_, d_ = r.uniform(1, 2.6), r.uniform(1, 2.4); z = r.uniform(.3, .9); box((x + a, y + b, z / 2), (w_, d_, z), lo if q % 2 else lo2, .06); box((x + a + w_ * .2, y + b, z + .06), (w_ * .3, d_ * .3, .16), lo2, .03)
            elif k < .62: lathe([(2.3, 0), (2.3, .1)], mat("lawn", "#4a7a4a", 0, .9, bump=.4, scale=6), 40, None, (x, y, .08)); torus(2.3, .09, kb, (x, y, .18)); lathe([(1.15, 0), (1.15, .05)], wat, 40, None, (x, y, .2)); torus(1.2, .12, kb, (x, y, .24)); [ball(r.uniform(.3, .46), r.choice(tr), (x + math.cos(t) * 1.8, y + math.sin(t) * 1.8, .4), None, 2) for t in [q * .7 for q in range(9)]]
            elif k < .78: [box((x - 2.4 + q * 1.2, y, .15), (.08, 5.6, .03), ln, 0) for q in range(5)]; [box((x - 1.8 + (q % 4) * 1.2, y - 2.2 + (q // 4) * 1.5, .26), (.55, 1.0, .26), mat("car%d" % (q % 4), ["#2f7f86", "#d06a4a", "#efe6da", "#d9a04a"][q % 4], .4, .3), .08) for q in range(16) if r.random() < .6]
    for x in X + [X[0] - U, X[-1] + U]:
        for q in range(34): box((x, -59 + q * 3.6, .0), (.07, 1.5, .1), ln, 0)
        for q in range(44): y = r.uniform(-60, 60); d = 1 if r.random() < .5 else -1; box((x + d * .34, y, .08), (.15, .34, .06), wh if d > 0 else rd, 0)
    for y in Y:
        for q in range(24): box((-41 + q * 3.6, y, .0), (1.5, .07, .1), ln, 0)
        for q in range(26): x = r.uniform(-36, 36); d = 1 if r.random() < .5 else -1; box((x, y + d * .34, .08), (.34, .15, .06), wh if d > 0 else rd, 0)
def wall(k):
    """one face of a tower, 3 wide by 17 high, foot at the picture's foot"""
    r = random.Random(20 + k); fr = mat("frame", FR(k), 1 if k == 3 else 0, .3 if k == 3 else .7); W = panes(); st = .62; n = 6; lit = .16 if k == 3 else .34
    box((0, 0, -.5), (3.0, 17.0, 1), body(k), .02); box((0, 0, 3), (12, 40, .01), mat("off", alpha=0), 0) if 0 else None
    for j in range(27):
        row = r.random() < .12
        for i in range(n):
            on = row or r.random() < lit; box(((i + .5) / n * 3 - 1.5, -8.5 + .4 + j * st, .01), (3 / n * .66, st * .60, .02), W[0 if on and r.random() < .78 else 2 if on else 1], 0)
    for j in range(28): box((0, -8.5 + .08 + j * st, .02), (3.0, .05, .04), fr, 0)
    if k in (2, 3): [box((q * 1.36, 0, .05), (.26, 17, .2), fr, .04) for q in (-1, 1)]
    if k == 3: [box((0, -8.5 + 17 * q, .08), (3.0, .34, .2), fr, .04) for q in (.1, .26, .42, .58, .74, .9)]; [cyl((-1.3, -8.5 + 17 * a, .1), (1.3, -8.5 + 17 * (a + .16), .1), .07, fr, n=6) for a in (.1, .42, .74)]
def roof(k):
    r = random.Random(40 + k); fr = mat("frame", FR(k), 1 if k == 3 else 0, .3 if k == 3 else .7); dk = mat("roof", "#8f877d" if k != 3 else "#5d7078", 0 if k != 3 else .8, .8 if k != 3 else .45, bump=.3, scale=3); box((0, 0, -.2), (3, 3, .4), body(k), .05); box((0, 0, .05), (2.6, 2.6, .1), dk, .03)
    for q in range(3): box((r.uniform(-.8, .8), r.uniform(-.8, .8), .26), (r.uniform(.4, .8), r.uniform(.3, .6), .4), fr, .05)
    if k == 2: lathe([(.95, 0), (.95, .08)], mat("pad", "#51656a", .1, .7), 28, None, (0, 0, .1)); torus(.8, .07, mat("pd", "#000000", 0, .4, "#fff0d0", 3), (0, 0, .2))
    if k == 3: [box((a * 1.4, b * 1.4, .1), (.36, .36, .4), fr, .05) for a in (-1, 1) for b in (-1, 1)]; [cyl((-1.2, -1.2 * q, .25), (1.2, 1.2 * q, .25), .12, fr, n=8) for q in (-1, 1)]
def part(k):
    """a length of a fallen tower lying along x"""
    r = random.Random(60 + k); wn = panes(); fr = mat("frame", FR(k), 1 if k == 3 else 0, .3 if k == 3 else .7); L = 3.8; box((0, 0, .8), (L * .92, 2.7, 1.7), body(k), .15, None, (0, .04, .03)); 
    for a in range(6):
        for b in range(4):
            if r.random() < .34: box(((a - 2.5) * L * .145, (b - 1.5) * .58, 1.70), (L * .10, .30, .05), wn[0 if r.random() < .8 else 1], 0)
    [box((q * L * .3, 0, 1.68), (.09, 2.6, .08), fr, 0) for q in (-1, 0, 1)]
    if k == 3: [box((0, q * 1.25, .9), (L * .94, .3, 1.8), fr, .05) for q in (-1, 1)]
def rubble():
    r = random.Random(7); rub = mat("rub", "#a89c90", 0, .9, bump=.4, scale=2); gls = mat("rubg", "#1f5a62", .6, .2); hot = mat("hot", "#ff7a2a", 0, .6, "#ff5a10", 3)
    for i in range(70): z = r.uniform(.12, .6); box((r.gauss(0, 1.15), r.gauss(0, 1.15), z / 2), (z * r.uniform(1, 2), z, z), hot if r.random() < .12 else rub if r.random() < .7 else gls, .03, None, (r.random() * 3, r.random() * 3, r.random() * 3))
def home(hit):
    wl = mat("hw", "#e8dcc4", 0, .7); rf = mat("hr", "#1fae6a", .1, .5, "#2dff9a", .5); wn = panes()[0]; em = mat("hg", "#000000", 0, .4, "#ff2f4a" if hit else "#2dff9a", 5); plate([(-2.0, -2.0), (2.0, -2.0), (2.0, 2.0), (-2.0, 2.0)], .02, .12, mat("lawn", "#0f3a2a", 0, .9), .05); [box((a * 1.95, b * 1.95, .2), (.12 if a else 4, .12 if b else 4, .18), em, 0) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    if hit: r = random.Random(3); [box((r.uniform(-1.3, 1.3), r.uniform(-1.3, 1.3), .3), (r.uniform(.3, 1), r.uniform(.3, .9), .3), rf if q % 2 else wl, .04, None, (r.random(), r.random(), r.random() * 3)) for q in range(22)]; return
    box((0, 0, .6), (2.0, 1.7, 1.1), wl, .05); v = [(-1.2, -1.05, 1.1), (1.2, -1.05, 1.1), (1.2, 1.05, 1.1), (-1.2, 1.05, 1.1), (-1.2, 0, 2.1), (1.2, 0, 2.1)]; recalc(obj("rf", v, [[0, 1, 5, 4], [2, 3, 4, 5], [0, 4, 3], [1, 2, 5], [3, 2, 1, 0]], rf, .04)); [box((a * .5, -1.35, .3), (.5, .5, .06), wn, 0) for a in (-1, 1)]; [ball(.42, mat("tree", "#1c7a4c", 0, .9), (a * 1.45, b * 1.4, .5), None, 2) for a, b in ((1, 1), (-1, 1), (-1, -1))]
def boxart():
    """the performance box: the front of a concrete tower with its middle floors open on the dusk (the sky and its skyline go in as it is packed)"""
    con = mat("con", "#b9ada0", 0, .85, bump=.35, scale=1.1, wear=.1); con2 = mat("con2", "#8f857b", 0, .85, bump=.35, scale=1.1); slab = mat("slab", "#d6c9b8", 0, .8, bump=.2, scale=2); em = mat("cr", "#000000", 0, .4, "#ffb072", 5); inn = mat("in", "#0b3238", .2, .4); W = [mat("w0b", "#000000", 0, .5, "#ffb45a", 2.2), mat("w1b", "#0e3f48", .6, .1, "#1d7f86", .2), mat("w2b", "#7a4a3a", .5, .12, "#ff9a78", .9)]; r = random.Random(4); y0, y1 = -24, 20
    box((0, (y0 + y1) / 2, -2), (31, y1 - y0, 3), con, .3); box((0, y1 + 2.6, -2.4), (22, 5.6, 3), con, .3); box((0, y1 + 7, -2.6), (12, 3.6, 3), con2, .3); cyl((0, y1 + 8, -2), (0, y1 + 13, -2), .28, con2, r2=.06); ball(.5, mat("tp", "#000000", 0, .4, "#ff4a3a", 9), (0, y1 + 13, -2), None, 3)
    for x, y, w in ((0, y1, 31.8), (0, y1 + 5.4, 22.8), (0, y1 + 8.8, 12.8)): box((x, y, -.4), (w, .7, 1.8), slab, .08); box((x, y - .5, -.5), (w - .6, .14, 1.3), em, 0)
    for q in (-1, 1): box((q * 15.3, (y0 + y1) / 2, -.5), (1.5, y1 - y0, 1.8), slab, .12)
    p0, p1 = y0 + 7.5, y1 - 4.6
    for j in range(31):
        y = y0 + 1.2 + j * 1.45
        if y < y1 - 1 and not (p0 - .6 < y < p1 + .6): box((0, y - .66, -.42), (29, .16, .35), con2, .02)
        for i in range(16):
            x = -13.2 + i * 1.76
            if y < y1 - 1 and not (p0 - .6 < y < p1 + .6 and abs(x) < 13.9): on = r.random() < .5; box((x, y, -.46), (1.05, .8, .1), W[0 if on and r.random() < .75 else 2 if on else 1], 0)
    for i in range(12): box((-9.7 + i * 1.76, y1 + 2.8, -.85), (1.05, 1.5, .1), W[0 if r.random() < .6 else 1], 0)
    plate([(-14.2, p0 - .4), (14.2, p0 - .4), (14.2, p1 + .4), (-14.2, p1 + .4)], -.6, .1, con2, .2); plate([(-13.7, p0), (13.7, p0), (13.7, p1), (-13.7, p1)], -.5, .3, inn, .1)
    rub = mat("rub", "#a89c90", 0, .9, bump=.4, scale=2); hot = mat("hot", "#ff7a2a", 0, .6, "#ff5a10", 3)
    for q in range(120): x = r.gauss(0, 9.5); z = r.uniform(.6, 2.2); box((x, y0 + r.uniform(-1.6, 2.4) * (1 - abs(x) / 30), r.uniform(-1, 1.5)), (z * r.uniform(1, 1.8), z, z), hot if r.random() < .06 else rub if r.random() < .7 else con2, .06, None, (r.random() * 3, r.random() * 3, r.random() * 3))
what, out = sys.argv[-2:]
if what == "city":
    reset(22, 2, False, 500, 900); dusk(); c = cam((0, 0, 62), (0, 0, 0)); c.data.angle = 2 * math.atan(45 / 62); c.rotation_euler = (0, 0, 0); city()
elif what[:4] == "wall": flat(30, 170, 5); dusk(); wall(int(what[4]))
elif what[:4] == "roof": flat(30, 30, 5, 48); dusk(); roof(int(what[4]))
elif what[:4] == "part": flat(48, 40, 4, 48); dusk(); part(int(what[4]))
elif what == "rubble": flat(80, 80, 3, 48); dusk(); rubble()
elif what[:4] == "home": flat(48, 48, 4, 64); dusk(); home(what == "homehit")
elif what == "box":
    flat(380, 640, 2, 40); world((.20, .46, .50), .8); area((-26, -20, 30), (0, -4, 0), 14, 9000, (1, .66, .42)); area((26, 26, 26), (0, 0, 0), 14, 6000, (.4, .85, .92)); boxart()
render(out)
