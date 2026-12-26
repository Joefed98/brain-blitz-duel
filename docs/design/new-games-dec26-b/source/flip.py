"""One More Flip: a rocket bike over moon craters. Side on. x ahead, y away from us, z up; one game unit is K metres of picture."""
from base import *
def wheel(at, r, parent):
    g = empty(at, (math.pi / 2, 0, 0), parent=parent)
    obj(torus(r * .82, r * .20, 56, 14), mat("#0b0e16", .62, bump=.3, bs=60), parent=g); [obj(torus(r * .70, r * .06, 48, 10), glow(CYAN, 8), (0, 0, z), parent=g) for z in (-.055, .055)]
    for z in (-.045, .045): obj(torus(r * .56, r * .05, 48, 10), STEEL(), (0, 0, z), parent=g)
    for i in range(5): a = tau * i / 5; o = obj(box(r * .60, r * .11, .05, .012), GUN(), (math.cos(a) * r * .32, math.sin(a) * r * .32, 0), (0, 0, a), parent=g)
    obj(cyl(r * .17, .16, .02), BRASS(), (0, 0, -.08), parent=g)
def side(pts, w, m, y=0, parent=None, bev=.02): return obj(bk.plate([(a, b) for a, b in pts], -w / 2, w / 2, bev), m, (0, y, 0), (math.pi / 2, 0, 0), parent=parent)
def bike(at=(0, 0, 0), a=0, thrust=1.0, pose="tuck", ghosty=None, rider=True, tilt=0, s=1.0, own=None, yaw=0):
    """at: the point the wheels stand on; a: nose up, in radians. It turns about its middle."""
    mid = .62; g = empty((at[0] - math.sin(a) * 0, at[1], at[2]), (0, 0, yaw), s); h = empty((0, 0, mid), (tilt, -a, 0), parent=g); b = empty((0, 0, -mid), parent=h)
    navy, gold = mat("#13224f", .24, .35, coat=1), mat("#d9a441", .22, .95, coat=.4)
    if ghosty:
        m = ghost(ghosty, 1.4, .34)
        for x in (-.82, .86): obj(torus(.33, .05, 40, 8), m, (x, 0, .40), (math.pi / 2, 0, 0), parent=b)
        side([(-.95, .55), (-.6, .82), (.0, .80), (.35, 1.02), (.70, .95), (.98, .62), (.30, .42), (-.5, .40)], .04, m, parent=b); return g, b
    wheel((-.82, 0, .40), .40, b); wheel((.88, 0, .40), .40, b)
    for y in (-.13, .13): rod((-.82, y, .40), (-.12, y, .56), .042, STEEL(), parent=b); rod((.88, y, .40), (.60, y, 1.04), .036, STEEL(), parent=b)
    side([(-.46, .50), (-.30, .70), (.02, .76), (.26, .98), (.56, 1.00), (.74, .80), (.52, .46), (.14, .34), (-.22, .36)], .26, navy, parent=b, bev=.05)  # the body
    side([(-1.02, .84), (-.62, .74), (-.10, .74), (.02, .80), (-.34, .84), (-.74, .90)], .20, mat("#0c0f18", .5, coat=.3), parent=b, bev=.03)  # the seat
    side([(.44, .98), (.62, 1.20), (.72, 1.16), (.98, .84), (.80, .70)], .30, navy, parent=b, bev=.05); obj(blob(.7, .7, 24, 14), glow("#dffbff", 22), (.90, 0, .88), s=(.07, .10, .06), parent=b)
    for y in (-.137, .137):
        side([(.02, .62), (.20, .90), (.24, .72), (.40, .74), (.16, .42), (.14, .60)], .012, glow(GOLD, 3.2), y, b, 0)  # the bolt
        obj(bk.tube([(-.42, y, .54), (-.16, y, .42), (.14, y, .39), (.50, y, .50), (.72, y, .80)], .014, 8, 8), gold, parent=b)
    for y in (-.20, .20):
        obj(lathe([(.0, 0), (.115, 0), (.135, .10), (.13, .55), (.10, .66), (0, .68)], 32), GUN(), (-1.02, y, .60), (0, math.pi / 2, 0), parent=b); obj(torus(.12, .022, 32, 8), gold, (-1.02, y, .60), (0, math.pi / 2, 0), parent=b); obj(cyl(.095, .02, 0, 24), glow("#fff0c4" if thrust > .1 else "#552a12", 14 if thrust > .1 else .6), (-1.035, y, .60), (0, math.pi / 2, 0), parent=b)
    rod((.60, -.30, 1.12), (.60, .30, 1.12), .024, STEEL(), parent=b)
    for s_ in (-1, 1): rod((.60, s_ * .20, 1.12), (.60, s_ * .36, 1.12), .036, BLACK(), parent=b); obj(box(.12, .14, .03, .01), GUN(), (.10, s_ * .20, .33), parent=b)
    C.view_layer.update()
    if thrust > .1:
        M = b.matrix_world; dr = (M.to_3x3() @ V((-1, 0, 0))).normalized()
        for y in (-.20, .20): flame(M @ V((-1.05, y, .60)), dr, 1.5 * thrust, .16 * (.7 + .3 * thrust), seed=int(9 + y * 10), k=.9)
        light("POINT", M @ V((-1.6, 0, .6)), (0, 0, 0), 90 * thrust, "#ffa04a", .3)
    if rider: person("captain", (0, 0, 0), math.pi / 2, pose, parent=b, fine=2.0 if not DRAFT else 1.6)
    return g, b
def fbm(p, o=5): return NZ.fractal(V(p), 1.0, 2.1, o)
ROCK = lambda c="#626b8c": mat(c, .80, bump=5, bs=2.6, var=.55, vs=2.6, var2="#39415f", detail=12, spec=.35)
def cliff(L, K, deep=16, half=1.35, c="#626b8c", edge=CYAN, ek=5):
    """The track's cut face, the groomed top and its lit edges, along points [(x, z)] in metres."""
    P = np.array(L); n = len(P); rows = 84; V_, Fc = [], []; rid = lambda p: 1 - abs(fbm(p, 6)) * 2.2
    for j in range(rows + 1):
        t = j / rows; dz = -deep * t ** 1.5
        for x, z in P: w = 1 if j else 0; q = fbm((x * .30, 3.1, (z + dz) * .30)) * 1.7 * w * min(1, t * 6) + (rid((x * .75, 7, (z + dz) * .9)) - .6) * .75 * w * min(1, t * 9) + fbm((x * 2.6, 9, (z + dz) * 2.6)) * .20 * w; V_.append((x, -half - .05 - q * .8 - (.5 * t), z + dz - .10 * w))
    Fc = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(rows) for i in range(n - 1)]; obj(make(None, V_, Fc), ROCK(c))
    # ends: walls that go back into the picture
    for e in (0, n - 1):
        m = 12; W_ = []
        for j in range(rows + 1):
            dz = -deep * (j / rows) ** 1.5
            for i in range(m + 1): y = -half + i / m * 7; W_.append((P[e][0] + (fbm((y * .7, 11 + e, (P[e][1] + dz) * .5)) * .5 * min(1, j / 5)), y, P[e][1] + dz))
        obj(make(None, W_, [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(rows) for i in range(m)]), ROCK(c))
    top = mat("#39456e", .55, .1, coat=.25, bump=.35, bs=26, var=.4, vs=2.2, var2="#222b4c"); T_ = [(x, y, z) for y in (-half, half) for x, z in P]; obj(make(None, T_, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]), top)
    B_ = []; m = 10
    for j in range(m + 1):
        for x, z in P: y = half + (j / m) ** 1.4 * 9; B_.append((x, y, z + (fbm((x * .25, y * .4, 2)) * 1.1 + .12) * min(1, j / 2)))
    obj(make(None, B_, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(m) for i in range(n - 1)]), ROCK(mix(c, "#000000", .15)))
    for y in (-half, half): obj(bk.tube([(x, y, z + .02) for x, z in P], .045, 8, 1), glow(edge, ek))
def crystals(P, seed, n=7, half=1.35):
    """Clusters of lit crystal in the cut face."""
    r = np.random.default_rng(seed); P = np.array(P)
    for i in range(n):
        x, z = P[r.integers(3, len(P) - 3)]; z -= r.uniform(1.2, 7.5); c = [CYAN, VIOLET, CYAN][i % 3]; m = mat(mix(c, "#ffffff", .25), .06, coat=1, emit=c, ek=.45, trans=.55)
        for j in range(r.integers(4, 8)):
            h = r.uniform(.25, .95); q = r.uniform(.05, .13); o = obj(lathe([(q, 0), (q * 1.05, h * .72), (0, h)], 6, smooth=False), m, (x + r.normal(0, .22), -half - .15 - .5 * min(1, (P[0][1] - z) / 16 if False else .4), z + r.normal(0, .15)), (math.pi / 2 + r.normal(0, .55), r.normal(0, .5), r.uniform(-.8, .8)))
        light("POINT", (x, -half - 1.4, z), (0, 0, 0), 26, c, .2)
def strip(P, half=1.35, c=GOLD, k=2.6):
    """The landing: chevrons of light let into the ground."""
    P = np.array(P); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); at = lambda d: (float(np.interp(d, s, P[:, 0])), float(np.interp(d, s, P[:, 1])))
    for y in (-half, half): obj(bk.tube([(x, y, z + .05) for x, z in P], .075, 8, 1), glow(c, 8))
    d = .5
    while d < s[-1] - .6:
        V_ = []
        for y in np.linspace(-half * .82, half * .82, 9): x0, z0 = at(d + (1 - abs(y) / half) * .55); x1, z1 = at(d + .26 + (1 - abs(y) / half) * .55); V_ += [(x0, y, z0 + .03), (x1, y, z1 + .03)]
        obj(make(None, V_, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(8)], False), glow(c, k)); d += .95
def pit(x0, x1, z, c=ORANGE, k=1.9):
    """What burns at the bottom of a crater."""
    m = D.materials.new("lava"); t, N, L = nodes(m); N.clear(); co = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .55; n.inputs["Detail"].default_value = 9; n.inputs["Roughness"].default_value = .7; n.inputs["Distortion"].default_value = 1.4; r = N.new("ShaderNodeValToRGB"); E = r.color_ramp.elements; E[0].position, E[0].color = .44, lin("#140202"); E[1].position, E[1].color = .80, lin("#ffd27a"); a = E.new(.55); a.color = lin("#8a1604"); a = E.new(.66); a.color = lin("#ff5a10"); e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = k; o = N.new("ShaderNodeOutputMaterial"); L.new(co.outputs["Object"], n.inputs[0]); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0])
    obj(grid(2, 2, lambda u, v: (x0 - 3 + u * (x1 - x0 + 6), -6 + v * 20, z)), m)
    w = 90; h_ = 30; obj(grid(w, h_, lambda u, v: (x0 - 6 + u * (x1 - x0 + 12), 13 - fbm((u * 9, v * 4, 5)) * 2.4 + v * 3, z - .5 + v * (6.6 + 1.6 * fbm((u * 7, 1, 1))))), ROCK("#4a4260"))  # the crater's far wall
    for i in range(3): light("AREA", (x0 + (x1 - x0) * (i + .5) / 3, 0, z + 1), (x0 + (x1 - x0) * (i + .5) / 3, 0, z + 9), 900, "#ff7a2a", 5)
def sky(cx, zc, Wm, Hm, at=(.74, .17), r=.24, tint="#5b8cff", seed=2):
    """Black space, stars and a ringed giant. at and r are shares of the screen, so the planet sits where the picture needs it."""
    world([(-1, "#02030a"), (0, "#070c22"), (.35, "#030512"), (1, "#010208")], 1); y = 60; cam = C.scene.camera; C.view_layer.update(); M = cam.matrix_world; h = math.tan(cam.data.angle / 2)
    def far(u, v, dist): return M @ V(((u - .5) * 2 * h * dist, (.5 - v) * 2 * h * dist * Hm / Wm, -dist))
    r_ = np.random.default_rng(seed); q3 = (M.to_3x3() @ V((1, 0, 0)), M.to_3x3() @ V((0, 1, 0))); V_ = [[], [], []]
    for i in range(520):
        p = far(r_.uniform(0, 1), r_.uniform(0, 1), 95); z = r_.uniform(.025, .075) * (2.2 if r_.random() < .05 else 1); V_[i % 3] += [tuple(p - q3[0] * z), tuple(p - q3[1] * z), tuple(p + q3[0] * z), tuple(p + q3[1] * z)]
    for L_, (c, k) in zip(V_, (("#ffffff", 2.4), ("#a9c8ff", 1.8), ("#ffe3b0", 2.0))): noshadow(obj(make(None, L_, [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(len(L_) // 4)], False), glow(c, k)))
    p = far(*at, 80); R = 2 * h * 80 * r; o = obj(blob(1, 1, 96, 60), mat("#3f63c4", .75, var=1, vs=.35, var2="#15276e", stretch=(.10, .10, 1.4), detail=9), p, (.35, .30, 0), R)
    light("SUN", p + V((-34, -20, 22)), p, 3.4, "#e2ecff"); q = empty(p, (.24, .46, 0))
    for i in range(9): noshadow(obj(lathe([(R * (1.34 + i * .075), 0), (R * (1.34 + i * .075 + (.055 if i % 3 else .03)), .001)], 200), ghost(mix(tint, "#ffffff", .45), .75 - .05 * i, .5), parent=q))
    disc(far(*at, 84), R * 2.1, tint, .6, .5)
def scene(fr, name, spp=56, bike_px=150, focus=(.40, .52), K=None, pose=None, small=False, ghosty=False, mood="play", after=None, rider=True, a=None, ground_c="#626b8c", planet=(.74, .17, .24), lava=True, own_y=None, thrust=None):
    """fr: one stored moment. focus: where on the screen the bike sits. K: metres of picture to one unit of track."""
    reset(); s, x = fr["s"], fr["x"]; K = K or .5; Wm = 2.3 * 390 / bike_px; Hm = Wm * H2 / W2; by = x["y"]; cx = Wm * (.5 - focus[0]); cz = Hm * (focus[1] - .5); D_ = 17; fov = 2 * math.degrees(math.atan(Wm / 2 / D_)); mid = .62
    camera((cx, -D_, cz + mid + 3.4), (cx, 0, cz + mid + .1), fov, W2, H2, fstop=None)
    air = s["mode"] == "air"; w = (x["ghost"] or {}).get("x", 0)
    for t in x["track"]:
        near = [(px_ * K, (py - by) * K) for px_, py in t["near"]]; far = [(px_ * K, (py - by) * K) for px_, py in t["far"]]
        lo, hi = cx - Wm * 1.3, cx + Wm * 1.3; vis = lambda L: [p for p in L if lo < p[0] < hi]
        a_, b_ = vis(near), vis(far)
        if len(a_) > 2: cliff(a_, K, c=ground_c); crystals(a_, 5 + t['k'])
        if len(b_) > 2:
            cliff(b_, K, c=ground_c); crystals(b_, 40 + t['k'], 9); sx = far[0][0]; st = [p for p in b_ if p[0] <= sx + t["strip"] * K]
            if len(st) > 2: strip(st)
        gx0, gx1 = near[-1][0], far[0][0]
        if lava and gx1 > lo and gx0 < hi: pit(max(gx0, lo - 4), min(gx1, hi + 4), min(near[-1][1], far[0][1]) - 8.5)
    sky(cx, cz + mid, Wm, Hm, planet[:2], planet[2])
    ang = s["a"] if a is None else a
    if s["mode"] == "crash" and name.endswith("loss"): after(fr, K, Wm, Hm, cx, cz); after = None; ang = None
    th = thrust if thrust is not None else (1.0 if fr["act"] else .0)
    if ang is not None: bike((0, 0, 0), ang, th, pose or ("tuck" if air and fr["act"] else "ride"), rider=rider, tilt=.34 if air else .10, yaw=-.24 if air else -.12)
    if ghosty and x["ghost"]: g = x["ghost"]; bike((g["x"] * K, 0, (g["y"] - by) * K), -math.radians(x["track"][-1 if len(x["track"]) < 2 else min(1, len(x["track"]) - 1)]["slope"]), 0, ghosty="#dfeaff")
    light("AREA", (cx - 7, -13, 13), (0, 0, .5), 5200, "#e8efff", 3); light("AREA", (6, -9, 2), (0, 0, .7), 700, "#ffcf9a", 3); light("AREA", (-3, 7, 8), (0, 0, 1), 4200, "#8fc2ff", 3); light("AREA", (7, 6, 5), (0, 0, 1), 2200, CYAN, 2)
    if after: after(fr, K, Wm, Hm, cx, cz)
    return go(name, spp, small=small)
def trail(pts, c=CYAN, w=.12): ribbon(pts, .02, w, 0, .85, c, 3.0, (0, 1, 0))
def spin_marks(fr, r=1.75, turns=.8, c=CYAN):
    """The sweep the wheels have just made."""
    a = fr["s"]["a"]
    for q, k in ((0, 1), (math.pi, .8)):
        P = [(math.cos(a + q - t) * r, .0, .62 + math.sin(a + q - t) * r) for t in np.linspace(turns * math.pi, .20, 40)]; ribbon(P, .04, .20, 0, .75 * k, c if not q else GOLD, 2.6, (0, 1, 0))
def path(fr, K, *_):
    s = fr["s"]; g = 9.4; trail([(-s["vx"] * t * K, .1, (-(s["vy"] * t) - .5 * g * t * t) * K + .62) for t in np.linspace(1.5, .04, 50)])
def spinning(fr, K, *_): path(fr, K); spin_marks(fr)
def landed(c=GOLD, n=90, al=.30):
    def f(fr, K, Wm, Hm, cx, cz):
        for x in (-.82, .88): sparks((x, -.3, .1), n, c, 14, .1, 2.6, seed=int(x * 9 + 20), size=.022, up=.35, spread=(1, .6, .5), dirn=(-1, -.1, .5), cone=.6)
        disc((-.9, .3, .1), 1.7, c, 1.8, al); light("POINT", (-.6, -1.4, .4), (0, 0, 0), 260, c, .3)
    return f
def cheer(fr, K, Wm, Hm, cx, cz):
    landed(n=110)(fr, K, Wm, Hm, cx, cz)
    for (x, z, c, r_, sd) in ((-1.5, 5.6, GOLD, 1.7, 1), (2.7, 6.6, CYAN, 1.5, 2), (.9, 4.4, "#ffffff", 1.0, 3)): sparks((cx + x * .8, 4, cz + z - .6), 170, c, 12, .15, r_, seed=sd, size=.030, spread=(1, 1, 1), stretch=4.5); disc((cx + x * .8, 4.4, cz + z - .6), r_ * 1.4, c, 1.3, .5)
def wreck(fr, K, Wm, Hm, cx, cz):
    """He walked away from it. The bike did not."""
    t = next(q for q in fr["x"]["track"] if q["k"] == fr["s"]["i"]); by = fr["x"]["y"]; X, Z = zip(*[(a * K, (b - by) * K) for a, b in t["far"]]); h = lambda x: float(np.interp(x, X, Z)); sl = -math.radians(t["slope"])
    e = X[0]; fine = 1.6 if DRAFT else 2.0; bike((e + 2.55, .25, h(e + 2.55) - .10), sl - .10, 0, rider=False, tilt=1.05); person("captain", (e + .80, -.35, h(e + .80) + .04), math.pi / 2 - .55, "sat", fine=fine); q = np.array((e + 2.5, -.5, h(e + 2.5)))
    sparks(q + (0, .1, .5), 70, ORANGE, 12, .1, 1.5, seed=4, size=.018, up=.6); bolt_line(q + (-.4, 0, .7), q + (.4, -.1, 1.3), CYAN, 14, .012, seed=4); bolt_line(q + (.2, 0, .4), q + (.8, -.1, .0), CYAN, 14, .010, seed=8)
    r = np.random.default_rng(3)
    for i in range(18): disc(q + (-.1 - i * .12 + r.normal(0, .1), 1.0 + r.normal(0, .2), .9 + i * .30), .5 + i * .07, "#7d86a4", .6, .36 - .017 * i)
    light("POINT", q + (0, -.9, 1.0), (0, 0, 0), 190, "#ff8a3a", .3); light("POINT", (e + .4, -2.2, h(e) + 2.0), (0, 0, 0), 130, "#cfe0ff", .5)
SHOTS = {
 "easy": lambda: scene(ST["flipEasy"]["frames"]["a"], "flip-easy", ghosty=True, after=spinning, focus=(.31, .25), K=.10),
 "expert": lambda: scene(ST["flipExpert"]["frames"]["a"], "flip-expert", after=path, focus=(.36, .36), K=.30, ground_c="#8a6f96", planet=(.78, .13, .17)),
 "win": lambda: scene(ST["flipWin"]["frames"]["a"], "flip-win", pose="salute", after=cheer, focus=(.46, .60), K=.30, thrust=.7, bike_px=190, planet=(.5, .12, .30)),
 "loss": lambda: scene(ST["flipLoss"]["frames"]["a"], "flip-loss", after=wreck, rider=False, focus=(.17, .50), K=.30, bike_px=165, planet=(.2, .14, .14)),
 "s1": lambda: scene(ST["flipStory"]["frames"]["1"], "flip-s1", pose="ride", focus=(.38, .56), K=.30, small=True),
 "s2": lambda: scene(ST["flipStory"]["frames"]["2"], "flip-s2", after=landed(CYAN, 60, .12), pose="ride", focus=(.46, .42), K=.24, small=True, thrust=1.3),
 "s3": lambda: scene(ST["flipStory"]["frames"]["3"], "flip-s3", after=spinning, focus=(.42, .30), K=.17, small=True),
 "s4": lambda: scene(ST["flipStory"]["frames"]["4"], "flip-s4", after=path, focus=(.36, .40), K=.30, small=True),
 "s5": lambda: scene(ST["flipStory"]["frames"]["5"], "flip-s5", after=lambda f, *k: (landed(RED, 150)(f, *k)), focus=(.40, .52), K=.30, small=True, pose="ride", thrust=.0),
 "s6": lambda: scene(ST["flipStory"]["frames"]["6"], "flip-s6", after=cheer, pose="salute", focus=(.42, .58), K=.30, small=True, thrust=.7),
}
if __name__ == "__main__":
    warm([("captain", p, 1.6 if DRAFT else 2.0) for p in ("ride", "tuck", "salute", "sat")])
    for w in sys.argv[1:] or SHOTS: SHOTS[w]()
