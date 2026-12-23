"""
The cast of Top Bins: python players.py <out dir> [--quick] [name ...]

The kicker, the wall, the keeper, the mates and the crowd's supporters. One .glb each: a posed mesh per material.
--quick skips the cloth and the occlusion bake (pose checks). Needs MH_DATA (makehuman/data) and TEXDIR (a scratch folder).
The body, the clothes and most poses are part B's own (../../../source/blender/people.py on its branch); the kicker is new.
"""

import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy  # noqa: F401  (first: it brings mathutils)
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import body as B
import dress as D
from dress import M, hexc

os.makedirs(os.environ.get("TEXDIR", "/tmp/sports-tex"), exist_ok=True)
TMP = os.environ.get("TEXDIR", "/tmp/sports-tex")
QUICK = "--quick" in sys.argv
v3 = lambda *a: np.array(a, float)
n_ = B.norm
LOOKS = [  # race, muscle, height, skin, hair, hair style, stubble, extra morphs
    dict(race="caucasian", tone="#D9A584", hairc="#2A1A10", style="crop", beard=0.35),
    dict(race="african", tone="#7A4B32", hairc="#0E0908", style="fade", beard=0.25),
    dict(race="caucasian", tone="#CF9873", hairc="#5A3A1C", style="swept", beard=0.55),
    dict(race="african", tone="#5E3825", hairc="#0B0706", style="curls", beard=0.1),
    dict(race="asian", tone="#D2A077", hairc="#120C09", style="swept", beard=0.0),
    dict(race="caucasian", tone="#E0AF90", hairc="#8A5A28", style="crop", beard=0.6),
]
_cache = {}


def person(look, height=1.82, muscle=0.55):
    k = (look, height, muscle)
    if k not in _cache:
        L = LOOKS[look]
        ex = {"asym/asym-brown-1-l": 0.0}
        _cache[k] = B.Person(L["race"], muscle, height, None)
    return _cache[k]


def skin_part(p, look, cover, tag):
    fi, fc = D.face_centres(p)
    reg = D.region_of(p)
    b = B.base()
    keep = []
    for i, c in zip(fi, fc):
        rs = list(reg[b.faces[i]])
        if not cover(max(set(rs), key=rs.count), c, "L" if c[0] > 0 else "R"):
            keep.append(i)
    m = D.submesh(p, keep, "skin")
    L = LOOKS[look]
    path = f"{TMP}/skin{look}.jpg"
    if not os.path.exists(path):
        img, _ = D.skin_tex(
            p, L["tone"], L["hairc"], L["beard"], 0.85 if L["style"] in ("fade", "crop") else 0.0
        )
        D.save_tex(img, path)
    return m, path


def push_out(v, other_v, other_f, gap):
    t = BVHTree.FromPolygons([Vector(q) for q in other_v], other_f)
    out = v.copy()
    for i, q in enumerate(v):
        co, n, _, d = t.find_nearest(Vector(q), 0.08)
        if co is None:
            continue
        s = (Vector(q) - co).dot(n)
        if s < gap:
            out[i] = np.array(co + n * gap)
    return out


COL = dict(
    trim="#10131C",
    jz_frame="#16286B",
    jz_disc="#111A3C",
    jz_collar="#0C1430",
    cap="#12204E",
    skin="#C98F6B",
    shirt="#D0102A",
    shorts="#F2F3F6",
    sock="#D0102A",
    shoe="#15171E",
    sole="#E8E8E8",
    hair="#20140D",
    eye="#DAD5CF",
    iris="#2B1A10",
    glove="#F4F6FA",
    pants="#E9EAEE",
    belt="#15171E",
    helmet="#12204E",
    brim="#12204E",
    mitt="#7A4420",
    bat="#C99A5B",
    grip="#1A1A1E",
    suit="#FFFFFF",
    visor="#0B0E16",
    frame="#12141C",
    carbon="#14161B",
    tape="#0D0E12",
    tyre="#101114",
    disc="#171A22",
    chrome="#C8CDD6",
    jz_shell="#13235C",
    jz_visor="#22D3F5",
    jz_gold="#F5B417",
    jz_cyan="#38E1F6",
    jz_cape="#F6B51C",
    jz_boot="#14235A",
    jz_suit="#FFFFFF",
    ski="#16224E",
    binding="#1B1D24",
    pole="#C7CCD6",
    steel="#C9CED8",
)
ROUGH = dict(
    skin=0.52,
    shirt=0.72,
    shorts=0.72,
    hair=0.6,
    eye=0.12,
    iris=0.08,
    helmet=0.18,
    visor=0.08,
    chrome=0.22,
    steel=0.25,
    jz_shell=0.16,
    jz_visor=0.06,
    jz_gold=0.26,
    jz_cyan=0.2,
    bat=0.32,
    disc=0.3,
    frame=0.22,
    carbon=0.4,
    shoe=0.35,
)
METAL = dict(chrome=0.95, steel=0.95, jz_gold=0.85)


def assemble(name, p, pose, fixed, cloth=(), hard=(), textures=None, out="."):
    """fixed: skinned parts; cloth: (mesh, pin weights, stiffness) in dressing order; hard: already posed parts."""
    D.reset()
    parts = []
    settled = []
    if cloth:
        if QUICK:
            settled = [p.skin(pose, m.v, m.w) for m, _, _ in cloth]
        else:
            fi, _ = D.face_centres(p)
            col = D.submesh(p, fi, "c")
            settled = D.settle(p, list(cloth), pose, col)
            settled = [
                tidy(p, m, p.skin(pose, m.v, m.w), v) for (m, _, _), v in zip(cloth, settled)
            ]
        for i in range(1, len(cloth)):  # the shirt lies over the shorts
            if cloth[i][0].mat == "pants":
                continue
            out_ = push_out(settled[i], settled[0], cloth[0][0].f, 0.007)
            lift = np.linalg.norm(out_ - settled[i], axis=1)
            nrm = D.normals(settled[i], cloth[i][0].f)
            for _ in range(3):  # the lift spreads, so the band beneath never tears the shirt
                lift = np.maximum(
                    lift, D.smooth(np.repeat(lift[:, None], 3, 1), cloth[i][0], 6, 0.5)[:, 0]
                )
            settled[i] = settled[i] + nrm * np.minimum(lift, 0.03)[:, None]
    for (m, _, _), v in zip(cloth, settled):
        parts.append((m, v))
    for m in fixed:
        parts.append((m, p.skin(pose, m.v, m.w)))
    for m in hard:
        parts.append((m, m.v))
    objs = []
    textures = textures or {}
    for i, (m, v) in enumerate(parts):
        o = D.to_object(f"{m.mat}_{i}", M(v, m.f, m.uv, m.w, m.mat))
        o.data.materials.append(
            D.material(
                m.mat,
                tuple(np.array(hexc(COL.get(m.mat, "#888888"))) ** 2.2),
                ROUGH.get(m.mat, 0.6),
                METAL.get(m.mat, 0.0),
                textures.get(m.mat),
            )
        )
        flat = m.mat in ("binding",)
        o.data.polygons.foreach_set("use_smooth", [not flat] * len(o.data.polygons))
        objs.append(o)
    if not QUICK:
        D.bake_ao(objs, 32, 0.3)
        thin(objs)
    D.export(objs, f"{out}/{name}.glb")


def tidy(p, m, base, v):
    """Keeps the cloth's folds and drops its crumple: the drape (cloth less body) is smoothed, and sleeves stay close."""
    b = B.base()
    arm = m.w[
        :, [k for k, n in enumerate(b.order) if n.startswith(("upperarm", "lowerarm", "shoulder"))]
    ].sum(1)
    d = D.smooth(v - base, m, 10, 0.5) * (1 - 0.75 * np.clip(arm / 0.6, 0, 1))[:, None]
    n = np.linalg.norm(d, axis=1, keepdims=True)
    return base + d * np.minimum(1, 0.05 / np.maximum(n, 1e-6))


def thin(objs, cap=5200):
    """Phone budgets: no part above `cap` triangles (about 20,000 an athlete)."""
    for o in objs:
        n = sum(len(q.vertices) - 2 for q in o.data.polygons)
        k = cap * 1.7 if o.name.startswith(("jz_suit", "suit", "skin")) else cap
        if n > k:
            d = o.modifiers.new("thin", "DECIMATE")
            d.ratio = k / n


def fan(name, pose, out):
    """One supporter for the crowds: the same body and clothes cut down to a few hundred triangles, three materials."""
    p = person(0, 1.76, 0.4)
    k = "fan"
    if k not in _cache:
        j = D.jersey(p, 0.03, 0.86, 1.8, long=True, sub=False)
        s = D.bottoms(p, 0.05, 1.04, 0.02, 0.02, mat="pants", sub=False)
        skin, _ = skin_part(
            p,
            0,
            lambda r, c, s_: r
            in (
                "spine",
                "clavicle",
                "shoulder",
                "pelvis",
                "upperarm",
                "upperleg",
                "lowerleg",
                "foot",
            )
            or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) < 0.8),
            "fan",
        )
        h = D.hair(p, "crop")[0]
        for m in (j, s, skin, h):
            m.uv = None
        _cache[k] = [j, s, skin, h]
    D.reset()
    objs = []
    for m, tri in zip(_cache[k], (150, 70, 130, 40)):
        o = D.to_object(m.mat, M(p.skin(pose, m.v, m.w), m.f, None, m.w, m.mat))
        o.data.materials.append(D.material(m.mat, (0.8, 0.8, 0.8)))
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        n = sum(len(q.vertices) - 2 for q in o.data.polygons)
        d = o.modifiers.new("thin", "DECIMATE")
        d.ratio = tri / n
        objs.append(o)
    D.export(objs, f"{out}/{name}.glb")


def feet(p, mat="shoe", studs=False):
    k = ("shoe", id(p), studs)
    if k not in _cache:
        _cache[k] = D.shoe(p, "L", mat, studs=studs) + D.shoe(p, "R", mat, studs=studs)
    return _cache[k]


def footballer(name, look, pose, out, keeper=False, height=1.82):
    p = person(look, height)
    k = ("fk", look, keeper)
    if k not in _cache:
        j = D.jersey(p, 0.015, 0.925, 1.80 if keeper else 0.68, long=keeper)
        s = D.bottoms(p, 0.655, 1.07, 0.009, 0.2)
        hh = p.height / 1.82
        socks = D.layer(
            p,
            lambda r, c, _: r in ("lowerleg", "foot")
            and 0.075 < c[1] < 0.475 * hh
            and c[2] < 0.075,
            0.005,
            "sock",
        )
        topy = 1.505 * hh

        def cover(r, c, s_):
            R = p.rest[s_]
            if r in ("spine", "clavicle", "shoulder", "pelvis"):
                return c[1] < topy - 0.05
            if r == "upperarm":
                return D.limb_t(p, c, R["sh"], R["el"]) < (2 if keeper else 0.45)
            if r == "lowerarm":
                return keeper and D.limb_t(p, c, R["el"], R["wr"]) < 0.62
            if r == "upperleg":
                return c[1] > 0.73
            if r in ("lowerleg", "foot"):
                return c[1] < 0.45 * hh
            return r == "hand" and keeper

        sk, tex = skin_part(p, look, cover, "fk")
        fx = [sk, socks] + feet(p, studs=True) + D.hair(p, LOOKS[look]["style"]) + D.eyes(p)
        if keeper:
            gl = D.layer(
                p,
                lambda r, c, s_: r == "hand"
                or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) > 0.80),
                0.0095,
                "glove",
                3,
            )
            fx.append(gl)
        pj = np.clip((j.v[:, 1] - topy + 0.012) / 0.03, 0, 1) * (np.abs(j.v[:, 0]) < 0.12)
        ps = np.clip((s.v[:, 1] - 1.01) / 0.02, 0, 1)
        _cache[k] = (fx, [(s, ps, 1.0), (j, pj, 0.8)], {"skin": tex})
    fx, cl, tx = _cache[k]
    assemble(name, p, pose, fx, cl, textures=tx, out=out)


CAST = {}


def cast(name):
    def w(fn):
        CAST[name] = fn
        return fn

    return w


def low_hands(sp=0.17, lean=4, look=0, drop=0.0):
    return dict(
        pelvis=v3(0, 0.955 - drop, -0.02),
        hips=(0, 3, 0),
        chest=(0, lean + 2, 0),
        head=(look, 4, 0),
        footL=v3(sp, 0.078, 0.02),
        footR=v3(-sp, 0.078, -0.02),
        footrotL=(14, 0, 0),
        footrotR=(-14, 0, 0),
        kneeL=v3(0.2, 0, 1),
        kneeR=v3(-0.2, 0, 1),
        handL=v3(0.055, 0.93 - drop, 0.215),
        handR=v3(-0.06, 0.95 - drop, 0.185),
        elbowL=v3(1, 0, -0.35),
        elbowR=v3(-1, 0, -0.35),
        palmL=((-0.45, -0.8, 0.25), (-0.15, -0.2, -1)),
        palmR=((0.5, -0.78, 0.25), (0.15, -0.2, -1)),
        curlL=0.35,
        curlR=0.35,
    )


for i, (lk, ld) in enumerate([(0, 6), (1, -4), (2, 3), (3, -8), (5, 0)]):
    CAST[f"wall{i}"] = lambda o, n=f"wall{i}", lk=lk, ld=ld, i=i: footballer(
        n, lk, low_hands(0.15 + 0.012 * i, 3.6 + i, ld, 0.004 * i), o
    )


def wall_jump(k):
    P = low_hands()
    up = 0.36
    for q in ("pelvis", "handL", "handR"):
        P[q] = P[q] + v3(0, up, 0)
    P.update(
        footL=v3(0.13, 0.30 + 0.05 * k, -0.24),
        footR=v3(-0.12, 0.27, -0.16 - 0.05 * k),
        footrotL=(6, 48, 0),
        footrotR=(-6, 42, 0),
        chest=(0, -3, 0),
        head=(8 * (k - 1), -14, 0),
    )
    return P


for i, lk in enumerate([0, 1, 2, 3]):
    CAST[f"jump{i}"] = lambda o, n=f"jump{i}", lk=lk, i=i: footballer(n, lk, wall_jump(i % 3), o)


@cast("keeper_ready")
def _(o):
    footballer(
        "keeper_ready",
        5,
        dict(
            pelvis=v3(0, 0.80, -0.10),
            hips=(0, 24, 0),
            chest=(0, 30, 0),
            head=(0, 6, 0),
            footL=v3(0.34, 0.085, 0.0),
            footR=v3(-0.34, 0.085, 0.0),
            footrotL=(22, 6, 0),
            footrotR=(-22, 6, 0),
            kneeL=v3(0.55, 0, 1),
            kneeR=v3(-0.55, 0, 1),
            handL=v3(0.50, 1.02, 0.40),
            handR=v3(-0.50, 1.02, 0.40),
            elbowL=v3(0.8, -0.6, -0.5),
            elbowR=v3(-0.8, -0.6, -0.5),
            palmL=((0.25, 0.45, 0.85), (-0.35, -0.6, 0.7)),
            palmR=((-0.25, 0.45, 0.85), (0.35, -0.6, 0.7)),
            curlL=0.18,
            curlR=0.18,
        ),
        o,
        True,
        1.90,
    )


def dive(reach=1.0, y=1.25, tilt=68):
    """Full stretch to their left (+x), both hands to the ball."""
    ax = B.rot(0, 0, tilt) @ v3(0, 1, 0)  # along the body
    pv = v3(0.55, y, 0)
    sd = v3(ax[1], -ax[0], 0)
    ch = pv + ax * 0.5
    return dict(
        pelvis=pv,
        hips=(0, 4, tilt - 8),
        chest=(6, -6, tilt + 6),
        head=(12, -8, tilt - 4),
        footL=pv - ax * 0.82 + sd * 0.16 + v3(0, 0, -0.10),
        footR=pv - ax * 0.74 - sd * 0.22 + v3(0, 0, -0.22),
        footrotL=(0, 55, tilt - 10),
        footrotR=(0, 62, tilt - 20),
        kneeL=v3(0.1, 0.1, 1),
        kneeR=v3(0, 0.2, 1),
        handL=ch + ax * 0.66 + sd * 0.12 + v3(0, 0.02, 0.10),
        handR=ch + ax * 0.60 - sd * 0.09 + v3(0, 0.04, 0.14),
        elbowL=sd + v3(0, 0, -0.6),
        elbowR=-sd + v3(0, 0, -0.6),
        palmL=(ax + v3(0, 0.1, 0.1), v3(0, 0, 1)),
        palmR=(ax + v3(0, 0.05, 0.1), v3(0, 0, 1)),
        curlL=0.12,
        curlR=0.12,
    )


CAST["keeper_dive"] = lambda o: footballer("keeper_dive", 5, dive(), o, True, 1.90)


@cast("keeper_land")
def _(o):  # stretched along the grass, beaten
    pv = v3(0, 0.20, 0)
    footballer(
        "keeper_land",
        5,
        dict(
            pelvis=pv,
            hips=(0, 14, 84),
            chest=(0, 4, 74),
            head=(-40, -12, 40),
            footL=v3(-0.80, 0.10, -0.12),
            footR=v3(-0.62, 0.22, -0.34),
            footrotL=(0, 60, 80),
            footrotR=(0, 60, 70),
            kneeL=v3(0, 0.1, 1),
            kneeR=v3(0, 0.7, 1),
            handL=v3(1.0, 0.09, 0.12),
            handR=v3(0.62, 0.07, 0.36),
            elbowL=v3(0, 0.3, -1),
            elbowR=v3(-0.4, 1, 0.3),
            palmL=(v3(1, 0, 0.1), v3(0, -1, 0.1)),
            palmR=(v3(0.6, -0.1, 0.8), v3(0, -1, 0.1)),
            curlL=0.2,
            curlR=0.2,
        ),
        o,
        True,
        1.90,
    )


@cast("keeper_knees")
def _(o):  # on the knees, head down, hands on thighs
    footballer(
        "keeper_knees",
        5,
        dict(
            pelvis=v3(0, 0.40, -0.12),
            hips=(0, 6, 0),
            chest=(0, 24, 0),
            head=(0, 46, 0),
            footL=v3(0.14, 0.10, -0.30),
            footR=v3(-0.14, 0.10, -0.30),
            footrotL=(0, 105, 0),
            footrotR=(0, 105, 0),
            kneeL=v3(0.25, -0.35, 1),
            kneeR=v3(-0.25, -0.35, 1),
            handL=v3(0.20, 0.40, 0.20),
            handR=v3(-0.20, 0.40, 0.20),
            elbowL=v3(1, 0.2, -0.4),
            elbowR=v3(-1, 0.2, -0.4),
            palmL=((-0.2, -0.2, 1), (0, -1, -0.1)),
            palmR=((0.2, -0.2, 1), (0, -1, -0.1)),
            curlL=0.25,
            curlR=0.25,
        ),
        o,
        True,
        1.90,
    )


@cast("keeper_claim")
def _(o):  # up on a knee, the ball gathered to the chest, a fist out
    footballer(
        "keeper_claim",
        5,
        dict(
            pelvis=v3(0, 0.62, 0),
            hips=(0, 6, 0),
            chest=(8, 8, 0),
            head=(0, -8, 0),
            footL=v3(0.18, 0.085, 0.34),
            footR=v3(-0.16, 0.12, -0.40),
            footrotL=(8, 0, 0),
            footrotR=(-4, 70, 0),
            kneeL=v3(0.2, 0.4, 1),
            kneeR=v3(-0.3, -0.6, 0.8),
            handL=v3(0.15, 0.99, 0.33),
            handR=v3(-0.42, 1.72, 0.28),
            elbowL=v3(1, -0.5, -0.3),
            elbowR=v3(-1, -0.4, 0.2),
            palmL=((-0.8, 0.15, 0.35), (-0.3, 0.2, -1)),
            palmR=((0, 1, 0.1), (0.4, 0, 1)),
            curlL=0.35,
            curlR=1.0,
        ),
        o,
        True,
        1.90,
    )


@cast("scorer_slide")
def _(o):  # knee slide, arms wide, head back
    footballer(
        "scorer_slide",
        4,
        dict(
            pelvis=v3(0, 0.46, -0.10),
            hips=(0, -12, 0),
            chest=(0, -20, 0),
            head=(0, -26, 0),
            footL=v3(0.21, 0.09, -0.42),
            footR=v3(-0.21, 0.09, -0.42),
            footrotL=(10, 110, 0),
            footrotR=(-10, 110, 0),
            kneeL=v3(0.35, -0.4, 1),
            kneeR=v3(-0.35, -0.4, 1),
            handL=v3(0.62, 1.28, 0.02),
            handR=v3(-0.62, 1.30, 0.02),
            elbowL=v3(0.2, -1, -0.3),
            elbowR=v3(-0.2, -1, -0.3),
            palmL=((0.85, 0.4, 0.2), (0, 0.2, 1)),
            palmR=((-0.85, 0.4, 0.2), (0, 0.2, 1)),
            curlL=0.12,
            curlR=0.12,
        ),
        o,
    )


def run(ph=1, lean=12, arms="pump"):
    s = 1 if ph > 0 else -1
    P = dict(pelvis=v3(0, 0.96, 0), hips=(-6 * s, 8, 0), chest=(10 * s, lean, 0), head=(0, 0, 0))
    fr, bk = ("L", "R") if s > 0 else ("R", "L")
    xs = {"L": 1, "R": -1}
    P["foot" + fr] = v3(0.10 * xs[fr], 0.42, 0.26)
    P["footrot" + fr] = (0, 14, 0)
    P["knee" + fr] = v3(0.05 * xs[fr], 0.4, 1)
    P["foot" + bk] = v3(0.10 * xs[bk], 0.22, -0.52)
    P["footrot" + bk] = (0, 52, 0)
    P["knee" + bk] = v3(0.05 * xs[bk], -0.3, 1)
    if arms == "pump":
        P["hand" + fr] = v3(0.25 * xs[fr], 1.02, -0.24)
        P["elbow" + fr] = v3(0.4 * xs[fr], 0.1, -1)
        P["hand" + bk] = v3(0.16 * xs[bk], 1.32, 0.40)
        P["elbow" + bk] = v3(0.5 * xs[bk], -1, -0.2)
        P["curlL"] = P["curlR"] = 0.7
    else:  # wings
        P["handL"], P["handR"] = v3(0.68, 1.34, -0.06), v3(-0.68, 1.42, -0.06)
        P["elbowL"], P["elbowR"] = v3(0, -0.3, -1), v3(0, -0.3, -1)
        P["palmL"], P["palmR"] = ((1, 0, -0.1), (0, -1, 0.1)), ((-1, 0, -0.1), (0, -1, 0.1))
        P["curlL"] = P["curlR"] = 0.1
    return P


CAST["mate_run0"] = lambda o: footballer("mate_run0", 1, run(1), o)
CAST["mate_run1"] = lambda o: footballer("mate_run1", 0, run(-1, 10), o)
CAST["mate_wings"] = lambda o: footballer("mate_wings", 2, run(1, 16, "wings"), o)


@cast("mate_leap")
def _(o):  # a leap with a fist up
    footballer(
        "mate_leap",
        3,
        dict(
            pelvis=v3(0, 1.32, 0),
            hips=(0, -4, 0),
            chest=(-12, -8, 0),
            head=(-6, -16, 0),
            footL=v3(0.12, 0.62, -0.26),
            footR=v3(-0.12, 0.46, 0.02),
            footrotL=(0, 60, 0),
            footrotR=(0, 40, 0),
            kneeL=v3(0.1, 0.4, 1),
            handR=v3(-0.24, 2.22, 0.14),
            elbowR=v3(-1, 0, 0.2),
            palmR=((0, 1, 0), (0.3, 0, 1)),
            handL=v3(0.42, 1.42, 0.14),
            elbowL=v3(0.6, -1, -0.4),
            curlL=0.9,
            curlR=1.0,
        ),
        o,
    )


@cast("mate_heads")
def _(o):  # hands on head
    footballer(
        "mate_heads",
        1,
        dict(
            pelvis=v3(0, 0.96, 0),
            chest=(0, -2, 0),
            head=(0, 14, 0),
            footL=v3(0.15, 0.078, 0.02),
            footR=v3(-0.15, 0.078, -0.03),
            footrotL=(12, 0, 0),
            footrotR=(-12, 0, 0),
            handL=v3(0.11, 1.80, 0.04),
            handR=v3(-0.11, 1.80, 0.04),
            elbowL=v3(1, 0.0, 0.25),
            elbowR=v3(-1, 0.0, 0.25),
            palmL=((-0.7, 0.35, -0.2), (-0.35, -0.9, 0)),
            palmR=((0.7, 0.35, -0.2), (0.35, -0.9, 0)),
            curlL=0.2,
            curlR=0.2,
        ),
        o,
    )


UPP = dict(elbowL=v3(1, -0.2, 0.2), elbowR=v3(-1, -0.2, 0.2))
CAST["fan0"] = lambda o: fan(
    "fan0",
    dict(
        chest=(0, -4, 0),
        handL=v3(0.42, 2.02, 0.12),
        handR=v3(-0.42, 2.04, 0.12),
        palmL=((0, 1, 0), (0, 0, 1)),
        palmR=((0, 1, 0), (0, 0, 1)),
        **UPP,
    ),
    o,
)
CAST["fan1"] = lambda o: fan(
    "fan1",
    dict(
        chest=(4, 6, 0),
        handL=v3(0.10, 1.36, 0.36),
        handR=v3(-0.06, 1.34, 0.36),
        elbowL=v3(1, -0.5, 0),
        elbowR=v3(-1, -0.5, 0),
    ),
    o,
)
CAST["fan2"] = lambda o: fan(
    "fan2",
    dict(
        chest=(-8, 0, 0),
        handR=v3(-0.30, 2.10, 0.2),
        handL=v3(0.30, 1.02, 0.16),
        palmR=((0, 1, 0), (0, 0, 1)),
        elbowL=v3(1, -0.4, -0.4),
        elbowR=v3(-1, 0, 0),
    ),
    o,
)
CAST["fan3"] = lambda o: fan(
    "fan3",
    dict(
        chest=(0, 8, 0),
        head=(0, 6, 0),
        handL=v3(0.12, 1.62, 0.16),
        handR=v3(-0.12, 1.62, 0.16),
        elbowL=v3(1, -0.6, 0.1),
        elbowR=v3(-1, -0.6, 0.1),
        curlL=0.5,
        curlR=0.5,
    ),
    o,
)


# ---- the hero who takes the kick: the same player in every frame, number 10, one pose per beat
HERO = 4
OPEN = 0.12
POSES = dict(
    # weight forward, arms loose, eyes on the corner
    hero_ready=dict(
        pelvis=v3(0, 0.94, 0),
        hips=(-6, 6, 0),
        chest=(-2, 9, 0),
        head=(-8, 2, 0),
        footL=v3(0.19, 0.078, 0.10),
        footR=v3(-0.19, 0.078, -0.12),
        footrotL=(12, 0, 0),
        footrotR=(-16, 0, 0),
        kneeL=v3(0.2, 0, 1),
        kneeR=v3(-0.2, 0, 1),
        handL=v3(0.40, 0.92, 0.05),
        handR=v3(-0.40, 0.92, 0.05),
        elbowL=v3(0.7, 0, -1),
        elbowR=v3(-0.7, 0, -1),
        palmL=((0.12, -1, 0.15), (-1, -0.1, 0.1)),
        palmR=((-0.12, -1, 0.15), (1, -0.1, 0.1)),
        curlL=0.3,
        curlR=0.3,
    ),
    # planted beside the ball, the kicking leg drawn right back
    hero_back=dict(
        pelvis=v3(0.02, 0.90, -0.02),
        hips=(-30, 10, 5),
        chest=(16, 12, 4),
        head=(-6, 18, 0),
        footL=v3(0.10, 0.078, 0.12),
        footR=v3(-0.26, 0.56, -0.62),
        footrotL=(4, 0, 0),
        footrotR=(-24, 82, 0),
        kneeL=v3(0.05, 0, 1),
        kneeR=v3(-0.25, -0.35, 1),
        handL=v3(0.70, 1.36, 0.16),
        handR=v3(-0.46, 1.08, -0.36),
        elbowL=v3(0.1, -1, -0.5),
        elbowR=v3(-0.6, 0.1, -1),
        palmL=((0.95, 0.2, 0.2), (0, -1, 0.1)),
        palmR=((-0.6, -0.6, -0.5), (0.4, -0.8, 0.3)),
        curlL=OPEN,
        curlR=0.3,
    ),
    # through the ball and up, on the toes of the standing foot
    hero_follow=dict(
        pelvis=v3(0.05, 0.95, 0.06),
        hips=(26, -12, 6),
        chest=(-18, 6, 6),
        head=(-10, -4, 0),
        footL=v3(0.12, 0.125, -0.10),
        footR=v3(-0.36, 0.74, 0.76),
        footrotL=(6, 26, 0),
        footrotR=(16, -12, 0),
        kneeL=v3(0.1, 0, 1),
        kneeR=v3(-0.6, 1, 0.5),
        handL=v3(0.44, 1.26, 0.42),
        handR=v3(-0.68, 1.30, -0.22),
        elbowL=v3(0.8, -0.8, -0.2),
        elbowR=v3(-0.1, -1, -0.5),
        palmL=((0.2, 0.2, 1), (-0.4, -1, 0.1)),
        palmR=((-0.95, 0.1, -0.25), (0, -1, 0.1)),
        curlL=0.2,
        curlR=OPEN,
    ),
    # landed, still leaning after it, watching
    hero_watch=dict(
        pelvis=v3(0.02, 0.88, 0.04),
        hips=(14, 12, 0),
        chest=(4, 16, 0),
        head=(-14, -6, 0),
        footL=v3(0.17, 0.11, -0.34),
        footR=v3(-0.14, 0.078, 0.30),
        footrotL=(12, 24, 0),
        footrotR=(-6, 0, 0),
        kneeL=v3(0.15, 0, 1),
        kneeR=v3(-0.1, 0.1, 1),
        handL=v3(0.56, 1.06, 0.12),
        handR=v3(-0.56, 1.08, 0.10),
        elbowL=v3(0.7, 0, -1),
        elbowR=v3(-0.7, 0, -1),
        palmL=((0.4, -0.6, 0.5), (-0.7, -0.7, 0)),
        palmR=((-0.4, -0.6, 0.5), (0.7, -0.7, 0)),
        curlL=0.25,
        curlR=0.25,
    ),
    # both arms up as it goes in
    hero_arms=dict(
        pelvis=v3(0, 0.95, 0),
        hips=(0, -2, 0),
        chest=(0, -10, 0),
        head=(0, -14, 0),
        footL=v3(0.24, 0.078, 0.06),
        footR=v3(-0.24, 0.078, -0.06),
        footrotL=(20, 0, 0),
        footrotR=(-20, 0, 0),
        kneeL=v3(0.2, 0, 1),
        kneeR=v3(-0.2, 0, 1),
        handL=v3(0.56, 1.98, 0.02),
        handR=v3(-0.56, 2.0, 0.02),
        elbowL=v3(1, -0.4, 0.2),
        elbowR=v3(-1, -0.4, 0.2),
        palmL=((0.35, 1, 0), (0, 0, 1)),
        palmR=((-0.35, 1, 0), (0, 0, 1)),
        curlL=1.0,
        curlR=1.0,
    ),
    # hands on head
    hero_heads=dict(
        pelvis=v3(0, 0.96, 0),
        chest=(0, -2, 0),
        head=(0, 14, 0),
        footL=v3(0.15, 0.078, 0.02),
        footR=v3(-0.15, 0.078, -0.03),
        footrotL=(12, 0, 0),
        footrotR=(-12, 0, 0),
        handL=v3(0.11, 1.80, 0.04),
        handR=v3(-0.11, 1.80, 0.04),
        elbowL=v3(1, 0.0, 0.25),
        elbowR=v3(-1, 0.0, 0.25),
        palmL=((-0.7, 0.35, -0.2), (-0.35, -0.9, 0)),
        palmR=((0.7, 0.35, -0.2), (0.35, -0.9, 0)),
        curlL=0.2,
        curlR=0.2,
    ),
)
for hero_name, hero_pose in POSES.items():
    CAST[hero_name] = lambda o, n=hero_name, q=hero_pose: footballer(n, HERO, q, o)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    out, names = a[0], a[1:] or list(CAST)
    import re, time

    todo = [n for n in CAST if any(re.fullmatch(x, n) for x in names)]
    for n in todo:
        t = time.time()
        CAST[n](out)
        print("BUILT", n, round(time.time() - t, 1), flush=True)
