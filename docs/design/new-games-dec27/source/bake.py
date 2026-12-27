"""Renders One Bolt's and Hit Me's art from the mockups' own models (PR 1005, PR 986) into PNGs; pack.py makes the webp sheets.
   <python with bpy> bake.py <out folder> [name ...]      QUICK=1 for a rough look. 1 unit = 10 px; every picture is 4 px a px (plates 2)."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib; from lib import *; from parts import *; import bolt_scene as B, hitme_scene as H
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def start(w, h, scale, samples=48, transparent=True, warm=(1, .86, .72), cool=(.42, .58, 1), k=1.25, wc=((.05, .06, .12), 1.0)):
    lib._m.clear(); reset(samples, scale, transparent, w, h); bpy.context.scene.cycles.film_transparent_glass = True; world(*wc)
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = max(w, h) / 10; o.location = (0, 0, 100); c.clip_end = 400; bpy.context.scene.camera = o; studio(warm, cool, k); return o
def bolt_hall(red):
    """The hall, x -100..490, y -20..840 of the 390 by 720 world: the floor in its walls, and the deck outside them."""
    o = start(590, 860, 1.2 if red else 2, 24, False, k=.95 if red else 1.25); cx, cy = 195, 410; o.location = (0, 0, 100)
    Y = lambda y: (cy - y) / 10; X = lambda x: (x - cx) / 10
    a = mat("tileA", "#33406b", .7, .36, bump=.05, scale=1.2, wear=.18); b = mat("tileB", "#28335a", .7, .42, bump=.05, scale=1.2, wear=.18); ln = mat("lane", "#000000", 0, .5, "#ff2f4a" if red else "#2f7dff", 3); st = mat("wall", "#69749a", 1, .3, wear=.12); bk = mat("bk", "#0b0e18", .8, .5); r = random.Random(4); box((0, 0, -1.6), (64, 92, .4), mat("under", "#04060c", .2, .7), 0)
    U = 5.57
    for i in range(7):
        for j in range(-1, 14):
            x, y = (i - 3) * U, Y(374) + (j - 6) * U; q = r.random()
            if y > Y(8): continue
            if y < Y(716): continue
            if q < .82: box((x, y, -1.1), (U - .16, U - .16, .5), a if (i + j) % 2 else b, .10)
            else: [box((x + dx * U / 4, y + dy * U / 4, -1.1), (U / 2 - .16, U / 2 - .16, .5), b if q < .9 else a, .08) for dx in (-1, 1) for dy in (-1, 1)]
            if r.random() < .10: box((x, y - U / 2, -.92), (U * .7, .10, .06), ln, 0)
            if r.random() < .10: box((x + U / 2, y, -.92), (.10, U * .7, .06), ln, 0)
            if r.random() < .07: lathe([(1.1, 0), (1.1, .12), (.9, .16)], st, 32, None, (x, y, -.86)); [box((x, y + k * .34, -.68), (1.2, .12, .05), bk, 0) for k in (-1, 0, 1)]
    # the walls: their inner faces are the sim's hall, x 6..384, y 34..714
    L, R, T, Bt = X(6), X(384), Y(34), Y(714)
    for x, s in ((L, -1), (R, 1)): box((x + s * .3, (T + Bt) / 2, .2), (.6, T - Bt + 1.2, 1.8), st, .14); box((x - s * .02 + s * .1, (T + Bt) / 2, 1.14), (.12, T - Bt, .1), ln, 0)
    for y, s in ((T, 1), (Bt, -1)): box((0, y + s * .3, .2), (R - L + 1.2, .6, 1.8), st, .14); box((0, y + s * .1, 1.14), (R - L, .12, .1), ln, 0)
    # outside: plating, cable runs, and at the foot the coil every bolt comes from
    dk = mat("deck", "#2a3766", .35, .55, "#1b2a5c", .10, wear=.15); rub = mat("cab", "#1a2246", .2, .5); vi = mat("vio", "#000000", 0, .4, "#9a5cff", 5); br = mat("br", "#b98a3a", 1, .3, wear=.1)
    for i in range(-5, 6):
        for j in range(-8, 9):
            x, y = i * 5.9, j * 5.9
            if L - 1.5 < x - 2.9 and x + 2.9 < R + 1.5 and Bt - .5 < y - 2.9 and y + 2.9 < T + .5: continue
            box((x, y, -1.75), (5.74, 5.74, .5), dk, .1)
    for s in (-1, 1):
        for q in range(3): cyl((s * (20.6 + q * 1.1), -44, -.9), (s * (20.6 + q * 1.1), 44, -.9), .34, rub, None, 14)
    for q in range(2): cyl((-30, Bt - 5.4 - q * 1.1, -1), (30, Bt - 5.4 - q * 1.1, -1), .34, rub, None, 14)
    c = Vector((0, Bt - 3.2, -.8)); lathe([(3.0, 0), (3.0, .5), (2.6, .8)], st, 60, None, c); [torus(2.2 - k * .5, .26, br, c + Vector((0, 0, 1.0 + .35 * k))) for k in range(4)]; torus(3.0, .1, ln, c + Vector((0, 0, .55)))
    for s in (-1, 1): lathe([(1.2, 0), (1.2, .5), (1.0, .7)], st, 40, None, c + Vector((s * 6, .2, 0))); torus(.85, .2, mat("rub", "#5a2f9a", .05, .55, coat=.4), c + Vector((s * 6, .2, .9))); torus(1.2, .08, vi, c + Vector((s * 6, .2, .5)))
def bolt_bot(on): start(56, 56, 4); B.bot((0, 0, 0), 0, on, 1.025); (point((0, 0, 3.2), 260, (.2, .75, 1)) if on else None)
def bolt_dome(): start(64, 64, 4, 90); B.dome(Vector((0, 0, 0)))
def bolt_ring(): start(64, 64, 4); B.dome(Vector((0, 0, 0)), True)
def bolt_steel():
    """The steel half of a dome, its middle towards the right."""
    start(64, 64, 4); st = mat("cap", "#9aa6cc", 1, .24, wear=.1); dk = mat("capd", "#39426a", 1, .4, wear=.1); em = mat("wr", "#000000", 0, .4, "#ff8a3a", 5); n, k = 28, 9; v = []; f = []
    for i in range(n + 1):
        t = -math.pi / 2 + math.pi * i / n
        for j in range(k + 1): e = j / k * math.pi * .40; v.append((math.cos(t) * 2.62 * math.cos(e), math.sin(t) * 2.62 * math.cos(e), 2.62 * math.sin(e)))
    for i in range(n):
        for j in range(k): f.append([i * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1])
    o = recalc(obj("cap", v, f, st, smooth=True)); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = .2
    for q in range(5): t = -math.pi / 2 + math.pi * (q + .5) / 5; cyl((math.cos(t) * 2.5, math.sin(t) * 2.5, .5), (math.cos(t) * 1.25, math.sin(t) * 1.25, 2.42), .16, dk, None, 12); ball(.2, dk, (math.cos(t) * 2.5, math.sin(t) * 2.5, .7), None, 2)
    for s in (-1, 1): cyl((.02, s * 2.6, .2), (.02, s * .9, 2.45), .1, em, None, 10)
def bolt_post(): start(44, 44, 4); g = B.post(Vector((0, 0, 0))); bpy.context.view_layer.update(); [setattr(o, "scale", [v * .955 for v in o.scale]) for o in bpy.context.scene.objects if o.type == "MESH"]
def warm(w, h, s, n=48): return start(w, h, s, n, True, (1, .82, .62), (.45, .62, 1), 1.0, ((.10, .10, .2), .9, (.5, .5, .8)))
def hit_table():
    """The card table, x -100..490, y 420..840 of the world."""
    o = warm(590, 420, 2, 28); dy = P(0, 70 + 630).y; o.location = (0, dy, 100)
    felt = mat("felt", "#0b5b3f", 0, .92, bump=.25, scale=60); wood = mat("wood", "#4a1f14", .1, .28, coat=.8, bump=.12, scale=3); br = mat("brass", "#d8a03c", 1, .22, wear=.08); inl = mat("inl", "#08402d", 0, .9); S = lambda x, y: P(x, y + 70)
    t, b = S(195, 443).y, S(195, 848).y; box((0, (t + b) / 2, -1.2), (90, t - b, 1.6), wood, .3); box((0, (t + b) / 2 - .9, -.35), (90, t - b - 1.6, .5), felt, .2)
    for l in range(4): c = S(48.75 + l * 97.5, 527); box((c.x, c.y, 0), (9.0, 14.6, .3), br, .35, seg=4); box((c.x, c.y, .14), (8.6, 14.2, .12), inl, .3, seg=4)
    c = S(195, 668); box((c.x, c.y, 0), (8.2, 10.2, .3), br, .4, seg=4); box((c.x, c.y, .12), (7.8, 9.8, .14), inl, .35, seg=4)
    y = S(0, 742).y; box((0, y, .0), (90, .22, .2), br, .05)
def hit_tray(): warm(92, 148, 2, 24); br = mat("brass", "#d8a03c", 1, .22, wear=.08); box((0, 0, 0), (9.0, 14.6, .3), br, .35, seg=4); box((0, 0, .14), (8.6, 14.2, .12), mat("jf", "#6a1628", 0, .9), .3, seg=4)
def hit_gun(q): o = warm(56, 88, 4); jam = q == 4; H.gun(0, 0 if jam else q, jam, 0); o.location = (P(48.75, 0).x, P(0, 512).y + 2.3, 100)
def hit_ship(k): K = {"g": ("#ff3b5c", .86), "w": ("#ff8a1f", .92), "h": ("#9a5cff", 1.16)}[k]; warm(92, 64, 4); ship(k, K[0], (0, 0, 0), K[1])
def hexa(R, sq, o): return [(math.cos(o + q * math.pi / 3) * R, math.sin(o + q * math.pi / 3) * R * sq) for q in range(6)]
def box_bolt():
    """The performance box: six rubber posts and their live rails (the mockup's own)."""
    start(400, 460, 2, 48); st = mat("st", "#a9b3cf", 1, .24, wear=.1); dk = mat("dk", "#262d48", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#ffd45e", 8); vi = mat("vi", "#000000", 0, .4, "#9a5cff", 7); rb = mat("rub", "#5a2f9a", .05, .55, coat=.4); inn = mat("in", "#070b1c", .4, .3, coat=.8); o = math.pi / 2; sq = 1.12
    plate(hexa(19.0, sq, o), -3, -.4, st, .8, seg=4); plate(hexa(17.0, sq, o), -.6, .3, dk, .3); plate(hexa(16.3, sq, o), 0, .5, inn, .2); Q = hexa(17.5, sq, o)
    for q in range(6): a, b = Vector((*Q[q], .1)), Vector((*Q[(q + 1) % 6], .1)); d = (b - a).normalized(); cyl(a + d * 3.4, b - d * 3.4, .22, em, n=10)
    for q in range(6): p = Vector((*Q[q], .2)); lathe([(2.6, 0), (2.6, .8), (2.1, 1.2)], st, 40, None, p); [torus(1.9 - k * .5, .34, rb, p + Vector((0, 0, 1.3 + .3 * k))) for k in range(3)]; torus(2.6, .13, vi, p + Vector((0, 0, .8)))
def box_hit():
    """The performance box: the dealer's table and one great chip (the mockup's own)."""
    o = warm(400, 440, 2); br = mat("brass", "#d8a03c", 1, .22, wear=.08); fl = mat("felt", "#0b5b3f", 0, .92, bump=.25, scale=60); wd = mat("wood", "#4a1f14", .1, .28, coat=.8, bump=.12, scale=3)
    pts = [(-17.6, -20), (17.6, -20), (18.6, -14), (18.6, 12)] + [(math.cos(t) * 18.6, 12 + math.sin(t) * 9.5) for t in [math.pi * k / 24 for k in range(1, 24)]] + [(-18.6, 12), (-18.6, -14)]
    plate(pts, -3, -.4, wd, .9, seg=4); plate([(x * .945, y * .955) for x, y in pts], -.6, .2, br, .2); plate([(x * .925, y * .94) for x, y in pts], .1, .4, fl, .1)
    lathe([(8.9, 0), (8.9, .7), (8.3, 1)], mat("chip", "#a01528", .1, .35, coat=.7), 72, None, (0, 11.6, .3))
    for q in range(8): t = q * math.pi / 4; box((math.cos(t) * 8.05, 11.6 + math.sin(t) * 8.05, 1.0), (1.7, 2.4, .8), mat("iv", "#f4ecd8", 0, .4, coat=.5), .12, rot=(0, 0, t))
    torus(6.6, .22, br, (0, 11.6, 1.35)); lathe([(6.5, 0), (6.5, .1)], mat("chipin", "#2a0710", .1, .3, coat=.6), 72, None, (0, 11.6, 1.25)); o.location = (0, .5, 100)
ALL = {"hall": lambda: bolt_hall(False), "hall-red": lambda: bolt_hall(True), "bot": lambda: bolt_bot(False), "bot-on": lambda: bolt_bot(True), "dome": bolt_dome, "ring": bolt_ring, "steel": bolt_steel, "post": bolt_post, "table": hit_table, "tray": hit_tray, **{f"gun{q}": (lambda q=q: hit_gun(q)) for q in range(5)}, **{f"ship-{k}": (lambda k=k: hit_ship(k)) for k in "gwh"}, "box-bolt": box_bolt, "box-hit": box_hit}
for n in sys.argv[2:] or ALL: t = time.time(); ALL[n](); render(f"{OUT}/{n}.png"); print("BAKED", n, round(time.time() - t, 1), flush=True)
