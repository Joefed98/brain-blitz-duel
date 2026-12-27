"""Deflect: a round rink, a shield each, and plasma that never slows down."""
from kit import *
ICE = "6fd0ff"
def rink(s, R, folk, h=.8):
    """folk: (name, lives, where along their own stretch the shield is, -1..1). They stand round the edge, first one nearest the left."""
    s.world("061420", .6); n = len(folk); s.cyl((0, 0, -.2), R, .4, s.mat("ice", "0d2a3c", .25, .06, 1, noise=.03, scale=1.0), n=160, bevel=0); s.cyl((0, 0, -1.2), R + 2.6, 1.6, s.black, n=160, bevel=.12)
    for r, k, t in ((R * .33, 5, .03), (R * .66, 3, .02), (R * .98, 6, .035)): s.ring((0, 0, .012), r, t, s.glow(ICE, k), 160)
    s.ringseg(R + .05, R + 2.4, 0, 2 * pi - .0001, .5, s.gun, (0, 0, h * .35), bevel=.04, n=160); s.ring((0, 0, h * .35 + .02), R + 2.3, .05, s.glow(ICE, 8), 160)
    s.cyl((0, 0, .02), R * .13, .08, s.gun, n=48); s.gem((0, 0, .30), R * .085, s.jewel(ICE, 1.6)); s.ring((0, 0, .07), R * .13, .03, s.glow("ffffff", 10), 60)
    for i in range(48): a = 2 * pi * i / 48; s.tube([(R * .36 * cos(a), R * .36 * sin(a), .008), (R * .63 * cos(a), R * .63 * sin(a), .008)], .008, s.glow(ICE, 1.6))
    out = {}
    for i, (name, lives, off) in enumerate(folk):
        a = pi + 2 * pi * (i + .5) / n; half = pi / n; c = COL[name]; dead = lives == 0
        for e in (a - half, a + half): x, y = (R + .35) * cos(e), (R + .35) * sin(e); s.cyl((x, y, .55), .24 if n < 9 else .20, 1.5, s.steel, n=8, bevel=.04); s.ball((x, y, 1.42), .15, s.glow("dff4ff", 12), 2)
        s.ring((0, 0, .30), R + .16, .055, s.glow("ff3a2a" if lives == 1 else c, 3 if dead else 11), 40, a - half * .92, a + half * .92)
        for k in range(3): e = a + (k - 1) * min(half * .4, .14); s.box(((R + 1.95) * cos(e), (R + 1.95) * sin(e), h * .35 + .06), (.16, .42, .10), s.glow(c, 14) if k < lives else s.black, (0, 0, e), .02)
        if dead: out[name] = (a, a); continue
        w = min(half * .42, .42) if n < 9 else half * .55; m = a + off * (half - w); z0, z1 = .06, 1.5
        A = np.linspace(m - w, m + w, 25); q = R - .28; vs = [(q * cos(t), q * sin(t), z) for z in (z0, z1) for t in A]; k = len(A); me = bpy.data.meshes.new("sh"); me.from_pydata(vs, [], [(j, j + 1, k + j + 1, k + j) for j in range(k - 1)]); s.obj(me, s.veil(c, .34, .4), smooth=True)
        for z, t in ((z0, .035), (z1, .045)): s.ring((0, 0, z), q, t, s.glow(c, 16), 25, m - w, m + w)
        for t in (m - w, m + w): s.tube([(q * cos(t), q * sin(t), z0), (q * cos(t), q * sin(t), z1)], .045, s.glow(c, 16))
        for t in np.linspace(m - w, m + w, 6)[1:-1]: s.tube([(q * cos(t), q * sin(t), z0), (q * cos(t), q * sin(t), z1)], .008, s.glow(c, 5))
        out[name] = (m, a)
    s.cyl((0, 0, -8), 80, .1, s.wet, bevel=0); Y = R + 9
    for i in range(15): a = pi * (i + .5) / 15; x, y = (R + 12) * cos(a), (R + 9) * sin(a); s.box((x, y, 2), (1.6, 1.2, 17), s.black, (0, 0, a), .1); s.box((x - .85 * cos(a), y - .85 * sin(a), 2.5), (.05, .09, 11), s.glow(ICE if i % 2 else "e8f8ff", 4), (0, 0, a), 0)
    for r, z in ((R + 6, 9.5), (R + 7, 11)) if n < 9 else (): s.ring((0, 0, z), r, .14, s.gun, 120); s.ring((0, 0, z - .15), r, .05, s.glow(ICE, 8), 120)
    s.area((-R, -R * 1.4, 13), (0, 0, 0), 1300, "eaf6ff", 6, 6); s.area((R * 1.2, R, 9), (0, 0, 0), 2000, "3aa0ff", 3, 10); s.area((-R * 1.3, R, 8), (0, 0, 0), 1200, "bfe8ff", 3, 8)
    return out
def stand(s, R, out, name, pose, sc, h=.28): m, a = out[name]; x, y = (R + 1.05) * cos(m), (R + 1.05) * sin(m); s.player(name, pose, (x, y, h), math.degrees(m) + 180, sc, floor=h, r=.60)
def shot(s, p, frm, hot="ffffff", r=.26, c="8fdcff"):
    """A plasma ball at p, and the way it came."""
    p, f = V((*p, .55)), V((*frm, .55)); d = p - f; N = 16; s.ball(p, r, s.glow(hot, 12)); s.ball(p, r * 1.7, s.veil(c, .8, .4)); s.point(p, 260, c, .2)
    s.tube([tuple(f.lerp(p, i / N)) for i in range(N + 1)], r * .75, s.veil(c, .9, .6), radii=[(i / N) ** 1.4 for i in range(N + 1)]); s.bolt(p, tuple(p - d.normalized() * min(1.6, d.length)), c, .02, 12, .12, 1)
def tv4():
    s = Stage(); R = 5.3; F = [("Kit", 3, .1), ("Dev", 2, .5), ("Lu", 1, -.2), ("Hana", 3, .1)]; o = rink(s, R, F); [stand(s, R, o, n, p, 1.34) for n, p in (("Kit", "guard"), ("Dev", "brace"), ("Lu", "guard"), ("Hana", "guard"))]
    shot(s, (-3.0, 1.6), (.4, -.6)); shot(s, (2.5, -2.5), (-1.6, -.4)); e = o["Hana"][0]; x, y = (R - .5) * cos(e), (R - .5) * sin(e); shot(s, (x * .82, y * .82), (x, y), r=.24); s.sparks((x, y, .8), 50, 1.4, "dff6ff"); shot(s, (1.8, 1.4), (-1.2, 2.6), r=.24)
    s.cam((0, -14.6, 9.0), (0, -.15, .55), 32); s.shoot("deflect-4")
def tv16():
    s = Stage(); R = 8.6; O = ["Sam", "Hana", "Priya", "Jo", "Ali", "Dev", "Rowan", "Lu", "Marcus", "Kit", "Tamsin", "Nkechi", "Bilal", "Freya", "Oskar", "Bart"]; L = [3, 2, 1, 3, 2, 3, 2, 1, 2, 3, 2, 3, 1, 2, 3, 2]; rr = random.Random(3); o = rink(s, R, [(n, l, rr.uniform(-.8, .8)) for n, l in zip(O, L)])
    for i, n in enumerate(O): stand(s, R, o, n, ["guard", "brace", "guard", "slide", "ready"][i % 5], 1.16)
    for p, f in [((-5, 2), (-.6, -1.4)), ((4.4, -4), (-1, -1)), ((1.2, 5.2), (2.4, .4)), ((-2.6, -5), (1, -2)), ((5.8, 2.4), (1.6, 3)), ((-1.8, 2.4), (3, 2.2)), ((2.6, -.6), (6, 1))]: shot(s, p, f)
    s.cam((0, -28.4, 20.1), (0, -2.0, .2), 33); s.shoot("deflect-16")
def win():
    s = Stage(); R = 5.3; o = rink(s, R, [("Kit", 0, 0), ("Dev", 0, 0), ("Hana", 2, -.45), ("Lu", 0, 0)]); m, a = o["Hana"]; x, y = (R + 1.05) * cos(m), (R + 1.05) * sin(m); s.player("Hana", "champ", (x, y, .28), -112, 1.55, floor=.28, r=.7); e = pi + 2 * pi * .5 / 4; q = pi + 2 * pi * 1.5 / 4
    a = 2 * pi * 3.5 / 4 + pi; px, py = (R + .2) * cos(a), (R + .2) * sin(a); s.sparks((px, py, .8), 120, 3.0, "dff6ff"); shot(s, (px * .97, py * .97), (0, 0), r=.34); s.player("Lu", "fly", (px * 1.12, py * 1.12 + .3, 1.2), 160, 1.3, ring=False)
    s.cam((x + .6, y - 9.0, 2.9), (x - 2.3, y + 1, 1.95), 27, (x, y, 1.8), 2.0); s.shoot("deflect-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
