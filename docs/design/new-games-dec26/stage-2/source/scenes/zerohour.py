from lib import *; from parts import *
FT = "/tmp/archivo.ttf"
def gunbase(cur):
    m = dress("#ffb52e"); br = mat("brass", "#d8a03c", 1, .22, wear=.08); dk = m["dk"]; b = P(195, 742); st = m["st"]
    box((0, P(0, 752).y, -2), (41, 9.6, 1.6), mat("base", "#222a44", .9, .4, bump=.1, scale=3), .3)
    for q in range(11): box((-19 + q * 3.8, P(0, 700).y - .5, -1.1), (.5, .5, .4), st, .1)
    cyl((b.x, b.y, 0), (b.x, b.y + 10.2, 0), 1.7, st, n=48); 
    for q in range(3): cyl((b.x, b.y + 5.8 + q * 1.25, 0), (b.x, b.y + 6.4 + q * 1.25, 0), 1.95, m["em"] if q % 2 else br, n=48)
    cyl((b.x, b.y + 9.7, 0), (b.x, b.y + 10.6, 0), 2.15, br, n=48); lathe([(5.4, -1), (5.4, .8), (4.9, 1.4), (4.3, 1.5)], dk, 64, None, (b.x, b.y, 0)); torus(4.45, .34, br, (b.x, b.y, 1.5)); lathe([(4.1, 0), (4.1, .1)], mat("dial", "#0a0d1a", .2, .15, coat=1), 64, None, (b.x, b.y, 1.45))
    for q in range(12): t = q * math.pi / 6; cyl((b.x + math.cos(t) * 4.95, b.y + math.sin(t) * 4.95, 1.2), (b.x + math.cos(t) * 4.95, b.y + math.sin(t) * 4.95, 1.6), .2, st, n=12)
    for k, (x, r) in enumerate(((104, 2.6), (54, 2.2), (12, 1.9))): c = P(x, 746); lathe([(r, -1), (r, .5), (r * .86, .9)], br, 48, None, c); lathe([(r * .78, 0), (r * .78, .08)], mat("dial", "#0a0d1a", .2, .15, coat=1), 48, None, (c.x, c.y, .9))
    c = P(322, 742); lathe([(3.6, -1), (3.6, .5), (3.2, 1)], st, 56, None, c); torus(3.2, .2, mat("cy", "#000000", 0, .4, "#22d6ff", 5), (c.x, c.y, 1.0)); lathe([(2.95, 0), (2.95, .08)], mat("dial", "#0a0d1a", .2, .15, coat=1), 48, None, (c.x, c.y, 1.0))
def meteor(p, v, sd, r=3.45, num=True):
    rk = [mat("rk1", "#8a5a48", .15, .8, bump=.7, scale=1.6), mat("rk2", "#6d6480", .2, .75, bump=.7, scale=1.6), mat("rk3", "#97704a", .15, .8, bump=.7, scale=1.6)][int(sd * 997) % 3]; o = rock(r, rk, sd * 40 + 1, p, 5, .22); o.scale = (1, 1, .75); o.rotation_euler = (sd * 6, sd * 4, sd * 9)
    if num: text(v, 3.5 if v < 10 else 3.0, mat("num", "#000000", 0, .4, "#ffd23c", 5.5), p + Vector((0, 0, 3.6)), .16, FT, bevel=.05); text(v, 3.5 if v < 10 else 3.0, mat("numb", "#1a0d08", .1, .9), p + Vector((.0, 0, 3.3)), .1, FT, bevel=.26)
def run(f, s):
    reset(22, 2, True); world((.12, .08, .14), .9, (.6, .45, .6)); cam_ortho(); studio((1, .74, .5), (.4, .55, 1)); gunbase(s["cur"])
    for k in s["rocks"]:
        y = s["off"] - k["q"] * 76
        if y > -50: meteor(P(39 + k["c"] * 78, y), k["v"], k["sd"])
    if f == "win":
        for q in range(16): a = q * 2.4; d = 6 + q * 1.15; rock(.7 + (q % 4) * .35, mat("rk1", "#8a5a48", .15, .8, bump=.7, scale=1.6), q + 3, (math.cos(a) * d, 10 + math.sin(a) * d * 1.1, 0), 4)
    if f == "loss":
        for k, x in enumerate((60, 190, 318)): meteor(P(x, 690 + (k % 2) * 14), 0, .13 + k * .29, 4.4, False)
