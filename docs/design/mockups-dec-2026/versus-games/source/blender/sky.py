"""Spitfire: two charged prop fighters in a storm at sunset, seen from the side. python sky.py play win loss tv s1 .. s6"""
from vs import *
NAME = "sky"; SM = (520, 1056)
# ---- the plane: ours, not any real one. A twin tail boom, a short cranked wing, a ring of charge round the prop.
def body_shape(L, R, u=40):
    """A fuselage lofted along x from (x, half width, half height, centre z) rings."""
    V_, F_ = [], []
    for x, w, h, z in L:
        for i in range(u): a = i * tau / u; c, s_ = math.cos(a), math.sin(a); V_.append((x, w * abs(c) ** .86 * (1 if c > 0 else -1), z + h * abs(s_) ** .86 * (1 if s_ > 0 else -1)))
    n = len(L)
    for j in range(n - 1):
        for i in range(u): F_.append((j * u + i, j * u + (i + 1) % u, (j + 1) * u + (i + 1) % u, (j + 1) * u + i))
    F_ += [tuple(range(u))[::-1], tuple(range((n - 1) * u, n * u))]; return make((R, "loft"), V_, F_, True)
def wing(P, t, key):
    """A tapered slab with a rounded nose: P is a list of (y, x front, x back, z)."""
    V_, F_ = [], []; prof = [(0, 0), (.04, .55), (.16, .95), (.35, 1), (.7, .55), (1, .06), (1, -.06), (.7, -.45), (.35, -.7), (.16, -.7), (.04, -.45)]; u = len(prof)
    for y, a, b, z in P:
        for f, h in prof: V_.append((a + (b - a) * f, y, z + h * t * abs(a - b)))
    for j in range(len(P) - 1):
        for i in range(u): F_.append((j * u + i, (j + 1) * u + i, (j + 1) * u + (i + 1) % u, j * u + (i + 1) % u))
    F_ += [tuple(range(u)), tuple(range((len(P) - 1) * u, len(P) * u))[::-1]]; return make((key, "wing"), V_, F_, True)
LOOK = {"captain": ("#20242f", YOU, "#ffffff", YOU), "farad": ("#c0172f", "#1a1d28", "#ffd6dc", RIV)}
def plane(d, at, pitch=0, roll=0, s=1.0, yaw=0, fire=0, pilot=True, hurt=0, back=False, who_=None):
    """Nose along +x; back turns it to fly left. pitch lifts the nose."""
    c, trim, lite, g = LOOK[d]; e = empty(at, (0, 0, 0)); e.rotation_mode = "QUATERNION"; e.scale = (s,) * 3
    q = Quaternion((0, 0, 1), math.pi if back else 0) @ Quaternion((0, 0, 1), yaw) @ Quaternion((0, 1, 0), -pitch) @ Quaternion((1, 0, 0), roll); e.rotation_quaternion = q
    m = mat(c, .24, .35, coat=1, var=.10, vs=2); t = mat(trim, .28, .3, coat=1); st = mat("#a8b4c8", .2, .95); k = mat("#0c0f18", .4, .5)
    put = lambda o: setattr(o, "parent", e) or o
    put(obj(body_shape([(1.95, .20, .20, 0), (1.90, .33, .33, 0), (1.5, .42, .43, 0), (.9, .44, .47, .0), (.1, .42, .46, .02), (-.7, .32, .36, .05), (-1.5, .20, .24, .10), (-2.15, .08, .12, .15)], "fus"), m)); put(obj(body_shape([(1.96, .30, .30, 0), (1.86, .372, .372, 0), (1.62, .428, .435, 0), (1.58, .43, .438, 0)], "cowl"), t))
    put(obj(torus(.31, .05, 60, 12), glow(g, 6), (1.93, 0, 0), (0, math.pi / 2, 0))); put(obj(lathe([(0, .46), (.07, .42), (.17, .22), (.21, 0), (0, 0)], 40), t, (1.95, 0, 0), (0, math.pi / 2, 0)))
    dsk = put(obj(cyl(.98, .01, .001, 72), ghost(mix(g, "#ffffff", .6), .5, .13), (2.12, 0, 0), (0, math.pi / 2, 0))); dsk.visible_shadow = False; rg = put(obj(torus(.98, .012, 90, 6), glow(g, 3), (2.12, 0, 0), (0, math.pi / 2, 0)))
    for a in range(4): b = put(obj(blob(1, 1, 16, 8), ghost("#ffffff", .7, .26), (2.12, .5 * math.cos(a * tau / 4 + .4), .5 * math.sin(a * tau / 4 + .4)), (a * tau / 4 + .4, 0, 0), s=(.02, .48, .12))); b.visible_shadow = False
    for y in (-1, 1):
        W = [(0, .95, -.55, -.16), (y * .55, .98, -.52, -.30), (y * 1.35, .72, -.42, -.16), (y * 2.15, .30, -.34, .02), (y * 2.32, .05, -.30, .07)]; put(obj(wing(W, .11, ("w", y)), m)); put(obj(wing([(y * 1.75, .54, -.40, -.066), (y * 2.15, .31, -.35, .022), (y * 2.34, .06, -.31, .072)], .125, ("tip", y)), t))
        for o in (.72, .98): put(obj(cyl(.035, .55, .005, 14), k, (.98 - (o - .72) * .3, y * o, -.25 + (o - .72) * .2), (0, math.pi / 2, 0)))
        if fire: put(obj(blob(1, 1, 20, 12), glow("#fff2c4", 22), (1.75, y * .85, -.24), s=(.30, .09, .09)))
        put(obj(blob(1, 1, 14, 10), glow(g, 14), (-.05, y * 2.34, .06), s=(.12, .035, .035)))
        put(obj(wing([(0, -1.45, -2.10, .12), (y * .75, -1.72, -2.12, .16), (y * .86, -1.85, -2.10, .17)], .09, ("tp", y)), t))
    fin = put(obj(wing([(0, -1.30, -2.18, 0), (.62, -1.75, -2.26, 0), (.80, -1.95, -2.24, 0)], .09, "fin"), t, (0, 0, .16), (math.pi / 2, 0, 0)))
    glass = mat("#dff0ff", .03, coat=1, alpha=.09, emit="#cfe6ff", ek=.05); put(obj(blob(1, 1, 40, 24), glass, (.02, 0, .46), s=(.72, .33, .50))); put(obj(torus(1, .045, 60, 8), st, (.02, 0, .46), s=(.72, .34, .4)))
    if pilot: person(who_ or d, (-.10, 0, -.26), math.pi / 2, "pilot", None, s=.66, fine=max(FN, 1.6), parent=e)
    lamp_ = light("POINT", (.25, 0, .80), (0, 0, 0), 7 * s * s, "#ffffff", .1); lamp_.parent = e
    if d == "captain":  # the bolt on the side and the wings
        B = [(.10, .5), (-.28, -.06), (-.05, -.06), (-.16, -.5), (.28, .10), (.05, .10), (.26, .5)]
        for y in (-1, 1): put(obj(plate([(x * .62, z * .62) for x, z in B], 0, .012, key=("pb",)), glow(YOU, 2.4), (-.72 + .1, y * .345, .05), (math.pi / 2, 0, 0 if y < 0 else math.pi)))
    else:
        for y in (-1, 1): put(obj(box(.80, .012, .075, 0), mat(lite, .4), (-.75, y * .350, .13), (0, -.03, y * .13))); put(obj(box(.66, .012, .055, 0), mat(lite, .4), (-.75, y * .345, .0), (0, -.03, y * .13)))
    return e
def trail(P, c, w=.10, a=.5, k=2.0):
    P = [V(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; S_ = []  # through every point, with no corners
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, 14, endpoint=False): a0, a1, a2, a3 = Q[i - 1:i + 3]; S_.append(.5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t ** 2 + (3 * a1 - a0 - 3 * a2 + a3) * t ** 3))
    P = S_ + [P[-1]]; n = len(P); o = obj(tube([tuple(p) for p in P], [w * (.12 + .88 * (i / (n - 1))) for i in range(n)], 10, 1), ghost(c, k, a)); o.visible_shadow = False; return o
def tracer(a, b, n=7, c="#fff0b8", seed=1):
    r = np.random.default_rng(seed); a, b = V(a), V(b); d = (b - a)
    for i in range(n): t = (i + r.uniform(0, .5)) / n; p = a + d * t + V((0, r.uniform(-.2, .2), r.uniform(-.10, .10))); obj(tube([p, p + d.normalized() * .8], [.012, .045], 8, 1), glow(c, 18))
def puff(at, w, h, seed, tint="#fff1ea", rim="#ff8f6a", ek=.10, dep=1.0):
    """A cumulus, built of balls melted together: the party games' own cloud maker, finer."""
    import props as PR
    m = mat(tint, 1, emit=rim, ek=ek, sss=.35); q = np.random.default_rng(seed); key = ("pf", seed)
    from bk import MESH
    if key not in MESH:
        mb = bpy.data.metaballs.new("m"); mb.resolution = mb.render_resolution = .055; mb.threshold = .55; o = bpy.data.objects.new("mb%d" % seed, mb); C.scene.collection.objects.link(o)
        for i in range(13): x = -1 + 2 * i / 12; big = (1 - x * x) ** .6; e = mb.elements.new(); e.co = (x, q.uniform(-.12, .12), q.uniform(0, .14) + .10 * big); e.radius = .26 + .20 * big
        for i in range(44): x = q.uniform(-.86, .86); big = (1 - (x / .95) ** 2) ** .7; e = mb.elements.new(); e.co = (x, q.uniform(-.28, .22), q.uniform(.15, .80) * big); e.radius = q.uniform(.12, .27)
        C.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); MESH[key] = me
    o = obj(MESH[key], m, at, (0, 0, 0), 1); o.scale = (w, w * .6 * dep, h); return o
SKY = [(-1, "#20325e"), (-.28, "#5a6f9c"), (-.13, "#ffcf8a"), (-.05, "#ffb978"), (.03, "#8fa6c8"), (.12, "#2f6fae"), (.30, "#123f86"), (1, "#0a1c4c")]
DAWN = [(-1, "#3b6f8f"), (-.28, "#8fb9c9"), (-.13, "#fff0c2"), (-.05, "#ffd0c0"), (.03, "#a9dbe4"), (.12, "#4fb3cf"), (.30, "#1f86b4"), (1, "#0d5f96")]
DUSK = [(-1, "#1a1440"), (-.28, "#4b2f78"), (-.13, "#ffa58a"), (-.05, "#d8709c"), (.03, "#85529c"), (.12, "#4a3a86"), (.30, "#28225e"), (1, "#12103a")]
TINT = dict(dawn=(DAWN, "#fff6e4", "#ffd2a8", ("#ffffff", "#8fc6dc", .16)), dusk=(DUSK, "#fff2ee", "#ffb4cc", ("#cdb4f0", "#6a3fa8", .20)))
def air(size, x=0, z=0, storm=None, k=.9, sun=(-14, 60, -5), night=False, pal=None):
    """The far sky: a low sun, banks of cloud below, the sea under them; the storm ceiling when it has started down."""
    light("SUN", (-16, -20, 13), (0, 0, 0), 4.4 if not night else 1.2, TINT[pal][1] if pal else "#ffe9d2" if not night else "#9db4ff", angle=.06); light("SUN", (20, 30, 4), (0, 0, 0), 2.6 if not night else 1.4, TINT[pal][2] if pal else "#ffb070" if not night else "#7f9cff", angle=.1)
    if not night: obj(blob(1, 1, 40, 30), glow("#fff0c8", 9), sun, s=3.6); light("POINT", (sun[0] * .6, 20, sun[2]), (0, 0, 0), 9000, "#ffb070", 5)
    r = np.random.default_rng(12)
    day = TINT[pal][3] if pal else ("#ffffff", "#8094d8", .14) if not night else ("#6d7ab8", "#33407a", .16)
    for i in range(64):
        t = i / 64; y = 52 - 30 * t; w = r.uniform(3.2, 5.6) * (.8 + .5 * t); puff((r.uniform(-26, 26), y, -8.6 - 11 * t + r.uniform(-.8, .8)), w, w * r.uniform(.55, .85), 40 + i % 9, *day)
    for i in range(12): w = r.uniform(2, 4.5); puff((r.uniform(-30, 30), r.uniform(34, 50), r.uniform(-6.5, -2)), w, w * .5, 40 + i % 9, *day)
    if storm is not None:
        for i in range(44): puff((r.uniform(-12, 12), r.uniform(2.5, 5), storm + 2.2 + 9.5 * i / 44), r.uniform(2.6, 3.8), -r.uniform(1.8, 2.8), 40 + i % 5, "#2b2a52", "#1f2050", .26)
        for i in range(20): x_ = -13 + i * 1.4; o = puff((x_ + r.uniform(-.4, .4), r.uniform(.6, 4), storm + r.uniform(.5, 1.6)), r.uniform(2.2, 3.2), -r.uniform(1.6, 2.4), 40 + i % 5, "#3a3866", "#2a2a60", .30)
        for j in range(5):
            a = np.array([(-4.7, -1.2, 4.6, -7.6, 7.9)[j], .2, storm + .2]); L = [tuple(a)]
            for n in range(7): a = a + (r.uniform(-.5, .5), 0, -r.uniform(.12, .5)); L.append(tuple(a))
            obj(tube(L, [.05 * (1 - n / 8.5) for n in range(8)], 8, 1), glow("#dfe8ff", 26)); light("POINT", (L[2][0], -1.0, L[2][2]), (0, 0, 0), 260, "#aebfff", .5)
HX, HZ = 5.6, 7.0   # the phone's sky, half width and half height, in metres of model
def eyes(size=PH): return camera((0, -46, .6), (0, 0, .6), 2 * math.degrees(math.atan(HX / 46)), *size)
def scene(L, trails, clouds, size=SM, storm=None, fx=lambda: 0, sc=.92):
    """L: who, (x, z), pitch, roll, back, fire. x and z in the sky's own metres."""
    start([(w[0], "pilot") for w in L], SKY, 1.0); air(size, storm=storm)
    for i, (x, z, w) in enumerate(clouds): puff((x, .9, z), w, w * .62, 50 + i % 4, "#ffffff", "#8fa4e0", .16)
    out = {}
    for d, (x, z), pi_, ro, bk_, fi in L: plane(d, (x, 0, z), pi_, ro, sc, fire=fi, back=bk_); out["you" if d == "captain" else "rival"] = (x, 0, z)
    for c, P, w in trails: trail([(x, .15, z) for x, z in P], c, w)
    fx(); eyes(size); return out
def play(size=PH):
    return scene([("captain", (-2.75, .10), .42, .5, False, 0), ("farad", (2.75, 2.7), .62, .7, False, 0)], [("#ffd98a", [(-4.6, 3.4), (-5.2, 1.5), (-4.9, -.6), (-4.4, -.95), (-3.6, -.4)], .10), ("#ff8a9c", [(-1.6, 3.9), (-1.9, 1.6), (-.6, .1), (.9, .75), (2.1, 1.9)], .10)], [(-3.0, -2.6, 1.9), (3.1, -2.6, 1.9), (0, 4.0, 1.5)], size)
TA, TB = "#ffd98a", "#ff8a9c"
def s1(): return scene([("captain", (-3.2, 1.0), 0, 0, False, 0), ("farad", (3.2, 1.0), 0, 0, True, 0)], [(TA, [(-7, 1.0), (-5.2, 1.0), (-4.7, 1.0)], .09), (TB, [(7, 1.0), (5.2, 1.0), (4.7, 1.0)], .09)], [(-3.0, -2.6, 1.9), (3.0, -2.6, 1.9), (0, 4.2, 1.6)])
def s2(): return scene([("captain", (-1.6, 3.9), .95, .4, False, 0), ("farad", (2.3, .2), -.35, -.5, True, 0)], [(TA, [(-6, .6), (-4.2, .3), (-3.0, 1.2), (-2.3, 2.7)], .09), (TB, [(6, 1.9), (4.8, 1.5), (3.6, .8)], .09)], [(-3.0, -2.6, 1.9), (3.0, -2.6, 1.9), (1.6, 5.0, 1.6)])
def s3(): return scene([("captain", (-2.5, 2.9), -.55, .5, False, 0), ("farad", (2.4, .1), -.30, .5, False, 0)], [(TA, [(-3.0, -.4), (-5.0, 1.6), (-4.9, 3.6), (-3.7, 3.7)], .09), (TB, [(-3.4, -.2), (-1.6, 1.1), (.2, 1.0), (1.1, .5)], .09)], [(-3.0, -2.8, 1.9), (3.0, -2.8, 1.9), (.4, 5.0, 1.6)])
def s4(): return scene([("captain", (-3.0, .2), .18, .4, False, 1), ("farad", (3.1, 1.45), .30, .8, False, 0)], [(TA, [(-6, 1.8), (-5.6, .4), (-4.2, -.2)], .09), (TB, [(-1.5, 2.6), (-.6, .9), (.4, .5), (1.4, .8)], .09)], [(-3.0, -2.8, 1.9), (3.0, -2.8, 1.9), (0, 4.6, 1.6)], fx=lambda: (tracer((-1.0, 0, .45), (1.7, 0, 1.0)), hit((2.5, -.3, 1.25))))
def s5(): return scene([("captain", (3.1, -.5), .10, .6, False, 0), ("farad", (-2.7, .5), -.14, .45, False, 0)], [(TA, [(-2, 2.2), (-.8, .3), (1.0, -.75), (2.0, -.62)], .09), (TB, [(-4.6, 2.2), (-5.2, 1.2), (-4.3, .5)], .09)], [(-3.0, -2.8, 1.9), (3.0, -2.8, 1.9)], storm=4.6)
def s6(): return scene([("captain", (-2.7, 2.1), -.3, .5, False, 0), ("farad", (2.2, -.9), -.95, 1.0, False, 0)], [(TA, [(-5.8, 1.2), (-5.4, 2.6), (-4.0, 2.7)], .09)], [(-3.0, -2.8, 1.9), (3.4, -3.6, 1.9)], storm=3.7, fx=lambda: (fall([(-.2, 2.0), (.8, 1.5), (1.5, .5)]), hit((2.0, -.5, -.7), 1.5)))
def hit(p, s=1.0, seed=3):
    g = np.random.default_rng(seed); obj(blob(1, 1, 24, 16), ghost("#fff3cf", 10, .9), p, s=.24 * s).visible_shadow = False; obj(blob(1, 1, 24, 16), ghost("#ff8a1c", 3, .45), p, s=.44 * s).visible_shadow = False; light("POINT", (p[0], p[1] - .6, p[2]), (0, 0, 0), 90, "#ffb060", .3)
    for i in range(16): d = V(tuple(g.normal(0, 1, 3))).normalized(); o = obj(tube([V(p) + d * .3 * s, V(p) + d * float(g.uniform(.6, 1.25)) * s], [.035, .004], 6, 1), glow("#ffe2a0", 16)); o.visible_shadow = False
def fall(P):
    g = np.random.default_rng(5); m = mat("#4a4f66", 1, sss=.2); n = 60; L = [np.interp(np.linspace(0, len(P) - 1, n), range(len(P)), [p[k] for p in P]) for k in (0, 1)]
    for i in range(n): r = .10 + .34 * (1 - i / n); obj(blob(1, 1, 14, 10), m, (L[0][i] + g.normal(0, .07), .5 + g.normal(0, .1), L[1][i] + g.normal(0, .07)), s=float(r * g.uniform(.7, 1.1)))
def near(win_, size=PH):
    start([("captain", "pilot"), ("farad", "pilot")], SKY, 1.0 if win_ else .5); air(size, storm=None if win_ else 3.6, night=not win_)
    if win_:
        plane("captain", (.0, 0, .1), .24, .42, 1.62, yaw=-.55); trail([(-9, 3.4, -3.2), (-6, 2.8, -2.4), (-3.4, 2.0, -1.0), (-2.2, 1.6, -.6)], TA, .20, .5); sparks((0, .5, 1.2), 150, (4.4, 2, 5), size=.04)
        for x, z, w in ((-3.4, -3.4, 3.0), (3.2, -4.2, 3.2), (3.6, 4.4, 2.0)): puff((x, 4, z), w, w * .62, 51, "#ffffff", "#8fa4e0", .16)
        plane("farad", (3.6, 9, -2.9), -.9, .8, .9)
        fall([(1.6, 1.2), (2.4, .4), (3.2, -1.6)])
    else:
        plane("captain", (-.1, 0, .2), -.42, .6, 1.62, yaw=-.7); g = np.random.default_rng(5); m = mat("#39405a", 1, sss=.2)
        for i in range(90): t = i / 90; obj(blob(1, 1, 16, 10), m, (-1.5 - 3.2 * t + g.normal(0, .16), 1.4 + 2 * t, 1.6 + 3.2 * t + g.normal(0, .2)), s=float((.16 + .75 * t) * g.uniform(.7, 1.1)))
        hit((-2.0, -.9, 1.35), 1.0); linked(light("AREA", (-3, -8, 3), (0, 0, 0), 700, "#cfdcff", 2)); plane("farad", (3.0, 8, 3.2), .25, -.6, .9); trail([(-2, 8, 1.6), (0, 8, 1.7), (1.4, 8, 2.4)], TB, .14)
    camera((0, -17, .6), (0, 0, -.55), 28, *size); return dict(you=(0, 0, 1.6))
def win(): return near(True)
def loss(): return near(False)
def tv():
    start([("captain", "pilot"), ("farad", "pilot")], SKY, 1.0); air(TV, storm=5.0)
    for i, (x, z, w) in enumerate([(-6.6, -2.3, 2.2), (6.6, -2.3, 2.2), (0, -3.6, 2.6)]): puff((x, 1.4, z), w, w * .62, 50 + i, "#ffffff", "#8fa4e0", .16)
    plane("captain", (-4.3, 0, .0), .22, .45, 1.4, fire=0); plane("farad", (4.1, 0, 1.7), .42, .75, 1.4); trail([(-9.4, .15, 3.0), (-8.6, .15, .8), (-7.4, .15, -.7), (-6.2, .15, -.45)], TA, .13); trail([(-6, .15, 4.0), (-3.4, .15, 2.2), (-.6, .15, .1), (1.4, .15, .6)], TB, .13)
    camera((0, -40, .6), (0, 0, .6), 2 * math.degrees(math.atan(9.2 / 40)), *TV); return dict(you=(-4.3, 0, .0), rival=(4.1, 0, 1.7))
# ---- many pilots
import mascot as MA
PICK = dict(sam="captain", rowan="farad", jo="ohm", nkechi="amp", ali="gauss", hana="volta", bilal="amp", kit="captain", freya="gauss", bart="ohm", oskar="captain", lu="volta", dev="farad", tamsin="captain", marcus="volta", priya="farad")
def paint(id):
    """A plane in its pilot's own colour. Yours is black and gold on every screen."""
    if id == "sam": return LOOK["captain"]
    c = RIV if id == "rowan" else MA.CAST[id]["c"]; return (mix(c, "#0a0d16", .12), "#171b28", "#ffffff", c)
def many(L, size, cam, clouds, trails=1, sc=.92, storm=None, fx=lambda: 0, w=.09, pal=None):
    """L: id, (x, z), pitch, roll, back, and where it has been. Everybody has a pilot; only the near ones show it."""
    start([(PICK[q[0]], "pilot") for q in L], TINT[pal][0] if pal else SKY, 1.0); air(size, storm=storm, pal=pal); fl = TINT[pal][3] if pal else ("#ffffff", "#8fa4e0", .16)
    for i, (x, z, k) in enumerate(clouds): puff((x, 1.2, z), k, k * .62, 50 + i % 4, *fl)
    for id, (x, z), pi_, ro, bk_, P in L:
        LOOK["_"] = paint(id); plane("_", (x, 0, z), pi_, ro, sc, back=bk_, who_=PICK[id]); d = -1 if bk_ else 1
        trail([(a, .15, b) for a, b in P] + [(x - d * 2.0 * sc * math.cos(pi_), .15, z - 2.0 * sc * math.sin(pi_))], mix(LOOK["_"][3], "#ffffff", .25), w * trails, .5)
    fx(); cam(); return {q[0]: (q[1][0], 0, q[1][1]) for q in L}
def wide(hx, z, size): return camera((0, -60, z), (0, 0, z), 2 * math.degrees(math.atan(hx * (max(size) / size[0] if size[1] > size[0] else 1) / 60)) if size[1] > size[0] else 2 * math.degrees(math.atan(hx / 60)), *size)
def p8(size=PH):  # your phone in a sky of eight: you, the one you have, the one who has you, and one more going by
    return many([("sam", (-.55, .55), .22, .4, False, [(-6.0, 3.4), (-5.6, 1.2), (-4.4, .0), (-3.3, -.25)]), ("nkechi", (3.35, 2.35), .50, .7, False, [(-1.2, 4.8), (-.2, 2.6), (.8, 1.35)]), ("ali", (-4.55, -3.0), .80, .5, False, [(-1.6, -7.2), (-3.4, -7.6), (-5.4, -6.4)]), ("jo", (2.5, -4.6), -.15, -.4, True, [(8, -6.0), (6.4, -5.1), (5.0, -4.4)])], size, lambda: eyes(size), [(-3.2, 6.6, 1.7), (3.6, -1.6, 1.8), (-1.6, -5.4, 2.0)])
T8 = [("sam", (-4.6, .9), .18, .4, False, [(-10.6, 4.4), (-10.2, 2.2), (-8.4, .5)]), ("nkechi", (1.0, 2.2), .34, .7, False, [(-4.0, 4.6), (-3.4, 2.4), (-1.6, 1.3)]), ("ali", (-9.4, -1.9), .52, .5, False, [(-9.0, -5.4), (-11.4, -5.0), (-12.0, -3.8)]),
      ("rowan", (8.6, 4.2), -.30, -.5, True, [(13.6, 3.4), (12.4, 4.6), (11.0, 5.0)]), ("jo", (4.4, -2.7), .10, .5, True, [(9.8, -4.2), (8.2, -3.4), (7.0, -3.0)]), ("hana", (10.6, -1.5), .75, -.5, False, [(6.6, .4), (6.8, -1.0), (8.0, -2.8)]), ("kit", (-1.6, -4.0), -.10, .4, True, [(3.4, -4.6), (2.0, -4.3), (.8, -4.2)]), ("bilal", (-10.4, 5.3), .05, .3, False, [(-14.8, 4.4), (-13.6, 4.8)])]
def tv8(): return many(T8, TV, lambda: wide(14.0, .4, TV), [(-6.4, -4.6, 1.8), (6.8, .9, 1.7), (-5.6, 5.4, 1.8), (12.4, -5.0, 1.9)], sc=1.0, w=.11)
# ---- a room of nine to sixteen: two skies at once, then the top half of each meet
UP1, UP2 = ("hana", "sam", "nkechi", "kit"), ("lu", "oskar", "freya", "marcus"); LOW1, LOW2 = ("ali", "jo", "rowan", "bilal"), ("tamsin", "bart", "dev", "priya")
HALF = (960, 1080)
def flight(ids, back, pal):  # one sky's eight in formation, for its half of the TV
    d = -1 if back else 1; L = []
    for i, id in enumerate(ids): r_, c_ = divmod(i, 2); x, z = d * (-3.1 + 6.1 * c_ - .5 * (r_ % 2)), 5.2 - 3.05 * r_ - .95 * c_; L.append((id, (x, z), .10, .35, back, [(x - d * 5.0, z - .7), (x - d * 3.4, z - .42)]))
    return many(L, HALF, lambda: camera((0, -60, .1), (0, 0, .1), 2 * math.degrees(math.atan(8.7 / 60)), *HALF), [(-6.4 * d, 1.0, 1.4), (6.6 * d, -4.4, 1.5)], sc=1.0, w=.10, pal=pal)
def tvdawn(): return flight(UP1 + LOW1, False, "dawn")
def tvdusk(): return flight(UP2 + LOW2, True, "dusk")
def tvheat():  # the last seconds of a heat: Kit gets the hit that takes the last place up
    return many([("kit", (-3.7, -.7), .20, .4, False, [(-10.4, 2.8), (-9.6, .6), (-7.6, -1.2)]), ("ali", (3.2, .9), .36, .8, False, [(-2.0, 3.6), (-1.2, 1.4), (.6, .1)]), ("sam", (-7.4, 4.6), -.18, .4, False, [(-13, 3.4), (-11.6, 4.9), (-10.4, 5.2)]), ("hana", (8.7, 4.5), .25, -.5, True, [(14, 3.0), (12.4, 3.2), (11.4, 3.6)]), ("rowan", (9.4, -2.4), -.25, -.4, True, [(14, .2), (13.2, -.9), (12, -1.5)]), ("jo", (-10.2, -3.9), .30, .4, False, [(-14, -5.6), (-13, -5.2)])],
        TV, lambda: wide(12.6, .3, TV), [(-1.6, -4.4, 1.9), (3.4, 6.0, 1.6), (12.4, .8, 1.5)], sc=1.12, w=.12, pal="dawn", fx=lambda: (tracer((-1.4, 0, -.15), (1.4, 0, .5), 8), hit((2.5, -.3, .65), 1.2)))
def tvfinal():  # the winners meet: four from each sky, same height, nose to nose, the storm already over them
    L = []
    for k, (ids, d) in enumerate(((UP1, 1), (UP2, -1))):
        for i, id in enumerate(ids): x, z = d * (-4.3 - 4.6 * (i % 2) - .5 * (i // 2)), 2.4 - 2.05 * i; L.append((id, (x, z), 0, .25 * d, d < 0, [(x - d * 6.4, z), (x - d * 4.2, z)]))
    return many(L, TV, lambda: wide(13.4, .3, TV), [(0, -5.4, 2.2)], sc=1.05, w=.13, storm=5.2)
def h1(size=PH):  # your phone in a heat: level with the pilot in the last place up, and on their tail
    return many([("sam", (-2.5, -.2), .34, .5, False, [(-4.6, 3.6), (-5.3, 1.6), (-4.8, -.4), (-4.1, -.8)]), ("kit", (2.7, 2.1), .50, .7, False, [(-1.8, 4.4), (-1.0, 1.9), (.6, 1.0)]), ("rowan", (2.2, -4.0), -.12, -.4, True, [(8, -5.4), (6.2, -4.4), (4.8, -3.9)])], size, lambda: eyes(size), [(-2.6, 5.6, 1.7), (3.2, -1.7, 1.7), (-2.6, -4.6, 1.9)], pal="dawn")
def h2(size=PH):  # up through the cloud to the final, the other three behind you
    return many([("sam", (.5, 2.0), 1.0, .5, False, [(-4.4, -6.0), (-2.8, -3.0), (-1.4, -.6)]), ("hana", (-3.1, -.3), .95, .5, False, [(-6.0, -7), (-5.0, -4.4), (-4.2, -2.4)]), ("nkechi", (3.6, -1.4), 1.0, .4, False, [(1.0, -7), (1.8, -5.0), (2.4, -3.6)])], size, lambda: eyes(size), [(-3.0, 5.4, 1.6), (3.4, 5.0, 1.5)], storm=6.6)
def h3(size=PH):  # the final: Lu has you, you have Oskar, the storm is over you all
    return many([("sam", (-1.3, .1), .16, .5, False, [(-6.2, 2.6), (-5.2, .8), (-3.9, -.2)]), ("oskar", (3.5, 1.7), .26, .7, False, [(-.8, 3.2), (.2, 1.8), (1.4, 1.2)]), ("lu", (-4.5, -3.2), .75, .5, False, [(-3.2, -7.6), (-5.0, -6.6), (-5.9, -5.2)]), ("freya", (2.6, -4.4), .10, -.4, True, [(8, -5.2), (6.4, -4.8), (5.0, -4.6)])], size, lambda: eyes(size), [(3.4, -2.3, 1.6), (-2.6, -5.6, 1.8)], storm=4.9)
def h4(size=PH):  # just missed: the other half meet too, for ninth place down
    return many([("sam", (-2.6, 1.2), .10, .5, False, [(-6, 2.6), (-5.4, 1.6), (-4.6, 1.0)]), ("tamsin", (2.9, 2.4), -.15, -.5, True, [(7, 1.2), (6, 1.7), (5.0, 2.0)]), ("bart", (2.4, -1.6), .15, .4, True, [(7, -2.6), (6, -2.4), (4.6, -2.0)]), ("ali", (-2.9, -2.4), .05, .4, False, [(-7, -2.2), (-6, -2.5), (-5, -2.5)])], size, lambda: eyes(size), [(-2.8, 5.4, 1.7), (3.4, 5.8, 1.5), (0, -4.8, 2.0)], pal="dusk")
# ---- sixteen in one sky. The same room each as eight have, so twice as wide; every phone shows its own slice, to the same scale as p8
def o1(size=PH):  # chasing Lu, with Ali coming in from off the screen
    return many([("sam", (-.7, .7), .24, .4, False, [(-5.8, 3.6), (-5.2, 1.6), (-4.0, .1), (-3.2, -.1)]), ("lu", (3.2, 2.5), .46, .7, False, [(-1.2, 5.0), (-.4, 2.9), (.8, 1.7)]), ("dev", (2.2, -4.2), -.12, -.4, True, [(8, -5.4), (6.2, -4.7), (4.8, -4.1)])], size, lambda: eyes(size), [(-3.0, 6.4, 1.7), (3.4, -1.5, 1.7), (-2.4, -4.4, 1.9)])
def o2(size=PH):  # as busy as it gets: five others
    return many([("sam", (-1.0, .2), .12, .4, False, [(-6.0, 2.6), (-5.0, .9), (-3.7, .0)]), ("marcus", (3.4, 1.0), .20, .7, False, [(-.8, 2.8), (.2, 1.3), (1.2, .6)]), ("bart", (-4.1, -3.3), .72, .5, False, [(-3.0, -7.6), (-4.8, -6.6), (-5.6, -5.2)]), ("freya", (2.6, 5.4), -.28, -.5, True, [(7.6, 4.0), (6.2, 5.6), (5.2, 6.0)]), ("oskar", (-3.4, 5.1), .16, .4, False, [(-8, 3.6), (-7, 4.0), (-6, 4.4)]), ("tamsin", (2.5, -4.1), -.10, .4, True, [(8, -5.2), (6.4, -4.7), (4.9, -4.2)])], size, lambda: eyes(size), [(3.7, -1.4, 1.4), (-1.0, -5.8, 1.8)])
def o3(size=PH):  # nobody about
    return many([("sam", (-.4, .6), .16, .3, False, [(-6.0, -1.2), (-4.6, -.6), (-3.2, -.1)])], size, lambda: eyes(size), [(-2.6, 4.8, 1.8), (3.2, 2.7, 1.7), (2.6, -2.8, 2.0)])
ALL = [("sam", (-3.4, 1.2), .18, 0), ("lu", (3.2, 2.9), .34, 0), ("ali", (-9.8, -1.6), .45, 0), ("kit", (11.0, 6.2), -.2, 1), ("dev", (6.4, -4.6), .05, 1), ("oskar", (-16.6, 6.4), .1, 0), ("hana", (-23.4, 1.4), .3, 0), ("nkechi", (-17.6, -3.6), .2, 1), ("jo", (-30.0, 5.8), -.2, 0), ("priya", (-36.2, 1.0), .25, 0), ("bilal", (-28.6, -6.0), .1, 0), ("freya", (18.4, 1.2), .3, 1), ("marcus", (24.6, 5.4), -.25, 1), ("bart", (30.4, .2), .3, 0), ("rowan", (36.0, 5.0), .1, 1), ("tamsin", (22.0, -5.6), .15, 0)]
def tvall():  # the whole sky, to scale: 3,600 wide by 1,000 high
    L = [(id, (x, z), a, .4, bool(b), [(x - (-1 if b else 1) * 6.4, z - 1.5 * a + 1.6), (x - (-1 if b else 1) * 4.2, z - 2.4 * a + .3)]) for id, (x, z), a, b in ALL]
    def bank():  # the cloud below, wide enough for the whole sky
        r = np.random.default_rng(9)
        for i in range(170): t = i / 170; w = r.uniform(4.2, 7.4) * (.8 + .5 * t); y = 30 - 22 * t; k = (60 + y) / 60; puff((r.uniform(-45, 45) * k, y, (-11 - 15 * t + r.uniform(-.8, .8)) * k), w * k, w * k * r.uniform(.5, .8), 40 + i % 9, "#ffffff", "#8094d8", .14)
    return many(L, TV, lambda: wide(41, -1.5, TV), [(-34, -6.5, 3.0), (-12.6, 4.4, 2.6), (-6.4, -7.6, 3.0), (10.6, -.6, 2.6), (29.6, -7.0, 3.2), (15.6, 8.6, 2.4), (-24.4, 9.0, 2.4)], sc=1.12, w=.16, fx=bank)
def tvone():  # the TV's own camera on the best chase, as close as with eight
    return many([("sam", (-4.2, 1.6), .18, .4, False, [(-10.4, 4.8), (-9.8, 2.8), (-8.0, 1.2)]), ("lu", (1.6, 3.0), .34, .7, False, [(-3.4, 5.4), (-2.8, 3.2), (-1.0, 2.1)]), ("ali", (-9.4, -1.4), .52, .5, False, [(-9.2, -5.0), (-11.6, -4.6), (-12.2, -3.2)]), ("kit", (9.6, 4.6), -.22, -.5, True, [(14.6, 4.0), (13.2, 5.0), (12.0, 5.3)]), ("dev", (6.6, -2.0), .08, .5, True, [(12, -3.4), (10.4, -2.7), (9.2, -2.3)])], TV, lambda: wide(14.0, .4, TV), [(-3.4, -3.9, 1.8), (8.0, 1.4, 1.7), (-7.6, 6.6, 1.6)], sc=1.0, w=.11)
if __name__ == "__main__": wants(sys.argv[1:], globals())
