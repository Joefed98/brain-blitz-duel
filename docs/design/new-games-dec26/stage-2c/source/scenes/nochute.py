"""No Chute: straight down past the wreckage. Depth in metres becomes depth in the scene so that sizes match the sim's drawing."""
from lib import *; from parts import *
D = 60.0
def kz(dz): k = 150 / (150 + max(-20, dz)); return k, -D * (1 / k - 1)
def haze(c, k):
    a = [int(c[i:i + 2], 16) for i in (1, 3, 5)]; h = (30, 52, 96); t = max(0, min(.78, (1 - k) * 1.15)); return "#%02x%02x%02x" % tuple(int(p * (1 - t) + q * t) for p, q in zip(a, h))
def mats(k): q = round(k, 2); return dict(h=mat("hu", haze("#aeb8d2", q), .8, .36, wear=.05, bump=.02, scale=.35), d=mat("hd", haze("#3c455f", q), .8, .42, wear=.1), r=mat("hr", haze("#d8432e", q), .5, .36, coat=.4), c=mat("hc", "#000000", 0, .4, "#25e6ff", 2 + 5 * q), hot=mat("hh", "#ff6a1a", 0, .5, "#ff5a10", 1 + 3 * q), w=mat("hw", haze("#eef2ff", q), .4, .4))
def disc_hole(cx, cy, rad, x0, x1, y0, y1, z0, z1, m, n=72):
    """a plate with a round hole in it"""
    def edge(t):
        c, s = math.cos(t), math.sin(t); d = min([(x1 - cx) / c if c > 1e-6 else (x0 - cx) / c if c < -1e-6 else 1e9, (y1 - cy) / s if s > 1e-6 else (y0 - cy) / s if s < -1e-6 else 1e9]); return cx + c * d, cy + s * d
    T = sorted([2 * math.pi * q / n for q in range(n)] + [math.atan2(y - cy, x - cx) % (2 * math.pi) for x in (x0, x1) for y in (y0, y1)]); n = len(T); V = []
    for z in (z1, z0):
        V += [(cx + math.cos(t) * rad, cy + math.sin(t) * rad, z) for t in T]; V += [(*edge(t), z) for t in T]
    F = [];
    for q in range(n): j = (q + 1) % n; F += [(q, n + q, n + j, j), (2 * n + q, 2 * n + j, 3 * n + j, 3 * n + q), (q, j, 2 * n + j, 2 * n + q), (n + q, 3 * n + q, 3 * n + j, n + j)]
    return recalc(obj("holeplate", V, F, m))
def layer(L, s, t):
    k, z = kz(L["z"] - s["z"]); M = mats(k); c = P(L["x"], L["y"], z); g = L["g"] / 10; r = random.Random(L["id"] * 7 + 3); K_ = L["k"]
    if K_ == "R":
        R = L["out"] / 10; q = grp(c); n = 64; prof = [(g, -3), (g, .4), (g + .3, .8), (R - .4, .8), (R, .4), (R, -3), (g, -3)]; v = [(a * math.cos(2 * math.pi * i / n), a * math.sin(2 * math.pi * i / n), b) for a, b in prof[:-1] for i in range(n)]; m = len(prof) - 1; recalc(obj("ring", v, [(a * n + i, a * n + (i + 1) % n, ((a + 1) % m) * n + (i + 1) % n, ((a + 1) % m) * n + i) for a in range(m) for i in range(n)], M["h"], .08, par=q))
        torus(g + .12, .2, M["c"], (0, 0, .85), par=q); torus((g + R) / 2, .1, M["d"], (0, 0, .82), par=q); [box((math.cos(i * math.pi / 8) * (g + R) / 2, math.sin(i * math.pi / 8) * (g + R) / 2, .9), (R - g - .8, .34, .22), M["d"], .05, q, (0, 0, i * math.pi / 8)) for i in range(16)]; [box((math.cos(i * math.pi / 8 + .2) * (R - .9), math.sin(i * math.pi / 8 + .2) * (R - .9), .95), (.5, 1.1, .16), M["r"] if i % 4 == 0 else M["w"], .04, q, (0, 0, i * math.pi / 8 + .2)) for i in range(16)]
    if K_ in "WP":
        n = 2 if K_ == "W" else L["n"]; ln, w = L["len"] / 10, L["wd"] / 10
        for i in range(n):
            a = L["a"] + L["w"] * t + i * 2 * math.pi / n; q = grp(c, (0, 0, -a))
            if K_ == "W":
                plate([(0, -w / 2), (ln * .9, -w * .34), (ln, -w * .18), (ln, w * .26), (ln * .94, w * .42), (0, w / 2)], -.6, .5, M["h"], .22, q, .97); plate([(1, w * .16), (ln * .92, w * .22), (ln * .92, w * .36), (1, w * .42)], .48, .62, M["d"], .04, q); [box((ln * u, 0, .58), (.10, w * .78, .06), M["d"], 0, q) for u in (.2, .45, .7)]; plate([(ln * .8, -w * .36), (ln * .9, -w * .33), (ln * .9, w * .40), (ln * .8, w * .42)], .5, .64, M["r"], .03, q)
                cyl((ln * .42, -w * .95, .3), (ln * .42, w * .30, .3), 1.35, M["d"], q, 28); cyl((ln * .42, -w * 1.02, .3), (ln * .42, -w * .9, .3), 1.55, M["h"], q, 28); cyl((ln * .42, w * .28, .3), (ln * .42, w * .4, .3), 1.0, M["hot"], q, 24)
            else: plate([(1.4, -w * .28), (ln * .35, -w * .5), (ln * .85, -w * .46), (ln, -w * .2), (ln, w * .3), (ln * .8, w * .5), (ln * .3, w * .42), (1.4, w * .24)], -.4, .4, M["h"], .16, q, .94); plate([(ln * .84, -w * .44), (ln * .97, -w * .22), (ln * .97, w * .28), (ln * .84, w * .44)], .38, .5, M["r"], .04, q); box((ln * .5, 0, .44), (ln * .55, .14, .08), M["d"], 0, q)
        if K_ == "P": lathe([(2.4, -1), (2.4, .5), (1.9, 1.1), (.5, 1.7), (.05, 1.8)], M["d"], 40, None, c); torus(2.35, .14, M["c"], c + Vector((0, 0, .5)))
        else: lathe([(3.4, -.8), (3.4, .7), (2.8, 1.0)], M["d"], 40, None, c); torus(2.4, .2, M["hot"], c + Vector((0, 0, 1.0)))
    if K_ == "H":
        x = c.x + (-10.5 if L["side"] else 10.5); x0, x1 = (x, x + 160) if L["side"] else (x - 160, x); disc_hole(c.x, c.y, g, x0, x1, c.y - 220, c.y + 220, z - 1.5, z, M["h"]); torus(g + .14, .24, M["c"], c + Vector((0, 0, .1))); torus(g + 1.1, .16, M["d"], c + Vector((0, 0, .05))); sg = 1 if L["side"] else -1
        for i in range(-20, 21):
            for j in range(0, 14): a, b = x + sg * (4 + j * 8), c.y + i * 9; (abs(a - c.x) > g + 3 or abs(b - c.y) > g + 5) and (box((a, b, z + .04), (.12, 8.9, .1), M["d"], 0), box((a + sg * 4, b - 4.5, z + .04), (8, .12, .1), M["d"], 0)); 
            if abs(i) > 1: [box((x + sg * (2.0 + 0 * j), c.y + i * 9 + j * 2 - 3, z + .06), (.5, .9, .14), M["w"], .04) for j in range(4)]
        box((x + sg * .5, c.y, z + .1), (.7, 440, .4), M["r"], .08); [box((x + sg * (14 + i * 13), c.y + r.uniform(-30, 30), z + .2), (6, 3.4, .5), M["d"], .2) for i in range(3)]
    if K_ == "S":
        q = grp(c, (0, 0, -L["a"])); h = L["gapw"] / 20
        for e in (-1, 1):
            box((0, e * (h + (15 - h) / 2), -.6), (300, 15 - h, 1.6), M["h"], .12, q); box((0, e * (h + .14), .28), (300, .3, .2), M["c"], .03, q); box((0, e * (h + 1.3), .24), (300, .5, .1), M["r"], 0, q); [box((i * 6.5, e * (h + (15 - h) * .55), .24), (.12, (15 - h) * .8, .1), M["d"], 0, q) for i in range(-23, 24)]; [box((i * 13 + 3 * e, e * (h + 6), .5), (4, 2.4, .7), M["d"], .2, q) for i in range(-5, 6)]
    if K_ == "B":
        for n, (x, y, cr) in enumerate(L["ch"]):
            p = P(x, y, z); R = cr / 10; o = plate([(math.cos(i * 1.047 + x) * R * (.8 + ((i * 7 + x) % 3) * .13), math.sin(i * 1.047 + x) * R * (.8 + ((i * 7 + x) % 3) * .13)) for i in range(6)], -.4, .5, M["h"] if n % 3 else M["d"], .14); o.location = p; o.rotation_euler = (r.uniform(-.3, .3), r.uniform(-.3, .3), 0); q = box(p + Vector((0, 0, .6)), (R * 1.2, .2, .2), M["hot"] if n % 4 == 0 else M["d"], .04, None, (0, 0, r.random() * 3))
def pack(p, s=1.0, rot=0):
    c = mat("pk", "#0fa8cc", .3, .35, coat=.6); g = grp(p, (.15, .1, rot), s); box((0, 0, 0), (2.7, 3.5, 1.5), c, .4, g, seg=4); [box((q * .75, 0, .5), (.42, 3.7, 1.0), mat("st", "#dfe6f5", .9, .3), .1, g) for q in (-1, 1)]; box((0, .2, .85), (.9, .9, .3), mat("gd", "#e0a83c", 1, .2, wear=.06), .1, g); torus(1.0, .13, mat("pc", "#000000", 0, .4, "#25e6ff", 8), (0, 2.1, .3), par=g); return g
def canopy(p, R):
    a = mat("cg", "#f2a81c", .02, .55, coat=.2); b = mat("cb", "#10243f", .05, .6, coat=.2); n = 14
    for q in range(n):
        V, F = [], []
        for i in range(9):
            for j in range(7): t = (q + i / 8) * 2 * math.pi / n; u = j / 6 * 1.35; rr = R * math.sin(u) / math.sin(1.35) * (1 + .0 * i); puff = .10 * R * math.sin(math.pi * i / 8) * math.sin(u); V.append((math.cos(t) * (rr + puff * .5), math.sin(t) * (rr + puff * .5), R * .62 * math.cos(u) + puff))
        F = [(i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1) for i in range(8) for j in range(6)]; o = recalc(obj("gore", V, F, a if q % 2 else b, smooth=True)); o.location = p
    torus(R * .10, .16, mat("st", "#dfe6f5", .9, .3), p + Vector((0, 0, R * .62)))
def run(f, s):
    reset(22, 2, True); world((.10, .13, .26), 1.1, (.55, .42, .5)); c = cam((0, 0, D), (0, 0, 0)); c.data.angle = 2 * math.atan(39.6 / D); c.rotation_euler = (0, 0, 0); sun((.5, -.5, -.7), 4.2, (1, .78, .56), .05); area((-30, 30, 30), (0, 0, 0), 24, 9000, (.35, .6, 1)); me = P(s["me"]["x"], s["me"]["y"], 0)
    if f in ("win", "loss"):
        import bringdown as city; city.ground((-5, 8), (-6, 14)) if f == "win" else city.ground(); r = random.Random(12)
    if f == "win":
        c.location = (0, 0, 105); me = Vector((me.x * .4, 3, 0)); em = mat("padl", "#000000", 0, .4, "#ffcf5a", 8)
        for i in range(-3, 5):
            for j in range(-4, 11):
                x, y = -18.05 + (i + .5) * 9.05, -32.75 + (j + .5) * 9.1
                if math.hypot(x - 2, y + 16) > 13 and r.random() < .62: city.tower(x + r.uniform(-1, 1), y + r.uniform(-1, 1), r.uniform(5, 17), r.randint(0, 99))
        lathe([(6.4, 0), (6.4, .5), (6.0, .7)], mat("padd", "#26305a", .5, .4), 72, None, (4.6, -18.3, .2)); [torus(q, .16, em, (4.6, -18.3, .95)) for q in (6.1, 4.0, 1.8)]; [point((4.6 + math.cos(t) * 6, -18.3 + math.sin(t) * 6, 3), 500, (1, .75, .35), .4) for t in (0, 1.57, 3.14, 4.71)]
        g = grp((me.x, me.y, 42)); canopy(Vector((0, 0, 0)), 13.0)
        for o in list(bpy.data.objects):
            if o.name.startswith("gore") or (o.type == "MESH" and abs(o.location.z - 13 * .62) < .01 and not o.parent): o.parent = g
        m_ = soldier("spread"); m_.scale = (2.7,) * 3; m_.location = (me.x + 4.4, me.y - 13.6, 36); return
    if f == "loss": pack((3.2, -10.5, 1.2), 1.5, .7); rub = mat("rub", "#4a5068", .2, .85, bump=.4, scale=2); [box((math.cos(t) * d, -2.4 + math.sin(t) * d, .3), (z * 1.5, z, z), rub, .05, None, (r.random(), r.random(), t)) for t, d, z in [(r.random() * 6.28, r.uniform(4, 13), r.uniform(.2, .8)) for _ in range(90)]]; return
    for L in s["layers"][s["li"]:s["li"] + 5]: layer(L, s, s["t"])
    if not s["got"]: k, z = kz(s["c"]["z"] - s["z"]); pack(P(s["c"]["x"], s["c"]["y"], z), max(1, .8 / k ** .35), .3)
    g = soldier("dive" if s["down"] else "spread", lift=0); g.scale = (3.0,) * 3; g.location = me + Vector((0, 0, 1.5)); g.rotation_euler = (0, 0, -s["me"]["vx"] * .05); point(me + Vector((0, 0, 9)), 900, (1, .85, .6), 1)
