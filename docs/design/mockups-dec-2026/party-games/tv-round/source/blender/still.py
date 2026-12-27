"""Dead Still: a goods yard at night and one searchlight. Run when it looks away. Be a statue when it looks at you."""
from kit import *
def yard(s, L, W, look, eye, sc, red=True, beamr=2.5, lean=13.5):
    """L long (x), W deep (y). look: the patch of ground the light is on."""
    s.sat = 1.06; s.heavens([(-1, "0a1c40"), (0, "1c6484"), (.06, "104478"), (.2, "0a2458"), (1, "060f34")], .8, lean, None, None, None, 1., (.055, 1.5, .13)); g = s.stuff("yard", "1c3450", "34587c", .5, .75, .25, fine=.9, sharp=.25); snow = s.stuff("snow", "6c9cd0", "a4c8ec", .7, .9, .35, fine=.4); st = s.mat("rail", "6d757f", 1, .35, noise=.05); dk = s.stuff("iron", "14181d", "242a31", 1, .5, .15, metal=.6); wood = s.stuff("sleeper", "1c1a18", "2e2a26", 2, .85, .3)
    s.box((0, 0, -.2), (L + 60, W * 5, .4), snow, bevel=0); s.box((0, 0, -.16), (L, W, .36), g, bevel=.02)
    for x in (-L / 2 + 3.0, L / 2 - 4.2): s.box((x, 0, .024), (.30, W, .012), s.mat("line", "dfe6ee", 0, .6, lit=.25, noise=0), bevel=0)
    for y in (W / 2 + 1.6, W / 2 + 3.0, -W / 2 - 1.4, -W / 2 - 2.8): s.box((0, y, .12), (L + 60, .10, .16), st, bevel=.02)
    for x in np.arange(-L / 2 - 14, L / 2 + 15, 1.1): s.box((x, W / 2 + 2.3, .03), (.42, 2.4, .10), wood, bevel=.02); s.box((x, -W / 2 - 2.1, .03), (.42, 2.4, .10), wood, bevel=.02)
    for i in range(6):  # a goods train asleep along the back
        x = -L / 2 - 6 + i * (L + 16) / 5.2; c = s.stuff("wag" + str(i % 3), ("0c5060", "8c4a14", "1c4488")[i % 3], ("147486", "b8681c", "2c60b4")[i % 3], .8, .6, .25); s.box((x, W / 2 + 2.3, 1.95), ((L + 16) / 5.2 - .7, 2.3, 2.6), c, bevel=.06); [s.box((x + u * L / 60, W / 2 + 1.12, 1.9), (.10, .06, 2.6), c, bevel=.01) for u in range(-5, 6)]; s.box((x, W / 2 + 2.3, 3.32), ((L + 16) / 5.2 - .8, 2.4, .16), snow, bevel=.05); [s.cyl((x + u * L / 14, W / 2 + 1.5, .48), .46, .16, dk, rot=(pi / 2, 0, 0), n=32) for u in (-1.7, -1.2, 1.2, 1.7)]
    # what you are all after: a cut stone in an open crate, warm light on it
    gx, gy = L / 2 - 1.9, 0; s.box((gx, gy, .55), (2.4, 2.4, 1.1), s.stuff("crate", "5b4630", "7a6143", 1.2, .7, .3, squash=(1, 1, 8)), bevel=.05); s.box((gx, gy, 1.12), (2.0, 2.0, .06), dk, bevel=0); s.gem((gx, gy, 2.55), 1.15, s.mat("diamond", "dcecff", 0, .02, 1, trans=.6, ior=2.1, noise=0, lit=.28), 1.25, 10, (0, 0, .2)); s.spot((gx, gy - 2, 10), (gx, gy, 2), 2600, "ffe2b0", 26, .5); s.cyl((gx, gy, .03), 2.3, .01, s.mat("warmfloor", "c98f3a", 0, .6, lit=.18, noise=0), bevel=0)
    s.keep += [(gx + 2.2, gy, 0), (gx + 1.6, gy, 3.8)]
    # the tower and its light
    ex, ey, H = L / 2 - 4.6, W / 2 + 4.6, 5.0; [s.box((ex + a, ey + b, H / 2), (.24, .24, H), dk, (b * .03, -a * .03, 0), .03) for a in (-1.5, 1.5) for b in (-1.2, 1.2)]; [s.tube([(ex - 1.5, ey - 1.2, z), (ex + 1.5, ey - 1.2, z + 2)], .07, dk) for z in (.5, 2.5, 4.5)]; [s.tube([(ex + 1.5, ey - 1.2, z), (ex - 1.5, ey - 1.2, z + 2)], .07, dk) for z in (.5, 2.5, 4.5)]
    s.box((ex, ey, H), (4.6, 3.4, .25), dk, bevel=.04); s.box((ex, ey - 1.68, H + .5), (4.6, .08, .12), dk); e = V((ex + .7, ey - 1.1, H + 1.5)); d = (V((*look, 0)) - e).normalized(); q = d.to_track_quat("Z", "Y"); c = "ff2412" if red else "fff6e4"
    def put(o, z): o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q; o.location = e + d * z; return o
    put(s.cyl((0, 0, 0), .95, 1.3, dk, bevel=.08), 0); put(s.ring((0, 0, 0), .92, .09, st), .7); put(s.cyl((0, 0, 0), .82, .10, s.glow(c, 9), bevel=0), .68); s.box((e.x, e.y, H + .5), (.3, .3, 1.0), dk)
    if eye: s.player(eye, "point", (ex - 1.2, ey - .7, H + .12), math.degrees(math.atan2(look[1] - ey, look[0] - ex)), sc, ring=False); s.badge(eye, (ex - 1.3, ey - 1.78, H - .02), .30, 3)
    t = V((*look, .02)); a = e + d * .8; s.cone(tuple(a), tuple(t), .8, beamr, s.beam(c, .5, .8)); s.spot(tuple(a), tuple(t), 15000 if red else 13000, c, math.degrees(2 * math.atan(beamr / (t - a).length)), .06, .1); s.cyl((*look, .034), beamr * 1.03, .008, s.veil(c, .30, .9), bevel=0, n=96); s.ringseg(beamr * 1.0, beamr * 1.09, 0, 2 * pi - .001, .03, s.glow(c, 4), (*look, .04), bevel=0, n=96)
    s.fog = ("164a78", W * 3 + 14, W * 3 + 80, .5); s.area((-L * .5, -W * 1.2, 14), (0, 0, 0), 3000, "b4d0ff", 6, 6); s.area((L * .1, W + 8, 14), (0, 0, 0), 3000, "40d8b0", 14, 4).visible_glossy = False; s.area((0, 0, 17), (0, 0, 0), 2200, "c9d6ea", L * .8, W)
def tv4():
    s = Stage(); s.eye = (0, -18, 10); yard(s, 21, 8.4, (-1.0, -.9), "Rowan", 1.55); s.player("Sam", "freeze", (2.4, 1.5), 8, 1.62); s.player("Nkechi", "freeze", (-6.4, 1.6), 4, 1.62); s.player("Priya", "flail", (-1.0, -1.0), 0, 1.62)
    s.cam((-.4, -18.4, 10.0), (.2, .9, 2.0), 38); s.shoot("still-4")
def tv16():
    s = Stage(); s.eye = (0, -22, 14); yard(s, 27, 12.6, (.6, -1.6), "Rowan", 1.42, beamr=2.9, lean=18)
    for n, p, x, y, w in [("Bilal", "flail", .0, -1.0, 0), ("Hana", "hit", 1.7, -2.8, 180), ("Sam", "freeze", 7.6, 1.2, 6), ("Priya", "brace", 5.0, 4.4, 0), ("Jo", "freeze", 5.6, -4.6, -4), ("Kit", "ready", 3.8, .8, 0), ("Nkechi", "freeze", -2.0, 3.6, 0), ("Dev", "brace", 1.0, 5.0, 0), ("Freya", "freeze", -3.4, -4.6, 0), ("Lu", "ready", -4.2, .0, 0), ("Oskar", "freeze", -6.0, 4.4, 4), ("Ali", "brace", -7.4, -2.8, 0), ("Tamsin", "freeze", -8.0, 1.4, 0), ("Marcus", "ready", -11.0, 4.2, 0), ("Bart", "freeze", -11.2, -4.0, 0)]: s.player(n, p, (x, y), w, 1.42, r=.72)
    s.cam((-.4, -23.4, 14.6), (.3, 1.0, 1.4), 40); s.shoot("still-16")
def win():
    s = Stage(); s.eye = (6, -12, 2); yard(s, 21, 8.4, (2.0, 1.4), "Rowan", 1.5, red=False, beamr=2.0, lean=4); s.player("Sam", "champ", (6.7, -1.9), -108, 1.6, r=.9); s.player("Priya", "freeze", (2.0, 1.5), 5, 1.5, ring=False); s.player("Kit", "freeze", (-1.0, -.4), 5, 1.5, ring=False); s.spot((9, -11, 7), (6.7, -1.9, 1.5), 1400, "ffe6c0", 26)
    s.cam((7.9, -12.0, 2.5), (5.9, 0, 2.4), 29, (6.7, -1.9, 1.7), 2.6); s.shoot("still-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
