"""Going Up: four glass lifts and a secret. The emptiest one climbs highest."""
from kit import *
def tower(s, W, gap, heights, letters="ABCD", D=3.4, lit=None):
    """Four shafts side by side. heights: how high each lift has climbed."""
    s.world("1a1206", .45); n = len(heights); X = [(i - (n - 1) / 2) * (W + gap) for i in range(n)]; top = 15
    s.box((0, 9, 3), (60, .5, 40), s.black)
    for i, x in enumerate(X):
        h = heights[i]; best = lit == i; c = "ffc24a" if best else "4aa8ff" if lit is None else "ff4a34" if h < .5 else "4aa8ff"
        for sx in (-1, 1):
            for y in (-D / 2, D / 2): s.box((x + sx * W / 2, y, 6), (.20, .20, 22), s.gun, bevel=.04); s.box((x + sx * (W / 2 - .02), y - .115 if y < 0 else y + .115, 6), (.045, .02, 22), s.glow(c, 7), bevel=0)
            for z in range(-3, 15, 2): s.box((x + sx * W / 2, 0, z), (.10, D, .10), s.black, bevel=.02)
            s.tube([(x + sx * W * .33, D / 2 - .15, h), (x + sx * W * .33, D / 2 - .15, 18)], .04, s.steel)
        s.box((x, D / 2 + .1, 6), (W, .08, 22), s.mat("back", "0a0d14", .8, .16, 1, noise=.03), bevel=0)
        for z in np.arange(-3.5, 14, 1): s.box((x, D / 2 + .04, z), (W * .34 if z % 3 else W * .8, .03, .03), s.glow(c if z < h else "24507a", 3.2 if z < h else 1.4), bevel=0)
        # the lift
        s.box((x, 0, h - .16), (W - .34, D - .3, .32), s.gold if best else s.gun, bevel=.05); s.box((x, 0, h + .012), (W - .7, D - .65, .02), s.mat("liftfloor", "10151f", .6, .16, 1, noise=.03), bevel=0); s.box((x, -D / 2 + .13, h - .16), (W - .6, .03, .07), s.glow(c, 16), bevel=0)
        s.box((x, 0, h + 3.35), (W - .34, D - .3, .16), s.gun, bevel=.04); s.box((x, 0, h + 3.25), (W - 1.1, D - 1.2, .03), s.glow("fff0d6", 7), bevel=0); s.area((x, 0, h + 3.2), (x, 0, h), 130, "fff0d8", W - 1, D - 1)
        for sx in (-1, 1): s.box((x + sx * (W / 2 - .25), 0, h + 1.6), (.03, D - .4, 3.2), s.veil("9ccfff", .05, .5), bevel=0)
        s.text(letters[i], (x, -D / 2 - .14, h - .92), .92, s.glow("ffd98a" if best else "dcecff", 6 if best else 4)); s.box((x, -D / 2 - .04, h - .92), (1.4, .10, 1.05), s.black, bevel=.05); 
        s.cyl((x, 0, h - 4), .28, 7.4, s.steel, n=32); s.cyl((x, 0, h - 5), .42, 7.4, s.gun, n=32)
        s.box((x, 0, -2.9), (W + .3, D + .4, .5), s.gun, bevel=.06)
        if best: s.cone((x, 0, h - .3), (x, 0, h - 5.5), W * .34, W * .22, s.beam("ffb53a", .34, 1.0)); s.sparks((x, 0, h - .5), 60, 2.4, "ffcf7a", up=-1.4)
    s.cyl((0, 0, -9), 50, .1, s.wet, bevel=0)
    for i in range(14): x = -26 + i * 4; s.box((x, 7, 4), (1.6, 1.2, 30), s.black, bevel=.08); s.box((x + .82, 6.2, 4 + i % 3 * 2), (.06, .06, 9), s.glow("ffb84a" if i % 3 == 0 else "2a86d8", 4), bevel=0)
    # the atrium: floors of a tower going up behind, warm light on each
    for z in range(-6, 22, 4): s.box((0, 6.2, z), (56, 1.6, .35), s.gun, bevel=.05); s.box((0, 5.38, z - .05), (56, .04, .06), s.glow('ffb84a', 5), bevel=0); s.area((0, 6.4, z + 3.4), (0, 9, z + 1), 420, 'ffb060', 50, .6)
    s.area((-12, -14, 14), (0, 0, 4), 900, "ffe9c8", 5, 5); s.area((13, -10, 6), (0, 0, 3), 700, "7fb8ff", 3, 7)
    return X
def pack(s, x, h, names, W, sc, poses, D=2.6):
    n = len(names); per = 2 if n < 5 else 3; rows = math.ceil(n / per)
    for i, nme in enumerate(names): r = i // per; k = min(per, n - r * per); c = i % per; u = (c - (k - 1) / 2) * (W - 1.3) / max(1, per - .6); y = -D * .30 + r * D * .75 / max(1, rows - 1 or 1); s.player(nme, poses[i % len(poses)], (x + u + (.16 if r % 2 else -.05), y, h), -90 - u * 7, sc, floor=h, r=.60)
def tv4():
    s = Stage(); W = 3.8; H = [1.15, 3.5, 1.4, 1.9]; X = tower(s, W, .5, H, lit=1)
    pack(s, X[0], H[0], ["Priya", "Dev"], W, 1.36, ["flail", "stomp"]); s.player("Jo", "cheer", (X[1], -.5, H[1]), -84, 1.42, floor=H[1], r=.7); s.player("Kit", "hold", (X[3], -.4, H[3]), -110, 1.42, floor=H[3], r=.7)
    s.cam((0, -17.6, 3.9), (0, 0, 2.55), 36); s.shoot("up-4")
def tv16():
    s = Stage(); W = 5.3; H = [1.6, -.1, 4.0, 1.6]; X = tower(s, W, .6, H, lit=2)
    pack(s, X[0], H[0], ["Sam", "Hana", "Ali", "Oskar"], W, 1.12, ["stand", "ready", "point"]); pack(s, X[1], H[1], ["Dev", "Priya", "Freya", "Bart", "Kit", "Marcus", "Tamsin"], W, 1.12, ["flail", "stomp", "brace", "hold"]); pack(s, X[2], H[2], ["Lu"], W, 1.12, ["cheer"]); pack(s, X[3], H[3], ["Jo", "Nkechi", "Rowan", "Bilal"], W, 1.12, ["ready", "stand", "slide"])
    s.cam((0, -24.6, 5.6), (0, 0, 2.9), 36); s.shoot("up-16")
def win():
    s = Stage(); W = 4.3; H = [-3.6, 3.6, -1.6, -1.6]; X = tower(s, W, .75, H, lit=1); s.player("Jo", "champ", (X[1], -.6, H[1]), -70, 1.4, floor=H[1], r=.75); pack(s, X[2], H[2], ["Kit", "Priya", "Dev"], W, 1.3, ["flail", "stomp", "brace"])
    s.cam((X[1] - 1.8, -9.4, 2.9), (X[1] + 2.0, 0, 4.7), 27, (X[1], -.6, 5), 2.0, roll=-4); s.shoot("up-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
