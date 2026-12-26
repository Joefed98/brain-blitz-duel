from lib import *; from parts import *
def robot(kind):
    """one little marcher facing down the screen; built once, then copied"""
    c = dict(r="#ff2f4a", b="#a04dff", i="#d9b26a")[kind]; m = dress(c); g = grp((0, 0, 0), (0, 0, 0), 1); st = m["st"]; dk = m["dk"]
    box((0, 0, 1.15), (1.25, .85, 1.15), m["pt"] if kind != "i" else st, .16, g); box((0, -.46, 1.3), (.5, .1, .5), m["em"], .03, g); box((0, -.05, 2.05), (.85, .75, .62), st, .14, g); box((0, -.45, 2.1), (.62, .1, .17), m["em"], .03, g)
    for a in (-1, 1): box((a * .85, -.1, 1.1), (.34, .5, 1.1), dk, .1, g); ball(.32, st, (a * .82, 0, 1.6), g, 3); box((a * .34, -.16 * a, .3), (.4, .55, .75), dk, .09, g)
    cyl((.25, .2, 2.3), (.25, .2, 2.9), .04, st, g, 8)
    if kind == "b": [cyl((a * .85, -.2, 1.0), (a * .85, -1.2, 1.0), .2, st, g, 16) for a in (-1, 1)]; [cyl((a * .4, .3, 2.2), (a * .7, .35, 3.0), .13, m["em"], g, 12, .03) for a in (-1, 1)]
    if kind == "i":
        cv = mat("cover", "#c9a25a", .1, .55, coat=.3); lathe([(1.35, 0), (1.45, .5), (1.32, 1.7), (.9, 2.5), (.25, 2.85)], cv, 24, g); [torus(r, .09, mat("rub", "#2a2016", 0, .8), (0, 0, z), par=g, n=28, k=8) for r, z in ((1.46, .5), (1.34, 1.7))]
    return g
def copy(g, p, s, tilt, yaw=0, lay=None):
    o0 = grp(p, (tilt, 0, 0), s); y = grp((0, 0, 0), (0, 0, yaw), 1); y.parent = o0
    if lay is not None: y.rotation_euler = lay
    for c in g.children: n = c.copy(); bpy.context.collection.objects.link(n); n.parent = y
def run(f, s):
    reset(36, 2, False); world((.12, .16, .34), 1.5, (.16, .20, .42)); cam_ortho(); TL = .82
    sun((.35, -.5, -.8), 4.2, (.70, .80, 1), .2); area((0, 44, 22), (0, 20, 0), 34, 15000, (.35, .5, 1)); area((-30, -20, 18), (0, -10, 0), 20, 9000, (.75, .35, 1)); area((26, -34, 14), (0, -30, 0), 14, 7000, (1, .62, .3))
    if s.get("cloud"): c = s["cloud"]; point(P(c["x"], c["y"] + 26, 9), 16000, (.55, .75, 1), 1.2)
    if f == "win": point(P(195, 330, 12), 9000, (.55, .75, 1), 2)
    wet = mat("wet", "#34416e", .45, .26, coat=1, bump=.22, scale=1.1, wear=.18); jn = mat("jn", "#070a14", .2, .7); r = random.Random(4); box((0, 0, -1.6), (42, 82, 1), jn, 0)
    for j in range(18):
        for i in range(-1, 9): w = 5.1; x = -20 + i * w + (j % 2) * w / 2; box((x, 40 - j * 4.75, -1.0 + r.uniform(-.05, .05)), (w - .16, 4.6, .5), wet, .14, rot=(r.uniform(-.02, .02), r.uniform(-.02, .02), 0))
    pro = {k: robot(k) for k in "rbi"}
    for q in pro.values(): q.location = (0, 200, 0)
    bpy.context.view_layer.update()
    for q in s["rs"]:
        if -15 < q["y"] < 720: copy(pro[q["k"]], P(q["x"], q["y"] + 8, .2), dict(r=1.22, b=1.8, i=1.12)[q["k"]], TL, .25 * math.sin(q["ph"]))
    if f in ("win", "loss"):
        for k in range(30 if f == "win" else 9):
            x = 24 + r.random() * 342; y = (150 + r.random() * 430) if f == "win" else 120 + r.random() * 300; copy(pro["b" if k % 11 == 0 else "r"], P(x, y, .5), 1.5 if k % 11 == 0 else 1.0, TL, 0, (r.choice((-1.5, 1.5)), r.uniform(-.3, .3), r.random() * 6.28))
    if f == "loss":
        for k in range(16): copy(pro["b" if k % 5 == 0 else "r"], P(195 + (k % 4 - 1.5) * 34 + r.uniform(-8, 8), 640 + (k // 4) * 32, 2 + k * .02), 1.65 if k % 5 == 0 else 1.05, TL, r.uniform(-.3, .3))
    # the gate: a wall with two towers across the bottom, lit from inside
    m = dress("#22d6ff"); wl = mat("wall", "#59658f", .7, .4, bump=.2, scale=1.5, wear=.12); y = P(0, 742).y; brk = f == "loss"; warm = mat("warm", "#000000", 0, .5, "#ff5a2a" if brk else "#ffb84a", 6)
    for a in (-1, 1):
        box((a * 13.4, y - 2.0, 1), (13, 8, 4), wl, .25)
        for q in range(5): box((a * (8 + q * 2.6), y + 2.3, 2), (1.5, 1.5, 3), wl, .15)
        for q in range(3): box((a * (9.6 + q * 3.4), y - 1.5, 3.1), (1.0, 2.4, .2), warm, .1)
        lathe([(3.1, 0), (3.1, 3), (3.6, 3.3), (3.6, 4.2), (2.9, 4.5)], m["dk"], 40, None, (a * 5.6, y, 0)); torus(3.0, .1, m["em"] if not brk else warm, (a * 5.6, y, 4.4)); cyl((a * 5.6, y, 4.4), (a * 5.6, y, 7), .9, m["st"], n=24, r2=.3); ball(.85, m["em"] if not brk else warm, (a * 5.6, y, 5.2), None, 3)
    if not brk:
        for a in (-1, 1): box((a * 1.42, y - 1, 1.6), (2.7, 7, 1.2), m["st"], .16); [box((a * 1.42, y - 3.4 + q * 2.2, 2.25), (2.2, .32, .3), m["gd"], .06) for q in range(3)]; box((a * .22, y - 1, 2.3), (.16, 6.4, .12), m["em"], .02)
    else:
        for a in (-1, 1): box((a * 3.6, y - 2.2, 2.6), (2.7, 6.4, 1.0), m["st"], .16, rot=(.3, a * .5, a * .7)); box((a * 1.2, y + 3, 1.6), (1.6, 1.2, 1), wl, .16, rot=(.6, .4, a))
    quick(18)
