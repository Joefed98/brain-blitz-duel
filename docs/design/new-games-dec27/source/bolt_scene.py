"""One Bolt: a steel-grey robot hall seen from above. Red robots that light up electric yellow, clear glass domes, black rubber
   posts with a hazard-yellow band."""
from lib import *; from parts import *
def bot(p, a, on=False, s=1.0, dead=False, seed=0):
    c = "#ffe000" if on else "#ff2436"; m = dress(c); g = grp(p, (.10, 0, a), s); hull = mat("hull", "#c9ccd0", .95, .30, wear=.14); arm = mat("arm" + str(on), "#ffd400" if on else "#e01526", .35, .28, coat=.6, wear=.1)
    for q in range(6):                                   # six legs
        t = q * math.pi / 3 + math.pi / 6; k = Vector((math.cos(t), math.sin(t), 0)); cyl(k * .9, k * 1.62 + Vector((0, 0, .25)), .13, m["st"], g, 10); cyl(k * 1.62 + Vector((0, 0, .25)), k * 1.95 + Vector((0, 0, -.5)), .10, m["dk"], g, 10, .03); ball(.17, m["st"], k * 1.62 + Vector((0, 0, .25)), g, 2)
    R = 1.32; pts = [(math.cos(q * math.pi / 4 + .39) * R, math.sin(q * math.pi / 4 + .39) * R) for q in range(8)]; plate(pts, -.2, .45, m["dk"], .12, g, .92); plate([(x * .86, y * .86) for x, y in pts], .4, .95, hull, .14, g, .72)
    for q in (-1, 1): plate([(q * .45, .95), (q * 1.28, .45), (q * 1.28, -.55), (q * .55, -.95)][::q], .5, 1.05, arm, .1, g, .86); cyl((q * 1.12, .2, .55), (q * 1.12, 1.62, .55), .17, m["dk"], g, 14); cyl((q * 1.12, 1.4, .55), (q * 1.12, 1.68, .55), .22, m["st"], g, 14)
    lathe([(.62, 0), (.60, .3), (.42, .55), (.1, .66)], m["dk"], 28, g, (0, 0, .85)); box((0, .42, 1.22), (.72, .2, .2), m["em"], .06, g); ball(.17, m["em"], (0, -.35, 1.32), g, 2)
    return g
def dome(p, broken=False):
    gl = mat("domeg", "#eef6f4", 0, .02, glass=1.0, ior=1.12); vi = mat("vio", "#000000", 0, .4, "#f4fbff", 5); st = mat("st", "#d3d7da", 1, .26, wear=.12); torus(2.5, .22, st, p + Vector((0, 0, -.1))); torus(2.5, .10, vi, p + Vector((0, 0, .12)))
    for q in range(6): t = q * math.pi / 3; box(p + Vector((math.cos(t) * 2.5, math.sin(t) * 2.5, .05)), (.55, .3, .4), st, .08, rot=(0, 0, t))
    if not broken: ball(2.4, gl, p, None, 5)
def post(p):
    rb = mat("rub", "#17181a", .05, .5, coat=.5); hz = mat("haz", "#f2bc00", 0, .45, "#ffc800", .45, coat=.4); vi = mat("vio", "#000000", 0, .4, "#ffd800", 1.7); st = mat("st", "#d3d7da", 1, .26, wear=.12); lathe([(1.72, -.5), (1.72, .1), (1.5, .3)], rb, 48, None, p); 
    for k in range(3): torus(1.42 - k * .34, .24, hz if k == 1 else rb, p + Vector((0, 0, .35 + k * .42))); 
    torus(1.72, .10, vi, p + Vector((0, 0, .12))); lathe([(.52, 0), (.5, .3), (.3, .5)], st, 24, None, p + Vector((0, 0, 1.3)))
def hall(red=False):
    a = mat("tileA", "#8b9096", .7, .36, bump=.05, scale=1.2, wear=.18); b = mat("tileB", "#72777d", .7, .42, bump=.05, scale=1.2, wear=.18); ln = mat("lane", "#000000", 0, .5, "#ff2436" if red else "#ffd21a", 3); st = mat("wall", "#b9bdc2", 1, .3, wear=.12); r = random.Random(4); box((0, 0, -1.6), (42, 82, .4), mat("under", "#08090a", .2, .7), 0)
    U = 5.57
    for i in range(7):
        for j in range(15):
            x, y = (i - 3) * U, (j - 7) * U; q = r.random()
            if q < .82: box((x, y, -1.1), (U - .16, U - .16, .5), a if (i + j) % 2 else b, .10)
            else: [box((x + dx * U / 4, y + dy * U / 4, -1.1), (U / 2 - .16, U / 2 - .16, .5), b if q < .9 else a, .08) for dx in (-1, 1) for dy in (-1, 1)]
            if r.random() < .10: box((x, y - U / 2, -.92), (U * .7, .10, .06), ln, 0)
            if r.random() < .10: box((x + U / 2, y, -.92), (.10, U * .7, .06), ln, 0)
            if r.random() < .07: lathe([(1.1, 0), (1.1, .12), (.9, .16)], st, 32, None, (x, y, -.86)); [box((x, y + k * .34, -.68), (1.2, .12, .05), mat("bk", "#0b0e18", .8, .5), 0) for k in (-1, 0, 1)]
    for q in (-1, 1): box((q * 19.35, -.6, .2), (.6, 77, 1.8), st, .18); box((q * 18.96, -.6, .7), (.12, 75, .22), ln, 0)
    for y in (36.4, -38.9): box((0, y, .2), (39, .6, 1.8), st, .18); box((0, y - math.copysign(.4, y), .7), (37, .12, .22), ln, 0)
