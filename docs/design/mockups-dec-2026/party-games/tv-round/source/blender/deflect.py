"""Deflect: an old observatory. A star chart in the floor, a brass rim, a shield each."""
from kit import *
def rink(s, R, folk, lean=24):
    """folk: (name, shields left, where along their own stretch the shield is, -1..1). They stand round the rim, first one nearest the left."""
    s.sat = 1.06; s.heavens([(-1, "0c1c54"), (0, "2c64b8"), (.15, "143480"), (.5, "0c1c5c"), (1, "080e38")], 1.5, lean, None, (.62, "7888f0", "142c80"), (.13, "6c70d8", "14246c"), 1.6); n = len(folk); navy = s.stuff("chart", "04165c", "0a3090", .5, .20, .04, coat=.6, fine=.2); br = s.mat("brass", "f0a840", 1, .28, 0, noise=.06); wood = s.stuff("deck", "3a180c", "642c16", .9, .45, .15, squash=(1, 1, 5), coat=.3); inl = s.mat("inlay", "ffc458", 1, .25, noise=0)
    s.cyl((0, 0, -.2), R, .4, navy, n=160, bevel=0); s.cyl((0, 0, -1.2), R + 2.7, 1.6, wood, n=160, bevel=.06)
    for r, t in ((R * .33, .025), (R * .66, .02), (R * .90, .03)): s.ringseg(r - t, r + t, 0, 2 * pi - .001, .012, inl, bevel=0, n=160)
    for i in range(24): a = 2 * pi * i / 24; s.tube([(R * .33 * cos(a), R * .33 * sin(a), .006), (R * .90 * cos(a), R * .90 * sin(a), .006)], .011, inl)
    Q = random.Random(4)
    for i in range(90): a, r = Q.uniform(0, 2 * pi), R * math.sqrt(Q.random()) * .95; s.cyl((r * cos(a), r * sin(a), .008), Q.choice((.03, .04, .07)), .01, inl, n=12, bevel=0)
    s.cyl((0, 0, .10), R * .12, .22, br, n=64, bevel=.03); s.ball((0, 0, .32), R * .07, br)
    s.ringseg(R + .05, R + 2.6, 0, 2 * pi - .0001, .5, wood, (0, 0, .28), bevel=.03, n=160); s.ringseg(R + 2.5, R + 2.7, 0, 2 * pi - .0001, .58, br, (0, 0, .30), bevel=.03, n=160)
    out = {}
    for i, (name, up, off) in enumerate(folk):
        a = pi + 2 * pi * (i + .5) / n; half = pi / n; c = COL[name]; dead = up == 0
        for e in (a - half,): x, y = (R + .32) * cos(e), (R + .32) * sin(e); s.cyl((x, y, .45), .22 if n < 9 else .17, 1.0, br, n=32, bevel=.04); s.ball((x, y, 1.02), .24 if n < 9 else .19, br)
        s.ringseg(R - .02, R + .24, a - half * .90, a + half * .90, .30, s.mat("sealed", "17191d", .6, .5, noise=0) if dead else s.glow(c, 2.4), (0, 0, .20), bevel=.02, n=24)
        for k in range(3): e = a + (k - 1) * min(half * .52, .12); s.box(((R + 2.62) * cos(e), (R + 2.62) * sin(e), .62), (.30, .56 if n < 9 else .62, .12), s.glow(c, 3) if k < up else s.mat("dead", "14181f", .3, .5, noise=0), (0, 0, e), .03)
        if dead: out[name] = (a, a); continue
        w = min(half * .46, .42) if n < 9 else half * .62; m = a + off * (half - w); z0, z1 = .04, 1.15; A = np.linspace(m - w, m + w, 25); q = R - .28; k = len(A)
        for q2, mt in ((q, s.mat("sh" + c, c, 0, .3, lit=.9, alpha=.55, noise=0)),): vs = [(q2 * cos(t), q2 * sin(t), z) for z in (z0, z1) for t in A]; me = bpy.data.meshes.new("sh"); me.from_pydata(vs, [], [(j, j + 1, k + j + 1, k + j) for j in range(k - 1)]); s.obj(me, mt, smooth=True)
        s.ring((0, 0, z1), q, .075, s.glow(c, 4), 25, m - w, m + w); [s.tube([(q * cos(t), q * sin(t), z0), (q * cos(t), q * sin(t), z1)], .07, br) for t in (m - w, m + w)]; out[name] = (m, a)
    s.cyl((0, 0, -3), R + 11, .1, s.stuff("hallfloor", "151210", "241d18", .4, .4, .1), bevel=0); Y = R + 11
    for i in range(22): a = pi * (i - 2) / 17; s.box(((R + 11) * cos(a), (R + 9) * sin(a), -3.4), (3.6, .8, 7), s.stuff("panel", "34160c", "542614", .7, .6, .2, squash=(1, 1, 4)), (0, 0, a + pi / 2), .08); s.box(((R + 10.5) * cos(a), (R + 8.5) * sin(a), 4), (.16, .16, 22), br, (0, 0, a), .02)
    s.area((-R, -R * 1.5, 15), (0, 0, 0), 3400, "fff0da", 6, 6).visible_glossy = False; s.area((0, R * 1.2, 15), (0, 0, 0), 3400, "a9c2ee", 9, 5); s.area((0, 0, 17), (0, 0, 0), 2000, "f4f0ea", R, R).visible_glossy = False; s.area((0, R + 4, 9), (0, R + 12, 5), 2600, "ffb868", 26, 3); s.area((-R - 5, 2, 9), (-R - 12, 4, 5), 1500, "ffcf98", 3, 16); s.area((R + 5, 2, 9), (R + 12, 4, 5), 1500, "ffcf98", 3, 16)
    return out
def stand(s, R, out, name, pose, sc, h=.54, r=.70): m, a = out[name]; x, y = (R + 1.30) * cos(m), (R + 1.30) * sin(m); s.player(name, pose, (x, y, h), math.degrees(m) + 180, sc, floor=h, r=r)
def shot(s, p, frm, r=.34):
    """A ball of white heat at p, and the way it came."""
    p, f = V((*p, .50)), V((*frm, .50)); N = 16; s.ball(p, r, s.glow("ffffff", 9)); s.ball(p, r * 1.5, s.veil("dff0ff", .7, .4)); s.point(p, 160, "cfe4ff", .2); s.tube([tuple(f.lerp(p, i / N)) for i in range(N + 1)], r * .85, s.veil("dcecff", .8, .5), radii=[(i / N) ** 1.3 for i in range(N + 1)])
def tv4():
    s = Stage(); s.eye = (0, -15, 11); R = 4.9; F = [("Kit", 3, .1), ("Dev", 2, .5), ("Lu", 1, -.2), ("Hana", 3, .1)]; o = rink(s, R, F); [stand(s, R, o, n, p, 1.5) for n, p in (("Kit", "guard"), ("Dev", "brace"), ("Lu", "guard"), ("Hana", "guard"))]
    shot(s, (-2.7, 1.4), (.4, -.6)); shot(s, (2.3, -2.2), (-1.5, -.4)); e = o["Hana"][0]; x, y = (R - .5) * cos(e), (R - .5) * sin(e); shot(s, (x * .80, y * .80), (x, y)); s.sparks((x, y, .8), 40, 1.3, "eef6ff", r=.014)
    s.cam((0, -15.2, 11.6), (0, -.1, .7), 42); s.shoot("deflect-4")
def tv16():
    s = Stage(); s.eye = (0, -22, 18); R = 8.2; O = ["Sam", "Hana", "Priya", "Jo", "Ali", "Dev", "Rowan", "Lu", "Marcus", "Kit", "Tamsin", "Nkechi", "Bilal", "Freya", "Oskar", "Bart"]; L = [3, 2, 1, 3, 2, 3, 2, 1, 2, 3, 2, 3, 1, 2, 3, 2]; rr = random.Random(3); o = rink(s, R, [(n, l, rr.uniform(-.6, .6)) for n, l in zip(O, L)])
    for i, n in enumerate(O): stand(s, R, o, n, ["guard", "brace", "guard", "slide", "ready"][i % 5], 1.36, r=.62)
    for p, f in [((-5, 2), (-1.2, -1)), ((4.2, -3.8), (-.4, -1)), ((1.2, 5.0), (2.2, 1.0)), ((-2.6, -4.8), (.6, -2.2)), ((5.6, 2.4), (2.0, 2.9))]: shot(s, p, f, .40)
    s.cam((0, -24.0, 15.8), (0, -.5, .6), 44); s.shoot("deflect-16")
def win():
    s = Stage(); R = 5.3; s.eye = (0, -14, 3); o = rink(s, R, [("Kit", 0, 0), ("Dev", 0, 0), ("Hana", 2, -.45), ("Lu", 0, 0)], 8); m, a = o["Hana"]; x, y = (R + 1.30) * cos(m), (R + 1.30) * sin(m); s.player("Hana", "champ", (x, y, .54), -112, 1.6, floor=.54, r=.8)
    a = 2 * pi * 3.5 / 4 + pi; px, py = (R + .2) * cos(a), (R + .2) * sin(a); s.sparks((px, py, .8), 100, 3.0, "eef6ff", r=.016); shot(s, (px * .97, py * .97), (0, 0), r=.42); s.player("Lu", "fly", (px * 1.12, py * 1.12 + .3, 1.4), 160, 1.35, ring=False)
    s.cam((x + .4, y - 9.4, 3.3), (x - 2.4, y + 1, 2.15), 27, (x, y, 2.0), 2.4); s.shoot("deflect-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
