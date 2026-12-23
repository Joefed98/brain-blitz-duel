import sys
from bk import *
from human import Body
import numpy as np, tx
from PIL import Image

Q = "draft" in sys.argv
R = np.random.default_rng(3)
a = np.ones((512, 512, 3)) * tx.rgb("#8b9098")
a *= (1 + 0.10 * tx.noise(512, 512, 1.3, 1.3, 3) + 0.05 * tx.noise(512, 512, 4, 4, 4))[..., None]
sp = tx.noise(512, 512, 1.1, 1.1, 9)
a[sp > 1.5] *= 1.5
a[sp < -1.5] *= 0.52
tx.save(a, "c_gran.png")


def stripes(n, base, bands):
    im = Image.new("RGB", (1024, 16), base)
    from PIL import ImageDraw

    d = ImageDraw.Draw(im)
    for a0, a1, c in bands:
        d.rectangle((a0 * 1024, 0, a1 * 1024, 16), fill=c)
    im.save(tx.OUT + n)


G_ = "#f5b32e"
stripes("c_arm.png", "#16307f", [(0.425, 0.575, "#0f2160"), (0.455, 0.545, G_)])
stripes("c_leg.png", "#12151f", [(0.43, 0.57, "#1d2230"), (0.465, 0.535, G_)])
im = Image.new("RGB", (1024, 512), "#16307f")
from PIL import ImageDraw

_d = ImageDraw.Draw(im)
for a0, a1 in ((0.160, 0.175), (0.325, 0.340), (0.660, 0.675), (0.825, 0.840)):
    _d.rectangle((a0 * 1024, 0, a1 * 1024, 512), fill=G_)
_h = int(512 * (1 - 0.15))
_d.rectangle((0, _h, 1024, 512), fill="#12151f")
_d.rectangle((0, _h - 7, 1024, _h), fill=G_)
im.save(tx.OUT + "c_body.png")
reset()
MH = Body(
    [
        ("caucasian-male-young", 1.0),
        ("universal-male-young-maxmuscle-averageweight", 0.55),
        ("universal-male-young-averagemuscle-averageweight", 0.45),
    ]
)
SC = 0.1  # MakeHuman decimetres → metres
rest = MH.V.copy()


def bone_of():
    return np.array(MH.names)[MH.W.argmax(1)]


BO = bone_of()


def region(n):
    if any(k in n for k in ("finger", "metacarpal", "wrist")):
        return "glove"
    if "foot" in n or "toe" in n:
        return "shoe"
    if any(k in n for k in ("upperleg", "lowerleg", "pelvis")) or n == "root":
        return "leg"
    if n.startswith(
        (
            "neck02",
            "neck03",
            "head",
            "eye",
            "jaw",
            "tongue",
            "oris",
            "levator",
            "risor",
            "temporalis",
            "special",
            "oculi",
            "orbic",
        )
    ):
        return "head"
    return "top"


RG = np.array([region(n) for n in BO])
HIP = MH.H["upperleg01.L"][1] + 0.55
for i in range(len(RG)):
    if RG[i] in ("top", "leg") and not any(
        k in BO[i] for k in ("arm", "shoulder", "clavicle", "lowerleg")
    ):
        RG[i] = "top" if rest[i][1] > HIP else "leg"
nb = [[] for _ in range(len(rest))]
for f in MH.F:
    for i in range(len(f)):
        nb[f[i]].append(f[i - 1])
        nb[f[i - 1]].append(f[i])
SHOE = 16


def dress(V):
    """Turn the body into a fitted suit: smooth away anatomy under the jacket and trousers, then stand the cloth off the skin."""
    V = V.copy()
    cl = [i for i in MH.used if RG[i] in ("top", "leg")]
    k = np.array([len(nb[i]) for i in cl])
    NB = [np.array(nb[i]) for i in cl]
    for it in range(7):
        V[cl] = 0.45 * V[cl] + 0.55 * np.array([V[j].mean(0) for j in NB])
    sh = [i for i in MH.used if RG[i] == "shoe"]
    NS = [np.array(nb[i]) for i in sh]
    for it in range(SHOE):
        V[sh] = 0.4 * V[sh] + 0.6 * np.array([V[j].mean(0) for j in NS])
    N = np.zeros_like(V)
    for f in MH.F:
        n = np.cross(V[f[2]] - V[f[0]], V[f[3 if len(f) > 3 else 1]] - V[f[1]])
        for i in f:
            N[i] += n
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    off = {"top": 0.17, "leg": 0.12, "glove": 0.05, "shoe": 0.26, "head": 0}
    o = np.array([off[r] for r in RG])
    for it in range(4):
        o[MH.used] = 0.5 * o[MH.used] + 0.5 * np.array([o[np.array(nb[i])].mean() for i in MH.used])
    return V + N * o[:, None]


def toB(V):
    return (
        np.c_[-V[:, 0], -V[:, 2], V[:, 1]] * SC
    )  # facing +y in Blender would be −z of MH … flipped below


def make(name, aim, mats, twist={}, head=False, sub=1, dec=None, root=None):
    V = dress(MH.pose(aim, twist))
    P = np.c_[-V[:, 0], V[:, 2], V[:, 1]] * SC
    P[:, 0] *= 1  # x right, y forward (away), z up; mirrored in x so it stays right-handed
    zmin = P[MH.used][:, 2].min()
    P[:, 2] -= zmin
    bm = bmesh.new()
    mp = {}
    order = list(mats)
    keep = [f for f in MH.F if head or not any(RG[i] == "head" for i in f)]
    for i in sorted({i for f in keep for i in f}):
        mp[i] = bm.verts.new(P[i])
    UV = bm.loops.layers.uv.new("uv")
    r = rest * SC
    cx = r[:, 0]
    for f in keep:
        try:
            q = bm.faces.new([mp[i] for i in f][::1])
        except ValueError:
            continue
        rg = max({RG[i] for i in f}, key=lambda z: sum(RG[i] == z for i in f))
        fine = STY == "ath"
        b = max({BO[i] for i in f}, key=lambda z: sum(BO[i] == z for i in f))
        key = rg
        if (
            fine
            and rg in ("top", "leg")
            and not any(k in b for k in ("arm", "shoulder", "clavicle", "lowerleg"))
        ):
            key = "top" if c_y(r, f) > (HIP - 1.0) * SC else "leg"
        if fine and key == "top":
            key = "arm" if ("arm" in b or "shoulder" in b) else "top"
        q.material_index = order.index(key if key in order else "top")
        if fine:
            us = []
            for i in f:
                c = r[i]
                if key in ("arm", "leg"):
                    sd = "L" if c[0] > 0 else "R"
                    ch = (
                        ("upperarm01", "lowerarm02")
                        if key == "arm"
                        else ("upperleg01", "lowerleg02")
                    )
                    mid = "lowerarm01" if key == "arm" else "lowerleg01"
                    h, m_, t = (
                        MH.H[ch[0] + "." + sd] * SC,
                        MH.H[mid + "." + sd] * SC,
                        MH.T[ch[1] + "." + sd] * SC,
                    )
                    A_, B_ = (h, m_) if (np.linalg.norm(c - h) < np.linalg.norm(c - t)) else (m_, t)
                    d_ = (B_ - A_) / np.linalg.norm(B_ - A_)
                    w = (c - A_) - d_ * ((c - A_) @ d_)
                    s_ = 1 if sd == "L" else -1
                    if key == "arm":
                        u = math.atan2(w[2], w[1] * 1.0 + w[0] * s_ * 0.3)
                    else:
                        u = math.atan2(w[2], w[0] * s_)
                else:
                    u = math.atan2(c[0], -(c[2] - 0.0))
                us.append(u / (2 * math.pi) + 0.5)
            if max(us) - min(us) > 0.5:
                us = [u + 1 if u < 0.5 else u for u in us]
            for l, i in zip(q.loops, f):
                l[UV].uv = (
                    dict(zip(f, us))[i],
                    min(0.98, max(0.02, (r[i][1] - (HIP - 1.2) * SC) / 0.8)),
                )
        q.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    coll(o)
    o["angle"] = 80
    for k in order:
        me.materials.append(mats[k])
    if sub:
        m = o.modifiers.new("s", "SUBSURF")
        m.levels = m.render_levels = sub
    if dec:
        m = o.modifiers.new("d", "DECIMATE")
        m.ratio = dec
    # the head's own frame, for the helmet
    H = np.array(MH.P["head"])
    RR = MH.R["head"]
    fx = lambda v: Vector((-v[0], v[2], v[1]))
    up = fx(RR @ np.array([0, 1.0, 0])).normalized()
    fw = fx(RR @ np.array([0, 0, 1.0])).normalized()
    c = fx(H) * SC
    c.z -= zmin

    def pt(b, t=1.0):
        v = MH.P[b] + MH.R[b] @ ((MH.T[b] - MH.H[b]) * t)
        w = fx(v) * SC
        w.z -= zmin
        return w

    return o, (c, up, fw), pt


def c_y(r, f):
    return r[f][:, 1].mean()


def mats_of(rg, f, r):
    c = r[f].mean(0)
    if rg == "top":
        if STY == "ath":
            b = BO[f[0]]
            if "arm" in b or "shoulder" in b:  # a gold line down the outside of the sleeve
                h = MH.H[b] * SC
                t = MH.T[b] * SC
                q = (c - h) - (t - h) * ((c - h) @ (t - h)) / ((t - h) @ (t - h))
                if q[1] > 0.0 and abs(q[2]) < 0.012 + 0.0 * abs(q[1]):
                    return "gold"
            if c[2] < -0.02 and c[1] > 0.36 and abs(c[0]) < 0.20 - 0.0 * c[1] and c[1] < 0.52:
                return "gold"
        return "top"
    if rg == "leg":
        if STY == "ath" and abs(c[0]) > 0.0:
            b = BO[f[0]]
            if "leg" in b:
                h = MH.H[b] * SC
                t = MH.T[b] * SC
                q = (c - h) - (t - h) * ((c - h) @ (t - h)) / ((t - h) @ (t - h))
                s = 1 if h[0] > 0 else -1
                if q[0] * s > 0 and abs(q[2]) < 0.014:
                    return "gold"
        return "leg"
    return rg


STY = "ath"
navy = M("suit", "#14276b", 0.52, coat=0.10, coatr=0.4)
blk = M("trous", "#10131f", 0.6)
gold = M("gold", "#f5b32e", 0.42, 0.25, coat=0.3)
glove = M("glove", "#f5b32e", 0.6)
shoe = M("shoe", "#f4f2ec", 0.45, coat=0.3)
helm = M("helm", "#14276b", 0.16, coat=1.0, coatr=0.03)
vis = M("vis", "#0a0d16", 0.05, 0.4, coat=1.0)
trim = M("trim", "#f5b32e", 0.22, 1.0)
brsh = M("brush", "#f5b32e", 0.8)
pole = M("pole", "#1a1c24", 0.25, coat=0.8)
skin = M("skin", "#d9a07c", 0.6)
AM = dict(
    top=M("body", rough=0.5, coat=0.12, coatr=0.4, tex="c_body.png"),
    arm=M("arm", rough=0.5, coat=0.12, coatr=0.4, tex="c_arm.png"),
    leg=M("legm", rough=0.55, coat=0.08, coatr=0.4, tex="c_leg.png"),
    gold=gold,
    glove=glove,
    shoe=shoe,
)


def helmet(name, frame, s=1.0):
    c, up, fw = frame
    rt = fw.cross(up).normalized()
    fw = up.cross(rt)
    R_ = Matrix((rt, fw, up)).transposed().to_4x4()
    c = c + up * 0.075 * s + fw * 0.018
    ob = [
        sph("h", 1, (0, 0, 0), helm, 40, (0.112, 0.136, 0.128)),
        sph("v", 1, (0, 0.016, -0.010), vis, 40, (0.109, 0.139, 0.070)),
        torus("ht", 0.1075, 0.007, (0, 0.004, 0.052), trim, (D(-6), 0, 0), seg=64),
        cyl("hn", 0.070, 0.15, (0, -0.030, -0.130), navy, 0.01),
    ]
    for o in ob:
        o.matrix_world = Matrix.Translation(c) @ R_ @ o.matrix_basis
    return ob


def broom(p, q, name="broom"):  # head at p, grip end at q
    p, q = Vector(p), Vector(q)
    d = (q - p).normalized()
    Rm = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    L = (q - p).length
    ob = [
        cyl("bp", 0.0135, L, (0, 0, L / 2), pole, 0.003, seg=20),
        cyl("bg", 0.0150, 0.32, (0, 0, L - 0.18), gold, 0.004, seg=20),
    ]
    for o in ob:
        o.matrix_world = Matrix.Translation(p) @ Rm @ o.matrix_basis
    fl = Vector((d.y, -d.x, 0))
    a = math.atan2(fl.y, fl.x) if fl.length > 0.05 else 0
    ob += [
        box("bh", (0.21, 0.075, 0.030), (p.x, p.y, p.z + 0.036), pole, 0.010, (0, 0, a)),
        box("bb", (0.20, 0.066, 0.026), (p.x, p.y, p.z + 0.013), brsh, 0.006, (0, 0, a)),
    ]
    return ob


def athlete(name, aim, tw, br):
    o, fr, pt = make(name, aim, AM, tw)
    ob = [o] + helmet(name, fr)
    ob += br(pt)
    apply_all(ob)
    r = join(name, ob)
    return r, pt


# MakeHuman axes: x = its left, y = up, z = forward
def leg(s, up, lo, ft):
    return {
        f"upperleg01.{s}": up,
        f"upperleg02.{s}": up,
        f"lowerleg01.{s}": lo,
        f"lowerleg02.{s}": lo,
        f"foot.{s}": ft,
    }


def arm(s, cl, up, lo, ha=None):
    return {
        f"clavicle.{s}": cl,
        f"shoulder01.{s}": [(1 if s == "L" else -1), -0.25, 0.05] if cl is None else cl,
        f"upperarm01.{s}": up,
        f"upperarm02.{s}": up,
        f"lowerarm01.{s}": lo,
        f"lowerarm02.{s}": lo,
        f"wrist.{s}": ha or lo,
    }


def spine(a, n, h):
    return {
        **{k: a for k in ("spine05", "spine04")},
        **{k: n for k in ("spine03", "spine02", "spine01")},
        "neck01": h,
        "neck02": h,
        "neck03": h,
        "head": h,
    }


slide = {
    "root": [0, 0.36, 0.93],
    **spine([0, 0.40, 0.92], [-0.03, 0.30, 0.95], [0, 0.80, 0.60]),
    **leg("L", [0.40, 0.30, 0.87], [-0.16, -0.90, -0.40], [0.05, -0.22, 0.97]),
    **leg("R", [-0.14, -0.16, -0.98], [-0.04, -0.12, -0.99], [0, -0.55, -0.83]),
    **arm("R", [-0.85, 0.0, 0.52], [-0.12, -0.50, 0.86], [0.06, -0.56, 0.83], [0, -0.35, 0.93]),
    **arm("L", [0.90, 0.05, 0.42], [0.90, -0.36, 0.24], [0.66, -0.55, 0.52], [0.4, -0.5, 0.7]),
}


def curlf(s, t=1.0):  # fingers folded round a grip
    o = {}
    for f in range(2, 6):
        for j, (y, z) in enumerate([(-0.5, 0.75), (-0.95, 0.1), (-0.3, -0.9)]):
            o[f"finger{f}-{j+1}.{s}"] = [0, y, z]
    return o


slide.update(curlf("R"))
slide.update(curlf("L"))
cheer = {
    **spine([0, 0.99, -0.08], [0, 0.98, -0.14], [0, 0.97, 0.20]),
    **leg("L", [0.20, -0.97, 0.10], [0.10, -0.99, -0.04], [0.25, -0.30, 0.92]),
    **leg("R", [-0.20, -0.97, 0.06], [-0.10, -0.99, -0.06], [-0.25, -0.30, 0.92]),
    **arm("L", [0.80, 0.55, 0], [0.62, 0.74, 0.12], [0.10, 0.98, 0.16], [0, 1, 0.1]),
    **arm("R", [-0.80, 0.55, 0], [-0.66, 0.72, 0.10], [-0.06, 0.98, 0.18], [0, 1, 0.1]),
}
for s in "LR":
    for f in range(2, 6):
        for j, d in enumerate([(0, 0.75, 0.65), (0, -0.35, 0.93), (0, -0.85, -0.5)]):
            cheer[f"finger{f}-{j+1}.{s}"] = d
down = {
    **spine([0, 0.96, 0.24], [0, 0.88, 0.46], [0, 0.40, 0.92]),
    **leg("L", [0.12, -0.98, 0.10], [0.04, -0.99, -0.10], [0.2, -0.3, 0.93]),
    **leg("R", [-0.14, -0.98, 0.06], [-0.04, -0.99, -0.10], [-0.2, -0.3, 0.93]),
    **arm("L", [0.88, -0.1, 0.35], [0.20, -0.86, 0.46], [-0.32, -0.22, 0.92], [-0.3, -0.3, 0.9]),
    **arm("R", [-0.88, -0.1, 0.35], [-0.20, -0.86, 0.46], [0.30, -0.20, 0.93], [0.3, -0.3, 0.9]),
}
down.update(curlf("L"))
down.update(curlf("R"))
SHOE = 60  # a smooth shoe where the sole faces the camera
A1, p1 = athlete(
    "slide",
    slide,
    {},
    lambda pt: broom(
        (pt("wrist.L").x - 0.30, pt("wrist.L").y + 0.18, 0.0),
        (pt("wrist.L").x + 0.30, pt("wrist.L").y - 0.30, pt("wrist.L").z + 0.40),
    ),
)
HANDLE = [*p1("finger3-1.R")]
SHOE = 16
A2, p2 = athlete(
    "cheer",
    cheer,
    {},
    lambda pt: broom(
        (pt("finger3-1.R").x + 0.62, pt("finger3-1.R").y, pt("finger3-1.R").z + 0.16),
        (pt("finger3-1.R").x - 0.55, pt("finger3-1.R").y, pt("finger3-1.R").z - 0.12),
    ),
)
A3, p3 = athlete(
    "down",
    down,
    {},
    lambda pt: broom(
        (0.0, pt("wrist.R").y + 0.10, 0.0), (0.0, pt("wrist.R").y + 0.02, pt("wrist.R").z + 0.06)
    ),
)
# the moment after letting go: the same slide, the arm run out after the stone, the hand open, eyes up the sheet
release = {
    **slide,
    **spine([0, 0.40, 0.92], [-0.02, 0.34, 0.94], [0, 0.88, 0.47]),
    **arm("R", [-0.80, 0.05, 0.60], [-0.06, -0.24, 0.97], [0.05, -0.12, 0.99], [0, 0.12, 0.99]),
}
for f in range(2, 6):
    for j, d in enumerate([(0, 0.10, 0.99), (0, 0.02, 1.0), (0, -0.10, 0.99)]):
        release[f"finger{f}-{j+1}.R"] = [(f - 3.5) * -0.07, d[1], d[2]]
SHOE = 60
A5, p5 = athlete(
    "release",
    release,
    {},
    lambda pt: broom(
        (pt("wrist.L").x - 0.30, pt("wrist.L").y + 0.18, 0.0),
        (pt("wrist.L").x + 0.30, pt("wrist.L").y - 0.30, pt("wrist.L").z + 0.40),
    ),
)
# sweeping: leaning over the broom beside the running stone, both hands on the pole, the head flat on the ice
sweep = {
    **spine([0, 0.86, 0.51], [0, 0.66, 0.75], [0, 0.50, 0.86]),
    **leg("L", [0.22, -0.70, 0.68], [0.04, -0.97, -0.24], [0.2, -0.25, 0.95]),
    **leg("R", [-0.20, -0.86, -0.47], [-0.08, -0.74, -0.67], [-0.2, -0.45, 0.87]),
    **arm("R", [-0.80, -0.20, 0.50], [-0.42, -0.80, 0.42], [0.42, -0.12, 0.90], [0.3, -0.4, 0.85]),
    **arm("L", [0.70, -0.20, 0.62], [0.10, -0.80, 0.59], [-0.30, -0.62, 0.72], [-0.2, -0.7, 0.7]),
}
sweep.update(curlf("L"))
sweep.update(curlf("R"))


def sweepbroom(pt):
    hi, lo = pt("finger3-1.R"), pt("finger3-1.L")
    d = (lo - hi).normalized()
    p = lo + d * ((0.03 - lo.z) / d.z)
    SWEEP[:] = [p.x, p.y]
    return broom((p.x, p.y, 0), tuple(hi - d * 0.22))


SWEEP = []
A4, p4 = athlete("sweep", sweep, {}, sweepbroom)
SHOE = 16
# spectators: the same body in a coat, three poses, light enough to fill a stand
STY = "crowd"
coat = M("coat", "#ffffff", 0.8)
trs = M("ctr", "#20242e", 0.8)
sk = M("cskin", "#ffffff", 0.7)
sit = {
    **spine([0, 0.98, 0.10], [0, 0.97, 0.12], [0, 0.99, 0.10]),
    **leg("L", [0.16, -0.05, 0.98], [0.05, -0.99, 0.05], [0, -0.2, 0.98]),
    **leg("R", [-0.16, -0.05, 0.98], [-0.05, -0.99, 0.05], [0, -0.2, 0.98]),
    **arm("L", [0.88, -0.1, 0.2], [0.24, -0.80, 0.50], [-0.42, -0.10, 0.90]),
    **arm("R", [-0.88, -0.1, 0.2], [-0.24, -0.80, 0.50], [0.42, -0.10, 0.90]),
}
clap = {
    **sit,
    **leg("L", [0.10, -0.99, 0.05], [0.05, -0.99, -0.04], [0, -0.3, 0.95]),
    **leg("R", [-0.10, -0.99, 0.05], [-0.05, -0.99, -0.04], [0, -0.3, 0.95]),
    **arm("L", [0.88, 0.1, 0.3], [0.45, -0.50, 0.72], [-0.55, 0.45, 0.70]),
    **arm("R", [-0.88, 0.1, 0.3], [-0.45, -0.50, 0.72], [0.55, 0.45, 0.70]),
}
up_ = {
    **clap,
    **arm("L", [0.8, 0.55, 0], [0.60, 0.76, 0.1], [0.20, 0.96, 0.1]),
    **arm("R", [-0.8, 0.55, 0], [-0.60, 0.76, 0.1], [-0.20, 0.96, 0.1]),
}
CR = []


def split(n, aim):
    o, fr, pt = make(
        n,
        aim,
        dict(
            top=coat,
            leg=trs,
            glove=M("chand", "#ffffff", 0.7),
            shoe=M("cshoe", "#ffffff", 0.7),
            head=sk,
        ),
        {},
        head=True,
        sub=0,
        dec=0.20,
    )
    c, u, f = fr
    hair = sph(
        "hair",
        1,
        (c + u * 0.115 - f * 0.022)[:],
        M("chair", "#ffffff", 0.8),
        14,
        (0.092, 0.108, 0.098),
    )
    apply_all([o, hair])
    bpy.context.view_layer.objects.active = o
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")
    for q in list(bpy.context.selected_objects):
        m = q.material_slots[q.data.polygons[0].material_index].material.name.split(".")[0]
        for i in reversed(range(len(q.data.materials))):
            if q.data.materials[i].name.split(".")[0] != m:
                q.data.materials.pop(index=i)
        q.name = f"{n}_{m}"
        CR.append(q)
    hair.name = f"{n}_chair"
    CR.append(hair)


if not Q:
    for n, a_ in (("sit", sit), ("clap", clap), ("up", up_)):
        split(n, a_)
# the stone: polished granite, a coloured cap and a swept handle (radius 1)
gran = M("gran", rough=0.22, coat=0.7, coatr=0.06, tex="c_gran.png")
band = M("band", "#c9ced6", 0.5)
cap = M("cap", "#ffffff", 0.22, coat=1.0, coatr=0.04)
stl = M("steel", "#e8ecf4", 0.12, 1.0)
g1 = lathe(
    "g", [(0.0, 0.0), (0.44, 0.0), (0.50, 0.02), (0.86, 0.17), (0.985, 0.33)], mat=gran, seg=96
)
g2 = lathe("gb", [(0.985, 0.33), (1.0, 0.36), (1.0, 0.52), (0.985, 0.55)], mat=band, seg=96)
g3 = lathe(
    "g3", [(0.985, 0.55), (0.90, 0.70), (0.72, 0.80), (0.50, 0.835), (0, 0.84)], mat=gran, seg=96
)
for g in (g1, g3):
    boxuv(g, 1.0)
c1 = lathe("c", [(0.46, 0.832), (0.46, 0.865), (0.42, 0.885), (0, 0.895)], mat=cap, seg=72)
c2 = lathe("cb", [(0.09, 0.89), (0.085, 0.91), (0, 0.915)], mat=stl, seg=32)
hd = tube(
    "hd",
    [
        (0, -0.30, 0.88),
        (0, -0.30, 1.02),
        (0, -0.22, 1.15),
        (0, -0.02, 1.185),
        (0, 0.24, 1.18),
        (0, 0.40, 1.20),
    ],
    0.085,
    cap,
    radii=[1.05, 0.95, 0.90, 0.95, 1.0, 0.80],
    bev=8,
    res=8,
)
ST = join("stone", [g1, g2, g3, c1, c2, hd])
import json

json.dump(dict(handle=HANDLE, sweep=SWEEP), open(OUT + "/curl.json", "w"))
if Q:
    world("#cfe0f5", 1.0)
    area((2, -3, 4), 3, 260, "#ffffff", (0, 0, 0.6))
    box("g", (20, 20, 0.1), (1.2, 0, -0.05), M("ice", "#dfeaf4", 0.3))
    A2.location.x = 1.5
    A4.location = (-1.6, 0, 0)
    print("sweep", SWEEP)
    A3.location.x = 3.0
    ST.scale = (0.19,) * 3
    ST.location = (HANDLE[0], HANDLE[1] + 0.02, 0)
    print("handle", HANDLE)
    0 and shot(S + "/out/curl-bl.png", (-0.6, -3.6, 2.0), (1.3, 0.4, 0.8), 38, 1100, 620, 24)
    shot(S + "/out/curl-bl2.png", (-3.6, -2.4, 1.5), (-1.5, 0.4, 0.75), 38, 700, 620, 16)
    shot(S + "/out/curl-bl3.png", (0.6, 1.9, 1.2), (-1.5, 0.4, 0.75), 38, 700, 620, 16)
    sys.exit()
export("athlete", [A1])
export("athlete2", [A2, A3])
export("athlete3", [A4])
export("athlete4", [A5])
export("crowd", CR)
export("stone", [ST])
