"""Renders One Bolt's and Hit Me's art from the mockups' own models (PR 1005, PR 986) into PNGs; pack.py makes the webp sheets.
   <python with bpy> bake.py <out folder> [name ...]      QUICK=1 for a rough look. 1 unit = 10 px; every picture is 4 px a px (plates 2)."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib; from lib import *; from parts import *; import bolt_scene as B, hitme_scene as H
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def start(w, h, scale, samples=48, transparent=True, warm=(1, .86, .72), cool=(.42, .58, 1), k=1.25, wc=((.05, .06, .12), 1.0)):
    lib._m.clear(); reset(samples, scale, transparent, w, h); bpy.context.scene.cycles.film_transparent_glass = True; world(*wc)
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = max(w, h) / 10; o.location = (0, 0, 100); c.clip_end = 400; bpy.context.scene.camera = o; studio(warm, cool, k); return o
STEEL = dict(warm=(1, .97, .90), cool=(.95, .975, 1), wc=((.15, .152, .155), 1.0))
def steel(w, h, s, n=48, k=1.25): metal("#d3d7da", "#33363a", "#0c0d0e", (1, .86, .45)); o = start(w, h, s, n, k=k, **STEEL); punch(); return o
def punch(): bpy.context.scene.view_settings.look = "AgX - Punchy"
def brushed(name, col, rough=.34, along=(2.2, 60, 1), deep=.10):
    """Rolled steel: fine streaks one way, no blotches."""
    m = mat(name, col, .85, rough); nt = m.node_tree; b = nt.nodes["Principled BSDF"]; tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); n = nt.nodes.new("ShaderNodeTexNoise"); mr = nt.nodes.new("ShaderNodeMapRange"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
    mp.inputs["Scale"].default_value = along; n.inputs["Scale"].default_value = 1.0; n.inputs["Detail"].default_value = 4; mr.inputs["From Min"].default_value = .3; mr.inputs["From Max"].default_value = .7; mr.inputs["To Min"].default_value = rough - deep; mr.inputs["To Max"].default_value = rough + deep
    nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs["Vector"]); nt.links.new(n.outputs[0], mr.inputs["Value"]); nt.links.new(mr.outputs[0], b.inputs["Roughness"]); c = hexc(col); mx.inputs[6].default_value = (*[v * .78 for v in c], 1); mx.inputs[7].default_value = (*[min(1, v * 1.22) for v in c], 1); nt.links.new(n.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs["Base Color"]); return m
def hazard(x0, x1, y0, y1, z, yel, blk):
    """A painted black and yellow strip."""
    box(((x0 + x1) / 2, (y0 + y1) / 2, z), (x1 - x0, y1 - y0, .05), blk, 0); h = y1 - y0; w = 1.1; x = x0
    while x + w + h <= x1: obj("hz", [(x, y0, z + .04), (x + w, y0, z + .04), (x + w + h, y1, z + .04), (x + h, y1, z + .04)], [[0, 1, 2, 3]], yel); x += 2 * w
def bolt_hall(red):
    """The hall, x -100..490, y -20..840 of the 390 by 735 world: steel floor plates in their walls, and the deck outside them."""
    metal("#d3d7da", "#33363a", "#0c0d0e", (1, .5, .4) if red else (1, .9, .62)); o = start(590, 860, 1.2 if red else 2, 28, False, k=.40 if red else .62, **STEEL); punch(); cx, cy = 195, 410; o.location = (0, 0, 100)
    Y = lambda y: (cy - y) / 10; X = lambda x: (x - cx) / 10
    a = brushed("tileA", "#868b91"); b = brushed("tileB", "#6a6f75", .38, (60, 2.2, 1)); tr = brushed("tread", "#9da2a8", .3); ln = mat("lane", "#000000", 0, .5, "#ff1a24" if red else "#ffc800", 2.2 if red else 1.5); st = brushed("wall", "#c4c8cc", .26); bk = mat("bk", "#101112", .8, .5); yel = mat("paint", "#c81a1a" if red else "#f0b400", 0, .5); blk = mat("paintb", "#141516", 0, .6); r = random.Random(4); box((0, 0, -1.6), (64, 92, .4), mat("under", "#050506", .2, .7), 0)
    U = 5.57
    for i in range(7):
        for j in range(-1, 14):
            x, y = (i - 3) * U, Y(374) + (j - 6) * U; q = r.random()
            if y > Y(8): continue
            if y < Y(716): continue
            z = -1.1 + r.choice((0, 0, .05))
            if q < .84: box((x, y, z), (U - .14, U - .14, .5), a if (i + j) % 2 else b, .09); [lathe([(.17, 0), (.17, .05), (.1, .09)], tr, 10, None, (x + dx * (U / 2 - .5), y + dy * (U / 2 - .5), z + .25)) for dx in (-1, 1) for dy in (-1, 1)]
            else:
                # Tread plate: short raised bars, one way and the other.
                box((x, y, z), (U - .14, U - .14, .5), b, .09)
                for u in range(6):
                    for v in range(6): box((x + (u - 2.5) * .82, y + (v - 2.5) * .82, z + .26), (.52, .13, .07), tr, .03, rot=(0, 0, .785 if (u + v) % 2 else -.785), seg=1)
            if r.random() < .09: box((x, y - U / 2, -.86), (U * .62, .13, .06), ln, 0)
            if r.random() < .09: box((x + U / 2, y, -.86), (.13, U * .62, .06), ln, 0)
            if r.random() < .06 and q < .84: box((x, y, -.84), (2.2, 2.2, .06), bk, .1); [box((x, y + k * .42, -.78), (1.8, .16, .06), tr, 0) for k in (-2, -1, 0, 1, 2)]
    # the walls: their inner faces are the sim's hall, x 6..384, y 34..714
    L, R, T, Bt = X(6), X(384), Y(34), Y(714)
    for x, s in ((L, -1), (R, 1)): box((x + s * .3, (T + Bt) / 2, .2), (.6, T - Bt + 1.2, 1.8), st, .14); box((x - s * .02 + s * .1, (T + Bt) / 2, 1.14), (.14, T - Bt, .1), ln, 0)
    for y, s in ((T, 1), (Bt, -1)): box((0, y + s * .3, .2), (R - L + 1.2, .6, 1.8), st, .14); box((0, y + s * .1, 1.14), (R - L, .14, .1), ln, 0)
    # The hall's lamp: a pool of light over the middle, the corners falling away.
    area((-3, 8, 46), (0, 0, 0), 26, 2600 if red else 7600, (1, .62, .55) if red else (1, .95, .84))
    # outside: heavier plating, a painted hazard strip down each side, cable runs, and at the foot the coil every bolt comes from
    dk = mat("deck", "#8b8f94", .15, .6, "#2a0c0c" if red else "#5c6066", .16); rub = mat("cab", "#1b1c1e", .2, .5); vi = mat("vio", "#000000", 0, .4, "#ff1a24" if red else "#ffc800", 1.5); br = mat("br", "#d99a2b", 1, .3, wear=.1)
    for i in range(-5, 6):
        for j in range(-8, 9):
            x, y = i * 5.9, j * 5.9
            if L - 1.5 < x - 2.9 and x + 2.9 < R + 1.5 and Bt - .5 < y - 2.9 and y + 2.9 < T + .5: continue
            box((x, y, -1.75), (5.74, 5.74, .5), dk, .1)
    for s in (-1, 1):
        for q in range(3): cyl((s * (24.4 + q * 1.1), -44, -.9), (s * (24.4 + q * 1.1), 44, -.9), .34, rub, None, 14)
    hazard(L - .6, R + .6, Bt - 7.6, Bt - 6.5, -1.35, yel, blk); hazard(L - .6, R + .6, T + .75, T + 1.55, -1.35, yel, blk)
    for q in range(2): cyl((-30, Bt - 8.6 - q * 1.1, -1), (30, Bt - 8.6 - q * 1.1, -1), .34, rub, None, 14)
    c = Vector((0, Bt - 3.2, -.8)); lathe([(3.0, 0), (3.0, .5), (2.6, .8)], st, 60, None, c); [torus(2.2 - k * .5, .26, br, c + Vector((0, 0, 1.0 + .35 * k))) for k in range(4)]; torus(3.0, .1, ln, c + Vector((0, 0, .55)))
    for s in (-1, 1): lathe([(1.2, 0), (1.2, .5), (1.0, .7)], st, 40, None, c + Vector((s * 6, .2, 0))); torus(.85, .2, mat("rub", "#17181a", .05, .5, coat=.5), c + Vector((s * 6, .2, .9))); torus(1.2, .08, vi, c + Vector((s * 6, .2, .5)))
def bolt_bot(on): steel(56, 56, 4); B.bot((0, 0, 0), 0, on, 1.025); (point((0, 0, 3.2), 160, (1, .7, .05)) if on else None)
def bolt_dome(): steel(64, 64, 4, 90); B.dome(Vector((0, 0, 0)))
def bolt_ring(): steel(64, 64, 4); B.dome(Vector((0, 0, 0)), True)
def bolt_steel():
    """The steel half of a dome, its middle towards the right."""
    steel(64, 64, 4); world((.55, .56, .57), 1.3); st = mat("cap", "#e6e8ea", .8, .34); dk = mat("capd", "#4a4e53", .8, .4); em = mat("wr", "#000000", 0, .4, "#ff7a1a", 5); n, k = 28, 9; v = []; f = []
    for i in range(n + 1):
        t = -math.pi / 2 + math.pi * i / n
        for j in range(k + 1): e = j / k * math.pi * .40; v.append((math.cos(t) * 2.62 * math.cos(e), math.sin(t) * 2.62 * math.cos(e), 2.62 * math.sin(e)))
    for i in range(n):
        for j in range(k): f.append([i * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1])
    o = recalc(obj("cap", v, f, st, smooth=True)); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = .2
    for q in range(5): t = -math.pi / 2 + math.pi * (q + .5) / 5; cyl((math.cos(t) * 2.5, math.sin(t) * 2.5, .5), (math.cos(t) * 1.25, math.sin(t) * 1.25, 2.42), .16, dk, None, 12); ball(.2, dk, (math.cos(t) * 2.5, math.sin(t) * 2.5, .7), None, 2)
    for s in (-1, 1): cyl((.02, s * 2.6, .2), (.02, s * .9, 2.45), .1, em, None, 10)
def bolt_post(): steel(44, 44, 4); g = B.post(Vector((0, 0, 0))); bpy.context.view_layer.update(); [setattr(o, "scale", [v * .955 for v in o.scale]) for o in bpy.context.scene.objects if o.type == "MESH"]
def warm(w, h, s, n=48): metal("#d9c08a", "#23211d", "#0d0c0a", (1, .8, .45)); return start(w, h, s, n, True, (1, .86, .64), (.86, .95, .88), 1.0, ((.12, .12, .11), .9, (.62, .60, .5)))
def hit_felt(red):
    """The table the ships come down: deep green felt under a lamp, gold inlaid between the four lanes, x -100..490, y -20..480 of the world."""
    metal("#d9c08a", "#23211d", "#0d0c0a", (1, .8, .45)); o = start(590, 500, 1.2 if red else 2, 32, False, (1, .84, .58), (.75, .9, .8), .42 if red else .55, ((.05, .07, .06), .8)); dy = P(0, 230).y; o.location = (0, dy, 100)
    felt = mat("feltr" if red else "felt", "#6a1420" if red else "#0a5a3c", 0, .95, bump=.35, scale=70); deep = mat("deepr" if red else "deep", "#541019" if red else "#063f2a", 0, .95, bump=.35, scale=70); br = mat("brass", "#e0a83e", 1, .24, wear=.08); wood = mat("wood", "#4a1c0f", .05, .45, coat=.25, bump=.12, scale=3); S = lambda x, y, z=0: P(x, y, z)
    box((0, dy, -1.4), (70, 60, .8), deep, 0)
    for l in range(4):
        c = S(48.75 + l * 97.5, 230); box((c.x, c.y, -.98), (8.75, 60, .1), felt, .04)
        for s in (-1, 1): box((c.x + s * 4.06, c.y, -.90), (.08, 60, .05), br, 0)
        # Stitched diamonds, the felt's own colour a shade up, so nothing competes with a ship.
        for q in range(14): y = S(0, -10 + q * 38).y; w = 1.0 if q % 2 else .55; obj("dia", [(c.x, y + w * 1.35, -.915), (c.x + w, y, -.915), (c.x, y - w * 1.35, -.915), (c.x - w, y, -.915)], [[3, 2, 1, 0]], deep)
    for l in range(1, 4): x = S(l * 97.5, 0).x; box((x, dy, -.88), (.26, 60, .16), br, .08); [ball(.26, br, (x, S(0, y).y, -.80), None, 2, (1, 1, .5)) for y in range(20, 470, 90)]
    # The rail: mahogany, a brass bead, studs.
    for s in (-1, 1): x = s * 20.6; box((x, dy, -.3), (2.0, 60, 1.6), wood, .5, seg=4); box((x + s * 5.6, dy, -.9), (9.2, 60, .6), wood, .3); box((s * 19.45, dy, -.45), (.22, 60, .5), br, .08); [ball(.24, br, (x + s * 1.6, S(0, y).y, -.45), None, 2) for y in range(-10, 480, 35)]
    area(tuple(S(195, 190, 30)), tuple(S(195, 215)), 11, 2600 if red else 6400, (1, .55, .4) if red else (1, .97, .84)); punch()
def hit_table():
    """The foot of the card table, x -100..490, y 420..840 of the world."""
    o = warm(590, 420, 2, 28); dy = P(0, 70 + 630).y; o.location = (0, dy, 100)
    felt = mat("felt", "#084630", 0, .95, bump=.35, scale=70); wood = mat("wood", "#5a2413", .1, .28, coat=.8, bump=.12, scale=3); br = mat("brass", "#d8a03c", 1, .22, wear=.08); inl = mat("inl", "#063626", 0, .95); S = lambda x, y: P(x, y + 70)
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
    steel(400, 460, 2); st = mat("st", "#c3c7cb", 1, .24, wear=.1); dk = mat("dk", "#33363a", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#ffd800", 2.1); vi = mat("vi", "#000000", 0, .4, "#ffd800", 1.7); rb = mat("rub", "#17181a", .05, .5, coat=.5); hz = mat("haz", "#f2bc00", 0, .45, "#ffc800", .45, coat=.4); inn = mat("in", "#1b1d1f", .4, .3, coat=.8); o = math.pi / 2; sq = 1.12
    plate(hexa(19.0, sq, o), -3, -.4, st, .8, seg=4); plate(hexa(17.0, sq, o), -.6, .3, dk, .3); plate(hexa(16.3, sq, o), 0, .5, inn, .2); Q = hexa(17.5, sq, o)
    for q in range(6): a, b = Vector((*Q[q], .1)), Vector((*Q[(q + 1) % 6], .1)); d = (b - a).normalized(); cyl(a + d * 3.4, b - d * 3.4, .22, em, n=10)
    for q in range(6): p = Vector((*Q[q], .2)); lathe([(2.6, 0), (2.6, .8), (2.1, 1.2)], st, 40, None, p); [torus(1.9 - k * .5, .34, hz if k == 1 else rb, p + Vector((0, 0, 1.3 + .3 * k))) for k in range(3)]; torus(2.6, .13, vi, p + Vector((0, 0, .8)))
def box_hit():
    """The performance box: the dealer's table and one great chip (the mockup's own)."""
    o = warm(400, 440, 2); br = mat("brass", "#d8a03c", 1, .22, wear=.08); fl = mat("felt", "#0b5b3f", 0, .92, bump=.25, scale=60); wd = mat("wood", "#4a1f14", .1, .28, coat=.8, bump=.12, scale=3)
    pts = [(-17.6, -20), (17.6, -20), (18.6, -14), (18.6, 12)] + [(math.cos(t) * 18.6, 12 + math.sin(t) * 9.5) for t in [math.pi * k / 24 for k in range(1, 24)]] + [(-18.6, 12), (-18.6, -14)]
    plate(pts, -3, -.4, wd, .9, seg=4); plate([(x * .945, y * .955) for x, y in pts], -.6, .2, br, .2); plate([(x * .925, y * .94) for x, y in pts], .1, .4, fl, .1)
    lathe([(8.9, 0), (8.9, .7), (8.3, 1)], mat("chip", "#a01528", .1, .35, coat=.7), 72, None, (0, 11.6, .3))
    for q in range(8): t = q * math.pi / 4; box((math.cos(t) * 8.05, 11.6 + math.sin(t) * 8.05, 1.0), (1.7, 2.4, .8), mat("iv", "#f4ecd8", 0, .4, coat=.5), .12, rot=(0, 0, t))
    torus(6.6, .22, br, (0, 11.6, 1.35)); lathe([(6.5, 0), (6.5, .1)], mat("chipin", "#2a0710", .1, .3, coat=.6), 72, None, (0, 11.6, 1.25)); o.location = (0, .5, 100)
ALL = {"hall": lambda: bolt_hall(False), "hall-red": lambda: bolt_hall(True), "bot": lambda: bolt_bot(False), "bot-on": lambda: bolt_bot(True), "dome": bolt_dome, "ring": bolt_ring, "steel": bolt_steel, "post": bolt_post, "table": hit_table, "felt": lambda: hit_felt(False), "felt-red": lambda: hit_felt(True), "tray": hit_tray, **{f"gun{q}": (lambda q=q: hit_gun(q)) for q in range(5)}, **{f"ship-{k}": (lambda k=k: hit_ship(k)) for k in "gwh"}, "box-bolt": box_bolt, "box-hit": box_hit}
for n in sys.argv[2:] or ALL: t = time.time(); ALL[n](); render(f"{OUT}/{n}.png"); print("BAKED", n, round(time.time() - t, 1), flush=True)
