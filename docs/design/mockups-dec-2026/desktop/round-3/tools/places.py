"""Round 3: one family picture per category (a mockup tool; pictures only).

A family picture is a place: walls, floor, roof and lamps, in greys, with nothing on it that belongs to one game. grade.py then
gives it a game's colours. Detail is kept to what shows beside the boards: the outer edges, the ceiling line and the floor.

  <python with bpy> places.py <category> <out.png> [samples] [scale]
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from bl import *
pi = math.pi; R = random.Random(11)
flat = (pi / 2, 0, 0); lying = (0, pi / 2, 0); along = (pi / 2, 0, 0)

def boxes(L, m, bevel=0.0):
    """Many boxes as one mesh: (x, y, z, sx, sy, sz[, turn])."""
    vs, fs = [], []
    for b in L:
        x, y, z, sx, sy, sz = b[:6]; t = b[6] if len(b) > 6 else 0; c, s = math.cos(t), math.sin(t); n = len(vs)
        for dz in (-.5, .5):
            for dx, dy in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)): vs.append((x + dx * sx * c - dy * sy * s, y + dx * sx * s + dy * sy * c, z + dz * sz))
        fs += [(n, n + 3, n + 2, n + 1), (n + 4, n + 5, n + 6, n + 7)] + [(n + i, n + (i + 1) % 4, n + 4 + (i + 1) % 4, n + 4 + i) for i in range(4)]
    me = bpy.data.meshes.new("bx"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("bx", me); bpy.context.collection.objects.link(o); return _finish(o, m, bevel, 2, bool(bevel))
def sheet(rows, m):
    """A surface through rows of points."""
    n = len(rows[0]); vs = [p for r in rows for p in r]; fs = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n - 1)]
    me = bpy.data.meshes.new("s"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("s", me); bpy.context.collection.objects.link(o); return _finish(o, m)
from bl import _finish
g = lambda n, c, r=.55, me=0, **k: mat(n, c, r, me, **k)
def base(): world("#5a6070", .35)
def lampat(x, y, z, r=.07, p=30, col="#ffb866"): sph(x, y, z, r, mat("warm", "#ffd48a", emit="#ffbe66", power=20), seg=20); point(x, y - r * 1.5, z - r, p, col, .08)

def word():
    """A long library: cases down both sides, a gallery above, one lamp to a bay."""
    wd = g("wd", "#4a4a4c", .42, coat=.3, col2="#5c5c5f", scale=2, stretch=(1, 1, .3)); dk = g("dk", "#1a1a1c"); fl = g("fl", "#3a3a3d", .22, col2="#4a4a4e", scale=3, stretch=(6, .6, 1), coat=.5); br = g("br", "#a8a8a8", .3, 1)
    bk = [g(f"b{i}", c, .6) for i, c in enumerate(("#6a6a6c", "#87878a", "#4d4d50", "#a5a5a6", "#39393c"))]; B = [[] for _ in bk]; C = []; box(0, 6, -.05, 12, 26, .1, fl, 0)
    for s in (-1, 1):
        for k in range(6):
            y = .4 + k * 2.1; x = 3.75 * s
            C += [(x, y - 1.02, 2.0, .62, .14, 4.0), (x - .02 * s, y, .16, .6, 2.1, .32), (x, y, 3.98, .7, 2.1, .12)]; box(x - .3 * s, y - 1.02, 2.0, .1, .22, 4.0, wd, .02); box(x + .34 * s, y, 2, .04, 2.1, 4, dk, 0)
            for q in range(7):
                z = .34 + q * .52; C.append((x, y, z, .58, 2.0, .035)); yy = y - .92
                while yy < y + .88:
                    t = R.uniform(.035, .08); h = R.uniform(.28, .44)
                    if R.random() > .06: B[R.randrange(5)].append((x - .05 * s, yy + t / 2, z + .02 + h / 2, .36, t, h))
                    yy += t + .004
            C += [(x - .1 * s, y, 4.1, .95, 2.1, .1), (x - .55 * s, y, 4.95, .05, 2.1, .06)]; [cyl(x - .55 * s, y - .9 + i * .36, 4.52, .02, .84, br, v=10) for i in range(6)]
            lampat(x - .62 * s, y - 1.02, 2.75, .075, 34); tube([(x - .3 * s, y - 1.02, 2.5), (x - .5 * s, y - 1.02, 2.45), (x - .62 * s, y - 1.02, 2.66)], .014, br)
            for q in range(4):
                z = 4.2 + q * .5; yy = y - .92; C.append((x + .3 * s, y, z, .4, 2.0, .03))
                while yy < y + .88: t = R.uniform(.04, .09); B[R.randrange(5)].append((x + .25 * s, yy + t / 2, z + .2, .3, t, R.uniform(.28, .4))); yy += t + .004
    boxes(C, wd, .008); [boxes(b, m) for b, m in zip(B, bk)]
    for k in range(7):
        y = -.6 + k * 2.1; sheetp = [[(4.4 * math.cos(pi * i / 24), y + d, 4.6 + 2.0 * math.sin(pi * i / 24)) for i in range(25)] for d in (0, .28)]; sheet(sheetp, wd)
    sheet([[(4.5 * math.cos(pi * i / 24), y, 4.62 + 2.05 * math.sin(pi * i / 24)) for i in range(25)] for y in (-2, 14)], dk)
    # a rolling ladder either side, low and in front
    for s in (-1, 1):
        for d in (-.22, .22): tube([(2.7 * s, 1.0 + d, 0), (3.3 * s, 1.0 + d, 3.9)], .03, br)
        for i in range(9): z = .35 + i * .4; x = 2.7 + .6 * z / 3.9; tube([(x * s, .78, z), (x * s, 1.22, z)], .02, br)
    area(0, 13, 3.5, 500, "#c8d4ff", 4, (0, 0, 2)); area(0, -2, 6, 160, "#dfe6ff", 4, (0, 4, 1)); cam((0, -3.9, 1.95), (0, 3, 2.05), 27)

def number():
    """A counting hall: walls of small locked drawers, square piers, a coffered ceiling with round lights."""
    st = g("st", "#6d6d70", .4, col2="#7d7d81", scale=2.5, coat=.2); br = g("br", "#a9a9aa", .3, 1); dr = g("dr", "#55555a", .32, .5); dk = g("dk", "#1c1c1f"); fl = g("fl", "#434347", .16, col2="#56565b", scale=1.4, coat=.7); gl = mat("gl", "#ffffff", emit="#ffe2b0", power=9)
    box(0, 6, -.05, 14, 30, .1, fl, 0); D_, K = [], []
    for i in range(-3, 14): box(0, i * 1.2, .002, 12, .025, .004, br, 0)
    for s in (-1, 1):
        for k in range(6):
            y = -.2 + 2.5 * k; box(3.55 * s, y, 2.3, .62, .62, 4.6, st, .04); box(3.55 * s, y, .2, .78, .78, .4, st, .03); box(3.55 * s, y, 4.45, .8, .8, .3, st, .03); box(3.55 * s, y, 4.2, .68, .68, .06, br, .01)
            box(3.22 * s, y - .0, 2.6, .05, .1, .5, br, .01); lampat(3.12 * s, y - .33, 2.72, .06, 22)
            for r_ in range(13):
                for q in range(6): yy = y + .5 + q * .3; z = .5 + r_ * .3; D_.append((4.05 * s, yy, z, .08, .275, .275)); K.append((4.0 * s, yy, z, .05, .05, .05)); K.append((4.0 * s, yy, z + .07, .02, .13, .045))
            box(4.1 * s, y + 1.25, 2.3, .05, 1.95, 4.4, dk, 0)
    boxes(D_, dr, .012); boxes(K, br, .008)
    for x in range(-3, 4):
        for k in range(8): y = -.2 + 1.7 * k; ring_ = 1.3; box(x * 1.3, y, 4.95, .16, 1.7, .5, st, .02); box(x * 1.3 + .65, y - .85, 4.95, 1.3, .16, .5, st, .02); cyl(x * 1.3 + .65, y, 5.15, .26, .05, gl if abs(x) < 4 else dk, 0); torus(x * 1.3 + .65, y, 5.12, .3, .03, br, v=40)
    box(0, 6, 5.25, 14, 30, .1, dk, 0)
    for s in (-1, 1): box(2.55 * s, 1.1, .5, .9, 2.0, 1.0, st, .03); box(2.55 * s, 1.1, 1.04, 1.0, 2.1, .08, fl, .02); box(2.1 * s, 1.1, .5, .03, 1.7, .7, br, .01)
    area(0, 14, 3, 420, "#cfd9ff", 4, (0, 0, 2)); area(0, 2, 4.6, 160, "#ffe6c4", 5, (0, 3, 0)); area(0, -3, 5, 110, "#dfe6ff", 4, (0, 4, 1)); cam((0, -3.9, 1.9), (0, 3, 2.05), 27)

def logic():
    """A cloister at night: arches down both sides, moonlight across the flags, a lantern at every pier."""
    st = g("st", "#77777c", .8, col2="#8a8a90", scale=2.2, bump=.4); fl = g("fl", "#4c4c52", .35, col2="#606068", scale=2.4, bump=.2, coat=.25); dk = g("dk", "#202127", .9); br = g("br", "#9a9a9a", .35, 1); gr = g("gr", "#2c3036", .95, col2="#3a4046", scale=8, bump=.6)
    box(0, 6, -.05, 7.4, 30, .1, fl, 0); box(0, 6, -.12, 40, 40, .1, gr, 0); boxes([(x * .74, y * .74 - 2, .0, .015, .74, .008) for x in range(-5, 6) for y in range(24)] + [(0, y * .74 - 2, .0, 7.4, .015, .008) for y in range(24)], dk)
    for s in (-1, 1):
        box(3.4 * s, 6, .22, .55, 30, .44, st, .03)
        for k in range(8):
            y = -.9 + 2.0 * k; x = 3.4 * s
            lathe(x, y, .44, [(.26, 0), (.26, .08), (.2, .14), (.15, .2), (.14, 1.75), (.17, 1.8), (.17, 1.85), (.26, 2.02), (.26, 2.1)], st, v=20); box(x, y, 2.6, .58, .58, .14, st, .02)
            n = 14; r0, r1 = .82, 1.12
            for i in range(n):
                t0, t1 = pi * i / n, pi * (i + 1) / n; t = (t0 + t1) / 2; rr = (r0 + r1) / 2; o = box(x, y + 1.0 + rr * math.cos(t), 2.66 + rr * math.sin(t), .5, rr * pi / n * 1.12, r1 - r0, st, .015, (t + pi / 2, 0, 0))
            box(x + .12 * s, y + 1.0, 4.35, .3, 2.0, 1.0, st, 0)
            for q in (-1, 1): box(x + .1 * s, y + 1 + q * .92, 3.5, .3, .34, .8, st, 0)
            if k % 2 == 0: tube([(x - .2 * s, y, 2.35), (x - .62 * s, y, 2.4), (x - .62 * s, y, 2.2)], .018, br); lampat(x - .62 * s, y, 2.0, .07, 34); box(x - .62 * s, y, 2.14, .2, .2, .03, br, .005); boxes([(x - .62 * s + a * .085, y + b * .085, 2.0, .014, .014, .26) for a in (-1, 1) for b in (-1, 1)], br)
    for k in range(9):
        y = -.9 + 2.0 * k; sheet([[(3.4 * math.cos(pi * i / 20), y + d, 3.35 + 1.35 * math.sin(pi * i / 20)) for i in range(21)] for d in (-.14, .14)], st)
    sheet([[(3.6 * math.cos(pi * i / 20), y, 3.42 + 1.42 * math.sin(pi * i / 20)) for i in range(21)] for y in (-3, 17)], dk)
    for s in (-1, 1):                                                                      # the garden wall, far off in the dark
        box(9.5 * s, 6, 1.4, .3, 40, 2.8, st, 0); [sph(7.6 * s + R.uniform(-.8, .8), R.uniform(-2, 14), .5, R.uniform(.5, .9), gr, seg=16) for _ in range(12)]
        area(8 * s, 3, 7, 1500, "#b9ccff", 2.5, (1.0 * s, 4, 0))
    area(0, 16, 3, 500, "#c4d2ff", 3, (0, 0, 1)); area(0, -3, 4, 60, "#ccd6ff", 4, (0, 4, 1)); cam((0, -3.9, 1.85), (0, 3, 1.95), 27)

def pattern():
    """A tiled court: walls of raised lozenge tiles, stepped piers, light falling from slots in the roof."""
    a_, b_, c_ = g("ta", "#6c6c71", .3, coat=.5), g("tb", "#8b8b91", .3, coat=.5), g("tc", "#4a4a50", .35, coat=.4); st = g("st", "#77777d", .55, col2="#87878e", scale=2); fl = g("fl", "#46464c", .18, coat=.7, col2="#55555c", scale=2); dk = g("dk", "#1d1d21"); br = g("br", "#a8a8a8", .3, 1)
    box(0, 6, -.05, 14, 30, .1, fl, 0); T = {0: [], 1: [], 2: []}
    def tile(x, y, z, s, k):
        w, h, d = .24, .375, .025 + .02 * k; return [(x, y - w, z), (x, y, z - h), (x, y + w, z), (x, y, z + h), (x - d * s, y - w * .72, z), (x - d * s, y, z - h * .72), (x - d * s, y + w * .72, z), (x - d * s, y, z + h * .72)]
    for s in (-1, 1):
        for i in range(56):
            for j in range(9):
                y = -2.5 + i * .25; z = .75 + j * .78 + (.39 if i % 2 else 0); k = (i // 2 + j) % 3 if i % 2 == 0 else (i // 2 + 2 * j + 1) % 3; T[k].append(tile(3.95 * s, y, z, s, k))
        box(4.0 * s, 5, 3, .06, 20, 7, dk, 0); box(3.85 * s, 5, .2, .3, 20, .4, st, .03); box(3.86 * s, 5, .42, .32, 20, .04, br, .01)
        for k in range(5):
            y = -.3 + 3.0 * k
            box(3.95 * s, y, 3.0, .95, .95, 7, st, .02)
            for q, w in ((1, .78), (2, .61)): box((3.5 - q * .09) * s, y, 3.0, .12, w, 7, st, .02)
            for z in range(12): poly_ = [(3.24 * s, y - .13, .7 + z * .5), (3.24 * s, y, .52 + z * .5), (3.24 * s, y + .13, .7 + z * .5), (3.24 * s, y, .88 + z * .5)]; me = bpy.data.meshes.new("l"); me.from_pydata(poly_, [], [(0, 1, 2, 3)]); o = bpy.data.objects.new("l", me); bpy.context.collection.objects.link(o); _finish(o, br, 0, 3, False)
            lampat(3.05 * s, y, .32, .05, 26)
    for k, m in ((0, c_), (1, a_), (2, b_)):
        vs, fs = [], []
        for t in T[k]: n = len(vs); vs += t; fs += [(n + 4, n + 5, n + 6, n + 7)] + [(n + i, n + (i + 1) % 4, n + 4 + (i + 1) % 4, n + 4 + i) for i in range(4)]
        me = bpy.data.meshes.new("t"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o); _finish(o, m, 0, 3, False)
    for k in range(9): box(0, -.8 + k * 1.5, 5.2, 9, .9, .3, st, .03)
    boxes([(x * .8, y * .8 - 2, .001, .78, .78, .004, 0) for x in range(-4, 5) for y in range(18) if (x + y) % 2], g("f2", "#5d5d64", .2, coat=.7))
    for k in range(4): area(1.6 * (-1) ** k, 1 + k * 2.6, 6.6, 480, "#dce6ff", 1.0, (2.8 * (-1) ** k, 1.6 + k * 2.6, 0))
    [area(-2.2 * s, 5, 4.6, 420, "#dce6ff", 3, (3.95 * s, 5, 2.4)) for s in (-1, 1)]; area(0, -3, 5, 150, "#e6ecff", 4, (0, 5, 1.5)); cam((0, -3.9, 1.9), (0, 3, 2.0), 27)

def speed():
    """The tunnel out to the track: ribs of concrete, a strip of light in each, lanes on the floor."""
    st = g("st", "#6a6a6f", .55, col2="#7b7b81", scale=2.4, bump=.2); dk = g("dk", "#222227", .6); fl = g("fl", "#4a4a50", .3, col2="#57575e", scale=20, bump=.1, coat=.3); li = mat("li", "#ffffff", emit="#fff0d8", power=7); wl = g("wl", "#b9b9bd", .5); mt = g("mt", "#9a9a9e", .3, 1)
    prof = lambda k=1.0: [(-3.7 * k, 0), (-4.35 * k, 1.5), (-3.9 * k, 3.3), (-2.5 * k, 4.5 * k), (2.5 * k, 4.5 * k), (3.9 * k, 3.3), (4.35 * k, 1.5), (3.7 * k, 0)]
    box(0, 8, -.05, 14, 40, .1, fl, 0); sheet([[(x * 1.03, y, z * 1.02) for x, z in prof()] for y in (-5, 26)], dk)
    for k in range(15):
        y = -2.2 + 1.7 * k; q = prof(); lean = lambda z: -.42 * z / 4.5 * 1.0
        for (x0, z0), (x1, z1) in zip(q, q[1:]):
            A = Vector((x0, y + lean(z0) * -1, z0)); B_ = Vector((x1, y + lean(z1) * -1, z1)); d = B_ - A; o = box(*((A + B_) / 2), .34, .5, d.length + .08, st, .03); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
        for (x0, z0), (x1, z1) in (((-4.28, 1.7), (-3.84, 3.25)), ((4.28, 1.7), (3.84, 3.25))):
            A = Vector((x0 * .955, y + .02 + .42 * z0 / 4.5 - .3, z0)); B_ = Vector((x1 * .955, y + .02 + .42 * z1 / 4.5 - .3, z1)); o = cyl(*((A + B_) / 2), .032, (B_ - A).length, li, v=12); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (B_ - A).to_track_quat("Z", "Y")
    for x in (-3.0, -2.2, -1.4, 1.4, 2.2, 3.0): box(x, 9, .003, .06, 40, .006, wl, 0)
    for s in (-1, 1): [cyl(3.72 * s, 8, z, .035, 40, mt, rot=along, v=12) for z in (.95, .55)]; [cyl(3.72 * s, -3 + i * 1.7, .5, .03, .95, mt, v=10) for i in range(16)]
    area(0, 25, 2.5, 5200, "#eaf1ff", 5, (0, 0, 1.4)); area(0, -4, 4, 90, "#dfe6ff", 4, (0, 4, 1)); cam((0, -3.9, 1.5), (0, 3, 1.75), 26)

def attention():
    """A harbour lookout by night: raked windows all round, the sea and far lights beyond, low consoles in the dark."""
    st = g("st", "#5d5d63", .45, .3); dk = g("dk", "#1e1e23", .5); fl = g("fl", "#36363b", .3, col2="#404046", scale=3, coat=.4); mt = g("mt", "#9c9ca1", .3, 1); wd = g("wd", "#4b4b50", .4, coat=.4)
    sea = g("sea", "#2a3038", .12, col2="#39424d", scale=1.6, stretch=(.35, 1.6, 1), bump=.35); box(0, 60, -9, 260, 160, .1, sea, 0); box(0, 3, -.05, 12, 14, .1, fl, 0)
    sk = bpy.data.meshes.new("k"); n = 24; sheet([[(130 * math.cos(pi * i / n), 110 * math.sin(pi * i / n) + 6, z) for i in range(n + 1)] for z in (-10, 60)], mat("sky", "#000000", 1, emit="#6d7ea0", power=.42))
    far = mat("far", "#ffffff", emit="#ffe0b0", power=60); L = []
    for i in range(170): t = R.uniform(.02, .98) * pi; r = 98; sph(r * math.cos(t), r * math.sin(t) * .84 + 6, -6.8 + abs(R.gauss(0, 1.7)), R.choice((.11, .15, .2)), far, seg=6)
    for i in range(60): t = pi * i / 60; L.append((104 * math.cos(t), 88 * math.sin(t) + 6, -7.5 + R.uniform(0, 3), 11, 3, 3 + R.uniform(0, 5), t + pi / 2))
    boxes(L, g("hill", "#23272e", .9))
    pts = [(-3.6, -4), (-4.5, 1.2), (-3.6, 4.4), (-1.5, 6.2), (1.5, 6.2), (3.6, 4.4), (4.5, 1.2), (3.6, -4)]                    # sill line; the glass leans outward
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        v = Vector((x1 - x0, y1 - y0, 0)); l = v.length; an = math.atan2(v.y, v.x); m_ = max(1, round(l / 1.35)); nrm = Vector((-v.y, v.x, 0)).normalized()
        box((x0 + x1) / 2, (y0 + y1) / 2, .55, l + .1, .3, 1.1, st, .02, (0, 0, an)); box((x0 + x1) / 2, (y0 + y1) / 2, 1.13, l + .16, .5, .07, mt, .015, (0, 0, an))
        ot = nrm * .55; box((x0 + x1) / 2 + ot.x, (y0 + y1) / 2 + ot.y, 3.75, l + .5, .45, .34, st, .03, (0, 0, an))
        for i in range(m_ + 1):
            p = Vector((x0, y0, 0)) + v * (i / m_); A = Vector((p.x, p.y, 1.12)); B_ = Vector((p.x + ot.x, p.y + ot.y, 3.7)); d = B_ - A; o = box(*((A + B_) / 2), .09, .12, d.length, st, .015); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
        c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)) - nrm * .42; box(c.x, c.y, .92, l * .92, .55, .1, wd, .02, (0, 0, an)); box(c.x, c.y, .46, l * .86, .4, .85, dk, .02, (0, 0, an))
        for q in (-.3, .3): p = c + v * q; sph(p.x, p.y, 1.22, .035, mat("warm", "#ffd48a", emit="#ffbe66", power=20), seg=12); point(p.x, p.y, 1.2, 9, "#ffb866", .05); cyl(p.x, p.y, 1.06, .012, .2, mt, v=8); lathe(p.x, p.y, 1.22, [(.12, -.02), (.05, .07), (.02, .09)], mt)
    box(0, 2, 3.98, 12, 14, .12, dk, 0); [box(0, -3 + i * 1.4, 3.86, 10, .16, .2, st, .02) for i in range(8)]
    for s in (-1, 1): cyl(2.75 * s, .8, .3, .05, .6, mt); cyl(2.75 * s, .8, .62, .26, .1, wd, .03); cyl(2.75 * s, .8, .03, .24, .05, mt, .01)
    area(0, 5, 3.6, 40, "#cfe0ff", 5, (0, 0, 0)); area(0, 60, 40, 150000, "#a9bfe6", 30, (0, 20, -9)); [area(1.5 * s, 0, 2.2, 150, "#c9d6f4", 2.5, (4.3 * s, 2.5, 2.6)) for s in (-1, 1)]; area(0, -1, .6, 90, "#ffd9a8", 4, (0, 3, 4)); cam((0, -3.9, 1.95), (0, 3, 1.95), 27)

def retro():
    """An arcade after closing: rows of dark machines, their screens off, tubes of light along the ceiling."""
    cb = g("cb", "#3a3a42", .35, coat=.5); cb2 = g("cb2", "#50505a", .4, coat=.4); dk = g("dk", "#121216", .2, coat=1); mt = g("mt", "#9a9aa2", .3, 1); cp = g("cp", "#2c2c33", .95, col2="#3b3b45", scale=7); cl = g("cl", "#1c1c22", .8); li = mat("li", "#ffffff", emit="#ffffff", power=8); mq = mat("mq", "#ffffff", .6, emit="#dfe4ff", power=1.3)
    box(0, 7, -.05, 14, 34, .1, cp, 0); box(0, 7, 4.4, 14, 34, .1, cl, 0)
    prof = [(0, 0), (.0, .55), (.12, .95), (-.18, 1.05), (-.2, 1.12), (.2, 1.22), (.36, 1.75), (.05, 1.88), (.05, 2.2), (.95, 2.2), (.95, 0)]
    def side(x, y0, y1, s, m):
        vs = [(x + s * p, y, z) for y in (y0, y1) for p, z in prof]; n = len(prof); fs = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        me = bpy.data.meshes.new("c"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("c", me); bpy.context.collection.objects.link(o); return _finish(o, m, .015)
    for s in (-1, 1):
        for k in range(12):
            y = -1.6 + k * 1.02; x = 3.05 * s; side(x + s * .03, y - .38, y + .38, s, cb); side(x, y - .44, y - .39, s, cb2); side(x, y + .39, y + .44, s, cb2)
            box(x + .045 * s, y, 2.04, .04, .74, .24, mq, .01); o = box(x + .27 * s, y, 1.49, .02, .62, .46, dk, .01, (0, s * .32, 0)); [cyl(x - .02 * s, y + q, 1.13, .022, .05, mt, v=12) for q in (.1, .18, .26)]; cyl(x - .04 * s, y - .18, 1.17, .012, .14, mt, v=10); sph(x - .04 * s, y - .18, 1.25, .03, cb2, seg=12)
            boxes([(x + .0 * s, y + q, .42, .02, .16, .22) for q in (-.12, .12)], mt)
        box(4.6 * s, 7, 2.2, .1, 34, 4.4, cl, 0)
        for x, z in ((2.2, 4.25), (3.6, 3.6)): cyl(x * s, 7, z, .03, 34, li, rot=along, v=12); box(x * s, 7, z + .07, .16, 34, .05, mt, .01)
        cyl(2.95 * s, 7, .06, .02, 34, li, rot=along, v=10)
    for i in range(5): tube([(-2.2, 1 + i * 2.6, 4.25), (0, 1.9 + i * 2.6, 4.25), (2.2, 1 + i * 2.6, 4.25)], .025, li)
    area(0, 20, 2.5, 700, "#dfe6ff", 4, (0, 0, 1)); area(0, -3, 3.8, 60, "#dfe6ff", 4, (0, 4, 1)); cam((0, -3.9, 1.7), (0, 3, 1.9), 27)

def action():
    """A great shed at dusk: lattice columns and a gantry, chains, crates, the doors open on the last light."""
    st = g("st", "#5e5e64", .5, .5, col2="#6e6e75", scale=5); dk = g("dk", "#26262b", .8); fl = g("fl", "#45454b", .35, col2="#585860", scale=2, bump=.3, coat=.3); wd = g("wd", "#6b6b70", .7, col2="#7e7e84", scale=3, stretch=(.4, 4, 4)); sk = mat("sk", "#000000", 1, emit="#d3dcf2", power=2.2); mt = g("mt", "#98989d", .35, 1)
    box(0, 8, -.05, 16, 40, .1, fl, 0); box(0, 24, 3, 9.0, .1, 6.4, sk, 0); B = []
    def lat(x, y, z0, z1, w):
        o = [(x + a * w / 2, y + b * w / 2, (z0 + z1) / 2, .07, .07, z1 - z0) for a in (-1, 1) for b in (-1, 1)]; n = int((z1 - z0) / w)
        for i in range(n):
            z = z0 + (i + .5) * (z1 - z0) / n; h = (z1 - z0) / n; t = math.atan2(w, h) * (1 if i % 2 else -1)
            for b in (-1, 1): box(x, y + b * w / 2, z, .04, .03, math.hypot(w, h), st, 0, (0, t, 0)); box(x + b * w / 2, y, z, .03, .04, math.hypot(w, h), st, 0, (t, 0, 0))
        return o
    for s in (-1, 1):
        for k in range(6): y = -.6 + k * 3.2; B += lat(3.75 * s, y, 0, 5.0, .5); box(3.75 * s, y, .12, .85, .85, .24, dk, .02)
        B += [(3.45 * s, 8, 4.4, .12, 34, .5), (3.45 * s, 8, 4.66, .4, 34, .06), (3.45 * s, 8, 4.16, .4, 34, .06)]
        W_ = [(5.0 * s, -4 + i * .6, 2.8, .06, .5, 5.8) for i in range(48)]; boxes(W_, dk)
        for (x, y, z, w) in ((3.0, 1.0, .42, .84), (2.95, 2.0, .34, .68), (3.1, 1.15, 1.13, .56), (2.8, 5.2, .5, 1.0), (2.75, 6.4, .42, .84)):
            t = R.uniform(-.2, .2); box(x * s, y, z, w, w, w, wd, .01, (0, 0, t)); c, d = math.cos(t), math.sin(t)
            for a in (-1, 1): boxes([(x * s - a * d * w / 2, y + a * c * w / 2, z + q * (w / 2 - .05), w * 1.02, .03, .1, t) for q in (-1, 1)] + [(x * s + a * c * w / 2, y + a * d * w / 2, z + q * (w / 2 - .05), .03, w * 1.02, .1, t) for q in (-1, 1)], st, .004)
        for y, z in ((1.9, 2.6), (4.6, 3.1)):
            for i in range(int((5.4 - z) / .11)): torus(2.55 * s, y, 5.4 - i * .11, .042, .012, mt, flat if i % 2 else (pi / 2, 0, pi / 2), v=14)
            tube([(2.55 * s, y, z), (2.55 * s, y, z - .12), (2.68 * s, y, z - .3), (2.55 * s, y, z - .42), (2.44 * s, y, z - .3)], .03, mt)
        for k in range(3): y = -.6 + k * 3.2; tube([(3.45 * s, y, 3.5), (3.05 * s, y, 3.6), (3.05 * s, y, 3.4)], .02, mt); lathe(3.05 * s, y, 3.2, [(.24, 0), (.2, .1), (.06, .2)], st); lampat(3.05 * s, y, 3.22, .08, 46)
    for k in range(7):
        y = -.6 + k * 3.2 - 1.6; B += [(0, y, 5.0, 10, .1, .08), (0, y, 5.9, 10, .1, .08)]; n = 12
        for i in range(n): box(-4.6 + 9.2 * (i + .5) / n, y, 5.45, .05, .05, 1.18, st, 0, (0, math.atan2(9.2 / n, .9) * (1 if i % 2 else -1), 0))
    boxes(B, st, .006); box(0, 8, 6.1, 16, 40, .1, dk, 0); area(0, 22, 3, 5200, "#dbe6ff", 7, (0, 0, .5)); area(0, -3, 5, 130, "#cfdaff", 4, (0, 4, 1)); cam((0, -3.9, 1.75), (0, 3, 2.0), 27)

def sports():
    """An empty stand under floodlights: rows of seats rising on both sides, a rail, haze in the beams."""
    se, se2 = g("se", "#6a6a72", .4, coat=.4), g("se2", "#8c8c94", .4, coat=.4); st = g("st", "#4e4e55", .7, col2="#5c5c64", scale=3); fl = g("fl", "#3c3c42", .8, col2="#4a4a51", scale=14, bump=.3); mt = g("mt", "#a2a2a8", .3, 1); li = mat("li", "#ffffff", emit="#f4f8ff", power=22); dk = g("dk", "#17171b", .9)
    box(0, 10, -.05, 30, 40, .1, fl, 0); A, B_, S_ = [], [], []
    for s in (-1, 1):
        for r_ in range(14):
            x = 3.3 + r_ * .62; z = .5 + r_ * .36; S_.append((x * s, 9, z / 2, .62, 34, z))
            for i in range(66):
                y = -3.4 + i * .5
                if i % 13 == 12: continue
                t = B_ if (i // 13 + r_ // 5) % 2 else A; t += [((x + .02) * s, y, z + .17, .3, .42, .05), ((x + .19) * s, y, z + .4, .05, .42, .42)]
        S_.append((2.95 * s, 9, .5, .12, 34, 1.0)); cyl(2.95 * s, 9, 1.18, .025, 34, mt, rot=along, v=10); [cyl(2.95 * s, -3 + i * 1.6, 1.08, .02, .24, mt, v=8) for i in range(20)]
        box(13.2 * s, 9, 4, .3, 36, 8, dk, 0)
        for y in (3.0, 10.0):                                                                              # a floodlight mast on the back row
            x = 7.7 * s; cyl(x, y, 5.6, .09, 5.5, mt); box(x, y, 8.2, 1.7, .12, 1.0, dk, .02); [cyl(x - .62 + a * .31, y - .1, 7.85 + b * .35, .12, .06, li, rot=flat, v=20) for a in range(5) for b in range(3)]; area(x, y - .4, 8.0, 900, "#eef4ff", 1.2, (1.5 * s, 4, 0))
    boxes(A, se, .01); boxes(B_, se2, .01); boxes(S_, st)
    n = 20; S_ = []
    for r_ in range(10):
        z = .8 + r_ * .42; y = 19 + r_ * .7; box(0, y, z / 2, 22, .7, z, st, 0)
        A2 = [(x * .5, y, z + .2, .42, .3, .05) for x in range(-20, 21)] + [(x * .5, y + .2, z + .42, .42, .05, .42) for x in range(-20, 21)]; boxes(A2, se if r_ % 4 else se2)
    box(0, 40, 10, 120, .1, 60, mat("sky", "#000000", 1, emit="#3c465c", power=.35), 0); area(0, 6, 9, 500, "#dfe9ff", 6, (0, 6, 0)); area(0, -4, 5, 140, "#e6eeff", 4, (0, 5, 1)); cam((0, -3.9, 2.0), (0, 3, 2.15), 27)

def cards():
    """A card salon: heavy curtains tied back, tall panelling, wall lights and a chandelier, a buttoned bench."""
    vl = g("vl", "#55555b", .8, sheen=.8, col2="#626268", scale=3); wd = g("wd", "#4c4c50", .35, coat=.5, col2="#59595e", scale=2.2, stretch=(4, 4, .5)); gd = g("gd", "#b2b2b2", .28, 1); wl = g("wl", "#3e3e43", .8, col2="#48484e", scale=1.6); fl = g("fl", "#303035", .9, col2="#3d3d43", scale=16, bump=.3); lt = g("lt", "#4a4a4f", .4, coat=.3); dk = g("dk", "#1a1a1d")
    box(0, 5, -.05, 14, 24, .1, fl, 0); box(0, 7.6, 3, 14, .2, 7, wl, 0); box(0, 5, 5.6, 14, 24, .1, dk, 0)
    box(0, 7.45, .8, 14, .1, 1.6, wd, 0); box(0, 7.4, 1.64, 14, .2, .1, wd, .02); box(0, 7.4, 5.0, 14, .3, .24, wd, .04); box(0, 7.3, 4.8, 14, .1, .06, gd, .01)
    for i in range(-6, 7): box(i * 1.05, 7.38, .85, .84, .05, 1.1, wd, .03); box(i * 1.05, 7.35, .85, .66, .05, .9, wl, .02); 
    for i in range(-3, 4):
        x = i * 2.1; [box(x + a, 7.45, 3.2, .05, .06, 2.7, gd, .01) for a in (-.85, .85)]; [box(x, 7.45, 3.2 + a, 1.75, .06, .05, gd, .01) for a in (-1.35, 1.35)]
    def drape(x0, x1, y, s):
        rows = []
        for j in range(41):
            z = 5.2 * (1 - j / 40); k = max(0, 1 - abs(z - 1.55) / 1.5) ** 1.4 if z > 1.55 else max(.0, 1 - (1.55 - z) / 2.6); out = x1 if s > 0 else x0; row = []
            for i in range(121):
                u = i / 120; x = x0 + (x1 - x0) * u; x = x + (out - x) * .62 * k; row.append((x, y + .09 * math.sin(u * 2 * pi * 11 + .4 * math.sin(z * 1.7)) * (1 - .35 * k) + .05 * math.sin(u * 23), z))
            rows.append(row)
        sheet(rows, vl); c = (x1 if s > 0 else x0) - s * (x1 - x0) * .19; torus(c, y, 1.55, .3, .045, gd, (0, 0, 0), flat=1.4); lathe(c - s * .24, y - .16, .95, [(0, 0), (.07, .02), (.05, .34), (.07, .4), (.02, .48)], gd)
    for s in (-1, 1):
        drape(*((2.4, 4.9) if s > 0 else (-4.9, -2.4)), 3.2, s); drape(*((1.8, 4.6) if s > 0 else (-4.6, -1.8)), 6.2, s)
        # a buttoned bench and a small table
        bx = 3.3 * s; box(bx, 1.7, .3, 1.7, .8, .34, lt, .08); box(bx, 1.98, .82, 1.75, .24, .75, lt, .1); [sph(bx - .65 + i * .26, 1.85, .7 + j * .24, .018, gd, seg=10) for i in range(6) for j in range(2)]; [cyl(bx + a * .75, 1.7 + b * .3, .07, .03, .14, gd, v=12) for a in (-1, 1) for b in (-1, 1)]
        lathe(2.45 * s, 1.0, 0, [(.24, 0), (.24, .03), (.05, .08), (.04, .58), (.3, .62), (.3, .67), (0, .67)], wd); lathe(2.45 * s, 1.0, .67, [(.1, 0), (.1, .02), (.025, .05), (.02, .3)], gd); lampat(2.45 * s, 1.0, 1.05, .09, 40); lathe(2.45 * s, 1.0, .96, [(.2, 0), (.12, .22)], g("shd", "#c8c0b0", .9, emit="#ffd8a0", power=1.2))
        for x in (3.15,): box(x * s, 7.36, 3.1, .16, .06, .5, gd, .02); [(tube([(x * s, 7.3, 2.95), (x * s + a * .2, 7.12, 2.9), (x * s + a * .22, 7.1, 3.06)], .015, gd), lampat(x * s + a * .22, 7.1, 3.14, .045, 30)) for a in (-1, 1)]
        cx = 2.1 * s; cy = 4.6                                                                    # a chandelier either side
        cyl(cx, cy, 5.0, .015, 1.2, gd, v=8)
        for r_, z, n in ((.62, 4.0, 10), (.36, 4.32, 6)): torus(cx, cy, z, r_, .02, gd, v=48); [lampat(cx + r_ * math.cos(2 * pi * i / n), cy + r_ * math.sin(2 * pi * i / n), z + .13, .035, 6) for i in range(n)]
        area(3.2 * s, .4, 5.2, 170, "#ffe2b8", 1.4, (3.5 * s, 3.3, 1.8)); area(3.6 * s, 5, 5.3, 140, "#ffe2b8", 1.2, (3.4 * s, 6.4, 2.4))
    area(0, -3, 5, 150, "#dfe4ff", 4, (0, 4, 1.4)); cam((0, -3.9, 1.85), (0, 3, 1.95), 27)

def strategy():
    """A commander's tent at night: striped canvas on poles, lanterns, travelling chests, racks of rolled maps."""
    cv, cv2 = g("cv", "#85858a", .9, col2="#95959b", scale=5, bump=.15), g("cv2", "#606066", .9, col2="#6c6c73", scale=5, bump=.15); wd = g("wd", "#55555a", .45, coat=.3, col2="#636369", scale=3, stretch=(1, 1, .3)); gd = g("gd", "#a9a9a9", .32, 1); fl = g("fl", "#3b3b40", .95, col2="#4a4a50", scale=9, bump=.3); rg = g("rg", "#5a5a61", .95, col2="#6b6b73", scale=12); pp = g("pp", "#b8b8b6", .8); lt = g("lt", "#3a3a3f", .5)
    box(0, 6, -.05, 16, 30, .1, fl, 0); box(0, 5, .01, 5.6, 14, .03, rg, .01); box(0, 5, .015, 5.2, 13.6, .03, fl, .01)
    n = 44
    for k in range(n):
        y0, y1 = -4 + k * .46, -4 + (k + 1) * .46; m = cv if k % 2 else cv2; sag = lambda y: .1 * math.cos((y + .6) * 2 * pi / 3.2)
        for s in (-1, 1): sheet([[(s * x, y, z + sag(y) * w) for x, z, w in ((0, 5.9, .3), (1.5, 5.0, 1), (3.0, 4.15, 1), (4.35, 3.45, .3), (4.4, 3.2, 0), (4.75, 1.6, 0), (4.95, 0, 0))] for y in (y0, y1)], m)
    for k in range(6):
        y = -.6 + k * 3.2
        for s in (-1, 1):
            cyl(3.55 * s, y, 1.95, .06, 3.9, wd, v=20); [cyl(3.55 * s, y, z, .072, .07, gd, .01, v=24) for z in (.5, 1.9, 3.3)]; sph(3.55 * s, y, 3.95, .09, gd, seg=16); tube([(3.55 * s, y, 3.85), (0, y, 5.75)], .045, wd)
            tube([(3.55 * s, y, 2.7), (3.2 * s, y - .1, 2.72)], .02, gd); lampat(3.2 * s, y - .1, 2.42, .065, 42); lathe(3.2 * s, y - .1, 2.28, [(.13, 0), (.13, .03), (.1, .04)], gd); lathe(3.2 * s, y - .1, 2.55, [(.13, 0), (.06, .1), (.02, .16)], gd); boxes([(3.2 * s + a * .1, y - .1 + b * .1, 2.43, .012, .012, .28) for a in (-1, 1) for b in (-1, 1)], gd)
    cyl(0, 6, 5.8, .06, 24, wd, rot=along)
    for s in (-1, 1):
        for (x, y, w, d, h, z) in ((3.0, 1.0, 1.15, .7, .55, 0), (3.1, 1.05, .95, .6, .4, .55), (2.95, 3.9, 1.2, .7, .6, 0)):
            box(x * s, y, z + h / 2 + .02, w, d, h, wd, .02); boxes([(x * s + a * (w / 2 - .06), y - d / 2, z + h / 2, .1, .02, h) for a in (-1, 1)] + [(x * s, y - d / 2 - .005, z + q, w, .02, .05) for q in (.05, h - .03)] + [(x * s, y - d / 2 - .01, z + h * .62, .14, .03, .14)], gd, .004); boxes([(x * s + a * w * .22, y - d / 2 - .01, z + h / 2, .07, .02, h) for a in (-1, 1)], lt)
        lathe(2.35 * s, 1.9, 0, [(.2, 0), (.24, .5), (.25, .52), (.23, .52), (.19, .03)], wd); [cyl(2.35 * s + R.uniform(-.1, .1), 1.9 + R.uniform(-.1, .1), .62 + R.uniform(0, .16), .035, R.uniform(.9, 1.2), pp, .005, (R.uniform(-.12, .12), R.uniform(-.14, .14), 0), 16) for _ in range(8)]
    area(0, 17, 3, 900, "#c9d8ff", 3, (0, 0, 1)); area(0, -3, 4.5, 120, "#dfe6ff", 4, (0, 4, 1)); cam((0, -3.9, 1.75), (0, 3, 2.0), 27)

if __name__ == "__main__":
    n, out = sys.argv[1:3]; SM = int(sys.argv[3]) if len(sys.argv) > 3 else 40; K = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
    reset(int(1920 * K), int(1200 * K), SM, exposure=.35); base(); globals()[n](); save(out)
