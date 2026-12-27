"""Dead Still: run for the diamond, and be a statue whenever the Eye comes round."""
from kit import *
RED = "ff2a2a"
def gallery(s, L, W, look, eye="Rowan", sc=1.2):
    """L long (x), W deep (y). look: the point on the floor the Eye is staring at."""
    s.world("180608", .5); f = s.mat("onyx", "0b0709", .35, .09, 1, noise=.05, scale=1.0); T = L / 12
    for i in range(12): s.box((-L / 2 + T / 2 + i * T, 0, -.1), (T - .05, W, .2), f, bevel=.02); s.box((-L / 2 + i * T, 0, .006), (.03, W, .01), s.glow("ff5a4a" if i > 2 else "8fb4ff", 1.6), bevel=0)
    s.box((0, 0, -.55), (L + 1.4, W + 1.4, .7), s.gun, bevel=.1); s.box((0, -W / 2 - .45, -.17), (L + 1.2, .06, .05), s.glow(RED, 9), bevel=0); s.box((-L / 2 + 1.5, 0, .012), (.10, W, .012), s.glow("8fb4ff", 9), bevel=0)
    # the stone, on its plinth
    gx, gy = L / 2 - 1.5, W * .10; s.cyl((gx, gy, .25), 2.0, .5, s.gun, n=8, bevel=.08); s.cyl((gx, gy, .62), 1.6, .3, s.gold, n=8, bevel=.06); s.ring((gx, gy, .80), 1.4, .04, s.glow("fff0c8", 12)); g = s.mat("diamond", "eaf6ff", 0, .0, .8, trans=1, ior=2.2, noise=0, lit=.05); s.gem((gx, gy, 3.05), 1.75, g, 1.25, 12, (0, 0, .2)); s.gem((gx, gy, 3.0), .55, s.glow("dff2ff", 3), 1.2, 6); [s.ball((gx + 1.2 * cos(a), gy + 1.2 * sin(a), 1.2), .10, s.glow("fff2d0", 30), 2) for a in np.arange(8) * pi / 4]; s.point((gx, gy, 1.1), 420, "fff0d8", .4); s.point((gx, gy, 6), 380, "bfe0ff", .3)
    # the Eye: a lens as big as a car, on a gantry over the stone
    ex, ey, ez = gx - .3, W / 2 + 1.6, 6.3; e = V((ex, ey, ez)); d = (V((*look, .2)) - e).normalized(); q = d.to_track_quat("Z", "Y"); 
    def put(o, z): o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q; o.location = e + d * z; return o
    put(s.cyl((0, 0, 0), 1.65, 1.6, s.gun, bevel=.12), -.3); put(s.cyl((0, 0, 0), 1.45, .3, s.gold, bevel=.05), .55); put(s.cyl((0, 0, 0), 1.22, .3, s.black, bevel=.04), .66); put(s.ball((0, 0, 0), 1.0, s.jewel(RED, 2.2)), .45); put(s.ball((0, 0, 0), .34, s.glow("fff0e8", 26)), 1.25); put(s.ring((0, 0, 0), 1.32, .05, s.glow(RED, 20)), .86)
    s.box((ex, ey + 1.0, ez + 1.9), (6.4, 1.4, .35), s.gun, bevel=.06); s.box((ex, ey + .28, ez + 1.9), (6.0, .04, .06), s.glow(RED, 12), bevel=0); [s.box((ex + u, ey + 1.6, ez - 1), (.35, .35, 20), s.gun, bevel=.05) for u in (-3, 3)]; s.box((ex, ey + .9, ez + 1.2), (.7, .7, 1.4), s.steel, bevel=.08)
    if eye: s.player(eye, "point", (ex - 1.9, ey + .75, ez + 2.08), 215, sc, floor=ez + 2.06, r=.6)
    t = V((*look, .02)); R = 2.35; s.cone(tuple(e + d * 1.3), tuple(t), .5, R, s.beam(RED, .55, .7)); s.spot(tuple(e + d * 1.6), tuple(t), 5200, RED, math.degrees(2 * math.atan(R / (t - e).length)), .15, .1); s.ring((*look, .035), R * 1.02, .05, s.glow(RED, 16)); s.cyl((*look, .015), R, .01, s.veil(RED, .10, .9), bevel=0)
    # dark busts along the wall, for company
    for i in range(7): x = -L / 2 + .5 + i * L / 7.6; y = W / 2 + 2.2; s.box((x, y, 1.2), (1.0, 1.0, 2.6), s.black, bevel=.08); s.box((x, y - .52, 1.2), (.5, .03, .05), s.glow("ffb070", 6), bevel=0); s.gem((x, y, 3.2), .55, s.mat("darkgem", "2a0c10", .2, .04, 1, noise=0, trans=.3), 1.3, 8) if i % 2 else s.ball((x, y, 3.1), .55, s.steel); s.spot((x, y - 3, 8), (x, y, 2.6), 420, "ffc8a0", 18, .6)
    s.box((0, W / 2 + 5, 6), (L * 3, .4, 30), s.mat("wall", "1a0c10", .4, .5, 0, noise=.08, scale=.8)); [s.box((x, W / 2 + 4.7, 6), (.10, .05, 24), s.glow("7a1a1a", 1.6), bevel=0) for x in np.arange(-L, L, 3.4)]; s.cyl((0, 0, -4), 70, .1, s.wet, bevel=0)
    s.area((-L * .5, -W * 1.2, 11), (0, 0, 0), 1100, "ffeee6", 5, 5); s.area((L * .2, W, 10), (-L * .1, 0, 0), 1200, "ff9a80", 3, 9); s.area((-L * .7, 2, 6), (0, 0, 1), 900, "8fb4ff", 3, 6)
    return gx, gy
def tv4():
    s = Stage(); s.lit = 1.7; L, W = 21, 6.6; gallery(s, L, W, (-.6, -.6), "Rowan"); s.player("Sam", "freeze", (.4, -1.0), 8, 1.4, r=.72); s.player("Nkechi", "run", (-5.2, 1.4), 0, 1.4, r=.72); s.player("Priya", "fly", (-2.6, -1.4, .7), 0, 1.4, r=.72); s.sparks((-1.9, -1.6, 1.8), 60, 1.9, "ff9a80"); s.bolt((-.2, 1.4, 6), (-2.4, -1.5, 1.8), "ff5a4a", .035, 14, .05, 3)
    s.cam((-1.0, -21.4, 6.4), (.1, 0, 3.6), 33); s.shoot("still-4")
def tv16():
    s = Stage(); s.lit = 1.5; L, W = 27, 10; gallery(s, L, W, (1.6, -1.2), "Rowan", 1.15)
    for n, p, x, y, w in [("Sam", "freeze", 2.8, -2.0, 5), ("Priya", "freeze", .9, .2, -20), ("Jo", "leap", 7.6, 1.6, 0), ("Kit", "run", 8.0, -3.4, 8), ("Nkechi", "slide", 2.6, -.2, 0), ("Dev", "fly", -.4, -2.7, 0), ("Hana", "run2", -3.0, 2.6, 0), ("Bilal", "run", -4.2, -3.6, 0), ("Freya", "freeze", -6.0, -.6, 10), ("Lu", "run2", 5.0, 3.4, 0), ("Oskar", "run", -1.6, 3.8, 0), ("Ali", "leap", -7.6, 3.0, 0), ("Tamsin", "run", -9.0, -2.4, 0), ("Marcus", "freeze", 4.2, -4.2, 0), ("Bart", "run2", -10.6, .8, 0)]: s.player(n, p, (x, y, .7 if p == "fly" else 0), w, 1.24, r=.70)
    s.sparks((.2, -2.7, 1.7), 60, 1.9, "ff9a80"); s.cam((-1.0, -23.8, 9.8), (.1, 0, 2.7), 33); s.shoot("still-16")
def win():
    s = Stage(); L, W = 21, 6.6; gx, gy = gallery(s, L, W, (3.0, -1.2), "Rowan"); s.player("Nkechi", "champ", (gx - 2.5, -1.7), -58, 1.55, r=.75); s.player("Sam", "freeze", (gx - 6.6, .8), 0, 1.45, r=.72); s.sparks((gx, gy, 3), 34, 3.2, "f4faff")
    s.cam((gx - 5.4, -11.0, 2.2), (gx - 2.0, 0, 3.55), 25, (gx - 2.5, -1.7, 1.7), 2.2); s.shoot("still-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
