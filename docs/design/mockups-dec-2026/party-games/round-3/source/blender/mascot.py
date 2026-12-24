"""The sixteen players. Each is a mascot: a face, arms, legs, a shirt made of their own card art, a belt and foot ring in their card's frame, and on their head the thing on their TV coin."""
from bk import *
P = lambda name, c, c2, art, frame, head, **k: dict(name=name, c=c, c2=c2, art=art, frame=frame, head=head, **k)
# head: (width, depth, height, squareness across, squareness up)
CAST = {
 "sam": P("Sam", "#00BF9F", "#F4F7FF", "aurora", "diamond", (.50, .46, .47, 1, 1), eyes="big", teeth="gap", brow=.0, hat="orbit", ears="nub"),
 "priya": P("Priya", "#D45389", "#25204A", "sunset", "obsidian", (.47, .44, .48, 1, .95), eyes="lash", teeth="row", brow=.1, hat="comet", ears="cat", fur=.84),
 "jo": P("Jo", "#679700", "#F5E04C", "neon-skyline", "obsidian", (.52, .46, .43, .9, .85), eyes="one", teeth="fangup", brow=0, hat="pinball", ears="round"),
 "nkechi": P("Nkechi", "#E3945F", "#20222E", "grid-runner", "bronze", (.48, .46, .46, .8, .85), eyes="big", teeth="row", brow=.35, hat="racer", ears=None),
 "ali": P("Ali", "#8A65F0", "#3CE6F2", "neon-pulse", "neon-circuit", (.43, .41, .53, 1, 1), eyes="three", teeth="none", brow=0, hat="saucer", ears="point"),
 "kit": P("Kit", "#0087C7", "#FF7A2E", "galaxy", "silver", (.47, .45, .46, .7, .8), eyes="big", teeth="row", brow=.3, hat="wings", ears=None),
 "bart": P("Bart", "#00C73F", "#8A5A33", "circuit", "plain", (.50, .46, .42, .75, .7), eyes="sleepy", teeth="buck", brow=-.2, hat="rings", ears="round", fur=.62),
 "freya": P("Freya", "#FF87FF", "#19B8C9", "frost", "silver", (.52, .48, .50, 1, 1), eyes="side", teeth="lips", brow=0, hat="fins", ears="fin"),
 "rowan": P("Rowan", "#DFD855", "#2F7A46", "emerald", "plain", (.46, .43, .46, .95, .9), eyes="big", teeth="none", brow=.1, hat="topper", ears="point", beard="#E8702A"),
 "hana": P("Hana", "#76F4F4", "#1B1C28", "neon-wave", "bronze", (.52, .5, .5, 1, 1), eyes="big", teeth="gap", brow=.1, hat="eight", ears=None),
 "bilal": P("Bilal", "#8A8EA3", "#C2492F", "hexes", "obsidian", (.48, .44, .43, .45, .45), eyes="big", teeth="fangup", brow=.4, hat="bricks", ears="bolt"),
 "oskar": P("Oskar", "#F7DFB7", "#C4308F", "lava", "plain", (.49, .46, .47, 1, 1), eyes="glasses", teeth="buck", brow=-.1, hat="atom", ears="nub"),
 "dev": P("Dev", "#C7CFFF", "#23243A", "static", "silver", (.47, .44, .50, .95, .9), eyes="sleepy", teeth="row", brow=0, hat="notes", ears=None),
 "tamsin": P("Tamsin", "#ED3920", "#FFE9DC", "crimson", "bronze", (.50, .45, .44, .8, .8), eyes="lash", teeth="fangs", brow=.35, hat="gem", ears="horn"),
 "lu": P("Lu", "#97F700", "#5B2FB0", None, None, (.45, .43, .46, 1, 1), eyes="big", teeth="gap", brow=0, hat="beanie", ears="round", mark="L", fur=.34),
 "marcus": P("Marcus", "#E700E7", "#F6F6FA", None, None, (.51, .47, .45, .75, .75), eyes="big", teeth="row", brow=.15, hat="cap", ears="round", mark="M", fur=.36),
}
ALL = list(CAST); FOUR = ["sam", "priya", "jo", "nkechi"]
FRAME = {"obsidian": ("#17151f", .16, .5), "neon-circuit": ("#39F3FF", .3, 0), "diamond": ("#D9F3FF", .05, .75), "silver": ("#D5DBE6", .2, 1), "bronze": ("#B36A33", .26, 1), "plain": ("#F1F3FA", .35, 0), None: ("#F1F3FA", .35, 0)}
def fmat(f, k=1):
    c, r, m = FRAME[f]; return mat(c, r, m, coat=.6, emit=c, ek=5 * k) if f == "neon-circuit" else mat(c, r, m, coat=.6)
FOCUS = {"sunset": .80, "neon-pulse": .86, "aurora": .55, "galaxy": .80, "neon-skyline": .80, "grid-runner": .82, "circuit": .84, "frost": .84, "emerald": .80, "neon-wave": .82, "hexes": .82, "lava": .72, "static": .78, "crimson": .84}
def shirt(p):
    k = ("shirt", p["art"], p["c"])
    if k in MATS: return MATS[k]
    m = D.materials.new("shirt"); t, N, L = nodes(m); b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = .55; b.inputs["Sheen Weight"].default_value = .25
    if p["art"]:
        co = N.new("ShaderNodeUVMap"); im = N.new("ShaderNodeTexImage"); im.image = image(os.path.join(ART, p["art"] + ".webp")); im.extension = "MIRROR"; mp = N.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (FOCUS[p["art"]], 0, 0); L.new(co.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], im.inputs[0]); ga = N.new("ShaderNodeGamma"); ga.inputs[1].default_value = .62; L.new(im.outputs[0], ga.inputs[0]); L.new(ga.outputs[0], b.inputs["Base Color"]); L.new(ga.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .55
    else: b.inputs["Base Color"].default_value = lin(mix(p["c"], "#ffffff", .75))
    MATS[k] = m; return m
def dark(): return mat("#0a0a10", .12, coat=1)
def skin(p, fuzzy): return mat(p["c"], .62 if fuzzy else .42, sheen=.5 if fuzzy else 0, bump=.25, bs=55, var=.12, vs=2.6, var2=mix(p["c"], "#1a1030", .45), sss=.08)
# ---- faces. x, z are across the face; the head's own curve gives y.
def ysurf(h, x, z):
    a, b, c, e, n = h; t = 1 - abs(z / c) ** (2 / n); t = max(t, 1e-4) ** (n / e); u = max(t - abs(x / a) ** (2 / e), 1e-4); return -b * u ** (e / 2)
MOUTH = {  # centre z, half width, half height, curve (up at the corners), openness of the top
 "grin": (-.17, .21, .085, .075, .25), "shout": (-.20, .15, .15, .0, .9), "roar": (-.19, .22, .15, .02, .75), "grit": (-.18, .19, .06, -.02, 1), "oh": (-.21, .085, .10, 0, 1), "smile": (-.17, .19, .028, .07, 1), "smirk": (-.18, .15, .024, .05, 1), "worry": (-.20, .16, .045, -.06, 1), "wail": (-.21, .19, .14, -.05, .8)}
def mouthf(kind, x, z):
    cz, w, h, k, top = MOUTH[kind]; u = x / w; z = z - cz - k * (u * u - .45); up = h * (top if True else 1); v = z / np.where(z > 0, up, h); r = np.abs(u) ** 2.4 + np.abs(v) ** 2.2; return r
def head(p, expr, res=1):
    h = p["head"]; k = ("head", h, expr["mouth"], res)
    if k in MESH: return MESH[k]
    a, b, c, e, n = h; U, W = int(150 * res), int(96 * res); me0 = blob(e, n, U, W); X = np.empty(len(me0.vertices) * 3, np.float32); me0.vertices.foreach_get("co", X); X = X.reshape(-1, 3).astype(float) * [a, b, c]
    F = [tuple(q.vertices) for q in me0.polygons]; r = mouthf(expr["mouth"], X[:, 0], X[:, 2]); r = np.where(X[:, 1] < -.05, r, 9); s = np.clip((1.12 - r) / .3, 0, 1); s = s * s * (3 - 2 * s); lip = np.exp(-((r - 1.25) / .3) ** 2)
    X[:, 1] += s * (.15 if MOUTH[expr["mouth"]][2] > .05 else .035); X[:, 1] -= lip * .014
    me = make(k, X, F); at = me.attributes.new("mouth", "FLOAT", "POINT"); at.data.foreach_set("value", np.clip((1.02 - r) / .1, 0, 1).astype(np.float32)); return me
def headmat(p, fuzzy):
    k = ("headm", p["c"], fuzzy)
    if k in MATS: return MATS[k]
    m = skin(p, fuzzy).copy(); t, N, L = m.node_tree, m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; at = N.new("ShaderNodeAttribute"); at.attribute_name = "mouth"; x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; f = b.inputs["Base Color"].links[0].from_socket; L.new(at.outputs[2], x.inputs[0]); L.new(f, x.inputs[6]); x.inputs[7].default_value = lin("#4a0d1c"); L.new(x.outputs[2], b.inputs["Base Color"]); MATS[k] = m; return m
EX = lambda mouth="grin", lid=.12, brow=0, look=(0, 0), wide=1.0: dict(mouth=mouth, lid=lid, brow=brow, look=look, wide=wide)
EXPR = {"grin": EX(), "happy": EX("grin", 0, -.25, wide=1.06), "fierce": EX("grit", .3, .6), "roar": EX("roar", .2, .65), "shock": EX("oh", 0, -.5, wide=1.2), "scream": EX("wail", 0, -.55, wide=1.2), "shout": EX("shout", .05, .2, wide=1.08), "smug": EX("smirk", .38, .15), "worry": EX("worry", 0, -.55, wide=1.12), "calm": EX("smile", .15, 0)}
def eye(H, h, x, z, r, p, ex, sm, lid_c, side=1, sx=1.0):
    y = ysurf(h, x, z) + r * .42; g = empty((x, y, z), parent=H); w = ex["wide"]; R = r * w; W = mat("#fbfcff", .12, coat=1, sss=.05); obj(blob(u=36, v=24), W, s=(R * sx, R * .82, R * 1.12), parent=g)
    lx, lz = ex["look"]; ax, az = lx * .62, lz * .5; n = V((math.sin(ax), -math.cos(ax) * math.cos(az), math.sin(az))); q = n.to_track_quat("Z", "Y").to_euler(); sc = empty(s=(R * sx, R * .82, R * 1.12), parent=g)
    cap = lambda k, t: lathe([(k * math.sin(u), k * math.cos(u)) for u in np.linspace(0, t, 9)] + [(.97 * math.sin(t + .05), .97 * math.cos(t + .05))], 40)
    obj(cap(1.012, .74), mat(mix(p["c"], "#120a24", .55), .12, coat=1), rot=q, parent=sc); obj(cap(1.026, .55), dark(), rot=q, parent=sc)
    for dx, dz, r in ((-.30, .36, .17), (.24, -.22, .085)): h1 = (n + V((dx, 0, dz))).normalized(); obj(cap(1.04, r), glow("#ffffff", 2.5), rot=h1.to_track_quat("Z", "Y").to_euler(), parent=sc)
    l = ex["lid"] + sm
    if l > 0: obj(lathe([(1.07 * math.cos(t), 1.07 * math.sin(t)) for t in np.linspace(.02, math.pi / 2, 14)], 36), lid_c, rot=(-.95 + min(l, .75) * 1.35, ex["brow"] * .45 * side, 0), s=(R * sx, R * .86, R * 1.14), parent=g)
    return g
def brow(H, h, x, z, w, ex, m, side, th=.032):
    t = ex["brow"]; pts = [(x + u * w, 0, z + .035 * (1 - u * u) + t * .11 * u * side - abs(t) * .0 + (.05 if t < -.3 else 0)) for u in (-1, -.3, .4, 1)]; pts = [(a, ysurf(h, max(min(a, h[0] * .93), -h[0] * .93), c) - .035, c) for a, _, c in pts]; obj(tube(pts, [th * .75, th, th * .95, th * .55], 10, 5), m, parent=H)
def face(H, p, ex, fuzzy):
    h = p["head"]; a, b, c, *_ = h; sk = skin(p, fuzzy); e = p["eyes"]; bm = mat(mix(p["c"], "#0c0a1c", .72), .7, sheen=.3); k = p["brow"]; X = dict(ex); X["brow"] = max(-1, min(1, ex["brow"] + k * .5)); sm = .28 if e == "sleepy" else 0
    if e == "one": eye(H, h, 0, .10, .185, p, X, 0, sk, 0); brow(H, h, 0, .345, .19, X, bm, 0, .036)
    elif e == "three":
        for x, z, r in ((-.17, .06, .098), (.17, .06, .098), (0, .235, .085)): eye(H, h, x, z, r, p, X, 0, sk, np.sign(x))
        for s in (-1, 1): brow(H, h, s * .19, .215, .08, X, bm, s, .024)
    else:
        r = {"side": .145, "lash": .135}.get(e, .135); d = {"side": .225}.get(e, .155)
        for s in (-1, 1): eye(H, h, s * d, .085, r, p, X, sm, sk, s)
        for s in (-1, 1): brow(H, h, s * d, .285, .115, X, bm, s)
        if e == "lash":
            for s in (-1, 1):
                for i in range(3): t = .5 + i * .33; x, z = s * (d + math.cos(t) * r * 1.02), .085 + math.sin(t) * r * 1.12; y = ysurf(h, min(max(x, -a * .95), a * .95), z); obj(tube([(x, y - .03, z), (x + s * .035 * math.cos(t), y - .07, z + .02), (x + s * .075 * math.cos(t), y - .085, z + .06)], [.013, .011, .004], 8, 4), dark(), parent=H)
        if e == "glasses":
            g = mat("#22222c", .25, coat=1)
            for s in (-1, 1): y = ysurf(h, s * d, .085); obj(torus(.165, .02, 44, 10), g, (s * d, y - .075, .085), (math.pi / 2, 0, s * .25), parent=H); obj(tube([(s * (d + .15), y - .03, .1), (s * a * 1.0, -.02, .12)], .016, 8, 4), g, parent=H)
            obj(tube([(-.03, ysurf(h, 0, .1) - .10, .1), (.03, ysurf(h, 0, .1) - .10, .1)], .018, 8, 2), g, parent=H)
    M = ex["mouth"]; cz, w, hh, kk, top = MOUTH[M]; tw = mat("#fdfbf4", .18, coat=1); wet = mat("#e0506a", .22, coat=1, sss=.2)
    if hh > .05:
        yy = lambda x, z: ysurf(h, x, z)
        obj(blob(), wet, (0, yy(0, cz - hh * .5) + .10, cz - hh * .62), (.35, 0, 0), (w * .62, .08, hh * .42), parent=H)
        t = p["teeth"]; tz = cz + hh * top + kk * -.45
        if M == "grit":
            for r in (0, 1):
                for i in range(6): u = (i - 2.5) / 3; x = u * w * .95; z = cz + kk * (u * u - .45) + (.028 if r == 0 else -.028); obj(box(w * .29, .05, .052, .014), tw, (x, yy(x, z) + .035, z), (0, 0, u * .35), parent=H)
        else:
            up = {"row": [(-.5, .3, .05), (-.17, .32, .06), (.17, .32, .06), (.5, .3, .05)], "gap": [(-.24, .40, .075), (.24, .40, .075)], "buck": [(-.14, .30, .10), (.14, .30, .10)], "fangs": [(-.6, .2, .11), (.6, .2, .11), (-.2, .3, .04), (.2, .3, .04)], "fangup": [], "none": [], "lips": []}[t]
            for u, ww, l in up:
                x = u * w; z = tz + kk * u * u - l * .42
                if ww < .25: obj(lathe([(0, -1), (.35, -.55), (.7, .2), (.75, 1)], 14), tw, (x, yy(x, z) + .025, z), s=(.034, .026, l * .6), parent=H)
                else: obj(box(ww * w, .045, l, .018), tw, (x, yy(x, z) + .035, z), (0, 0, u * .5), parent=H)
            if t == "fangup":
                for s in (-1, 1): x = s * w * .55; z = cz - hh * .55 + kk * .1; obj(lathe([(0, 1), (.35, .55), (.75, -.2), (.8, -1)], 14), tw, (x, yy(x, z) - .012, z + .02), s=(.034, .03, .06), parent=H)
    if p["teeth"] == "lips" and M not in ("grit",):
        T = np.linspace(0, tau, 22, endpoint=False); pts = []
        for q in T: x = w * 1.02 * math.cos(q); u = x / w; z = cz + kk * (u * u - .45) + math.sin(q) * (hh * top if math.sin(q) > 0 else hh) * 1.02; pts.append((x, ysurf(h, x, z) - .012, z))
        obj(tube(pts, .034, 10, 3, closed=True), mat("#ff4fa8", .25, coat=1), parent=H)
    if p.get("beard"):
        bmx = mat(p["beard"], .7, sheen=.4, bump=.6, bs=26); obj(tube([(-a * .97, -.05, .02), (-a * .82, -b * .5, -.22), (-a * .42, -b * .82, -.40), (0, -b * .88, -.46), (a * .42, -b * .82, -.40), (a * .82, -b * .5, -.22), (a * .97, -.05, .02)], [.04, .09, .125, .15, .125, .09, .04], 14, 8), bmx, parent=H)
        for s in (-1, 1): obj(tube([(0, ysurf(h, 0, -.07) - .03, -.075), (s * .10, ysurf(h, .1, -.09) - .035, -.085), (s * .21, ysurf(h, .2, -.05) - .02, -.045)], [.045, .042, .012], 10, 5), bmx, parent=H)
def ears(H, p, fuzzy):
    a, b, c, *_ = p["head"]; e = p["ears"]; m = skin(p, fuzzy); m2 = mat(mix(p["c"], "#ffffff", .5), .6, sheen=.3)
    for s in (-1, 1):
        if e == "nub": obj(blob(), m, (s * a * .98, .02, .02), s=(.07, .075, .10), parent=H)
        if e == "round": obj(blob(), m, (s * a * .84, .04, c * .62), (0, s * .5, 0), (.15, .075, .15), parent=H); obj(blob(), m2, (s * a * .86, -.022, c * .63), (0, s * .5, 0), (.095, .035, .095), parent=H)
        if e == "cat": obj(lathe([(0, 1), (.13, .82), (.5, .1), (.62, -.35)], 28), m, (s * a * .66, .03, c * .82), (0, s * .42, 0), (.24, .13, .21), parent=H); obj(lathe([(0, 1), (.13, .8), (.5, .1), (.6, -.3)], 24), m2, (s * a * .665, -.028, c * .80), (0, s * .42, 0), (.15, .08, .15), parent=H)
        if e == "point": obj(tube([(s * a * .9, .02, .0), (s * (a + .13), .04, .06), (s * (a + .27), .07, .17)], [.085, .07, .012], 12, 7), m, parent=H)
        if e == "fin":
            for i, (z, l) in enumerate(((.10, .20), (0, .24), (-.10, .18))): obj(tube([(s * a * .92, .04, z * .6), (s * (a + l * .6), .10, z * 1.1), (s * (a + l), .16, z * 1.7)], [.055, .05, .012], 10, 6), mat(p["c2"], .35, coat=.6), parent=H)
        if e == "bolt": obj(cyl(.085, .10, .02, 6), mat("#b8bfcc", .25, 1), (s * a * .95, .02, 0), (0, s * math.pi / 2, 0), parent=H)
        if e == "horn": obj(tube([(s * a * .70, .02, c * .62), (s * (a + .06), .02, c * .95), (s * (a + .04), -.02, c * 1.42)], [.085, .065, .010], 14, 8), mat("#fbe9d2", .3, coat=.5, var=.5, vs=5, var2="#b98a5a"), parent=H)
def hat(H, p, fuzzy):
    """What's on the player's coin, worn."""
    a, b, c, e, n = p["head"]; k = p["hat"]; A = mat(p["c"], .28, coat=.8); B = mat(p["c2"], .3, coat=.7); G = mat("#F2C14E", .22, 1); K = mat("#15161f", .25, coat=1); st = mat("#cfd6e2", .16, 1); T = (0, 0, c)
    if k == "orbit":
        g = empty((0, .06, c * .98), (.34, .20, 0), parent=H); obj(torus(.70, .030, 90, 12), G, s=(.96, .92, 1), parent=g); obj(torus(.60, .018, 90, 10), G, s=(1, .94, 1), parent=g)
        r = empty((.62, -.30, .05), (.5, .5, -.6), parent=g); obj(lathe([(0, .26), (.035, .20), (.06, .10), (.062, -.06), (.045, -.1), (0, -.1)], 24), mat("#f7f8ff", .25, coat=1), parent=r); obj(lathe([(0, .262), (.03, .205), (.045, .15)], 20), mat("#ff6a3d", .3, coat=1), s=1.05, parent=r)
        for i in range(3): obj(box(.015, .10, .09, .006), mat("#ff6a3d", .3, coat=1), (.07 * math.cos(i * 2.09), .07 * math.sin(i * 2.09), -.07), (0, 0, i * 2.09 + 1.57), parent=r)
        obj(lathe([(.03, -.10), (.036, -.15), (0, -.27)], 16), glow("#ffb04a", 9), parent=r); obj(lathe([(0, .10), (.10, .09), (.2, .045), (.24, -.02)], 32), mat(mix(p["c"], "#ffffff", .35), .3, coat=.8), T, parent=H)
    if k == "comet":
        for x, l, t, r in ((0, .62, .0, .105), (-.17, .50, -.35, .085), (.17, .50, .35, .085), (-.30, .34, -.7, .06), (.30, .34, .7, .06)):
            z0 = c * math.sqrt(max(0, 1 - (x / a) ** 2)) - .05; pts = [(x, -.08, z0), (x * 1.15, .02, z0 + l * .45), (x * 1.35, .22, z0 + l * .80), (x * 1.6, .46, z0 + l * .92)]; obj(tube(pts, [r, r * .92, r * .6, .008], 14, 8), mat("#FFE23D", .3, coat=.6, emit="#FFB800", ek=.5), parent=H)
        obj(tube([(-.36, -b * .55, c * .52), (0, -b * .72, c * .72), (.36, -b * .55, c * .52)], [.03, .045, .03], 10, 8), B, parent=H)
    if k == "pinball":
        obj(lathe([(1.045 * math.cos(t), 1.045 * math.sin(t)) for t in np.linspace(.30, math.pi / 2, 16)], 56), mat("#dfe5ee", .04, 1), s=(a * 1.05, b * 1.05, c * 1.07), parent=H); obj(torus(1.07, .055, 64, 10), K, (0, 0, c * .32), s=(a * .985, b * .985, .5), parent=H)
        s0 = [(.075 * math.cos(q), .075 * math.sin(q), c + .02 + q * .0125) for q in np.linspace(0, tau * 3.2, 46)]; obj(tube(s0, .014, 8, 1), st, parent=H); obj(lathe([(0, .13), (.12, .12), (.19, .07), (.205, 0), (.17, -.03), (0, -.03)], 40), A, (0, 0, c + .30), parent=H); obj(torus(.205, .022, 48, 10), glow("#ffe86a", 4), (0, 0, c + .30), parent=H)
        bz = [(.03, .10), (-.055, -.012), (-.005, -.012), (-.03, -.10), (.055, .018), (.005, .018)]; obj(plate(bz, 0, .02, .003), G, (0, 0, c + .425), s=.95, parent=H)
    if k == "racer":
        sh = lathe([(1.06 * math.cos(t), 1.06 * math.sin(t)) for t in np.linspace(.36, math.pi / 2, 16)], 56); obj(sh, A, s=(a, b, c * 1.04), parent=H); obj(torus(1.045, .05, 64, 10), K, (0, 0, c * .38), s=(a * .95, b * .95, .5), parent=H)
        for x in (-.06, .06): obj(tube([(x, -b * .93, c * .46), (x, -b * .62, c * .90), (x, 0, c * 1.115), (x, b * .62, c * .92), (x, b * .96, c * .42)], .028, 8, 8), mat("#ffffff", .3, coat=.8), parent=H)
        for s in (-1, 1): obj(box(.035, .12, .40, .01), K, (s * .25, .20, c + .12), (.3, 0, 0), parent=H)
        obj(box(.86, .20, .035, .012), K, (0, .24, c + .31), (.12, 0, 0), parent=H)
        for i in range(5): obj(box(.09, .02, .02, .004), glow("#3cf0ff", 7), (-.28 + i * .14, .14, c + .315), parent=H)
        for s in (-1, 1): obj(box(.03, .26, .16, .01), A, (s * .44, .24, c + .31), parent=H)
    if k == "saucer":
        g = empty((0, .02, c + .05), (.12, -.10, 0), parent=H); obj(lathe([(0, -.06), (.30, -.05), (.56, .015), (.60, .05), (.56, .08), (.32, .15), (.27, .16)], 64), mat(p["c"], .2, .5, coat=1), parent=g); obj(torus(.592, .022, 72, 10), st, (0, 0, .048), parent=g)
        obj(lathe([(.27 * math.cos(t), .15 + .24 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 14)], 48), mat("#ff9bf4", .03, coat=1, trans=.85, emit="#ff7af0", ek=.25), parent=g)
        for i in range(10): q = i * tau / 10; obj(blob(u=16, v=10), glow("#5cf6ff", 7), (.455 * math.cos(q), .455 * math.sin(q), .112), s=(.036, .036, .024), parent=g)
    if k == "wings":
        obj(lathe([(1.05 * math.cos(t), 1.05 * math.sin(t)) for t in np.linspace(.42, math.pi / 2, 14)], 56), A, s=(a, b, c * 1.05), parent=H); obj(plate([(0, -.52), (.09, -.2), (.10, .3), (-.10, .3), (-.09, -.2)], 0, .10, .03), mat("#9fdcff", .08, coat=1, emit="#48c9ff", ek=.7), (0, -.10, c * 1.0), (-.12, 0, 0), parent=H)
        for s in (-1, 1):
            w = [(0, -.26), (.62, .24), (.62, .40), (.30, .30), (0, .30)]; o = obj(plate([(x * s, y) for x, y in w], -.022, .022, .012), A, (s * a * .62, .06, c * .62), (.18, -s * .52, 0), parent=H); obj(plate([(x * s, y) for x, y in ((.45, .115), (.64, .26), (.64, .42), (.45, .36))], -.028, .028, .012), B, parent=o)
            obj(plate([(0, .30), (.05, -.05), (.05, -.22), (-.05, -.22), (-.05, -.05)], -.02, .02, .008), B, (s * .20, .22, c + .12), (math.pi / 2 - .5, 0, 0), .9, parent=H)
    if k == "rings":
        z = c - .055; gold = mat("#E9B949", .22, 1)
        for r, m in ((.40, A), (.33, gold), (.26, mat("#3FE07A", .25, coat=.9)), (.19, gold)): obj(torus(r - .075, .082, 56, 16), m, (0, 0, z + .07), (.02 * (1 if m is gold else -1), .03, 0), parent=H); z += .128
        obj(cyl(.035, .72, .02), mat("#5a3a20", .45, bump=.4, bs=20), (0, 0, c - .06), parent=H)
    if k == "fins":
        q = [(-.02, .30), (.10, .42), (.20, .34), (.28, .40), (.36, .24), (.46, .26), (.48, .04), (.52, -.16), (.36, -.12), (0, .16)]; 
        for i, (t, l) in enumerate(((-.55, .20), (-.18, .32), (.2, .38), (.6, .34), (1.0, .24))): y, z = b * math.sin(t) * .95, c * math.cos(t) * .95; obj(tube([(0, y, z), (0, y + l * .55 * math.sin(t + .25), z + l * .6 * math.cos(t + .1)), (0, y + l * math.sin(t + .5), z + l * math.cos(t + .3))], [.085, .06, .010], 12, 7), B, parent=H)
        for s in (-1, 1):
            for t in (.5, 1.1): obj(lathe([(.05, 0), (.03, .08), (0, .2)], 14), K, (s * a * math.sin(t) * .97, .05, c * math.cos(t) * .97), (0, s * t, 0), parent=H)
    if k == "topper":
        g = empty((.03, .02, c - .06), (.02, .13, 0), parent=H); f = mat(p["c2"], .75, sheen=.5, bump=.3, bs=60); obj(lathe([(0, .02), (.50, .02), (.58, .06), (.585, .085), (.50, .06), (.33, .055), (.32, .10), (.33, .30), (.37, .50), (.36, .53), (0, .53)], 56), f, parent=g); obj(lathe([(.328, .07), (.338, .08), (.340, .20), (.332, .21)], 56), K, parent=g)
        fr = [(-.12, -.09), (.12, -.09), (.12, .09), (-.12, .09)]; [obj(box(x, .03, z, .01), G, (u, -.345, .14 + v), parent=g) for x, z, u, v in ((.22, .035, 0, .075), (.22, .035, 0, -.075), (.035, .18, .10, 0), (.035, .18, -.10, 0))]
    if k == "eight":
        obj(lathe([(1.035 * math.cos(t), 1.035 * math.sin(t)) for t in np.linspace(.62, math.pi / 2, 16)], 56), mat("#17181f", .06, coat=1), s=(a, b, c * 1.03), parent=H); g = empty((0, -b * .42, c * .955), (.50, 0, 0), parent=H); obj(cyl(.20, .035, .01, 48), mat("#fdfdfd", .12, coat=1), parent=g); text("8", .34, .008, K, (0, -.005, .042), parent=g); obj(torus(1.03, .035, 64, 10), A, (0, 0, c * .60), s=(a * .84, b * .84, .6), parent=H)
        obj(blob(), mat("#ffffff", .06, coat=1), (.20, .16, c + .11), s=.13, parent=H)
    if k == "bricks":
        z = c + .01; br = [mat(x, .75, bump=.8, bs=30, var=.35, vs=6) for x in ("#C2492F", "#A93B28", "#D45C38")]; obj(box(.86, .74, .05, .02), mat("#d9d2c6", .85, bump=.5, bs=40), (0, 0, z), parent=H)
        for r in range(2):
            w = 3 - r
            for i in range(w):
                for d in range(2): obj(box(.255, .30, .125, .02), br[(i + d + r) % 3], ((i - (w - 1) / 2) * .275, (d - .5) * .325, z + .095 + r * .14), parent=H)
        obj(blob(), mat("#fbfcff", .06, coat=1, emit="#bfe9ff", ek=.4), (.0, -.03, z + .40), s=.125, parent=H); obj(torus(.13, .012, 40, 8), glow("#45e8ff", 6), (0, -.03, z + .285), parent=H)
    if k == "atom":
        g = empty((0, 0, c + .24), parent=H); obj(tube([(0, 0, -.28), (0, 0, 0)], .022, 8, 1), st, parent=g); obj(blob(), mat("#ff5ed0", .15, coat=1, emit="#ff3fc4", ek=1.2), s=.125, parent=g)
        for i in range(3): q = Euler((1.15, 0, i * tau / 3)); o = empty(rot=(1.15, .0, 0), parent=empty(rot=(0, i * 1.05 - 1.05, 0), parent=g)); obj(torus(.38, .019, 72, 10), mat("#fff3da", .2, coat=1), s=(1, .42, 1), parent=o); obj(blob(), mat("#ff5ed0", .15, coat=1, emit="#ff3fc4", ek=1.2), (.38 * math.cos(1 + i * 2), .16 * math.sin(1 + i * 2), 0), s=.05, parent=o)
        obj(tube([(-.2, -b * .4, c * .86), (-.1, -b * .55, c * 1.02), (.06, -b * .5, c * 1.06), (.14, -b * .4, c * .98)], [.03, .06, .06, .01], 10, 6), mat("#c98a3e", .5, sheen=.4), parent=H)
    if k == "notes":
        obj(tube([(-a * .98, 0, .02), (-a * .86, 0, c * .80), (0, 0, c * 1.12), (a * .86, 0, c * .80), (a * .98, 0, .02)], .042, 12, 8), K, parent=H)
        for s in (-1, 1): obj(cyl(.19, .12, .04), K, (s * a * .93, 0, 0), (0, s * math.pi / 2, 0), parent=H); obj(cyl(.13, .03, .01), glow("#5cf6ff", 1.5), (s * (a * .93 + .115), 0, 0), (0, s * math.pi / 2, 0), parent=H)
        for x, l in ((-.17, .36), (.17, .44)): obj(tube([(x, 0, c), (x, 0, c + l)], .024, 10, 1), K, parent=H); obj(blob(), mat(p["c"], .12, coat=1, emit=p["c"], ek=.2), (x - .06, 0, c + .06), (0, -.45, 0), (.115, .07, .085), parent=H)
        obj(tube([(-.17, 0, c + .35), (.17, 0, c + .43)], .045, 10, 1), K, parent=H)
    if k == "gem":
        import bmesh
        bm = bmesh.new(); n8 = 8; r1 = [bm.verts.new((.22 * math.cos(i * tau / n8), .22 * math.sin(i * tau / n8), .20)) for i in range(n8)]; r2 = [bm.verts.new((.34 * math.cos((i + .5) * tau / n8), .34 * math.sin((i + .5) * tau / n8), .08)) for i in range(n8)]; bt = bm.verts.new((0, 0, -.30)); bm.faces.new(r1)
        for i in range(n8): j = (i + 1) % n8; bm.faces.new((r1[i], r2[i], r1[j])); bm.faces.new((r1[j], r2[i], r2[j])); bm.faces.new((r2[j], r2[i], bt))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = D.meshes.new("gem"); bm.to_mesh(me); bm.free(); obj(me, mat("#ff2f1f", .03, .35, coat=1, emit="#ff2a10", ek=.35), (0, -.02, c + .28), (.10, .06, .2), 1.08, parent=H)
        for i in range(7): q = -math.pi / 2 + (i - 3) * .42; obj(lathe([(.075, 0), (.05, .09), (0, .2)], 5, smooth=False), G, (a * .72 * math.cos(q), b * .74 * math.sin(q), c * .70), (-.25 * math.sin(q), .25 * math.cos(q), 0), parent=H)
        obj(torus(1, .055, 64, 10), G, (0, 0, c * .70), s=(a * .73, b * .75, .6), parent=H)
    if k == "beanie":
        kn = mat(p["c2"], .85, sheen=.6, bump=1.2, bs=30, stretch=(3, 3, .5)); obj(lathe([(1.07 * math.cos(t), 1.10 * math.sin(t)) for t in np.linspace(.38, math.pi / 2, 16)], 56), kn, s=(a, b, c), parent=H); obj(torus(1.0, .10, 64, 14), mat("#ffffff", .85, sheen=.6, bump=1.2, bs=30), (0, 0, c * .42), s=(a * .98, b * .98, .85), parent=H); obj(blob(), mat("#ffffff", .9, sheen=1, bump=2, bs=18), (0, 0, c + .15), s=.14, parent=H)
        text(p["mark"], .30, .02, mat("#ffffff", .5), (0, -b * .80, c * .80), (math.pi / 2 - .62, 0, 0), H)
    if k == "cap":
        m = mat(p["c2"], .7, sheen=.4, bump=.2, bs=70); obj(lathe([(1.06 * math.cos(t), 1.09 * math.sin(t)) for t in np.linspace(.42, math.pi / 2, 16)], 56), m, s=(a, b, c), parent=H); obj(lathe([(.02, .012), (.40, .012), (.42, 0), (.40, -.012), (.02, -.012)], 40, arc=math.pi), mat(p["c"], .5, sheen=.3), (0, -b * .72, c * .47), (.10, 0, math.pi), (1.0, .95, 1.6), parent=H); obj(blob(), mat(p["c"], .5), (0, 0, c * 1.10), s=.045, parent=H)
        text(p["mark"], .32, .02, mat("#20202a", .5), (0, -b * .86, c * .80), (math.pi / 2 - .55, 0, 0), H)
def hand(at, d, p, kind, side, parent, s=1):
    """d: which way the fingers point."""
    m = mat(p["c2"], .38, coat=.5, bump=.12, bs=60); g = empty(at, parent=parent, s=s); g.rotation_mode = "QUATERNION"; g.rotation_quaternion = V(d).normalized().to_track_quat("Z", "Y"); obj(torus(.075, .035, 28, 10), mat("#ffffff", .5, sheen=.3), (0, 0, -.045), parent=g)
    if kind == "open":
        obj(blob(.8, .8, 28, 18), m, (0, 0, .06), s=(.105, .062, .105), parent=g)
        for i in range(3): x = (i - 1) * .072; obj(tube([(x, 0, .11), (x * 1.35, -.012, .19), (x * 1.6, -.02, .245)], [.04, .042, .034], 10, 4), m, parent=g); obj(blob(u=14, v=10), m, (x * 1.6, -.02, .247), s=.036, parent=g)
        obj(tube([(side * .07, 0, .03), (side * .145, -.02, .08), (side * .165, -.03, .14)], [.036, .040, .032], 10, 4), m, parent=g); obj(blob(u=14, v=10), m, (side * .165, -.03, .142), s=.034, parent=g)
    else:
        obj(blob(.75, .75, 28, 18), m, (0, 0, .075), s=(.115, .10, .115), parent=g); obj(tube([(side * .08, -.04, .03), (side * .09, -.10, .09), (0, -.115, .11)], [.036, .042, .036], 10, 5), m, parent=g)
    return g
POSE = lambda hL, hR, fL=(.17, -.02, 0), fR=(-.17, -.02, 0), lean=(0, 0), hip=0, head=(0, 0, 0), kind="open", dL=None, dR=None, sq=1: dict(hL=hL, hR=hR, fL=fL, fR=fR, lean=lean, hip=hip, head=head, kind=kind, dL=dL, dR=dR, sq=sq)
# hands and feet in body space: x to the character's left, -y in front, z up. lean: (forward, to its left)
POSES = {
 "stand": POSE((.52, -.08, .42), (-.52, -.08, .42), kind="fist", dL=(.2, -.2, -1), dR=(-.2, -.2, -1)),
 "run": POSE((.50, -.42, .72), (-.50, .30, .46), (.15, .36, .26), (-.16, -.34, .06), (.28, 0), .04, (-.18, 0, 0), "fist", (0, -.6, 1), (0, .5, -1)),
 "run2": POSE((.50, .32, .46), (-.50, -.42, .74), (.15, -.36, .06), (-.16, .36, .28), (.30, 0), .05, (-.18, 0, 0), "fist", (0, .5, -1), (0, -.6, 1)),
 "brace": POSE((.62, -.18, .62), (-.62, -.18, .62), (.34, -.08, 0), (-.34, .10, 0), (.12, 0), -.10, (-.05, 0, 0), dL=(1, -.3, .3), dR=(-1, -.3, .3)),
 "shove": POSE((.24, -.80, .72), (-.24, -.80, .72), (.17, -.30, 0), (-.19, .46, .08), (.48, 0), -.04, (-.40, 0, 0), dL=(.15, -.5, 1), dR=(-.15, -.5, 1)),
 "windup": POSE((.46, .24, .72), (-.46, .24, .72), (.24, -.22, 0), (-.24, .26, 0), (-.05, 0), -.12, (.10, 0, 0), "fist", (.2, .3, 1), (-.2, .3, 1)),
 "fly": POSE((.70, -.12, 1.06), (-.72, .10, .95), (.36, -.34, .20), (-.32, -.22, .30), (-.5, .15), .10, (.12, 0, 0), dL=(.7, -.2, 1), dR=(-.8, .2, .8)),
 "flail": POSE((.68, .02, 1.12), (-.74, -.10, .62), (.32, -.18, .16), (-.18, .12, 0), (-.18, -.35), .02, (.05, .15, 0), dL=(.6, 0, 1), dR=(-1, -.2, .2)),
 "slide": POSE((.70, -.12, .92), (-.70, -.05, .92), (.40, -.42, .02), (-.14, -.44, .02), (-.42, 0), -.14, (.30, 0, 0), dL=(1, -.2, .7), dR=(-1, -.2, .7)),
 "cheer": POSE((.46, -.06, 1.42), (-.46, -.06, 1.42), (.20, -.02, .16), (-.20, .08, .10), (-.06, 0), .10, (.12, 0, 0), dL=(.2, 0, 1), dR=(-.2, 0, 1)),
 "fist": POSE((.44, -.02, 1.40), (-.48, -.14, .50), (.20, -.10, 0), (-.20, .08, 0), (-.05, -.08), 0, (.08, 0, 0), "fist", (.1, 0, 1), (-.2, -.5, .4)),
 "stomp": POSE((.60, -.05, .98), (-.60, -.05, .98), (.24, -.28, .34), (-.20, .04, 0), (-.08, 0), .02, (-.10, 0, 0), "fist", (.5, 0, 1), (-.5, 0, 1)),
 "squash": POSE((.66, -.16, .40), (-.66, -.16, .40), (.32, -.06, 0), (-.32, -.06, 0), (.06, 0), -.14, (.05, 0, 0), dL=(1, -.2, .1), dR=(-1, -.2, .1), sq=.86),
 "hang": POSE((.20, -.10, 1.62), (-.20, -.10, 1.62), (.15, -.10, .02), (-.17, .14, .10), (0, .08), .08, (.18, 0, 0), "fist", (0, 0, 1), (0, 0, 1)),
 "sit": POSE((.42, -.24, .30), (-.42, -.24, .30), (.20, -.46, .30), (-.20, -.46, .30), (.02, 0), -.08, (.02, 0, 0), "fist", (0, -.5, -1), (0, -.5, -1)),
 "ride": POSE((.34, -.44, .52), (-.34, -.44, .52), (.30, -.10, .04), (-.30, -.10, .04), (.18, 0), -.10, (-.12, 0, 0), "fist", (0, -1, .1), (0, -1, .1)),
 "carry": POSE((.42, -.05, 1.46), (-.42, -.05, 1.46), (.16, -.24, .04), (-.17, .24, .10), (.02, 0), .02, (.0, 0, 0), dL=(-.2, 0, 1), dR=(.2, 0, 1)),
 "throw": POSE((.54, -.46, .84), (-.42, .34, 1.26), (.20, -.38, 0), (-.20, .30, .06), (.02, .12), 0, (-.05, 0, .1), dL=(.2, -1, .3), dR=(-.2, .5, 1)),
 "point": POSE((.44, -.78, .86), (-.52, -.05, .44), (.20, -.16, 0), (-.20, .12, 0), (.12, 0), 0, (-.04, 0, 0), "fist", (.1, -1, .1), (-.2, .2, -.6)),
 "reach": POSE((.34, -.62, 1.10), (-.34, -.56, 1.16), (.18, -.10, .02), (-.18, .26, .06), (.20, 0), .03, (.10, 0, 0), dL=(.1, -.7, 1), dR=(-.1, -.7, 1)),
 "star": POSE((.78, .02, .96), (-.78, .02, .96), (.44, .02, .02), (-.44, .02, .02), (0, 0), .06, (0, 0, 0), dL=(1, 0, .5), dR=(-1, 0, .5)),
 "push": POSE((.30, -.56, .86), (-.30, -.56, .86), (.16, -.12, 0), (-.18, .42, .08), (.34, 0), -.02, (-.22, 0, 0), dL=(0, -.4, 1), dR=(0, -.4, 1)),
}
def mascot(id, at=(0, 0, 0), yaw=0, pose="stand", expr="grin", s=1, tilt=(0, 0, 0), ring=True, hair=22000, look=None, over=None, parent=None, res=1, normal=None, headturn=None, dim=0):
    """yaw 0 faces the camera side (-y); it turns anticlockwise seen from above. tilt spins the whole body (for tumbling)."""
    p = CAST[id]; q = {**POSES[pose], **(over or {})}; ex = dict(EXPR[expr]); fuzzy = hair > 0 or True
    if look: ex["look"] = look
    root = empty(at, parent=parent, s=s)
    if normal is not None: root.rotation_mode = "QUATERNION"; root.rotation_quaternion = V((0, 0, 1)).rotation_difference(V(normal).normalized())
    if ring:
        f = p["frame"]; obj(torus(.60, .038, 80, 10), mat(p["c"], .3, coat=.6, emit=p["c"], ek=.9), (0, 0, .02), s=(1, 1, .5), parent=root); obj(torus(.665, .022, 80, 8), fmat(f), (0, 0, .018), s=(1, 1, .6), parent=root)
    body = empty((0, 0, 0), (tilt[0], tilt[1], yaw + tilt[2]), parent=root); 
    if any(tilt): body.location = (0, 0, .75); body = empty((0, 0, -.75), parent=body)
    g = empty((0, 0, 0), s=(1 / math.sqrt(q["sq"]), 1 / math.sqrt(q["sq"]), q["sq"]), parent=body)
    sk = skin(p, True); legc = mat(mix(p["c"], "#0c1022", .35), .6, sheen=.3); boot = mat(p["c2"], .35, coat=.7); sole = mat("#ffffff" if lin(p["c2"])[0] < .5 else "#2a2c3a", .5)
    hipz = .34 + q["hip"]; lf, ls = q["lean"]; spine = Euler((lf, ls, 0)).to_matrix(); hipc = V((0, 0, hipz)); up = spine @ V((0, 0, 1)); T = empty(hipc, (lf, ls, 0), parent=g)
    prof = [(0, -.13), (.17, -.125), (.27, -.07), (.315, .03), (.31, .15), (.27, .27), (.20, .36), (.14, .40), (0, .41)]; TT = [(r, z) for r, z in prof]
    # shirt: the art wraps the body once, its best part on the chest
    k = ("torso",)
    if k not in MESH:
        U, W = 56, 26; ts = np.linspace(0, len(TT) - 1, W + 1); rr = np.interp(ts, range(len(TT)), [r for r, _ in TT]); zz = np.interp(ts, range(len(TT)), [z for _, z in TT]); PV, UV = [], []
        for j in range(W + 1):
            for i in range(U + 1): t = -math.pi / 2 - math.pi + tau * i / U; PV.append((rr[j] * math.cos(t), rr[j] * .9 * math.sin(t), zz[j])); UV.append(((i / U - .5) * .95, .02 + .96 * (zz[j] + .13) / .54))
        make(k, PV, [(j * (U + 1) + i, j * (U + 1) + i + 1, (j + 1) * (U + 1) + i + 1, (j + 1) * (U + 1) + i) for j in range(W) for i in range(U)], True, UV)
    obj(MESH[k], shirt(p), parent=T); fm = fmat(p["frame"]); obj(torus(.300, .034, 56, 10), fm, (0, 0, -.035), s=(1, .9, 1), parent=T); obj(torus(.165, .034, 48, 10), fm, (0, 0, .385), parent=T)
    obj(box(.13, .05, .095, .02), fm, (0, -.275, -.035), parent=T)
    for side, h, f, d in ((1, "hL", "fL", "dL"), (-1, "hR", "fR", "dR")):
        F = V(q[f]); hp = hipc + spine @ V((side * .15, 0, -.06)); an = F + V((0, .04, .13)); mid = (hp + an) / 2 + V((side * .02, -.09, .02)); obj(tube([hp, mid, an], [.105, .092, .085], 14, 6), legc, parent=g)
        dirn = math.atan2(-(F.x) * .25 * side, 1); ft = empty(F, (min(.7, max(0, F.z * 1.6)) * (1 if F.y > 0 else -.6), 0, -side * -.12), parent=g); obj(blob(.8, .7, 32, 18), boot, (0, -.055, .095), s=(.118, .19, .10), parent=ft); obj(blob(.7, .5, 32, 12), sole, (0, -.058, .028), s=(.128, .202, .032), parent=ft); obj(torus(.092, .034, 32, 10), sole, (0, .035, .175), parent=ft)
        H = V(q[h]); sh = hipc + spine @ V((side * .25, 0, .28)); dd = V(q[d]) if q[d] else (H - sh); el = (sh + H) / 2 + V((side * .10, .08, -.10)); wr = H - dd.normalized() * .05; obj(tube([sh, el, wr], [.088, .076, .070], 14, 8), sk, parent=g); hand(H, dd, p, q["kind"], side, g)
        obj(tube([hipc + spine @ V((side * .19, 0, .30)), sh + (el - sh) * .1, sh + (el - sh) * .55], [.12, .112, .104], 14, 6), shirt({**p, "art": None, "c": p["c2"]}) if False else mat(mix(p["c2"], "#ffffff", .08), .6, sheen=.3), parent=g)
    hx, hy, hz = q["head"]; hh = p["head"]; HC = hipc + up * (.42 + hh[2] * .80); H = empty(HC, (lf * .35 + hx, ls * .4 + hy, hz + (headturn or 0)), parent=g)
    ho = obj(head(p, ex, res), headmat(p, True), parent=H); face(H, p, ex, True); ears(H, p, True); hat(H, p, True)
    if hair and p.get("fur"):
        hm = mat(mix(p["c"], "#ffffff", .28), .5, sheen=.6, key=("hair", p["c"])); a, b, c, *_ = hh; M = ex["mouth"]; e = p["eyes"]; ez = [(0, .10, .21)] if e == "one" else [(-.17, .06, .115), (.17, .06, .115), (0, .235, .10)] if e == "three" else [(s * (.225 if e == "side" else .155), .085, .155) for s in (-1, 1)]
        def keep(P):
            f = P[:, 1] < 0; k = (P[:, 2] < c * p["fur"]) & ~(f & (mouthf(M, P[:, 0], P[:, 2]) < 1.7))
            for x, z, r in ez: k &= ~(f & ((P[:, 0] - x) ** 2 + ((P[:, 2] - z) / 1.1) ** 2 < (r * ex["wide"]) ** 2))
            return k
        fur(ho, int(hair), .032, hm, .0048, keep=keep, jitter=.25)
    C.view_layer.update(); root["id"] = id; return dict(root=root, head=H, body=g, id=id)
def top(m, dz=.0): return m["head"].matrix_world @ V((0, 0, CAST[m["id"]]["head"][2] + dz))
def under(m): return m["root"].matrix_world.translation.copy()
