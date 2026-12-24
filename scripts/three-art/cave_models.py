"""
Roofbound's cave (December 2026 looks build; display only, never read by a sim), from the signed mockup's own scripts.

    python scripts/three-art/cave_models.py <flip source> [--check]

<flip source> is the mockup's folder, checked out outside the repo (docs/design/mockups-dec-2026/claude/action/flip/source,
lava.py, cave.py and outside.py; docs/design/signed-dec-2026/flip/SOURCE.md names the branch). They model the stone; here it is
cut down for a phone and taken apart so any dealt course can be built of it: one row of spikes, one stretch of each surface.
No outside data. Writes public/3d/flip/cave.glb and src/lib/three/games/flipCave3d.data.ts.
"""
import hashlib
import json
import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]).resolve()
sys.path[:0] = [str(HERE), str(SRC)]
import common as C  # noqa: E402  (first: it brings bpy)
import bmesh  # noqa: E402
import bpy  # noqa: E402
import cave as K  # noqa: E402
import lava as L  # noqa: E402

TMP = Path(tempfile.mkdtemp(prefix="cave-models-"))


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def cut(o, most, angle=34):
    """Fewer triangles, its colours kept, and lit as the whole model is: every corner keeps the whole model's own slope there."""
    have = tris(o)
    if angle:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        if o.data.has_custom_normals:
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    whole = o.copy()
    whole.data = o.data.copy()
    bpy.context.collection.objects.link(whole)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if have > most:
        d = o.modifiers.new("d", "DECIMATE")
        d.ratio = most / have
        d.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier="d")
        if angle:
            t = o.modifiers.new("n", "DATA_TRANSFER")
            t.object = whole
            t.use_loop_data = True
            t.data_types_loops = {"CUSTOM_NORMAL"}
            t.loop_mapping = "POLYINTERP_NEAREST"
            bpy.ops.object.modifier_apply(modifier="n")
    bpy.data.objects.remove(whole)
    print(o.name, have, "->", tris(o))
    return o


def part(o, name, keep, move=0.0):
    """The faces of a model whose middle `keep` takes, as a model of their own, moved along the run."""
    n = o.copy()
    n.data = o.data.copy()
    bpy.context.collection.objects.link(n)
    n.name = n.data.name = name
    bm = bmesh.new()
    bm.from_mesh(n.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, move, 0))
    bm.to_mesh(n.data)
    bm.free()
    return n


def row(seed_rows, r, name):
    """One row of the mockup's bed of `seed_rows`: whole shards, told apart by the place each springs from."""
    shards, sill = L.spikes(seed_rows, f"bed{name}")
    bpy.data.objects.remove(sill)
    lo = 0.56 * r
    # A shard is five faces of ten points each (lava.py spikes), added whole.
    each = 50
    co = [v.co.y for v in shards.data.vertices]
    mid = {i: sum(co[i * each:(i + 1) * each]) / each for i in range(len(co) // each)}
    mine = {i for i, y in mid.items() if lo - 0.02 <= y < lo + 0.58}
    n = shards.copy()
    n.data = shards.data.copy()
    bpy.context.collection.objects.link(n)
    n.name = n.data.name = name
    bm = bmesh.new()
    bm.from_mesh(n.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index // each not in mine], context="VERTS")
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, -lo - 0.28, 0))
    bm.to_mesh(n.data)
    bm.free()
    bpy.data.objects.remove(shards)
    print(name, tris(n))
    return n


C.fresh_scene()
# The slabs' own builder with its outline taken in longer steps: every face and bevel stays, on under half the triangles.
finer = L.resample
L.resample = lambda P, step, *a, **k: finer(P, step * 2.6, *a, **k)
objs = [
    L.floor(), L.wall("wallA", 13), L.wall("wallB", 14), L.ceiling(), L.haunch(), cut(L.boulders("bank", 3, 0.36), 800, 0),
    K.cluster(5, 7, 0.75), K.cluster(6, 5, 0.95), K.cluster(7, 8, 0.6),
    cut(L.stretch(1, K.LEN, "pad1"), 700, 0), cut(L.stretch(2, K.LEN, "pad2"), 2600, 0), cut(L.stretch(3, K.LEN, "pad3"), 5200), cut(L.stretch(1, K.LEN, "pad4", True), 700, 0),
]
L.resample = finer
for o in objs:
    print(o.name, tris(o))
for i, (n, r) in enumerate(((4, 0), (4, 1), (4, 2), (4, 3), (3, 0), (3, 1))):
    objs.append(row(n, r, f"row{i}"))
shards, sill = L.spikes(4, "sill4")
bpy.data.objects.remove(shards)
objs += [cut(part(sill, "lip", lambda c: c.y < 0.06), 420), cut(part(sill, "side", lambda c: 0.1 < c.y < 0.72), 160)]
bpy.data.objects.remove(sill)
for tag, a, b in (("1", "#3A2428", "#8FE6FF"), ("2", "#3A2428", "#7C858E"), ("3", "#3A2428", "#D8B078"), ("4", "#D98A08", "#FFF0A8")):
    # The rim a surface is set in: 1 unit of its two long sides, and one end.
    k = L.kerb(f"kerb{tag}", 3.0, K.HEX(a), K.HEX(b))
    W = K.H - 0.16
    objs += [part(k, f"rimside{tag}", lambda c: abs(c.x) > W - 0.14 and 0.0 <= c.y <= 3.0 and abs(abs(c.x) - W) < 0.14 and not (c.y < 0.135 and abs(c.x) < W - 0.13)), part(k, f"rimend{tag}", lambda c: c.y < 0.14 and abs(c.x) < W - 0.01)]
    bpy.data.objects.remove(k)
src = (SRC / "outside.py").read_text()
O = {"__name__": "outside_parts", "__file__": str(SRC / "outside.py")}
if not hasattr(L, "rock"):
    L.rock = lambda *a, **k: None  # the cliff's, seen only from outside: not on the branch, and not used here
exec(compile(src, "outside.py", "exec"), O)
objs.append(O["door"]())

full = TMP / "full.glb"
K.export(str(full), objs)
glb = C.quantize_glb(full.read_bytes())
ts = ("/** Roofbound's cave, cut down from the signed mockup's (scripts/three-art/cave_models.py; display only, never read by a sim). */\n"
      f'export const FLIPCAVE_3D_URL = "/3d/flip/cave.glb?v={hashlib.sha256(glb).hexdigest()[:10]}";\n'
      f"/** The .glb's size in bytes. */\nexport const FLIPCAVE_3D_BYTES = {len(glb)};\n"
      "/** Each prop's bounds in its own frame (y up), read from the exported file. */\n"
      f"export const FLIPCAVE_3D_BOUNDS: Readonly<Record<string, {{ min: readonly number[]; max: readonly number[] }}>> = {json.dumps(C.glb_bounds(glb), sort_keys=True)};\n")
out = {C.ROOT / "public/3d/flip/cave.glb": glb, C.ROOT / "src/lib/three/games/flipCave3d.data.ts": ts.encode()}
if "--check" in sys.argv:
    bad = [str(p) for p, b in out.items() if not p.exists() or p.read_bytes() != b]
    print(f"FAIL: stale {bad}" if bad else "PASS: Roofbound's models rebuild byte for byte")
    sys.exit(1 if bad else 0)
for p, b in out.items():
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b)
print(f"flip/cave.glb {len(glb)} bytes")
