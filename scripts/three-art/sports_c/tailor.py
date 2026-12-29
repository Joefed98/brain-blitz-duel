"""
Cut-and-sewn kit for body.py's athletes: shirts, jackets, shorts and trousers with true hems, draped in Blender's cloth.

A garment starts as the body's own surface with the anatomy smoothed out of it, is cut along exact lines (hem, cuff,
collar), given room where cloth hangs instead of hugging, and settled on the moving body.
"""

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import ConvexHull

import body as B
import dress as D
from dress import M

ARM = ("upperarm", "lowerarm", "wrist", "metacarpal", "finger")
LEG = ("upperleg", "lowerleg", "foot", "toe")


def share(m, keys):
    """How much of each vertex belongs to the bones whose names start with `keys`."""
    b = B.base()
    return m.w[:, [k for k, n in enumerate(b.order) if n.startswith(keys)]].sum(1)


def clip(m, f):
    """Keeps the part of the mesh where f >= 0, with its edge exactly on f = 0 and no slivers left along it."""
    v, w, f = m.v.copy(), m.w.copy(), np.asarray(f, float).copy()
    ed = sorted({tuple(sorted((q[i - 1], q[i]))) for q in m.f for i in range(len(q))})
    done = set()
    for a, c in ed:  # a vertex close to the line moves onto it
        if f[a] * f[c] < 0:
            t = f[a] / (f[a] - f[c])
            i, t_ = (a, t) if t < 0.4 else (c, t) if t > 0.6 else (None, 0)
            if i is not None and i not in done:
                v[i] = m.v[a] + (m.v[c] - m.v[a]) * t_
                w[i] = m.w[a] + (m.w[c] - m.w[a]) * t_
                f[i] = 0
                done.add(i)
    V, W = list(v), list(w)
    cut, out = {}, []

    def at(a, c):
        k = tuple(sorted((a, c)))
        if k not in cut:
            t = f[a] / (f[a] - f[c])
            cut[k] = len(V)
            V.append(v[a] + (v[c] - v[a]) * t)
            W.append(w[a] + (w[c] - w[a]) * t)
        return cut[k]

    for q in m.f:
        if max(f[i] for i in q) <= 0:
            continue
        r = []
        for i in range(len(q)):
            a, c = q[i], q[(i + 1) % len(q)]
            if f[a] >= 0:
                r.append(a)
            if f[a] * f[c] < 0:
                r.append(at(a, c))
        if len(r) >= 3:
            out.append(r)
    used = sorted({i for q in out for i in q})
    ix = {k: i for i, k in enumerate(used)}
    return M(np.array(V)[used], [[ix[i] for i in q] for q in out], None, np.array(W)[used], m.mat)


def hull_radius(x, z, th):
    """The radius, at each angle, of the tightest band round these points."""
    h = np.c_[x, z][ConvexHull(np.c_[x, z]).vertices]
    e = np.roll(h, -1, 0) - h
    n = np.c_[e[:, 1], -e[:, 0]]
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    d = (n * h).sum(1)
    c = np.c_[np.cos(th), np.sin(th)] @ n.T
    return np.where(c > 1e-6, d / np.maximum(c, 1e-6), 9).min(1)


def skin_cut(p, keep, mat, it=9, sub=True):
    fi, fc = D.face_centres(p)
    b, reg = B.base(), D.region_of(p)
    k = []
    for i, c in zip(fi, fc):
        r = list(reg[b.faces[i]])
        if keep(max(set(r), key=r.count), c):
            k.append(i)
    m = D.submesh(p, k, mat)
    m.uv = None
    if sub:
        m = D.subdivide(m)
    # the anatomy goes, but the neck keeps its own shape for the collar to sit on
    y = m.v[:, 1] / (p.height / 1.82)
    hold = 1 - 0.85 * np.clip((y - 1.47) / 0.04, 0, 1) * (np.abs(m.v[:, 0]) < 0.12)
    m.v = D.smooth(m.v, m, it * (3 if sub else 1), 0.5, hold=hold)
    return m


def off_skin(p, v, m, gap, it=3):
    """At rest, the cloth stands at least `gap` off the skin."""
    if not hasattr(p, "tree"):
        fi, _ = D.face_centres(p)
        c = D.submesh(p, fi, "c")
        p.tree = (c.v, c.f)
    topo = D.neighbours(m)
    for _ in range(it):
        d = clear(v, m.f, *p.tree, gap)
        s = D.smooth(d, m, 3, 0.5, topo=topo)
        n = lambda q: np.linalg.norm(q, axis=1, keepdims=True)  # noqa: E731
        v = v + np.where(n(d) > n(s), d, s)
    return D.smooth(v, m, 2, 0.4, topo=topo)


def largest(m):
    """The one piece of cloth, without scraps left by the cut."""
    par = list(range(len(m.v)))

    def root(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i

    for f in m.f:
        for i in f[1:]:
            par[root(i)] = root(f[0])
    r = np.array([root(i) for i in range(len(m.v))])
    k = np.bincount(r).argmax()
    keep = np.where(r == k)[0]
    ix = {a: i for i, a in enumerate(keep)}
    return M(m.v[keep], [[ix[i] for i in f] for f in m.f if r[f[0]] == k], None, m.w[keep], m.mat)


def skirt(p, m, y0, hem, ease, grow):
    """Carries the shirt down from its cut at y0 as a plain tube round the hips, so nothing of the legs is in it."""
    cnt = {}
    for f in m.f:
        for i in range(len(f)):
            cnt[(f[i], f[(i + 1) % len(f)])] = 1
    nxt = {a: c for a, c in cnt if (c, a) not in cnt and abs(m.v[a][1] - y0) < 1e-4}
    loop = [next(iter(nxt))]
    while nxt.get(loop[-1]) not in (None, loop[0]):
        loop.append(nxt[loop[-1]])
    L = m.v[loop]
    zc = -0.005
    th = np.arctan2(L[:, 2] - zc, L[:, 0])
    base = np.hypot(L[:, 0], L[:, 2] - zc)
    b, reg = B.base(), D.region_of(p)
    fi, _ = D.face_centres(p)
    ids = np.unique([i for q in fi for i in b.faces[q]])
    ids = ids[np.isin(reg[ids], ("spine", "pelvis", "upperleg"))]
    S = p.V[ids]
    n = int(np.ceil((y0 - hem) / 0.011))
    V, W, F = list(m.v), list(m.w), list(m.f)
    prev, r = loop, base
    w0 = m.w[loop].mean(0) * 0
    w0[b.bi["root"]] = 1
    for j in range(1, n + 1):
        y = y0 + (hem - y0) * j / n
        s = S[np.abs(S[:, 1] - y) < 0.022]
        want = hull_radius(s[:, 0], s[:, 2] - zc, th) + ease
        r = np.maximum(want, r) if grow else want * 0.5 + r * 0.5
        row = list(range(len(V), len(V) + len(loop)))
        q = min(1, j / 5)
        for i, a in enumerate(th):
            V.append([r[i] * np.cos(a), y, zc + r[i] * np.sin(a)])
            W.append(m.w[loop[i]] * (1 - q) + w0 * q)
        for i in range(len(loop)):
            k = (i + 1) % len(loop)
            F.append([prev[k], prev[i], row[i], row[k]])
        prev = row
    return M(np.array(V), F, None, np.array(W), m.mat)


def shirt(
    p,
    hem=0.9,
    sleeve=0.66,
    neck=0.0,
    ease=0.010,
    room=0.35,
    flare=0.05,
    cuff=0.10,
    mat="shirt",
    tuck=False,
):
    """tuck: it ends at `hem` inside the waistband.
    sleeve: 0 the shoulder, 1 the elbow, 2 the wrist. room: how straight it hangs from the chest. ease: metres clear of the skin.
    """
    k = p.height / 1.82
    y0 = hem if tuck else max(hem + 0.02, 1.0 * k)
    m = skin_cut(
        p,
        lambda r, c: r in ("spine", "clavicle", "shoulder", "pelvis", "neck", "upperarm")
        or (r == "lowerarm" and sleeve > 0.9)
        or (r == "upperleg" and c[1] > y0 - 0.06)
        or (r == "hand" and sleeve > 1.9),
        mat,
    )
    m.v = m.v + D.normals(m.v, m.f) * ease
    arm = share(m, ARM)
    # along the arm: 0 shoulder, 1 elbow, 2 wrist
    t = np.zeros(len(m.v))
    for s, sx in (("L", 1), ("R", -1)):
        R = p.rest[s]
        q = m.v[:, 0] * sx > 0
        a, c = D.limb_t(p, m.v, R["sh"], R["el"]), D.limb_t(p, m.v, R["el"], R["wr"])
        t = np.where(q, np.where(a < 1, a, 1 + np.maximum(c, 0)), t)
    y = m.v[:, 1]
    # the neck hole: a ring about the neck, a little lower at the throat
    n0, n1 = p.head["neck01"], p.head["neck03"]
    ax = B.norm(n1 - n0)
    d = m.v - n0
    d = d - np.outer(d @ ax, ax)
    r = np.linalg.norm(d, axis=1)
    front = np.clip(d[:, 2] / np.maximum(r, 1e-6), 0, 1)
    hole = r - (0.074 + 0.016 * front**2 + neck) * k
    collar = np.where(y > 1.36 * k, np.maximum(hole, (1.505 - 0.085 * front**2) * k - y), 1)
    f = np.where(arm > 0.5, (sleeve - t) * 0.28, np.minimum(y - y0, collar))
    m = largest(clip(m, f))
    if not tuck:
        m = skirt(p, m, y0, hem, ease, True)
    # the body of it: bridging hollows, hanging from the chest, a little wider at the hem
    v, arm = m.v, share(m, ARM)
    core = (
        np.clip((0.4 - arm) / 0.2, 0, 1)
        * (np.clip((v[:, 1] - hem) / 0.09, 0, 1) if tuck else 1)
        * np.clip((1.36 * k - v[:, 1]) / 0.08, 0, 1)
    )
    zc = -0.005
    th = np.arctan2(v[:, 2] - zc, v[:, 0])
    rad = np.hypot(v[:, 0], v[:, 2] - zc)
    tgt = rad.copy()
    body = arm < 0.3
    sel = body & (np.abs(v[:, 1] - 1.27 * k) < 0.03)
    chest = hull_radius(v[sel, 0], v[sel, 2] - zc, th)
    for h in np.arange(hem - 0.01, 1.40 * k, 0.02):
        s_ = body & (np.abs(v[:, 1] - h) < 0.022)
        if s_.sum() < 12:
            continue
        i = np.where(np.abs(v[:, 1] - h) <= 0.0101)[0]
        tgt[i] = np.maximum(rad[i], hull_radius(v[s_, 0], v[s_, 2] - zc, th[i]))
    low = np.clip((1.24 * k - v[:, 1]) / 0.1, 0, 1)
    tgt = tgt + np.maximum(0, chest - tgt) * room * low
    tgt *= 1 + flare * np.clip((1.08 * k - v[:, 1]) / 0.16, 0, 1)
    g = 1 + (tgt / rad - 1) * core
    v[:, 0] *= g
    v[:, 2] = (v[:, 2] - zc) * g + zc
    # sleeves open toward the cuff
    for s, sx in (("L", 1), ("R", -1)):
        R = p.rest[s]
        i = np.where((arm > 0.35) & (v[:, 0] * sx > 0))[0]
        a, c = D.limb_t(p, v[i], R["sh"], R["el"]), D.limb_t(p, v[i], R["el"], R["wr"])
        ax = (
            R["sh"]
            + np.clip(a, 0, 1)[:, None] * (R["el"] - R["sh"])
            + np.clip(c, 0, 1.2)[:, None] * (R["wr"] - R["el"])
        )
        u = np.clip(np.where(a < 1, a, 1 + c) / sleeve, 0, 1)
        v[i] = ax + (v[i] - ax) * (1 + cuff * u)[:, None]
    m.v = off_skin(p, D.smooth(v, m, 6, 0.5), m, ease)
    m.rest = m.v.copy()
    D.planar_uv(m, -0.62, 0.62, 0.78, 1.62)
    return m


def trousers(p, length=0.655, waist=1.0, ease=0.008, room=0.10, taper=0.0, mat="shorts"):
    """length, waist: heights of the leg's hem and the band (rest pose). room: extra width of the leg."""
    m = skin_cut(
        p,
        lambda r, c: r in ("pelvis", "upperleg", "spine", "lowerleg")
        and length - 0.05 < c[1] < waist + 0.05,
        mat,
    )
    m.v = m.v + D.normals(m.v, m.f) * ease
    m = clip(m, np.minimum(m.v[:, 1] - length, waist - m.v[:, 1]))
    v = m.v
    crotch = p.rest["L"]["hip"][1] - 0.085
    for s, sx in (("L", 1), ("R", -1)):
        R = p.rest[s]
        i = np.where((v[:, 0] * sx > 0) & (v[:, 1] < crotch))[0]
        y = v[i, 1]
        up = np.clip((R["hip"][1] - y) / (R["hip"][1] - R["knee"][1]), 0, 1)[:, None]
        lo = np.clip((R["knee"][1] - y) / (R["knee"][1] - R["ankle"][1]), 0, 1)[:, None]
        ax = R["hip"] + up * (R["knee"] - R["hip"]) + lo * (R["ankle"] - R["knee"])
        d = v[i] - ax
        d[:, 1] = 0
        r = np.linalg.norm(d, axis=1)
        g = np.clip((crotch - y) / 0.2, 0, 1)
        want = np.maximum(r, 0.090 - taper * lo[:, 0]) * (1 + room * g)
        q = 1 + (want / r - 1) * np.clip((crotch - y) / 0.08, 0, 1)
        nv = ax + d * q[:, None]
        nv[:, 1] = y
        nv[:, 0] = np.where(nv[:, 0] * sx < 0.006, 0.006 * sx, nv[:, 0])
        v[i] = nv
    m.v = off_skin(p, D.smooth(v, m, 6, 0.5), m, ease)
    m.rest = m.v.copy()
    D.planar_uv(m, -0.4, 0.4, 0.0, 1.12)
    return m


def clear(v, f, over_v, over_f, gap):
    """Lifts cloth that has sunk below the surface it lies on, and spreads the lift so nothing shows as a dent."""
    t = BVHTree.FromPolygons([Vector(q) for q in over_v], over_f)
    d = np.zeros((len(v), 3))
    for i, q in enumerate(v):
        co, n, _, _ = t.find_nearest(Vector(q), 0.06)
        if co is not None:
            s = (Vector(q) - co).dot(n)
            if s < gap:
                d[i] = np.array(co + n * gap) - q
    return d


def finish(m, v, under, gap=0.003, rounds=3, sew=10):
    """The settled cloth, its hems trued, held clear of what is underneath. `under`: [(verts, faces)]."""
    topo = D.neighbours(m)
    v = D.smooth(v, m, 1, 0.5, topo=topo)
    v = D.smooth(v, m, sew, 0.5, hold=topo[1].astype(float), topo=topo)  # a hem is a sewn line
    near = D.smooth(np.repeat(topo[1][:, None].astype(float), 3, 1), m, 0)
    v = D.smooth(v, m, 4, 0.5, hold=np.clip(near[:, 0] + ring(topo), 0, 1) * ~topo[1], topo=topo)
    for _ in range(rounds):
        for ov, of in under:
            d = clear(v, m.f, ov, of, gap)
            L = np.linalg.norm(d, axis=1, keepdims=True)
            s = D.smooth(d, m, 4, 0.5, topo=topo)
            v = v + np.where(L > 0, np.where(np.linalg.norm(s, axis=1, keepdims=True) > L, s, d), s)
    return v


def ring(topo):
    """1 on the row of cloth next to a hem."""
    n, edge, _ = topo
    return np.array([float(any(edge[j] for j in q)) for q in n])


def loops(m):
    """The garment's openings, each an ordered list of vertices."""
    e = {(f[i], f[(i + 1) % len(f)]) for f in m.f for i in range(len(f))}
    nx = {a: c for a, c in e if (c, a) not in e}
    out = []
    while nx:
        a = next(iter(nx))
        L = [a]
        while nx.get(L[-1]) not in (None, a):
            L.append(nx.pop(L[-1]))
        nx.pop(L[-1], None)
        out.append(L)
    return out


def collar(p, m, v, skin_v, skin_f, h=0.016, mat="band"):
    """A knitted band sewn into the neck: from the cloth's edge in to the skin and a little up it."""
    L = max((q for q in loops(m) if m.rest[q, 1].mean() > 1.40 * p.height / 1.82), key=len)
    E = v[L]
    t = BVHTree.FromPolygons([Vector(q) for q in skin_v], skin_f)
    c = E.mean(0)
    up = -B.norm(np.cross(E[len(E) // 3] - E[0], E[2 * len(E) // 3] - E[0]))
    head = skin_v[skin_v[:, 1].argmax()]
    if up @ (head - c) < 0:
        up = -up
    rows = [E + (c - E) * 0.004]
    for s_ in (0.5, 1.0):
        r = []
        for q in E:
            co, n, _, _ = t.find_nearest(Vector(q))
            n = np.array(n)
            r.append(
                q * (1 - s_)
                + (np.array(co) + n * 0.0045) * s_
                + up * h * s_
                + n * 0.002 * (s_ == 0.5)
            )
        r = np.array(r)
        for _ in range(6):
            r = 0.5 * r + 0.25 * (np.roll(r, 1, 0) + np.roll(r, -1, 0))
        rows.append(r)
    rows.append(rows[-1] - up * 0.004 + (c - rows[-1]) * 0.03)
    n = len(L)
    F = []
    for j in range(len(rows) - 1):
        for i in range(n):
            k = (i + 1) % n
            F.append([j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i])
    V = np.concatenate(rows)
    a = V[F[0]]
    if np.cross(a[2] - a[0], a[3] - a[1]) @ (E[0] - c + up * 0.05) < 0:
        F = [f[::-1] for f in F]
    return M(V, F, None, np.tile(m.w[L], (len(rows), 1)), mat)


def below(m, v, y):
    """The settled cloth without the part (rest height under y) that a waistband hides."""
    f = [q for q in m.f if m.rest[q, 1].mean() > y]
    used = sorted({i for q in f for i in q})
    ix = {k: i for i, k in enumerate(used)}
    uv = [u for u, q in zip(m.uv, m.f) if m.rest[q, 1].mean() > y] if m.uv else None
    o = M(v[used], [[ix[i] for i in q] for q in f], uv, m.w[used], m.mat, m.rest[used])
    return o, v[used]


def cuffs(p, m, sleeve, wide=0.09):
    """1 at the end of each sleeve, falling away up the arm: cuffs are doubled cloth and keep their shape."""
    o = np.zeros(len(m.v))
    for s, sx in (("L", 1), ("R", -1)):
        R = p.rest[s]
        q = (m.v[:, 0] * sx > 0) & (share(m, ARM) > 0.5)
        a, c = D.limb_t(p, m.v, R["sh"], R["el"]), D.limb_t(p, m.v, R["el"], R["wr"])
        t = np.where(a < 1, a, 1 + np.maximum(c, 0))
        o = np.where(q, np.clip(1 - (sleeve - t) * 0.28 / (wide * 0.4), 0, 1), o)
    return o


def figure(p, proud=0.010):
    """The body as cloth meets it: (the body itself, the body with its waist and seat bridged and standing proud)."""
    fi, _ = D.face_centres(p)
    c = D.submesh(p, fi, "c")
    k = p.height / 1.82
    v = c.v.copy()
    y = v[:, 1] / k
    tor = share(c, ARM) < 0.3
    zc = -0.005
    th = np.arctan2(v[:, 2] - zc, v[:, 0])
    rad = np.hypot(v[:, 0], v[:, 2] - zc)
    t = rad.copy()
    for h in np.arange(0.84, 1.30, 0.02):
        s = tor & (np.abs(y - h) < 0.022)
        i = np.where(tor & (np.abs(y - h) <= 0.0101))[0]
        t[i] = np.maximum(rad[i], hull_radius(v[s, 0], v[s, 2] - zc, th[i]))
    w = np.clip((y - 0.86) / 0.05, 0, 1) * np.clip((1.28 - y) / 0.08, 0, 1) * tor
    w2 = np.clip((y - 0.82) / 0.05, 0, 1) * np.clip((1.08 - y) / 0.05, 0, 1) * tor
    g = (rad + (t - rad) * w + proud * w2) / rad
    v[:, 0] *= g
    v[:, 2] = (v[:, 2] - zc) * g + zc
    return c, M(v, c.f, None, c.w, "c")
