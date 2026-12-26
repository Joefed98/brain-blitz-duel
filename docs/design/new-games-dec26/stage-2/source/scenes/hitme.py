from lib import *; from parts import *
def gun(l, pw, jam, fire):
    m = dress("#ff3b4a" if jam else "#ffb52e"); br = mat("brass", "#d8a03c", 1, .22, wear=.08); st = m["st"]; x = P(48.75 + l * 97.5, 0).x; y = P(0, 512).y; g = grp((x, y, 1), (0, 0, .30 if jam else 0)); L = 4.2 + pw * .5; r = .62 + pw * .09
    lathe([(1.9, -1), (1.9, .3), (1.6, .7), (1.0, .8)], m["dk"], 40, g, (0, 0, -.6)); torus(1.72, .17, br, (0, 0, -.2), par=g)
    cyl((0, -.6, .6), (0, L, .6), r, st, g, 36); cyl((0, .2, .6), (0, 1.3, .6), r * 1.4, m["dk"], g, 36)
    for q in range(pw + 1): cyl((0, 1.8 + q * .62, .6), (0, 2.05 + q * .62, .6), r * 1.2, m["em"] if pw or jam else br, g, 36)
    cyl((0, L - .5, .6), (0, L, .6), r * 1.32, br, g, 36); cyl((0, L - .1, .6), (0, L + .03, .6), r * .82, m["em"] if pw else m["bk"], g, 36)
    for a in (-1, 1): box((a * 1.25, .1, .5), (.55, 1.7, 1.1), m["dk"], .14, g); cyl((a * 1.25, -.5, .8), (a * 1.25, 1.2, .8), .16, br, g)
def table(hands, jam=()):
    felt = mat("felt", "#0b5b3f", 0, .92, bump=.25, scale=60); wood = mat("wood", "#4a1f14", .1, .28, coat=.8, bump=.12, scale=3); br = mat("brass", "#d8a03c", 1, .22, wear=.08); inl = mat("inl", "#08402d", 0, .9)
    b = P(195, 655); box((b.x, b.y, -1.2), (41, 28.6, 1.6), wood, .3); box((b.x, b.y - .1, -.35), (38.4, 26.6, .5), felt, .2)
    for l in range(4):
        c = P(48.75 + l * 97.5, 597); box((c.x, c.y, 0), (9.0, 14.6, .3), br, .35, seg=4); box((c.x, c.y, .14), (8.6, 14.2, .12), mat("jf", "#4c1220", 0, .9) if l in jam else inl, .3, seg=4)
    c = P(195, 738); box((c.x, c.y, 0), (8.2, 10.2, .3), br, .4, seg=4); box((c.x, c.y, .12), (7.8, 9.8, .14), inl, .35, seg=4)
def run(f, s):
    reset(22, 2, True); world((.10, .10, .2), .9, (.5, .5, .8)); cam_ortho(); studio((1, .82, .62)); G = lambda cs: _sum(cs); jam = [l for l, h in enumerate(s["hands"]) if h["jam"]] if f != "loss" else [0, 2]
    table(s["hands"], jam)
    for l, h in enumerate(s["hands"]): n = G(h["c"]); gun(l, 3 if f == "win" else (3 if n >= 20 else 2 if n >= 17 else 1 if n >= 12 else 0), l in jam, 0)
    K = {1: ("g", "#ff3b5c", .86), 2: ("w", "#ff8a1f", .92), 3: ("h", "#9a5cff", 1.16)}
    if f == "win":
        for l, y, k in ((0, 150, 1), (1, 250, 3), (2, 130, 2), (3, 210, 1)): pieces(K[k][0], K[k][1], P(48.75 + l * 97.5, y), K[k][2], l + 2, 1.5)
    else:
        for q in s["ships"]:
            if q["y"] > -40: ship(*K[q["max"]][:2], P(48.75 + q["l"] * 97.5, q["y"]), K[q["max"]][2], roll=.12 * math.sin(q["id"]))
def _sum(cs):
    n = 0; a = 0
    for c in cs: v = min(10, c % 13 + 1); n += v; a += v == 1
    return n + 10 if a and n + 10 <= 21 else n
