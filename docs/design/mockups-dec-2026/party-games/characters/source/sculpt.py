"""The sculpting kit for the three character directions: smooth solids, a two-bone skeleton and the poses all three share.
Same method as the 3D Captain Joulz (his fields, meshed), so a figure has real joints, muscle, folds and seams. x forward, y the figure's left, z up, ground at z = 0."""
import math, os, pickle, hashlib
import numpy as np
from skimage.measure import marching_cubes
A = lambda *a: np.array(a, dtype=np.float64)
nrm = lambda v: v / (np.linalg.norm(v) + 1e-12)
def rot(yaw=0, pitch=0, roll=0):
    a, b, c = (math.radians(t) for t in (yaw, pitch, roll))
    return np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]) @ np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]) @ np.array([[1, 0, 0], [0, math.cos(c), -math.sin(c)], [0, math.sin(c), math.cos(c)]])
def frame(x, up):
    x = nrm(np.asarray(x, float)); y = np.cross(np.asarray(up, float), x)
    if np.linalg.norm(y) < 1e-6: y = np.cross(A(0, 1, 0), x)
    y = nrm(y); return np.stack([x, y, np.cross(x, y)], axis=1)
def ik(a, t, l1, l2, pole):
    d = t - a; L = np.linalg.norm(d); Lc = min(max(L, abs(l1 - l2) + .02), (l1 + l2) * .995); u = nrm(d); x = (l1 * l1 - l2 * l2 + Lc * Lc) / (2 * Lc); h = math.sqrt(max(0, l1 * l1 - x * x)); p = np.asarray(pole, float); p = nrm(p - u * (p @ u)); return a + u * x + p * h, a + u * Lc
# ---- fields
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k=.007): return -smin(-a, -b, k)
def cone(P, a, b, r1, r2):
    a, b = np.asarray(a, float), np.asarray(b, float); ba = b - a; l2 = float(ba @ ba) + 1e-12; rr = r1 - r2; a2 = max(l2 - rr * rr, 1e-9); il = 1 / l2; pa = P - a; y = pa @ ba; z = y - l2
    x2 = ((pa * l2 - y[..., None] * ba) ** 2).sum(-1); y2 = y * y * l2; z2 = z * z * l2; k = np.sign(rr) * rr * rr * x2
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il - r2, np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il - r1, (np.sqrt(x2 * a2 * il) + y * rr) * il - r1))
def ell(P, c, r, R=None):
    q = P - np.asarray(c, float); q = q @ R if R is not None else q; r = np.asarray(r, float); k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1)) + 1e-9; return k0 * (k0 - 1) / k1
def bx(P, c, half, R=None, rnd=.01):
    q = P - np.asarray(c, float); q = q @ R if R is not None else q; q = np.abs(q) - (np.asarray(half, float) - rnd); return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - rnd
def chain(P, pts, r, k=.01):
    r = [r] * len(pts) if np.isscalar(r) else r; d = None
    for i in range(len(pts) - 1): e = cone(P, pts[i], pts[i + 1], r[i], r[i + 1]); d = e if d is None else smin(d, e, k)
    return d
def curve(pts, n=8):
    p = [np.asarray(q, float) for q in pts]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; o = []
    for i in range(len(p) - 3):
        a, b, c, d = p[i:i + 4]; o += [.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3) for f in np.linspace(0, 1, n, endpoint=False)]
    return o + [p[-2]]
def lerp(r, n): return list(np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r))
def folds(P, c, ax, front, amp, step, reach):
    """Cloth gathered at a joint: soft rings, deepest on the front side, slanting as cloth does."""
    ax = nrm(ax); front = nrm(front - ax * (front @ ax)); q = P - c; t = q @ ax; s = np.cross(ax, front); a = np.arctan2(q @ s, q @ front)
    return amp * np.exp(-((t / reach) ** 2)) * (.35 + .65 * np.clip(np.cos(a), 0, 1)) * np.sin((t + .016 * np.cos(a * 2 + .7) + .010 * np.sin(a * 3)) * 2 * math.pi / step)
# ---- meshing
def mesh(f, lo, hi, step=.01, B=8, normals=True):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); nb = np.maximum(1, np.ceil((hi - lo) / (step * B)).astype(int)); n = nb * B + 1
    c = np.stack(np.meshgrid(*[lo[i] + (np.arange(nb[i]) + .5) * B * step for i in range(3)], indexing="ij"), -1); dc = f(c.reshape(-1, 3)).reshape(nb); near = np.abs(dc) < B * step * 1.55
    d = np.repeat(np.repeat(np.repeat(np.where(dc > 0, 1., -1.), B, 0), B, 1), B, 2); d = np.pad(d, ((0, 1),) * 3, mode="edge").astype(np.float32); ij = np.argwhere(near)
    if not len(ij): return None
    o = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing="ij"), -1).reshape(-1, 3)
    for k in range(0, len(ij), 256): g = (ij[k:k + 256, None, :] * B + o[None]).reshape(-1, 3); d[g[:, 0], g[:, 1], g[:, 2]] = f(lo + g * step)
    if d.min() > 0 or d.max() < 0: return None
    v, F, _, _ = marching_cubes(d, 0., spacing=(step,) * 3); v = v + lo; N = None
    if normals: N = np.stack([f(v + e) - f(v - e) for e in np.eye(3) * step * .35], -1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    return v, F, N
CACHE = os.environ.get("SCULPT_CACHE", "/tmp/sculpt-cache")
SRC = {}
def cached(key, src, fn):
    """A solid is worked out once and kept: key names it, src is the file whose text it depends on."""
    if src not in SRC: SRC[src] = hashlib.md5(open(src, "rb").read() + open(__file__, "rb").read()).hexdigest()[:10]
    f = os.path.join(CACHE, hashlib.md5(repr((key, SRC[src])).encode()).hexdigest() + ".pkl")
    if os.path.exists(f):
        try: return pickle.load(open(f, "rb"))
        except Exception: pass
    r = fn(); os.makedirs(CACHE, exist_ok=True); t = f"{f}.{os.getpid()}"; pickle.dump(r, open(t, "wb")); os.replace(t, f); return r
# ---- skeleton. A pose is told in the figure's own limb lengths, so one pose fits a person, a beast and a machine.
def joints(b, p):
    """b: the body's measures. p: a pose. Hands are offsets from the shoulder in arm lengths; feet are from the ground under the hips in leg lengths."""
    leg, arm = b["thigh"] + b["shin"], b["upper"] + b["fore"]; J = dict(b=b, p=p); J["Rp"], J["Rc"], J["Rh"] = rot(*p["hip"]), rot(*p["chest"]), rot(*p["head"]); st = b["ank"] + leg * .985 + b["hipz"]; x, y, z = p["at"]
    J["pel"] = A(x * leg, y * leg, z * st); mid = nrm(J["Rp"][:, 2] + J["Rc"][:, 2]); J["mid"] = mid; J["wst"] = J["pel"] + J["Rp"][:, 2] * b["low"]; J["chs"] = J["wst"] + mid * b["mid"] * .45 + J["Rc"][:, 2] * b["mid"] * .55
    J["nck"] = J["chs"] + J["Rc"] @ A(*b["neck"]); J["hed"] = J["nck"] + nrm(J["Rc"][:, 2] + J["Rh"][:, 2]) * b["nl"] + J["Rh"] @ A(*b["hoff"])
    for s, sy in (("L", 1), ("R", -1)):
        g = p.get("shrug" + s, (0, 0)); J["sh" + s] = J["chs"] + J["Rc"] @ A(b["shx"] + g[0], sy * b["shw"], b["shz"] + g[1]); J["hp" + s] = J["pel"] + J["Rp"] @ A(0, sy * b["hipw"], -b["hipz"]); h, f = p["hand" + s], p["foot" + s]
        o = A(*h["at"]); o[1] *= sy; pole = A(*h["pole"]); pole[1] *= sy; J["el" + s], J["wr" + s] = ik(J["sh" + s], J["sh" + s] + o * arm, b["upper"], b["fore"], pole)
        o = A(*f["at"]); t = A(o[0] * leg, sy * o[1] * leg + (sy * b["hipw"] * .6), b["ank"] + o[2] * leg); pole = A(*f.get("pole", (1, .12, .1))); pole[1] *= sy; J["kn" + s], J["an" + s] = ik(J["hp" + s], t, b["thigh"], b["shin"], pole)
        d = A(*h["dir"]) if h.get("dir") else nrm(J["wr" + s] - J["el" + s]); u = A(*h.get("up", (0, 1, .2)))
        if h.get("dir"): d[1] *= sy
        u[1] *= sy; J["Rh" + s] = frame(d, u); d = A(*f.get("dir", (1, .2, 0))); d[1] *= sy; u = A(*f.get("up", (0, 0, 1))); u[1] *= sy; J["Rf" + s] = frame(d, u); J["shape" + s] = h.get("shape", "fist")
        k = (J["wr" + s] - J["el" + s]) / b["fore"] - (J["el" + s] - J["sh" + s]) / b["upper"]; a = nrm(J["el" + s] - J["sh" + s]); k = k - a * (k @ a); J["be" + s] = nrm(k) if np.linalg.norm(k) > .12 else nrm(J["Rc"][:, 0] - a * (J["Rc"][:, 0] @ a))
        k = (J["hp" + s] - J["kn" + s]) / b["thigh"] - (J["an" + s] - J["kn" + s]) / b["shin"] * -1; k = -(nrm(J["hp" + s] - J["kn" + s]) + nrm(J["an" + s] - J["kn" + s])); a = nrm(J["an" + s] - J["hp" + s]); k = k - a * (k @ a); J["kf" + s] = nrm(k) if np.linalg.norm(k) > .1 else nrm(J["Rf" + s][:, 0] - a * (J["Rf" + s][:, 0] @ a))
    return J
H = lambda x, y, z, pole=(-.7, .3, -.6), shape="fist", **k: dict(at=(x, y, z), pole=pole, shape=shape, **k)
F = lambda x, y, z=0, dir=(1, .22, 0), **k: dict(at=(x, y, z), dir=dir, **k)
P_ = lambda at, hip, chest, head, L, R, l, r, **k: dict(at=at, hip=hip, chest=chest, head=head, handL=L, handR=R, footL=l, footR=r, **k)
POSES = {
 # weight on the right leg, left fist on the hip, the other loose
 "stand": P_((0, -.04, .985), (6, 2, -5), (-4, -3, 4), (8, 1, -3), H(-.02, .20, -.62, (-.35, 1, 0), "fist", dir=(.4, -.8, -.45), up=(.3, .6, .6)), H(.10, .24, -.90, (-.7, .5, 0), "loose", up=(.2, 1, 0)), F(.12, .26, 0, (.93, .42, 0)), F(-.03, .06, 0, (1, .20, 0))),
 "ready": P_((0, 0, .90), (0, 10, 0), (0, 14, 0), (0, -4, 0), H(.42, .16, -.42, (-.5, .8, -.4)), H(.42, .16, -.42, (-.5, .8, -.4)), F(.10, .30, 0, (.9, .4, 0)), F(-.16, .30, 0, (.9, .45, 0))),
 "run": P_((0, 0, .985), (8, 14, 0), (-22, 24, 0), (6, 2, 0), H(.60, -.20, -.02, (-.1, .5, -.9)), H(-.66, .22, -.44, (-.8, .2, .7), dir=(.45, 0, -.9)), F(-.82, .02, .44, (.30, 0, -.95), pole=(1, 0, -.1)), F(.55, .0, .36, (.92, 0, .38), pole=(1, .1, .6))),
 "run2": P_((0, 0, .95), (-8, 16, 0), (22, 26, 0), (-6, 0, 0), H(-.62, .24, -.42, (-.8, .2, .7), dir=(.45, 0, -.9)), H(.60, -.22, .0, (-.1, .5, -.9)), F(.42, .02, .50, (.95, 0, -.25), pole=(1, .1, .6)), F(-.62, .0, .10, (.70, 0, -.72), pole=(1, 0, .1))),
 # feet going one way, body another: arms wheel
 "slide": P_((-.06, 0, .80), (0, -12, 0), (0, -20, 6), (0, 16, 0), H(.30, .74, .46, (-.4, .5, -.7), "open", dir=(.4, .8, .5), up=(-.6, 0, .8)), H(-.30, .80, .20, (-.5, .2, -.8), "open", dir=(-.3, .9, .3), up=(-.3, 0, 1)), F(.66, .16, .02, (.86, .2, .46), pole=(.6, .4, 1)), F(.10, .32, 0, (.95, .3, .1), pole=(.8, .7, .8))),
 "flail": P_((.10, 0, .92), (0, 14, 8), (0, 16, 12), (0, -14, -4), H(.28, .60, .72, (-.4, .8, .1), "open", dir=(.3, .5, .85), up=(-1, .2, .2)), H(-.30, .74, .42, (-.6, .4, -.4), "open", dir=(-.2, .8, .6), up=(-.4, 0, 1)), F(-.44, .30, .36, (.6, .2, -.77), pole=(1, .6, .1)), F(.02, .02, 0, (1, .1, 0))),
 "brace": P_((-.08, 0, .72), (0, 24, 0), (0, 22, 0), (0, -10, 0), H(.46, .48, -.10, (-.4, .9, -.2), "open", dir=(.8, .3, .4), up=(-.4, 0, 1)), H(.36, .52, -.22, (-.4, .9, -.2), "open", dir=(.8, .3, .4), up=(-.4, 0, 1)), F(.20, .46, 0, (.8, .6, 0), pole=(1, .8, .3)), F(-.24, .42, 0, (.8, .6, 0), pole=(1, .8, .3))),
 "stomp": P_((0, -.03, .98), (0, -4, -8), (0, 8, -4), (0, 10, 0), H(-.24, .60, .30, (-.6, .5, -.4)), H(.10, .66, .22, (-.5, .5, -.6)), F(.42, .22, .62, (.96, .2, -.15), pole=(1, .4, .8)), F(-.02, .02, 0, (1, .3, 0))),
 "squash": P_((-.04, 0, .62), (0, 28, 0), (0, 30, 0), (0, -18, 0), H(.30, .40, -.66, (-.3, 1, .2), "open"), H(.30, .40, -.66, (-.3, 1, .2), "open"), F(.12, .52, 0, (.8, .6, 0), pole=(1, .9, .4)), F(.12, .52, 0, (.8, .6, 0), pole=(1, .9, .4))),
 "windup": P_((-.12, 0, .80), (-26, 18, 0), (-44, 24, 0), (30, -10, 0), H(.60, -.14, -.02, (.1, .7, -.7), "open", dir=(.8, 0, .6), up=(-.5, 0, .9)), H(-.62, .26, .10, (-.7, .5, .3), "fist", dir=(.7, 0, .5)), F(.52, .16, 0, (1, .1, 0), pole=(1, .3, .3)), F(-.52, .30, 0, (.7, .6, 0), pole=(1, .5, .2))),
 # the whole body behind two open hands
 "shove": P_((.14, 0, .84), (6, 32, 0), (6, 40, 0), (0, -12, 0), H(.90, -.10, .20, (0, .9, -.6), "open", dir=(.35, .05, .95), up=(-1, 0, .3)), H(.92, -.10, .14, (0, .9, -.6), "open", dir=(.35, .05, .95), up=(-1, 0, .3)), F(.44, .10, 0, (1, .1, 0), pole=(1, .3, .3)), F(-.86, .10, .08, (.80, .1, -.60), pole=(1, .2, 0))),
 # struck in the chest: folded back, off both feet, limbs left behind
 "hit": P_((-.20, 0, 1.04), (0, -26, 6), (10, -8, 8), (-8, -30, 6), H(.78, .20, .24, (.2, .9, -.2), "open", dir=(.9, .1, .25), up=(-.3, 0, 1)), H(.72, .34, .30, (.2, .9, .2), "open", dir=(.8, .3, .4), up=(-.3, 0, 1)), F(.72, .10, .52, (.55, .1, .83), pole=(.6, .5, 1)), F(.52, .26, .30, (.66, .2, .70), pole=(.7, .6, 1))),
 # falling on their back through the air, reaching for the edge
 "fly": P_((0, 0, .90), (0, -62, 10), (-10, -48, 14), (0, -18, 4), H(.46, .50, .66, (-.2, 1, 0), "open", dir=(.6, .3, .75), up=(-.7, 0, .7)), H(.10, .62, .72, (-.5, .9, 0), "open", dir=(.2, .5, .85), up=(-1, 0, .2)), F(.92, .14, .92, (.10, .2, 1), up=(-1, 0, 0), pole=(.2, .3, 1)), F(.62, .40, .60, (.45, .4, .8), up=(-1, 0, .5), pole=(.6, .6, 1))),
 "cheer": P_((0, 0, .985), (0, -4, 4), (-8, -12, 0), (4, -16, 0), H(.10, .34, .92, (.3, 1, .1), dir=(.05, .1, 1), up=(-1, .2, 0)), H(.06, .44, .86, (.3, 1, .1), dir=(.05, .1, 1), up=(-1, .2, 0)), F(.14, .30, 0, (.9, .45, 0)), F(-.10, .20, 0, (.9, .45, 0))),
 "win": P_((0, 0, 1.10), (6, -4, 6), (14, -12, 4), (-4, -16, -2), H(.06, .30, -.56, (-.4, 1, .1), dir=(.5, -.5, .4)), H(.24, .06, .98, (.4, .8, .1), dir=(.12, 0, 1), up=(-1, .2, 0)), F(-.46, .14, .44, (.3, .1, -.95), pole=(1, .3, -.1)), F(.16, .06, .22, (.62, 0, -.78), pole=(1, .1, .3))),
 # standing on the weight, one hand on its cable
 "ride": P_((0, 0, .86), (0, 6, 0), (-12, 4, 0), (10, 2, 0), H(.10, .02, .96, (.3, 1, -.2), dir=(0, -.1, 1), up=(-1, .2, 0)), H(.46, .42, .30, (-.2, .8, -.6), dir=(.4, .1, .9), up=(-1, .2, 0)), F(.10, .32, 0, (.85, .5, 0), pole=(1, .7, .2)), F(-.06, .34, 0, (.85, .5, 0), pole=(1, .7, .2))),
}
POSES["fist"] = POSES["win"]
def warm(fn, L, n=4):
    """Works out many solids at once, a process each."""
    import multiprocessing as mp
    with mp.get_context("fork").Pool(n) as p: p.map(fn, list(dict.fromkeys(L)), chunksize=1)
