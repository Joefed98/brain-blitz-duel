from lib import *; from parts import *
D = 60; U = 5.8; Q = P(195, 560)
def wz(z): return -D * 1.75 * z
def tcam(): c = cam((0, P(0, 235).y, D), (0, P(0, 235).y, 0), 36 * D / 79.2); c.data.shift_y = -161 / 792; return c
def rot(v, k, a):
    x, y, z = v; c, s = math.cos(a), math.sin(a); return dict(L=(x * c - z * s, y, x * s + z * c), R=(x * c + z * s, y, -x * s + z * c), U=(x, y * c - z * s, y * s + z * c), D=(x, y * c + z * s, -y * s + z * c), S=(x * c - y * s, x * s + y * c, z)).get(k, v)
def crystal(cells, at, spin=(0, 0, 0), k=1.0, split=0):
    """amber glass cubes with a lit core, tilted so you see over the top; the screen's y runs down and z runs away"""
    gl = mat("amb", "#ffa51e", .0, .05, "#ff8a10", .34, glass=.45, coat=1, ior=1.35); ed = mat("edge", "#ffe9a8", .4, .15, "#ffd45a", 1.0); co = mat("core", "#000000", 0, .4, "#ffcf5a", 5); g = grp(at, (.42 + spin[0], spin[1], spin[2]), 1); mid = [(min(c[a] for c in cells) + max(c[a] for c in cells)) / 2 for a in range(3)]; S = set(map(tuple, cells)); R = random.Random(5)
    for n, c in enumerate(cells):
        p = Vector(((c[0] - mid[0]) * U, -(c[1] - mid[1]) * U, -(c[2] - mid[2]) * U)); e = grp(p * (1 + split * .45), (R.uniform(-1, 1) * split * .55, R.uniform(-1, 1) * split * .55, R.uniform(-1, 1) * split * .7), 1); e.parent = g
        if split: e.location += Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(0, 1))) * split * 2.4
        box((0, 0, 0), (U * .985,) * 3, gl, .32, e, seg=3)
        h = U * .5
        for a in (-1, 1):
            for b in (-1, 1): box((a * h, b * h, 0), (.16, .16, U), ed, .03, e); box((a * h, 0, b * h), (.16, U, .16), ed, .03, e); box((0, a * h, b * h), (U, .16, .16), ed, .03, e)
    return g
def tunnel(col="#2f6bff", far=14):
    st = mat("rib", "#5b678c", 1, .32, wear=.12); pn = mat("panel", "#232b48", .9, .38, bump=.12, scale=.6, wear=.1); em = mat("lt" + col, "#000000", 0, .4, col, 9); y0, y1 = Q.y - 14.2, Q.y + 33.2
    for q in range(far):
        z = 34 - q * 13
        for a in (-1, 1): box((a * 24.6, (y0 + y1) / 2, z), (2.2, y1 - y0 + 3, 1.6), st, .25); box((a * 23.3, (y0 + y1) / 2, z), (.35, (y1 - y0) * .8, .5), em, .05); box((a * 25.4, (y0 + y1) / 2, z - 6.5), (1.2, y1 - y0, 10.6), pn, .3)
        box((0, y0, z), (50, 2.0, 1.6), st, .25); box((0, y0 - .6, z - 6.5), (48, 1.2, 10.6), pn, .3); [box((a * 26.5, y1 - 2.2, z - 5), (4.5, 2.2, 5), st, .4) for a in (-1, 1)]; [cyl((a * 25.2, y0 + 4 + 9 * (q % 3), z), (a * 25.2, y0 + 4 + 9 * (q % 3), z - 12), .8, st, n=12) for a in (-1, 1)]
        for x in (-9, 9): box((x, y0 + 1.1, z - 6.5), (.35, .15, 9), em, .04)
def wall(hole, z, bad=False, hot="#22e4ff"):
    st = mat("wall", "#8b96b8", 1, .30, bump=.06, scale=.8, wear=.14); dk = mat("walld", "#3a4362", 1, .4, wear=.1); em = mat("cut" + hot, "#000000", 0, .4, hot, 11); hs = [tuple(map(int, q.split(","))) for q in hole.split(" ")]; mx = max(h[0] for h in hs) + 1; my = max(h[1] for h in hs) + 1; T = 3.0; zc = wz(z) - T / 2; X0 = -mx * U / 2; Y1 = Q.y + my * U / 2; x0, x1, y0, y1 = -23, 23, Q.y - 14, Q.y + 33
    def slab(a, b, c, d):
        if b - a > .05 and d - c > .05: box(((a + b) / 2, (c + d) / 2, zc), (b - a - .06, d - c - .06, T), st, .12)
    slab(x0, X0, y0, y1); slab(X0 + mx * U, x1, y0, y1); slab(X0, X0 + mx * U, Y1, y1); slab(X0, X0 + mx * U, y0, Y1 - my * U)
    for a in range(mx):
        for b in range(my):
            if (a, b) not in hs: slab(X0 + a * U, X0 + (a + 1) * U, Y1 - (b + 1) * U, Y1 - b * U)
    for a, b in hs:
        cx = X0 + (a + .5) * U; cy = Y1 - (b + .5) * U; h = U / 2; f = zc + T / 2 + .1
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            if (a + dx, b - dy) not in hs: box((cx + dx * h, cy + dy * h, f), (.34 if dx else U + .34, .34 if dy else U + .34, .5), em, .04)
    for x in (-21, -14, 14, 21):
        for y in (y0 + 2, y0 + 9, y1 - 14, y1 - 2): cyl((x, y, zc + T / 2 - .1), (x, y, zc + T / 2 + .5), .75, dk, n=6)
    for y in (y1 - 8,): box((0, y, zc + T / 2 + .1), (38, .5, .3), dk, .05); [box((-17 + k * 3.8, y - 3.4, zc + T / 2 + .06), (1.5, 3.4, .2), mat("haz", "#ffb52e", .3, .45, wear=.1), .04, rot=(0, 0, -.5)) for k in range(10)]
def lights(k=1): area((0, Q.y + 40, 24), (0, Q.y, 0), 30, 12000 * k, (1, .9, .78)); area((-20, Q.y - 6, 26), (0, Q.y, -10), 14, 4200 * k, (.35, .6, 1)); area((20, Q.y + 6, 10), (0, Q.y, -20), 14, 3600 * k, (.95, .35, .85)); point((0, Q.y + 8, -150), 60000 * k, (.6, .85, 1), 3)
def run(f, s):
    reset(34, 2, True); world((.03, .04, .09), 1.0); tcam(); w = s["walls"][min(s["wi"], len(s["walls"]) - 1)]; cells = s["c"]
    if f == "win":
        tunnel("#ffb52e", 3); lights(1.2); crystal(cells, Q + Vector((0, 9, -8)), (.25, .5, .2)); quick(24); return
    tunnel("#2f6bff" if f == "easy" else "#ff2f8a" if f == "expert" else "#ff3b2a"); lights(); box((0, Q.y + 2, -158), (46, 32, 1), mat("end", "#000000", 0, .5, "#7fc8ff", 2.2), 0)
    if f == "loss": wall(w["hole"], .10, True, "#ff4a3a"); crystal(cells, Q + Vector((0, 1, 3)), (.1, .2, .1), 1, 1); quick(24); return
    wall(w["hole"], s["z"]); crystal(cells, Q)
    quick(24)
