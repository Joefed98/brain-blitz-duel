"""Last Floor: three glass floors in a tower. Every tile you leave drops, and so will you."""
from kit import *
CO = ["3dffb0", "2fe0d0", "35b4ff"]
def tower(s, R, levels, size, gone, going, cut=None):
    """gone/going: per level, lists of (x, y) near which tiles have fallen or are about to."""
    s.world("04160f", .5); pts = [(x * .95, y * .95) for x, y in s.hexpts(size)]
    for L, z in enumerate(levels):
        gl = s.mat(f"tile{L}", ["0f3a2c", "0c3338", "0e2a44"][L], .35, .10, 1, noise=.03); e = s.glow(CO[L], 5.5); lo = s.glow(CO[L], 2.2)
        for x, y in s.hexes(R, size):
            if any(math.hypot(x - a, y - b) < c for a, b, c in gone[L]): continue
            hot = any(math.hypot(x - a, y - b) < size * .9 for a, b in going[L]); dz = -.10 if hot else 0; s.poly(pts, .16, gl, (x, y, z + dz), bevel=.03); s.ring((x, y, z + dz + .005), size * .90, .026 if hot else .018, s.glow("ff3a2a", 16) if hot else e, 6, pi / 6, pi / 6 + 2 * pi)
            if hot: s.poly([(a * .78, b * .78) for a, b in pts], .008, s.veil("ff2a1a", .16, .9), (x, y, z + dz + .02), bevel=0)
            elif (round(x / size * 2) + round(y / size)) % 4 == 0: s.poly([(a * .5, b * .5) for a, b in pts], .008, s.veil(CO[L], .10, .9), (x, y, z + .01), bevel=0)
        s.ring((0, 0, z - .1), R + 1.0, .20, s.gun, 96); s.ring((0, 0, z + .08), R + .92, .04, s.glow(CO[L], 10), 96)
        for i in range(6): a = pi / 3 * i + pi / 6; s.box(((R + 1.5) * cos(a), (R + 1.5) * sin(a), z - .1), (1.1, .5, .4), s.steel, (0, 0, a), .05)
    H = levels[0] - levels[-1]
    for i in range(6):
        a = pi / 3 * i + pi / 6; x, y = (R + 2) * cos(a), (R + 2) * sin(a)
        if y < 0: continue
        s.cyl((x, y, levels[-1] + H / 2 + 1), .36, H + 14, s.gun, n=24); s.box((x * .965, y * .965, levels[-1] + H / 2 + 1), (.05, .12, H + 12), s.glow("3dffb0", 6), (0, 0, a), 0)
    # the pit, with the charge that sends you back up
    b = levels[-1] - 3.6; s.cyl((0, 0, b), R + 5, .2, s.wet, bevel=0); [s.ring((0, 0, b + .15), r, .07, s.glow("ff3a2a", 9), 90) for r in np.arange(1.5, R + 3, 1.7)]; s.point((0, 0, b + 1.2), 900, "ff3a2a", 1)
    s.greeble(-R - 14, R + 14, R + 6, b, levels[0] + 9, 90, 1.8, ("2fe0a0", "2fe0a0", "ffb84a"), 9, 5)
    s.area((-10, -14, levels[0] + 9), (0, 0, levels[0]), 1300, "eafff6", 5, 5); s.area((12, 9, levels[0] + 5), (0, 0, levels[1]), 1700, "3dffb0", 3, 9); s.area((-12, 9, levels[0] + 5), (0, 0, levels[1]), 1100, "ffc07a", 3, 9); [s.area((0, -R - 4, z + 2.4), (0, 0, z), 420, "bfe8ff", 9, 1) for z in levels[1:]]
def tile(s, x, y, z, size, rot): s.poly([(a * .95, b * .95) for a, b in s.hexpts(size)], .16, s.mat("tile0", "0f3a2c"), (x, y, z), rot, .03); 
def tv4():
    s = Stage(); L = [3.2, -.8, -4.6]; q = .95; g = [[(.6, -2.6, 1.7), (-1.0, 2.6, 1.1), (4.3, 1.9, 1.0)], [(-2.2, -.7, 1.1), (.4, 1.6, 1.1)], []]
    P = {"Jo": (-3.0, -1.2, L[0]), "Kit": (3.0, -.2, L[0]), "Priya": (3.3, -2.0, L[1])}; tower(s, 5.2, L, q, g, [[P["Jo"][:2], P["Kit"][:2], (-1.6, -.3)], [P["Priya"][:2]], []])
    s.player("Jo", "leap", (-2.8, -1.2, L[0] + .1), -20, 1.42, floor=L[0] - .08, r=.7); s.player("Kit", "run2", P["Kit"], 200, 1.42, floor=L[0] - .08, r=.7); s.player("Priya", "run", P["Priya"], 160, 1.42, floor=L[1] - .08, r=.7); s.player("Nkechi", "fly", (.2, -2.7, 2.5), 20, 1.42, ring=False)
    [tile(s, x, y, z, q, r) for x, y, z, r in [(.9, -3.4, 2.2, (.4, .3, 0)), (-1.6, -3.6, 1.7, (-.5, .6, 0)), (4.6, 1.8, 1.0, (.3, -.5, 0))]]
    s.cam((0, -17.8, 8.0), (0, 0, 2.55), 33); s.shoot("floor-4")
def tv16():
    s = Stage(); L = [3.7, -.2, -4.0]; q = .92; R = 7.6; g = [[(1.6, -3.0, 1.7), (-4.4, 1.4, 1.5), (4.8, 2.4, 1.6), (-1.2, 4.6, 1.3)], [(-3.0, -2.8, 1.4), (2.6, .8, 1.2), (6, -2, 1.0)], [(0, -4.6, 1.1)]]
    T = [("Sam", "leap", -1.4, -4.6, 0, 170), ("Priya", "run", -4.8, -2.6, 0, 20), ("Jo", "run2", 4.6, -3.6, 0, 200), ("Kit", "run", -.6, .4, 0, 150), ("Nkechi", "brace", 6.4, -.6, 0, -120), ("Rowan", "run2", 1.8, 3.6, 0, 0), ("Dev", "flail", -6.4, -.4, 0, -40), ("Hana", "run", -5.6, -3.4, 1, 0), ("Bilal", "leap", -.8, -4.4, 1, 20), ("Freya", "run2", 3.2, -4.0, 1, 170), ("Lu", "run", 6.2, .4, 1, -160), ("Oskar", "ready", -5.9, .4, 1, -60), ("Ali", "run", -3.8, -4.6, 2, 10), ("Tamsin", "brace", 3.0, -5.0, 2, -100)]
    tower(s, R, L, q, g, [[(x, y) for _, _, x, y, l, _ in T if l == k] for k in range(3)])
    for n, p, x, y, l, w in T: s.player(n, p, (x, y, L[l]), w, 1.24, floor=L[l] - .08, r=.66)
    s.player("Marcus", "fly", (1.7, -3.6, 1.4), 20, 1.12, ring=False); s.player("Bart", "flail", (-3.0, -4.2, -3.0), 160, 1.12, ring=False); [tile(s, x, y, z, q, r) for x, y, z, r in [(2.6, -2.4, 2.4, (.4, .3, 0)), (.6, -2.8, 2.0, (-.5, .6, 0)), (4.8, 2, 1.6, (.3, -.5, 0)), (-4.4, 1.0, 2, (.5, .4, 0))]]
    s.cam((0, -24.6, 9.2), (0, 0, .35), 34); s.shoot("floor-16")
def win():
    s = Stage(); L = [2.2, -2.6, -7.0]; q = .95; tower(s, 5.2, L, q, [[(2.6, -.4, 2.4), (-3.6, 2.4, 1.6), (.9, 3.2, 1.6), (.4, -2.6, 1.3)], [(2, 0, 1.4)], []], [[(-1.6, -1.4), (-2.6, -2.6)], [], []]); s.player("Priya", "champ", (-1.6, -1.4, L[0] - .06), -62, 1.34, floor=L[0] - .08, r=.72); s.player("Kit", "fly", (2.6, -1.0, .9), 150, 1.25, ring=False); [tile(s, x, y, z, q, r) for x, y, z, r in [(1.7, -.2, 1.0, (.4, .3, 0)), (3.7, -.6, .1, (-.5, .6, 0)), (2.4, .8, -.8, (.3, -.5, 0)), (.6, -2.4, .6, (.7, .2, 0))]]; s.sparks((2.0, -.5, 1.9), 50, 1.8, "ff9a7a")
    s.cam((-3.2, -9.8, 4.1), (.75, 0, 2.55), 28, (-1.6, -1.4, 4), 2.0); s.shoot("floor-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
