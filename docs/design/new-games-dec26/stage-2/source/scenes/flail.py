from lib import *; from parts import *
def hero(p, a, s=1.0):
    m = dress("#22d6ff"); w = mat("hw", "#eef2ff", .5, .2, coat=.7); y = mat("hy", "#ffbf2e", .7, .25, coat=.5); g = grp(p, (.12, 0, a), s); plate(mir([(0, 2.0), (.55, .9), (.95, -.4), (.7, -1.3), (0, -1.0)]), -.3, .45, w, .12, g); 
    for q in (-1, 1): plate([(q * .75, .5), (q * 2.0, -.9), (q * 1.95, -1.5), (q * .75, -1.0)][::q], -.2, .12, y, .06, g); cyl((q * .55, -.9, 0), (q * .55, -1.7, 0), .3, m["dk"], g); cyl((q * .55, -1.62, 0), (q * .55, -1.75, 0), .22, m["em"], g); cyl((q * 1.7, -.6, .05), (q * 1.7, .5, .05), .1, m["st"], g)
    ball(.4, m["em"], (0, .35, .42), g, 3, (.8, 1.6, .6)); return g
def mace(p, hot, s=1.0, seed=2):
    ir = mat("iron", "#4a4e60", 1, .38, bump=.35, scale=2.2, wear=.12); sp = mat("spk", "#c9d0e6", 1, .2); hm = mat("hotm", "#ff5a12", .3, .5, "#ff4a08", 2.6); g = grp(p, (seed, seed * .7, 0), s); ball(1.42, ir, par=g, sub=5); ph = (1 + 5 ** .5) / 2
    for v in [(a, b * ph, 0) for a in (-1, 1) for b in (-1, 1)] + [(0, a, b * ph) for a in (-1, 1) for b in (-1, 1)] + [(b * ph, 0, a) for a in (-1, 1) for b in (-1, 1)]: d = Vector(v).normalized(); cyl(d * 1.3, d * 2.15, .36, hm if hot else sp, g, 18, .03); cyl(d * 1.3, d * 1.5, .46, ir, g, 18)
    torus(1.44, .11, hm if hot else sp, par=g); return g
def enemy(k, p, a, hp=5):
    c = dict(d="#ff2f5a", a="#7f9bff", t="#ff8a1f", B="#a44dff")[k]; m = dress(c); g = grp(p, (.1, 0, a), 1.0)
    if k == "d": plate(mir([(0, 1.7), (.5, .5), (1.55, -1.1), (1.0, -1.3), (.35, -.6), (0, -.7)]), -.2, .35, m["pt"], .08, g); ball(.32, m["wh"], (0, .35, .35), g, 3, (.8, 1.3, .6)); [cyl((q * .3, -.5, 0), (q * .3, -1.2, 0), .2, m["dk"], g) for q in (-1, 1)]; [cyl((q * .3, -1.15, 0), (q * .3, -1.24, 0), .15, m["em"], g) for q in (-1, 1)]
    if k == "t": plate(mir([(0, 2.1), (.8, .3), (1.2, -1.2), (.5, -.9), (0, -1.1)]), -.25, .45, m["pt"], .1, g); cyl((0, .9, .2), (0, 2.4, .2), .3, m["st"], g, r2=.04); [box((q * .9, -.6, .3), (.25, 1.0, .3), m["em"], .05, g) for q in (-1, 1)]
    if k == "a": R = 2.15; pts = [(math.cos(q * math.pi / 3) * R, math.sin(q * math.pi / 3) * R) for q in range(6)]; plate(pts, -.4, .3, m["st"], .16, g, .92); plate([(x * .68, y * .68) for x, y in pts], .28, .8, m["dk"], .14, g, .75); ball(.5, m["em"], (0, 0, .8), g, 3, (1, 1, .5)); [box((math.cos(q * math.pi / 3 + .52) * 1.62, math.sin(q * math.pi / 3 + .52) * 1.62, .42), (.18, 1.1, .16), m["em"], .03, g, (0, 0, q * math.pi / 3 + .52)) for q in range(6)]
    if k == "B":
        R = 4.6; pts = [(math.cos(q * math.pi / 4 + .39) * R, math.sin(q * math.pi / 4 + .39) * R) for q in range(8)]; plate(pts, -.6, .4, m["dk"], .25, g, .94); plate([(x * .74, y * .74) for x, y in pts], .35, 1.1, m["pt"], .22, g, .82); torus(1.75, .3, m["gd"], (0, 0, 1.15), par=g); ball(1.2, m["em"], (0, 0, 1.0), g, 4, (1, 1, .5))
        for q in range(8): t = q * math.pi / 4; box((math.cos(t) * 3.9, math.sin(t) * 3.9, .55), (1.0, 1.2, .5), m["st"], .12, g, (0, 0, t)); cyl((math.cos(t) * 4.2, math.sin(t) * 4.2, .3), (math.cos(t) * 5.2, math.sin(t) * 5.2, .3), .25, m["dk"], g)
    if k == "m": pass
    return g
def mine(p): m = dress("#ff2f5a"); g = grp(p, (.5, .4, 0)); ball(1.0, m["dk"], par=g); [cyl(Vector(d) * .9, Vector(d) * 1.5, .13, m["em"], g, 10) for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (.7, .7, .1), (-.7, .7, .1), (.7, -.7, .1), (-.7, -.7, .1))]; torus(1.02, .12, m["em"], par=g)
def run(f, s):
    reset(22, 2, True); world((.10, .08, .22), .9, (.5, .45, .8)); cam_ortho(); studio(); sh, b = s["ship"], s["ball"]; p, q = P(sh["x"], sh["y"], .6), P(b["x"], b["y"], 1); hot = f != "easy" or s["bs"] > s["o"]["hot"]
    d = (q - p).normalized(); ha = math.atan2(-(sh["vy"]), sh["vx"]) - math.pi / 2 if math.hypot(sh["vx"], sh["vy"]) > .4 else 0
    if f == "loss":
        g = hero(p, ha, 1.25); bpy.context.view_layer.update()
        for k, o in enumerate(g.children): a = k * 2.2; o.location += Vector((math.cos(a), math.sin(a), 0)) * (1.2 + .3 * (k % 3)); o.rotation_euler.z += k * .7
        chain(p + d * 2.6, q - d * 1.6, mat("ch", "#aab3cc", 1, .28)); mace(q, True, 1.25)
    else: chain(p + d * 1.2, q - d * 1.4, mat("ch", "#aab3cc", 1, .28), sag=.5); hero(p, ha, 1.2); mace(q, hot, 1.12)
    for e in s["en"]:
        c = P(e["x"], e["y"]); a = math.atan2(p.y - c.y, p.x - c.x) - math.pi / 2
        if e["k"] == "m": mine(c)
        elif f != "win": enemy(e["k"], c, a if e["k"] in "dt" else e["a"] if "a" in e else 0)
    if f == "win":
        g = enemy("B", P(205, 250), .2); bpy.context.view_layer.update()
        for k, o in enumerate(g.children):
            c = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices) + o.location; a = math.atan2(c.y, c.x) if c.length > .5 else k * 2.1; o.location += Vector((math.cos(a), math.sin(a), 0)) * (3.0 + (k % 3)); o.rotation_euler.z += .6 * math.sin(k * 2.1)
