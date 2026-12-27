"""Ring Out: fight night. One round floor under the lights, a dark house, and an edge that keeps coming in."""
from kit import *

def crowd(s, r0, rows, z0, rise=1.0, a0=0., a1=pi, step=1.25, seed=3, seats=None):
    """People in the dark: heads and shoulders, and the odd phone."""
    R = random.Random(seed); m = s.mat("crowd", "141e44", .1, .7, noise=0); hd, sh = s.bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=2, radius=.30)), s.bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=2, radius=.55))
    for q in (hd, sh): q.materials.append(m)
    for i in range(rows):
        r = r0 + i * 1.7; n = int((a1 - a0) * r / step)
        for j in range(n):
            if R.random() < .08: continue
            a = a0 + (a1 - a0) * (j + R.uniform(.2, .8)) / n; x, y, z = r * cos(a), r * sin(a), z0 + i * rise + R.uniform(-.1, .15); s.obj(hd, None, (x, y, z + .95), smooth=True); s.obj(sh, None, (x, y, z + .28), scale=(1, .8, .8), smooth=True)
            if R.random() < .035: s.box((x * .97, y * .97, z + .8), (.16, .05, .24), s.glow("dfe9ff", 5), (0, 0, a), 0)

def house(s, R, gone=(), going=(), n=24, seed=1):
    """The floor and the hall. gone and going: outer plates, by number."""
    s.sat = 1.08; s.world("0a1030", .6); canvas = s.stuff("canvas", "7a6040", "a48660", .45, .8, .25, fine=1.2); dark = s.mat("rim", "142048", .8, .4, noise=.05)
    s.cyl((0, 0, -.25), R - 1.5, .5, canvas, n=160, bevel=.03); s.ring((0, 0, .006), R - 2.0, .035, s.mat("line", "2a2c31", 0, .7, noise=0), 160); s.ring((0, 0, .006), 1.5, .035, s.mat("line", "2a2c31", 0, .7, noise=0), 90)
    s.cyl((0, 0, -1.5), R - 1.9, 2.4, dark, r2=R - 1.7, n=96); s.cyl((0, 0, -4), 2.2, 6, dark); s.cyl((0, 0, -6.6), 60, .1, s.mat("pitfloor", "0a1230", .4, .35, .3), bevel=0)
    for i in range(n):
        a0, a1 = 2 * pi * i / n, 2 * pi * (i + 1) / n; m = (a0 + a1) / 2; g = .012
        if i in gone: s.ringseg(R - 1.45, R + .2, a0 + g, a1 - g, .4, s.mat("dropped", "8b2018", .1, .6, noise=0), (.5 * cos(m), .5 * sin(m), -2.6 - (i % 3)), (.4 * sin(m), -.4 * cos(m), 0), .04); continue
        hot = i in going; t = .10 if hot else 0; s.ringseg(R - 1.45, R + .2, a0 + g, a1 - g, .4, s.mat("goplate", "e01a08", .1, .5, lit=1.0, noise=0) if hot else s.stuff("edge", "0c1c44", "16306a", .8, .5, .08, metal=.6), (0, 0, -t), bevel=.04)
        if not hot: s.ringseg(R - .02, R + .12, a0 + g, a1 - g, .02, s.glow("9cd0ff", 2.2), (0, 0, .015), bevel=0)
    for i in range(8):  # the lighting rig, seen in the glare
        a = 2 * pi * i / 8 + .2; s.spot((6.5 * cos(a), 6.5 * sin(a), 15), (2.5 * cos(a), 2.5 * sin(a), 0), 4600, "ffe2b4", 46, 1, .3)
    for i in range(7): a = pi * (i + .5) / 7; c = ("4a68ff", "9a4cff", "38a0ff")[i % 3]; p = ((R + 15) * cos(a), (R + 13) * sin(a), 13); s.cone(p, ((R + 5) * cos(a + .22 * (i % 2 * 2 - 1)), (R + 5) * sin(a + .22 * (i % 2 * 2 - 1)), -4), .25, 2.0, s.beam(c, .5, 1.2)); s.ball(p, .35, s.glow(c, 14), 2)
    crowd(s, R + 5.5, 6, -5.0, 1.15, -.35, pi + .35); s.area((0, R + 8, 9), (0, R + 12, 0), 3600, "4668e8", 26, 3); s.area((-R - 8, 2, 8), (-R - 11, 4, 0), 2400, "8a50e8", 3, 18); s.area((R + 8, 2, 8), (R + 11, 4, 0), 2400, "3888e0", 3, 18)

def thump(s, p, k=1.): s.sparks(p, 26, 1.5 * k, "fff1d6", 40, r=.018); s.ball(p, .16 * k, s.glow("fffaf0", 14)); s.ring(p, .55 * k, .035, s.glow("fff4e0", 7), 40, tilt=(pi / 2, 0, .3)); s.point(p, 90 * k, "ffe9c4", .2)

def tv4():
    s = Stage(); R = 6.0; s.eye = (0, -16, 11); house(s, R, (15, 16, 3, 4), (17, 18, 21, 22, 5))
    s.player("Nkechi", "shove", (-1.5, -1.9), 6, 1.6); s.player("Rowan", "hit", (1.7, -1.8, .45), -172, 1.6); thump(s, (.35, -2.1, 2.3))
    s.player("Sam", "windup", (-3.4, 1.4), -32, 1.6); s.player("Dev", "slide", (1.6, 2.6), -100, 1.6)
    s.cam((0, -16.4, 11.4), (0, -.3, .75), 48); s.shoot("ring-4")
def tv16():
    s = Stage(); R = 9.2; s.eye = (0, -20, 16); house(s, R, (16, 17, 4, 5, 6), (18, 19, 20, 9, 10, 23), n=30)
    T = [("Sam", "shove", -1.9, -5.3, 8), ("Priya", "hit", .5, -5.1, -172), ("Jo", "windup", -5.6, -3.2, 20), ("Kit", "run", 4.2, -4.6, 150), ("Nkechi", "brace", 7.0, -1.9, -150), ("Rowan", "shove", 4.0, -1.2, 170), ("Dev", "slide", 1.7, -1.0, 10), ("Hana", "ready", -2.6, -1.7, -60), ("Bilal", "windup", -7.0, .4, -20),
         ("Freya", "run2", 6.5, 1.9, 200), ("Lu", "brace", 3.3, 2.0, -110), ("Oskar", "shove", -4.4, 3.4, 8), ("Ali", "hit", -2.0, 3.6, -170), ("Tamsin", "run", .7, 5.2, -80), ("Marcus", "fly", -9.3, -5.6, 10), ("Bart", "flail", 4.4, 5.4, -100)]
    for n, p, x, y, w in T: s.player(n, p, (x, y, .3 if p == "hit" else -.3 if p == "fly" else 0), w, 1.42, r=.72, ring=p != "fly")
    for p in ((-.8, -5.4, 2.0), (2.9, -1.2, 2.0), (-3.2, 3.4, 2.0)): thump(s, p, .9)
    s.cam((0, -21.6, 14.6), (0, -.4, .6), 50); s.shoot("ring-16")
def win():
    s = Stage(); R = 5.4; s.eye = (-3, -10, 3); house(s, R, (15, 16, 17, 18, 19, 20), (0, 1, 2, 3, 4, 5, 6)); s.player("Nkechi", "champ", (-1.2, -.6), -62, 1.3, r=.9)
    s.player("Rowan", "fly", (4.2, -2.8, -.3), 150, 1.3, ring=False); thump(s, (2.2, -1.9, 1.7), 1.3); s.spot((-3, -9, 9), (-1.2, -.6, 1.6), 1500, "fff6ea", 26)
    s.cam((-3.6, -9.8, 2.5), (.8, -.6, 1.3), 28, (-1.2, -.6, 1.6), 2.2); s.shoot("ring-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
