"""Stampede: the run seen from behind the squad. 10 px of the sim is one unit; the road runs away from the camera."""
from lib import *; from parts import *
def up(me, loc, s, rz=0): o = bpy.data.objects.new("man", me); bpy.context.collection.objects.link(o); o.location = loc; o.scale = (s, s, s); o.rotation_euler = (math.pi / 2, 0, rz); return o
def drone(par, m): return None
def bots():
    """one small red walker as a single mesh"""
    m = dress("#ff2f4a"); g = grp(); hull = mat("eh", "#c0283c", .5, .3, coat=.6, wear=.08); ball(.52, hull, (0, 0, 1.15), g, 3, (1, .85, 1.05)); torus(.5, .09, m["dk"], (0, 0, 1.1), par=g, n=28, k=8); ball(.2, m["em"], (0, -.38, 1.22), g, 2); [cyl((q * .28, 0, .8), (q * .34, 0, .05), .11, m["dk"], g, 10) for q in (-1, 1)]; [cyl((q * .55, 0, 1.1), (q * .62, -.7, 1.0), .10, m["st"], g, 10) for q in (-1, 1)]; bpy.context.view_layer.update(); L = list(g.children)
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data; bpy.data.objects.remove(o); return me
def run(f, s):
    reset(22, 2, True); world((.12, .09, .26), 1.0, (.75, .42, .6, "Z")); r = random.Random(3); cm = cam((0, -31, 27), (0, 13.5, 0), 31); sun((.45, .55, -.7), 3.4, (1, .72, .5), .06); sun((-.3, .8, -.5), 1.4, (.5, .6, 1), .3); area((0, -34, 26), (0, 0, 2), 26, 5200, (.8, .88, 1)); Y = lambda z: (z - s["z"]) / 10; far = 150
    a = mat("rd", "#28335f", .6, .38, bump=.05, scale=.6, wear=.14); b = mat("rd2", "#212a52", .6, .42, bump=.05, scale=.6, wear=.14); ed = mat("re", "#6b78a8", 1, .3, wear=.1); lt = mat("rl", "#000000", 0, .4, "#35c8ff", 4); cl = mat("rc", "#000000", 0, .5, "#7a8cff", 1.6); off = (s["z"] / 10) % 8
    for j in range(-6, 20):
        y = j * 8 - off
        for i in range(4): box(((i - 1.5) * 7.85, y, -.4), (7.7, 7.85, .8), a if (i + j) % 2 else b, .06)
        box((0, y, .03), (.22, 3.0, .04), cl, 0)
        for q in (-1, 1): box((q * 16.4, y, .5), (1.3, 7.8, 2.2), ed, .2); box((q * 15.7, y, 1.2), (.14, 7.2, .3), lt, .02); (j % 2 == 0) and (box((q * 17.6, y, 1.4), (.8, .8, 5.6), ed, .1), ball(.4, lt, (q * 17.6, y, 4.5), None, 2))
    pts = {}; cy = lambda up_: dict(gl="#0a5a86" if up_ else "#8a1530", em="#25d8ff" if up_ else "#ff2f4a")
    for n, q in enumerate(s["rows"]):
        y = Y(q["z"])
        if y > far or y < -19 or q["done"] and q["t"] != "wall": continue
        if q["t"] == "gate":
            c = q["at"] / 10
            for z, x0, x1 in ((q["a"], -15.2, c), (q["b"], c, 15.2)):
                k = cy(z["k"] in "+x"); em = mat("ge" + k["em"], "#000000", 0, .4, k["em"], 5); pn = mat("gp" + k["gl"], k["em"], 0, .1, k["em"], .45, alpha=.30); w = x1 - x0; box(((x0 + x1) / 2, y, 3.4), (w - .5, .12, 5.6), pn, 0); box(((x0 + x1) / 2, y, 6.4), (w - .2, .5, .5), em, .1); [box((x, y, 3.2), (.5, .7, 6.6), ed, .12) for x in (x0 + .25, x1 - .25)]; [box((x, y - .38, 3.2), (.14, .1, 6), em, 0) for x in (x0 + .25, x1 - .25)]; pts.setdefault("gates", []).append(dict(v=z, up=z["k"] in "+x", c=((x0 + x1) / 2, y - .5, 3.5), x0=(x0 + .8, y - .5, 3.5), x1=(x1 - .8, y - .5, 3.5), top=((x0 + x1) / 2, y - .5, 6), bot=((x0 + x1) / 2, y - .5, 1)))
        if q["t"] == "saw":
            R = q["w"] / 20; c = Vector((q["at"] / 10, y, R * .55)); bl = mat("saw", "#d3daee", 1, .2, wear=.06); hot = mat("sawe", "#ff3a2a", .4, .4, "#ff3a1a", 1.0); n_ = 26; plate_ = plate([(math.cos(i * math.pi / n_) * R * (1 if i % 2 else .82), math.sin(i * math.pi / n_) * R * (1 if i % 2 else .82)) for i in range(2 * n_)], -.16, .16, bl, .02); plate_.location = c; plate_.rotation_euler = (math.pi / 2, .3, 0); lathe([(R * .38, 0), (R * .38, .1)], hot, 40, None, c + Vector((0, -.18, 0)), (math.pi / 2, 0, 0)); torus(R * .6, .1, hot, c + Vector((0, -.2, 0)), (math.pi / 2, 0, 0)); box((0, y, .05), (30, .7, .16), mat("slot", "#05070d", .2, .7), 0); box((0, y - .5, .06), (30, .12, .1), hot, 0); box((0, y + .5, .06), (30, .12, .1), hot, 0)
        if q["t"] == "mob":
            me = bots(); n_ = min(60, q["e"]); W = q["w"] / 20
            for k in range(n_): R = math.sqrt((k + .5) / n_) * W * 1.05; t = k * 2.4; o = bpy.data.objects.new("e", me); bpy.context.collection.objects.link(o); o.location = (q["at"] / 10 + math.cos(t) * R, y + math.sin(t) * R * .9, 0); o.rotation_euler = (0, 0, r.uniform(-.4, .4)); o.scale = (1.0,) * 3
            pts.setdefault("mobs", []).append(dict(e=q["e"], c=(q["at"] / 10, y, 4.2)))
        if q["t"] == "wall":
            st = mat("wl", "#8794bd", .95, .3, wear=.14, bump=.05, scale=.5); dk = mat("mdk", "#2a3050", .9, .4, wear=.12); gd = mat("gd", "#d9a441", 1, .26); H = 12; box((0, y + 2, H / 2), (33, 4, H), dk, .3)
            for i in range(6):
                for j in range(3): box(((i - 2.5) * 5.3, y - .1, 2.1 + j * 3.7), (5.1, .7, 3.5), st, .18)
            box((0, y + 1.6, H + .5), (34, 5, 1), gd, .2); [box(((i - 4) * 3.8, y + .2, H + 1.7), (2.1, 1.4, 1.6), st, .16) for i in range(9)]; box((0, y - .5, H - .35), (31, .12, .3), lt, 0); pts["wall"] = dict(need=q["need"], c=(0, y - .8, 6.4), top=(0, y - .8, 9), bot=(0, y - .8, 3.6)); wy = y
    men = [whole(f"run{k}") for k in range(4)]; wait = [whole("stand", behind=False, armour="#0c5a3a", trim="#ffffff", cape="#1fae6a", glow="#3dff8f")]
    for q in s["rows"]:
        if q["t"] == "man" and not q.get("got") and -3 < Y(q["z"]) < 90: up(wait[0], (q["x"] / 10, Y(q["z"]), 1.0), 1.0); torus(.9, .07, mat("mg", "#000000", 0, .4, "#3dff8f", 5), (q["x"] / 10, Y(q["z"]), .1), n=28, k=6)
    M = s["men"]; n = len(M); keep = min(320, n); climb = s.get("climb") or 0
    if climb and "wall" in pts:
        ok = f == "win"; N = min(230, n); H = 12; cx = s["x"] / 10; rows = 0; k = 0; wy_ = wy - 1.0
        h = 0
        while h < (H + 1 if ok else 6):
            w = max(3, int((14 - h * (.8 if ok else 1.5)))); 
            for i in range(w):
                for d in range(max(1, 3 - h // 3)):
                    up(men[(k * 7) % 4], (cx * .5 + (i - (w - 1) / 2) * 1.0 + r.uniform(-.2, .2), wy_ - d * 1.05 - r.uniform(0, .3), .95 + h * 1.0 + r.uniform(-.1, .1)), .98, r.uniform(-.4, .4)); k += 1
            h += 1
        if ok: [up(whole("win") if i == 0 else men[i % 4], (cx * .5 + (i - 3) * 2.2, wy + 1.2, H + 2.0), 1.05 if i else 1.05, 0) for i in range(7)]
    else:
        for k in range(keep):
            q = M[int(k * n / keep)]; up(men[(k * 7) % 4], (q[0] / 10, -q[1] / 10, .95 + .08 * math.sin(k)), .92, r.uniform(-.12, .12))
    out = {}
    if "gates" in pts: out["gates"] = [dict(v=g["v"], up=g["up"], p=proj([g["c"], g["x0"], g["x1"], g["top"], g["bot"]])) for g in pts["gates"]]
    if "mobs" in pts: out["mobs"] = [dict(e=g["e"], p=proj([g["c"]])) for g in pts["mobs"]]
    if "wall" in pts: out["wall"] = dict(need=pts["wall"]["need"], p=proj([pts["wall"][k] for k in ("c", "top", "bot")]))
    ym = min(q[1] for q in M) / 10; out["me"] = proj([(s["x"] / 10, -ym + .5, 4.2)]); out["wallbase"] = proj([(s["x"] / 20, (wy if "wall" in pts else 0), 1)]); json.dump(out, open(f"/tmp/plates/stampede-{f}.json", "w"))
