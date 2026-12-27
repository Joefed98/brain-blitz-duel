"""Brink: black ice, first light, and a drop. Fire yourself at the edge. Closest wins. Over it counts for nothing."""
from kit import *
def shelf(s, W, D, lean=7.5):
    """W wide, D deep. The edge is at y = 0 and the drop is towards you."""
    s.sat = 1.06; s.heavens([(-1, "0c3a5c"), (-.02, "e88a5a"), (.02, "ffb866"), (.07, "f08a6a"), (.15, "a878a0"), (.27, "3f78b8"), (.5, "1658a4"), (1, "0a3474")], .8, lean, (20, 1.6, "ffb060", 5), (.38, "ffc0a0", "5a70b0"), (.10, "ffc890", "6a5a90")); ice = s.stuff("ice", "004c68", "0c9cb4", .22, .12, .25, fine=.10, coat=.25, sharp=.26, dist=.03, lit=.26); cr = s.mat("crack", "a8f4ff", 0, .5, noise=0, lit=.25); snow = s.stuff("snow", "6498d0", "a8ccf0", .7, .9, .4, fine=.4); face = s.stuff("face", "0a5a8c", "5ad0e4", .5, .22, .7, fine=.5, coat=.8, squash=(1.6, 1, .25), dist=.3, lit=.10)
    s.box((0, D / 2, -.15), (W, D, .3), ice, bevel=.05); [s.box((sg * (W / 2 + 40.2), (D + .2) / 2, -.5), (80, D + .2, 1.2), snow, bevel=.12) for sg in (-1, 1)]; s.box((0, D + 14.2, -.5), (W + 200, 28, 1.2), snow, bevel=.12)
    R = random.Random(6)
    nx, nz = 420, 110; X, Z = np.meshgrid(np.linspace(-W / 2 - 20, W / 2 + 20, nx), np.linspace(0, 1, nz)); Q = np.random.default_rng(8); Y = np.zeros_like(X)  # the cliff: split columns of old ice, falling away
    for o in range(7): f = .42 * 1.75 ** o; p = Q.uniform(0, 6, 3); Y += (np.abs(np.sin(X * f + p[0] + .8 * np.sin(Z * 5 * f ** .5 + p[1]) + .5 * np.sin(X * f * .37 + p[2]))) ** .7) * .62 ** o
    for o in range(3): Y += .22 * .6 ** o * np.sin(Z * (9 + 13 * o) + 2.2 * np.sin(X * .5 * (o + 1)))
    Y = (Y - Y.min()) / (Y.max() - Y.min()); zz = -.16 - Z * 15; yy = .16 - Y * (.25 + Z * 1.9) - .02 + Z * 1.2; me = bpy.data.meshes.new("cliff"); me.from_pydata([(float(x), float(y), float(z)) for x, y, z in zip(X.ravel(), yy.ravel(), zz.ravel())], [], [(j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1) for j in range(nz - 1) for i in range(nx - 1)]); me.update(); s.obj(me, face, smooth=True)
    for i in range(46): x = R.uniform(-W / 2 - 10, W / 2 + 10); h = R.uniform(.4, 1.9); s.cone((x, -.02, -.10), (x, -.05, -.10 - h), R.uniform(.05, .13), .004, face, 8)
    for i in range(26): x, y = R.uniform(-W / 2, W / 2), R.uniform(.5, D); a = R.uniform(-1.2, 1.2) + (pi / 2 if i % 2 else 0); p = [(x, y, .004)]; [p.append((p[-1][0] + .8 * cos(a + R.uniform(-.5, .5)), p[-1][1] + .8 * sin(a + R.uniform(-.5, .5)), .004)) for _ in range(R.randint(2, 6))]; p = [q for q in p if abs(q[0]) < W / 2 and .2 < q[1] < D]; len(p) > 1 and s.tube(p, .010, cr)
    s.box((0, .16, .012), (W, .26, .02), s.mat("edge", "ff3a16", 0, .5, lit=1.6, noise=0), bevel=0)  # the last hand's width before the drop
    for k in range(1, 5): s.box((0, k * D / 5.2, .006), (W, .045, .006), cr, bevel=0)
    for sg in (-1, 1): [s.ball((sg * (W / 2 + 1.2 + R.uniform(0, 5)), R.uniform(0, D + 2), -.2), R.uniform(.7, 1.6), snow, 3) for _ in range(12)]
    nx, ny = 460, 90; X, Y = np.meshgrid(np.linspace(-100, 100, nx), np.linspace(48, 104, ny)); Q = np.random.default_rng(21); H = np.zeros_like(X); w = np.ones_like(X)  # a real ridge line, a long way off
    for o in range(7):
        f = .045 * 1.95 ** o; p = Q.uniform(0, 6, 6); r = 1 - np.abs(.5 * np.sin(X * f + p[0] + 1.3 * np.sin(Y * f * 1.1 + p[1])) + .5 * np.sin(Y * f * 1.4 + p[2] + 1.6 * np.sin(X * f * .7 + p[3]))) * 1.35; H += np.clip(r, 0, 1) ** 1.6 * w * .52 ** o; w = np.clip(r * 1.5, .15, 1)
    H = (H - H.min()) / (H.max() - H.min()); Z = -9 + 34 * H ** 1.5 * np.clip((Y - 46) / 26, 0, 1) * (.62 + .38 * np.sin(X * .055 + 1.1)); me = bpy.data.meshes.new("ridge"); me.from_pydata([(float(x), float(y), float(z)) for x, y, z in zip(X.ravel(), Y.ravel(), Z.ravel())], [], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]); me.update(); s.obj(me, s.stuff("peak", "3a5c94", "8fb4e0", .08, .9, .6, fine=.6, dist=1), smooth=True)
    s.fog = ("d89a88", D + 34, D + 150, .55); s.sun((-.42, -.80, -.36), 3.2, "ff9c5c").visible_glossy = False; s.sun((.5, .5, -.8), .7, "8cc8ff"); s.area((6, -15, 13), (0, D * .4, 0), 4600, "a8d4ff", 12, 6).visible_glossy = False
def trail(s, x0, y0, x1, y1, name):
    a, b = V((x0, y0, 0)), V((x1, y1, 0)); L = (b - a).length; t = math.atan2(y1 - y0, x1 - x0); [s.box((*(a.lerp(b, .5) + V((-sin(t), cos(t), 0)) * o)[:2], .010), (L, .10, .010), s.mat("cut", "e4f0f6", 0, .7, lit=.1, noise=0), (0, 0, t), 0) for o in (-.22, .22)]
def flag(s, name, x, y, h=1.7):
    """Your best so far stays in the ice."""
    s.keep += [(x, y, 0), (x + 1.0, y, h)]
    s.tube([(x, y, 0), (x, y, h)], .035, s.steel); s.box((x + .50, y, h - .36), (.98, .04, .74), s.mat("dark flag", "0b0d12", 0, .7, noise=0), bevel=0); s.badge(name, (x + .50, y - .03, h - .36), .27, 2.6)
def go(s, name, x, y, sc, pose="slide", frm=5.5, dx=0, r=.72): trail(s, x + dx, y + frm, x, y, name); s.player(name, pose, (x, y), math.degrees(math.atan2(-frm, -dx)) if pose in ("slide", "ready", "brace") else -90, sc, r=r)
def tv4():
    s = Stage(); s.eye = (0, -12, 10); shelf(s, 17, 11); go(s, "Priya", -5.4, 1.3, 1.62, "brace", 6, -.8); go(s, "Sam", -1.4, 3.7, 1.62, "slide", 6, .6); go(s, "Jo", 5.4, 5.4, 1.62, "slide", 4.4, -.6); trail(s, 3.0, 8, 2.3, .1, "Kit"); s.player("Kit", "flail", (2.2, -.75, -.75), -90, 1.62, ring=False); [flag(s, *f) for f in (("Priya", -7.6, .85), ("Sam", .2, 2.2), ("Jo", 4.6, 1.5), ("Kit", 6.9, .7))]; s.sparks((2.2, -.2, .1), 40, 1.3, "eaf6ff", 4, 1, r=.022)
    s.cam((0, -15.0, 7.0), (0, 3.6, 1.7), 38); s.shoot("brink-4")
def tv16():
    s = Stage(); s.eye = (0, -16, 14); shelf(s, 27, 16)
    for i, (n, x, y, p, f, dx) in enumerate([("Sam", -11.8, 2.2, "brace", 6, .4), ("Priya", -8.8, 5.4, "slide", 5, -.5), ("Jo", -9.9, 9.8, "slide", 4, .4), ("Kit", -6.2, 1.4, "brace", 7, .6), ("Nkechi", -5.4, 7.6, "slide", 5, -.4), ("Rowan", -3.0, 3.4, "slide", 6, .3), ("Dev", -2.0, 10.4, "ready", 3, 0), ("Hana", .2, 6.0, "slide", 5, .5), ("Bilal", 1.0, 1.7, "brace", 7, -.4), ("Freya", 3.6, 4.2, "slide", 6, -.5), ("Oskar", 3.0, 9.4, "slide", 4, .3), ("Ali", 6.0, 7.0, "slide", 5, .4), ("Tamsin", 8.6, 1.5, "brace", 7, .2), ("Marcus", 9.2, 5.6, "slide", 5, -.5), ("Bart", 11.6, 8.8, "slide", 4, -.4)]): go(s, n, x, y, 1.42, p, f, dx)
    trail(s, 6.4, 8, 5.7, .1, "Lu"); s.player("Lu", "flail", (5.7, -.7, -.7), -90, 1.42, ring=False); s.sparks((5.7, -.2, .1), 40, 1.3, "eaf6ff", 4, 1, r=.022)
    Q = random.Random(12); [flag(s, n, x, Q.uniform(.5, 1.1), 1.2) for n, x in zip(("Priya", "Jo", "Nkechi", "Dev", "Hana", "Lu", "Oskar", "Marcus", "Bart"), (-10.5, -9.2, -4.7, -3.4, -2.1, 2.5, 3.8, 10.1, 11.5))]  # clear of everybody
    s.cam((0, -18.6, 11.0), (0, 5.6, 1.5), 38); s.shoot("brink-16")
def win():
    s = Stage(); s.eye = (-3, -9, 2); shelf(s, 17, 11, 1.5); s.player("Priya", "champ", (-1.4, .75), -72, 1.6, r=.8); trail(s, -1.9, 9, -1.4, .9, "Priya"); trail(s, 3.4, 9, 3.2, .1, "Kit"); s.player("Kit", "flail", (3.2, -1.0, -1.5), -80, 1.5, ring=False); s.player("Sam", "slide", (1.4, 4.0), -100, 1.5); s.sparks((3.2, -.2, 0), 50, 1.5, "eaf6ff", 4, 1, r=.022)
    s.cam((-3.4, -10.6, 2.0), (.8, 2, 1.25), 29, (-1.4, .7, 1.7), 2.6); s.shoot("brink-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
