"""Round two's sculpting kit. The skeleton, the boots, the gloves and the way plates are cut are the first round's (../../cast/source);
this adds what that round lacked: suits in panels of their own colours, jagged plates, floating plates, flame, and heat that runs along a limb."""
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); CAST1 = os.path.join(os.path.dirname(os.path.dirname(HERE)), "cast", "source"); sys.path[:0] = [HERE, CAST1]
import heroes as H1, body
from heroes import *
from body import *
SG = (("L", 1), ("R", -1))
sm01 = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def seg(P, a, b): d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1), (P - a) @ d / (d @ d)
def around(P, a, b, face, out):
    """Degrees round a limb: 0 at `face`, 90 at `out`, -90 on the inside."""
    ax = norm(b - a); f = norm(face - ax * (face @ ax)); o = np.cross(ax, f); o = o if o @ out > 0 else -o; q = P - a; return np.degrees(np.arctan2(q @ o, q @ f))
class Zones:
    """Where each point of the suit lies: which limb, how far along it, how far round it. Panels, stripes and piping are drawn with it."""
    def __init__(z, P, J):
        z.P, z.J = P, J; Rc, Rp = J["Rc"], J["Rp"]; z.c = (P - J["chs"]) @ Rc; z.p = (P - J["pel"]) @ Rp; L = {}
        for s, sy in SG:
            L["u" + s] = (J["sh" + s], J["el" + s], .9); L["f" + s] = (J["el" + s], J["wr" + s], .9); L["t" + s] = (J["hp" + s], J["kn" + s], 1.15); L["s" + s] = (J["kn" + s], J["an" + s], 1.0)
        z.L = L; z.K = list(L); z.d = {k: seg(P, a, b) for k, (a, b, w) in L.items()}; D = np.stack([z.d[k][0] / L[k][2] for k in z.K], -1); z.body = np.minimum(np.linalg.norm((P - J["chs"]) @ Rc / V(1.2, 1.9, 2.0), axis=-1), seg(P, J["chs"], J["pel"])[0] / 1.55); z.w = np.argmin(D, -1); z.m = D.min(-1); z.torso = z.body < z.m
    def on(z, k): return (~z.torso) & np.isin(z.w, [i for i, n in enumerate(z.K) if n[0] in k])
    def t(z): return np.take_along_axis(np.stack([z.d[k][1] for k in z.K], -1), z.w[..., None], -1)[..., 0]
    def az(z):
        o = np.zeros(z.w.shape)
        for i, k in enumerate(z.K):
            s = k[1]; sy = 1 if s == "L" else -1; a, b, _ = z.L[k]; leg = k[0] in "ts"; f = z.J["kf" + s] if leg else z.J["be" + s]; out = (z.J["Rp"] if leg else z.J["Rc"])[:, 1] * sy; q = z.w == i
            if q.any(): o[q] = around(z.P[q], a, b, f if np.linalg.norm(np.cross(f, norm(b - a))) > .15 else z.J["Rc"][:, 0], out)
        return o
    def side(z, wide=26, legs=True, arms=True, body=True, at=95):
        """A stripe down the outside of the legs, the arms and the ribs. Below nought is inside."""
        d = np.full(z.w.shape, .05); a = (np.abs(z.az() - at) - wide) * RAD * .075
        if legs: q = z.on("ts"); d[q] = a[q]
        if arms: q = z.on("uf"); d[q] = (np.abs(np.abs(z.az()[q]) - 95) - wide) * RAD * .05
        if body: q = z.torso; d[q] = (np.abs(np.degrees(np.arctan2(np.abs(z.c[q][..., 1]) * .75, z.c[q][..., 0])) - 82) - wide * .9) * RAD * .13
        return d
def mouth(P, w, ax, r):
    """The hollow inside a cuff: r wide at w, and narrowing up the arm."""
    t = (P - w) @ ax; return np.linalg.norm(np.cross(P - w, ax), axis=-1) - r - .9 * np.minimum(t, 0)
class Suit(Make):
    """Make, with marks: numbers worked out at every corner of a part, that its material reads (a, b: distance to a panel's edge; h: heat or height, 0 to 1)."""
    def bracer(m, s, *a, **k):
        """A gauntlet with a hollow mouth: a flat end is a mirror, and catches the lamp as a white disc."""
        J = m.J; e, w = J["el" + s], J["wr" + s]; ax = norm(w - e); L = np.linalg.norm(w - e); base = k.get("field") or (lambda P: lower(P, J, s)); th = k.get("thick", .013); t1 = k.get("t1", .90); put = m.put
        cup = lambda P: base(P) - (th - .007) + .9 * np.maximum(t1 * L - (P - e) @ ax, 0)
        m.put = lambda n, f, *q: put(n, lambda P: smax(f(P), -cup(P), .002), *q)
        try: return super().bracer(s, *a, **k)
        finally: del m.put
    def __init__(m, B, pose, fine): super().__init__(B, pose, fine); m.marks = {}
    def mark(m, part, **k): m.marks.setdefault(part, {}).update(k)
    def blade(m, name, c, R, pts, half, step=.0036, k=.003, thin=.35, ridge=0):
        """A plate cut to an outline: x and z of R across it, y through it. ridge: raised along its middle, like a sword."""
        pts = np.array(pts, float); r = float(np.abs(pts).max()) * 1.42 + .02; mid = pts.mean(0)
        def f(P): p = (P - c) @ R; d = poly2(p[..., 0], p[..., 2], pts); return smax(d, np.abs(p[..., 1]) - half * np.clip(thin + np.clip(-d, 0, .06) / .06 * (1 + ridge), thin, 1 + ridge), k)
        ce = c + R @ V(mid[0], 0, mid[1]); rr = float(np.linalg.norm(pts - mid, axis=1).max()) + .025; m.put(name, f, ce, rr, step); return f
    def bolt(m, name, a, ax, side, length, wide, half=.008, jags=3, step=.0036, edge=None, seed=0, taper=.0, ridge=.3):
        """A shard of lightning, from a along ax: straight runs that step sideways and end in a point. edge: a second name, for the light along its spine."""
        ax = norm(ax); n = norm(np.cross(ax, side)); R = np.stack([norm(np.cross(n, ax)), n, ax], 1); L, W = length, wide; up, dn = [], []
        for i in range(jags): t0, t1 = i / jags, (i + 1) / jags; w0, w1 = W * (1 - t0 * .72), W * (1 - t1 * .72); o = W * .55 * i * (1 - taper); up += [(o + w0 * .5, t0 * L + (.02 * L if i else 0)), (o + w1 * .5 + W * .10, t1 * L + .03 * L)]; dn += [(o - w0 * .5, t0 * L - (.05 * L if i else 0)), (o - w1 * .5 + W * .10, t1 * L - .02 * L)]
        o = W * .55 * (jags - 1) * (1 - taper) + W * .4; up[-1] = (o + .02 * W, L * 1.03); dn = dn[:-1]; pts = up + dn[::-1]; m.blade(name, a, R, pts, half, step, ridge=ridge)
        if edge: q = np.array(pts); c0 = q.mean(0); m.blade(edge, a, R, [tuple(c0 + (p - c0) * (.93, .80) + V(0, 0)[:2] * 0) if False else (p[0] * .52 + (np.interp(p[1], [0, L], [0, o])) * .48, p[1] * .93 + .02 * L) for p in q], half * 1.45, step, ridge=ridge)
        return R
    def flame(m, name, at, way, length, wide, n=5, seed=0, up=None):
        """Tongues of fire leaving `at`, bending the way the air goes. h runs from the root to the tip."""
        r = np.random.default_rng(seed); at = np.asarray(at, float); way = norm(way); up = norm(V(0, 0, 1) if up is None else up); fr = frame(way, up); T = []
        for i in range(n):
            a = i / max(1, n - 1) * 2 - 1 if n > 1 else 0; l = length * (1 - .45 * abs(a)) * (.80 + .35 * r.random()); o = fr @ V(0, a * wide * .8, (r.random() - .5) * wide * .5); p = [at + o]; ph = r.random() * 6; pts = [p[0]]
            for j in range(1, 7): t = j / 6; pts.append(at + o * (1 - .3 * t) + way * l * t + up * l * .16 * t * t + fr @ V(0, math.sin(ph + t * 5) * l * .07 * t, math.cos(ph + t * 4) * l * .05 * t))
            T.append((pts, [wide * (.62 if i % 2 else .72) * (1 - t ** 1.5) * (.55 + 1.3 * t * (1 - t) + .25) + .002 for t in np.linspace(0, 1, 7)]))
        def f(P):
            d = None
            for pts, w in T:
                for j in range(6): e = cone(P, pts[j], pts[j + 1], w[j], w[j + 1]); d = e if d is None else smin(d, e, wide * .16)
            return d
        m.put(name, f, at + way * length * .5, length * .85 + wide, max(.0050, length * .011)); m.mark(name, h=lambda P: np.clip((P - at) @ way / (length * 1.05), 0, 1), b=lambda P: np.linalg.norm(np.cross(P - at, way), axis=-1) / wide)
    def arc(m, name, a, b, r=.006, jag=.05, seed=0, n=9):
        """A spark jumping from a to b."""
        g = np.random.default_rng(seed); d = b - a; L = np.linalg.norm(d); p = [a + d * t + (g.normal(0, jag, 3) if 0 < t < 1 else 0) for t in np.linspace(0, 1, n)]; q = [p[0]]
        for i in range(len(p) - 1): q += [p[i] + (p[i + 1] - p[i]) * t for t in (.5, 1)]
        m.lay(name, tubev(q, [r * (1 - .6 * abs(2 * t - 1)) for t in np.linspace(0, 1, len(q))], 6))
    def rope(m, name, pts, r, n=12, closed=False): m.lay(name, tubev(curve([np.asarray(p, float) for p in pts], 10) if not closed else pts, r, n, closed))
    def ring(m, name, c, R, rad, half=.02, thick=.014, a0=0, a1=360, step=.0040):
        """A band standing round the x axis of R; a0..a1 the part of it that is there."""
        def f(P):
            q = (P - c) @ R; d = smax(np.abs(np.hypot(q[..., 1], q[..., 2]) - rad) - thick, np.abs(q[..., 0]) - half, .004)
            if a1 - a0 < 359: a = np.degrees(np.arctan2(q[..., 1], q[..., 2])) % 360; md, hw = (a0 + a1) / 2, (a1 - a0) / 2; d = smax(d, (np.abs((a - md + 180) % 360 - 180) - hw) * RAD * rad, .003)
            return d
        m.put(name, f, c, rad + thick + half + .02, step)
    def helmplate(m, name, f, **k): m.helm(name, f, **k)
    def pecs(m, name, lift=.012, pts=((.010, .098), (.060, .128), (.150, .112), (.178, .050), (.128, -.030), (.052, -.052), (.010, -.030)), dy=0, step=.0036):
        """Two cut plates on the breastplate, with the gap between them."""
        m.on_chest(name, lambda y, z: poly2(np.abs(y), z - dy, np.array(pts, float)), lift, step)
    def coil(m, name, a, b, r0, r1, turns, wire, n=26, a0=0):
        """A winding: wire laid round the line from a to b."""
        ax = norm(b - a); u = norm(np.cross(ax, V(.3, .9, .1))); w = np.cross(ax, u); T = np.linspace(0, 1, int(n * turns) + 1); m.lay(name, tubev([a + (b - a) * t + (u * math.cos(a0 + t * turns * 2 * math.pi) + w * math.sin(a0 + t * turns * 2 * math.pi)) * (r0 + (r1 - r0) * t) for t in T], wire, 10))
    def suit(m, cut=None, boots=True, hands=True, **k):
        """The body in its suit. cut(P): what is left out of it (a leg that ends at a blade, a forearm that is not there)."""
        o = body.cloth
        if cut: body.cloth = lambda P, J: smax(o(P, J), cut(P), .004)
        try: m.base(**k)
        finally: body.cloth = o
        for s in "LR":
            if not boots: m.out.pop("boot" + s, None), m.out.pop("sole" + s, None)
            if not hands: m.out.pop("glove" + s, None), m.out.pop("glovecuff" + s, None)
    def strip(m, name, pts, side, half, thick):
        """A flat bar swept along pts, square at its edges. side: which way it is wide."""
        Q = np.array(curve([np.asarray(p, float) for p in pts], 10)); n = len(Q); D_ = np.gradient(Q, axis=0); D_ /= np.linalg.norm(D_, axis=1, keepdims=True); W = side - D_ * (D_ @ side)[:, None]; W /= np.linalg.norm(W, axis=1, keepdims=True); N_ = np.cross(D_, W); h = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(half)), half) if not np.isscalar(half) else np.full(n, half); t = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(thick)), thick) if not np.isscalar(thick) else np.full(n, thick)
        c = [Q + W * (a * h)[:, None] + N_ * (b * t)[:, None] for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))]; vs, F = [], []
        for i in range(4): a, b = c[i], c[(i + 1) % 4]; o = len(vs) * n; vs += [a, b]; F += [(o + j, o + n + j, o + n + j + 1) for j in range(n - 1)] + [(o + j, o + n + j + 1, o + j + 1) for j in range(n - 1)]
        v = np.concatenate(vs + [np.stack([q[0] for q in c]), np.stack([q[-1] for q in c])]); o = 8 * n; F += [(o, o + 1, o + 2), (o, o + 2, o + 3), (o + 6, o + 5, o + 4), (o + 7, o + 6, o + 4)]; m.lay(name, (v, np.array(F)))
    def dress(m, stripe=22, at=95, legs=True, arms=True, flex=True, a=None):
        """The suit's own marks: a is the stripe (or what the design draws), b the ribbed joints at the knee, the elbow and the waist, r how far along the limb."""
        J = m.J; keep = {}
        def Z(P): return keep.setdefault(len(P), Zones(P, J))
        def fb(P):
            z = Z(P); t = z.t(); d = np.full(t.shape, .05); q = z.on("ut"); d[q] = (.80 - t[q]) * .32; q = z.on("fs"); d[q] = (t[q] - .13) * .32; q = z.torso; w = (P[q] - J["wst"]) @ norm(J["Rc"][:, 2] + J["Rp"][:, 2]); d[q] = np.abs(w - .005) - .062; return d
        def fr(P): z = Z(P); q = z.torso; L = np.array([np.linalg.norm(z.L[k][1] - z.L[k][0]) for k in z.K]); r = z.t() * L[z.w]; r[q] = (P[q] - J["wst"]) @ norm(J["Rc"][:, 2] + J["Rp"][:, 2]); return r
        m.mark("cloth", a=(lambda P: a(Z(P))) if a else (lambda P: Z(P).side(stripe, legs, arms, True, at)), r=fr, **({"b": fb} if flex else {}))
def _even(f, e, k):
    w = f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); c = np.bincount(w[:, 0], minlength=len(e)) + 1e-9
    for _ in range(k): e = .5 * e + .5 * np.bincount(w[:, 0], e[w[:, 1]], len(e)) / c
    return e.astype(np.float32)
def rim(v, f, n, R=.020, F=.012):
    """How far each corner of a plate is from the plate's own edge, so its material can border it. An edge is where the surface has turned a corner within R,
    rounded or sharp: the mean of the directions it faces there gets shorter, and it does so smoothly, so the border runs true."""
    from scipy.spatial import cKDTree
    if n is None: n = np.zeros_like(v); t = v[f]; q = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); [np.add.at(n, f[:, i], q) for i in range(3)]; n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
    if np.ptp((v - v.mean(0)) @ np.linalg.svd((v - v.mean(0))[::max(1, len(v) // 4000)], full_matrices=False)[2][2]) < .050:  # a thin blade: its corners are sharp, so look for them close to
        s = np.median(np.linalg.norm(v[f[:, 0]] - v[f[:, 1]], axis=1)); _, i = cKDTree(v).query(v, 20, workers=2); q = (n[i] * n[:, None]).sum(-1).min(1) < .10
        if q.sum() < 8: return np.full(len(v), .05, np.float32)
        e, _ = cKDTree(v[q]).query(v, workers=2); return _even(f, np.maximum(e - s * .8, 0), 9)
    d, i = cKDTree(v).query(v, min(180, len(v)), distance_upper_bound=R, workers=2); ok = d < R; i = np.where(ok, i, 0); m = n[i]; ok = ok & ((m * n[:, None]).sum(-1) > -.35); w = ok * (1 - (d / R) ** 2 * .6).clip(0); m = np.linalg.norm((m * w[..., None]).sum(1), axis=1) / w.sum(1)
    q = m < .90
    if q.sum() < 8: return np.full(len(v), .05, np.float32)
    e, _ = cKDTree(v[q]).query(v, workers=2); e = np.where(q, F * ((m - .74) / .16).clip(0, 1), F + e); return _even(f, e, 26)
def flame_way(m): a, b = flow_of(m.pose["name"]); return norm(V(*a) * .5 + V(*b) * .5)
import hashlib, inspect, pickle
SRC = hashlib.md5(b"".join(open(p, "rb").read() for p in (os.path.join(CAST1, "body.py"), __file__))).hexdigest()[:10]
