"""High Rise: one real scene (street, tower, crane, neighbours) photographed at moments of real runs (art/skyline-runs.json), plus the far city.
   python art/skyline.py <frame|city> [samples] [scale]     1 Blender unit = 1 m = 10 px of the game; x right, y away, z up; floors are 3.6 m."""
from lib import *
import json
RUNS = json.load(open(HERE / "skyline-runs.json")); FH = 3.6; DEP = 11.0; BASE = 1
X = lambda px: (px - 195) / 10
NAME = sys.argv[1] if len(sys.argv) > 1 else "mid"; FIX = NAME.startswith("fix-"); SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 40; SCALE = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0

def link(o, col):
    for c in list(o.users_collection): c.objects.unlink(o)
    col.objects.link(o); return o
def collect(name, fn):
    """Build something once, out of sight, to be stood wherever it is needed."""
    c = bpy.data.collections.new(name); before = set(bpy.data.objects); fn()
    for o in set(bpy.data.objects) - before: link(o, c)
    return c
def stand(c, loc, rot=(0, 0, 0), scale=(1, 1, 1), parent=None, lit=1.0):
    o = bpy.data.objects.new(c.name, None); o.instance_type = "COLLECTION"; o.instance_collection = c; bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = scale; o["lit"] = lit
    if parent: o.parent = parent
    return o

# ---------------------------------------------------------------- materials
class K: pass
def glowmat(name, col, k, lit=False):
    m = Mat(name, "#000000", 0, .8)
    if lit: a = m.node("Attribute", attribute_name="lit", attribute_type="INSTANCER"); m.set("Emission Color", hx(col)); m.set("Emission Strength", m.math("MULTIPLY", a.outputs["Fac"], k))
    else: m.emit(col, k)
    return m
def mats():
    # The tower wears today's own colours: silver frames, yellow lit rooms, dark blue ones between.
    k = K(); k.slab = Mat("slab", "#d3dcec", .15, .42); k.slab.emit("#9fb4e6", .32); n = k.slab.noise(1.3, 6); k.slab.set("Base Color", k.slab.mix(k.slab.ramp(n, [(.35, 0), (.7, 1)]), "#bcc8dd", "#e4ebf7"))
    k.roof = Mat("roof", "#7f8aa3", 0, .8); n = k.roof.noise(.8, 7); k.roof.set("Base Color", k.roof.mix(n, "#69748e", "#98a3bb"))
    k.bronze = Mat("silver", "#cdd8ec", .15, .34); k.bronze.emit("#9db3e8", .36); k.dark = Mat("dark", "#20242e", .6, .45); k.navy = Mat("navy", "#1b2a5e", .3, .4); k.white = Mat("white", "#eef0f2", 0, .5)
    k.steel = Mat("steel", "#8f9bab", .95, .3); k.cable = Mat("cable", "#aab4c2", .9, .35)
    k.orange = Mat("orange", "#ff7a12", .05, .33, Coat_Weight=.6); e = k.orange.edges(.05, 4); k.orange.set("Base Color", k.orange.mix(k.orange.math("MULTIPLY", e, 5, True), "#ff7a12", "#ffc27a")); k.orange.emit("#ff6a08", .32)
    k.crane = Mat("crane", "#ffc01e", .05, .36, Coat_Weight=.4); k.crane.emit("#ffb000", .26); k.led = glowmat("led", "#e8efff", 2.6); k.ledlit = glowmat("ledlit", "#ffdca6", 5.0, True); k.red = glowmat("red", "#ff3b35", 9); k.lampw = glowmat("lampw", "#fff1d6", 26)
    # Curtain glass: clear face on, a mirror at a glance, tinted blue-green.
    g = Mat("glass", "#0d2530", 0, .04); t, l = g.t, g.l; tr = g.node("BsdfTransparent"); tr.inputs[0].default_value = hx("#fff6ea"); gl = g.node("BsdfGlossy"); gl.inputs[0].default_value = hx("#b9dcf2"); gl.inputs["Roughness"].default_value = .03
    fr = g.node("Fresnel"); fr.inputs[0].default_value = 1.9; mx = g.node("MixShader"); f = g.math("ADD", g.math("MULTIPLY", fr.outputs[0], .9), .05, True); l.new(f, mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(gl.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], g.n["Material Output"].inputs[0]); k.glass = g
    return k

# ---------------------------------------------------------------- rooms: 2.5 m wide, one window each
WARM = [("#ffd84e", "#b8800f"), ("#ffe584", "#c0921f"), ("#ffd040", "#a8720c"), ("#ffeba0", "#c49a30"), ("#ffdc60", "#b27c12")]
BLUE = [("#2f58bd", "#0c1842"), ("#3b66cc", "#10204f"), ("#274ca6", "#0a153a")]
PALE = [("#dfe9ff", "#6f86c0")]
BLUES, PALES = (4, 6, 9, 12), (1, 10)
def room(i, k):
    r = random.Random(i * 13 + 2); cool = i in BLUES; pal = BLUE if cool else PALE if i in PALES else WARM; hi, lo = pal[i % len(pal)]; p = .42 if cool else .62 if i in PALES else 1.0; W, D, Hh = 2.5, 4.2, 3.0
    def wall(name, a, b, s):
        m = Mat(name, "#000000", 0, 1); z = m.node("SeparateXYZ", {0: m.coord("Object")}).outputs[2]; q = m.ramp(m.math("ADD", m.math("DIVIDE", z, Hh), .5), [(0, b), (.45, a), (1, a)]); at = m.node("Attribute", attribute_name="lit", attribute_type="INSTANCER"); m.set("Emission Color", q); m.set("Emission Strength", m.math("MULTIPLY", at.outputs["Fac"], s)); return m
    w = wall(f"w{i}", hi, lo, (1.15 if cool else 1.5) * p); box((W, .05, Hh), (0, D / 2, 0), mat=w, bev=0); s = wall(f"s{i}", hi, lo, (.62 if cool else .9) * p)
    for sx in (-1, 1): box((.05, D, Hh), (sx * (W / 2 - .03), 0, 0), mat=s, bev=0)
    box((W, D, .05), (0, 0, -Hh / 2 + .03), mat=wall(f"f{i}", lo, lo, .85 * p), bev=0); box((W, D, .05), (0, 0, Hh / 2 - .03), mat=wall(f"c{i}", hi, hi, 1.5 * p), bev=0)
    sil = Mat(f"sil{i}", "#1c1218", 0, .8); sil.emit(lo, .16); lamp = glowmat(f"l{i}", "#fff0cf", 9 * p, True); wood = Mat(f"wd{i}", "#5a3420", 0, .6); wood.emit("#7a4524", .35 * p); art = wall(f"a{i}", r.choice(["#e8735a", "#3d8f94", "#f3d9b0", "#8a5aa8"]), "#40282a", .9 * p)
    kind = i % 7
    if kind in (0, 3): # a living room: sofa, standing lamp, a picture
        box((1.35, .7, .42), (-.25, .3, -1.18), mat=sil, bev=.1); box((1.35, .2, .8), (-.25, .62, -.95), mat=sil, bev=.1); cyl(.02, 1.5, (.85, .5, -.72), mat=sil, seg=8, bev=0); cyl(.24, .34, (.85, .5, .12), mat=lamp, seg=16, bev=0, r2=.15); box((.8, .04, .55), (-.25, D / 2 - .06, .45), mat=art, bev=0)
    elif kind in (1, 4): # a desk by the window, someone at work
        box((1.5, .6, .06), (.1, -.4, -.78), mat=wood, bev=.01); [box((.06, .5, .7), (.1 + s_ * .68, -.4, -1.14), mat=wood, bev=0) for s_ in (-1, 1)]; box((.52, .04, .34), (.32, -.4, -.5), mat=wall(f"tv{i}", "#bfe6ff", "#6fb4e8", 1.6), bev=0)
        sphere(.15, (-.42, .1, -.05), sil, 3); box((.42, .26, .62), (-.42, .1, -.52), mat=sil, bev=.1); box((.5, .3, .1), (-.42, .1, -.9), mat=sil, bev=.03)
    elif kind == 2: # books
        for z in (-1.0, -.45, .1, .65): box((2.2, .3, .05), (0, 1.8, z), mat=wood, bev=0); x = -1.05; 
        for z in (-1.0, -.45, .1):
            x = -1.02
            while x < 1.0:
                w_ = r.uniform(.06, .14); m = Mat("bk", r.choice(["#a8432f", "#2f6f78", "#d9b26a", "#49386e", "#c96f3a"]), 0, .8); m.emit(r.choice(["#a8432f", "#2f6f78", "#d9b26a", "#6a4a8a"]), .5); box((w_, .2, r.uniform(.28, .42)), (x, 1.68, z + .22), mat=m, bev=0); x += w_ + .02 + (r.random() < .12) * .3
        cyl(.012, .8, (0, -.2, 1.05), mat=sil, seg=6, bev=0); sphere(.17, (0, -.2, .6), lamp, 3)
    elif kind == 5: # a plant and pendant lamps, a couple standing
        for x in (-.7, .7): cyl(.012, .7, (x, .2, 1.1), mat=sil, seg=6, bev=0); cyl(.2, .16, (x, .2, .7), mat=lamp, seg=16, bev=0, r2=.07)
        for x, h in ((-.18, 1.0), (.26, .92)): cyl(.17, h, (x, -.2, -1.45 + h / 2 + .1), mat=sil, seg=12, bev=.05, r2=.13); sphere(.13, (x, -.2, -1.45 + h + .28), sil, 3)
        g = Mat("leaf", "#2c5a38", 0, .7); g.emit("#2f6a3c", .28); cyl(.17, .3, (-.95, -.9, -1.28), mat=wood, seg=14, bev=.02); [sphere(.2, (-.95 + r.uniform(-.2, .2), -.9 + r.uniform(-.1, .1), -.9 + j * .16), g, 2) for j in range(5)]
    else: # lights low, a screen on
        box((.95, .05, .56), (.15, D / 2 - .1, -.25), mat=wall(f"tv{i}", "#c6ecff", "#7fb8f0", 1.9), bev=0); box((1.3, .7, .5), (.1, -.6, -1.2), mat=sil, bev=.1)
    cu = Mat(f"cu{i}", "#caa27c", 0, .9); cu.emit(hi, .30 * p)
    if i % 3 == 0: [box((.26, .06, 2.86), (sx * 1.08, -1.78, 0), mat=cu, bev=.03) for sx in (-1, 1)]
    elif i % 5 == 1: box((2.4, .04, .75), (0, -1.8, 1.05), mat=cu, bev=0)

def floor_(k, rooms, x, w, z, idx, lit=1.0, parent=None, roof=True, bays=None):
    """One floor: a slab with a deep edge and a warm line of light under it, the curtain wall, and a room behind each window."""
    r = random.Random(idx * 7 + 3); e = empty((x + w / 2, 0, z), parent=parent); n = bays or max(1, round(w / 2.5)); b = w / n; yf = -DEP / 2
    box((w, DEP, .34), (0, 0, .17), mat=k.slab, bev=.05, parent=e); box((w, DEP - .5, .24), (0, 0, FH - .12), mat=k.slab if not roof else k.roof, bev=.03, parent=e); box((w, .30, .30), (0, yf + .33, FH - .15), mat=k.bronze, bev=.04, parent=e); box((w - .16, .05, .055), (0, yf + .34, .37), mat=k.led, bev=0, parent=e)
    if roof: # a low parapet and the deck
        for sx in (-1, 1): box((.14, DEP - .5, .16), (sx * (w / 2 - .07), 0, FH + .02), mat=k.slab, bev=.03, parent=e)
        box((w, .14, .13), (0, -DEP / 2 + .32, FH + .01), mat=k.slab, bev=.03, parent=e)
    pal = r.randrange(5)
    for i in range(n):
        cx = -w / 2 + (i + .5) * b; v = r.random(); j = (r.randrange(14) if v > .14 else 6); stand(rooms[j], (cx, yf + .42 + 2.1, FH / 2 + .1), scale=(b / 2.5 * (-1 if r.random() < .5 else 1), 1, 1), parent=e, lit=lit if not isinstance(lit, (list, tuple)) else lit[i])
        box((b - .12, .035, 2.95), (cx, yf + .36, FH / 2 + .1), mat=k.glass, bev=0, parent=e); box((b - .1, .06, .09), (cx, yf + .33, .98), mat=k.bronze, bev=.01, parent=e)
    for i in range(n + 1): box((.26, .30, 3.02), (max(-w / 2 + .08, min(w / 2 - .08, -w / 2 + i * b)), yf + .30, FH / 2 + .1), mat=k.bronze, bev=.03, parent=e)
    for sx in (-1, 1): box((.10, DEP - 1.0, 2.95), (sx * (w / 2 - .06), .1, FH / 2 + .1), mat=k.glass, bev=0, parent=e); box((.05, DEP - 1.2, 2.9), (sx * (w / 2 - .3), .2, FH / 2 + .1), mat=k.navy, bev=0, parent=e)
    return e

def bar(a, b, t, mat, parent=None, bev=.03):
    a, b = Vector(a), Vector(b); d = b - a; o = box((t[0], t[1], d.length), mat=mat, bev=bev, parent=parent); o.location = (a + b) / 2; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "X"); return o
def braces(k, x, w, z, parent=None, folded=0):
    """The steel supports: stout painted posts, a deck beam and big crossed struts, plated and bolted where they meet."""
    e = empty((x, 0, z), parent=parent); n = max(1, round(w / 2.6)); b = w / n; h = FH
    for y in (-DEP / 2 + .25, DEP / 2 - .9):
        fr = y < 0; box((w, .46, .42), (w / 2, y, h - .21), mat=k.orange, bev=.05, parent=e); box((w, .46, .34), (w / 2, y, .17), mat=k.orange, bev=.05, parent=e)
        for i in range(n + 1): px = min(w - .19, max(.19, i * b)); box((.38, .42, h), (px, y, h / 2), mat=k.orange, bev=.05, parent=e)
        for i in range(n):
            a0, a1 = i * b + .2, (i + 1) * b - .2; bar((a0, y - .02, .34), (a1, y - .02, h - .42), (.30, .22), k.orange, e); bar((a1, y + .14, .34), (a0, y + .14, h - .42), (.30, .22), k.orange, e)
            if fr: cyl(.36, .10, ((a0 + a1) / 2, y - .17, h / 2 - .04), (math.pi / 2, 0, 0), k.white, 24, .02, parent=e); cyl(.13, .16, ((a0 + a1) / 2, y - .2, h / 2 - .04), (math.pi / 2, 0, 0), k.steel, 12, .02, parent=e)
        if fr:
            for i in range(n + 1): px = min(w - .3, max(.3, i * b)); [box((.52, .08, .5), (px, y - .24, zz), mat=k.orange, bev=.03, parent=e) for zz in (.36, h - .42)]
    box((w, DEP - .6, .12), (w / 2, 0, h - .03), mat=k.steel, bev=.02, parent=e); return e
def folded(k, side, w, h0, parent):
    """The same supports folded flat against a narrow floor's side."""
    s = side; x0 = s * w / 2
    for i in range(3): bar((x0 + s * (.18 + i * .36), -DEP / 2 + .3 - i * .05, .10), (x0 + s * (.18 + ((i + 1) % 3) * .36), -DEP / 2 + .3 - i * .05, FH - .1), (.26, .24), k.orange, parent)
    for z in (.2, FH - .2): box((1.35, .5, .36), (x0 + s * .62, -DEP / 2 + .3, z), mat=k.orange, bev=.05, parent=parent)
    for z in (.2, FH / 2, FH - .2): cyl(.17, .2, (x0 + s * .62, -DEP / 2 + .0, z), (math.pi / 2, 0, 0), k.white, 16, .02, parent=parent)

# ---------------------------------------------------------------- the crane
def lattice(k, a, b, s, step, mat, parent=None, t=.16):
    """A square lattice boom from a to b."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; e = empty(a, parent=parent); e.rotation_mode = "QUATERNION"; e.rotation_quaternion = d.to_track_quat("Z", "Y"); h = s / 2; n = max(1, round(L / step)); q = L / n
    for sx in (-1, 1):
        for sy in (-1, 1): box((t, t, L), (sx * h, sy * h, L / 2), mat=mat, bev=.02, parent=e)
    for i in range(n):
        z0, z1 = i * q, (i + 1) * q; f = 1 if i % 2 else -1
        for sy in (-1, 1): bar((-h * f, sy * h, z0), (h * f, sy * h, z1), (t * .62, t * .62), mat, e, 0)
        for sx in (-1, 1): bar((sx * h, -h * f, z0), (sx * h, h * f, z1), (t * .62, t * .62), mat, e, 0); bar((sx * h, -h, z0), (sx * h, h, z0), (t * .5, t * .5), mat, e, 0)
        for sy in (-1, 1): bar((-h, sy * h, z0), (h, sy * h, z0), (t * .5, t * .5), mat, e, 0)
    return e
def heart(k, loc, on=True, s=.55):
    v = []; f = []; n = 40
    for y in (-.12, .12):
        for i in range(n): t = math.tau * i / n; v.append((s * .062 * 16 * math.sin(t) ** 3 * .95, y, s * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))))
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]; m = glowmat("heart", "#ff2038", 1.5) if on else Mat("heartoff", "#3a2430", .2, .4); o = mesh(v, f, "heart", m); o.location = loc; bevel(o, .03); return o
def warning(k, x, y, z, lit):
    """The three lives as the crane's own warning lamps: a steel box bolted between the jib's chords, three hooded lenses in it, each red or dead."""
    pl = Mat("lampbox", "#2b303c", .7, .42); on = Mat("lens", "#8a0604", 0, .22, Coat_Weight=.5).emit("#ff0a04", .72); hot = glowmat("lenscore", "#ff2a14", 1.15); off = Mat("lensoff", "#2a1216", .1, .22, Coat_Weight=1); W3 = 6.3; X90 = (math.pi / 2, 0, 0)
    box((W3, .50, 1.78), (x, y, z), mat=pl, bev=.08); [box((W3 + .24, .62, .15), (x, y - .02, z + s * .92), mat=k.crane, bev=.03) for s in (-1, 1)]; [box((.17, .62, 1.9), (x + s * (W3 / 2 + .04), y - .02, z), mat=k.crane, bev=.03) for s in (-1, 1)]
    for s in (-1, 1):
        for t in (-1, 1): cyl(.075, .10, (x + s * (W3 / 2 + .04), y - .36, z + t * .92), X90, k.steel, 10, .01)
    for i in range(3):
        cx = x + (i - 1) * 2.02; a = i < lit; cyl(.86, .22, (cx, y - .32, z), X90, k.steel, 48, .04); cyl(.74, .10, (cx, y - .42, z), X90, k.dark, 48, .01); sphere(1, (cx, y - .42, z), on if a else off, 4, None, (.66, .34, .66))
        if a: sphere(1, (cx, y - .62, z), hot, 3, None, (.22, .13, .22))
        for q in (.42, .20): lathe([(q * 1.45 - .012, -.018), (q * 1.45 + .012, -.018), (q * 1.45 + .012, .018), (q * 1.45 - .012, .018)], 40, (cx, y - .42 - .34 * math.sqrt(max(0, 1 - (q * 1.45 / .66) ** 2)), z), X90, on if a else off)
        n = 14; v = [(cx + R * math.cos(math.pi * j / n), y - d, z + .02 + R * math.sin(math.pi * j / n)) for R in (.80, .90) for d in (.36, .98) for j in range(n + 1)]; m1 = n + 1; f = [(b * m1 + j, b * m1 + j + 1, c * m1 + j + 1, c * m1 + j) for b, c in ((0, 1), (2, 3), (1, 3), (0, 2)) for j in range(n)]; mesh(v, f, "hood", pl)   # the hood
        if a: L = bpy.data.lights.new("lw", "POINT"); L.energy = 22; L.color = (1, .10, .06); L.shadow_soft_size = .4; o = bpy.data.objects.new("lw", L); bpy.context.collection.objects.link(o); o.location = (cx, y - 1.9, z)
def windsock(k, loc, dirn, blow=1.0):
    x, y, z = loc; bar((x, y, z), (x, y, z + 3.0), (.12, .12), k.steel); n = 5; ax = [Vector((x + dirn * (.1 + i * .82 * blow), y, z + 2.75 - (i / n) ** 1.6 * (1.6 * (1.15 - blow)) + .10 * math.sin(i * 1.7))) for i in range(n + 1)]; cols = [Mat("sock0", "#ff5a1f", 0, .6).emit("#ff4a10", .35), Mat("sock1", "#f6f2ea", 0, .6).emit("#ffffff", .16)]
    for i in range(n):
        a, b = ax[i], ax[i + 1]; r0, r1 = .60 - i * .07, .60 - (i + 1) * .07; d = b - a; o = lathe([(r0, 0), (r1, d.length)], 24, mat=cols[i % 2]); o.location = a; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
def crane(k, zj, tx, lamp=True, reach=(-46, 46), hearts=3, gust=1, mast=26.5, yj=0.0, hook=None, sock=7.4, heart_x=13.7, prev=None, small=1.0, blow=.95):
    """The jib right across the sky, its trolley, the work light over the drop, the hearts, the windsock and the next two floors."""
    for a, b, s in ((reach[0], reach[1], 1.7),): lattice(k, (a, yj, zj), (b, yj, zj), s, 1.9, k.crane, t=.2)
    if mast is not None: lattice(k, (mast, yj + 9, 0), (mast, yj + 9, zj + 7), 2.4, 2.6, k.crane, t=.26); box((3.4, 8, 1.0), (mast, yj + 5, zj + 1.6), mat=k.crane, bev=.08); box((2.4, 2.2, 2.5), (mast - .2, yj + 1.6, zj - 2.0), mat=k.crane, bev=.15); box((2.0, .1, 1.3), (mast - .2, yj + .46, zj - 1.8), mat=k.glass, bev=.05)
    box((3.0, 2.3, .55), (tx, yj, zj - 1.25), mat=k.steel, bev=.08); box((2.4, 1.6, .5), (tx, yj, zj - 1.7), mat=k.dark, bev=.08); [cyl(.28, .3, (tx + sx * 1.1, yj - 1.15, zj - 1.0), (math.pi / 2, 0, 0), k.dark, 20, .04) for sx in (-1, 1)]
    if lamp: cyl(.62, .30, (tx, yj - .3, zj - 2.05), mat=k.lampw, seg=28, bev=.05)
    else: cyl(.62, .30, (tx, yj - .3, zj - 2.05), mat=Mat("lampoff", "#2a2c33", .3, .4), seg=28, bev=.05)
    for i in range(hearts if hearts is not None else 0): pass
    if FIX: warning(k, heart_x + .7, yj - 1.12, zj, hearts or 0)
    for i in range(0 if FIX else 3): heart(k, (heart_x + i * 1.75, yj - .6, zj + 2.1), i < (hearts or 0), .62); box((.1, .1, .9), (heart_x + i * 1.75, yj - .5, zj + 1.2), mat=k.steel, bev=0)
    windsock(k, (sock, yj, zj + .8), gust, blow); sphere(.24, (reach[1] - 1, yj, zj + 1.3), k.red, 3)
def slings(k, x, w, z, tx, zt, swing=0):
    """Trolley to spreader beam to the floor's four corners."""
    zb = z + FH + 4.2; [bar((tx + s * .35, 0, zt), (x + w / 2 + s * .35 + swing, 0, zb + .5), (.13, .13), k.cable) for s in (-1, 1)]; box((1.5, .7, .8), (x + w / 2 + swing, 0, zb + .3), mat=k.crane, bev=.12); L = min(w * .62, 11); box((L, .42, .42), (x + w / 2, 0, zb - .5), mat=k.crane, bev=.06)
    for s in (-1, 1):
        for y in (-DEP / 2 + 1, DEP / 2 - 1): bar((x + w / 2 + s * (L / 2 - .2), 0, zb - .6), (x + w / 2 + s * (w / 2 - .5), y, z + FH), (.10, .10), k.cable)

# ---------------------------------------------------------------- the street
def neighbour(k, rooms, x, w, d, y, floors, style, seed):
    """A finished building next door: brick or stone, sash windows, a shop at its foot."""
    r = random.Random(seed); cols = {"brick": ("#7a3d30", "#5d2c26"), "stone": ("#8d8173", "#6c6258"), "slate": ("#4a5470", "#363e57"), "plum": ("#5a3d63", "#432c4d")}[style]; m = Mat(style + str(seed), cols[0], 0, .85)
    br = m.node("TexBrick", {"Vector": m.coord("Object"), "Scale": 2.2, "Color1": hx(cols[0]), "Color2": hx(cols[1]), "Mortar": hx("#2c2226"), "Mortar Size": .012}); m.set("Base Color", br.outputs[0]) if style == "brick" else None
    h = 5.0 + floors * 3.4; box((w, d, h), (x, y + d / 2, h / 2), mat=m, bev=.06); trim = Mat("trim" + str(seed), "#cbbfae", 0, .7); box((w + .5, d + .4, .5), (x, y + d / 2, h), mat=trim, bev=.1); box((w + .3, d + .2, .3), (x, y + d / 2, 5.0), mat=trim, bev=.08)
    n = max(2, int(w / 2.7)); b = w / n; ww = [glowmat(f"nw{seed}{j}", c, s) for j, (c, s) in enumerate((("#ffb765", 1.7), ("#ffd49a", 1.4), ("#33415f", .5), ("#26304a", .4), ("#ff9d5c", 1.3), ("#2b3550", .4)))]
    for f in range(floors):
        for i in range(n):
            cx, z = x - w / 2 + (i + .5) * b, 5.0 + f * 3.4 + 1.9; box((1.36, .12, 2.06), (cx, y - .02, z), mat=trim, bev=.02); box((1.12, .10, 1.82), (cx, y - .07, z), mat=ww[r.randrange(6)], bev=0); box((1.12, .06, .07), (cx, y - .13, z + .1), mat=k.dark, bev=0); box((.06, .06, 1.82), (cx, y - .13, z), mat=k.dark, bev=0); box((1.6, .36, .14), (cx, y - .12, z - 1.1), mat=trim, bev=.03)
    aw = [("#c4412f", "#f2e6d2"), ("#1f7a78", "#f2e6d2"), ("#d99a2b", "#40241c")][seed % 3]; s1 = Mat("aw" + str(seed), aw[0], 0, .7).emit(aw[0], .12); shop = glowmat("shop" + str(seed), "#ffcf8c", 2.6); box((w - .8, .14, 2.8), (x, y - .03, 2.0), mat=shop, bev=0)
    for i in range(n + 1): box((.22, .3, 3.4), (x - w / 2 + .4 + i * (w - .8) / n, y - .08, 1.8), mat=k.dark, bev=.02)
    o = box((w - .4, 1.5, .10), (x, y - .85, 3.65), (.42, 0, 0), mat=s1, bev=.02); box((w - .4, .1, .5), (x, y - 1.55, 3.12), mat=s1, bev=.02); box((w - .8, .2, .7), (x, y - .05, .35), mat=k.dark, bev=.02); r.random(); del o
    for i in range(2): g = Mat("gd", "#2a2430", 0, .7); xx = x - w / 4 + i * w / 2; cyl(.17, 1.0, (xx, y - .35, 1.2), mat=g, seg=10, bev=.04); sphere(.15, (xx, y - .35, 1.85), g, 3)
def lamp(k, x, y):
    cyl(.10, 6.2, (x, y, 3.1), mat=k.dark, seg=14, bev=.01, r2=.07); cyl(.24, .6, (x, y, .3), mat=k.dark, seg=16, bev=.03); tube([(x, y, 6.0), (x, y - .3, 6.5), (x, y - 1.0, 6.6)], .06, k.dark); lathe([(.10, .28), (.36, .02), (.36, 0)], 20, (x, y - 1.05, 6.42), mat=k.dark); sphere(.22, (x, y - 1.05, 6.36), glowmat("bulb", "#ffd9a0", 30), 3)
    d = bpy.data.lights.new("lamp", "POINT"); d.energy = 900; d.color = hx("#ffb868")[:3]; d.shadow_soft_size = .3; o = bpy.data.objects.new("lamp", d); bpy.context.collection.objects.link(o); o.location = (x, y - 1.05, 5.8)
def street(k, rooms, wide=34, broken=False, base=(-10, 20)):
    fy = -DEP / 2; pv = Mat("pave", "#8b8a90", 0, .55); t = pv.node("TexBrick", {"Vector": pv.coord("Object"), "Scale": .9, "Color1": hx("#8f8c90"), "Color2": hx("#76747c"), "Mortar": hx("#45434c"), "Mortar Size": .012, "Brick Width": 1.0, "Row Height": 1.0}); pv.set("Base Color", t.outputs[0])
    rd = Mat("road", "#23252e", 0, .3); n = rd.noise(.35, 5); rd.set("Roughness", rd.ramp(n, [(.42, .10), (.62, .48)])); rd.set("Base Color", rd.ramp(rd.noise(18, 3), [(.3, "#1a1c24"), (.7, "#2c2f3a")])); rd.bump(rd.noise(30, 3), .25, .02)
    box((wide * 6, 18, .24), (0, fy + 3.0, -.12), mat=pv, bev=0); box((wide * 6, .35, .32), (0, fy - 6.1, -.12), mat=Mat("kerb", "#b6b2ac", 0, .6), bev=.04); box((wide * 6, 15, .1), (0, fy - 13.7, -.30), mat=rd, bev=0); box((wide * 6, .35, .32), (0, fy - 21.2, -.12), mat=Mat("kerb2", "#b6b2ac", 0, .6), bev=.04); box((wide * 6, 30, .24), (0, fy - 36.5, -.12), mat=pv, bev=0)
    pt = Mat("paint", "#e9e4d6", 0, .5).emit("#e9e4d6", .06); [box((3.0, .22, .02), (i * 6.4 - wide * 3, fy - 13.6, -.235), mat=pt, bev=0) for i in range(int(wide * 6 / 6.4))]; [box((.62, 6.0, .02), (-15.2 + i * 1.25, fy - 10.0, -.235), mat=pt, bev=0) for i in range(5)]; box((wide * 6, .14, .02), (0, fy - 6.75, -.235), mat=Mat("yl", "#f0b429", 0, .5).emit("#f0b429", .1), bev=0)
    # The site fence: painted hoarding with a mesh top, a gate in front of the lobby.
    ho = [Mat("ho", "#1f5f8a", 0, .5).emit("#1f5f8a", .05), Mat("ho2", "#f0a52a", 0, .5).emit("#f0a52a", .07)]; y = fy - 3.4; r = random.Random(3)
    for i in range(-12, 13):
        x = i * 2.5
        if abs(x) < 3 or abs(x) > wide * 1.2: continue
        if broken and 7 < x < 16: box((2.4, .08, 2.0), (x + r.uniform(-.5, .5), y - 1.2 - r.random(), .25), (1.3 + r.random() * .3, r.uniform(-.2, .2), r.uniform(-.5, .5)), mat=ho[i % 2 == 0], bev=.02); continue
        box((2.42, .10, 2.0), (x, y, 1.06), mat=ho[i % 5 == 0], bev=.02); box((2.5, .14, .12), (x, y, 2.10), mat=k.steel, bev=.02); box((.12, .16, 2.3), (x - 1.25, y, 1.15), mat=k.steel, bev=.02)
        if i % 4 == 1: sphere(.17, (x - 1.25, y - .05, 2.42), glowmat("site", "#ff9a2a", 14), 3)
    for x in (-17.0, -7.4, 7.4, 17.0, -30, 30, -43, 43, -56, 56): lamp(k, x, fy - 5.2) if abs(x) < wide * 1.7 else None
    for x in (-13.0, 12.6): # street trees
        g = Mat("tree", "#2f5a3c", 0, .8); g.emit("#2f6a40", .05); cyl(.16, 3.0, (x, fy - 4.9, 1.5), mat=Mat("bark", "#3a2a22", 0, .9), seg=10, bev=.02); rr = random.Random(int(x * 10)); [sphere(rr.uniform(.6, .95), (x + rr.uniform(-.9, .9), fy - 4.9 + rr.uniform(-.7, .7), 3.6 + rr.uniform(-.5, 1.1)), g, 3) for _ in range(12)]
    # A taxi and a car waiting at the kerb, a site lorry.
    for x, col, lit in ((-9.5, "#f2b21d", 1), (-26 if broken else 15.5, "#a02c3c", 0)):
        c = Mat("car" + col, col, .2, .22, Coat_Weight=1); e = empty((x, fy - 8.6, -.2)); box((4.4, 1.8, .7), (0, 0, .75), mat=c, bev=.22, parent=e, seg=4); box((2.5, 1.6, .65), (-.1, 0, 1.38), mat=c, bev=.2, parent=e, taper=(.78, .85), seg=4); box((2.2, 1.62, .42), (-.1, 0, 1.38), mat=Mat("cw", "#0f1722", .2, .08), bev=.12, parent=e, taper=(.84, .9)); [cyl(.36, .24, (sx * 1.35, -.84, .38), (math.pi / 2, 0, 0), k.dark, 24, .05, parent=e) for sx in (-1, 1)]; box((.08, .4, .16), (2.2, -.55, .85), mat=k.lampw, bev=.02, parent=e); box((.08, .4, .16), (-2.2, -.55, .85), mat=k.red, bev=.02, parent=e)
        if lit: box((.7, .3, .2), (-.1, 0, 1.8), mat=k.led, bev=.05, parent=e)
def lobby(k, rooms, x, w):
    """The ground floor: a tall lit lobby behind glass, a canopy over its doors."""
    yf = -DEP / 2; box((w, DEP, .3), (x + w / 2, 0, .15), mat=k.slab, bev=.05); wl = glowmat("lobby", "#ffc37a", 1.5); box((w - .4, .1, 3.0), (x + w / 2, yf + 5, 1.8), mat=wl, bev=0); box((w - .4, 4.6, .06), (x + w / 2, yf + 2.7, .33), mat=glowmat("lf", "#b0713c", .8), bev=0)
    n = 8; b = w / n
    for i in range(n + 1): box((.34, .5, 3.3), (min(x + w - .17, max(x + .17, x + i * b)), yf + .3, 1.75), mat=k.slab, bev=.05)
    for i in range(n): box((b - .3, .04, 3.0), (x + (i + .5) * b, yf + .4, 1.8), mat=k.glass, bev=0)
    for i in range(1, n, 2): cyl(.05, .8, (x + (i + .5) * b, yf + 2.4, 3.0), mat=k.dark, seg=8, bev=0); sphere(.26, (x + (i + .5) * b, yf + 2.4, 2.5), k.led, 3)
    box((w, DEP - .5, .3), (x + w / 2, 0, FH - .15), mat=k.roof, bev=.03); box((5.0, 2.4, .22), (x + w / 2, yf - .9, 3.0), mat=k.bronze, bev=.05); box((4.6, .06, .08), (x + w / 2, yf - 2.0, 2.86), mat=k.led, bev=0)
    for sx in (-1, 1): g = Mat("sil", "#241c22", 0, .7); cyl(.18, 1.1, (x + w / 2 + sx * 4.1, yf + 2.2, .9), mat=g, seg=12, bev=.05); sphere(.16, (x + w / 2 + sx * 4.1, yf + 2.2, 1.65), g, 3)

# ---------------------------------------------------------------- frames
def tower(k, rooms, S, lit=None, top_roof=True):
    B = S["blocks"]; st = {int(S["steel"][i]): (S["steel"][i + 1], S["steel"][i + 2]) for i in range(0, len(S["steel"]), 3)}; lobby(k, rooms, X(B[0][0]), B[0][1] / 10); fl = {}
    for i, (x, w) in enumerate(B[1:], 1): fl[i] = floor_(k, rooms, X(x), w / 10, i * FH, i, lit(i) if lit else 1.0)
    for i, (x, w) in st.items(): braces(k, X(x), w / 10, i * FH)
    return fl
def lights(kz, tx, on=True, spot=None):
    world_gradient("#0a1030", "#5a3a72", "#2a1b3e", .55); sun((.55, .35, .75), .55, "#9fb6ff", 3); sun((-.5, -.8, .25), .35, "#ff9fb0", 8)
    if on: d = bpy.data.lights.new("work", "SPOT"); d.energy = 60000; d.color = hx("#fff0d2")[:3]; d.spot_size = math.radians(62); d.spot_blend = .8; d.shadow_soft_size = .6; o = bpy.data.objects.new("work", d); bpy.context.collection.objects.link(o); o.location = (tx, -6, kz - 2.6); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, -.16, 1)).to_track_quat("Z", "Y")
    d = bpy.data.lights.new("fill", "SUN"); d.energy = .8; d.color = hx("#ffd0ac")[:3]; d.angle = .5; o = bpy.data.objects.new("fill", d); bpy.context.collection.objects.link(o); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((.1, -1, .35)).normalized().to_track_quat("Z", "Y")
def view(z_top, scale, x0=0.0, dist=150.0, horizon=250):
    """The game's view: `scale` px a metre on the tower's front, z_top at the top of the play area; the eye level with screen y = horizon, looking dead level so nothing leans."""
    w = 390 / scale; ez = z_top - horizon / scale; d = dist * 10 / scale; y0 = -DEP / 2; o = camera((x0, y0 - d, ez), (x0, 0, ez), fov=2 * math.degrees(math.atan(792 / 2 / scale / d)), up="Y")
    o.rotation_mode = "XYZ"; o.rotation_euler = (math.pi / 2, 0, 0); o.data.sensor_fit = "VERTICAL"; o.data.sensor_height = 36; o.data.shift_y = -(792 / 2 - horizon) / 792; o.data.clip_start = 1; return o
def previews(k, rooms, zj, roofw, nxt, xs=(-15.0, -8.0), s=.31):
    for i, (kind, w) in enumerate(nxt):
        e = empty((xs[i], -1.5, zj - 6.6)); e.scale = (s,) * 3; floor_(k, rooms, -w / 2, w, 0, 90 + i, parent=e)
        if kind in (1, 2): folded(k, -1 if kind == 1 else 1, w, 0, e)
        for sx in (-1, 1): bar((xs[i] + sx * w * s * .40, -1.5, zj - .9), (xs[i] + sx * w * s * .40, -1.5, zj - 6.6 + FH * s), (.07, .07), k.cable)

def city():
    """The far city, 260 m wide: dark towers with their own windows, their crowns and aerials. Rendered once, laid behind every frame."""
    reset(SAMPLES, "Khronos PBR Neutral", "None"); r = random.Random(11); world_gradient("#0a1030", "#6a4076", "#2a1b3e", .9); sun((-.75, -.5, .35), 2.2, "#ff9f9a", 4); sun((.8, -.4, .5), .9, "#6f8cff", 4)
    def bmat(i, base, hz):
        m = Mat(f"b{i}", base, .1, .5); u = m.node("SeparateXYZ", {0: m.coord("Object")}); gx = m.math("DIVIDE", m.math("ADD", u.outputs[0], u.outputs[1]), 1.5 + r.random() * .5); gz = m.math("DIVIDE", u.outputs[2], 2.7 + r.random() * .6); fx = m.math("FRACT", gx); fz = m.math("FRACT", gz)
        win = m.math("MULTIPLY", m.math("MULTIPLY", m.math("GREATER_THAN", fx, .26), m.math("LESS_THAN", fx, .78)), m.math("MULTIPLY", m.math("GREATER_THAN", fz, .28), m.math("LESS_THAN", fz, .74))); cv = m.node("CombineXYZ", {0: m.math("FLOOR", gx), 1: m.math("FLOOR", gz), 2: float(i)}); wn = m.node("TexWhiteNoise", {"Vector": cv.outputs[0]}); on = m.math("GREATER_THAN", wn.outputs[0], .86 + r.random() * .08)
        c = m.ramp(wn.outputs[0], [(.86, "#ff9a4d"), (.93, "#ffc47a"), (.97, "#ffe6bd"), (.985, "#9fd0ff")]); m.set("Emission Color", c); m.set("Emission Strength", m.math("MULTIPLY", m.math("MULTIPLY", win, on), 1.25 * hz)); return m
    for li, (y, n, h0, h1, base, hz) in [q for q in enumerate(((60, 26, 34, 92, "#1c1838", .95), (110, 34, 60, 150, "#2a2150", .6), (190, 44, 80, 215, "#3d2c66", .35))) if q[0] == LAYER]:
        for i in range(n):
            w = r.uniform(12, 26) * (1 + li * .25); d = r.uniform(12, 22); x = (i + .5) / n * 420 * (1 + li * .4) - 210 * (1 + li * .4) + r.uniform(-4, 4); h = r.uniform(h0, h1) * (1 if r.random() > .14 else 1.3); m = bmat(li * 100 + i, base, hz); st = r.randrange(5); a = r.choice([-1, 1]) * r.uniform(.45, .95)
            box((w, d, h), (x, y + d / 2, h / 2), (0, 0, a), mat=m, bev=0)
            if st < 3: q = r.uniform(.5, .78); hh = h * r.uniform(.12, .28); box((w * q, d * q, hh), (x, y + d / 2, h + hh / 2), (0, 0, a), mat=m, bev=0); h += hh
            if st == 1: hh = h * .1; box((w * .36, d * .36, hh), (x, y + d / 2, h + hh / 2), (0, 0, a), mat=m, bev=0); h += hh
            if st in (1, 3): cyl(.35 + li * .1, 16 + r.random() * 12, (x, y + d / 2, h + 8), mat=Mat("aer", "#2a2348", .3, .5), seg=8, bev=0); sphere(.8, (x, y + d / 2, h + 15), glowmat("av", "#ff4a4a", 7), 2) if r.random() < .6 else None
            if st == 4: box((w + .6, d + .6, 1.6), (x, y + d / 2, h - 3), (0, 0, a), mat=glowmat("crown", r.choice(["#ff9d5c", "#7fd6ff", "#ff7ab0"]), 1.4 * hz), bev=0)
    c = camera((0, -420, 70), (0, 0, 70), ortho=260); c.rotation_mode = "XYZ"; c.rotation_euler = (math.pi / 2, 0, 0); c.location.z = 120
    render(f"skyline/city{LAYER}.webp", int(1300 * SCALE), int(1200 * SCALE)); 

def frame():
    SMALL = NAME.endswith("-375"); F = NAME.removesuffix("-375").removeprefix("fix-"); F, _, LIVES = F.partition("@");   # a second framing for the shorter phone
    S = dict(RUNS[{"win-1": "win", "win-2": "win", "win-3": "win", "loss-1": "loss", "loss-2": "loss", "loss-3": "loss"}.get(F, F)])
    if LIVES: S["lives"] = int(LIVES)
    s = reset(SAMPLES, "Khronos PBR Neutral", "None"); k = mats(); hide = bpy.data.collections.new("stock"); rooms = [collect(f"room{i}", lambda i=i: room(i, k)) for i in range(14)]; del hide
    n = len(S["blocks"]) - 1; roof = (n + 1) * FH; sc = 10.0; zt = roof + 41.0; x0 = 0; hz = 250; lamp_on = F not in ("loss-3",); lit = None
    if F == "start": zt = roof + 67.0
    if F in ("win-2", "win-3"): sc = 4.05; zt = 183; hz = 300; x0 = 0; edge = 25 if F == "win-2" else 99; lit = lambda i: 1.15 if i < edge else .9 if i == edge else .05
    if F == "loss-2": zt = roof + 22
    if F == "loss-3": sc = 6.6; zt = 111; hz = 260
    if SMALL: sc, zt, hz = {"start": (10.0, roof + 52, 250), "win-2": (3.4, 177, 300), "win-3": (3.4, 177, 300), "loss-3": (5.4, 110, 260)}[F]
    zj = zt - 8.4 if sc == 10 else roof + 20 if F != "win-3" else roof + 20
    fl = tower(k, rooms, S, lit)
    if zt - 792 / sc < 22: # the street is in the picture
        street(k, rooms, 34 if sc == 10 else 60, broken=F == "loss-3", base=S["blocks"][0]); L = [(-17.6, 13.5, 14, 5.0, 4, "brick", 1), (17.9, 13.5, 14, 6.0, 5, "stone", 2)]
        if sc < 10: L = [(-19.0, 13.5, 14, 5, 5, "brick", 1), (19.0, 13.5, 14, 6, 6, "stone", 2), (-33.5, 14.5, 14, 6, 8, "slate", 3), (34, 14.5, 14, 6, 7, "plum", 4), (-48.5, 14.5, 14, 7, 6, "stone", 5), (49, 14.5, 14, 7, 9, "brick", 6)]
        for a in L: neighbour(k, rooms, *a[:2], a[2], a[3], a[4], a[5], a[6])
    tx = X(S["x"] + S["w"] / 2) if F in ("start", "mid") else 0; pw = [(q, {0: S["w"], 1: S["roof"] * .75, 2: S["roof"] * .75, 3: S["roof"]}[q] / 10) for q in S["next"][1:]]
    if F in ("start", "mid"):
        x, w = X(S["x"]), S["w"] / 10; z = roof + (15.0 if F == "start" else 9.5); e = floor_(k, rooms, x, w, z, 60)
        if S["kind"] in (1, 2): folded(k, -1 if S["kind"] == 1 else 1, w, 0, e)
        slings(k, x, w, z, tx, zj - 1.9); crane(k, zj, tx, hearts=S["lives"], gust=S["gust"] or 1, blow=.95 if S["gust"] else .22); previews(k, rooms, zj, 0, pw)
    if F == "trim":
        x, w = S["cut"]["x"], S["cut"]["w"]; tx = X(x + w / 2); on = S["on"]; crane(k, zj, tx, hearts=S["lives"], gust=S["gust"] or 1); previews(k, rooms, zj, 0, pw); b = S["blocks"][-1]; right = x + w > on[0] + on[1]; cw = (x + w - on[0] - on[1]) if right else on[0] - x
        e = floor_(k, rooms, 0, cw / 10, 0, 71, bays=max(1, round(cw / 25))); e.location = (X(b[0] + b[1]) + cw / 20 + 1.9 if right else X(b[0]) - cw / 20 - 1.9, -1.5, roof - FH - 3.4); e.rotation_euler = (0, .52 if right else -.52, .12)
        zb = zj - 12; [bar((tx + s_ * .35, 0, zj - 1.9), (tx + s_ * .35, 0, zb + .5), (.13, .13), k.cable) for s_ in (-1, 1)]; box((1.5, .7, .8), (tx, 0, zb + .3), mat=k.crane, bev=.12); box((9, .42, .42), (tx, 0, zb - .5), mat=k.crane, bev=.06)
    if F == "win-1": # the crane sets the crown down on the fortieth floor
        cx = X(S["blocks"][-1][0] + S["blocks"][-1][1] / 2); tx = cx; crane(k, zj, cx, hearts=3, gust=1); zb = roof + 19.4; [bar((cx + s_ * .35, 0, zj - 1.9), (cx + s_ * .35, 0, zb + .6), (.13, .13), k.cable) for s_ in (-1, 1)]; box((1.5, .7, .8), (cx, 0, zb + .3), mat=k.crane, bev=.12); box((5.2, .42, .42), (cx, 0, zb - .5), mat=k.crane, bev=.06); [bar((cx + s_ * 2.4, 0, zb - .6), (cx + s_ * 3.4, -1.5, roof + 2.7), (.10, .10), k.cable) for s_ in (-1, 1)]; spire(k, cx, roof + 1.1, False)
    if F in ("win-2", "win-3"):
        spire(k, X(S["blocks"][-1][0] + S["blocks"][-1][1] / 2), roof, F == "win-3"); m = 29; lattice(k, (m, 12, 0), (m, 12, roof - 14), 2.8, 3.2, k.crane, t=.34); lattice(k, (m - 11, 12, roof - 16), (m + 40, 12, roof - 16), 2.2, 3.0, k.crane, t=.30); box((3.4, 3, 3.6), (m, 11, roof - 19), mat=k.crane, bev=.2); bar((m, 12, roof - 7), (m + 34, 12, roof - 15), (.2, .2), k.cable); bar((m, 12, roof - 14), (m, 12, roof - 7), (.6, .6), k.crane)
    if F.startswith("loss"):
        lw = S["lost"]["w"] / 10; lx = X(S["lost"]["x"]); tb = S["blocks"][-1]; edge = X(tb[0] + tb[1]); tx = lx + lw / 2
        if sc == 10: crane(k, zj, tx, lamp=F == "loss-1", hearts=0, gust=S["gust"] or -1); previews(k, rooms, zj, 0, pw) if F == "loss-1" else None
        if F == "loss-1":
            e = floor_(k, rooms, 0, lw, 0, 60); folded(k, -1, lw, 0, e); e.location = (edge + lw / 2 + .9, -1.2, roof - 4.6); e.rotation_euler = (0, .36, .06); zb = zj - 19; [bar((tx + s_ * .35, 0, zj - 1.9), (tx + 1.6 + s_ * .35, 0, zb), (.13, .13), k.cable) for s_ in (-1, 1)]; box((1.5, .7, .8), (tx + 1.7, 0, zb - .2), (0, -.2, 0), mat=k.crane, bev=.12); box((6, .42, .42), (tx + 1.9, 0, zb - 1.0), (0, -.24, 0), mat=k.crane, bev=.06); [bar((tx + 1.9 + s_ * 2.8, 0, zb - 1.1 + s_ * .68), (tx + 2.4 + s_ * 3.2, -.5, zb - 5.2 + s_ * .4), (.10, .10), k.cable) for s_ in (-1, 1)]
        if F == "loss-2": # against the tower's side, breaking in three
            y = -3.2; ze = roof - 27
            for j, (dx, dz, w, rot, yaw) in enumerate(((1.8, 0, lw * .42, .62, .2), (6.6, -4.6, lw * .34, 1.25, -.3), (6.4, -13.2, lw * .30, -.55, .5))): e = floor_(k, rooms, 0, w, 0, 60 + j, bays=1 + (j == 0), lit=[1.0, .5, .12][j]); e.location = (edge + dx, y - j * .8, ze + dz); e.rotation_euler = (.15 * j, rot, yaw); folded(k, -1, w, 0, e) if j == 0 else None
            pane = Mat("pane", "#9fd4e6", 0, .05, Alpha=.45); [box((1.7, .07, 2.1), (edge + dx, y - 3, ze + dz), rot, mat=k.bronze, bev=.02) for dx, dz, rot in ((8.6, 1.6, (.4, .5, .2)), (9.6, -8.6, (1.0, -.4, .6)))]; del pane; bar((edge + 7.8, y - 2, ze + 3.4), (edge + 10.2, y - 2, ze + 6.0), (.34, .3), k.orange)
            zb = zj - 26
        if F == "loss-3":
            m = 24; zk = roof + 11; lattice(k, (m, 10, 0), (m, 10, zk + 5), 2.4, 2.8, k.crane, t=.28); lattice(k, (-50, 0, zk), (50, 0, zk), 1.8, 2.2, k.crane, t=.24); box((3.2, 11, .9), (m, 5, zk + 1.4), mat=k.crane, bev=.08); box((2.6, 2.2, 2.6), (m - .2, 1.4, zk - 2.2), mat=k.crane, bev=.15); box((3, 2.3, .6), (tx, 0, zk - 1.3), mat=k.steel, bev=.08); cyl(.7, .34, (tx, -.3, zk - 1.9), mat=Mat("lampoff", "#24262c", .3, .4), seg=28, bev=.05); [bar((tx + s_ * .35, 0, zk - 1.5), (tx + 1.2 + s_ * .35, 0, zk - 13), (.16, .16), k.cable) for s_ in (-1, 1)]; box((5.5, .5, .5), (tx + 1.3, 0, zk - 13.6), (0, -.3, 0), mat=k.crane, bev=.06)
            for j, (x, y, z, w, rot) in enumerate(((11.6, -10.8, .7, 3.6, (.10, .30, .5)), (15.8, -9.6, 1.0, 3.0, (.3, -.62, -.4)), (8.2, -12.6, .2, 2.4, (-.1, .12, 1.0)))): e = floor_(k, rooms, 0, w, 0, 60 + j, bays=1, lit=[.35, .06, .0][j]); e.location = (x, y, z); e.rotation_euler = rot; e.scale = (1, .55, 1); folded(k, -1, w, 0, e) if j == 0 else None
    lights(zj, tx, lamp_on and sc == 10 and F != "loss-2"); view(zt, sc, x0, horizon=hz)
    if F == "win-3": beam = bpy.data.lights.new("bcn", "POINT"); beam.energy = 90000; beam.color = hx("#ffe2a8")[:3]; beam.shadow_soft_size = 1; o = bpy.data.objects.new("bcn", beam); bpy.context.collection.objects.link(o); o.location = (X(S["blocks"][-1][0] + S["blocks"][-1][1] / 2), -8, roof + 14)
    json.dump({"scale": sc, "top": zt, "roof": roof, "tx": tx, "jib": zj, "horizon": hz}, open(ASSETS / "skyline" / f"{NAME}.json", "w")) if (ASSETS / "skyline").mkdir(parents=True, exist_ok=True) is None else None
    render(f"skyline/{NAME}.webp", int(390 * SCALE), int(792 * SCALE), quality=94)
def spire(k, x, z, on):
    """The roof's crown: two set-back drums, a bronze spire and its beacon."""
    box((8, 6, 1.6), (x, 0, z + .8), mat=k.slab, bev=.1); box((7.4, 5.4, .16), (x, -.1, z + 1.05), mat=k.led, bev=0); box((5, 4, 1.8), (x, 0, z + 2.5), mat=k.bronze, bev=.1); lathe([(1.2, 0), (.9, 2), (.42, 8), (.16, 13.0), (0, 13.2)], 24, (x, 0, z + 3.4), mat=k.bronze); lathe([(.9, 0), (1.1, .2), (1.1, 1.7), (.9, 1.9)], 24, (x, 0, z + 11.2), mat=glowmat("bcn", "#fff2cf", 60) if on else k.dark); [lathe([(1.25, 0), (1.25, .18), (.4, .18)], 24, (x, 0, z + zz), mat=k.bronze) for zz in (11.0, 13.1)]
LAYER = int(NAME[4]) if NAME.startswith("city") else 0
if __name__ == "__main__": city() if NAME.startswith("city") else frame()
