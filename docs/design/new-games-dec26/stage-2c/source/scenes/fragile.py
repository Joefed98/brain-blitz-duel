"""Fragile: glass globes full of light over a dark hall. Straight on."""
from lib import *; from parts import *
HUE = {0: "#22d6ff", 1: "#9a5cff", 2: "#ff4fc4", 3: "#3dff8f"}
def globe(e, z=0.0, seed=1):
    r = e["r"] / 10; p = P(e["x"], e["y"], z); full = e["f"] >= 1; col = "#ffb52e" if full else HUE[e["hue"]]; gl = mat("glb", "#ffffff", 0, .01, glass=1.0, ior=1.18); ball(r, gl, p, None, 5)
    if e["f"] > .02:
        import bmesh; o = ball(r * .90, mat("liq" + col, col, 0, .15, col, .75 if full else .22, coat=.8), p, None, 5)
        if not full:
            me = o.data; bm = bmesh.new(); bm.from_mesh(me); h = r * .9 * (2 * e["f"] - 1); n = Vector((math.sin(seed * 2.1) * .16, 1, .12)).normalized(); c = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * h, plane_no=n, clear_outer=True); ed = [q for q in c["geom_cut"] if isinstance(q, bmesh.types.BMEdge)]; bmesh.ops.contextual_create(bm, geom=ed); bm.to_mesh(me); bm.free()
    point(p + Vector((0, 0, 3)), (700 if full else 260 * e["f"]) + 5, tuple(hexc(col)), .6)
def ring(rx, w):
    gd = mat("gd", "#e0a83c", 1, .2, wear=.06); st = mat("st", "#8d97b4", 1, .30, wear=.12); em = mat("rg", "#000000", 0, .4, "#ffcf5a", 9); c = P(rx, 82, 0); W_ = w / 10; dk = mat("dk", "#2b3148", .9, .42, wear=.1)
    for y, m, h in ((1.0, st, .5), (-1.0, st, .5), (0, dk, 1.3)): [box(((a + b) / 2, c.y + y * .8, -.8), (abs(b - a), h, .8), m, .12) for a, b in ((-20, c.x - W_ - .7), (c.x + W_ + .7, 20)) if b > a]
    for q in range(-9, 10):
        x = q * 2.1
        if abs(x - c.x) > W_ + 1.4: ball(.18, gd, (x, c.y, -.3), None, 2)
    g = grp(c, (1.22, 0, 0)); torus(W_ + .1, .42, gd, par=g, n=96, k=20); torus(W_ - .30, .12, em, (0, 0, .12), par=g, n=96); torus(W_ + .1, .1, em, (0, 0, .46), par=g, n=96)
    for q in range(12): t = q * math.pi / 6; box((math.cos(t) * (W_ + .55), math.sin(t) * (W_ + .55), 0), (.6, .5, .5), st, .08, g, (0, 0, t))
    for a in (-1, 1): box((c.x + a * (W_ + .9), c.y, 0), (1.0, 2.8, 1.6), gd, .2); box((c.x + a * (W_ + .9), c.y, .85), (.3, 1.6, .1), em, .03)
def hall(red=False):
    r = random.Random(6); a = mat("pan", "#2c3a70", .7, .34, bump=.06, scale=.8, wear=.16); b = mat("pan2", "#222d5c", .7, .38, bump=.06, scale=.8, wear=.16); rb = mat("ribw", "#46527e", 1, .3, wear=.1); em = mat("hl", "#000000", 0, .4, "#ff3050" if red else "#3a6bff", 2.4); dim = mat("hl2", "#000000", 0, .4, "#ff3050" if red else "#7a4aff", 1.2)
    box((0, 0, -8), (60, 100, .4), mat("bk", "#05070f", .3, .6), 0)
    for i in range(5):
        for j in range(8): x, y = (i - 2) * 8.4, (j - 3.5) * 10.6; box((x, y, -7), (8.0, 10.2, .8), a if (i + j) % 2 else b, .3); [cyl((x + q * 3.4, y + w * 4.4, -6.6), (x + q * 3.4, y + w * 4.4, -6.3), .18, rb, n=8) for q in (-1, 1) for w in (-1, 1)]
    gt = mat("grl", "#0a1024", .7, .5); fanm = mat("fan", "#222c55", .95, .3, wear=.1)
    for q, y in ((-1, 12), (1, -3), (-1, -18), (1, 24)):
        c = Vector((q * 8.4, y + 1, -6.4)); lathe([(3.6, 0), (3.6, .5), (3.1, .7), (3.1, 0)], fanm, 48, None, c); lathe([(3.1, .05), (.1, .05)], gt, 48, None, c); [plate([(math.cos(t) * .5, math.sin(t) * .5), (math.cos(t + .1) * 3, math.sin(t + .1) * 3), (math.cos(t + .55) * 3, math.sin(t + .55) * 3), (math.cos(t + .5) * .5, math.sin(t + .5) * .5)], .1, .3, fanm, .05).__setattr__("location", c) for t in [k * 1.047 for k in range(6)]]; lathe([(.7, 0), (.7, .5), (.4, .7)], rb, 24, None, c)
    for y in (-26, -11, 4, 19): [cyl((q * 6.0 + k * .8, y - 5, -6.3), (q * 6.0 + k * .8, y + 5, -6.3), .22, rb, n=12) for q in (-.35, .35) for k in range(2)]
    for x in (-16.8, 16.8): cyl((x, -40, -5.6), (x, 40, -5.6), .9, rb, n=24); box((x, 0, -4.6), (.16, 60, .1), em, 0); [torus(1.05, .22, mat("dk", "#2b3148", .9, .42, wear=.1), (x, -36 + q * 9, -5.6), (math.pi / 2, 0, 0)) for q in range(9)]
    for q in range(5): y = -26 + q * 14; n = 40; [cyl((math.cos(math.pi * k / n) * 14, y + math.sin(math.pi * k / n) * 5, -6.2), (math.cos(math.pi * (k + 1) / n) * 14, y + math.sin(math.pi * (k + 1) / n) * 5, -6.2), .26, rb, n=10) for k in range(n)]; [box((math.cos(math.pi * k / 10) * 13.2, y + math.sin(math.pi * k / 10) * 4.4, -6.1), (.5, .16, .1), dim, 0, None, (0, 0, math.pi * k / 10 + 1.57)) for k in range(1, 10)]
def deck(q=None, n=0):
    st = mat("st", "#8d97b4", 1, .30, wear=.12); dk = mat("dk", "#2b3148", .9, .42, wear=.1); hot = mat("fl", "#000000", 0, .5, "#ff3020", 5); gd = mat("gd", "#e0a83c", 1, .2, wear=.06); y = P(0, 754).y; box((0, y - 3, 0), (40, 5, 5), dk, .3); box((0, y - .2, 2.2), (40, .5, 1.2), st, .12); [box((x, y - .15, 2.9), (4.4, .16, .1), hot, 0) for x in (-16.6, -11.4, -6.4, 6.4, 11.4, 16.6)]
    [cyl((-19 + k * 1.9, y, 1.4), (-19 + k * 1.9, y + 1.15, 1.4), .34, st, n=8, r2=.02) for k in range(21) if abs(-19 + k * 1.9) > 4.6]
    plate([(-4.6, y - 3.6), (4.6, y - 3.6), (4.0, y + .3), (2.8, y + .9), (-2.8, y + .9), (-4.0, y + .3)], 1.6, 3.6, st, .25); torus(2.7, .3, gd, (0, y + .2, 3.4), (1.25, 0, 0))
    point((0, y + 3, 9), 200, (1, .85, .6), 1); area((0, y - 6, 16), (0, y, 3), 10, 420, (1, .85, .65))
    if q: globe(dict(x=195, y=748, r=q["r"], hue=q["hue"], f=0), 4.4, 3)
def shard(p, R, n, seed, m):
    r = random.Random(seed)
    for q in range(n):
        t = r.uniform(0, 6.28); d = R * math.sqrt(r.random()); c = p + Vector((math.cos(t) * d, math.sin(t) * d, r.uniform(-1, 2))); z = r.uniform(.25, .9); o = obj("sh", [(0, 0, 0), (z, .1, 0), (z * .4, z * .8, .05), (z * .3, z * .3, .08)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], m); o.location = c; o.rotation_euler = (r.random() * 6, r.random() * 6, r.random() * 6)
def run(f, s):
    reset(28, 2, False); bpy.context.scene.cycles.transmission_bounces = 8; world((.04, .05, .12), 1.0, (.16, .16, .34)); cam_ortho(); sun((.4, -.6, -.7), 1.2, (1, .88, .76), .1); area((-24, 24, 18), (0, 5, 0), 18, 6500, (.45, .6, 1)); area((26, -22, 16), (0, -8, 0), 16, 4200, (.9, .35, .9)); hall(f == "loss")
    rx = 195 + math.sin(s["t"] * s["w"] + s["ph"]) * s["o"]["move"]; ring(rx, s["o"]["ring"]); q = s["q"][s["qi"]] if s["qi"] < len(s["q"]) else None; deck(q)
    gl = s["gl"]
    if f == "win": gl = [dict(x=rx, y=150, r=26, hue=0, f=1)]
    for k, e in enumerate(gl): globe(e, 0, k + 1)
    if f == "loss":
        gs = mat("gshard", "#bfe6ff", 0, .02, "#35e0ff", .4, glass=.8, coat=1); y = P(0, 736); shard(Vector((-6, y.y + 1.5, 2)), 4.5, 60, 2, gs); shard(Vector((8, y.y + 1.0, 2)), 4, 50, 5, gs); shard(Vector((1, y.y + 7, 2)), 6, 36, 8, gs)
