"""Captain Joulz for the 3D games: the signed 3D master (docs/design/mockups-dec-2026/claude/captain-joulz, sheet 3) as one jointed model.

    python -I scripts/three-art/captain/bake.py [--keep=<dir>]     (needs bpy, numpy, scipy, scikit-image)

human.py (the master's own source, unchanged but for its unused helmets) builds him once, standing with his limbs clear of
each other. Every part is thinned, given its soft shadow (red) and its worn edge (green), as the master's model3d.py does,
and tied to the joint that carries it. Writes public/3d/captain/captain.glb and src/lib/three/captain3d.data.ts (the
standing pose he was built in and every signed pose, in poses.py's own numbers). src/lib/three/captain3d.ts poses him.
"""
import hashlib, json, os, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../../.."))
sys.path.insert(0, HERE)

import bpy
import numpy as np

import human, poses
from captain import V, frame, norm
from hero import FORE, adult, fwd_of, joints
from poses import F, H

FINE = 1.5
BIND = dict(
    adult=True,
    pelvis=((0, 0, 1.005), (0, 0, 0)), chest=(0, 0, 0), head=(0, 0, 0),
    handL=H(0.03, 0.66, 1.03, (-1, 0.2, 0.2), up=(0.2, 1, 0.9)), handR=H(0.03, -0.66, 1.03, (-1, -0.2, 0.2), up=(0.2, -1, 0.9)),
    footL=F(0.0, 0.225, 0.115, (1, 0.0, 0), pole=(1, 0, 0.1)), footR=F(0.0, -0.225, 0.115, (1, 0.0, 0), pole=(1, 0, 0.1)),
    cape=dict(pts=[(-0.25, 0, 1.02), (-0.29, 0, 0.42)]),
)
SHAPES = ["fist", "open", "flat", "rest"]
BONES = ["pelvis", "waist", "chest", "head"] + [b + s for s in "LR" for b in ("plate", "upper", "fore", "bracer", "hand", "thigh", "shin", "foot")]
# prefix -> the master's surface (captain3d.ts lookOf)
KIND = [("cloth", "cloth"), ("armour", "armour"), ("shellhelm", "armour"), ("heavy", "heavy"), ("vent", "dark"), ("neckseal", "seal"), ("rimvisor", "dark"), ("inset", "dark"), ("earlight", "light"), ("visor", "visor"),
        ("trim", "gold"), ("clasp", "gold"), ("buckle", "gold"), ("bolt", "bolt"), ("glove", "glove"), ("shoe", "boot"), ("sole", "dark"), ("collar", "collar"), ("seam", "dark"), ("slot", "dark")]
# triangles a part keeps
KEEP = {"cloth": 3000, "armourchest": 700, "trimchest": 260, "armourbelt": 180, "buckle": 60, "bolt": 90, "inset": 60, "armourshoulder": 260, "trimshoulder": 120, "armourfore": 220, "trimfore": 60, "glovecuff": 60,
        "glove": 460, "armourshin": 280, "trimshin": 110, "shoe": 340, "sole": 90, "shellhelm": 900, "visor": 410, "rimvisor": 270, "neckseal": 220, "collar": 260, "clasp": 40, "seam": 70, "slot": 60, "vent": 40, "earlight": 50, "armourside": 640, "armourear": 280, "heavybrow": 260, "heavyjaw": 360}

kind = lambda n: next((k for p, k in KIND if n.startswith(p)), "heavy")
keep = lambda n: KEEP.get(max((k for k in KEEP if n.startswith(k)), key=len, default=""), 180)
# the master's names for drawn bolts on the helmet are lamps
LAMP = ("bolthelm", "boltbrow")


def edges(v, f, n):
    i = np.concatenate([f[:, k] for k in range(f.shape[1])]); j = np.concatenate([f[:, (k + 1) % f.shape[1]] for k in range(f.shape[1])])
    i, j = np.concatenate([i, j]), np.concatenate([j, i])
    d = v[j] - v[i]
    c = ((n[j] - n[i]) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9)
    w = np.maximum(np.bincount(i, minlength=len(v)), 1)
    s = np.bincount(i, c, minlength=len(v)) / w
    return 0.5 * s + 0.5 * np.bincount(i, s[j], minlength=len(v)) / w


def smooth(f, n, c, k):
    i = np.concatenate([f[:, a] for a in range(f.shape[1])]); j = np.concatenate([f[:, (a + 1) % f.shape[1]] for a in range(f.shape[1])])
    i, j = np.concatenate([i, j]), np.concatenate([j, i]); w = np.bincount(i, minlength=n) + 1.0
    for _ in range(k):
        c = (np.bincount(i, c[j], minlength=n) + c) / w
    return c


def segment(P, a, b, r):
    d = b - a
    t = np.clip((P - a) @ d / max(d @ d, 1e-9), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * d, axis=1) - r


def weights(name, P, J):
    """(vertices, bones): plates ride whole; the suit and the boot's shaft bend."""
    W = np.zeros((len(P), len(BONES)))
    at = lambda b: BONES.index(b)
    s = name[-1] if name[-1] in "LR" else ""
    if name.startswith("seam"):
        s = next((x for x in "LR" if f"shin{x}" in name or f"fore{x}" in name or f"shoulder{x}" in name), "")
    whole = None
    for p, b in (("armourshoulder", "plate"), ("trimshoulder", "plate"), ("armourfore", "bracer"), ("trimfore", "bracer"), ("glovecuff", "bracer"), ("glove", "hand"), ("armourshin", "shin"), ("trimshin", "shin"), ("seam_armourshin", "shin"), ("sole", "foot")):
        if name.startswith(p):
            whole = b + s
            break
    if whole is None and name.startswith(("armourbelt", "buckle")):
        whole = "pelvis"
    if whole is None and name.startswith(("armourchest", "trimchest", "seam_armourchest", "clasp", "collar", "inset", "armourneck")) or name == "bolt":
        whole = "chest"
    if whole:
        W[:, at(whole)] = 1
        return W
    if name.startswith("shoe"):
        k, a = J["kn" + s], J["an" + s]
        t = np.clip(((P - a) @ norm(k - a) + 0.005) / 0.05, 0, 1)
        W[:, at("shin" + s)], W[:, at("foot" + s)] = t, 1 - t
        return W
    if name.startswith("neckseal"):
        t = np.clip((P[:, 2] - J["nck"][2] + 0.02) / 0.07, 0, 1)
        W[:, at("head")], W[:, at("chest")] = t, 1 - t
        return W
    if name != "cloth":
        W[:, at("head")] = 1
        return W
    y = lambda k: V(0, k, 0)
    D = np.full((len(P), len(BONES)), 9.0)
    D[:, at("pelvis")] = segment(P, J["pel"] - y(0.07), J["pel"] + y(0.07), 0.13)
    D[:, at("waist")] = segment(P, J["wst"] - y(0.05), J["wst"] + y(0.05), 0.12)
    D[:, at("chest")] = segment(P, J["chs"] - y(0.10), J["chs"] + y(0.10), 0.15)
    D[:, at("head")] = segment(P, J["nck"] + V(0, 0, 0.03), J["hed"], 0.055)
    for x in "LR":
        for b, a, e, r in (("upper", "sh", "el", 0.062), ("fore", "el", "wr", 0.045), ("thigh", "hp", "kn", 0.088), ("shin", "kn", "an", 0.058)):
            D[:, at(b + x)] = segment(P, J[a + x], J[e + x], r)
    return np.exp(-(D - D.min(1, keepdims=True)) / 0.013)


def meshes():
    parts, J = human.build(BIND, FINE)
    for n in ("cape", "capein", "capebolt"):
        parts.pop(n, None)
    for sh in SHAPES[1:]:
        parts.update(gloves(sh))
    return {n: p for n, p in parts.items() if p is not None}, J


def gloves(shape):
    """The same glove with another hand in it."""
    J = joints(adult(BIND))
    out = {}
    for s in "LR":
        w, R = J["wr" + s], J["Rhand" + s]
        G = 0.98
        out[f"glove{shape}{s}"] = human.mesh(lambda P: G * human.hand(w + (P - w) / G, w, R, s, shape), w - 0.24, w + 0.24, 0.0036 * FINE)
    return out


def bake(parts):
    """Soft shadow and worn edge on the full parts, then each part thinned with both carried along."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("w"); sc.world.light_settings.distance = 0.55
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = int(os.environ.get("RAYS", 12)); sc.cycles.use_denoising = False
    obs = {}
    for n, part in parts.items():
        v, f = np.asarray(part[0], np.float32), np.asarray(part[1], np.int32)
        me = bpy.data.meshes.new(n)
        me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel())
        me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel())
        me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, f.shape[1], dtype=np.int32))
        me.update(calc_edges=True); me.shade_smooth()
        me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
        me.color_attributes.active_color = me.color_attributes["ao"]
        me.materials.append(bpy.data.materials.new("m"))
        ob = bpy.data.objects.new(n, me); sc.collection.objects.link(ob); obs[n] = ob
    extra = [n for n in obs if any(n.startswith("glove" + s) for s in SHAPES[1:])]
    for group in ([n for n in obs if n not in extra], extra):  # the spare hands stand in the same place: baked apart
        for n, o in obs.items():
            o.hide_render = n not in group
            o.select_set(n in group)
        bpy.context.view_layer.objects.active = obs[group[0]]
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    out = {}
    for n, ob in obs.items():
        me, f = ob.data, np.asarray(parts[n][1])
        c = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes["ao"].data.foreach_get("color", c); c = c.reshape(-1, 4)
        nn = getattr(parts[n], "n", None)
        c[:, 0] = smooth(f, len(c), c[:, 0], 5)
        c[:, 1] = np.clip((edges(np.asarray(parts[n][0], float), f, np.asarray(nn, float)) - 18) / 70, 0, 1) if nn is not None else 0
        c[:, 2:] = 1
        me.color_attributes["ao"].data.foreach_set("color", c.ravel())
        mod = ob.modifiers.new("thin", "DECIMATE"); mod.ratio = min(1.0, keep(n) / max(1, sum(len(p.vertices) - 2 for p in me.polygons)))
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        ev.calc_loop_triangles()
        P = np.empty(len(ev.vertices) * 3, np.float32); ev.vertices.foreach_get("co", P)
        T = np.empty(len(ev.loop_triangles) * 3, np.int32); ev.loop_triangles.foreach_get("vertices", T)
        C = np.empty(len(ev.vertices) * 4, np.float32); ev.color_attributes["ao"].data.foreach_get("color", C)
        P = P.reshape(-1, 3)
        N = grad_normals(parts[n], P, ev)
        out[n] = (P.astype(float), N, C.reshape(-1, 4), T.reshape(-1, 3))
    return out


def grad_normals(part, P, ev):
    """The true surface's normal at each kept corner, so a thin mesh still shades like the master."""
    from hero import grad
    if getattr(part, "f", None) is not None:
        return grad(part.f, P.astype(float))
    N = np.empty(len(P) * 3); ev.vertices.foreach_get("normal", N)
    return N.reshape(-1, 3)


def write(parts, J, path):
    """One node a surface (each spare hand its own): quantized positions, normals, bake, joints and weights, y up."""
    groups = {}
    for n, (P, N, C, T) in parts.items():
        W = weights(n, P, J)
        order = np.argsort(-W, 1)[:, :4]
        w = np.take_along_axis(W, order, 1); w[w < 0.02 * w[:, :1]] = 0
        w = w / w.sum(1, keepdims=True)
        w8 = np.floor(w * 255 + 0.5).astype(int); w8[:, 0] += 255 - w8.sum(1)
        order = np.where(w8 > 0, order, 0)
        hand = next((s for s in SHAPES[1:] if n.startswith("glove" + s)), None)
        key = f"glove_{hand}" if hand else "glove_fist" if n in ("gloveL", "gloveR") else "light" if n.startswith(LAMP) else kind(n)
        g = groups.setdefault(key, dict(P=[], N=[], C=[], W=[], B=[], T=[], n=0))
        yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
        g["P"].append(yup(P)); g["N"].append(yup(N)); g["C"].append(C); g["W"].append(w8); g["B"].append(order); g["T"].append(T + g["n"]); g["n"] += len(P)
    every = np.concatenate([p for g in groups.values() for p in g["P"]])
    mid, half = (every.max(0) + every.min(0)) / 2, float((every.max(0) - every.min(0)).max() / 2)
    buf, views, accs, meshes_, nodes = bytearray(), [], [], [], []

    def view(b, target, stride=None):
        while len(buf) % 4:
            buf.append(0)
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), target=target, **({"byteStride": stride} if stride else {})))
        buf.extend(b)
        return len(views) - 1

    def acc(v, ct, count, ty, **k):
        accs.append(dict(bufferView=v, componentType=ct, count=count, type=ty, **k)); return len(accs) - 1

    total = 0
    for name in sorted(groups):
        g = {k: np.concatenate(v) if k != "n" else v for k, v in groups[name].items()}
        q = np.round((g["P"] - mid) / half * 32767).astype(np.int16); n = len(q)
        pad = lambda a, t: np.concatenate([a, np.zeros((n, 1), t)], 1)
        total += len(g["T"])
        attrs = dict(
            POSITION=acc(view(pad(q, np.int16).tobytes(), 34962, 8), 5122, n, "VEC3", normalized=True, min=(q.min(0) / 1).astype(int).tolist(), max=(q.max(0) / 1).astype(int).tolist()),
            NORMAL=acc(view(pad(np.round(g["N"] * 127).astype(np.int8), np.int8).tobytes(), 34962, 4), 5120, n, "VEC3", normalized=True),
            COLOR_0=acc(view(np.round(np.clip(g["C"], 0, 1) * 255).astype(np.uint8).tobytes(), 34962, 4), 5121, n, "VEC4", normalized=True),
            JOINTS_0=acc(view(g["B"].astype(np.uint8).tobytes(), 34962, 4), 5121, n, "VEC4"),
            WEIGHTS_0=acc(view(g["W"].astype(np.uint8).tobytes(), 34962, 4), 5121, n, "VEC4", normalized=True),
        )
        idx = acc(view(g["T"].astype(np.uint16).tobytes(), 34963), 5123, g["T"].size, "SCALAR")
        meshes_.append(dict(name=name, primitives=[dict(attributes=attrs, indices=idx)]))
        nodes.append(dict(name=name, mesh=len(meshes_) - 1, translation=[round(float(x), 6) for x in mid], scale=[round(half, 6)] * 3))
    while len(buf) % 4:
        buf.append(0)
    doc = dict(asset=dict(version="2.0", generator="scripts/three-art/captain/bake.py"), extensionsUsed=["KHR_mesh_quantization"], extensionsRequired=["KHR_mesh_quantization"], scene=0, scenes=[dict(nodes=list(range(len(nodes))))],
               nodes=nodes, meshes=meshes_, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    js = json.dumps(doc, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    blob = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(blob)
    print("triangles", total, {k: sum(len(t) for t in g["T"]) for k, g in groups.items()}, len(blob), "bytes")
    return blob


# ------------------------------------------------------------------------------------------------ the poses

NAMES = dict(inhale="INHALE", set="SET", brace="BRACE", flail="FLAIL", absorb="ABSORB", exhale="EXHALE", pump="PUMP",
             ease="EASE", tilt="TILT", run="RUN", sprint="SPRINT", dip="DIP", crouch="CROUCH", spring="SPRING", wall="WALL", climb="CLIMB", swing="SWING", fly="FLY", tumble="TUMBLE", sneak="SNEAK", celebrate="CELEBRATE", coil="COIL",
             ready="READY", push="PUSH", tuck="TUCK", landed="LANDED", skid="SKID", spent="SPENT", victor="VICTOR", ride="RIDE", hang="HANG", soar="SOAR", dangle="DANGLE", roofkey="ROOFKEY",
             **{f"cycle{i}": f"CYCLE{i}" for i in range(8)}, **{f"roof{i}": f"ROOF{i}" for i in range(8)})


def flat(p):
    """A pose in his own full-size units (hero.py's adult), as captain3d.ts reads it."""
    p = adult(p)
    r = lambda t: [round(float(x), 3) for x in t]
    J = joints(p)
    o = dict(pelvis=[r(p["pelvis"][0]), r(p["pelvis"][1])], chest=r(p["chest"]), head=r(p["head"]))
    for s in "LR":
        h, f = p["hand" + s], p["foot" + s]
        o["hand" + s] = dict(at=r(h["at"]), pole=r(h["pole"]), dir=r(h.get("dir", norm(J["wr" + s] - J["el" + s]))), up=r(h.get("up", (0, 0, 1))), shape={"claw": "open"}.get(h.get("shape", "fist"), h.get("shape", "fist")))
        o["foot" + s] = dict(at=r(f["at"]), pole=r(f.get("pole", (1, 0.08 if s == "L" else -0.08, 0.1))), dir=r(f.get("dir", (1, 0, 0))), up=r(f.get("up", (0, 0, 1))))
        if "shrug" + s in p:
            o["shrug" + s] = r(p["shrug" + s])
    c = p["cape"]
    o["cape"] = dict(pts=[r(q) for q in c["pts"]], phase=round(float(c.get("phase", 0)), 3), twist=round(float(c.get("twist", 1)), 3), **({"across": r(c["across"])} if "across" in c else {}), **{k: round(float(c[k]), 3) for k in ("cup", "wrap") if k in c}, **({"behind": True} if c.get("behind") else {}))
    return o


def main():
    glb = f"{ROOT}/public/3d/captain/captain.glb"
    if "--poses" not in sys.argv:
        parts, J = meshes()
        write(bake(parts), J, glb)
    blob = open(glb, "rb").read()
    data = {k: flat(getattr(poses, v)) for k, v in NAMES.items()}
    with open(f"{ROOT}/src/lib/three/captain3d.data.ts", "w") as f:
        f.write("/** Captain Joulz's 3D model and signed poses (written by scripts/three-art/captain/bake.py; display only, never read by a sim). */\n")
        f.write('import type { CaptainPose } from "./captainPose";\n\n')
        f.write(f'export const CAPTAIN_3D_URL = "/3d/captain/captain.glb?v={hashlib.sha256(blob).hexdigest()[:10]}";\n/** The .glb\'s size in bytes. */\nexport const CAPTAIN_3D_BYTES = {len(blob)};\n')
        f.write("/** The joints' order in the model. */\nexport const CAPTAIN_BONES = " + json.dumps(BONES) + " as const;\n")
        f.write("/** The pose the model was built in. */\nexport const CAPTAIN_BIND: CaptainPose = " + json.dumps(flat(BIND)) + ";\n")
        f.write("/** Every signed pose, in the master's own numbers (x forward, y his left, z up; he stands 2 tall). */\nexport const CAPTAIN_POSES = {\n" + "".join(f"  {k}: {json.dumps(v)},\n" for k, v in data.items()) + "} as const satisfies Record<string, CaptainPose>;\n")


if __name__ == "__main__":
    main()
