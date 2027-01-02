"""Round four's armoury. Rounds one to three moulded armour out of soft solids, so every plate came out smooth, like a toy.
Here a plate is cut from sheet: an outline, laid over the body, with a real edge, a bevel, panel lines pressed into it and raised and sunk fields, one plate over another.
Every corner knows how far it is from an edge, so paint chips where it would. The body underneath, its joints and its gloves are still the Captain's own (../../cast/source)."""
import sys, os, math; HERE4 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE4, os.path.join(os.path.dirname(os.path.dirname(HERE4)), "cast-2", "source")]
from kit import *
import shapely
from shapely.geometry import Polygon, LineString, MultiPolygon, box as sbox
import bpy
from mathutils.geometry import delaunay_2d_cdt
from mathutils import Vector
from scipy.interpolate import PchipInterpolator
RAD_ = math.pi / 180
# ------------------------------------------------------------------------------------------- what a plate is laid over
class Car:
    """A surface with flat measures: (u, v) in metres to a place in space. deg(a): how far round `a` degrees is."""
    def N(s, q, e=2e-4):
        a = s.P(q + V(e, 0)) - s.P(q - V(e, 0)); b = s.P(q + V(0, e)) - s.P(q - V(0, e)); n = np.cross(a, b) * s.sg; return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
    def lift(s, q, h): q = np.asarray(q, float); return s.P(q) + s.N(q) * np.asarray(h)[..., None]
    def frame(s, q):
        """At one place: along u, along v, outward."""
        q = np.asarray(q, float)[None]; n = s.N(q)[0]; b = norm(s.P(q + V(0, 1e-3))[0] - s.P(q - V(0, 1e-3))[0]); b = norm(b - n * (n @ b)); return s.P(q)[0], np.stack([np.cross(b, n), b, n], 1)
class Limb(Car):
    """Round a bone from a to b. rows: (part of the way along, front, back, outer, inner radius); 0 degrees is `face`, 90 is `out`."""
    def __init__(s, a, b, face, out, rows, n=2.35):
        s.a, s.L = a, np.linalg.norm(b - a); s.x = norm(b - a); f = norm(face - s.x * (face @ s.x)); o = np.cross(s.x, f); s.o = o if o @ out > 0 else -o; s.f = f; r = np.array(rows, float); s.prof = PchipInterpolator(r[:, 0], r[:, 1:], extrapolate=True); s.K = float(r[:, 1:].mean()) * RAD_; s.n = n; s.sg = 1; s.lo, s.hi = r[0, 0], r[-1, 0]
        q = V(0, .5 * s.L)[None]; s.sg = 1 if (Car.N(s, q)[0] @ s.f) > 0 else -1; s.lo, s.hi = r[0, 0], r[-1, 0]
    def P(s, q):
        th = q[..., 0] / s.K * RAD_; t = q[..., 1] / s.L; r = s.prof(np.clip(t, s.lo, s.hi)); c, si = np.cos(th), np.sin(th); rx = np.where(c > 0, r[..., 0], r[..., 1]); ry = np.where(si > 0, r[..., 2], r[..., 3]); k = (np.abs(c / rx) ** s.n + np.abs(si / ry) ** s.n) ** (-1 / s.n)
        return s.a + s.x * q[..., 1:2] + s.f * (k * c)[..., None] + s.o * (k * si)[..., None]
    def pts(s, p): return [(d * s.K, t * s.L) for d, t in p]
class Trunk(Car):
    """Round the spine. rows: (height above the hips, front, back, half across, squareness); 0 degrees is ahead, 90 his left."""
    def __init__(s, J, rows):
        s.J = J; Rp, Rc = J["Rp"], J["Rc"]; mid = J.get("mid", norm(Rp[:, 2] + Rc[:, 2])); c = [J["pel"] - Rp[:, 2] * .16, J["pel"], J["wst"], J["chs"], J["nck"], J["nck"] + Rc[:, 2] * .10]; z = np.r_[-.16, 0, np.cumsum([np.linalg.norm(c[i + 1] - c[i]) for i in range(1, 5)])]; s.z0 = z
        s.path = PchipInterpolator(z, np.array(c)); w = PchipInterpolator([-.2, 0, z[2], z[3], z[4], 1.2], [0, 0, .40, 1, 1, 1]); s.w = w; s.Rp, s.Rc = Rp, Rc; r = np.array(rows, float); s.prof = PchipInterpolator(r[:, 0], r[:, 1:], extrapolate=True); s.K = float(r[:, 1:4].mean()) * RAD_; s.lo, s.hi = r[0, 0], r[-1, 0]; s.sg = 1; q = V(0, .3)[None]; s.sg = 1 if Car.N(s, q)[0] @ Rc[:, 0] > 0 else -1
    def ax(s, z): w = s.w(z)[..., None]; X = s.Rp[:, 0] * (1 - w) + s.Rc[:, 0] * w; Y = s.Rp[:, 1] * (1 - w) + s.Rc[:, 1] * w; X = X / np.linalg.norm(X, axis=-1, keepdims=True); Y = Y - X * (X * Y).sum(-1, keepdims=True); return X, Y / np.linalg.norm(Y, axis=-1, keepdims=True)
    def P(s, q):
        th = q[..., 0] / s.K * RAD_; z = q[..., 1]; r = s.prof(np.clip(z, s.lo, s.hi)); c, si = np.cos(th), np.sin(th); rx = np.where(c > 0, r[..., 0], r[..., 1]); n = r[..., 3]; k = (np.abs(c / rx) ** n + np.abs(si / r[..., 2]) ** n) ** (-1 / n); X, Y = s.ax(z); return s.path(z) + X * (k * c)[..., None] + Y * (k * si)[..., None]
    def pts(s, p): return [(d * s.K, z) for d, z in p]
class Dome(Car):
    """A shoulder: a squared-off dome over the plane of R (across, down the arm, outward), as deep as h."""
    def __init__(s, c, R, ax, dn, up, h, n=2.5): s.c, s.R, s.a, s.dn, s.up, s.h, s.n, s.sg = c, R, ax, dn, up, h, n, 1; s.sg = 1 if Car.N(s, V(0, 0)[None])[0] @ R[:, 2] > 0 else -1
    def P(s, q): x, y = q[..., 0], q[..., 1]; r = np.abs(x / s.a) ** s.n + np.abs(y / np.where(y > 0, s.dn, s.up)) ** s.n; z = s.h * np.clip(1 - r, .02, 1) ** (1 / s.n); return s.c + x[..., None] * s.R[:, 0] + y[..., None] * s.R[:, 1] + z[..., None] * s.R[:, 2]
    def pts(s, p): return [(x * s.a, y * (s.dn if y > 0 else s.up)) for x, y in p]
class Flat(Car):
    def __init__(s, c, R): s.c, s.R, s.sg = np.asarray(c, float), R, 1; s.sg = 1 if np.cross(R[:, 0], R[:, 1]) @ R[:, 2] > 0 else -1
    def P(s, q): return s.c + q[..., :1] * s.R[:, 0] + q[..., 1:2] * s.R[:, 1]
    def pts(s, p): return p
class Skull(Car):
    """A helmet's smooth shell, given as a solid in the head's own space. band: round and up (degrees, height). patch: straight out from a point, for the crown and the sides."""
    def __init__(s, J, f, z=1., patch=None, R0=.115): s.J, s.f, s.z, s.patch, s.K = J, f, z, patch, R0 * RAD_; s.sg = 1; q = V(0, 0)[None]; n = Car.N(s, q)[0]; o = s.P(q)[0] - J["hed"]; s.sg = 1 if n @ o > 0 else -1
    def ray(s, o, d):
        a, b = np.zeros(d.shape[:-1]), np.full(d.shape[:-1], .30)
        for _ in range(24): m = (a + b) / 2; p = o + d * m[..., None]; i = s.f(np.stack([p[..., 0], np.abs(p[..., 1]), p[..., 2]], -1)) < 0; a, b = np.where(i, m, a), np.where(i, b, m)
        return o + d * ((a + b) / 2)[..., None]
    def P(s, q):
        q = q.reshape(-1, 2) if q.ndim != 2 else q
        if s.patch is None: th = q[..., 0] / s.K * RAD_; o = np.stack([np.zeros(len(q)), np.zeros(len(q)), q[..., 1]], -1); d = np.stack([np.cos(th), np.sin(th), np.zeros(len(q))], -1)
        else: c, D0, U = (V(*k) for k in s.patch); D0 = norm(D0); A = norm(np.cross(U, D0)); B = np.cross(D0, A); o = np.broadcast_to(c, (len(q), 3)); r_ = np.hypot(q[..., 0], q[..., 1])[..., None] + 1e-9; d = D0 * np.cos(r_ / .122) + (q[..., :1] * A + q[..., 1:2] * B) / r_ * np.sin(r_ / .122)
        return s.J["hed"] + (s.ray(o, d) * s.z) @ s.J["Rh"].T
    def pts(s, p): return [(d * s.K, z) for d, z in p] if s.patch is None else p
# ------------------------------------------------------------------------------------------- cutting
def rounded(p, r): return p if not r else p.buffer(-r, join_style="round", quad_segs=4).buffer(2 * r, join_style="round", quad_segs=4).buffer(-r, join_style="round", quad_segs=4)
def dense(c, step):
    c = np.asarray(c, float)[:, :2]; o = []
    for a, b in zip(c[:-1], c[1:]): n = max(1, int(np.ceil(np.linalg.norm(b - a) / step))); o += [a + (b - a) * i / n for i in range(n)]
    return o + [c[-1]]
def polys(g): return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "Polygon" and p.area > 1e-8]
def sheet_(car, G, h=.010, base=0., bev=.0022, lines=(), fields=(), step=.009, back=True, puff=0.):
    """The plate as points and faces, with how far each point is from an edge (e) and whether it lies in a groove (c)."""
    vs, es = [], []
    def ring(c, close=True):
        c = dense(c, step); c = c[:-1] if close and np.allclose(c[0], c[-1]) else c; o = len(vs); vs.extend(c); n = len(c); es.extend([(o + i, o + (i + 1) % n) for i in range(n if close else n - 1)])
    def rings(g): [(ring(p.exterior.coords), [ring(i.coords) for i in p.interiors]) for p in polys(g)]
    for d in (0, bev * .30, bev): rings(G.buffer(-d, join_style="mitre", mitre_limit=2.5) if d else G)
    inner = G.buffer(-bev, join_style="mitre", mitre_limit=2.5); L = []; F = []
    for pts, w, dp in lines:
        ln = LineString(pts); sl = min(w * .3, .0012); b0, b1 = ln.buffer(w / 2, cap_style="flat", quad_segs=3), ln.buffer(w / 2 - sl, cap_style="flat", quad_segs=3); L.append((ln, w, dp, sl, b0)); rings(b0.intersection(G)); rings(b1.intersection(G))
    for R, dz, sl in fields: R = R if hasattr(R, "area") else Polygon(R); R = R.intersection(inner); F.append((R, dz, sl)); rings(R); rings(R.buffer(-sl, join_style="mitre", mitre_limit=2.5))
    x0, y0, x1, y1 = G.bounds; gx, gy = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step * .87)); gx = gx + (np.arange(gy.shape[0])[:, None] % 2) * step / 2; g = np.stack([gx.ravel(), gy.ravel()], -1); g = g[shapely.contains_xy(G.buffer(-bev - step * .3), g[:, 0], g[:, 1])]
    if len(g) and len(vs): from scipy.spatial import cKDTree; d, _ = cKDTree(np.array(vs)).query(g); g = g[d > step * .35]
    vs.extend(g); r = delaunay_2d_cdt([Vector((float(a), float(b))) for a, b in vs], es, [], 0, 1e-7, False); q = np.array([(v.x, v.y) for v in r[0]]); T = np.array([t for t in r[2] if len(t) == 3]); m = q[T].mean(1); T = T[shapely.contains_xy(G, m[:, 0], m[:, 1])]
    a = q[T]; ar = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0]); T = np.where((ar > 0)[:, None], T, T[:, ::-1]); T = T[np.abs(ar) > 1e-12]; use = np.unique(T); re = np.full(len(q), -1); re[use] = np.arange(len(use)); q, T = q[use], re[T]
    pt = shapely.points(q); d = shapely.distance(pt, G.boundary); x = np.clip(d / bev, 0, 1); H = h - bev * (1 - np.sqrt(np.clip(1 - (1 - x) ** 2, 0, 1))); e = d.copy(); c = np.zeros(len(q))
    if puff: H = H + puff * (1 - np.exp(-d / (puff * 1.6)))
    for ln, w, dp, sl, b0 in L: dl = shapely.distance(pt, ln); k = np.clip((w / 2 - dl) / sl, 0, 1); H = H - dp * k; e = np.minimum(e, np.abs(dl - w / 2)); c = np.maximum(c, k)
    for R, dz, sl in F:
        if R.is_empty: continue
        i = shapely.covers(R.buffer(1e-6), pt); dr = shapely.distance(pt, R.boundary); k = np.where(i, np.clip(dr / sl, 0, 1), 0); H = H + dz * k; e = np.minimum(e, dr if dz > 0 else np.abs(dr) + .0005)
        if dz < 0: c = np.maximum(c, np.where(i, .35 * k + .65 * np.exp(-dr / .004) * k, 0))
    ed = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); S = set(map(tuple, ed)); E = np.array([t for t in S if (t[1], t[0]) not in S]); n = len(q); top = car.lift(q, base + H); bot = car.lift(q, np.full(n, base)); v = np.concatenate([top, top, bot]); f = [T] if car.sg > 0 else [T[:, ::-1]]
    if len(E): a, b = E[:, 0], E[:, 1]; sd = np.concatenate([np.stack([a + n, 2 * n + a, 2 * n + b], 1), np.stack([a + n, 2 * n + b, b + n], 1)]); f.append(sd if car.sg > 0 else sd[:, ::-1])
    if back: f.append(T[:, ::-1] + 2 * n if car.sg > 0 else T + 2 * n)
    f = np.concatenate(f); u = np.unique(f); re = np.full(len(v), -1); re[u] = np.arange(len(u)); return v[u], re[f], np.r_[e, np.zeros(n), np.full(n, .02)][u], np.r_[c, np.zeros(n), np.ones(n)][u]
# ------------------------------------------------------------------------------------------- a figure being built
class Rig(Suit):
    """Everything is kept by the surface it wears: out[surface] is a list of solids."""
    def __init__(m, B, pose, fine): super().__init__(B, pose, fine); m.L = {}; m.sz = max(.6, fine)
    def add(m, name, v, f, e=None, c=None, n=None): m.L.setdefault(name, []).append((np.asarray(v, np.float32), np.asarray(f, np.int32), np.full(len(v), .02, np.float32) if e is None else np.asarray(e, np.float32), np.zeros(len(v), np.float32) if c is None else np.asarray(c, np.float32), n))
    def plate(m, name, car, p, h=.010, base=0., bev=.0022, r=.004, lines=(), fields=(), holes=(), step=.009, puff=0., raw=False):
        """p: an outline in the surface's own easy measures (see pts). lines: (points, width, depth). fields: (outline, height, slope)."""
        cv = (lambda q: q) if raw else car.pts; G = p if hasattr(p, "area") else Polygon(cv(p)).buffer(0); G = rounded(G, r)
        for o in holes: G = G.difference(o if hasattr(o, "area") else rounded(Polygon(cv(o)), .002))
        for g in polys(G): m.add(name, *sheet_(car, g, h, base, bev, [(cv(a), w, d) for a, w, d in lines], [(f if hasattr(f, "area") else rounded(Polygon(cv(f)), .0025), z, s) for f, z, s in fields], step * m.sz, True, puff))
    def both(m, fn): [fn(s, sy) for s, sy in SG]
    def lathe(m, name, a, ax, prof, n=28, e=.004, close=True):
        """Turned on a lathe: prof is (along, radius); a repeated point is a sharp corner."""
        ax = norm(ax); u = norm(np.cross(ax, V(.31, .52, .79))); w = np.cross(ax, u); t = np.linspace(0, 2 * math.pi, n, endpoint=False); vs, F, ee = [], [], []; pr = np.array(prof, float)
        for i in range(len(pr) - 1):
            o = len(vs) * n
            for z, r in (pr[i], pr[i + 1]): vs.append(a + ax * z + (np.cos(t)[:, None] * u + np.sin(t)[:, None] * w) * max(r, 1e-5)); ee.append(np.full(n, e))
            j = np.arange(n); k = (j + 1) % n; F += [np.stack([o + j, o + k, o + n + k], 1), np.stack([o + j, o + n + k, o + n + j], 1)]
        v = np.concatenate(vs); f = np.concatenate(F); m.add(name, v, f, np.concatenate(ee)); return u, w
    def screw(m, car, q, r=.0055, h=.0025, name="steel", base=0., raw=False):
        """A dished screw with a six-sided socket."""
        q = np.array(q if raw else car.pts([q])[0], float); p, R = car.frame(q); p = p + R[:, 2] * base; m.lathe(name, p, R[:, 2], [(0, r), (h * .55, r), (h, r * .78), (h, r * .5)], 14, .002); m.lathe("dark", p + R[:, 2] * h * .4, R[:, 2], [(0, r * .55), (h * .3, r * .5), (h * .3, 0)], 6)
    def tube(m, name, pts, r, n=12, k=10, e=.004): v, f = tubev(curve([np.asarray(p, float) for p in pts], k), r, n); m.add(name, v, f, np.full(len(v), e))
    def hose(m, name, pts, r, rib=.35, pitch=.010, n=12):
        """A ribbed hose."""
        Q = np.array(curve([np.asarray(p, float) for p in pts], 14)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; k = int(s[-1] / pitch * 6); t = np.linspace(0, s[-1], max(k, 8)); q = np.stack([np.interp(t, s, Q[:, i]) for i in range(3)], -1); v, f = tubev(q, r * (1 - rib * .5 + rib * .5 * np.cos(t / pitch * 2 * math.pi)), n); m.add(name, v, f)
    def cell(m, a, ax, r=.017, L=.075, cage=3, face=None, cap="brass", glow="cell"):
        """The charge cell. The same one on everybody, and the one thing the whole squad shares: brass caps, a caged glass, and stored light."""
        ax = norm(ax); c = L * .24; b = a + ax * L
        for o, d in ((a, ax), (b, -ax)): m.lathe(cap, o, d, [(0, 0), (0, r * .55), (.0, r * .55), (c * .28, r * .55), (c * .28, r * .98), (c * .28, r * .98), (c * .42, r * 1.10), (c * .60, r * 1.10), (c * .60, r * 1.10), (c * .64, r * .98), (c * .72, r * .98), (c * .76, r * 1.10), (c, r * 1.10), (c, r * 1.10), (c, r * .7)], 24, .003)
        m.lathe(glow, a + ax * c * .9, ax, [(0, r * .80), (L - 1.8 * c, r * .80)], 20); f = norm(np.cross(ax, V(.3, .2, .9))) if face is None else norm(face - ax * (face @ ax)); g = np.cross(ax, f)
        for i in range(cage): t = 2 * math.pi * (i + .5) / cage; d = f * math.cos(t) + g * math.sin(t); m.tube("steel", [a + ax * c * .8 + d * r * .98, b - ax * c * .8 + d * r * .98], r * .11, 6, 2, .002)
    def blade(m, name, c, R, pts, half, step=.0036, **k):
        """A fin: one outline, cut from plate, with a bevel on both faces. x and z of R across it, y through it."""
        for q, Q, w in ((R[:, 0], pts, -1), (-R[:, 0], [(-x, z) for x, z in pts], 1)): m.plate(name, Flat(np.asarray(c, float), np.stack([q, R[:, 2], R[:, 1] * w], 1)), rounded(Polygon(Q).buffer(0), .003), half, 0, .0022, 0, raw=True, step=.012)
    def block(m, name, c, R, size, h=None, ch=.006, bev=.003, lines=(), fields=(), r=.003, base=0.):
        """A box with its corners cut: size (across, along); it stands h up along R's third."""
        a, b = size; k = ch; p = [(-a + k, -b), (a - k, -b), (a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k)]; m.plate(name, Flat(c, R), p, h, base, bev, r, lines, fields, step=.02)
    def pouch(m, name, car, q, size=(.030, .034), h=.030, base=0., raw=False, flap=True):
        q = np.array(q if raw else car.pts([q])[0], float); p, R = car.frame(q); p = p + R[:, 2] * (base - .004); a, b = size; m.block(name, p, R, size, h, .004, .007, r=.005)
        if flap: m.block(name, p + R[:, 2] * (h - .001) + R[:, 1] * b * .42, R, (a * 1.03, b * .56), .005, .004, .002); m.block("web", p + R[:, 2] * (h + .003) + R[:, 1] * b * .1, R, (a * .22, b * .72), .003, .001, .001); m.block("steel", p + R[:, 2] * (h + .005) - R[:, 1] * b * .10, R, (a * .30, .006), .003, .002, .001)
    def solids(m):
        """Everything as {surface: (points, faces, normals or none, marks)}: one solid to a surface."""
        for n, v in m.out.items():
            if v is not None: m.add(n, v[0], v[1], None, None, getattr(v, "n", None))
        o = {}
        for n, l in m.L.items():
            for soft in (True, False):
                q = [a for a in l if (a[4] is not None) == soft]
                if not q: continue
                k = np.cumsum([0] + [len(a[0]) for a in q]); o[n + ("~" if soft else "")] = (np.concatenate([a[0] for a in q]), np.concatenate([a[1] + k[i] for i, a in enumerate(q)]), np.concatenate([a[4] for a in q]).astype(np.float32) if soft else None, dict(e=np.concatenate([a[2] for a in q]), c=np.concatenate([a[3] for a in q])))
        return o
# ------------------------------------------------------------------------------------------- lettering, sprayed on through a stencil
GL = {}
def letters(t, h):
    """Text as an outline, centred, h tall."""
    if "f" not in GL: from fontTools.ttLib import TTFont; f = TTFont(os.environ.get("FONT")); GL["f"] = (f, f.getGlyphSet(), f.getBestCmap())
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    f, gs, cm = GL["f"]; x, A_ = 0, []; cap = f["OS/2"].sCapHeight
    for ch in t:
        n = cm.get(ord(ch), cm.get(32)); pen = DecomposingRecordingPen(gs); gs[n].draw(pen); cs, cur = [], []
        for op, a in pen.value:
            if op == "moveTo": cur = [a[0]]
            elif op == "lineTo": cur.append(a[0])
            elif op == "qCurveTo":
                p0, pp = cur[-1], list(a); on = [(((pp[i][0] + pp[i + 1][0]) / 2, (pp[i][1] + pp[i + 1][1]) / 2) if i < len(pp) - 2 else pp[-1]) for i in range(len(pp) - 1)]
                for c, e in zip(pp[:-1], on): cur += [tuple((1 - k) ** 2 * p0[j] + 2 * k * (1 - k) * c[j] + k * k * e[j] for j in (0, 1)) for k in (.34, .67, 1)]; p0 = e
            elif op == "curveTo": p0 = cur[-1]; b, c, d = a; cur += [tuple((1 - k) ** 3 * p0[j] + 3 * k * (1 - k) ** 2 * b[j] + 3 * k * k * (1 - k) * c[j] + k ** 3 * d[j] for j in (0, 1)) for k in (.25, .5, .75, 1)]
            elif op in ("closePath", "endPath") and len(cur) > 2: cs.append(cur)
        g = None
        for c in cs: p = Polygon(c).buffer(0); g = p if g is None else g.symmetric_difference(p)
        if g is not None: A_.append(shapely.affinity.translate(g, x, 0))
        x += gs[n].width
    g = shapely.union_all(A_); g = shapely.affinity.translate(g, -x / 2, -cap / 2); return shapely.affinity.scale(g, h / cap, h / cap, origin=(0, 0))
import shapely.affinity
def stencil(m, car, g, q, turn=0., name="mark", base=.0102, flip=1, raw=False):
    """Paint lying on a plate. g: an outline about its own middle. turn: degrees. flip -1 where the surface runs the other way round."""
    q = np.array(q if raw else car.pts([q])[0], float); g = shapely.affinity.translate(shapely.affinity.rotate(shapely.affinity.scale(g, flip, 1, origin=(0, 0)), turn, origin=(0, 0)), *q)
    for p in polys(g): m.add(name, *sheet_(car, p, .0005, base, .0002, step=.012 * m.sz, back=False))
BOLT4 = Polygon([(.10, 1), (-.62, -.12), (-.06, -.12), (-.30, -1), (.62, .24), (.05, .24), (.52, 1)])  # the Joulz bolt
def boltmark(h): return shapely.affinity.scale(BOLT4, h / 2, h / 2, origin=(0, 0))
def hexbolt(h):
    """The unit's mark: a bolt cut out of a hexagon."""
    return Polygon([(h / 2 * math.sin(i * math.pi / 3), h / 2 * math.cos(i * math.pi / 3)) for i in range(6)]).difference(boltmark(h * .80).buffer(h * .012))
