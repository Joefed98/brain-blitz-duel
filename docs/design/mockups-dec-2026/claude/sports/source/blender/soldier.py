"""
Captain Joulz, the final master sheet's man in black armour with the pilot helmet, dressed for the bike and the skis: python soldier.py <out dir> [--quick] [name …]

He is not modelled here. Every part of him comes from the signed model (human.py and helmets.py on claude/action-mockups-b-dec26,
docs/design/mockups-dec-2026/claude/captain-joulz/source): the same proportions, plates, colours and visor. This file only
poses him, puts the kit under him and hands three.js one mesh a material. CAPTAIN_SRC: where that folder is.
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.append(os.environ.get("CAPTAIN_SRC", os.path.join(HERE, "../../../captain-joulz/source")))
import numpy as np
import bpy  # noqa: F401  (first: it brings mathutils)

import hero as H
import human
import body as B
import dress as D
import gear as G
import people as P
from dress import M

QUICK = "--quick" in sys.argv
S = 0.92  # his units (2.0 tall) to metres: 1.84 m, a tall adult beside the other athletes
v3 = lambda *a: np.array(a, float)
n_ = B.norm
to_me = lambda v: np.asarray(v, float)[..., [1, 2, 0]]  # his x forward, y left, z up → x left, y up, z forward
to_him = lambda v: np.asarray(v, float)[..., [2, 0, 1]]

# The sheet's own colours (cel.py's PAL: base, light, shadow), by part.
MATS = {
    "cloth": "cloth", "armour": "armour", "shellhelm": "shell", "trim": "gold", "seam": "ink", "vent": "ink", "inset": "dark", "bolt": "bolt",
    "buckle": "bolt", "glove": "glove", "shoe": "glove", "sole": "dark", "neckseal": "seal", "breather": "rubber", "rimvisor": "dark", "visor": "visor",
    "cape": "cape", "capein": "capein", "capebolt": "emblem", "clasp": "bolt", "collar": "cape",
}
PAL = {
    "cloth": ("#24272C", "#3B4048"), "armour": ("#1A1D22", "#5E6875"), "shell": ("#1A1D22", "#5E6875"), "seal": ("#38404A", "#76828F"),
    "rubber": ("#3C444F", "#808C9B"), "glove": ("#191C21", "#363C45"), "ink": ("#050608", "#0C0E12"), "dark": ("#121418", "#282C34"),
    "gold": ("#FFBE2E", "#FFE58C"), "bolt": ("#FFDB56", "#FFF6C4"), "cape": ("#FFB521", "#FFDC6E"), "capein": ("#F0A622", "#FFCB55"),
    "emblem": ("#151619", "#33353B"), "visor": ("#2BE4FF", "#C9FBFF"),
}
SURF = {"armour": (0.34, 0.35), "shell": (0.26, 0.2), "gold": (0.28, 0.55), "bolt": (0.28, 0.5), "visor": (0.08, 0.1), "cloth": (0.78, 0), "glove": (0.6, 0), "seal": (0.6, 0), "rubber": (0.5, 0), "cape": (0.62, 0), "capein": (0.62, 0), "emblem": (0.6, 0)}
CAP = {"cloth": 6500, "clothjaw": 300, "shoe": 700, "glove": 1300, "glovecuff": 200, "armourchest": 1600, "shellhelm": 2000, "armourridge": 700, "visor": 900, "cape": 3600, "capein": 1800, "capebolt": 700, "seam": 200, "vent": 120, "armourneck": 300}
EDGED = ("armour", "shell", "gold", "bolt")
lin = lambda h: np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2


def mat_of(n):
    k = n
    while k not in MATS:
        k = k[:-1]
    return MATS[k]


def hero_objects(pose, fine, only=None):
    parts, _ = human.build(dict(pose, adult=True), fine, helmet="a2")
    if only:
        parts = {k: v for k, v in parts.items() if re.match(only, k)}
    out = []
    for n, pt in parts.items():
        v, f = pt
        me = bpy.data.meshes.new(n)
        me.from_pydata((to_me(v) * S).tolist(), [], np.asarray(f).tolist())
        o = bpy.data.objects.new(n, me)
        bpy.context.scene.collection.objects.link(o)
        tris = sum(len(q.vertices) - 2 for q in me.polygons)
        cap = next((c for k, c in sorted(CAP.items(), key=lambda q: -len(q[0])) if n.startswith(k)), 620)
        if tris > cap:
            d = o.modifiers.new("thin", "DECIMATE")
            d.ratio = cap / tris
            D.select([o])
            bpy.ops.object.modifier_apply(modifier="thin")
        me = o.data
        me.shade_smooth()
        fd = getattr(pt, "f", None)
        base, light = (lin(h) for h in PAL[mat_of(n)])
        if mat_of(n) in ("armour", "shell"):  # the sheet's plates are mostly in the light
            base = base * 0.72 + light * 0.28
        col = np.repeat(base[None], len(me.vertices), 0)
        if fd is not None:  # the true surface normal at every corner that is left, and the sheet's lighter plate edges
            q = np.empty(len(me.vertices) * 3)
            me.vertices.foreach_get("co", q)
            q = to_him(q.reshape(-1, 3) / S)
            nr = H.grad(fd, q)
            me.normals_split_custom_set_from_vertices(to_me(nr).tolist())
            if mat_of(n) in EDGED:
                t = np.cross(nr, [0.31, 0.52, 0.8])
                t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
                b = np.cross(nr, t)
                e = 0.007
                k = sum(fd(q + s * d * e) for s in (1, -1) for d in (t, b)) - 4 * fd(q)
                col = base + (light - base) * (np.clip(k / e, 0, 1) * 0.75)[:, None]
        out.append((o, mat_of(n), col, n))
    return out


def build(name, pose, kit, out, only=None):
    D.reset()
    he = hero_objects(pose, 1.7 if QUICK else 1.15, only)
    objs = [o for o, *_ in he]
    names = {}
    for i, m in enumerate(kit):
        o = D.to_object(f"kit{i}", m)
        o.data.polygons.foreach_set("use_smooth", [m.mat != "binding"] * len(o.data.polygons))
        objs.append(o)
        names[o.name] = m.mat
    if not QUICK:
        D.bake_ao(objs, 32, 0.3)
    groups = {}
    for o, mt, col, n in he:
        me = o.data
        if "AO" not in me.color_attributes:
            me.color_attributes.new("AO", "BYTE_COLOR", "CORNER").data.foreach_set("color", [1.0] * 4 * len(me.loops))
            me.color_attributes.active_color = me.color_attributes["AO"]
            me.color_attributes.render_color_index = 0
        a = me.color_attributes["AO"]
        ao = np.empty(len(me.loops) * 4)
        a.data.foreach_get("color", ao)
        ix = np.empty(len(me.loops), int)
        me.loops.foreach_get("vertex_index", ix)
        ao = ao.reshape(-1, 4)
        k = 0.30 + 0.70 * ao[:, :1]
        ao[:, :3] = col[ix] * k
        me.color_attributes["AO"].data.foreach_set("color", ao.reshape(-1))
        me.materials.clear()
        r, mtl = SURF.get(mt, (0.55, 0))
        me.materials.append(D.material("cj_" + mt, (1, 1, 1), r, mtl))
        groups.setdefault("cj_" + mt, []).append(o)
    for o in objs:
        if o.name in names:
            mt = names[o.name]
            o.data.materials.clear()
            o.data.materials.append(D.material(mt, tuple(lin(P.COL.get(mt, "#888888"))), P.ROUGH.get(mt, 0.6), P.METAL.get(mt, 0.0)))
            groups.setdefault(mt, []).append(o)
    res = []
    for g in groups.values():  # one mesh a material: few draw calls
        D.select(g)
        if len(g) > 1:
            bpy.ops.object.join()
        res.append(bpy.context.view_layer.objects.active)
    n = sum(len(q.vertices) - 2 for o in res for q in o.data.polygons)
    D.export(res, f"{out}/{name}.glb")
    print("TRIANGLES", name, n, "meshes", len(res), flush=True)


# ------------------------------------------------------------------ poses, written in metres in the athletes' frame
def rot3(yaw=0, pitch=0, roll=0):
    return (yaw, pitch, -roll)


def fist(at, along, f, back=None):
    """A gauntlet closed round a bar at `at` running `along`, knuckles towards f."""
    d = n_(np.asarray(along, float))
    f = np.asarray(f, float)
    f = n_(f - d * (f @ d))
    up = n_(np.cross(d, f))
    if back is not None and up @ np.asarray(back, float) < 0:
        up = -up
    w = np.asarray(at, float) - (f * 0.075 - up * 0.012) * 1.06 * S
    return dict(at=tuple(to_him(w) / S), dir=tuple(to_him(f)), up=tuple(to_him(up)), shape="fist")


def him(pelvis, hips, chest, head, hands, feet, knees, elbows, cape):
    p = dict(pelvis=(tuple(to_him(pelvis) / S), rot3(*hips)), chest=rot3(*chest), head=rot3(*head))
    for s in "LR":
        p["hand" + s] = dict(hands[s], pole=tuple(to_him(elbows[s])))
        a, R = feet[s]
        p["foot" + s] = dict(at=tuple(to_him(a) / S), dir=tuple(to_him(R @ v3(0, 0, 1))), up=tuple(to_him(R @ v3(0, 1, 0))), pole=tuple(to_him(knees[s])))
    if cape:
        c = dict(cape)
        c["pts"] = [tuple(to_him(q) / S) for q in c["pts"]]
        if "across" in c:
            c["across"] = tuple(to_him(c["across"]))
        p["cape"] = c
    return p


CAST = {}


def cast(name):
    return lambda f: CAST.setdefault(name, f)


SOLE = 0.108 * S  # ankle over the ground


def ride(phase, cape):
    g = G.BIKE
    feet, hands, knees, elbows = {}, {}, {}, {}
    for s, sx, off in (("L", 1, 0), ("R", -1, 180)):
        q = np.radians(phase + off)
        pd = np.array(g["bb"]) + v3(0.125 * sx, np.sin(-q) * g["crank"], np.cos(q) * g["crank"])
        R = B.rot(0, 14 + 10 * np.sin(q), 0)
        feet[s] = (pd + R @ v3(0, SOLE + 0.012, -0.125), R)
        knees[s] = v3(0.05 * sx, 0.3, 1)
        hands[s] = fist(v3(0.19 * sx, 0.725, 0.645), v3(0, -0.93, -0.36), v3(-0.12 * sx, -0.4, 1), v3(sx, 0, 0))
        elbows[s] = v3(0.55 * sx, -0.1, -0.8)
    return him(v3(0, 1.075, -0.15), (0, 50, 0), (0, 74, 0), (0, 16, 0), hands, feet, knees, elbows, cape)


def bike(phase):
    bk, _ = G.bike(phase)
    for m in bk:
        m.mat = {"frame": "jz_frame", "disc": "jz_disc", "tape": "jz_gold"}.get(m.mat, m.mat)
    return bk


# On the bike the cape lies low along his back, so it never comes between the camera and the wheel in front.
LOW = lambda ph, w=0.0: dict(pts=[v3(0.0, 1.335, -0.14), v3(0.01, 1.235 + w, -0.40), v3(0.02, 1.10 - w, -0.64)], width=0.27, folds=3, amp=0.030, phase=ph, twist=1.6, across=(1, 0, 0), points=3, bolt=0.66, boltup=0.03, cup=0.0, wrap=0.10)
CAST["cj_ride0"] = lambda o: build("cj_ride0", ride(35, LOW(0.3)), bike(35), o)
CAST["cj_ride1"] = lambda o: build("cj_ride1", ride(160, LOW(1.9, 0.02)), bike(160), o)


def ski(name, o, pelvis, hips, chest, head, foot, footrot, poles, knees, elbows, cape):
    kit, hands, feet = [], {}, {}
    for s in "LR":
        R = B.rot(*footrot[s])
        a = np.asarray(foot[s], float)
        feet[s] = (a, R)
        kit += G.ski(a + R @ v3(0, 0.108 - SOLE, 0.008), footrot[s], s)
        at, tip, f = (np.asarray(q, float) for q in poles[s])
        hands[s] = fist(at, tip - at, f, v3(1 if s == "L" else -1, 0.3, 0))
        kit += G.ski_pole(at, tip)
    build(name, him(pelvis, hips, chest, head, hands, feet, knees, elbows, cape), kit, o)


KN = dict(L=v3(0.10, 0, 1), R=v3(-0.10, 0, 1))


@cast("cj_ski_start")
def _(o):  # crouched at the gate, poles planted over the wand
    ski("cj_ski_start", o, v3(0, 0.84, -0.16), (0, 30, 0), (0, 44, 0), (0, 6, 0), dict(L=(0.16, SOLE, 0), R=(-0.16, SOLE, 0)), dict(L=(0, 0, 0), R=(0, 0, 0)),
        dict(L=((0.36, 1.06, 0.42), (0.42, 0.02, 0.62), (-0.3, 0, 1)), R=((-0.36, 1.06, 0.42), (-0.42, 0.02, 0.62), (0.3, 0, 1))), KN, dict(L=v3(1, 0, -0.5), R=v3(-1, 0, -0.5)),
        dict(pts=[v3(0, 1.10, -0.46), v3(0, 0.74, -0.60), v3(0.01, 0.42, -0.74)], width=0.36, folds=4, amp=0.04, phase=0.4, twist=0.8, across=(1, 0, 0), points=4))


@cast("cj_ski_tuck")
def _(o):
    ski("cj_ski_tuck", o, v3(0, 0.63, -0.20), (0, 46, 0), (0, 70, 0), (0, 12, 0), dict(L=(0.18, SOLE, 0), R=(-0.18, SOLE, 0.02)), dict(L=(0, 0, 0), R=(0, 0, 0)),
        dict(L=((0.12, 0.66, 0.66), (0.40, 0.56, -0.74), (-0.5, 0.3, 0.8)), R=((-0.12, 0.66, 0.66), (-0.40, 0.56, -0.74), (0.5, 0.3, 0.8))), KN, dict(L=v3(0.9, -0.6, -0.4), R=v3(-0.9, -0.6, -0.4)),
        dict(pts=[v3(0, 1.00, -0.30), v3(0.02, 0.98, -0.66), v3(0.03, 1.02, -1.06)], width=0.34, folds=3, amp=0.045, phase=0.6, twist=2.0, across=(1, 0, 0), points=4))


def mirrored(name, o, pelvis, hips, chest, head, foot, footrot, poles, knees, elbows, cape):
    """The same pose to the other side, so the bolt on his cape is never read backwards."""
    X = v3(-1, 1, 1)
    m = lambda d: dict(L=np.asarray(d["R"], float) * X, R=np.asarray(d["L"], float) * X)
    r = lambda q: (-q[0], q[1], -q[2])
    ski(name, o, pelvis * X, r(hips), r(chest), r(head), m(foot), dict(L=r(footrot["R"]), R=r(footrot["L"])), {a: tuple(np.asarray(q, float) * X for q in poles[b]) for a, b in ("LR", "RL")}, m(knees), m(elbows),
        dict(cape, pts=[q * X for q in cape["pts"]], across=(cape["across"][0], -cape["across"][1], cape["across"][2])))


CAST["cj_ski_carve"] = lambda o: carve("cj_ski_carve", o, ski)
CAST["cj_ski_carve_r"] = lambda o: carve("cj_ski_carve_r", o, mirrored)


def carve(name, o, put):  # leaned hard into a turn to his left, the outside leg long, the inside hand brushing the snow
    t = 38
    up, sd = B.rot(0, 0, t) @ v3(0, 1, 0), B.rot(0, 0, t) @ v3(1, 0, 0)
    ft = lambda k, z: sd * k + up * SOLE + v3(0, 0, z)
    put(name, o, up * 0.68 + v3(0.05, 0, -0.10), (4, 22, t - 6), (-10, 36, t - 20), (6, 12, 10), dict(L=ft(0.19, 0.10) + v3(0.02, 0.12, 0), R=ft(-0.19, -0.02)), dict(L=(0, 0, t), R=(0, 0, t)),
        dict(L=((0.96, 0.50, 0.26), (1.40, 0.06, -0.46), (0.2, -0.4, 0.9)), R=((-0.14, 1.22, 0.42), (-0.62, 0.62, -0.42), (0.2, 0, 1))), dict(L=v3(0.45, 0.1, 1), R=v3(0.35, 0, 1)), dict(L=v3(0.7, 0.2, -0.7), R=v3(-0.8, 0.4, -0.5)),
        dict(pts=[v3(0.30, 1.22, -0.42), v3(0.18, 1.16, -0.78), v3(0.0, 1.16, -1.14)], width=0.36, folds=3, amp=0.05, phase=0.9, twist=2.0, across=(0.9, -0.42, 0), points=4))


@cast("cj_stand")
def _(o):  # for the likeness check against the sheet
    import poses
    build("cj_stand", poses.EASE, [], o)


@cast("cj_head")
def _(o):  # his head and shoulders for the car: only what shows above the cockpit
    import poses
    build("cj_head", dict(poses.EASE, chest=(0, -3, 0), head=(0, 2, 0), cape=None), [], o, "shellhelm|visor|rimvisor|breather|clothjaw|vent|neckseal|seam_(shellhelm|armourchest)|armour(ridge|brim|valve|port|neck|chest|shoulder)|trim(ridge|port|chest|shoulder)")


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    import time
    for n in [n for n in CAST if any(re.fullmatch(x, n) for x in (a[1:] or CAST))]:
        t = time.time()
        CAST[n](a[0])
        print("BUILT", n, round(time.time() - t, 1), flush=True)
