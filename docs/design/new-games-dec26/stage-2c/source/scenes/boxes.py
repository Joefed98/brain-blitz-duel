"""One object per game to hold the score, each with its own outline. Straight on, no background."""
from lib import *; from parts import *
def run(f, s):
    reset(24, 2, True); world((.12, .13, .22), 1.0); cam_ortho(); studio((1, .88, .74), (.5, .66, 1), 1.0); globals()[f](); f == "echo" and setattr(bpy.context.scene.camera.data, "ortho_scale", bpy.context.scene.camera.data.ortho_scale * 1.12)
def hexa(R, sq=1.0, off=0): return [(math.cos(math.pi * q / 3 + off) * R, math.sin(math.pi * q / 3 + off) * R * sq) for q in range(6)]
def bolt():
    """a charge cell: six steel sides, violet rubber feet, live rails"""
    st = mat("st", "#a9b3cf", 1, .24, wear=.1); dk = mat("dk", "#262d48", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#ffd45e", 8); vi = mat("vi", "#000000", 0, .4, "#9a5cff", 7); rb = mat("rub", "#5a2f9a", .05, .55, coat=.4); inn = mat("in", "#070b1c", .4, .3, coat=.8); c = P(195, 380); o = math.pi / 2; sq = 1.12
    mv = lambda pts: [(x, y + c.y) for x, y in pts]; plate(mv(hexa(19.0, sq, o)), -3, -.4, st, .8, seg=4); plate(mv(hexa(17.0, sq, o)), -.6, .3, dk, .3); plate(mv(hexa(16.3, sq, o)), 0, .5, inn, .2); H = mv(hexa(17.5, sq, o))
    for q in range(6): a, b = Vector((*H[q], .1)), Vector((*H[(q + 1) % 6], .1)); d = (b - a).normalized(); cyl(a + d * 3.4, b - d * 3.4, .22, em, n=10)
    for q in range(6): p = Vector((*H[q], .2)) * 1.0; lathe([(2.6, 0), (2.6, .8), (2.1, 1.2)], st, 40, None, p); [torus(1.9 - k * .5, .34, rb, p + Vector((0, 0, 1.3 + .3 * k))) for k in range(3)]; torus(2.6, .13, vi, p + Vector((0, 0, .8)))
def bringdown():
    """the front of a tower, lit"""
    fr = mat("fr", "#8f9ccc", 1, .28, wear=.1); gl = mat("gl", "#1c2c58", .8, .16, coat=.5); em = mat("cr", "#000000", 0, .4, "#ff8a2a", 7); inn = mat("in", "#060a1a", .4, .3, coat=.8); W = [mat("w%d" % q, "#000000", 0, .5, a, 1.6) for q, a in enumerate(("#ffb860", "#5fc4ff", "#ff6ac8"))]; r = random.Random(4); c = P(195, 400); y0, y1 = c.y - 30, c.y + 27
    box((0, (y0 + y1) / 2, -2), (31, y1 - y0, 3), gl, .3); box((0, y1 + 2.6, -2.4), (22, 5.6, 3), gl, .3); box((0, y1 + 7, -2.6), (12, 3.6, 3), gl, .3); cyl((0, y1 + 8, -2), (0, y1 + 16, -2), .28, fr, r2=.06); ball(.5, mat("tp", "#000000", 0, .4, "#ff2f4a", 9), (0, y1 + 16, -2), None, 3)
    for x, y, w in ((0, y1, 31.6), (0, y1 + 5.4, 22.6), (0, y1 + 8.8, 12.6)): box((x, y, -.6), (w, .5, 1.4), em, .06)
    for q in (-1, 1): box((q * 15.5, (y0 + y1) / 2, -.6), (1.1, y1 - y0, 1.6), fr, .12); box((q * 14.6, (y0 + y1) / 2 - 1, .1), (.18, y1 - y0 - 3, .3), em, .04)
    for j in range(38):
        for i in range(16):
            y = y0 + 1.2 + j * 1.45; x = -13.2 + i * 1.76
            if y < y1 - 1 and not (c.y - 21 < y < c.y + 21.5 and abs(x) < 13.6) and r.random() < .55: box((x, y, -.45), (1.05, .8, .1), W[0 if r.random() < .72 else r.randint(1, 2)], 0)
    for i in range(12):
        if r.random() < .7: box((-9.7 + i * 1.76, y1 + 2.8, -.85), (1.05, 1.5, .1), W[0], 0)
    plate([(-13.7, c.y - 21), (13.7, c.y - 21), (13.7, c.y + 21.5), (-13.7, c.y + 21.5)], -.6, .3, inn, .3)
    rub = mat("rub", "#4a5068", .2, .85, bump=.4, scale=2); hot = mat("hot", "#ff7a2a", 0, .6, "#ff5a10", 3)
    for q in range(120): x = r.gauss(0, 11); z = r.uniform(.6, 2.2); box((x, y0 + r.uniform(-1.6, 2.4) * (1 - abs(x) / 30), r.uniform(-1, 1.5)), (z * r.uniform(1, 1.8), z, z), hot if r.random() < .10 else rub if r.random() < .7 else gl, .06, None, (r.random() * 3, r.random() * 3, r.random() * 3))
def fragile():
    """one great globe under a brass collar"""
    br = mat("br", "#e0a83c", 1, .22, wear=.06); em = mat("em", "#000000", 0, .4, "#ffcf5a", 8); c = P(195, 398); inn = mat("in", "#0a0f26", .1, .55, "#1a1440", .5); o = ball(18.0, inn, (0, c.y, -18), None, 6); gl = mat("glb", "#ffffff", 0, .01, glass=1.0, ior=1.12); torus(18.0, .34, mat("rim", "#bfe6ff", .2, .1, "#7fd8ff", 1.6, coat=1), (0, c.y, -16), n=160)
    lathe([(5.4, 0), (5.7, 1.6), (4.6, 2.4), (4.6, 4.4), (5.2, 5.0), (5.2, 6.4), (3.0, 7.4)], br, 64, None, (0, c.y + 16.2, -10), (-math.pi / 2, 0, 0)); torus(2.6, .62, br, (0, c.y + 25.6, -10)); [torus(4.75, .16, em, (0, c.y + 16.2 + q, -10), (math.pi / 2, 0, 0)) for q in (3.0, 3.8)]
    for t0, t1, w, R in ((2.0, 2.9, .5, 16.6), (5.4, 6.0, .3, 16.8)):
        n = 30; [cyl((math.cos(t0 + (t1 - t0) * q / n) * R, c.y + math.sin(t0 + (t1 - t0) * q / n) * R, -4), (math.cos(t0 + (t1 - t0) * (q + 1) / n) * R, c.y + math.sin(t0 + (t1 - t0) * (q + 1) / n) * R, -4), w * math.sin(math.pi * (q + .5) / n), mat("hi", "#000000", 0, .4, "#eafaff", 2.4), n=8) for q in range(n)]
def nochute():
    """an open canopy seen from the side, the score hung beneath it"""
    a = mat("cg", "#f2a81c", .02, .55, coat=.2); b = mat("cb", "#123058", .05, .6, coat=.2); st = mat("st", "#dfe6f5", .9, .3); inn = mat("in", "#081024", .4, .3, coat=.8); cy_ = mat("cy", "#000000", 0, .4, "#25e6ff", 7); y = P(0, 262).y; n = 9; R = 18.4
    for q in range(n):
        V = []
        for i in range(9):
            for j in range(13): t = math.pi * (q + i / 8) / n; u = j / 12 * math.pi / 2; rr = R * math.sin(u); sag = .9 * math.sin(math.pi * i / 8) * math.sin(u); V.append((-math.cos(t) * rr, y + R * .74 * math.cos(u) - (1.5 * abs(math.sin(math.pi * i / 8)) * 0) + sag * .5 + (-1.2 * (1 - math.sin(math.pi * i / 8)) if j == 12 else 0), math.sin(t) * rr * .5 + sag))
        recalc(obj("gore", V, [(i * 13 + j, (i + 1) * 13 + j, (i + 1) * 13 + j + 1, i * 13 + j + 1) for i in range(8) for j in range(12)], a if q % 2 == 0 else b, smooth=True))
    c = P(195, 480); w, h = 13.6, 19; plate([(-w, c.y - h + 3), (-w + 3, c.y - h), (w - 3, c.y - h), (w, c.y - h + 3), (w, c.y + h - 3), (w - 3, c.y + h), (-w + 3, c.y + h), (-w, c.y + h - 3)], -1.5, .6, st, .5, seg=3); w -= .7; h -= .7; plate([(-w, c.y - h + 3), (-w + 3, c.y - h), (w - 3, c.y - h), (w, c.y - h + 3), (w, c.y + h - 3), (w - 3, c.y + h), (-w + 3, c.y + h), (-w, c.y + h - 3)], .2, .9, inn, .2)
    for q in range(n + 1): x = -math.cos(math.pi * q / n) * R; e = -10.5 if x < 0 else 10.5; cyl((x, y - 1, 0), (e, c.y + h + .4, 0), .10, st, n=8)
    for e in (-1, 1): box((e * 10.5, c.y + h + .6, .4), (2.2, 1.5, 1.8), st, .3); box((e * (w + .3), c.y, .8), (.3, 24, .3), cy_, .05)
def echo():
    """the machine's reactor, opened up"""
    st = mat("st", "#a9b3cf", 1, .24, wear=.1); dk = mat("dk", "#262d48", .9, .4, wear=.1); rd = mat("rd", "#b01c34", .5, .3, coat=.6, wear=.08); inn = mat("in", "#0c0716", .4, .3, coat=.8); c = P(195, 380); C = ["#3dff8f", "#22d6ff", "#8a5cff", "#ff3fb0", "#ff8a2a", "#ffd45e"]
    lathe([(18.6, -2), (18.6, .6), (17.8, 1.3), (16.6, 1.3), (16.2, .4)], st, 120, None, (0, c.y, 0)); plate([(math.cos(k * math.pi / 60) * 16.5, c.y + math.sin(k * math.pi / 60) * 16.5) for k in range(120)], 0, .9, inn, .05)
    for q in range(6):
        t = math.pi / 2 - q * math.pi / 3; em = mat("e" + C[q], "#000000", 0, .4, C[q], 7); n = 16; [cyl((math.cos(t + (k / n - .5) * .78) * 17.2, c.y + math.sin(t + (k / n - .5) * .78) * 17.2, 1.5), (math.cos(t + ((k + 1) / n - .5) * .78) * 17.2, c.y + math.sin(t + ((k + 1) / n - .5) * .78) * 17.2, 1.5), .36, em, n=8) for k in range(n)]
        t += math.pi / 6; g = grp((math.cos(t) * 19.0, c.y + math.sin(t) * 19.0, .4), (0, 0, t - math.pi / 2)); plate([(-3.4, -1.6), (3.4, -1.6), (2.4, 2.6), (-2.4, 2.6)], 0, 2, dk, .3, g); plate([(-2.2, -.8), (2.2, -.8), (1.6, 1.8), (-1.6, 1.8)], 1.8, 2.5, rd, .2, g); cyl((0, 2.2, 1), (0, 4.4, 1), .8, st, g, 20)
def stampede():
    """the winning gate"""
    st = mat("st", "#8d99c4", 1, .28, wear=.12, bump=.04, scale=.6); dk = mat("dk", "#262d48", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#25d8ff", 7); gd = mat("gd", "#d9a441", 1, .24); inn = mat("in", "#041426", .3, .15, "#0a5fa0", .25, coat=1); c = P(195, 385)
    box((0, c.y, -1.2), (26, 38, 1), inn, .1)
    for q in (-1, 1): box((q * 15, c.y - 1.5, 0), (4, 45, 4), st, .5, seg=3); box((q * 12.8, c.y - .5, 1.2), (.35, 38, .5), em, .08); [box((q * 15, c.y - 18 + k * 9, 2.05), (4.4, .7, .5), dk, .1) for k in range(5)]; box((q * 15, c.y - 24.5, 0), (6.6, 4, 6), dk, .5); box((q * 15, c.y + 22, 0), (5.4, 2, 5), gd, .3)
    box((0, c.y + 24.4, 0), (36, 5, 4.6), st, .6, seg=3); box((0, c.y + 20.2, 1.2), (26, .35, .5), em, .08); box((0, c.y + 27.3, 0), (37.6, 1.2, 5), gd, .3); box((0, c.y - 19.4, 1), (26, .35, .5), em, .08); [box((-14.4 + k * 5.76, c.y + 29.1, 0), (3.2, 2.6, 3), st, .3) for k in range(6)]
    for a in (-.785, .785): box((0, c.y + 24.4, 2.6), (3.6, .8, .5), em, .1, None, (0, 0, a))
