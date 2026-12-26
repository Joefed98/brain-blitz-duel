"""What the five scenes share: metals, glass, light, stars, sparks. All shapes are built from code; no pictures are loaded."""
import os, sys, json, math
from movesb import *
from mathutils import noise as NZ
ST = json.load(open(os.environ["STATES"]))
W2, H2 = 780, 1584  # the play area: 390 by 792 at twice the size
GOLD, CYAN, RED, ORANGE, VIOLET, GREEN = "#FFC04A", "#22E4FF", "#FF2F4E", "#FF8A2B", "#9A7BFF", "#2BE27A"
STEEL = lambda: mat("#aab6cc", .22, .95, coat=.4); GUN = lambda: mat("#2a3142", .34, .85); BLACK = lambda: mat("#0a0d16", .38, .5, coat=.3); BRASS = lambda: mat("#d9a441", .24, .95, coat=.4)
def rod(a, b, r, m, v=14, parent=None): return obj(bk.tube([tuple(a), tuple(b)], r, v, 1), m, parent=parent)
def noshadow(o): o.visible_shadow = False; o.visible_diffuse = False; return o
def fade(verts, faces, alpha, c, k, key="fade"):
    """A sheet of light whose strength is painted on its points."""
    me = make(None, verts, faces, False); a = me.attributes.new("al", "FLOAT", "POINT"); a.data.foreach_set("value", np.asarray(alpha, np.float32)); q = (key, c, k)
    if q not in MATS:
        m = D.materials.new("f"); t, N, L = nodes(m); N.clear(); at = N.new("ShaderNodeAttribute"); at.attribute_name = "al"; e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k; tr = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); o = N.new("ShaderNodeOutputMaterial"); L.new(at.outputs["Fac"], x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); MATS[q] = m
    return noshadow(obj(me, MATS[q]))
def ribbon(P, w0, w1, a0, a1, c, k, side=(0, 0, 1), mid=True):
    """A streak along points that thins and fades: strongest down its middle."""
    P = np.array(P, float); n = len(P); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; s = np.array(side, float); X = np.cross(d, s) if tuple(side) == (0, 1, 0) else np.cross(d, np.cross(s, d)); X /= np.linalg.norm(X, axis=1)[:, None] + 1e-9; t = np.linspace(0, 1, n)[:, None]; w = w0 + (w1 - w0) * t; a = (a0 + (a1 - a0) * t)[:, 0]
    V_ = np.concatenate([P - X * w, P, P + X * w]); A = np.concatenate([a * 0, a, a * 0]); Fc = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(2) for i in range(n - 1)]; return fade(V_, Fc, A, c, k)
def disc(at, r, c, k, a=1.0, n=40, face=None, inner=0):
    """A soft round of light facing the camera."""
    cam = C.scene.camera; R = (V(cam.location) - V(at)).to_track_quat("Z", "Y").to_matrix() if face is None else V(face).to_track_quat("Z", "Y").to_matrix(); V_ = [tuple(at)]; A = [a]; m = 6; Fc = []
    for j in range(1, m + 1):
        for i in range(n): p = R @ V((math.cos(tau * i / n) * r * j / m, math.sin(tau * i / n) * r * j / m, 0)); V_.append(tuple(V(at) + p)); A.append(a * (1 - j / m) ** 2)
    for i in range(n): Fc.append((0, 1 + i, 1 + (i + 1) % n))
    for j in range(m - 1):
        for i in range(n): Fc.append((1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n))
    return fade(V_, Fc, A, c, k)
def stars(n, box_, seed=1, size=(.02, .06), y=60):
    r = np.random.default_rng(seed); x0, x1, z0, z1 = box_; V_, Fc = [], []
    for i in range(n): x, z = r.uniform(x0, x1), r.uniform(z0, z1); s = r.uniform(*size) * (2.2 if r.random() < .05 else 1); b = len(V_); V_ += [(x - s, y, z), (x, y, z - s), (x + s, y, z), (x, y, z + s)]; Fc.append((b, b + 1, b + 2, b + 3))
    for j, (c, k) in enumerate((("#ffffff", 2.4), ("#a9c8ff", 1.8), ("#ffe3b0", 2.0))): f = Fc[j::3]; noshadow(obj(make(None, V_, f, False), glow(c, k)))
def sparks(at, n, c, k, r0=.1, r1=1.6, seed=3, size=.03, up=0, spread=(1, .5, 1), stretch=2.6, dirn=None, cone=1.0):
    """Little streaks thrown out from a point."""
    r = np.random.default_rng(seed); V_, Fc = [], []
    for i in range(n):
        d = r.normal(size=3) * np.array(spread); d /= np.linalg.norm(d) + 1e-9
        if dirn is not None: d = np.array(dirn, float) + d * cone; d /= np.linalg.norm(d)
        q = r.random() ** .7 * (r1 - r0) + r0; p = np.array(at) + d * q + np.array([0, 0, up * q]); s = size * r.uniform(.4, 1.3) * (1.2 - .7 * (q - r0) / (r1 - r0)); a = np.cross(d, r.normal(size=3)); a /= np.linalg.norm(a) + 1e-9; b = np.cross(d, a); u = len(V_)
        V_ += [p - d * s * stretch, p + a * s, p + b * s, p - a * s, p - b * s, p + d * s * stretch]; Fc += [(u, u + 2, u + 1), (u, u + 3, u + 2), (u, u + 4, u + 3), (u, u + 1, u + 4), (u + 5, u + 1, u + 2), (u + 5, u + 2, u + 3), (u + 5, u + 3, u + 4), (u + 5, u + 4, u + 1)]
    return noshadow(obj(make(None, V_, Fc, False), glow(c, k)))
def flame(at, d, l, r, c1="#fff2cf", c2=ORANGE, k=1.0, seed=1, n=3):
    """A jet: a white heart inside coloured sheaths that fade towards the tip."""
    d = V(d).normalized(); rr = np.random.default_rng(seed); q = d.to_track_quat("Z", "Y").to_matrix()
    for j, (c, kk, f, w) in enumerate(((c2, 3.0 * k, 1.0, 1.0), (mix(c1, c2, .4), 6 * k, .72, .62), (c1, 16 * k, .42, .34))):
        V_, A, Fc = [], [], []; m, u = 16, 20; ph = rr.uniform(0, 6, 3)
        for a in range(m + 1):
            t = a / m; w_ = r * w * (.55 + 1.25 * t ** .6 * (1 - t) ** .8 + .25 * (1 - t)) * (1 - t ** 3)
            for b in range(u): g = tau * b / u; z = w_ * (1 + .16 * math.sin(3 * g + ph[0] + t * 9) * t + .1 * math.sin(5 * g + ph[1] - t * 12) * t); p = q @ V((math.cos(g) * z, math.sin(g) * z, l * f * t)); V_.append(tuple(V(at) + p)); A.append((1 - t) ** 1.1 * (.55 if j < 2 else .95))
        for a in range(m):
            for b in range(u): Fc.append((a * u + b, a * u + (b + 1) % u, (a + 1) * u + (b + 1) % u, (a + 1) * u + b))
        fade(V_, Fc, A, c, kk, "flame")
def bolt_line(a, b, c, k, r=.012, n=9, jit=.12, seed=1, parent=None):
    """A crack of electricity."""
    q = np.random.default_rng(seed); a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); P = [a + (b - a) * i / n + (q.normal(0, jit * L, 3) * (0 < i < n)) for i in range(n + 1)]; return noshadow(obj(bk.tube([tuple(p) for p in P], [r * (1 - .5 * i / n) for i in range(n + 1)], 6, 1), glow(c, k), parent=parent))
def go(name, spp=48, exposure=-.05, clear=False, small=False, **k):
    p = 50 if small and not DRAFT else None; spp = 40 if small else min(spp, 48); return bk.render(name, spp, view="Khronos PBR Neutral", exposure=exposure, bounces=6, clear=clear, pct=p, **k)
