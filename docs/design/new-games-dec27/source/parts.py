"""Ships, missiles, chain and guns shared by several games. Noses point down the screen. STEEL and DARK are the metal every
   part is dressed in; each game sets its own (27 Dec 2026, Joe: every new game its own setting and colours)."""
from lib import *
import bpy
STEEL, DARK, BLACK, RIM = "#8d97b4", "#2b3148", "#0b0e18", (.9, .35, .9)
def metal(steel, dark, black, rim):
    global STEEL, DARK, BLACK, RIM; STEEL, DARK, BLACK, RIM = steel, dark, black, rim
GLOW = 2.4
def dress(col):
    return dict(st=mat("st", STEEL, 1, .30, wear=.12), dk=mat("dk", DARK, .9, .42, wear=.1), pt=mat("pt" + col, col, .55, .30, coat=.6, wear=.08), em=mat("em" + col, "#000000", 0, .4, col, GLOW), bk=mat("bk", BLACK, .8, .5), wh=mat("wh", "#000000", 0, .4, "#ffffff", 6), gd=mat("gd", "#d9a441", 1, .26))
def barrel(g, x, y, L, r, m, glow=None):
    cyl((x, y, .3), (x, y - L, .3), r, m["dk"], g); cyl((x, y - L * .62, .3), (x, y - L * .74, .3), r * 1.35, m["st"], g); cyl((x, y - L, .3), (x, y - L - .28, .3), r * 1.5, m["st"], g); cyl((x, y - L - .20, .3), (x, y - L - .32, .3), r * .8, glow or m["bk"], g)
def jet(g, x, y, r, m): cyl((x, y, 0), (x, y + r * 1.7, 0), r, m["dk"], g, r2=r * .8); torus(r * .8, r * .14, m["st"], (x, y + r * 1.7, 0), (math.pi / 2, 0, 0), g, 28, 8); cyl((x, y + r * 1.55, 0), (x, y + r * 1.66, 0), r * .68, m["em"], g)
def ship(k, col, loc, s=1.0, tilt=0.0, roll=0.0, charge=0):
    m = dress(col); g = grp(loc, (.16 + tilt, roll, 0), s); hot = m["wh"] if charge else m["em"]
    if k == "g":
        plate(mir([(0, 1.5), (.9, 1.7), (1.25, .6), (3.0, .9), (3.05, .2), (1.5, -1.0), (.7, -1.9), (0, -2.2)]), -.45, .25, m["dk"], .12, g); plate(mir([(0, 1.2), (.62, 1.3), (.95, .3), (.62, -1.2), (0, -1.6)]), .2, .85, m["pt"], .14, g, .72); 
        for a in (-1, 1): plate([(a * 1.2, .5), (a * 2.75, .72), (a * 2.75, .35), (a * 1.35, -.55)][::a], .22, .48, m["pt"], .07, g); box((a * 2.9, .1, .1), (.32, 1.9, .5), m["st"], .1, g); cyl((a * 2.9, -.7, .15), (a * 2.9, -1.5, .15), .11, m["dk"], g); jet(g, a * .55, 1.5, .36, m); box((a * 1.95, .28, .5), (.95, .12, .1), m["em"], .02, g, (0, 0, a * -.18))
        barrel(g, 0, -1.2, 1.5, .28, m, hot); ball(.36, m["em"], (0, .15, .78), g, 3, (1, 1.7, .55)); box((0, .95, .8), (.5, .4, .2), m["st"], .06, g)
    elif k == "w":
        for a in (-1, 1):
            plate([(a * 1.0, 1.7), (a * 2.3, 1.5), (a * 2.75, .2), (a * 2.3, -1.6), (a * 1.55, -2.1), (a * 1.0, -1.1)][::a], -.45, .35, m["dk"], .13, g); plate([(a * 1.25, 1.25), (a * 2.05, 1.1), (a * 2.3, .2), (a * 1.95, -1.1), (a * 1.45, -1.3)][::a], .3, .85, m["pt"], .12, g, .75); barrel(g, a * 1.65, -1.3, 1.6, .30, m, hot); jet(g, a * 1.65, 1.45, .46, m); box((a * 1.7, .15, .86), (.16, 1.2, .1), m["em"], .02, g); plate([(a * 2.6, .9), (a * 3.5, 1.4), (a * 3.5, .7), (a * 2.7, -.3)][::a], -.2, .1, m["st"], .06, g)
        plate(mir([(0, .8), (1.2, .7), (1.2, -.5), (0, -.7)]), -.2, .45, m["st"], .1, g); ball(.5, m["em"], (0, .1, .45), g, 3, (1, 1, .55)); torus(.62, .11, m["dk"], (0, .1, .5), par=g)
    elif k == "h":
        plate(mir([(0, 2.0), (1.5, 1.9), (2.6, 1.0), (3.4, .7), (3.2, -.5), (2.2, -1.2), (1.4, -1.7), (0, -1.7)]), -.5, .35, m["dk"], .15, g); plate(mir([(0, 1.5), (1.2, 1.4), (2.0, .6), (1.8, -.6), (0, -.9)]), .3, .95, m["pt"], .16, g, .78); torus(.95, .22, m["st"], (0, -.35, 1.0), par=g); cyl((0, -.35, .8), (0, -.35, 1.05), .75, m["bk"], g, 28); ball(.46, hot, (0, -.35, 1.0), g, 3, (1, 1, .4)); barrel(g, 0, -1.1, 1.0, .55, m, hot)
        for a in (-1, 1): jet(g, a * 1.0, 1.75, .5, m); box((a * 2.6, .1, .5), (.7, 1.1, .5), m["st"], .12, g); box((a * 2.6, .1, .8), (.3, .7, .08), m["em"], .02, g)
    elif k == "F":
        plate(mir([(0, 3.4), (1.6, 3.7), (2.6, 2.0), (5.6, 2.7), (6.2, 1.3), (4.4, -.7), (2.8, -1.7), (1.4, -3.7), (0, -4.3)]), -.7, .35, m["dk"], .18, g); plate(mir([(0, 2.7), (1.2, 2.8), (2.0, 1.0), (1.5, -1.7), (0, -3.0)]), .3, 1.4, m["pt"], .2, g, .7); torus(1.05, .24, m["gd"], (0, -.1, 1.45), par=g); ball(.78, m["em"], (0, -.1, 1.35), g, 4, (1, 1, .55))
        for a in (-1, 1):
            plate([(a * 2.3, 1.7), (a * 5.3, 2.3), (a * 5.6, 1.4), (a * 2.7, -.7)][::a], .3, .7, m["pt"], .1, g); barrel(g, a * 2.6, -.8, 2.1, .36, m, hot); 
            for q in (.8, 2.1): jet(g, a * q, 3.0, .52, m)
            for q in range(4): box((a * (2.9 + q * .72), 1.15 + q * .13, .78), (.42, .5, .2), m["st"], .06, g, (0, 0, a * .18))
            box((a * 5.9, 1.5, .1), (.4, 2.6, .7), m["st"], .12, g); box((a * 3.9, .55, .72), (1.9, .13, .1), m["em"], .02, g, (0, 0, a * .3))
        barrel(g, 0, -2.6, 2.0, .46, m, hot)
    return g
def missile(loc, ang, col, s=1.0, mine=False):
    m = dress(col); g = grp(loc, (0, 0, ang + math.pi / 2), s); b = mat("mb", "#dfe5f5", .7, .25); lathe([(.05, -1.45), (.22, -1.15), (.34, -.7), (.36, .9), (.26, 1.1)], b, 28, g, rot=(-math.pi / 2, 0, 0)); 
    for c in g.children: c.scale = (1, 1, 1)
    cyl((0, -.35, 0), (0, -.55, 0), .375, m["em"], g); cyl((0, .5, 0), (0, .85, 0), .385, m["pt"], g)
    for a in (-1, 1): plate([(a * .3, .1), (a * .95, .95), (a * .95, 1.2), (a * .3, 1.05)][::a], -.05, .05, m["pt"], .02, g)
    box((0, .75, .35), (.07, .8, .5), m["pt"], .02, g); return g
def pieces(k, col, loc, s, seed, spread=2.2):
    """the same ship pulled into a few large parts"""
    g = ship(k, col, loc, s); bpy.context.view_layer.update(); r = random.Random(seed)
    for o in list(g.children_recursive if hasattr(g, "children_recursive") else g.children):
        c = o.location + (sum((v.co for v in o.data.vertices), Vector()) / max(1, len(o.data.vertices)) if o.type == "MESH" else Vector()); a = round(math.atan2(c.y, c.x) / 1.2) * 1.2; d = spread * (.6 + .5 * abs(math.sin(a * 3 + seed))); o.location += Vector((math.cos(a) * d, math.sin(a) * d, .4 * math.sin(a))); o.rotation_euler.z += .5 * math.sin(a * 2 + seed)
    return g
def chain(a, b, m, n=None, w=.34, sag=0):
    a, b = Vector(a), Vector(b); L = (b - a).length; n = n or max(3, int(L / .72)); q = (b - a).to_track_quat("X", "Z")
    for i in range(n):
        t = (i + .5) / n; o = torus(w * .8, .11, m, a.lerp(b, t) + Vector((0, 0, 0)) + (q @ Vector((0, 1, 0))) * sag * math.sin(math.pi * t), n=24, k=8); o.scale = (1.5, 1, 1); o.rotation_mode = "QUATERNION"; from mathutils import Quaternion; o.rotation_quaternion = q @ Quaternion((1, 0, 0), .35 if i % 2 else 1.5)
def studio(warm=(1, .86, .72), cool=(.45, .62, 1), k=1.0):
    sun((.45, -.62, -.8), 3.2 * k, warm, .08); area((-26, 26, 16), (0, 5, 0), 22, 5200 * k, cool); area((28, -26, 14), (0, -8, 0), 18, 3000 * k, RIM)
