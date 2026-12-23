"""Kit, hair, cloth, ambient occlusion and .glb export for body.py's athletes (Blender as a Python module, bpy)."""

import math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector
from PIL import Image

import body as B


# ------------------------------------------------------------------ meshes as plain arrays
class M:
    """verts, faces (lists), per-corner uv, skin weights, rest positions, one material name."""

    def __init__(self, v, f, uv=None, w=None, mat="skin", rest=None):
        self.v, self.f, self.uv, self.w, self.mat = (
            np.asarray(v, float),
            [list(x) for x in f],
            uv,
            w,
            mat,
        )
        self.rest = self.v.copy() if rest is None else rest
        self.col = None

    def copy(self):
        m = M(
            self.v.copy(),
            self.f,
            None if self.uv is None else [list(u) for u in self.uv],
            self.w,
            self.mat,
            self.rest.copy(),
        )
        return m


def submesh(p, keep, mat):
    """Body faces for which keep(centre, face index) holds, as an M with rest shape and weights."""
    b = B.base()
    f = [i for i in keep]
    used = sorted({v for i in f for v in b.faces[i]})
    idx = {v: k for k, v in enumerate(used)}
    return M(
        p.V[used],
        [[idx[v] for v in b.faces[i]] for i in f],
        [[tuple(b.VT[t]) for t in b.ft[i]] for i in f],
        b.W[used],
        mat,
    )


def subdivide(m):
    """One linear split of every face to quads (weights and uv carried)."""
    v, w = list(m.v), list(m.w)
    ed, nf, nuv = {}, [], []
    for fi, f in enumerate(m.f):
        c = len(v)
        v.append(m.v[f].mean(0))
        w.append(m.w[f].mean(0))
        mids = []
        n = len(f)
        for a in range(n):
            e = tuple(sorted((f[a], f[(a + 1) % n])))
            if e not in ed:
                ed[e] = len(v)
                v.append((m.v[e[0]] + m.v[e[1]]) / 2)
                w.append((m.w[e[0]] + m.w[e[1]]) / 2)
            mids.append(ed[e])
        u = [np.array(x) for x in m.uv[fi]] if m.uv else None
        for a in range(n):
            nf.append([f[a], mids[a], c, mids[a - 1]])
            if u:
                cu = sum(u) / n
                nuv.append(
                    [
                        tuple(u[a]),
                        tuple((u[a] + u[(a + 1) % n]) / 2),
                        tuple(cu),
                        tuple((u[a - 1] + u[a]) / 2),
                    ]
                )
    return M(np.array(v), nf, nuv if m.uv else None, np.array(w), m.mat)


def neighbours(m):
    n = [set() for _ in m.v]
    cnt = {}
    for f in m.f:
        for a in range(len(f)):
            e = (f[a], f[(a + 1) % len(f)])
            n[e[0]].add(e[1])
            n[e[1]].add(e[0])
            k = tuple(sorted(e))
            cnt[k] = cnt.get(k, 0) + 1
    edge = np.zeros(len(m.v), bool)
    bn = [set() for _ in m.v]
    for (a, b), c in cnt.items():
        if c == 1:
            edge[a] = edge[b] = True
            bn[a].add(b)
            bn[b].add(a)
    return n, edge, bn


def smooth(v, m, it, lam=0.5, hold=None, topo=None):
    n, edge, bn = topo or neighbours(m)
    src, dst, cnt = [], [], np.zeros(len(v))
    for i in range(len(v)):
        for j in bn[i] if edge[i] else n[i]:
            src.append(j)
            dst.append(i)
        cnt[i] = max(1, len(bn[i] if edge[i] else n[i]))
    src, dst = np.array(src), np.array(dst)
    v = v.copy()
    for _ in range(it):
        a = np.zeros_like(v)
        np.add.at(a, dst, v[src])
        nv = v + lam * (a / cnt[:, None] - v)
        v = nv if hold is None else v + (nv - v) * hold[:, None]
    return v


def normals(v, faces):
    n = np.zeros_like(v)
    for f in faces:
        a = v[f]
        k = (
            np.cross(a[1] - a[0], a[2] - a[0])
            if len(f) == 3
            else np.cross(a[2] - a[0], a[3] - a[1])
        )
        n[f] += k
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def planar_uv(m, x0, x1, y0, y1):
    """Front half of the texture for faces looking forward, back half for the rest (rest pose)."""
    uv = []
    for f in m.f:
        a = m.rest[f]
        nz = np.cross(a[1] - a[0], a[2] - a[0])[2]
        q = []
        for p in a:
            u = (p[0] - x0) / (x1 - x0)
            u = min(max(u, 0.0), 1.0)
            q.append(((u * 0.5) if nz >= 0 else (1.0 - u * 0.5), (p[1] - y0) / (y1 - y0)))
        uv.append(q)
    m.uv = uv


# ------------------------------------------------------------------ body regions
def face_centres(p):
    b = B.base()
    if not hasattr(b, "fc_body"):
        b.fc_body = [i for i, g in enumerate(b.groups) if g == "body"]
    return b.fc_body, np.array([p.V[b.faces[i]].mean(0) for i in b.fc_body])


def bone_group(name):
    s = name
    for k in (
        "upperarm",
        "shoulder",
        "clavicle",
        "lowerarm",
        "wrist",
        "metacarpal",
        "finger",
        "upperleg",
        "lowerleg",
        "foot",
        "toe",
        "neck",
        "spine",
        "breast",
        "pelvis",
        "root",
    ):
        if s.startswith(k):
            return {
                "metacarpal": "hand",
                "wrist": "hand",
                "finger": "hand",
                "toe": "foot",
                "breast": "spine",
                "root": "pelvis",
            }.get(k, k)
    return "head"


def region_of(p):
    """Dominant body region of every base vertex."""
    b = B.base()
    if not hasattr(b, "vreg"):
        g = np.array([bone_group(n) for n in b.order])
        names = sorted(set(g))
        S = np.stack([b.W[:, g == n].sum(1) for n in names], 1)
        b.vreg = np.array(names)[np.argmax(S, 1)]
    return b.vreg


def limb_t(p, pts, a, c):
    """How far along a → c each point lies (0…1)."""
    d = c - a
    return ((pts - a) @ d) / (d @ d)


def jersey(
    p, loose=0.02, hem=0.86, sleeve=0.62, neck=1.0, mat="shirt", sub=True, long=False, cut=1.0
):
    """cut: how far the body of the shirt hangs straight from the chest (1) or follows the waist (0)."""
    b, reg = B.base(), region_of(p)
    fi, fc = face_centres(p)
    keep = []
    for i, c in zip(fi, fc):
        rs = reg[b.faces[i]]
        r = max(set(rs), key=list(rs).count)
        s = "L" if c[0] > 0 else "R"
        R = p.rest[s]
        if r in ("spine", "clavicle", "shoulder", "pelvis", "neck"):
            col = (
                1.505 * p.height / 1.82
                + 0.052 * neck
                - 0.42 * max(0, c[2] - 0.0)
                + (0.02 if c[2] < -0.02 else 0)
            )
            if hem < c[1] < col:
                keep.append(i)
        elif r == "upperarm" or (long and r == "lowerarm"):
            t = limb_t(p, c, R["sh"], R["el"])
            if long and r == "lowerarm":
                if limb_t(p, c, R["el"], R["wr"]) < sleeve - 1:
                    keep.append(i)
            elif t < sleeve:
                keep.append(i)
        elif r in ("upperleg",) and c[1] > hem:
            keep.append(i)
    m = submesh(p, keep, mat)
    topo = neighbours(m)
    v = smooth(m.v, m, 10, 0.5, topo=topo)
    n = normals(v, m.f)
    v = v + n * loose
    # the body of the shirt hangs from the chest and shoulder blades instead of hugging the waist
    ch = p.height / 1.82
    arm = m.w[
        :, [k for k, nme in enumerate(b.order) if nme.startswith(("upperarm", "lowerarm"))]
    ].sum(1)
    core = arm < 0.35
    th = np.arctan2(v[:, 2] + 0.01, v[:, 0])
    rad = np.hypot(v[:, 0], v[:, 2] + 0.01)
    bins = 36
    ref = np.zeros(bins)
    band = core & (np.abs(v[:, 1] - 1.27 * ch) < 0.05)
    for k in range(bins):
        d = np.abs(((th - (k + 0.5) / bins * 2 * np.pi + np.pi) % (2 * np.pi)) - np.pi)
        sel = band & (d < 0.25)
        ref[k] = rad[sel].max() if sel.any() else 0.15
    rr = np.interp(
        th % (2 * np.pi), (np.arange(bins) + 0.5) / bins * 2 * np.pi, ref, period=2 * np.pi
    )
    lower = np.clip((1.27 * ch - v[:, 1]) / 0.06, 0, 1) * core
    want = np.maximum(rad, rr * (0.985 + 0.05 * np.clip((1.05 * ch - v[:, 1]) / 0.2, 0, 1)))
    want = rad + (want - rad) * cut
    k = 1 + (want / rad - 1) * lower
    v[:, 0] *= k
    v[:, 2] = (v[:, 2] + 0.01) * k - 0.01
    # sleeves open out toward the hem
    for s in "LR":
        R = p.rest[s]
        sel = (arm > 0.35) & ((v[:, 0] > 0) == (s == "L"))
        t = np.clip(limb_t(p, v[sel], R["sh"], R["el"]), 0, 1.2)
        ax = R["sh"] + np.clip(t, 0, 1)[:, None] * (R["el"] - R["sh"])
        if not long:
            v[sel] = ax + (v[sel] - ax) * (1 + 0.13 * np.clip(t, 0, 1))[:, None]
    m.v = smooth(v, m, 3, 0.5, topo=topo)
    m.rest = m.v.copy()
    if sub:
        m = subdivide(m)
        m.v = smooth(m.v, m, 2, 0.4)
        m.rest = m.v.copy()
    planar_uv(m, -0.62, 0.62, 0.78, 1.62)
    return m


def bottoms(p, length=0.62, waist=1.06, loose=0.018, flare=0.12, mat="shorts", sub=True, taper=0.0):
    """Shorts or trousers: `length` is the height of the leg's hem above the ground (rest pose)."""
    b, reg = B.base(), region_of(p)
    fi, fc = face_centres(p)
    keep = [
        i
        for i, c in zip(fi, fc)
        if length < c[1] < waist and not set(reg[b.faces[i]]) & {"hand", "lowerarm", "upperarm"}
    ]
    m = submesh(p, keep, mat)
    topo = neighbours(m)
    v = smooth(m.v, m, 8, 0.5, topo=topo)
    v = v + normals(v, m.f) * loose
    crotch = p.rest["L"]["hip"][1] - 0.085
    for s, sx in (("L", 1), ("R", -1)):
        R = p.rest[s]
        sel = (v[:, 0] * sx > 0) & (v[:, 1] < crotch)
        y = v[sel, 1]
        up = np.clip((R["hip"][1] - y) / (R["hip"][1] - R["knee"][1]), 0, 1)[:, None]
        lo = np.clip((R["knee"][1] - y) / (R["knee"][1] - R["ankle"][1]), 0, 1)[:, None]
        ax = R["hip"] + up * (R["knee"] - R["hip"]) + lo * (R["ankle"] - R["knee"])
        d = v[sel] - ax
        d[:, 1] = 0
        g = np.clip((crotch - y) / 0.2, 0, 1)
        r = np.linalg.norm(d, axis=1)
        want = np.maximum(r, 0.094 - taper * lo[:, 0]) * (1 + flare * g)
        k = 1 + (want / r - 1) * np.clip((crotch - y) / 0.08, 0, 1)
        nv = ax + d * k[:, None]
        nv[:, 1] = y
        nv[:, 0] = np.where(nv[:, 0] * sx < 0.006, 0.006 * sx, nv[:, 0])
        v[sel] = nv
    m.v = smooth(v, m, 3, 0.5, topo=topo)
    m.rest = m.v.copy()
    if sub:
        m = subdivide(m)
        m.v = smooth(m.v, m, 2, 0.4)
        m.rest = m.v.copy()
    planar_uv(m, -0.4, 0.4, 0.0, 1.12)
    return m


def layer(p, pred, off, mat, sm=2):
    """A close layer over the skin (socks, gloves, lycra) where pred(region, centre, side) holds."""
    b, reg = B.base(), region_of(p)
    fi, fc = face_centres(p)
    keep = []
    for i, c in zip(fi, fc):
        rs = list(reg[b.faces[i]])
        if pred(max(set(rs), key=rs.count), c, "L" if c[0] > 0 else "R"):
            keep.append(i)
    m = submesh(p, keep, mat)
    v = smooth(m.v, m, sm, 0.5) if sm else m.v
    m.v = v + normals(v, m.f) * off
    m.rest = m.v.copy()
    return m


def shoe(p, side, mat="shoe", sole="sole", grow=0.007, top=0.105, studs=False, sole_h=0.014):
    """A boot shaped from the foot itself: remeshed so the toes close into one upper, on a flat sole."""
    b, reg = B.base(), region_of(p)
    sx = 1 if side == "L" else -1
    fi, fc = face_centres(p)
    keep = [i for i, c in zip(fi, fc) if c[1] < top and c[0] * sx > 0 and c[1] < 0.4]
    m = submesh(p, keep, mat)
    v = m.v + normals(m.v, m.f) * grow
    o = to_object("shoe", M(v, m.f, None, m.w, mat))
    bm = bmesh.new()
    bm.from_mesh(o.data)
    be = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.contextual_create(bm, geom=be)
    # fill between the toes: a hull over the front half
    fr = [q for q in bm.verts if q.co.z > p.rest[side]["ankle"][2] + 0.09]
    bmesh.ops.convex_hull(bm, input=fr)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    r = o.modifiers.new("r", "REMESH")
    r.mode, r.voxel_size = "VOXEL", 0.0065
    s = o.modifiers.new("s", "SMOOTH")
    s.iterations, s.factor = 9, 0.6
    d = o.modifiers.new("d", "DECIMATE")
    d.ratio = 0.28
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    vv = np.array([q.co[:] for q in me.vertices])
    ff = [list(q.vertices) for q in me.polygons]
    bpy.data.objects.remove(o)
    lo = 0.004
    vv[:, 1] = np.maximum(vv[:, 1], lo)
    # weights: nearest foot vertex
    from mathutils.kdtree import KDTree

    kd = KDTree(len(m.v))
    for i, q in enumerate(m.v):
        kd.insert(Vector(q), i)
    kd.balance()
    near = [kd.find(Vector(q))[1] for q in vv]
    up = M(vv, ff, None, m.w[near], mat)
    # the sole: the upper's outline seen from below, thickened
    pts = vv[vv[:, 1] < 0.04][:, [0, 2]]
    from scipy.spatial import ConvexHull  # noqa

    h = pts[ConvexHull(pts).vertices]
    # pinch the waist of the foot so the sole isn't an egg
    c = h.mean(0)
    dense = []
    for i in range(len(h)):
        a, q = h[i], h[(i + 1) % len(h)]
        k = max(1, int(np.linalg.norm(q - a) / 0.012))
        dense += [a + (q - a) * t / k for t in range(k)]
    h = np.array(dense)
    z0, z1 = h[:, 1].min(), h[:, 1].max()
    t = (h[:, 1] - z0) / (z1 - z0)
    h[:, 0] = c[0] + (h[:, 0] - c[0]) * (1.03 - 0.16 * np.exp(-(((t - 0.38) / 0.16) ** 2)))
    n = len(h)
    rings, fs = [], []
    for y, g in ((-sole_h, 0.985), (-sole_h * 0.2, 1.02), (0.012, 1.0)):
        rings.append(
            np.stack([c[0] + (h[:, 0] - c[0]) * g, np.full(n, y), c[1] + (h[:, 1] - c[1]) * g], 1)
        )
    sv = np.concatenate(rings)
    for r_ in range(2):
        for i in range(n):
            j = (i + 1) % n
            fs.append([r_ * n + i, r_ * n + j, (r_ + 1) * n + j, (r_ + 1) * n + i])
    fs.append(list(range(n))[::-1])
    fs.append([2 * n + i for i in range(n)])
    if studs:
        for sxx, tz in (
            (-0.028, 0.86),
            (0.028, 0.86),
            (-0.034, 0.68),
            (0.034, 0.68),
            (-0.024, 0.14),
            (0.024, 0.14),
        ):
            q0 = len(sv)
            cx, cz = c[0] + sxx, z0 + tz * (z1 - z0)
            ring = [
                (cx + 0.007 * math.cos(a), cz + 0.007 * math.sin(a))
                for a in np.linspace(0, 2 * np.pi, 9)[:-1]
            ]
            sv = np.concatenate(
                [sv, [[x, -sole_h, z] for x, z in ring], [[x, -sole_h - 0.011, z] for x, z in ring]]
            )
            for i in range(8):
                fs.append([q0 + i, q0 + (i + 1) % 8, q0 + 8 + (i + 1) % 8, q0 + 8 + i])
            fs.append([q0 + 8 + i for i in range(8)])
    near = [kd.find(Vector(q))[1] for q in sv]
    so = M(sv, fs, None, m.w[near], sole)
    fix_out(so)
    return [up, so]


def fix_out(m):
    """Turns every face outward (closed shells)."""
    o = to_object("t", m)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    m.f = [list(q.vertices) for q in o.data.polygons]
    bpy.data.objects.remove(o)


def hair(p, style="crop", mat="hair", seed=1):
    """A shell over the scalp. crop, fade, curls, swept, bun."""
    b, reg = B.base(), region_of(p)
    fi, fc = face_centres(p)
    eye = p.head["eye.L"]
    top = p.height
    s = p.scale / 0.1
    cz = p.head["head"][2]

    def scalp(c):
        x, y, z = abs(c[0]), c[1] - eye[1], c[2] - eye[2]
        # hairline: above the brow in front, round the temples, down behind the ears to the nape
        if z > -0.045:
            line = 0.058 - 0.10 * max(0, x - 0.045) * 6 * 0.35
        elif z > -0.095:
            line = 0.045 - (-0.045 - z) * 0.9 if x < 0.066 else 0.01
        else:
            line = -0.045
        if style == "fade":
            line += 0.012 if z > -0.09 else 0.03
        return y > line * s

    ear = (
        lambda c: abs(c[0]) > 0.079 * s and abs(c[2] - (cz - 0.0)) < 0.035 and c[1] < eye[1] + 0.03
    )
    keep = [
        i
        for i, c in zip(fi, fc)
        if c[1] > eye[1] - 0.07 and "head" in set(reg[b.faces[i]]) and scalp(c) and not ear(c)
    ]
    m = subdivide(submesh(p, keep, mat))
    topo = neighbours(m)
    n = normals(smooth(m.v, m, 6, topo=topo), m.f)
    rng = np.random.default_rng(seed)
    up = np.clip((m.v[:, 1] - eye[1] - 0.02) / 0.1, 0, 1)
    front = np.clip((m.v[:, 2] - cz) / 0.1, 0, 1)
    ph = m.v * 100
    wob = np.sin(ph[:, 0] * 1.7 + 0.6 * np.sin(ph[:, 2] * 1.1)) * np.sin(
        ph[:, 2] * 1.3 + ph[:, 1] * 0.7
    )
    fine = rng.normal(size=len(m.v))
    if style == "crop":
        h = 0.006 + 0.014 * up + 0.008 * front * up + 0.002 * wob + 0.0012 * fine
    elif style == "fade":
        h = 0.003 + 0.012 * up**1.5 + 0.001 * fine
    elif style == "curls":
        h = 0.010 + 0.026 * up + 0.006 * wob + 0.004 * fine
    elif style == "swept":
        h = 0.007 + 0.016 * up + 0.020 * front * up + 0.0035 * np.sin(ph[:, 0] * 3.1) + 0.001 * fine
    else:
        h = 0.006 + 0.008 * up + 0.001 * np.sin(ph[:, 0] * 4)
    _, edge, _ = topo
    h = np.where(edge, 0.0015, h)
    m.v = m.v + n * smooth(np.stack([h] * 3, 1), m, 1, topo=topo)[:, :1]
    if style == "swept":
        m.v[:, 2] -= 0.012 * up * front
    m.rest = m.v.copy()
    out = [m]
    if style == "bun":
        c = np.array([0, eye[1] + 0.055, cz - 0.125])
        out.append(ball(c, (0.036, 0.036, 0.034), mat, p, "head"))
    return out


def ball(c, r, mat, p, bone, seg=20, ring=14):
    v, f = [], []
    for i in range(ring + 1):
        a = np.pi * i / ring
        for j in range(seg):
            q = 2 * np.pi * j / seg
            v.append(
                [
                    c[0] + r[0] * np.sin(a) * np.cos(q),
                    c[1] + r[1] * np.cos(a),
                    c[2] + r[2] * np.sin(a) * np.sin(q),
                ]
            )
    for i in range(ring):
        for j in range(seg):
            k = (j + 1) % seg
            f.append([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j])
    m = M(np.array(v), f, None, one_bone(len(v), bone), mat)
    return m


def one_bone(n, bone):
    b = B.base()
    w = np.zeros((n, len(b.order)))
    w[:, b.bi[bone]] = 1
    return w


def eyes(p):
    out = []
    for s in "LR":
        c = p.head[f"eye.{s}"]
        b = B.base()
        ve = np.unique(
            np.concatenate([f for f, g in zip(b.faces, b.groups) if g == f"helper-{s.lower()}-eye"])
        )
        cen = p.V[ve].mean(0)
        r = np.linalg.norm(p.V[ve] - cen, axis=1).mean() * 0.985
        # poles along z so the iris is a clean cap
        ring, seg = 16, 20
        v = []
        for i in range(ring + 1):
            a = np.pi * i / ring
            for j in range(seg):
                q = 2 * np.pi * j / seg
                v.append(
                    [
                        cen[0] + r * np.sin(a) * np.cos(q),
                        cen[1] + r * np.sin(a) * np.sin(q),
                        cen[2] + r * np.cos(a),
                    ]
                )
        fw, fi = [], []
        for i in range(ring):
            for j in range(seg):
                k = (j + 1) % seg
                (fi if i < 3 else fw).append(
                    [i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k, i * seg + k]
                )
        for f, mt in ((fw, "eye"), (fi, "iris")):
            out.append(M(np.array(v), f, None, one_bone(len(v), "head"), mt))
    return out


# ------------------------------------------------------------------ painted body textures
def posmap(p, size=1024):
    """Rest position and dominant region for every texel of the body's own UV layout."""
    b = B.base()
    key = (size,)
    if not hasattr(b, "raster"):
        b.raster = {}
    if key not in b.raster:
        tri, bc = np.full((size, size), -1, int), np.zeros((size, size, 3))
        T = []
        for i in face_centres(p)[0]:
            f, t = b.faces[i], b.ft[i]
            for k in range(1, len(f) - 1):
                T.append((f[0], f[k], f[k + 1], t[0], t[k], t[k + 1]))
        T = np.array(T)
        for n, (_, _, _, a, c, d) in enumerate(T):
            P = b.VT[[a, c, d]] * size
            x0, y0 = np.floor(P.min(0) - 1).astype(int)
            x1, y1 = np.ceil(P.max(0) + 1).astype(int)
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size), min(y1, size)
            X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
            den = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (
                P[0, 1] - P[2, 1]
            )
            if abs(den) < 1e-9 or X.size == 0:
                continue
            u = ((P[1, 1] - P[2, 1]) * (X - P[2, 0]) + (P[2, 0] - P[1, 0]) * (Y - P[2, 1])) / den
            v = ((P[2, 1] - P[0, 1]) * (X - P[2, 0]) + (P[0, 0] - P[2, 0]) * (Y - P[2, 1])) / den
            w = 1 - u - v
            e = 0.35  # bleed past the seams
            ok = (u > -e) & (v > -e) & (w > -e)
            inside = (u >= 0) & (v >= 0) & (w >= 0)
            ok &= inside | (tri[y0:y1, x0:x1] < 0)
            tri[y0:y1, x0:x1][ok] = n
            bc[y0:y1, x0:x1][ok] = np.stack([u, v, w], -1)[ok]
        b.raster[key] = (T, tri, bc)
    T, tri, bc = b.raster[key]
    ok = tri >= 0
    P = np.zeros((size, size, 3))
    idx = T[tri[ok]][:, :3]
    P[ok] = np.einsum("nk,nkd->nd", bc[ok], p.V[idx])
    reg = np.full((size, size), "", dtype="<U10")
    reg[ok] = region_of(p)[idx[:, 0]]
    N = np.zeros((size, size, 3))
    if not hasattr(p, "N"):
        p.N = normals(p.V, [b.faces[i] for i in face_centres(p)[0]])
    N[ok] = np.einsum("nk,nkd->nd", bc[ok], p.N[idx])
    return P, N, reg, ok


def hexc(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def mix(a, c, t):
    t = np.clip(t, 0, 1)[..., None]
    return a * (1 - t) + c * t


def step(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def skin_tex(p, tone="#C98F6B", hairc="#20140D", beard=0.0, buzz=0.0, size=1024):
    P, N, reg, ok = posmap(p, size)
    t = hexc(tone)
    img = np.zeros((size, size, 3)) + t
    e = p.head["eye.L"]
    s = p.scale / 0.1 / 1.05
    x, y, z = np.abs(P[..., 0]), P[..., 1] - e[1], P[..., 2] - e[2]
    head = reg == "head"
    red = t * np.array([1.06, 0.80, 0.76])
    dark = t * np.array([0.62, 0.52, 0.48])
    # warmth on cheeks, nose and ears, and over the joints
    img = mix(
        img,
        red,
        head
        * 0.55
        * np.exp(-(((x - 0.042) / 0.022) ** 2 + ((y + 0.035) / 0.022) ** 2))
        * (z > -0.03),
    )
    img = mix(
        img, red, head * 0.5 * np.exp(-((x / 0.014) ** 2 + ((y + 0.036) / 0.016) ** 2)) * (z > 0.0)
    )
    img = mix(img, red, head * 0.5 * (x > 0.078 * s))
    for j, r in ((p.rest["L"]["knee"], 0.06), (p.rest["L"]["el"], 0.045)):
        d = np.sqrt((x - j[0]) ** 2 + (P[..., 1] - j[1]) ** 2 + (P[..., 2] - j[2]) ** 2)
        img = mix(img, red, 0.35 * np.exp(-((d / r) ** 2)))
    # mouth
    m = p.head["oris05"], p.head["oris01"]
    my = (m[0][1] + m[1][1]) / 2 - e[1]
    lip = np.exp(-((x / 0.0245) ** 4 + ((y - my) / 0.0085) ** 4))
    img = mix(img, t * np.array([0.86, 0.55, 0.52]), head * (z > 0.0) * lip * 0.8)
    img = mix(
        img,
        dark * 0.5,
        head * (z > 0.0) * np.exp(-((x / 0.022) ** 4 + ((y - my) / 0.0017) ** 2)) * 0.8,
    )
    # eye sockets and lashes
    img = mix(
        img,
        dark,
        head * 0.35 * np.exp(-(((x - e[0]) / 0.02) ** 2 + (y / 0.012) ** 2)) * (z > -0.03),
    )
    lash = np.exp(-(((x - e[0]) / 0.0155) ** 4 + ((y - 0.0055) / 0.0028) ** 2))
    img = mix(img, hexc(hairc) * 0.5, head * lash * 0.75 * (z > -0.03))
    # brows
    by = p.head["oculi01.L"][1] - e[1] - 0.004
    bx = x - 0.034
    arch = by - 2.6 * (bx - 0.004) ** 2 * 3
    brow = np.exp(
        -((bx / 0.0195) ** 6 + ((y - arch) / (0.0044 - 0.05 * np.clip(bx, 0, 0.02))) ** 2)
    )
    img = mix(img, hexc(hairc), head * brow * 0.92 * (z > -0.03))
    # stubble
    rng = np.random.default_rng(3)
    grain = 0.75 + 0.25 * rng.random((size, size))
    if beard:
        jaw = (
            step(-0.022, -0.045, y) * step(-0.115, -0.09, P[..., 1] - e[1]) * step(-0.115, -0.07, z)
        )
        jaw = jaw * (1 - 0.9 * np.exp(-((x / 0.03) ** 4 + ((y - my) / 0.011) ** 4)))
        jaw = jaw * (1 - np.exp(-(((x - 0.045) / 0.022) ** 2 + ((y + 0.03) / 0.022) ** 2)))
        img = mix(img, hexc(hairc), head * jaw * beard * grain)
    if buzz:
        line = np.where(z > -0.045, 0.058, np.where(z > -0.095, 0.03, -0.045))
        img = mix(
            img, hexc(hairc), head * step(-0.004, 0.006, y - line) * buzz * grain * (x < 0.079 * s)
        )
    # a little natural unevenness
    lowf = np.sin(P[..., 0] * 31) * np.sin(P[..., 1] * 27 + 1) * np.sin(P[..., 2] * 33 + 2)
    img = img * (1 + 0.025 * lowf)[..., None]
    return np.clip(img, 0, 1), ok


def save_tex(img, path, q=88):
    Image.fromarray((np.clip(img[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, quality=q)
    return path


# ------------------------------------------------------------------ Blender side
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def to_object(name, m, coll=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(q) for q in m.v], [], m.f)
    if m.uv:
        ul = me.uv_layers.new(name="UVMap")
        flat = [c for f in m.uv for u in f for c in u]
        if len(flat) == 2 * len(ul.data):
            ul.data.foreach_set("uv", flat)
    me.update()
    o = bpy.data.objects.new(name, me)
    if coll:
        bpy.context.scene.collection.objects.link(o)
    return o


def settle(
    p, garments, pose, collider, frames=30, keys=6, start=None, bend=0.35, gap=0.006, slack=0.0
):
    """Runs Blender's cloth with the body moving from its rest pose into `pose`; returns settled vertices.
    slack: how much more cloth there is than body (0.05 is five per cent), which is what makes it crease.
    """
    sc = bpy.context.scene
    sc.gravity = (0, -9.81, 0)
    move = int(frames * 0.6)
    ts = np.linspace(0, 1, keys)
    steps = [lerp for lerp in (B.lerp_pose(p, start or {}, pose, t * t * (3 - 2 * t)) for t in ts)]

    def animated(name, m, V0):
        o = to_object(name, M(p.skin(steps[0], V0, m.w), m.f))
        o.shape_key_add(name="k0")
        for i, st in enumerate(steps[1:]):
            kb = o.shape_key_add(name=f"k{i+1}")
            kb.data.foreach_set("co", p.skin(st, V0, m.w).ravel())
        sk = o.data.shape_keys
        sk.use_relative = False
        for kb in sk.key_blocks:
            kb.interpolation = "KEY_LINEAR"
        fr = [kb.frame for kb in sk.key_blocks]
        sk.eval_time = fr[0]
        sk.keyframe_insert("eval_time", frame=1)
        sk.eval_time = fr[-1]
        sk.keyframe_insert("eval_time", frame=1 + move)
        act = sk.animation_data.action
        try:
            curves = act.fcurves
        except AttributeError:
            curves = act.layers[0].strips[0].channelbags[0].fcurves
        for fc in curves:
            for k in fc.keyframe_points:
                k.interpolation = "LINEAR"
        return o

    co = animated("collider", collider, collider.v)
    cm = co.modifiers.new("c", "COLLISION")
    co.collision.thickness_outer = gap
    co.collision.thickness_inner = 0.02
    co.collision.cloth_friction = 12
    obs = []
    for g, pin, stiff in garments:
        o = animated(g.mat, g, g.v)
        vg = o.vertex_groups.new(name="pin")
        for i, w in enumerate(pin):
            if w > 0:
                vg.add([i], float(w), "REPLACE")
        c = o.modifiers.new("cloth", "CLOTH")
        s = c.settings
        s.quality = 7
        s.mass = 0.22
        s.tension_stiffness = s.compression_stiffness = 16 * stiff
        s.shear_stiffness = 6 * stiff
        s.bending_stiffness = bend * stiff
        s.tension_damping = s.compression_damping = 8
        s.air_damping = 1.5
        s.shrink_min = -slack
        s.vertex_group_mass = "pin"
        s.pin_stiffness = 6
        c.collision_settings.distance_min = 0.004
        c.collision_settings.collision_quality = 3
        c.collision_settings.use_self_collision = False
        c.point_cache.frame_start, c.point_cache.frame_end = 1, frames
        obs.append(o)
    sc.frame_start, sc.frame_end = 1, frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    res = []
    for o in obs:
        me = o.evaluated_get(dg).to_mesh()
        a = np.zeros(len(me.vertices) * 3)
        me.vertices.foreach_get("co", a)
        res.append(a.reshape(-1, 3))
    for o in obs + [co]:
        bpy.data.objects.remove(o)
    return res


def material(name, col=(0.8, 0.8, 0.8), rough=0.6, metal=0.0, tex=None):
    mt = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mt.use_nodes = True
    nt = mt.node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (*col, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    if tex and not any(n.type == "TEX_IMAGE" for n in nt.nodes):
        im = nt.nodes.new("ShaderNodeTexImage")
        im.image = bpy.data.images.load(tex)
        nt.links.new(im.outputs["Color"], bs.inputs["Base Color"])
    return mt


def select(objs):
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.collection.all_objects):
        if o is not None:
            o.select_set(o in objs)
    bpy.context.view_layer.objects.active = objs[0]


def bake_ao(objs, samples=40, dist=0.35):
    """Ambient occlusion into each object's vertex colours (Cycles)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = dist
    for o in objs:
        me = o.data
        if "AO" not in me.color_attributes:
            me.color_attributes.new("AO", "BYTE_COLOR", "CORNER")
        me.color_attributes.active_color = me.color_attributes["AO"]
        me.color_attributes.render_color_index = 0
        if not me.materials:
            me.materials.append(material("tmp"))
    select(objs)
    sc.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")


def export(objs, path, draco=False):
    select(objs)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=False,
        export_apply=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_image_format="AUTO",
        export_animations=False,
        export_morph=False,
        export_skins=False,
    )
