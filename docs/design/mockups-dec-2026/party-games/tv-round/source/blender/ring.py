"""Ring Out: a floor of steel plates over a storm in a shaft. Charge up, let go, and mind the edge."""
from kit import *

def shaft(s, R, gone, going):
    """Rings of steel plate. gone and going: (first angle, last angle) round the outer ring, in degrees."""
    s.world("120a24", .5); hit = lambda L, a: any(p <= a % 360 <= q for p, q in L); B = [0, 1.5] + list(np.linspace(1.5, R, max(3, round((R - 1.5) / 1.65)) + 1)[1:])
    s.cyl((0, 0, -.2), 1.44, .42, s.steel, bevel=.06); s.cyl((0, 0, .02), 1.1, .06, s.gold, bevel=.02); s.cyl((0, 0, .05), .92, .06, s.black, bevel=.02); s.poly([(x * 3.4, y * 3.4) for x, y in [(-.036, .150), (.084, -.018), (.016, -.018), (.052, -.158), (-.086, .036), (-.018, .036), (-.082, .150)][::-1]], .03, s.glow("ffc24a", 6), (0, 0, .11), bevel=0)
    for k in range(1, len(B) - 1):
        r0, r1 = B[k], B[k + 1]; n = 6 * (k + 1); last = k == len(B) - 2
        for i in range(n):
            a0, a1 = 2 * pi * i / n + k * .17, 2 * pi * (i + 1) / n + k * .17; m = (a0 + a1) / 2; g = .035 / r0; dg = math.degrees(m); hot = last and hit(going, dg); mat = s.gun if (i + k) % 3 else s.black
            if last and hit(gone, dg): z = RND.uniform(-5, -1.4); s.ringseg(r0, r1, a0 + g, a1 - g, .34, s.gun, (.9 * cos(m), .9 * sin(m), z), (RND.uniform(-.5, .5), RND.uniform(-.5, .5), 0), .05); continue
            dz = -.12 if hot else RND.uniform(-.015, .015); s.ringseg(r0 + .035, r1 - .035, a0 + g, a1 - g, .42, mat, (0, 0, dz), bevel=.05)
            c = lambda r, a: (r * cos(a), r * sin(a)); q = .14; A = np.linspace(a0 + g + q / r1, a1 - g - q / r1, 8)
            s.tube([(*c(r1 - .17, a), dz + .012) for a in A], .026 if hot else .014, s.glow("ff3a2a" if hot else "9a5cff", 15 if hot else 5)) if last or i % 2 == k % 2 else None
            if hot: s.ringseg(r0 + .12, r1 - .24, a0 + g + .05, a1 - g - .05, .008, s.veil("ff2010", .13, .9), (0, 0, dz + .02), bevel=0); s.point((*c((r0 + r1) / 2, m), dz - .8), 60, "ff3a2a", .2)
            [s.cyl((*c(r0 + .2, a), dz), .05, .04, s.steel, n=12, bevel=0) for a in (a0 + g + .2 / r0, a1 - g - .2 / r0)]
        if not last: s.ring((0, 0, -.12), r1, .03, s.glow("8a4dff", 7), 120)
    s.cyl((0, 0, -1.4), R * .72, .7, s.black, r2=R * .80, n=64); s.cyl((0, 0, -9), 1.5, 15, s.gun, n=32); 
    for z in (-3, -5, -7): s.cyl((0, 0, z), 1.8, .3, s.gold); s.ring((0, 0, z + .3), 1.72, .05, s.glow("b07bff", 14))
    for i in range(7):  # the shaft, going down
        z = -2 - i * 3.2; r = R + 5.2; s.ring((0, 0, z), r, .22, s.gun, 96); s.ring((0, 0, z + .3), r - .15, .06, s.glow("7a3cff", 14 - i), 96)
        for j in range(20): a = 2 * pi * j / 20 + i * .1; s.box((r * 1.02 * cos(a), r * 1.02 * sin(a), z - 1.6), (.7, 2.0, 2.9), s.black if j % 3 else s.gun, (0, 0, a), .06)
    s.cyl((0, 0, -22), R + 5, .1, s.glow("5a1fd0", 1.4), bevel=0); s.point((0, 0, -12), 9000, "7a3cff", 3); 
    for i in range(5): a = 2 * pi * i / 5 + .3; s.bolt((3 * cos(a), 3 * sin(a), -19), ((R + 4.6) * cos(a + .5), (R + 4.6) * sin(a + .5), -4 - 2 * (i % 3)), "b48cff", .05, 12, .10, 3, seed=i)
    # behind them, a turbine as tall as a house
    s.cyl((0, R + 15, 5), 1.9, 2.0, s.steel, rot=(pi / 2, 0, 0), bevel=.1); s.cyl((0, R + 13.9, 5), 1.2, .5, s.gold, rot=(pi / 2, 0, 0), bevel=.08); s.ring((0, R + 13.4, 5), 11.2, .16, s.glow("9a5cff", 12), 120, tilt=(pi / 2, 0, 0)); s.ring((0, R + 13.6, 5), 11.8, .5, s.gun, 120, tilt=(pi / 2, 0, 0))
    for i in range(14): a = 2 * pi * i / 14 + .1; o = s.box((6.4 * cos(a), R + 14.6, 5 + 6.4 * sin(a)), (9.0, .22, 1.7), s.gun, (.55, -a, 0), .08)
    s.area((0, R + 20, 6), (0, 0, 3), 5200, "7a3cff", 16, 12); s.area((0, R + 4, 13), (0, R + 14, 5), 5200, "b79aff", 14, 3); s.area((-9, R + 6, -3), (0, R + 14, 5), 2600, "ffae6a", 6, 3); [s.ring((0, R + 13.7, 5), q, .06, s.glow("9a5cff", 5), 120, tilt=(pi / 2, 0, 0)) for q in (3.2, 7.4)]
    for i in ():
        a = pi * i / 14 * 1.2 - .1 * pi; r = R + 9; x, y = r * cos(a), r * sin(a); s.box((x, y, 3), (2.6, 1.2, 14), s.black, (0, 0, a + pi / 2), .08); s.box((x * .955, y * .955, 3 + (i % 3)), (.10, .10, 8), s.glow("9a5cff" if i % 4 else "ffb84a", 6), (0, 0, a), 0)
        s.box((x * .95, y * .95, 6.5), (2.2, .5, .5), s.gun, (0, 0, a + pi / 2), .05)
    s.area((-12, -14, 13), (0, 0, 0), 1500, "e6e0ff", 4, 4); s.area((14, 9, 9), (0, 0, 1), 2000, "9a63ff", 3, 8); s.area((-14, 10, 8), (0, 0, 1), 1500, "ffae5c", 3, 7); s.area((0, 0, 14), (0, 0, 0), 800, "ffffff", 5, 5)

def boom(s, p, n=70, r=1.7): n = n // 2; s.sparks(p, n, r, "ffd9a0", 34); s.ball(p, .10, s.glow("fff2d8", 20)); [s.bolt(p, V(p) + V((RND.gauss(0, 1), RND.gauss(0, 1), RND.gauss(0, .8))).normalized() * r * .8, "c9a4ff", .012, 14, .16, 1) for _ in range(4)]; s.point(p, 160, "ffd9a0", .2)

def tv4():
    s = Stage(); R = 5.6; shaft(s, R, [(20, 62), (200, 238)], [(290, 335), (100, 130)])
    s.player("Nkechi", "shove", (-1.35, -1.6), 6, 1.5, r=.72); s.player("Rowan", "hit", (1.75, -1.5, .40), -172, 1.5, r=.72); boom(s, (.45, -1.8, 2.1))
    s.player("Sam", "windup", (-3.9, 1.0), -30, 1.5, r=.72); s.ring((-3.9, 1.0, .06), 1.35, .05, s.glow("fff0c0", 14), 60, -.5, 3.9); s.player("Dev", "slide", (-.9, 3.5), -80, 1.5, r=.72)
    s.cam((0, -13.4, 6.9), (0, -.1, 1.0), 32); s.shoot("ring-4")
def tv16():
    s = Stage(); R = 9.4; shaft(s, R, [(38, 62), (180, 208)], [(296, 325), (128, 152), (232, 246)])
    T = [("Sam", "shove", -1.2, -4.6, 5), ("Priya", "hit", .6, -4.5, -175), ("Jo", "windup", -5.2, -3.4, 20), ("Kit", "run", 4.0, -5.0, 150), ("Nkechi", "brace", 7.2, -1.2, -150), ("Rowan", "shove", 3.2, -1.0, 170), ("Dev", "slide", 1.4, -.9, 10), ("Hana", "ready", -2.6, -1.0, -60), ("Bilal", "windup", -6.6, .4, -20),
         ("Freya", "run2", 5.4, 2.0, 200), ("Lu", "brace", 2.6, 2.6, -110), ("Oskar", "shove", -4.4, 3.0, 12), ("Ali", "hit", -2.7, 3.1, -170), ("Tamsin", "run", 0, 5.4, -80), ("Marcus", "fly", -9.6, -2.3, 10), ("Bart", "flail", 3.4, 6.2, -100)]
    for n, p, x, y, w in T: s.player(n, p, (x, y, .3 if p == "hit" else -.4 if p == "fly" else 0), w, 1.22, r=.74, ring=p != "fly")
    boom(s, (-.2, -4.8, 1.6), 50, 1.4); boom(s, (2.3, -1.1, 1.6), 40, 1.3); boom(s, (-3.5, 2.9, 1.6), 40, 1.3)
    s.cam((0, -18.6, 12.4), (0, -.5, .2), 33); s.shoot("ring-16")
def win():
    s = Stage(); R = 4.6; shaft(s, R, [(285, 360), (0, 5)], [(20, 100)]); s.player("Nkechi", "champ", (-1.2, -.6), -62, 1.25, r=.9)
    s.player("Rowan", "fly", (3.2, -3.0, -.5), 150, 1.2, ring=False); s.player("Sam", "fly", (5.6, 1.8, -3.0), 170, 1.1, ring=False, tag=False); boom(s, (1.6, -2.0, 1.6), 90, 2.2); s.spot((-3, -9, 9), (-1.2, -.6, 1.6), 900, "f3ecff", 26)
    s.cam((-3.6, -9.6, 2.6), (.75, -.6, 1.05), 28, (-1.2, -.6, 1.6), 1.8); s.shoot("ring-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
