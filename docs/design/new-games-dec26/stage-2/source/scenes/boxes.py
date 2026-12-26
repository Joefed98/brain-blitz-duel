"""One object per game to hold the score, each with its own outline. Straight on, no background."""
from lib import *; from parts import *
def run(f, s):
    reset(24, 2, True); world((.12, .13, .22), 1.0); cam_ortho(); studio((1, .88, .74), (.5, .66, 1), 1.0); globals()[f]()
def pastlives():
    st = mat("st", "#a9b3cf", 1, .24, wear=.1); dk = mat("dk", "#262d48", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#22d6ff", 9); gl = mat("in", "#04101f", .1, .12, "#0a5fa0", .35, coat=1); c = P(195, 372)
    box((c.x, c.y, -1), (24.5, 40, 3), gl, 3.2, seg=8)
    for a in (-1, 1): box((c.x + a * 12.6, c.y, .3), (2.0, 34, 3.2), st, .7, seg=4); box((c.x + a * 11.3, c.y, 1.3), (.5, 33, .8), em, .12)
    for a in (-1, 1):
        box((c.x, c.y + a * 20.6, .6), (30, 4.6, 5), st, 1.1, seg=5); box((c.x, c.y + a * 18.0, 1.4), (26, 1.0, 4), dk, .3); box((c.x, c.y + a * 23.6, .3), (20, 2.4, 4), dk, .6, seg=4); box((c.x, c.y + a * 25.5, .2), (9, 1.8, 3), mat("gd", "#d9a441", 1, .24), .5, seg=4); box((c.x, c.y + a * 20.6, 3.15), (20, .55, .2), em, .05)
        for b in (-1, 1): cyl((c.x + b * 12.2, c.y + a * 20.6, 3), (c.x + b * 12.2, c.y + a * 20.6, 3.5), .9, dk, n=6)
def sender():
    st = mat("st", "#a9b3cf", 1, .26, wear=.1); dk = mat("dk", "#262d48", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#22d6ff", 9); gl = mat("dome", "#0a2350", .1, .05, "#0c3f8c", .35, coat=1); c = P(195, 470); bd = mat("bd", "#16213f", .7, .35); wn = mat("wn", "#000000", 0, .5, "#ffd48a", 5); wc = mat("wc", "#000000", 0, .5, "#5fe6ff", 5); r = random.Random(8)
    n = 60; plate([(math.cos(math.pi * q / n) * 16.6, c.y + math.sin(math.pi * q / n) * 24) for q in range(n + 1)], -3, -2, gl, .3); 
    v = [(math.cos(math.pi * q / n), math.sin(math.pi * q / n)) for q in range(n + 1)]
    for q in range(n): a, b = v[q], v[q + 1]; cyl((a[0] * 16.8, c.y + a[1] * 24.2, 0), (b[0] * 16.8, c.y + b[1] * 24.2, 0), .55, st, n=16)
    for q in range(n): a, b = v[q], v[q + 1]; cyl((a[0] * 15.9, c.y + a[1] * 23.2, .2), (b[0] * 15.9, c.y + b[1] * 23.2, .2), .16, em, n=8)
    for q in range(17):
        x = -14.4 + q * 1.8; k = abs(x) / 15; h = 2.2 + (3.2 + r.random() * 3.6) * (.35 + k * .75) * math.sqrt(max(0, 1 - k * k * .9)); box((x, c.y + h / 2, -1.4 + r.random() * .4), (1.55, h, .9), bd, .1)
        for j in range(int(h / .62)):
            for i in (-1, 0, 1):
                if r.random() < .5: box((x + i * .42, c.y + .4 + j * .62, -.62), (.22, .28, .1), wn if r.random() < .8 else wc, 0)
    box((0, c.y - 8.2, 0), (37.4, 17.4, 3), dk, 1.4, seg=5); box((0, c.y - .2, 1), (38.4, 1.9, 4), st, .5, seg=4); box((0, c.y - 16.4, 1), (34, 1.4, 3.4), st, .5, seg=4); box((0, c.y - .2, 3.05), (30, .4, .2), em, .05)
def hitme():
    br = mat("brass", "#d8a03c", 1, .22, wear=.08); fl = mat("felt", "#0b5b3f", 0, .92, bump=.25, scale=60); dk = mat("dkf", "#07402c", 0, .9, bump=.2, scale=60); c = P(195, 372); wd = mat("wood", "#4a1f14", .1, .28, coat=.8, bump=.12, scale=3)
    pts = [(-17.6, -20), (17.6, -20), (18.6, -14), (18.6, 12)] + [(math.cos(t) * 18.6, 12 + math.sin(t) * 9.5) for t in [math.pi * k / 24 for k in range(1, 24)]] + [(-18.6, 12), (-18.6, -14)]; pts = [(x, c.y + y) for x, y in pts]
    plate(pts, -3, -.4, wd, .9, seg=4); plate([(x * .945, c.y + (y - c.y) * .955) for x, y in pts], -.6, .2, br, .2); plate([(x * .925, c.y + (y - c.y) * .94) for x, y in pts], .1, .4, fl, .1)
    lathe([(8.9, 0), (8.9, .7), (8.3, 1)], mat("chip", "#a01528", .1, .35, coat=.7), 72, None, (0, c.y + 11.6, .3))
    for q in range(8): t = q * math.pi / 4; box((math.cos(t) * 8.05, c.y + 11.6 + math.sin(t) * 8.05, 1.0), (1.7, 2.4, .8), mat("iv", "#f4ecd8", 0, .4, coat=.5), .12, rot=(0, 0, t))
    torus(6.6, .22, br, (0, c.y + 11.6, 1.35)); lathe([(6.5, 0), (6.5, .1)], mat("chipin", "#2a0710", .1, .3, coat=.6), 72, None, (0, c.y + 11.6, 1.25))
def tightfit():
    st = mat("wall", "#8b96b8", 1, .30, bump=.02, scale=.25, wear=.04); dk = mat("walld", "#3a4362", 1, .4, wear=.1); em = mat("cy", "#000000", 0, .4, "#ffcf5a", 7); c = P(195, 372); hz = mat("haz", "#ffb52e", .3, .45, wear=.1); in_ = mat("in", "#0a0f20", .6, .35, coat=.6)
    U = 6.0; cells = [(a, b) for a in range(6) for b in range(9) if not ((b in (0, 1) and a in (0, 5)) or (b == 8 and a in (0, 1, 4, 5)) or (b == 0 and a in (1, 4)))]; S = set(cells)
    for a, b in cells: box(((a - 2.5) * U, c.y + (4 - b) * U, -.6), (U + .02, U + .02, 3), st if (a + b) % 2 else st, .0)
    for a, b in cells:
        x, y = (a - 2.5) * U, c.y + (4 - b) * U
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            if (a + dx, b + dy) not in S: box((x + dx * U / 2, y - dy * U / 2, 1.0), (.5 if dx else U + .5, .5 if dy else U + .5, .9), em, .1)
    box((0, c.y - 3, 1.1), (31.5, 33.5, .6), in_, 1.2, seg=5)
def zerohour():
    c = P(195, 372); rk = mat("rk1", "#8a5a48", .15, .8, bump=.7, scale=1.2); n = 72; r = random.Random(3); prof = []
    for q in range(n): t = 2 * math.pi * q / n; prof.append((math.cos(t) * (17.9 + 1.1 * math.sin(t * 3 + 1) + .8 * math.sin(t * 7) + r.uniform(-.35, .35)), c.y + math.sin(t) * (25.6 + 1.4 * math.sin(t * 2 + 2) + .9 * math.sin(t * 5) + r.uniform(-.4, .4))))
    plate(prof, -5, -1, rk, .5, top=.965); plate([(x * .955, c.y + (y - c.y) * .96) for x, y in prof], -1.4, 1.0, rk, .5, top=.95); plate([(x * .84, c.y + (y - c.y) * .87) for x, y in prof], .6, 1.3, mat("ga", "#ffb52e", .2, .2, "#ff8a1a", 1.2, coat=1), .2)
    am = mat("cr", "#ff9a2a", .1, .08, "#ff7a14", .9, glass=.35, coat=1); aw = mat("cr2", "#ffd27a", .1, .08, "#ffb84a", 1.6, glass=.3, coat=1)
    for q in range(150):
        t = 2 * math.pi * q / 150 + r.uniform(-.02, .02); k = .745 + r.uniform(-.045, .07); a = Vector((math.cos(t) * 18.2 * k, c.y + math.sin(t) * 26 * (k + .04), 1.0)); d = Vector((-math.cos(t) * r.uniform(.3, 1), -math.sin(t) * r.uniform(.3, 1), r.uniform(.5, 1.2))).normalized(); L = r.uniform(1.4, 3.2); cyl(a, a + d * L, r.uniform(.45, .95), am if q % 3 else aw, n=6, r2=.03)
    lathe([(1, 0), (1, .1)], mat("dial", "#0c0710", .2, .15, coat=1), 80, None, (0, c.y, 1.6)).scale = (13.1, 20.2, 1)
def flail():
    c = P(195, 400); ir = mat("iron", "#4a4e60", 1, .38, bump=.35, scale=.6, wear=.12); sp = mat("spk", "#c9d0e6", 1, .2); hm = mat("hotm", "#ff5a12", .3, .5, "#ff4a08", 2.2); fc = mat("face", "#10131f", .8, .3, coat=.7, bump=.06, scale=1)
    o = ball(17.0, ir, (0, c.y, -16), None, 6)
    for q in range(12): t = 2 * math.pi * q / 12 + math.pi / 12; d = Vector((math.cos(t), math.sin(t), 0)); p = Vector((0, c.y, -6)); cyl(p + d * 15.6, p + d * 21.2, 2.5, hm if q % 2 else sp, n=28, r2=.12); cyl(p + d * 15.4, p + d * 17.3, 3.1, ir, n=28)
    torus(16.2, .9, sp, (0, c.y, -3)); lathe([(15.7, 0), (15.7, .3)], fc, 96, None, (0, c.y, -2.6))
    for q in range(24): t = 2 * math.pi * q / 24; ball(.42, sp, (math.cos(t) * 16.2, c.y + math.sin(t) * 16.2, -1.9), None, 2)
    chain((0, c.y + 16.4, -4), (1.5, 41, -4), mat("ch", "#aab3cc", 1, .26), 5, 2.4)
def thunder():
    c = P(195, 380); st = mat("st", "#8b96b8", 1, .3, bump=.06, scale=.8, wear=.14); dk = mat("dk", "#262d48", .9, .4, wear=.1); gd = mat("gd", "#d9a441", 1, .26); em = mat("em", "#000000", 0, .4, "#ffb84a", 7); wl = mat("wall", "#59658f", .7, .4, bump=.2, scale=.7, wear=.12); inn = mat("in", "#0b1024", .5, .35, coat=.7); n = 28
    arch = lambda w, h, lo: [(-w, c.y - lo), (w, c.y - lo)] + [(math.cos(math.pi * q / n) * w, c.y + h + math.sin(math.pi * q / n) * w * .72) for q in range(n + 1)]
    plate(arch(15.2, 12, 25), -3, -1, inn, .3); 
    for q in range(n): 
        t0, t1 = math.pi * q / n, math.pi * (q + 1) / n
        if q % 4 != 3 or 1: a = Vector((math.cos(t0) * 16.6, c.y + 12 + math.sin(t0) * 12.2, 0)); b = Vector((math.cos(t1) * 16.6, c.y + 12 + math.sin(t1) * 12.2, 0)); cyl(a, b, 1.35, wl if q % 7 else gd, n=18)
    for a in (-1, 1):
        box((a * 16.8, c.y - 6.4, 0), (3.4, 37, 4.4), wl, .5, seg=3); [box((a * 16.8, c.y - 22 + q * 6.4, 1), (3.9, .7, 4), gd, .2) for q in range(6)]; lathe([(2.6, 0), (2.6, 1.4), (1.9, 1.8)], dk, 40, None, (a * 16.8, c.y + 13.6, 1.4)); ball(1.7, em, (a * 16.8, c.y + 13.6, 2.6), None, 4)
        [cyl((a * 14.2, c.y - 19 + q * 14, .2), (a * 9.4, c.y - 19 + q * 14, .2), .42, gd, n=12) for q in ()]
    box((0, c.y - 25.4, .4), (38, 2.6, 5), dk, .6, seg=3); box((0, c.y - 25.4, 3), (30, .45, .2), em, .05)
