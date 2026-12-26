import sys; sys.path.insert(0, sys.path[0] + "/.."); from lib import *
def run(f, s):
    sc = reset(36, 2, False); world((.03, .02, .09), .8, (.22, .10, .42)); cam_ortho()
    dk = mat("deck", "#2a2160", .8, .34, bump=.10, scale=2.2, wear=.14); ln = mat("line", "#0a0a20", .2, .5); gl = mat("seam", "#000000", 0, .5, "#5a3df0", .55); st = mat("steel", "#5a5f86", 1, .28, wear=.1); dark = mat("dark", "#141430", .9, .4); cy = mat("cy", "#000000", 0, .4, "#18bfff", 2.2); mg = mat("mg", "#000000", 0, .4, "#ff3fb0", 7); glass = mat("gl", "#c8f6ff", 0, .03, glass=1.0)
    # deck of hexagonal plates with lit seams between them
    ball_ = None; obj("floor", [(-30, -45, -.6), (30, -45, -.6), (30, 45, -.6), (-30, 45, -.6)], [[0, 1, 2, 3]], gl)
    R = 5.2; random.seed(4)
    for i in range(-6, 7):
        for j in range(-10, 11):
            x = i * R * 1.5; y = j * R * math.sqrt(3) + (i % 2) * R * math.sqrt(3) / 2
            if abs(x) < 25 and abs(y) < 45: o = plate([(math.cos(k * math.pi / 3) * R * .985, math.sin(k * math.pi / 3) * R * .985) for k in range(6)], -.5, 0, dk, .10); o.location = (x, y, random.uniform(-.05, .05)); o.rotation_euler = (random.uniform(-.012, .012), random.uniform(-.012, .012), 0)
    for w in s["walls"]:
        c = P(w["x"] + w["w"] / 2, w["y"] + w["h"] / 2); a, b = w["w"] / 10, w["h"] / 10; box((c.x, c.y, 1.0), (a, b, 2.0), dark, .22, seg=3); box((c.x, c.y, 2.05), (a - .5, b - .5, .3), st, .1); 
        if a > b: box((c.x, c.y, 2.25), (a - 1.3, .28, .12), mg, .03)
        else: box((c.x, c.y, 2.25), (.28, b - 1.3, .12), mg, .03)
        for sx in (-1, 1): box((c.x + sx * (a / 2 - .55), c.y, 2.1), (.35, min(b, 1.6) * .8, .4), dark, .06)
    if f in ("easy", "expert"):
        for k, c in enumerate(s["lives"][s["li"]]):
            if s["got"][k]: continue
            p = P(c["x"], c["y"]); torus(1.15, .16, st, (p.x, p.y, .5)); torus(1.15, .06, cy, (p.x, p.y, .68)); ball(.72, cy, (p.x, p.y, .9)); ball(1.02, glass, (p.x, p.y, .9)); point((p.x, p.y, 2.6), 90, (.15, .8, 1), .5)
            for q in range(3): t = q * 2.094 + .5; box((p.x + math.cos(t) * 1.3, p.y + math.sin(t) * 1.3, .55), (.55, .42, .45), dark, .08, rot=(0, 0, t))
    area((-18, 30, 34), (0, 0, 0), 26, 9000, (.72, .62, 1)); area((25, -35, 20), (0, -5, 0), 16, 5200, (1, .32, .7)); area((-28, -30, 12), (-5, -10, 0), 12, 2600, (.2, .7, 1))
