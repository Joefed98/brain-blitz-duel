from bk import *
from human import Body
import numpy as np, tx
from PIL import Image

R = np.random.default_rng(3)
a = np.ones((512, 512, 3)) * tx.rgb("#8b9098")
a *= (1 + 0.10 * tx.noise(512, 512, 1.3, 1.3, 3) + 0.05 * tx.noise(512, 512, 4, 4, 4))[..., None]
sp = tx.noise(512, 512, 1.1, 1.1, 9)
a[sp > 1.5] *= 1.5
a[sp < -1.5] *= 0.52
tx.save(a, "c_gran.png")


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
    for f in keep:
        try:
            q = bm.faces.new([mp[i] for i in f][::1])
        except ValueError:
            continue
        rg = max({RG[i] for i in f}, key=lambda z: sum(RG[i] == z for i in f))
        q.material_index = order.index(rg if rg in order else "top")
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


# spectators: the same body in a coat, three poses, light enough to fill a stand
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
export("crowd", CR)
export("stone", [ST])
