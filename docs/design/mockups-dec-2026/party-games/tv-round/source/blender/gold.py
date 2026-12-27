"""Gold Grab: one vault, two closing doors, and everybody can see how much you are carrying."""
from kit import *
def bar(s, at, rot=(0, 0, 0), k=1., m=None):
    if not hasattr(s, "barme"): s.barme = s.bm(lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=4, radius1=.5, radius2=.40, depth=1)); [setattr(v, "co", (Matrix.Rotation(pi / 4, 3, "Z") @ v.co)) for v in s.barme.vertices]; s.barme.materials.append(s.stuff("ingot", "f2a51c", "ffc04a", 3, .22, .05, metal=1., lit=.05))
    return s.obj(s.barme, None, at, rot, (1.36 * k, .62 * k, .27 * k), bevel=.03)
def stack(s, x, y, z, n, k, yaw=0, lean=0.):
    R = random.Random(n * 7 + int(x * 10)); 
    for i in range(n): bar(s, (x + lean * i * i * .02, y, z + .28 * k * i), (0, lean * .02 * i, rad(yaw) + R.uniform(-.12, .12) + (pi / 2 if i % 2 else 0) * 0), k)
def vault(s, W, gap, yd=-2.2, pile=(0, 5.2), pr=4.6, ph=3.0, n=420):
    """W: half the width. gap: half the space left between the doors."""
    s.sat = 1.06; s.world("9cc0e8", .26); a = s.stuff("conc", "0e3448", "1c5068", .5, .30, .10, fine=.5, coat=.5); st = s.stuff("brushed", "0c3c58", "18587c", 1.2, .34, .05, metal=.5, squash=(1, 1, 12)); door = s.stuff("doorst", "8c9cac", "b8c6d4", 1.2, .30, .05, metal=.9, squash=(1, 1, 12)); br = s.mat("fitting", "e0a040", 1, .28, noise=.05); dk = s.mat("vdark", "0a1c2c", .6, .4, noise=.05); D = 9.5
    s.box((0, 2, -.2), (W * 2 + 8, 24, .4), a, bevel=0); [s.box((x, 3, .003), (.04, 13, .006), dk, bevel=0) for x in np.arange(-W, W + 1, W / 4)]; [s.box((0, y, .003), (W * 2, .04, .006), dk, bevel=0) for y in np.arange(yd + 2.4, D, 2.4)]
    s.box((0, yd - 7.0, .004), (W * 2 + 8, 12.8, .008), s.stuff("out", "0c2030", "163448", .6, .5, .1), bevel=0)  # outside the vault: safe
    box = s.bm(lambda b: bmesh.ops.create_cube(b, size=1)); box.materials.append(st); hd = s.bm(lambda b: bmesh.ops.create_cube(b, size=1)); hd.materials.append(br)
    for side in (0, 1, 2):  # deposit boxes on three walls
        for i in range(int(2 * W / 1.5) if side == 0 else 6):
            for j in range(6):
                u, z = (-W + .75 + i * 1.5), .55 + j * 1.0; p, r = ((u, D, z), 0) if side == 0 else (((-1 if side == 1 else 1) * W, yd + 2.4 + i * 1.5, z), pi / 2); s.obj(box, None, p, (0, 0, r), (1.42, .3, .92), bevel=.03); q = (p[0], p[1] - .18, p[2]) if side == 0 else (p[0] + (.18 if side == 1 else -.18), p[1], p[2]); s.obj(hd, None, q, (0, 0, r), (.34, .08, .10))
    s.box((0, D + .22, 3.4), (W * 2 + 1.2, .1, 6.8), st, bevel=0)
    [s.box((sg * (W + .45), 4, 5), (.4, 14, 13), dk, bevel=0) for sg in (-1, 1)]; s.box((0, D - .1, 6.9), (W * 2, .4, .16), s.glow("f2f7ff", 6), bevel=0); s.box((0, D + .3, 9), (W * 2 + 2, .4, 4.4), dk)
    for sg in (-1, 1):  # the doors, a metre thick, and the way out between them
        L = W + 4 - gap; x = sg * (gap + L / 2); s.box((x, yd, .75), (L, 1.1, 1.5), door, bevel=.08); s.box((x, yd - .02, 1.52), (L - .3, .7, .08), br, bevel=.02); s.box((sg * (gap + .05), yd, .75), (.14, 1.16, 1.52), s.glow("ff2408", 6), bevel=0); [s.cyl((sg * (gap + 1.3 + i * 1.7), yd - .58, .75), .36, .14, br, rot=(pi / 2, 0, 0), n=32) for i in range(int(L / 1.7))]
        s.area((sg * gap, yd - .2, 1.7), (0, yd - 1, 0), 60, "ff2408", 1, 1)
    s.box((0, yd, .012), (gap * 2, 1.1, .02), s.mat("sill", "ff2408", 0, .5, lit=.5, noise=0), bevel=0)
    R = random.Random(3)
    for i in range(n): r = pr * math.sqrt(R.random()); t = R.uniform(0, 2 * pi); h = ph * (1 - r / pr) * R.uniform(.2, 1); bar(s, (pile[0] + r * 1.35 * cos(t), pile[1] + r * .62 * sin(t), .15 + h), (R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(0, pi)), 1.1)
    s.area((pile[0], pile[1] - .5, ph + 2.6), (pile[0], pile[1] - 1.5, 0), 700, "ffb444", pr * 1.6, 3); s.cyl((pile[0], pile[1], .3), pr * .9, ph * .8, s.mats["ingot"], r2=.4, n=24).scale = (1.3, .6, 1)
    s.area((0, -8, 14), (0, 1, 0), 3000, "f4f8ff", 14, 4); s.area((0, 3, 13), (0, 3, 0), 2200, "e8f2ff", W * 1.4, 5); s.area((-W, -10, 8), (0, 0, 0), 700, "dfe9ff", 4, 4)
def carry(s, name, x, y, n, sc, yaw=-90, pose="lift", lean=0., **k):
    s.player(name, pose, (x, y), yaw, sc, **k)
    if n: stack(s, x, y, 2.42 * sc, n, .92 * sc / 1.4, 0, lean)
def spill(s, x, y, n, sc=1.):
    R = random.Random(5); [bar(s, (x + R.uniform(-1.5, 1.5), y + R.uniform(-1.0, 1.0), R.uniform(.2, 2.6)), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3)), .95 * sc) for _ in range(n)]
def tv4():
    s = Stage(); s.eye = (0, -16, 10); vault(s, 9.5, 3.1, -1.9, (0, 6.0), 4.4, 2.6)
    carry(s, "Sam", -.9, -3.4, 3, 1.55, -80); carry(s, "Dev", 1.2, .9, 7, 1.55, -95, lean=1.4); s.player("Rowan", "shove", (-4.6, 1.0), 4, 1.55); s.player("Kit", "hit", (-2.3, 1.1, .35), -172, 1.55); spill(s, -2.7, 1.0, 7)
    s.cam((0, -15.4, 9.8), (0, .6, 1.6), 44); s.shoot("gold-4")
def tv16():
    s = Stage(); s.eye = (0, -20, 13); vault(s, 12.5, 4.3, -2.6, (0, 7.4), 5.6, 2.9, 620)
    for n, x, y, b, w, l in [("Sam", -3.0, -4.6, 3, -80, 0), ("Jo", .5, -5.0, 5, -90, -.6), ("Ali", 5.4, -5.2, 2, -100, 0), ("Nkechi", -1.5, -1.7, 4, -85, .6), ("Kit", 2.1, -1.6, 3, -95, 0), ("Dev", -3.7, 1.5, 7, -70, 1.4), ("Rowan", .3, 1.6, 5, -90, 0), ("Tamsin", 4.5, 1.4, 6, -110, -1.2), ("Lu", -.9, 4.5, 3, -90, 0), ("Hana", 3.0, 4.4, 2, -90, 0), ("Oskar", -4.8, 4.4, 1, -80, 0)]: carry(s, n, x, y, b, 1.36, w, lean=l, r=.72)
    s.player("Priya", "shove", (-9.2, 2.4), 6, 1.36, r=.72); s.player("Bart", "hit", (-7.1, 2.4, .3), -172, 1.36, r=.72); spill(s, -7.5, 2.3, 6, .9); s.player("Bilal", "run", (7.6, 2.8), 200, 1.36, r=.72); s.player("Freya", "run2", (9.6, .4), 190, 1.36, r=.72); s.player("Marcus", "slide", (7.3, -.2), 185, 1.36, r=.72)
    s.cam((0, -20.6, 14.6), (0, .15, .9), 46); s.shoot("gold-16")
def win():
    s = Stage(); s.eye = (0, -12, 3); vault(s, 9.5, 1.0, -1.0, (0, 6), 4.4, 2.6); s.player("Dev", "champ", (-1.5, -4.2), -72, 1.6, r=.9); s.player("Rowan", "flail", (.2, .7), -90, 1.35, ring=False); R = random.Random(8); [bar(s, (.9 + (i % 5) * .95 + R.uniform(-.1, .1), -3.6 + (i // 5 % 2) * .5, .16 + (i // 10) * .30), (0, 0, R.uniform(-.2, .2)), .95) for i in range(28)]
    s.spot((-4, -12, 8), (-1.2, -4, 1.4), 1400, "fff6ea", 34); s.cam((-2.4, -12.2, 2.4), (.7, -1.4, 1.75), 30, (-1.5, -4.2, 1.8), 2.4); s.shoot("gold-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
