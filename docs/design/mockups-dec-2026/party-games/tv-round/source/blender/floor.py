"""Last Floor: stone columns in the sea. Every stone you leave sinks a step."""
from kit import *
H = [0, -1.0, -2.0]
def coast(s, rx, ry, size, low, mid, hot, seed=1):
    """low, mid: patches already worn down, as (x, y, radius). hot: stones about to drop, by the point they are nearest to."""
    s.sat = 1.05; s.heavens([(-1, "06506a"), (-.02, "e8b080"), (.03, "ffcf8a"), (.10, "f0b89a"), (.2, "8ab8d8"), (.4, "3a8cd0"), (1, "1a5cb0")], .95, 0, (-24, 9, "ffc070", 9), (.36, "fff0dc", "7a9cc8"), (.10, "ffe4c0", "8a8cb0")); C = [(x, y) for x, y in s.hexes(max(rx, ry) + 1, size) if (x / rx) ** 2 + (y / ry) ** 2 < 1]; R = random.Random(seed)
    top = [s.stuff("st0", "9c7c50", "c09c6c", .9, .75, .35, fine=.7), s.stuff("st1", "4c5254", "686860", .9, .6, .35, fine=.7), s.stuff("st2", "123c48", "24565e", .9, .35, .3, fine=.7, coat=.5)]; pts = s.hexpts(size * .965); near = lambda L, x, y: any(math.hypot(x - a, y - b) < r for a, b, r in L); lev = {}
    HT = {min(C, key=lambda c: math.hypot(c[0] - a, c[1] - b)) for a, b in hot}
    for x, y in C:
        k = 2 if near(low, x, y) else 1 if near(mid, x, y) else 0
        if near([(a, b, r * .52) for a, b, r in low], x, y): lev[(x, y)] = 3; s.poly(pts, 1.2, top[2], (x, y, -3.35), bevel=.04); continue
        z = H[k] + R.uniform(-.05, .05); lev[(x, y)] = k; s.poly(pts, 5 + z, top[k], (x, y, z), bevel=.05)
        if (x, y) in HT: s.ngon((x, y, z + .01), size * .70, size * .93, 6, s.glow("ff3a10", 7), .05, pi / 6); s.poly([(a * .70, b * .70) for a, b in pts], .01, s.mat("hotst", "5a1408", 0, .6, lit=.5, litcol="ff3a10", noise=0), (x, y, z + .02), bevel=0)
    sea = s.stuff("sea", "005a7a", "10a8b0", .16, .08, .8, fine=.14, dist=.35, coat=1, sharp=.24, lit=.10, squash=(1, 1.6, 1)); s.box((0, 0, -3.35), (160, 160, .1), sea, bevel=0); foam = s.stuff("foam", "d0f0f0", "ffffff", 2, .9, .5, fine=.9)
    for x, y in C:  # surf round every column that meets the sea
        if any((x + a, y + b) and not any(math.hypot(x + a - p, y + b - q) < .2 and lev[(p, q)] < 3 for p, q in C if abs(p - x) < 3 and abs(q - y) < 3) for a, b in [(size * 1.732 * cos(t), size * 1.732 * sin(t)) for t in np.arange(6) * pi / 3]):
            for _ in range(5): t = R.uniform(0, 2 * pi); s.ball((x + size * 1.05 * cos(t), y + size * 1.05 * sin(t), -3.30), R.uniform(.12, .34), foam, 2).scale = (1.5, 1.2, .22)
    for i in range(16): t = R.uniform(.12, .88) * pi; f = R.uniform(24, 46); s.poly([(p * R.uniform(1.5, 3), q * R.uniform(1.5, 3)) for p, q in s.hexpts(1)], 9, top[2], (f * cos(t), f * sin(t), R.uniform(-2.4, 2.5)), bevel=.1)
    s.fog = ("e0b898", ry * 3 + 24, 150, .6); s.area((-14, 10, 18), (0, 0, 0), 16000, "ffc888", 6, 6); s.area((6, -18, 16), (0, 0, 0), 8000, "bcdcff", 10, 6); s.lev = lev; s.C = C; s.size = size
def on(s, name, pose, x, y, yaw, sc, up=0., **k):
    c = min(s.C, key=lambda c: math.hypot(c[0] - x, c[1] - y)); l = s.lev[c]; z = H[l] if l < 3 else -3.3; s.player(name, pose, (*c, z + up), yaw, sc, floor=z + .03, **k); return c, z
def tv4():
    s = Stage(); s.eye = (0, -16, 12); coast(s, 8.6, 5.4, .98, [(3.4, -1.2, 2.9), (-5.6, 2.4, 1.5)], [(2.8, -.8, 4.2), (-5.0, 2.0, 2.9), (-1.2, -4.2, 1.8)], [(-3.1, -.6), (-3.9, -1.9), (.9, 3.0), (2.3, 3.4), (5.9, 1.4), (5.0, 2.4)])
    on(s, "Jo", "run", -2.4, .4, 40, 1.62, r=.62); on(s, "Kit", "leap", -.6, 3.0, 175, 1.62, .4, r=.62); on(s, "Priya", "run2", 6.4, -.1, -70, 1.62, r=.62); on(s, "Nkechi", "flail", 2.7, -2.4, -80, 1.62, .1, r=.62)
    s.cam((0, -16.2, 12.6), (0, -.35, -.3), 46); s.shoot("floor-4")
def tv16():
    s = Stage(); s.eye = (0, -21, 16); coast(s, 11.8, 7.6, 1.0, [(5.2, -2.0, 3.0), (-6.0, 4.4, 1.9), (-2.4, -4.8, 1.9)], [(4.8, -1.4, 4.7), (-6.8, 3.0, 3.8), (-2.8, -4.2, 3.2), (3.6, 6.0, 1.9)], [(-2.0, 1.2), (-3.6, .4), (1.0, 3.0), (2.2, 4.4), (8.8, 2.2), (-8.8, -1.6), (-7.8, -2.8), (.6, -1.4), (7.4, 4.0)], 2)
    for n, p, x, y, w in [("Sam", "run", -.3, 1.4, 30), ("Priya", "leap", -5.0, .1, 175), ("Jo", "run2", 3.0, 5.0, 40), ("Kit", "run", -1.6, 5.4, 200), ("Nkechi", "ready", .6, .0, -80), ("Rowan", "run2", 10.0, 1.2, -70), ("Dev", "brace", -4.2, 6.2, -80), ("Hana", "run", -9.8, -.6, 100), ("Bilal", "flail", 4.6, -3.0, -80), ("Freya", "run", 1.6, -3.4, -160), ("Lu", "leap", 6.0, 5.0, 10), ("Oskar", "ready", -8.4, 1.6, -70), ("Ali", "run2", -5.6, -3.2, -160), ("Tamsin", "run", 7.4, -4.0, 30), ("Marcus", "brace", 3.0, 1.8, -90), ("Bart", "flail", -1.4, -5.6, -90)]: on(s, n, p, x, y, w, 1.40, .3 if p == "leap" else 0, r=.66)
    s.cam((0, -21.4, 17.2), (0, -.45, -.6), 46); s.shoot("floor-16")
def win():
    s = Stage(); s.eye = (-3, -11, 3); coast(s, 7.0, 4.4, 1.05, [(4.6, .4, 3.6), (-.5, 4.2, 2.0), (-6.4, .5, 2.2)], [(1.8, 1.4, 1.6), (-4.6, 1.0, 1.4)], [(.2, 1.4)], 3); (x, y), z = on(s, "Priya", "champ", -1.3, -1.6, -66, 1.55, r=.7); s.player("Kit", "fly", (4.2, -.9, -1.2), 160, 1.4, ring=False)
    s.sparks((4.6, -.6, -3.0), 40, 1.6, "e8f4f4", 6, 1.5, r=.03); s.cam((x - 2.2, -10.6, 1.9), (.7, 0, 1.15), 28, (x, y, 1.6), 2.4); s.shoot("floor-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
