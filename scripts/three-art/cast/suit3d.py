"""python -I suit3d.py <work dir> <out dir> <who>: one of the cast's colours for the Captain's own 3D model.

The model never changes: public/3d/captain/captain.glb keeps its shape, joints and light. This only asks, for each of its
corners, which plate of the signed armour (armoury/forge.py) stands over it in the pose the model was built in, and keeps that
plate's colour. <out dir>/<who>.bin: three bytes (sRGB) a corner, the model's surfaces in name order; src/lib/three/captain3d.ts
lays it on the light he already has.
"""
import json, os, struct, sys
from pathlib import Path

work, out, who = sys.argv[1:]
here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parent / "captain"), str(here / "armoury")]
import numpy as np

poses = f"{work}/bind"
os.makedirs(poses, exist_ok=True)
if not os.path.exists(f"{poses}/captain.npz"):
    import human
    from bake import BIND
    from pose import save

    parts, J = human.build(dict(BIND), 1.25)
    save(f"{poses}/captain.npz", parts, J)
sys.argv = [sys.argv[0], "--", poses]
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import forge

p, r = forge.p, forge.r
data = np.load(f"{poses}/captain.npz")
forge.who = who
h, f, l, weight = forge.looks[who]
p.setup(h, f, l, 0, weight)
forge.mantle(data)
bpy.context.view_layer.update()

srgb = lambda c: [min(255.0, max(0.0, x) ** (1 / 2.2) * 255) for x in c[:3]]
# The enamel is a graph in the signed source: its weave, its rim and its base, as they mix face on.
base = np.array(list(bytes.fromhex(forge.finishes[who][0])), float)
ENAMEL = {"switch": 0.72 * base + 0.28 * np.array([0x54, 0, 0x0E])}


def colour(m):
    q = m.node_tree.nodes.get("Principled BSDF").inputs
    if m.name.split(".")[0] == "P":
        return ENAMEL.get(who, base)
    if q["Emission Strength"].default_value > 0.6:
        return srgb(q["Emission Color"].default_value)
    return srgb(q["Base Color"].default_value)


deps = bpy.context.evaluated_depsgraph_get()
VS, FS, CS = [], [], []
n = 0
for o in r.scene.objects:
    if o.type not in ("MESH", "CURVE") or o.hide_render:
        continue
    ev = o.evaluated_get(deps)
    me = ev.to_mesh()
    if not me or not me.polygons or not me.materials:
        continue
    pal = [colour(m) for m in me.materials]
    VS += [ev.matrix_world @ v.co for v in me.vertices]
    for q in me.polygons:
        FS.append([n + i for i in q.vertices])
        CS.append(pal[min(q.material_index, len(pal) - 1)])
    n += len(me.vertices)
    ev.to_mesh_clear()
tree = BVHTree.FromPolygons(VS, FS)
CS = np.array(CS)

blob = open(here / "../../../public/3d/captain/captain.glb", "rb").read()
size = struct.unpack("<I", blob[12:16])[0]
doc, raw = json.loads(blob[20 : 20 + size]), blob[28 + size :]


def read(i, t, k, stride):
    a = doc["accessors"][i]
    v = doc["bufferViews"][a["bufferView"]]
    return np.stack([np.frombuffer(raw, t, k, v["byteOffset"] + v.get("byteStride", stride) * j) for j in range(a["count"])])


rng = np.random.default_rng(7)
near = rng.normal(size=(7, 3)) * 0.0035
near[0] = 0
colours = bytearray()
for node in sorted(doc["nodes"], key=lambda d: d["name"]):
    at = doc["meshes"][node["mesh"]]["primitives"][0]["attributes"]
    P = read(at["POSITION"], "<i2", 3, 8) / 32767 * node["scale"][0] + np.array(node["translation"])
    N = read(at["NORMAL"], "i1", 3, 4) / 127
    P, N = (np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1) for a in (P, N))
    got = np.zeros((len(P), 3))
    for i, (x, m) in enumerate(zip(P, N)):
        m = m / max(1e-6, np.linalg.norm(m))
        hits = []
        for d in near:
            q = V(x + d)
            _, _, j, _ = tree.ray_cast(q + V(m) * 0.055, -V(m), 0.11)
            if j is None:
                _, _, j, _ = tree.find_nearest(q)
            hits.append(CS[j])
        got[i] = np.mean(hits, 0)
    colours += np.round(got).astype(np.uint8).tobytes()
    print(node["name"], len(P), np.round(got.mean(0)).tolist(), flush=True)
os.makedirs(out, exist_ok=True)
open(f"{out}/{who}.bin", "wb").write(bytes(colours))
print(who, len(colours), "bytes")
