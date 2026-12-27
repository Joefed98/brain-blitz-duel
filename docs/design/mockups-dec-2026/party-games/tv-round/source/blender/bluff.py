"""Bluff: a card room late on. Dice under cups, one bid in the middle, and somebody has to call it."""
from kit import *
PIPS = {2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)]}
BOLT = [(0.054, 0.154), (-0.063, -0.010), (-0.007, -0.010), (-0.052, -0.154), (0.063, 0.018), (0.011, 0.018)]
def die(s, v, at, yaw=0., k=.42, on=None, tilt=0., same=False):
    """v on top. The bolt stands where a one would be, and counts as anything. on: this one counts towards the bid."""
    m = s.mat("ivory on", "fff0c8", 0, .3, .8, lit=1.0, litcol="ffca60", noise=0) if on else s.mat("ivory off", "8f8a80", 0, .35, .6, noise=0) if on is False else s.mat("ivory", "efe6d2", 0, .3, .8, noise=0); ink = s.mat("pip", "15120f", 0, .4, noise=0); B = Matrix.Translation(V(at) + V((0, 0, k / 2))) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(tilt, 4, "X"); o = s.box((0, 0, 0), (k, k, k), m, bevel=k * .13); o.matrix_world = B
    side = {1: (2, 3), 2: (6, 3), 3: (6, 2), 4: (6, 5), 5: (6, 4), 6: (3, 5)}[v]
    if same: side = (v, 7 - v)  # the bid's die has one number on it, so it reads from any seat
    for n, r in ((v, Matrix.Identity(4)), (v if same else side[0], Matrix.Rotation(pi / 2, 4, "X")), (side[1], Matrix.Rotation(-pi / 2, 4, "X") @ Matrix.Identity(4)), (7 - side[1] if side[1] != 6 else 2, Matrix.Rotation(pi / 2, 4, "Y"))):
        if n == 1: p = s.poly([(x * k * 2.1, y * k * 2.1) for x, y in BOLT], .012, s.mat("diebolt", "c98a10", .3, .4, lit=.3, noise=0), bevel=0); p.matrix_world = B @ r @ Matrix.Translation((0, 0, k / 2)); continue
        for x, y in PIPS[n]: c = s.cyl((0, 0, 0), k * .095, .012, ink, n=20, bevel=0); c.matrix_world = B @ r @ Matrix.Translation((x * k * .25, y * k * .25, k / 2))
def cup(s, name, at, k=1., tilt=(0, 0, 0)):
    x, y, z = at; lea = s.stuff("leather", "17110d", "2c2018", 5, .45, .3, fine=.4, coat=.3); s.cyl((x, y, z + .42 * k), .40 * k, .84 * k, lea, r2=.32 * k, n=48, rot=tilt, bevel=.05); s.ring((x, y, z + .05), .41 * k, .045, s.mat("brass", "d9a24a", 1, .22, noise=.05), 48); s.ring((x, y, z + .52 * k), .385 * k, .035, s.glow(COL[name], 3), 48)
def chips(s, name, at, n):
    m = s.mat("chip" + COL[name], COL[name], .1, .4, .4, noise=0); w = s.mat("chipw", "e8e2d4", .1, .4, noise=0); R = random.Random(n)
    for i in range(n): x, y = at[0] + (i // 6) * .46, at[1]; s.cyl((x + R.uniform(-.02, .02), y + R.uniform(-.02, .02), at[2] + .05 + (i % 6) * .10), .21, .09, m if i % 2 == 0 else w, n=28, bevel=.015)
def room(s, a, b, TZ=1.02):
    """An oval table, a wide by b deep, and a low lamp over it."""
    s.sat = 1.06; s.world("4a3020", .5); felt = s.stuff("felt", "00462e", "086244", 1.2, .95, .12, fine=1.5); wal = s.stuff("walnut", "34160a", "5c2c14", .9, .3, .10, squash=(1, 4, 1), coat=.7); fl = s.stuff("carpet", "081c26", "103040", 1.5, .95, .3); br = s.mat("brass", "d9a24a", 1, .22, noise=.05)
    def oval(x, y, h, m, z, bev): N = 120; return s.poly([(x * cos(2 * pi * i / N), y * sin(2 * pi * i / N)) for i in range(N)], h, m, (0, 0, z), bevel=bev)
    s.box((0, 4, -.05), (70, 50, .1), fl, bevel=0); oval(a, b, .22, wal, TZ - .02, .06); oval(a - .30, b - .30, .05, felt, TZ + .02, 0); oval(a * .5, b * .5, .9, wal, TZ - .2, .05); N = 160; s.tube([((a - .30) * cos(2 * pi * i / N), (b - .30) * sin(2 * pi * i / N), TZ + .02) for i in range(N)], .030, br, True)
    Y = b + 7.0; s.box((0, Y, 5), (60, .4, 14), s.stuff("green wall", "04282a", "0a4244", .5, .7, .1), bevel=0); s.box((0, Y - .25, 1.3), (60, .2, 2.6), wal, bevel=.03); s.box((0, Y - .4, 2.65), (60, .3, .14), br, bevel=.02)
    for i in range(7): x = (i - 3) * a * .62; s.box((x, Y - .3, 5.4), (3.0, .14, 3.6), wal, bevel=.05); s.box((x, Y - .4, 5.4), (2.5, .10, 3.1), s.mat("night" + str(i % 2), "081c40", 0, .9, 0, lit=.20, litcol=("1c58b8", "2450a4")[i % 2], noise=0), bevel=0); s.spot((x, Y - 3, 9), (x, Y, 5), 420, "ffb458", 46, .8); s.cyl((x + a * .31, Y - .75, 3.75), .30, .55, s.glow("ffb04c", 4), r2=.20, n=32, bevel=0); s.point((x + a * .31, Y - 1.2, 3.8), 170, "ff9c38", .3); W_ = random.Random(i + 3); [s.ball((x + W_.uniform(-1.1, 1.1), Y - .47, W_.uniform(3.95, 6.4)), W_.choice((.05, .07, .10)), s.glow(W_.choice(("ffb04a", "ffc878", "ffb04a", "6cc8f0")), W_.choice((2, 4))), 2) for _ in range(16)]
    s.area((0, 0, 9.0), (0, 0, 0), 3000, "ffe2b4", a * 1.5, b * 1.1); s.area((0, -b - 9, 9), (0, 0, 1.6), 1700, "ffeedd", a * 1.6, 4); s.area((-a - 5, 5, 6), (0, 0, 1.5), 900, "9fb6d8", 3, 6); s.area((a + 5, 5, 6), (0, 0, 1.5), 900, "ffb878", 3, 6); s.TZ = TZ + .05; return a, b
def bid(s, n, v, at=(0, 0), k=1.):
    """The bid, on the table for everybody: how many, and of what."""
    x, y = at; z = s.TZ; br = s.mats["brass"]; s.poly([(p * k * 2.1, q * k * .95) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .10, br, (x, y, z + .08), bevel=.05); s.poly([(p * k * 2.0, q * k * .85) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .02, s.mat("slate", "101216", .1, .5, noise=0), (x, y, z + .10), bevel=0); s.text(str(n), (x - .90 * k, y - .05, z + .72 * k), 1.75 * k, s.mat("num", "fff0cc", 0, .4, lit=1.1, noise=0), (rad(62), 0, 0), .06); die(s, v, (x + .95 * k, y, z + .12), .0, 1.08 * k, same=True)
def seat(s, i, n, a, b, lo=-28, hi=208):
    """Round the far side and both ends, evenly along the rail: nobody has their back to the room."""
    T = np.radians(np.linspace(lo, hi, 400)); P = np.array([(a * cos(t), b * sin(t)) for t in T]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.interp(d[-1] * i / (n - 1), d, T); return t
def sit(s, name, t, a, b, sc, pose, out=.75, ch=5, k=1., c=True):
    x, y = a * cos(t), b * sin(t); n = V((b * cos(t), a * sin(t), 0)).normalized(); s.player(name, pose, (x + n.x * out, y + n.y * out), math.degrees(math.atan2(-n.y, -n.x)) * .55 - 90 * .45 if n.y > 0 else math.degrees(math.atan2(-n.y, -n.x)), sc, ring=False); u = V((-n.y, n.x, 0)); p = V((x, y, 0)) - n * .95 * k; q = p - n * 0 + u * .72 * k
    s.badge(name, (x + n.x * .02, y - (.08 if n.y > 0 else 0), s.TZ + .02), .01, 1)
    s.ngon((p.x, p.y, s.TZ), .50 * k, .62 * k, 56 if NAMES.index(name) < 7 else 4 if NAMES.index(name) < 14 else 3, s.glow(COL[name], 2.6), .02, 0 if NAMES.index(name) < 7 else -pi / 2)
    if c: cup(s, name, (p.x, p.y, s.TZ), k)
    chips(s, name, (q.x, q.y, s.TZ), ch); return p, n, u
def tv4():
    s = Stage(); s.eye = (0, -10, 8); room(s, 4.7, 2.9); s.lit = 1.2; bid(s, 6, 4, (0, -.55), .72)
    for i, (n, p, c) in enumerate((("Kit", "point", 9), ("Sam", "stand", 6), ("Freya", "hold", 11), ("Dev", "stand", 4))): sit(s, n, seat(s, i, 4, 4.7, 2.9, 8, 172), 4.7, 2.9, 1.55, p, .8, c, 1.05)
    s.spot((3.6, -4.2, 9), (4.9, -.3, 1.4), 2200, "ffeccc", 26, .4); s.cam((0, -11.4, 6.2), (0, .75, 1.45), 47); s.shoot("bluff-4")
def tv16():
    s = Stage(); s.eye = (0, -16, 14); a, b = 7.6, 5.7; room(s, a, b); s.lit = 1.3; bid(s, 7, 4, (0, -.4), 1.45); V4 = dict(Sam=4, Priya=2, Jo=1, Kit=6, Nkechi=4, Rowan=3, Dev=4, Hana=5, Bilal=2, Freya=4, Lu=6, Oskar=1, Ali=3, Tamsin=5, Marcus=4, Bart=2); O = ["Marcus", "Kit", "Hana", "Sam", "Lu", "Priya", "Nkechi", "Dev", "Rowan", "Oskar", "Freya", "Bilal", "Jo", "Ali", "Tamsin", "Bart"]
    for i, n in enumerate(O):
        t = seat(s, i, 16, a, b); p, m, u = sit(s, n, t, a, b, 1.78, "point" if n == "Bart" else "flail" if n == "Dev" else ("stand", "brace", "hold", "stand", "ready")[i % 5], 1.0, 2 + (i * 5) % 9, 1.0, False); die(s, V4[n], (p.x, p.y, s.TZ), .2 * (i % 3 - 1), .72, V4[n] in (4, 1)); c = p - m * 1.0; tr = i % 3 != 1; s.cyl((c.x, c.y, s.TZ + .05), .30, .10, s.mat("true", "f2ead8", 0, .4, lit=.25, noise=0) if tr else s.mat("lie", "8e1410", 0, .4, lit=.35, noise=0), n=32, bevel=.02)
    s.cam((0, -16.0, 13.2), (0, .9, 1.0), 46); s.shoot("bluff-16")
def win():
    s = Stage(); s.eye = (0, -9, 3); room(s, 4.7, 2.9); s.lit = 1.2; s.player("Freya", "champ", (-1.0, 3.6), -76, 1.6, ring=False); s.player("Kit", "flail", (2.4, 3.3), -110, 1.5, ring=False); s.player("Dev", "stand", (5.2, 2.9), -120, 1.5, ring=False)
    for k in range(4): chips(s, ("Freya", "Kit", "Dev", "Sam")[k], (-2.6 + k * 1.05, 1.5 - .25 * (k % 2), s.TZ), 12)
    for x, y, v, w in ((1.9, .7, 4, .3), (2.5, .2, 4, .9), (1.4, .1, 1, -.2), (2.9, .9, 2, .5)): die(s, v, (x, y, s.TZ), w, .46, v in (4, 1))
    s.spot((-3, -5, 9), (-1, 3.6, 2.2), 1500, "fff0da", 24); s.cam((-1.9, -6.6, 3.2), (.6, 2.6, 2.15), 35, (-1, 3.6, 2.4), 2.6); s.shoot("bluff-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
