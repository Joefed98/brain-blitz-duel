"""
The cast of the Sports mockups: python people.py <out dir> [--quick] [name …]

--quick skips the cloth and the occlusion bake (pose checks). Each person is one .glb: a posed mesh per material.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy  # noqa: F401  (first: it brings mathutils)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFont

import body as B
import dress as D
import gear as G
from dress import M, hexc, mix, step

TMP = os.environ.get("TEXDIR", "/tmp/sports-tex")
os.makedirs(TMP, exist_ok=True)
QUICK = "--quick" in sys.argv
FONT = os.environ.get("ARCHIVO", "")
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


def grip(point, along, f, palm_sign):
    """A hand closed round a bar at `point` running `along`; f: wrist to knuckles. Returns (wrist, palm frame)."""
    d = n_(along)
    f = np.asarray(f, float)
    f = n_(f - d * (f @ d))
    p = n_(np.cross(d, f)) * palm_sign
    return np.asarray(point, float) - f * 0.088 - p * 0.026, (f, p)


# ------------------------------------------------------------------ assembling one athlete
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
        img, _ = D.skin_tex(p, L["tone"], L["hairc"], L["beard"], 0.85 if L["style"] in ("fade", "crop") else 0.0)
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


COL = dict(trim="#10131C", jz_frame="#16286B", jz_disc="#111A3C", jz_collar="#0C1430", cap="#12204E", skin="#C98F6B", shirt="#D0102A", shorts="#F2F3F6", sock="#D0102A", shoe="#15171E", sole="#E8E8E8", hair="#20140D", eye="#DAD5CF", iris="#2B1A10", glove="#F4F6FA", pants="#E9EAEE", belt="#15171E", helmet="#12204E", brim="#12204E", mitt="#7A4420", bat="#C99A5B", grip="#1A1A1E", suit="#FFFFFF", visor="#0B0E16", frame="#12141C", carbon="#14161B", tape="#0D0E12", tyre="#101114", disc="#171A22", chrome="#C8CDD6", jz_shell="#13235C", jz_visor="#22D3F5", jz_gold="#F5B417", jz_cyan="#38E1F6", jz_cape="#F6B51C", jz_boot="#14235A", jz_suit="#FFFFFF", ski="#16224E", binding="#1B1D24", pole="#C7CCD6", steel="#C9CED8")
ROUGH = dict(skin=0.52, shirt=0.72, shorts=0.72, hair=0.6, eye=0.12, iris=0.08, helmet=0.18, visor=0.08, chrome=0.22, steel=0.25, jz_shell=0.16, jz_visor=0.06, jz_gold=0.26, jz_cyan=0.2, bat=0.32, disc=0.3, frame=0.22, carbon=0.4, shoe=0.35)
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
            settled = [tidy(p, m, p.skin(pose, m.v, m.w), v) for (m, _, _), v in zip(cloth, settled)]
        for i in range(1, len(cloth)):  # the shirt lies over the shorts
            if cloth[i][0].mat == "pants":
                continue
            out_ = push_out(settled[i], settled[0], cloth[0][0].f, 0.007)
            lift = np.linalg.norm(out_ - settled[i], axis=1)
            nrm = D.normals(settled[i], cloth[i][0].f)
            for _ in range(3):  # the lift spreads, so the band beneath never tears the shirt
                lift = np.maximum(lift, D.smooth(np.repeat(lift[:, None], 3, 1), cloth[i][0], 6, 0.5)[:, 0])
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
        o.data.materials.append(D.material(m.mat, tuple(np.array(hexc(COL.get(m.mat, "#888888"))) ** 2.2), ROUGH.get(m.mat, 0.6), METAL.get(m.mat, 0.0), textures.get(m.mat)))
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
    arm = m.w[:, [k for k, n in enumerate(b.order) if n.startswith(("upperarm", "lowerarm", "shoulder"))]].sum(1)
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
        skin, _ = skin_part(p, 0, lambda r, c, s_: r in ("spine", "clavicle", "shoulder", "pelvis", "upperarm", "upperleg", "lowerleg", "foot") or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) < 0.8), "fan")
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
        socks = D.layer(p, lambda r, c, _: r in ("lowerleg", "foot") and 0.075 < c[1] < 0.475 * hh and c[2] < 0.075, 0.005, "sock")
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
            gl = D.layer(p, lambda r, c, s_: r == "hand" or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) > 0.80), 0.0095, "glove", 3)
            fx.append(gl)
        pj = np.clip((j.v[:, 1] - topy + 0.012) / 0.03, 0, 1) * (np.abs(j.v[:, 0]) < 0.12)
        ps = np.clip((s.v[:, 1] - 1.01) / 0.02, 0, 1)
        _cache[k] = (fx, [(s, ps, 1.0), (j, pj, 0.8)], {"skin": tex})
    fx, cl, tx = _cache[k]
    assemble(name, p, pose, fx, cl, textures=tx, out=out)


def ballplayer(name, look, pose, out, hat="cap", hard=(), glove=None, gloves=False, height=1.85):
    p = person(look, height)
    k = ("hr", look, hat, gloves)
    if k not in _cache:
        hh = p.height / 1.82
        j = D.jersey(p, 0.013, 1.062, 0.86)
        s = D.bottoms(p, 0.115, 1.095, 0.017, 0.05, mat="pants", taper=0.036)
        topy = 1.505 * hh

        def cover(r, c, s_):
            R = p.rest[s_]
            if r in ("spine", "clavicle", "shoulder", "pelvis"):
                return c[1] < topy - 0.05
            if r == "upperarm":
                return D.limb_t(p, c, R["sh"], R["el"]) < 0.62
            if r in ("upperleg", "lowerleg", "foot"):
                return True
            return r == "hand" and gloves

        sk, tex = skin_part(p, look, cover, "hr")
        under = D.layer(p, lambda r, c, s_: r in ("lowerleg", "foot") and 0.075 < c[1] < 0.3 and c[2] < 0.075, 0.004, "sock")
        fx = [sk, under] + feet(p, studs=False) + D.eyes(p)
        fx += G.batting_helmet(p) if hat == "helmet" else G.batting_helmet(p, cap=True)
        # the hair that shows below a cap
        h = D.hair(p, "fade")[0]
        ye = p.head["eye.L"][1] + 0.03
        h.f = [f for f in h.f if h.v[f][:, 1].max() < ye]
        h.uv = None
        fx.append(h)
        if gloves:
            fx.append(D.layer(p, lambda r, c, s_: r == "hand" or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) > 0.86), 0.004, "glove", 1))
        pj = np.clip((j.v[:, 1] - topy + 0.012) / 0.03, 0, 1) * (np.abs(j.v[:, 0]) < 0.12)
        pj = np.maximum(pj, np.clip((1.10 - j.v[:, 1]) / 0.02, 0, 1) * (np.abs(j.v[:, 0]) < 0.3))  # tucked in
        ps = np.maximum(np.clip((s.v[:, 1] - 1.03) / 0.02, 0, 1), np.clip((0.15 - s.v[:, 1]) / 0.02, 0, 1))
        # a belt round the waist, over the tucked shirt
        belt = waistband(s, 1.068, 0.021)
        fx.append(belt)
        _cache[k] = (fx, [(j, pj, 0.9), (s, ps, 0.9)], {"skin": tex})
    fx, cl, tx = _cache[k]
    hard = list(hard)
    if glove:
        G_, pos = p.solve(pose)
        s_ = glove
        R = G_[f"wrist.{s_}"]
        hard += G.mitt(p, s_, (pos[f"wrist.{s_}"], R @ p.rest[s_]["f"], R @ p.rest[s_]["p"]))
    assemble(name, p, pose, fx, cl, hard, tx, out)


def judge(name, look, pose, out, height=1.80):
    """The bell judge at the riders' standard: a tucked polo, pressed trousers with a belt, shoes, a full head of hair and a face."""
    p = person(look, height)
    hh = p.height / 1.82
    j = D.jersey(p, 0.012, 1.062, 0.62)
    s = D.bottoms(p, 0.088, 1.095, 0.014, 0.06, mat="pants", taper=0.03)
    topy = 1.505 * hh

    def cover(r, c, s_):
        R = p.rest[s_]
        if r in ("spine", "clavicle", "shoulder", "pelvis"):
            return c[1] < topy - 0.05
        if r == "upperarm":
            return D.limb_t(p, c, R["sh"], R["el"]) < 0.40
        return r in ("upperleg", "lowerleg", "foot")

    sk, tex = skin_part(p, look, cover, "judge")
    collar = D.layer(p, lambda r, c, s_: r in ("spine", "neck", "head", "clavicle") and topy - 0.012 < c[1] < topy + 0.030, 0.011, "trim", 2)
    fx = [sk, collar, waistband(s, 1.068, 0.021)] + feet(p) + D.eyes(p) + D.hair(p, LOOKS[look]["style"])
    pj = np.clip((j.v[:, 1] - topy + 0.012) / 0.03, 0, 1) * (np.abs(j.v[:, 0]) < 0.12)
    pj = np.maximum(pj, np.clip((1.10 - j.v[:, 1]) / 0.02, 0, 1) * (np.abs(j.v[:, 0]) < 0.3))
    ps = np.maximum(np.clip((s.v[:, 1] - 1.03) / 0.02, 0, 1), np.clip((0.12 - s.v[:, 1]) / 0.02, 0, 1))
    assemble(name, p, pose, fx, [(j, pj, 0.9), (s, ps, 0.9)], textures={"skin": tex}, out=out)


def waistband(s, y, h):
    """A belt drawn round the trousers' own waist."""
    sel = np.abs(s.v[:, 1] - y) < 0.022
    q, th = s.v[sel], np.arctan2(s.v[sel][:, 2], s.v[sel][:, 0])
    n, v, w = 48, [], []
    for lv in (-1, 1):
        for i in range(n):
            a = 2 * np.pi * i / n
            d = np.abs((th - a + np.pi) % (2 * np.pi) - np.pi)
            k = np.argsort(d)[:6]
            rad = np.hypot(q[k][:, 0], q[k][:, 2]).max() + 0.007
            v.append([rad * np.cos(a), y + lv * h, rad * np.sin(a)])
            w.append(s.w[sel][k[0]])
    f = [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
    return M(np.array(v), f, None, np.array(w), "belt")


# ------------------------------------------------------------------ painted suits
def text_img(s, size=256):
    im = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, int(size * 0.86)) if FONT else ImageFont.load_default(int(size * 0.86))
    x0, y0, x1, y1 = d.textbbox((0, 0), s, font=f)
    d.text(((size - (x1 - x0)) / 2 - x0, (size - (y1 - y0)) / 2 - y0), s, font=f, fill=255)
    return np.asarray(im) / 255.0


BOLT = [(0.62, 0.0), (0.16, 0.56), (0.45, 0.56), (0.30, 1.0), (0.86, 0.38), (0.55, 0.38), (0.84, 0.0)]


def bolt_img(size=512):
    im = Image.new("L", (size, size), 0)
    ImageDraw.Draw(im).polygon([(x * size, y * size) for x, y in BOLT], fill=255)
    return np.asarray(im) / 255.0


def decal(P, N, ok, im, cx, cy, w, h, front=True):
    """How much of a flat picture lands on each texel, projected from the front or the back (rest pose)."""
    x = P[..., 0] if front else -P[..., 0]
    u = (cx - x) / w + 0.5 if not front else (x * -1 + cx) / w + 0.5
    u = 1 - u if front else 1 - u
    t = (cy - P[..., 1]) / h + 0.5
    s = im.shape[0]
    inside = ok & (u > 0) & (u < 1) & (t > 0) & (t < 1) & ((N[..., 2] > 0.1) if front else (N[..., 2] < -0.1))
    r = np.zeros(P.shape[:2])
    r[inside] = im[(t[inside] * (s - 1)).astype(int), (u[inside] * (s - 1)).astype(int)]
    return r


def limb_coords(p, P, reg):
    """t along each limb segment and the angle-free side measures used by the suit seams."""
    s = np.where(P[..., 0] > 0, 1.0, -1.0)
    Q = P * np.stack([s, np.ones_like(s), np.ones_like(s)], -1)
    R = p.rest["L"]
    f = lambda a, c: ((Q - a) @ (c - a)) / ((c - a) @ (c - a))
    return Q, dict(ua=f(R["sh"], R["el"]), fa=f(R["el"], R["wr"]), th=f(R["hip"], R["knee"]), sh=f(R["knee"], R["ankle"])), R


def suit_joulz(p, size=2048):
    path = f"{TMP}/jz-suit.jpg"
    orm = f"{TMP}/jz-orm.png"
    if os.path.exists(path) and os.path.exists(orm):
        return path
    P, N, reg, ok = D.posmap(p, size)
    Q, t, R = limb_coords(p, P, reg)
    navy, deep, gold = hexc("#1B2F78"), hexc("#0C1430"), hexc("#F7B51B")
    img = np.zeros((size, size, 3)) + navy
    x, y, z = Q[..., 0], Q[..., 1], Q[..., 2]
    arm, leg, tor = np.isin(reg, ["upperarm", "lowerarm", "shoulder"]), np.isin(reg, ["upperleg", "lowerleg"]), np.isin(reg, ["spine", "pelvis", "clavicle", "shoulder", "neck"])
    g = np.zeros((size, size))
    # dark flexible panels: inner arm and leg, elbows, knees, flanks
    d = np.zeros((size, size))
    d = np.maximum(d, leg * step(0.10, 0.13, t["th"]) * step(0.004, -0.004, x - (R["hip"][0] + (R["knee"][0] - R["hip"][0]) * t["th"]) + 0.012) * (t["sh"] < 0))
    kn = np.sqrt((x - R["knee"][0]) ** 2 * 0.6 + (y - R["knee"][1]) ** 2)
    d = np.maximum(d, leg * step(0.062, 0.056, kn))
    d = np.maximum(d, arm * step(0.050, 0.045, np.linalg.norm(Q - R["el"], axis=-1)))
    d = np.maximum(d, tor * step(0.112, 0.120, x) * (y < 1.33) * (y > 1.06))
    img = mix(img, deep, d)
    line = lambda v, w: step(w, w * 0.6, np.abs(v))
    # gold piping: outside of the legs and arms, edge of the flank panels, collar
    zleg = np.where(t["sh"] < 0, R["hip"][2] + (R["knee"][2] - R["hip"][2]) * t["th"], R["knee"][2] + (R["ankle"][2] - R["knee"][2]) * t["sh"])
    g = np.maximum(g, leg * line(z - zleg - 0.012, 0.0075) * (N[..., 0] * np.sign(P[..., 0]) > 0) * (t["th"] > 0.02))
    a0 = np.where(t["fa"] < 0, 0, 1)
    ax = np.where(a0[..., None] == 0, R["sh"] + np.clip(t["ua"], 0, 1)[..., None] * (R["el"] - R["sh"]), R["el"] + np.clip(t["fa"], 0, 1)[..., None] * (R["wr"] - R["el"]))
    g = np.maximum(g, arm * line((Q - ax)[..., 2], 0.007) * (N[..., 1] > 0.2) * (t["ua"] > 0.05))
    g = np.maximum(g, tor * line(x - 0.116, 0.0042) * (y < 1.33) * (y > 1.06))
    # belt, cuffs, shin and knee bands
    g = np.maximum(g, tor * line(y - 1.045, 0.024))
    g = np.maximum(g, (reg == "lowerarm") * line(t["fa"] - 0.80, 0.075))
    g = np.maximum(g, (reg == "lowerleg") * line(t["sh"] - 0.72, 0.045))
    g = np.maximum(g, (reg == "upperarm") * line(t["ua"] - 0.38, 0.045))
    # hands and boots
    img = mix(img, deep, 1.0 * np.isin(reg, ["hand"]))
    img = mix(img, deep, 1.0 * ((reg == "foot") | ((reg == "lowerleg") & (t["sh"] > 0.77))))
    bolt = decal(P, N, ok, bolt_img(), 0.0, 1.30, 0.20, 0.235, True)
    rim = decal(P, N, ok, bolt_img(), 0.0, 1.30, 0.225, 0.262, True)
    img = mix(img, deep, rim)
    g = np.maximum(g, bolt)
    img = mix(img, gold, g)
    buckle = tor * line(y - 1.045, 0.018) * (np.abs(P[..., 0]) < 0.026) * (N[..., 2] > 0.2)
    img = mix(img, deep, buckle)
    D.save_tex(img, path, 92)
    o = np.zeros((size, size, 3))
    o[..., 0] = 1
    o[..., 1] = 0.46 - 0.18 * g + 0.2 * d
    o[..., 2] = 0.75 * g
    Image.fromarray((np.clip(o[::-1], 0, 1) * 255).astype(np.uint8)).resize((1024, 1024)).save(orm)
    return path


RIVALS = {"red": ("#D8142E", "#FFFFFF", "1"), "blue": ("#1557D6", "#FFD23A", "2"), "green": ("#0F9D4E", "#FFFFFF", "3"), "purple": ("#6A2BC4", "#F7A8E0", "4"), "white": ("#EEF1F6", "#E5203A", "5")}


def suit_rival(p, key, size=1024):
    path = f"{TMP}/suit-{key}.jpg"
    if os.path.exists(path):
        return path
    main, acc, num = RIVALS[key]
    main, acc, dark = hexc(main), hexc(acc), hexc("#10131C")
    P, N, reg, ok = D.posmap(p, size)
    Q, t, R = limb_coords(p, P, reg)
    x, y = Q[..., 0], Q[..., 1]
    img = np.zeros((size, size, 3)) + main
    leg = np.isin(reg, ["upperleg", "lowerleg", "pelvis"])
    tor = np.isin(reg, ["spine", "clavicle", "shoulder", "pelvis", "neck"])
    img = mix(img, dark, step(1.02, 1.0, y) * (leg | tor))
    img = mix(img, acc, tor * step(0.020, 0.014, np.abs(y - 1.045)))
    img = mix(img, dark, tor * step(0.115, 0.122, x) * step(1.29, 1.27, y))
    img = mix(img, acc, (reg == "upperleg") * step(0.05, 0.04, np.abs(t["th"] - 0.60)))
    img = mix(img, acc, (reg == "upperarm") * step(0.06, 0.045, np.abs(t["ua"] - 0.62)))
    img = mix(img, main, (reg == "lowerarm") * 1.0)
    white = np.array([1.0, 1, 1]) if key != "white" else hexc("#10131C")
    box = decal(P, N, ok, text_img(num), 0.0, 1.235, 0.19, 0.19, False)
    img = mix(img, white, box)
    D.save_tex(img, path, 90)
    return path


def lycra(p, pred, mat, off=0.003):
    """Tight fabric: the body smoothed of its small detail, a hair off the skin."""
    m = D.layer(p, pred, 0, mat, 0)
    n, edge, bn = topo = D.neighbours(m)
    tor = np.clip((m.v[:, 1] - 0.98) / 0.05, 0, 1) * (np.abs(m.v[:, 0]) < 0.2)
    v = D.smooth(m.v, m, 14, 0.5, hold=np.clip(0.12 + tor, 0, 1), topo=topo)
    m.v = v + D.normals(v, m.f) * (off + 0.004 * tor)[:, None] if np.ndim(off) else v + D.normals(v, m.f) * (off + 0.003 * tor[:, None])
    m.rest = m.v.copy()
    return m


def hem(m, where, n=36, r=0.0052):
    """Squares off an opening of a tight garment and binds it with a band: the collar, or a leg's gripper."""
    cnt = {}
    for f in m.f:
        for i, a in enumerate(f):
            e = tuple(sorted((a, f[(i + 1) % len(f)])))
            cnt[e] = cnt.get(e, 0) + 1
    ed = np.array(sorted({i for e, c in cnt.items() if c == 1 for i in e}))
    v = m.v[ed]
    sel = v[:, 1] > 1.44 if where == "neck" else (v[:, 1] < 0.78) & ((v[:, 0] > 0) == (where == "L"))
    sel &= np.abs(v[:, 0]) < 0.4
    ed = ed[sel]
    v = m.v[ed]
    c = v.mean(0)
    a = np.arctan2(v[:, 2] - c[2], v[:, 0] - c[0])
    o = np.argsort(a)
    A, V = a[o], v[o]
    f2 = lambda q, k: np.interp(q, np.r_[A - 2 * np.pi, A, A + 2 * np.pi], np.tile(V[:, k], 3))  # noqa: E731
    pl = np.linalg.lstsq(np.c_[V[:, 0] - c[0], V[:, 2] - c[2], np.ones(len(V))], V[:, 1], rcond=None)[0]
    Q = np.linspace(-np.pi, np.pi, n, endpoint=False)
    P = np.array([[np.mean([f2(q + d, 0) for d in (-0.2, -0.1, 0, 0.1, 0.2)]), 0, np.mean([f2(q + d, 2) for d in (-0.2, -0.1, 0, 0.1, 0.2)])] for q in Q])
    P[:, 1] = c[1] + pl[0] * (P[:, 0] - c[0]) + pl[1] * (P[:, 2] - c[2])
    m.v[ed, 1] = c[1] + pl[0] * (v[:, 0] - c[0]) + pl[1] * (v[:, 2] - c[2])
    m.rest = m.v.copy()
    out = P - np.array([c[0], 0, c[2]]) * [1, 0, 1]
    out[:, 1] = 0
    P = P + out / np.linalg.norm(out, axis=1)[:, None] * 0.002
    t = G.tube(P, r, "trim", 10, closed=True, ell=((0, 1, 0), 2.0))
    near = [int(ed[np.argmin(np.linalg.norm(m.v[ed] - q, axis=1))]) for q in np.repeat(P, 10, 0)]
    return M(t.v, t.f, None, m.w[near], "trim")


def rider(name, look, pose, phase, out, colour):
    p = person(look, 1.80, 0.75)
    k = ("sl", look)
    if k not in _cache:
        body = lycra(p, lambda r, c, s_: r in ("spine", "clavicle", "shoulder", "pelvis", "upperarm", "upperleg") and not (r == "upperleg" and c[1] < 0.68) or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) < 0.86) or (r == "neck" and c[1] < 1.535), "suit")
        trims = [hem(body, q) for q in ("neck", "L", "R")]
        cover = lambda r, c, s_: (r in ("spine", "clavicle", "shoulder", "pelvis", "upperarm", "neck") and c[1] < 1.505) or (r == "upperleg" and c[1] > 0.672) or r == "hand" or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) < 0.8) or (r in ("foot", "lowerleg") and c[1] < 0.13)
        sk, tex = skin_part(p, look, cover, "sl")
        gl = D.layer(p, lambda r, c, s_: r == "hand" or (r == "lowerarm" and D.limb_t(p, c, p.rest[s_]["el"], p.rest[s_]["wr"]) > 0.84), 0.003, "glove", 1)
        sock = D.layer(p, lambda r, c, s_: r in ("foot", "lowerleg") and c[1] < 0.20, 0.003, "sock", 1)
        _cache[k] = ([body, sk, gl, sock] + trims + feet(p) + D.eyes(p) + G.aero_helmet(p), {"skin": tex})
    fx, tx = _cache[k]
    bk, _ = G.bike(phase)
    assemble(name, p, pose, fx, (), bk, {**tx, "suit": suit_rival(p, colour)}, out)


def joulz(name, pose, out, hard=(), cape=None, boots="run", dia=0.43, height=1.78):
    p = person(0, height, 0.85)
    k = ("jz", boots, dia)
    if k not in _cache:
        body = lycra(p, lambda r, c, s_: r != "head" and not (r == "neck" and c[1] > 1.56), "jz_suit")
        fx = [body] + G.joulz_helmet(p, dia)
        fx.append(D.layer(p, lambda r, c, s_: r in ("neck", "head") and 1.47 < c[1] < 1.62, 0.004, "jz_collar", 2))
        if boots == "ski":
            fx += G.ski_boot(p, "L", None) + G.ski_boot(p, "R", None)
        else:
            sh = [m.copy() for m in feet(p)]
            for m in sh:
                m.mat = "jz_boot" if m.mat == "shoe" else "jz_gold"
            fx += sh
            for s_ in "LR":  # the sheet's gold toecaps
                a = p.rest[s_]["ankle"]
                toe = [m for m in feet(p) if m.mat == "shoe" and np.sign(m.v[:, 0].mean()) == np.sign(a[0])][0]
                sel = [f for f in toe.f if toe.v[f][:, 2].mean() > a[2] + 0.125]
                used = sorted({i for f in sel for i in f})
                ix = {v: i for i, v in enumerate(used)}
                nn = D.normals(toe.v, toe.f)
                fx.append(M(toe.v[used] + nn[used] * 0.004, [[ix[i] for i in f] for f in sel], None, toe.w[used], "jz_gold"))
        _cache[k] = fx
    fx = list(_cache[k])
    hard = list(hard)
    if cape:
        i = [int(np.argmin(np.linalg.norm(p.V[:13380] - q, axis=1))) for q in (v3(0.135, 1.475, -0.075), v3(-0.135, 1.475, -0.075))]
        s = p.skin(pose, p.V[i], B.base().W[i])
        hard.append(G.cape(s[0], s[1], **cape))
    suit = suit_joulz(p)
    assemble(name, p, pose, fx, (), hard, {"jz_suit": suit, "jz_cape": cape_tex()}, out)


def cape_tex():
    path = f"{TMP}/jz-cape.jpg"
    if not os.path.exists(path):
        s = 1024
        yy, xx = np.mgrid[0:s, 0:s] / s
        g = mix(np.zeros((s, s, 3)) + hexc("#FFC22E"), hexc("#EE9512"), 0.75 * yy)
        edge = np.clip((np.abs(xx - 0.5) - 0.468) / 0.008, 0, 1)
        g = mix(g, hexc("#C9560E"), edge)
        im = Image.fromarray((bolt_img(512) * 255).astype(np.uint8))
        for scale, col in ((1.12, "#D9780C"), (1.0, "#FFE58A")):
            w, h = int(430 * scale), int(400 * scale)
            a = np.zeros((s, s))
            b = np.asarray(im.resize((w, h))) / 255.0
            y0, x0 = int(440 - h / 2), int(512 - w / 2)
            a[y0 : y0 + h, x0 : x0 + w] = b
            g = mix(g, hexc(col), a)
        D.save_tex(g[::-1], path, 90)
    return path


# ------------------------------------------------------------------ the poses
CAST = {}


def cast(name):
    def w(fn):
        CAST[name] = fn
        return fn
    return w


def low_hands(sp=0.17, lean=4, look=0, drop=0.0):
    return dict(pelvis=v3(0, 0.955 - drop, -0.02), hips=(0, 3, 0), chest=(0, lean + 2, 0), head=(look, 4, 0), footL=v3(sp, 0.078, 0.02), footR=v3(-sp, 0.078, -0.02), footrotL=(14, 0, 0), footrotR=(-14, 0, 0), kneeL=v3(0.2, 0, 1), kneeR=v3(-0.2, 0, 1),
                handL=v3(0.055, 0.93 - drop, 0.215), handR=v3(-0.06, 0.95 - drop, 0.185), elbowL=v3(1, 0, -0.35), elbowR=v3(-1, 0, -0.35), palmL=((-0.45, -0.8, 0.25), (-0.15, -0.2, -1)), palmR=((0.5, -0.78, 0.25), (0.15, -0.2, -1)), curlL=0.35, curlR=0.35)


for i, (lk, ld) in enumerate([(0, 6), (1, -4), (2, 3), (3, -8), (5, 0)]):
    CAST[f"wall{i}"] = lambda o, n=f"wall{i}", lk=lk, ld=ld, i=i: footballer(n, lk, low_hands(0.15 + 0.012 * i, 3.6 + i, ld, 0.004 * i), o)


def wall_jump(k):
    P = low_hands()
    up = 0.36
    for q in ("pelvis", "handL", "handR"):
        P[q] = P[q] + v3(0, up, 0)
    P.update(footL=v3(0.13, 0.30 + 0.05 * k, -0.24), footR=v3(-0.12, 0.27, -0.16 - 0.05 * k), footrotL=(6, 48, 0), footrotR=(-6, 42, 0), chest=(0, -3, 0), head=(8 * (k - 1), -14, 0))
    return P


for i, lk in enumerate([0, 1, 2, 3]):
    CAST[f"jump{i}"] = lambda o, n=f"jump{i}", lk=lk, i=i: footballer(n, lk, wall_jump(i % 3), o)


@cast("keeper_ready")
def _(o):
    footballer("keeper_ready", 5, dict(pelvis=v3(0, 0.80, -0.10), hips=(0, 24, 0), chest=(0, 30, 0), head=(0, 6, 0), footL=v3(0.34, 0.085, 0.0), footR=v3(-0.34, 0.085, 0.0), footrotL=(22, 6, 0), footrotR=(-22, 6, 0), kneeL=v3(0.55, 0, 1), kneeR=v3(-0.55, 0, 1), handL=v3(0.50, 1.02, 0.40), handR=v3(-0.50, 1.02, 0.40), elbowL=v3(0.8, -0.6, -0.5), elbowR=v3(-0.8, -0.6, -0.5), palmL=((0.25, 0.45, 0.85), (-0.35, -0.6, 0.7)), palmR=((-0.25, 0.45, 0.85), (0.35, -0.6, 0.7)), curlL=0.18, curlR=0.18), o, True, 1.90)


def dive(reach=1.0, y=1.25, tilt=68):
    """Full stretch to their left (+x), both hands to the ball."""
    ax = B.rot(0, 0, tilt) @ v3(0, 1, 0)  # along the body
    pv = v3(0.55, y, 0)
    sd = v3(ax[1], -ax[0], 0)
    ch = pv + ax * 0.5
    return dict(pelvis=pv, hips=(0, 4, tilt - 8), chest=(6, -6, tilt + 6), head=(12, -8, tilt - 4), footL=pv - ax * 0.82 + sd * 0.16 + v3(0, 0, -0.10), footR=pv - ax * 0.74 - sd * 0.22 + v3(0, 0, -0.22), footrotL=(0, 55, tilt - 10), footrotR=(0, 62, tilt - 20), kneeL=v3(0.1, 0.1, 1), kneeR=v3(0, 0.2, 1),
                handL=ch + ax * 0.66 + sd * 0.12 + v3(0, 0.02, 0.10), handR=ch + ax * 0.60 - sd * 0.09 + v3(0, 0.04, 0.14), elbowL=sd + v3(0, 0, -0.6), elbowR=-sd + v3(0, 0, -0.6), palmL=(ax + v3(0, 0.1, 0.1), v3(0, 0, 1)), palmR=(ax + v3(0, 0.05, 0.1), v3(0, 0, 1)), curlL=0.12, curlR=0.12)


CAST["keeper_dive"] = lambda o: footballer("keeper_dive", 5, dive(), o, True, 1.90)


@cast("keeper_land")
def _(o):  # stretched along the grass, beaten
    pv = v3(0, 0.20, 0)
    footballer("keeper_land", 5, dict(pelvis=pv, hips=(0, 14, 84), chest=(0, 4, 74), head=(-40, -12, 40), footL=v3(-0.80, 0.10, -0.12), footR=v3(-0.62, 0.22, -0.34), footrotL=(0, 60, 80), footrotR=(0, 60, 70), kneeL=v3(0, 0.1, 1), kneeR=v3(0, 0.7, 1), handL=v3(1.0, 0.09, 0.12), handR=v3(0.62, 0.07, 0.36), elbowL=v3(0, 0.3, -1), elbowR=v3(-0.4, 1, 0.3), palmL=(v3(1, 0, 0.1), v3(0, -1, 0.1)), palmR=(v3(0.6, -0.1, 0.8), v3(0, -1, 0.1)), curlL=0.2, curlR=0.2), o, True, 1.90)


@cast("keeper_knees")
def _(o):  # on the knees, head down, hands on thighs
    footballer("keeper_knees", 5, dict(pelvis=v3(0, 0.40, -0.12), hips=(0, 6, 0), chest=(0, 24, 0), head=(0, 46, 0), footL=v3(0.14, 0.10, -0.30), footR=v3(-0.14, 0.10, -0.30), footrotL=(0, 105, 0), footrotR=(0, 105, 0), kneeL=v3(0.25, -0.35, 1), kneeR=v3(-0.25, -0.35, 1), handL=v3(0.20, 0.40, 0.20), handR=v3(-0.20, 0.40, 0.20), elbowL=v3(1, 0.2, -0.4), elbowR=v3(-1, 0.2, -0.4), palmL=((-0.2, -0.2, 1), (0, -1, -0.1)), palmR=((0.2, -0.2, 1), (0, -1, -0.1)), curlL=0.25, curlR=0.25), o, True, 1.90)


@cast("keeper_claim")
def _(o):  # up on a knee, the ball gathered to the chest, a fist out
    footballer("keeper_claim", 5, dict(pelvis=v3(0, 0.62, 0), hips=(0, 6, 0), chest=(8, 8, 0), head=(0, -8, 0), footL=v3(0.18, 0.085, 0.34), footR=v3(-0.16, 0.12, -0.40), footrotL=(8, 0, 0), footrotR=(-4, 70, 0), kneeL=v3(0.2, 0.4, 1), kneeR=v3(-0.3, -0.6, 0.8), handL=v3(0.15, 0.99, 0.33), handR=v3(-0.42, 1.72, 0.28), elbowL=v3(1, -0.5, -0.3), elbowR=v3(-1, -0.4, 0.2), palmL=((-0.8, 0.15, 0.35), (-0.3, 0.2, -1)), palmR=((0, 1, 0.1), (0.4, 0, 1)), curlL=0.35, curlR=1.0), o, True, 1.90)


@cast("scorer_slide")
def _(o):  # knee slide, arms wide, head back
    footballer("scorer_slide", 4, dict(pelvis=v3(0, 0.46, -0.10), hips=(0, -12, 0), chest=(0, -20, 0), head=(0, -26, 0), footL=v3(0.21, 0.09, -0.42), footR=v3(-0.21, 0.09, -0.42), footrotL=(10, 110, 0), footrotR=(-10, 110, 0), kneeL=v3(0.35, -0.4, 1), kneeR=v3(-0.35, -0.4, 1), handL=v3(0.62, 1.28, 0.02), handR=v3(-0.62, 1.30, 0.02), elbowL=v3(0.2, -1, -0.3), elbowR=v3(-0.2, -1, -0.3), palmL=((0.85, 0.4, 0.2), (0, 0.2, 1)), palmR=((-0.85, 0.4, 0.2), (0, 0.2, 1)), curlL=0.12, curlR=0.12), o)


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
    footballer("mate_leap", 3, dict(pelvis=v3(0, 1.32, 0), hips=(0, -4, 0), chest=(-12, -8, 0), head=(-6, -16, 0), footL=v3(0.12, 0.62, -0.26), footR=v3(-0.12, 0.46, 0.02), footrotL=(0, 60, 0), footrotR=(0, 40, 0), kneeL=v3(0.1, 0.4, 1), handR=v3(-0.24, 2.22, 0.14), elbowR=v3(-1, 0, 0.2), palmR=((0, 1, 0), (0.3, 0, 1)), handL=v3(0.42, 1.42, 0.14), elbowL=v3(0.6, -1, -0.4), curlL=0.9, curlR=1.0), o)


@cast("mate_heads")
def _(o):  # hands on head
    footballer("mate_heads", 1, dict(pelvis=v3(0, 0.96, 0), chest=(0, -2, 0), head=(0, 14, 0), footL=v3(0.15, 0.078, 0.02), footR=v3(-0.15, 0.078, -0.03), footrotL=(12, 0, 0), footrotR=(-12, 0, 0), handL=v3(0.11, 1.80, 0.04), handR=v3(-0.11, 1.80, 0.04), elbowL=v3(1, 0.0, 0.25), elbowR=v3(-1, 0.0, 0.25), palmL=((-0.7, 0.35, -0.2), (-0.35, -0.9, 0)), palmR=((0.7, 0.35, -0.2), (0.35, -0.9, 0)), curlL=0.2, curlR=0.2), o)


# ---- baseball. The batter faces the plate (+z); the pitcher is to their left (+x).
def batter(kind):
    if kind == "stance":
        d = n_(v3(-0.42, 0.80, -0.34))
        kn = v3(-0.17, 1.33, 0.27)
        P = dict(pelvis=v3(-0.05, 0.86, -0.03), hips=(-4, 16, 0), chest=(-16, 20, 0), head=(72, 6, 0), footL=v3(0.36, 0.078, 0.03), footR=v3(-0.38, 0.078, 0.0), footrotL=(24, 0, 0), footrotR=(-4, 0, 0), kneeL=v3(0.15, 0, 1), kneeR=v3(0.05, 0, 1))
        fl, fr = v3(-0.55, 0.0, 0.75), v3(-0.25, 0.1, 0.9)
        wl, pl = grip(kn + d * 0.05, d, v3(-0.75, -0.1, 0.55), 1)
        wr, pr = grip(kn + d * 0.145, d, v3(0.55, 0.45, 0.55), -1)
        P.update(handL=wl, palmL=pl, handR=wr, palmR=pr, elbowL=v3(0.4, -1, 0.35), elbowR=v3(-0.8, -0.35, -0.5))
    elif kind == "swing":
        d = n_(v3(0.30, -0.10, 0.95))
        kn = v3(0.17, 1.02, 0.42)
        P = dict(pelvis=v3(0.08, 0.86, 0.02), hips=(62, 8, 0), chest=(56, 14, -8), head=(46, 24, 0), footL=v3(0.50, 0.078, 0.10), footR=v3(-0.38, 0.15, 0.02), footrotL=(48, 0, 0), footrotR=(52, 44, 0), kneeL=v3(0.6, 0, 1), kneeR=v3(0.75, -0.1, 0.6))
        wl, pl = grip(kn + d * 0.05, d, v3(1, 0.1, 0), 1)
        wr, pr = grip(kn + d * 0.145, d, v3(1, 0.1, 0), -1)
        P.update(handL=wl, palmL=pl, handR=wr, palmR=pr, elbowL=v3(0.5, -0.9, -0.6), elbowR=v3(-0.6, -0.9, -0.1))
    else:  # follow-through, watching it go
        d = n_(v3(-0.35, 0.10, -0.92))
        kn = v3(0.30, 1.50, 0.02)
        P = dict(pelvis=v3(0.12, 0.89, 0.02), hips=(84, 2, 0), chest=(104, -6, 0), head=(80, -14, 0), footL=v3(0.44, 0.078, 0.10), footR=v3(-0.36, 0.17, 0.05), footrotL=(62, 0, 0), footrotR=(78, 56, 0), kneeL=v3(0.9, 0, 0.6), kneeR=v3(1, -0.1, 0.2))
        wl, pl = grip(kn + d * 0.05, d, v3(-0.2, 0.9, 0.1), 1)
        wr, pr = grip(kn + d * 0.145, d, v3(-0.8, 0.5, 0.2), -1)
        P.update(handL=wl, palmL=pl, handR=wr, palmR=pr, elbowL=v3(0.4, 0.2, -0.9), elbowR=v3(0.9, -0.2, 0.6))
    P.update(curlL=1.05, curlR=1.05)
    return P, G.bat(kn, d)


for kd in ("stance", "swing", "follow"):
    def _mk(o, kd=kd):
        P, b = batter(kd)
        ballplayer(f"batter_{kd}", 0, P, o, "helmet", b, gloves=True)
    CAST[f"batter_{kd}"] = _mk


@cast("pitcher_set")
def _(o):
    ballplayer("pitcher_set", 2, dict(pelvis=v3(0, 0.96, 0), hips=(-20, 2, 0), chest=(-20, 4, 0), head=(4, 4, 0), footL=v3(0.12, 0.078, 0.06), footR=v3(-0.12, 0.078, -0.06), footrotL=(4, 0, 0), footrotR=(-40, 0, 0), handL=v3(0.06, 1.24, 0.30), handR=v3(-0.05, 1.23, 0.29), elbowL=v3(0.8, -0.7, -0.2), elbowR=v3(-0.8, -0.7, -0.2), palmL=((-0.4, 0.75, 0.3), (-0.6, -0.1, -0.7)), palmR=((0.3, 0.8, 0.3), (0.8, 0, 0.5)), curlL=0.4, curlR=0.6), o, glove="L", height=1.90)


@cast("pitcher_throw")
def _(o):  # stride out, arm coming through
    ballplayer("pitcher_throw", 2, dict(pelvis=v3(0.0, 0.76, 0.30), hips=(10, 18, 0), chest=(18, 34, 10), head=(0, 10, 0), footL=v3(0.12, 0.078, 0.86), footR=v3(-0.14, 0.17, -0.52), footrotL=(-4, 0, 0), footrotR=(-40, 58, 0), kneeL=v3(0.05, 0.2, 1), kneeR=v3(-0.4, -0.5, 0.7), handR=v3(-0.42, 1.62, 0.74), elbowR=v3(-1, 0.1, -0.2), palmR=((-0.05, 0.75, 0.65), (0.1, -0.5, 0.85)), handL=v3(0.26, 1.02, 0.52), elbowL=v3(0.8, -0.5, -0.8), palmL=((-0.4, 0.5, 0.4), (-0.6, 0.1, -0.7)), curlL=0.5, curlR=0.35), o, glove="L", height=1.90)


@cast("fielder_ready")
def _(o):
    ballplayer("fielder_ready", 1, dict(pelvis=v3(0, 0.76, -0.14), hips=(0, 34, 0), chest=(0, 42, 0), head=(0, 6, 0), footL=v3(0.36, 0.078, 0.02), footR=v3(-0.36, 0.078, -0.02), footrotL=(20, 0, 0), footrotR=(-20, 0, 0), kneeL=v3(0.4, 0, 1), kneeR=v3(-0.4, 0, 1), handL=v3(0.28, 0.72, 0.40), handR=v3(-0.26, 0.72, 0.36), elbowL=v3(0.8, 0.2, -0.6), elbowR=v3(-0.8, 0.2, -0.6), palmL=((0, -0.6, 0.8), (-0.1, 0.5, 0.8)), palmR=((0, -0.4, 0.9), (0.6, -0.4, 0)), curlL=0.2, curlR=0.3), o, glove="L", height=1.86)


@cast("fielder_leap")
def _(o):  # up the wall, glove at full stretch
    ballplayer("fielder_leap", 3, dict(pelvis=v3(0, 1.62, 0), hips=(0, -8, 10), chest=(0, -12, 16), head=(18, -30, 6), footL=v3(0.02, 0.86, -0.30), footR=v3(-0.22, 0.70, 0.04), footrotL=(0, 55, 0), footrotR=(0, 40, 0), kneeL=v3(0.1, 0.3, 1), handL=v3(0.56, 2.72, 0.06), elbowL=v3(1, 0, 0), palmL=((0.2, 1, 0.0), (0, 0, 1)), handR=v3(-0.62, 1.96, 0.10), elbowR=v3(-0.3, -1, -0.3), palmR=((-0.9, 0.2, 0.2), (0, -0.4, 1)), curlL=0.15, curlR=0.25), o, glove="L", height=1.86)


@cast("fielder_hold")
def _(o):  # landed, holding the glove high
    ballplayer("fielder_hold", 3, dict(pelvis=v3(0, 0.97, 0), chest=(0, -6, 0), head=(20, -18, 0), footL=v3(0.2, 0.078, 0.06), footR=v3(-0.2, 0.078, -0.06), footrotL=(16, 0, 0), footrotR=(-16, 0, 0), handL=v3(0.36, 2.08, 0.16), elbowL=v3(1, 0, 0), palmL=((0.1, 1, 0.1), (0, -0.05, 1)), handR=v3(-0.34, 1.98, 0.12), elbowR=v3(-1, 0, 0.2), palmR=((0, 1, 0), (0.3, 0, 1)), curlL=0.15, curlR=1.0), o, glove="L", height=1.86)


def hrun(ph, **k):
    P = run(ph, 14)
    P.update(k)
    return P


CAST["runner0"] = lambda o: ballplayer("runner0", 4, hrun(1), o, "helmet", gloves=True)
CAST["runner1"] = lambda o: ballplayer("runner1", 0, hrun(-1), o, "helmet", gloves=True)
CAST["runner_arm"] = lambda o: ballplayer("runner_arm", 0, hrun(1, handR=v3(-0.26, 2.06, 0.16), elbowR=v3(-1, 0, 0.1), palmR=((0, 1, 0), (0.3, 0, 1)), head=(0, -12, 0), chest=(6, 2, 0)), o, "helmet", gloves=True)


@cast("mob_arms")
def _(o):
    ballplayer("mob_arms", 1, dict(pelvis=v3(0, 1.18, 0), chest=(0, -8, 0), head=(0, -14, 0), footL=v3(0.13, 0.50, -0.26), footR=v3(-0.13, 0.42, -0.14), footrotL=(0, 60, 0), footrotR=(0, 50, 0), handL=v3(0.40, 2.16, 0.10), handR=v3(-0.40, 2.16, 0.10), elbowL=v3(1, 0, 0.2), elbowR=v3(-1, 0, 0.2), palmL=((0.1, 1, 0), (0, 0, 1)), palmR=((-0.1, 1, 0), (0, 0, 1)), curlL=0.3, curlR=1.0), o, "cap")


CAST["mob_leap"] = lambda o: ballplayer("mob_leap", 5, dict(pelvis=v3(0, 1.30, 0), hips=(0, -4, 0), chest=(-12, -8, 0), head=(-6, -16, 0), footL=v3(0.12, 0.62, -0.26), footR=v3(-0.12, 0.46, 0.02), footrotL=(0, 60, 0), footrotR=(0, 40, 0), kneeL=v3(0.1, 0.4, 1), handR=v3(-0.24, 2.20, 0.14), elbowR=v3(-1, 0, 0.2), palmR=((0, 1, 0), (0.3, 0, 1)), handL=v3(0.42, 1.42, 0.14), elbowL=v3(0.6, -1, -0.4), curlL=0.9, curlR=1.0), o, "cap")


@cast("batter_down")
def _(o):  # beaten: the bat lowered to the dirt, head dropped
    top = v3(0.14, 0.88, 0.32)
    tip = v3(0.20, 0.05, 0.62)
    d = n_(tip - top)
    wl, pl = grip(top + d * 0.05, d, v3(-0.8, -0.2, 0.3), 1)
    wr, pr = grip(top + d * 0.13, d, v3(0.8, -0.2, 0.3), -1)
    ballplayer("batter_down", 0, dict(pelvis=v3(0, 0.94, -0.03), hips=(0, 6, 0), chest=(0, 20, 0), head=(0, 44, 0), footL=v3(0.17, 0.078, 0.0), footR=v3(-0.17, 0.078, 0.0), footrotL=(14, 0, 0), footrotR=(-14, 0, 0), handL=wl, palmL=pl, handR=wr, palmR=pr, elbowL=v3(1, -0.2, -0.3), elbowR=v3(-1, -0.2, -0.3), curlL=1.05, curlR=1.05), o, "helmet", G.bat(top, d, 0.86), gloves=True)


# ---- cycling
def ride(phase, kind="drops"):
    _, ped = None, None
    g = G.BIKE
    a = np.radians(phase)
    P = {}
    lift = 0.0
    if kind == "sprint":
        P.update(pelvis=v3(0.0, 1.16, 0.10), hips=(0, 52, 0), chest=(0, 66, 0), head=(0, 10, 0))
    elif kind == "aloft":
        P.update(pelvis=v3(0, 1.052, -0.15), hips=(0, 4, 0), chest=(0, -8, 0), head=(0, -14, 0))
    elif kind == "sit":
        P.update(pelvis=v3(0, 1.052, -0.15), hips=(0, 18, 0), chest=(0, 26, 0), head=(0, 44, 0))
    else:
        P.update(pelvis=v3(0, 1.055, -0.13), hips=(0, 56, 0), chest=(0, 76, 0), head=(0, 14, 0))
    for s, sx, off in (("L", 1, 0), ("R", -1, 180)):
        q = np.radians(phase + off)
        pd = np.array(g["bb"]) + v3(0.12 * sx, np.sin(-q) * g["crank"], np.cos(q) * g["crank"])
        toe = 16 + 10 * np.sin(q)
        R = B.rot(0, toe, 0)
        P["foot" + s] = pd + R @ v3(0, 0.098, -0.125)
        P["footrot" + s] = (0, toe, 0)
        P["knee" + s] = v3(0.02 * sx, 0.3, 1)
        if kind in ("drops", "sprint"):
            bar = v3(0.19 * sx, 0.705, 0.545)
            w, pl = grip(bar, v3(0, 0.02, 1), v3(-0.18 * sx, -0.55, 0.45) if False else v3(-0.05 * sx, -1, 0.0), 1 if s == "L" else -1)
            w = bar + v3(0.03 * sx, 0.075, -0.045)
            P["hand" + s] = w
            P["palm" + s] = (v3(-0.10 * sx, -0.62, 0.75), v3(-1 * sx, -0.15, -0.1))
            P["curl" + s] = 0.95
            P["elbow" + s] = v3(0.75 * sx, 0.1, -0.7)
        elif kind == "sit":
            P["hand" + s] = v3(0.10 * sx, 0.86, 0.50)
            P["palm" + s] = (v3(0, -0.35, 1), v3(0, -1, -0.3))
            P["curl" + s] = 0.7
            P["elbow" + s] = v3(0.7 * sx, -0.3, -0.7)
    if kind == "aloft":
        P.update(handL=v3(0.52, 2.02, 0.02), handR=v3(-0.52, 2.02, 0.02), elbowL=v3(0.6, -0.4, -0.6), elbowR=v3(-0.6, -0.4, -0.6), palmL=((0.35, 1, 0.1), (0, 0, 1)), palmR=((-0.35, 1, 0.1), (0, 0, 1)), curlL=0.12, curlR=0.12)
    return P


for i, (c, lk, ph) in enumerate([("red", 1, 20), ("blue", 2, 80), ("green", 4, 140), ("purple", 3, 215), ("white", 5, 290)]):
    CAST[f"rider_{c}"] = lambda o, c=c, lk=lk, ph=ph: rider(f"rider_{c}", lk, ride(ph), ph, o, c)
CAST["rider_red_sprint"] = lambda o: rider("rider_red_sprint", 1, ride(55, "sprint"), 55, o, "red")
CAST["rider_blue_aloft"] = lambda o: rider("rider_blue_aloft", 2, ride(100, "aloft"), 100, o, "blue")
CAST["rider_blue_sprint"] = lambda o: rider("rider_blue_sprint", 2, ride(200, "sprint"), 200, o, "blue")


def jride(name, phase, kind, cp, o):
    bk, _ = G.bike(phase)
    for m in bk:  # Captain Joulz's own bike: navy frame, gold rims
        m.mat = {"frame": "jz_frame", "disc": "jz_disc", "tape": "jz_gold"}.get(m.mat, m.mat)
    joulz(name, ride(phase, kind), o, bk, cp)


FLY = dict(back=(0, 1, -0.1), down=(0, 0.10, -1), length=0.66, flare=0.52, wave=0.035, curl=0.05)
CAST["jz_ride0"] = lambda o: jride("jz_ride0", 35, "drops", {**FLY, "phase": 0.3}, o)
CAST["jz_ride1"] = lambda o: jride("jz_ride1", 160, "drops", {**FLY, "phase": 1.9}, o)
CAST["jz_sprint"] = lambda o: jride("jz_sprint", 60, "sprint", {**FLY, "phase": 1.0, "length": 0.74, "wave": 0.05}, o)
CAST["jz_aloft"] = lambda o: jride("jz_aloft", 100, "aloft", dict(back=(0, 0.35, -1), down=(0, -0.62, -0.8), length=0.82, flare=0.66, wave=0.05, phase=0.6), o)
CAST["jz_sit"] = lambda o: jride("jz_sit", 10, "sit", dict(back=(0, 0.6, -1), down=(0, -0.8, -0.45), length=0.72, flare=0.5, wave=0.03, phase=0.2, curl=0.03), o)


# ---- skiing
def skier(name, o, P, tips, cp):
    P.setdefault("footrotL", (0, 0, 0))
    P.setdefault("footrotR", (0, 0, 0))
    hard = []
    for s in "LR":
        hard += G.ski(P["foot" + s], P["footrot" + s], s)
        w, (f, p) = P["hand" + s], P["palm" + s]
        h = np.asarray(w) + n_(f) * 0.088 + n_(p) * 0.026
        hard += G.ski_pole(h, tips[s])
    joulz(name, P, o, hard, cp, boots="ski")


def pole_hand(P, s, at, tip, f):
    d = n_(np.asarray(tip, float) - at)
    w, pl = grip(at, d, f, 1 if s == "R" else -1)
    P["hand" + s], P["palm" + s], P["curl" + s] = w, pl, 1.0


A = 0.108  # the ankle's height over the ski


@cast("ski_start")
def _(o):  # crouched at the gate, poles planted over the wand
    P = dict(pelvis=v3(0, 0.82, -0.16), hips=(0, 34, 0), chest=(0, 50, 0), head=(0, 6, 0), footL=v3(0.14, A, 0.0), footR=v3(-0.14, A, 0.0), kneeL=v3(0.05, 0, 1), kneeR=v3(-0.05, 0, 1), elbowL=v3(1, 0.1, -0.4), elbowR=v3(-1, 0.1, -0.4))
    tips = dict(L=v3(0.40, 0.02, 0.62), R=v3(-0.40, 0.02, 0.62))
    pole_hand(P, "L", v3(0.33, 1.05, 0.42), tips["L"], v3(-0.3, 0, 1))
    pole_hand(P, "R", v3(-0.33, 1.05, 0.42), tips["R"], v3(0.3, 0, 1))
    skier("ski_start", o, P, tips, dict(back=(0, 0.75, -0.6), down=(0, -0.75, -0.62), length=0.80, flare=0.62, wave=0.035, phase=0.4))


@cast("ski_push")
def _(o):  # the double pole push: poles driven back, body low over the skis
    P = dict(pelvis=v3(0, 0.78, -0.10), hips=(0, 42, 0), chest=(0, 66, 0), head=(0, 10, 0), footL=v3(0.13, A, 0.0), footR=v3(-0.13, A, 0.05), kneeL=v3(0.05, 0, 1), kneeR=v3(-0.05, 0, 1), elbowL=v3(0.9, 0.5, -0.4), elbowR=v3(-0.9, 0.5, -0.4))
    tips = dict(L=v3(0.52, 0.02, -0.92), R=v3(-0.52, 0.02, -0.92))
    pole_hand(P, "L", v3(0.42, 0.72, -0.10), tips["L"], v3(0, -0.8, -0.6))
    pole_hand(P, "R", v3(-0.42, 0.72, -0.10), tips["R"], v3(0, -0.8, -0.6))
    skier("ski_push", o, P, tips, dict(back=(0, 1, -0.2), down=(0, 0.02, -1), length=0.86, flare=0.62, wave=0.05, phase=1.2))


@cast("ski_tuck")
def _(o):
    P = dict(pelvis=v3(0, 0.62, -0.20), hips=(0, 52, 0), chest=(0, 78, 0), head=(0, 8, 0), footL=v3(0.16, A, 0.0), footR=v3(-0.16, A, 0.02), kneeL=v3(0.08, 0, 1), kneeR=v3(-0.08, 0, 1), elbowL=v3(0.9, -0.5, -0.4), elbowR=v3(-0.9, -0.5, -0.4))
    tips = dict(L=v3(0.36, 0.52, -0.80), R=v3(-0.36, 0.52, -0.80))
    pole_hand(P, "L", v3(0.09, 0.62, 0.60), tips["L"], v3(-0.5, 0.3, 0.8))
    pole_hand(P, "R", v3(-0.09, 0.62, 0.60), tips["R"], v3(0.5, 0.3, 0.8))
    skier("ski_tuck", o, P, tips, dict(back=(0, 1, -0.05), down=(0, 0.06, -1), length=0.92, flare=0.60, wave=0.05, phase=0.5, curl=0.06))


@cast("ski_carve")
def _(o):  # leaned hard into a left turn, outside leg long, inside hand brushing the snow
    tilt = 38
    up = B.rot(0, 0, tilt) @ v3(0, 1, 0)
    sd = B.rot(0, 0, tilt) @ v3(1, 0, 0)
    f0 = v3(0, 0, 0)
    ft = lambda k, z: f0 + sd * k + up * A + v3(0, 0, z)
    P = dict(pelvis=up * 0.66 + v3(0.05, 0, -0.10), hips=(4, 24, tilt - 6), chest=(-10, 40, tilt - 22), head=(6, 14, 10), footL=ft(0.17, 0.10) + v3(0.02, 0.12, 0), footR=ft(-0.17, -0.02), footrotL=(0, 0, tilt), footrotR=(0, 0, tilt), kneeL=v3(0.45, 0.1, 1), kneeR=v3(0.35, 0, 1), elbowL=v3(0.7, 0.2, -0.7), elbowR=v3(-0.8, 0.4, -0.5))
    aL, aR = v3(0.92, 0.52, 0.28), v3(-0.12, 1.20, 0.42)
    tips = dict(L=v3(1.36, 0.06, -0.46), R=v3(-0.62, 0.62, -0.42))
    pole_hand(P, "L", aL, tips["L"], v3(0.2, -0.4, 0.9))
    pole_hand(P, "R", aR, tips["R"], v3(0.2, 0, 1))
    skier("ski_carve", o, P, tips, dict(back=(-0.45, 0.85, -0.1), down=(-0.25, 0.10, -1), length=0.95, flare=0.66, wave=0.06, phase=0.9))


def skid(P0):
    """Skis turned across the hill, edges biting: the stop."""
    P = dict(pelvis=v3(-0.10, 0.72, -0.10), hips=(20, 18, -16), chest=(-30, 26, -8), head=(-50, 4, 0), footL=v3(0.20, A + 0.02, 0.08), footR=v3(-0.12, A, -0.02), footrotL=(20, 0, -18), footrotR=(20, 0, -18), kneeL=v3(0.3, 0, 1), kneeR=v3(0.3, 0, 1))
    P.update(P0)
    return P


@cast("ski_stop")
def _(o):
    P = skid(dict(elbowL=v3(0.8, 0.2, -0.6), elbowR=v3(-0.8, 0.2, -0.6)))
    tips = dict(L=v3(0.86, 0.10, -0.62), R=v3(-0.94, 0.04, -0.30))
    pole_hand(P, "L", v3(0.46, 1.06, 0.36), tips["L"], v3(0.1, 0, 1))
    pole_hand(P, "R", v3(-0.62, 0.92, 0.18), tips["R"], v3(-0.1, 0, 1))
    skier("ski_stop", o, P, tips, dict(back=(0.2, 0.5, -0.9), down=(0.55, -0.15, -0.85), length=0.92, flare=0.70, wave=0.07, phase=1.4))


@cast("ski_win")
def _(o):  # stood tall, both poles to the sky
    P = dict(pelvis=v3(0, 0.95, -0.02), hips=(0, 0, 0), chest=(0, -10, 0), head=(0, -14, 0), footL=v3(0.15, A, 0.0), footR=v3(-0.15, A, 0.0), kneeL=v3(0.05, 0, 1), kneeR=v3(-0.05, 0, 1), elbowL=v3(1, -0.2, 0.0), elbowR=v3(-1, -0.2, 0.0))
    tips = dict(L=v3(0.98, 2.92, -0.10), R=v3(-0.98, 2.92, -0.10))
    aL, aR = v3(0.52, 1.94, 0.10), v3(-0.52, 1.94, 0.10)
    pole_hand(P, "L", aL, tips["L"], v3(-0.6, 0.6, 0.3))
    pole_hand(P, "R", aR, tips["R"], v3(0.6, 0.6, 0.3))
    skier("ski_win", o, P, tips, dict(back=(0, 0.1, -1), down=(0.10, -0.95, -0.35), length=1.02, flare=0.72, wave=0.05, phase=0.7))


@cast("ski_spent")
def _(o):  # bent over the poles
    P = dict(pelvis=v3(0, 0.84, -0.18), hips=(0, 30, 0), chest=(0, 52, 0), head=(0, 60, 0), footL=v3(0.16, A, 0.0), footR=v3(-0.16, A, 0.0), kneeL=v3(0.05, 0, 1), kneeR=v3(-0.05, 0, 1), elbowL=v3(1, 0.1, -0.3), elbowR=v3(-1, 0.1, -0.3))
    tips = dict(L=v3(0.34, 0.02, 0.56), R=v3(-0.34, 0.02, 0.56))
    pole_hand(P, "L", v3(0.24, 1.02, 0.46), tips["L"], v3(-0.4, 0, 1))
    pole_hand(P, "R", v3(-0.24, 1.02, 0.46), tips["R"], v3(0.4, 0, 1))
    skier("ski_spent", o, P, tips, dict(back=(0, 0.6, -0.8), down=(0, -0.92, -0.38), length=0.78, flare=0.60, wave=0.03, phase=0.3))


# ---- golf. Captain Joulz addresses the ball at (0, 0, 0.42) and plays it to their left (+x).
def putt(swing_x=0.0):
    head = v3(-0.03 + swing_x, 0.0, 0.42)
    g = v3(0.0 + swing_x * 0.35, 0.86, 0.22)
    d = n_(head - g)
    P = dict(pelvis=v3(0, 0.90, -0.12), hips=(0, 26, 0), chest=(0, 38, 0), head=(14, 50, 0), footL=v3(0.17, 0.078, 0.0), footR=v3(-0.17, 0.078, 0.0), footrotL=(10, 0, 0), footrotR=(-6, 0, 0), elbowL=v3(0.9, 0, -0.5), elbowR=v3(-0.9, 0, -0.5))
    wl, pl = grip(g + d * 0.04, d, v3(-0.9, 0, 0.35), 1)
    wr, pr = grip(g + d * 0.12, d, v3(0.9, 0, 0.35), -1)
    P.update(handL=wl, palmL=pl, handR=wr, palmR=pr, curlL=1.0, curlR=1.0)
    return P, G.putter(head, g)


def _putt(o, name, k):
    P, h = putt(k)
    joulz(name, P, o, h, dict(back=(0, 0.35, -1), down=(0, -1, -0.12), length=0.92, flare=0.60, wave=0.03, phase=0.4, curl=0.02))


CAST["golf_putt"] = lambda o: _putt(o, "golf_putt", 0.0)
CAST["golf_back"] = lambda o: _putt(o, "golf_back", -0.34)


@cast("golf_win")
def _(o):
    top = v3(-0.40, 1.98, 0.14)
    d = n_(v3(-0.25, 1, -0.1))
    w, pl = grip(top, d, v3(0.6, 0.2, 0.5), 1)
    joulz("golf_win", dict(pelvis=v3(0, 0.95, 0), chest=(0, -8, 0), head=(0, -12, 0), footL=v3(0.18, 0.078, 0.06), footR=v3(-0.18, 0.078, -0.06), footrotL=(14, 0, 0), footrotR=(-14, 0, 0), handR=w, palmR=pl, elbowR=v3(-1, 0, 0), handL=v3(0.42, 1.98, 0.12), elbowL=v3(1, 0, 0.1), palmL=((0, 1, 0), (-0.3, 0, 1)), curlR=1.0, curlL=1.0), o, G.putter(top + d * 0.72, top - d * 0.06), dict(back=(0, 0.2, -1), down=(0.18, -0.95, -0.30), length=1.0, flare=0.72, wave=0.05, phase=0.9))


@cast("golf_slump")
def _(o):
    head = v3(-0.36, 0.0, 0.22)
    g = v3(-0.31, 0.86, 0.10)
    d = n_(head - g)
    w, pl = grip(g + d * 0.02, d, v3(0.5, 0, 0.8), -1)
    joulz("golf_slump", dict(pelvis=v3(0, 0.94, -0.02), hips=(0, 4, 0), chest=(0, 14, 0), head=(0, 34, 0), footL=v3(0.15, 0.078, 0.04), footR=v3(-0.15, 0.078, -0.02), footrotL=(14, 0, 0), footrotR=(-14, 0, 0), handR=w, palmR=pl, elbowR=v3(-0.9, 0, -0.6), handL=v3(0.25, 0.98, 0.02), elbowL=v3(1, 0, -0.2), palmL=((-0.5, -0.6, 0.4), (-0.8, 0, -0.4)), curlR=1.0, curlL=0.4), o, G.putter(head, g), dict(back=(0, 0.2, -1), down=(0, -1, -0.10), length=0.95, flare=0.60, wave=0.03, phase=0.2, curl=0.02))


@cast("bell_judge")
def _(o):  # on the line for the last lap: one arm straight up, a finger's worth of lean into it, the other hand on the hip
    judge("bell_judge", 2, dict(pelvis=v3(0, 0.95, 0), hips=(0, 0, -2), chest=(-4, -5, 4), head=(-4, 2, 0), footL=v3(0.17, 0.078, 0.05), footR=v3(-0.15, 0.078, -0.05), footrotL=(16, 0, 0), footrotR=(-14, 0, 0), handR=v3(-0.30, 2.08, 0.10), elbowR=v3(-1, 0, 0), palmR=((-0.05, 1, 0.05), (0.1, 0, 1)), handL=v3(0.24, 1.04, 0.05), elbowL=v3(1, 0.1, -0.35), palmL=((-0.7, -0.35, 0.5), (-0.6, 0.2, -0.6)), curlR=0.12, curlL=0.7), o)


@cast("bell_judge_wait")
def _(o):  # before the last lap: upright by the frame, hands behind the back
    judge("bell_judge_wait", 2, dict(pelvis=v3(0, 0.96, 0), chest=(0, -3, 0), footL=v3(0.15, 0.078, 0.03), footR=v3(-0.15, 0.078, -0.02), footrotL=(12, 0, 0), footrotR=(-12, 0, 0), handL=v3(0.07, 0.98, -0.20), handR=v3(-0.06, 1.01, -0.22), elbowL=v3(1, 0, -0.5), elbowR=v3(-1, 0, -0.5), palmL=((-0.8, -0.3, 0), (0, 0, -1)), palmR=((0.8, -0.3, 0), (0, 0, -1)), curlL=0.6, curlR=0.6), o)


# ---- supporters
UPP = dict(elbowL=v3(1, -0.2, 0.2), elbowR=v3(-1, -0.2, 0.2))
CAST["fan0"] = lambda o: fan("fan0", dict(chest=(0, -4, 0), handL=v3(0.42, 2.02, 0.12), handR=v3(-0.42, 2.04, 0.12), palmL=((0, 1, 0), (0, 0, 1)), palmR=((0, 1, 0), (0, 0, 1)), **UPP), o)
CAST["fan1"] = lambda o: fan("fan1", dict(chest=(4, 6, 0), handL=v3(0.10, 1.36, 0.36), handR=v3(-0.06, 1.34, 0.36), elbowL=v3(1, -0.5, 0), elbowR=v3(-1, -0.5, 0)), o)
CAST["fan2"] = lambda o: fan("fan2", dict(chest=(-8, 0, 0), handR=v3(-0.30, 2.10, 0.2), handL=v3(0.30, 1.02, 0.16), palmR=((0, 1, 0), (0, 0, 1)), elbowL=v3(1, -0.4, -0.4), elbowR=v3(-1, 0, 0)), o)
CAST["fan3"] = lambda o: fan("fan3", dict(chest=(0, 8, 0), head=(0, 6, 0), handL=v3(0.12, 1.62, 0.16), handR=v3(-0.12, 1.62, 0.16), elbowL=v3(1, -0.6, 0.1), elbowR=v3(-1, -0.6, 0.1), curlL=0.5, curlR=0.5), o)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    out, names = a[0], a[1:] or list(CAST)
    import re, time
    todo = [n for n in CAST if any(re.fullmatch(x, n) for x in names)]
    for n in todo:
        t = time.time()
        CAST[n](out)
        print("BUILT", n, round(time.time() - t, 1), flush=True)
