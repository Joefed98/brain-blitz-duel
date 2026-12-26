"""Bring It Down: a night city seen from straight above. The camera is where the sim's is, 62 units over the middle."""
from lib import *; from parts import *
def windows(w, h, seed, lit=.45, warm=True, z0=.5):
    """one mesh of small lit panes over the four faces of a tower"""
    r = random.Random(seed); V, F, M = [], [], []; n = max(2, int(w / .52)); st = .62
    for s in range(4):
        c, d = math.cos(s * math.pi / 2), math.sin(s * math.pi / 2)
        for j in range(int((h - z0 - .3) / st)):
            rowlit = r.random() < .12
            for i in range(n):
                if not rowlit and r.random() > lit: continue
                u = (i + .5) / n * w - w / 2; z = z0 + j * st; a = w / n * .36; b = st * .33; y = w / 2 + .012; q = len(V)
                for du, dz in ((-a, -b), (a, -b), (a, b), (-a, b)): X, Y = u + du, y; V.append((X * c - Y * d, X * d + Y * c, z + dz))
                F.append((q + 3, q + 2, q + 1, q)); M.append(0 if r.random() < .72 else 1 if r.random() < .6 else 2)
    return V, F, M
def tower(x, y, h, seed, steel=False, glow=None, seg=None):
    """returns a group whose origin is the foot, so that it can lean"""
    r = random.Random(seed); g = grp((x, y, 0)); w = 3.0; body = mat("glassT" + str(seed % 3) + str(steel), "#c4cde4" if steel else ["#1c2c58", "#2a2358", "#123c55"][seed % 3], 1.0 if steel else .8, .22 if steel else .16, coat=.5); fr = mat("frame" + str(steel), "#eef3ff" if steel else "#56639a", 1, .3); ac = glow or ["#35e0ff", "#ff4fd0", "#8a6bff", "#3dffb0"][seed % 4]; em = mat("crown" + ac, "#000000", 0, .4, ac, 6)
    W = [mat("w0", "#000000", 0, .5, "#ffb860", 1.5), mat("w1", "#000000", 0, .5, "#5fc4ff", 1.5), mat("w2", "#000000", 0, .5, "#ff6ac8", 1.4)]; style = seed % 3
    def pane(w, h, z0, sd):
        V, F, M = windows(w, h, sd, .2 if steel else .36); o = obj("win", [(a, b, c + z0) for a, b, c in V], F, W[0], par=g); [o.data.materials.append(q) for q in W[1:]]; o.data.polygons.foreach_set("material_index", M)
    if style == 0 or steel: box((0, 0, h / 2), (w, w, h), body, .08, g); pane(w, h, 0, seed); top = w
    elif style == 1: h1 = h * .64; box((0, 0, h1 / 2), (w, w, h1), body, .08, g); pane(w, h1, 0, seed); box((0, 0, h1 + (h - h1) / 2), (w * .74, w * .74, h - h1), body, .08, g); pane(w * .74, h - h1, h1, seed + 1); [box((a * w * .43, b * w * .43, h1 + .1), (.28, .28, .3), em, .03, g) for a in (-1, 1) for b in (-1, 1)]; top = w * .74
    else: box((0, 0, h / 2), (w * .94, w * .94, h), body, .3, g, seg=3); pane(w * .94, h, 0, seed); [box((a * w * .47, b * w * .47, h / 2), (.3, .3, h + .2), fr, .05, g) for a in (-1, 1) for b in (-1, 1)]; top = w * .94
    if steel: [box((a * w * .5, b * w * .5, h / 2), (.42, .42, h + .3), fr, .05, g) for a in (-1, 1) for b in (-1, 1)]; [box((0, 0, h * k), (w + .22, w + .22, .3), fr, .04, g) for k in (.25, .5, .75)]
    for a, b, c, d in ((0, 1, top, .16), (0, -1, top, .16), (1, 0, .16, top), (-1, 0, .16, top)): box((a * top * .47, b * top * .47, h + .10), (c, d, .22), em, .02, g)
    dk = mat("roof", "#141a2e", .8, .45); box((0, 0, h + .02), (top * .86, top * .86, .1), dk, .02, g); box((r.uniform(-.4, .4), r.uniform(-.4, .4), h + .28), (.8, .6, .45), fr, .06, g)
    if style == 2 and not steel: lathe([(.95, 0), (.95, .08)], mat("pad", "#2b3560", .5, .5), 28, g, (0, 0, h + .1)); torus(.8, .06, em, (0, 0, h + .2), par=g)
    else: cyl((.3, -.3, h), (.3, -.3, h + 1.8), .07, fr, g, 8, .02); ball(.13, mat("tip", "#000000", 0, .4, "#ff2f4a", 9), (.3, -.3, h + 1.85), g, 2)
    return g
def lean(g, a, ph): d = Vector((math.cos(a), -math.sin(a), 0)); g.rotation_mode = "QUATERNION"; from mathutils import Quaternion; g.rotation_quaternion = Quaternion(Vector((0, 0, 1)).cross(d), ph)
def home(p, hit):
    wl = mat("hw", "#e8dcc4", 0, .7); rf = mat("hr", "#1fae6a", .1, .5, "#2dff9a", .5); wn = mat("w0", "#000000", 0, .5, "#ffb860", 1.5); g = grp(p); em = mat("hg", "#000000", 0, .4, "#ff2f4a" if hit else "#2dff9a", 5); plate([(-2.0, -2.0), (2.0, -2.0), (2.0, 2.0), (-2.0, 2.0)], .02, .12, mat("lawn", "#0f3a2a", 0, .9), .05, g); [box((a * 1.95, b * 1.95, .2), (.12 if a else 4, .12 if b else 4, .18), em, 0, g) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    if hit: r = random.Random(3); [box((r.uniform(-1.3, 1.3), r.uniform(-1.3, 1.3), .3), (r.uniform(.3, 1), r.uniform(.3, .9), .3), rf if q % 2 else wl, .04, g, (r.random(), r.random(), r.random() * 3)) for q in range(14)]; return
    box((0, 0, .6), (2.0, 1.7, 1.1), wl, .05, g); v = [(-1.2, -1.05, 1.1), (1.2, -1.05, 1.1), (1.2, 1.05, 1.1), (-1.2, 1.05, 1.1), (-1.2, 0, 2.1), (1.2, 0, 2.1)]; recalc(obj("rf", v, [[0, 1, 5, 4], [2, 3, 4, 5], [0, 4, 3], [1, 2, 5], [3, 2, 1, 0]], rf, .04, par=g)); [box((a * .5, -1.35, .3), (.5, .5, .06), wn, 0, g) for a in (-1, 1)]; [ball(.42, mat("tree", "#1c7a4c", 0, .9), (a * 1.45, b * 1.4, .5), g, 2) for a, b in ((1, 1), (-1, 1), (-1, -1))]
def ground(I=(-2, 5), J=(-1, 9)):
    r = random.Random(5); box((0, 0, -.5), (120, 200, .9), mat("asph", "#0b0e18", .3, .5, bump=.1, scale=3), 0); pl = mat("plaza", "#202b52", .5, .5, bump=.05, scale=1, wear=.12); pl2 = mat("plaza2", "#18214a", .5, .5, bump=.05, scale=1, wear=.12); kb = mat("kerb", "#3b4670", .6, .5); wh = mat("cw", "#000000", 0, .5, "#fff0d8", 5); rd = mat("cr", "#000000", 0, .5, "#ff3050", 5); ln = mat("rl", "#000000", 0, .5, "#4a6aff", 1.2); U = 9.05
    X = [-18.05 + k * U for k in range(I[0] + 1, I[1])]; Y = [-32.75 + k * 9.1 for k in range(J[0], J[1])]
    for i in range(*I):
        for j in range(*J):
            x, y = -18.05 + (i + .5) * U, -32.75 + (j + .5) * 9.1; box((x, y, 0), (U - 1.5, 7.6, .12), kb, .3, seg=3); box((x, y, .04), (U - 1.75, 7.35, .12), pl if (i + j) % 2 else pl2, .28, seg=3)
            for q in range(5): a, b = r.uniform(-3.2, 3.2), r.uniform(-3.2, 3.2); ball(r.uniform(.16, .3), mat("tree", "#1c7a4c", 0, .9), (x + a, y + b, .25), None, 1)
            k = r.random(); lo = mat("lowr", "#2b3a72", .5, .45, wear=.1); lo2 = mat("lowr2", "#1a2348", .6, .5)
            if k < .45:
                for q in range(r.randint(2, 4)): a, b = r.uniform(-2.6, 2.6), r.uniform(-2.4, 2.4); w_, d_ = r.uniform(1, 2.6), r.uniform(1, 2.4); z = r.uniform(.25, .6); box((x + a, y + b, z / 2), (w_, d_, z), lo if q % 2 else lo2, .06); box((x + a + w_ * .2, y + b, z + .06), (w_ * .3, d_ * .3, .12), lo2, .03)
            elif k < .62: lathe([(2.3, 0), (2.3, .1)], mat("lawn", "#0f3a2a", 0, .9), 40, None, (x, y, .06)); torus(2.3, .08, kb, (x, y, .16)); torus(1.0, .10, mat("pool", "#000000", 0, .4, "#2fb8ff", 1.6), (x, y, .18)); [ball(r.uniform(.25, .4), mat("tree", "#1c7a4c", 0, .9), (x + math.cos(t) * 1.8, y + math.sin(t) * 1.8, .35), None, 1) for t in [q * .7 for q in range(9)]]
            elif k < .78: [box((x - 2.4 + q * 1.2, y, .13), (.08, 5.6, .03), kb, 0) for q in range(5)]; [box((x - 1.8 + (q % 4) * 1.2, y - 2.2 + (q // 4) * 1.5, .22), (.55, 1.0, .22), mat("car%d" % (q % 3), ["#5a6aa0", "#a02a3c", "#c8d0e8"][q % 3], .6, .3), .08) for q in range(16) if r.random() < .6]
            if r.random() < .5: box((x + r.uniform(-2, 2), y + r.uniform(-2, 2), .13), (r.uniform(1, 3), .07, .03), ln, 0)
    for x in X + [X[0] - U, X[-1] + U]:
        for q in range(80): y = r.uniform(-90, 90); d = 1 if r.random() < .5 else -1; box((x + d * .32, y, .08), (.14, .30, .06), wh if d > 0 else rd, 0)
    for y in Y:
        for q in range(60): x = r.uniform(-56, 56); d = 1 if r.random() < .5 else -1; box((x, y + d * .32, .08), (.30, .14, .06), wh if d > 0 else rd, 0)
def fallen(q, seed):
    """a tower on the ground, broken into lengths, with rubble"""
    r = random.Random(seed); x, y = (q["x"] - 195) / 10, (396 - q["y"]) / 10; L = q["len"] / 10; d = Vector((math.cos(q["a"]), -math.sin(q["a"]), 0)); n = Vector((-d.y, d.x, 0)); body = mat("glassT" + str(seed % 3) + "False", ["#1c2c58", "#2a2358", "#123c55"][seed % 3], .8, .16, coat=.5); rub = mat("rub", "#4a5068", .2, .85, bump=.4, scale=2); hot = mat("hot", "#ff7a2a", 0, .6, "#ff5a10", 3); wn = mat("w0", "#000000", 0, .5, "#ffb860", 1.5); k = 4; an = math.atan2(d.y, d.x)
    for i in range(k):
        c = Vector((x, y, 0)) + d * (L * (i + .5) / k) + n * r.uniform(-.25, .25); w = 2.7 - .15 * i; o = box((c.x, c.y, 1.0 - .1 * i), (L / k * .86, w, 1.7 - .2 * i), body, .15, None, (r.uniform(-.12, .12), r.uniform(-.08, .08), an + r.uniform(-.12, .12)))
        for a in range(5):
            for b in range(4):
                if r.random() < .28: box((c + d * (a - 2) * L / k * .17 + n * (b - 1.5) * .55 + Vector((0, 0, 1.95 - .2 * i))), (L / k * .10, .26, .05), wn, 0, None, (0, 0, an))
    for i in range(36): c = Vector((x, y, 0)) + d * r.uniform(-.6, L + 1.2) + n * r.gauss(0, 1.5); z = r.uniform(.15, .55); box((c.x, c.y, z / 2 + .1), (z * r.uniform(1, 2), z, z), hot if r.random() < .10 else rub, .03, None, (r.random() * 3, r.random() * 3, r.random() * 3))
def run(f, s):
    reset(22, 2, False); world((.03, .04, .10), 1.0); c = cam((0, 0, 62), (0, 0, 0)); c.data.angle = 2 * math.atan(39.6 / 62); c.rotation_euler = (0, 0, 0); sun((.35, -.55, -.75), 2.6, (.55, .66, 1), .1); area((-30, 34, 50), (0, 0, 0), 26, 20000, (.8, .5, .95)); area((34, -30, 46), (0, 0, 0), 26, 18000, (.25, .6, 1)); ground(); B = s["B"]
    for h in B["H"]: home(P(h["x"], h["y"]), h.get("hit"))
    for k, q in enumerate(B["T"]):
        x, y = (q["x"] - 195) / 10, (396 - q["y"]) / 10; sd = k * 7 + s["bi"] * 3 + 1; st = q["st"]
        if st == "down": fallen(q, sd); continue
        g = tower(x, y, (q.get("len") or q["h"]) / 10, sd, bool(q.get("steel")), "#ffc24a" if st == "rock" else None)
        if st == "rock": lean(g, q["lean"], .17); point((x, y, 1.5), 700, (1, .6, .2), .6); point((x + 2, y - 2, 12), 500, (1, .7, .3), .6)
        if st == "fall": lean(g, q["a"], q.get("phi", .5)); point((x, y, 1.5), 900, (1, .5, .15), .6)
