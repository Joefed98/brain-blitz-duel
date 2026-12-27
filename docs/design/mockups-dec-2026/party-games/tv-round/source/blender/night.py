"""The end of the night, and each character on their own for the phone."""
from kit import *
def podium():
    s = Stage(); s.world("0c0a14", .5); s.cyl((0, 0, -.2), 13, .4, s.mat("stage", "0a0c14", .4, .09, 1, noise=.05), n=160, bevel=.05); [s.ring((0, 0, .015), r, .03, s.glow("ffc24a", k), 160) for r, k in ((6.4, 8), (9.6, 4), (12.7, 9))]
    for x, y, h, c, jw in ((0, 0, 1.9, s.gold, "ffb020"), (-3.6, .3, 1.15, s.steel, "bfe0ff"), (3.6, .3, .70, s.copper, "ff8a4a")):
        s.cyl((x, y, h / 2), 1.55, h, s.black, n=8, bevel=.08); s.cyl((x, y, h + .02), 1.42, .14, c, n=8, bevel=.04); s.cyl((x, y, .12), 1.75, .24, c, n=8, bevel=.05); s.ring((x, y, .30), 1.62, .04, s.glow(jw, 12), 8, pi / 8, pi / 8 + 2 * pi); s.gem((x, y - 1.46, h * .56), .34, s.jewel(jw, 2.0), rot=(pi / 2, 0, 0)); s.point((x, y - 3, 1), 60, jw, .4)
    s.player("Nkechi", "champ", (0, 0, 2.0), -86, 1.75, floor=1.98, r=.72, top=2.45); s.player("Sam", "captain", (-3.6, .3, 1.22), -80, 1.62, floor=1.2, r=.72); s.player("Kit", "cheer", (3.6, .3, .77), -100, 1.62, floor=.75, r=.72)
    for n, p, x, y, w in (("Priya", "stand", -6.5, 1.2, -66), ("Dev", "stomp", -8.9, 2.0, -60), ("Jo", "cheer", 6.5, 1.2, -112), ("Rowan", "stand", 8.9, 2.0, -118)): s.player(n, p, (x, y), w, 1.6, r=.66)
    for x in (-8, 8): s.bolt((x * 1.5, 9.5, 14), (x * 1.25, 9, 0), "ffd27a", .05, 6, .05, 3); s.cone((x * 1.4, 6, 13), (x * .5, 1, 0), .15, 2.0, s.beam("ffcf8a", .16, .8))
    for i in range(15): x = -21 + i * 3; s.box((x, 11, 5), (1.7, 1.2, 18), s.black, bevel=.1); s.box((x, 10.3, 5), (.06, .05, 15), s.glow("ffb84a" if i % 2 else "6fb8ff", 4), bevel=0)
    s.ring((0, 10, 6.4), 6.2, .10, s.glow("ffc24a", 6), 120, tilt=(pi / 2, 0, 0)); s.ring((0, 10.2, 6.4), 6.8, .35, s.gun, 120, tilt=(pi / 2, 0, 0)); s.poly([(x * 30, y * 30) for x, y in [(-.036, .150), (.084, -.018), (.016, -.018), (.052, -.158), (-.086, .036), (-.018, .036), (-.082, .150)][::-1]], .3, s.glow("c98a20", .8), (0, 9.9, 6.6), (pi / 2, 0, 0), 0)
    s.sparks((0, 4, 5.4), 50, 7, "ffd890", 14, .2); s.area((-9, -13, 11), (0, 0, 1), 1300, "fff2dc", 5, 5); s.area((11, 8, 9), (0, 0, 1), 1500, "ffc070", 3, 9); s.area((-11, 8, 9), (0, 0, 1), 1300, "7fb8ff", 3, 9)
    s.cam((0, -16.6, 3.0), (0, 0, 3.0), 32); s.shoot("night-podium")
def faces():
    for w in ("captain", "switch", "relay", "surge", "luna", "veil", "bank"):
        s = Stage(); s.world("0a0c12", .5); s.fig(w, "captain" if w == "captain" else "stand", (0, 0), -72); s.area((-3, -4, 4), (0, 0, 1.4), 420, "fff2e4", 2, 2); s.area((3, 3, 3), (0, 0, 1.4), 600, "9fd0ff", 1.5, 3); s.area((-3, 3, 2.4), (0, 0, 1.4), 420, "ffc98a", 1.5, 3); s.area((0, -4, .4), (0, 0, 1), 60, "bfe0ff", 3, 1); s.cam((0, -5.4, 1.75), (0, 0, 1.62), 138); s.lit = 0; s.shoot("face-" + w, (640, 640), 64, film=True)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
