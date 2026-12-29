"""
Home Run's batter, tidied: python3 tidy.py <the built models> <where to write them>   (Blender as a Python module)

In the poses after the swing his arms bend far enough that the skin under his sleeves pokes out through them. Every pose
is the same body on the same texture map, so the skin his shirt covers as he stands in his stance is found once,
and in the poses named here it is made part of the shirt and drawn in a little: what comes through is then cloth, never
skin. Nothing is cut out, so there are no edges to show. The other people are written out as they were.
"""
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from common import fresh_scene
import slim

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
TORN = ("batter_wrap", "batter_follow")
# How far the covered skin is drawn in (metres).
IN = 0.02


def part(objects, name):
    return next(o for o in objects if o.material_slots[0].material.name.split(".")[0].startswith(name))


def welded(mesh):
    """Each vertex's own point: the model has several vertices where a seam runs."""
    seen, at = {}, []
    for v in mesh.vertices:
        at.append(seen.setdefault(tuple(round(c, 5) for c in v.co), len(seen)))
    return at, len(seen)


fresh_scene()
stand = list(slim.load(SRC / "batter_stance.glb").values())
skin, shirt = part(stand, "skin").data, part(stand, "shirt").data
cloth = BVHTree.FromPolygons([v.co for v in shirt.vertices], [tuple(p.vertices) for p in shirt.polygons])
at, n = welded(skin)
out = [Vector() for _ in range(n)]
where = [None] * n
near = [set() for _ in range(n)]
for p in skin.polygons:
    for v in p.vertices:
        out[at[v]] += p.normal * p.area
        where[at[v]] = skin.vertices[v].co
        near[at[v]].update(at[w] for w in p.vertices if w != v)
# Covered: the cloth lies just outside this bit of skin.
covered = [1.0 if cloth.ray_cast(where[i] - out[i].normalized() * 0.004, out[i].normalized(), 0.08)[0] is not None else 0.0 for i in range(n)]
# Small holes in it, where the cloth hangs further off, are filled from around them.
for _ in range(6):
    covered = [1.0 if c or sum(covered[j] for j in near[i]) >= len(near[i]) / 2 else 0.0 for i, c in enumerate(covered)]


def flat(mesh):
    """Each face corner's place on the texture map, in face order: the same bit of skin has the same place in every pose."""
    uv = mesh.uv_layers.active.data
    return [[Vector((*uv[k].uv, 0)) for k in p.loop_indices] for p in mesh.polygons]


known = [(q, covered[at[v]]) for p, qs in zip(skin.polygons, flat(skin)) for v, q in zip(p.vertices, qs)]
spot = KDTree(len(known))
for i, (q, _) in enumerate(known):
    spot.insert(q, i)
spot.balance()

for f in SRC.glob("*.glb"):
    if f.stem not in TORN:
        shutil.copy(f, OUT / f.name)
        continue
    fresh_scene()
    who = list(slim.load(f).values())
    body, top = part(who, "skin"), part(who, "shirt")
    s, t = body.data, top.data
    at, n = welded(s)
    corner = [[known[spot.find(q)[1]][1] for q in qs] for qs in flat(s)]
    out, pull = [Vector() for _ in range(n)], [0.0] * n
    for p, c in zip(s.polygons, corner):
        for v, k in zip(p.vertices, c):
            out[at[v]] += p.normal * p.area
            pull[at[v]] = max(pull[at[v]], k)
    for v in s.vertices:
        if out[at[v.index]].length > 0:
            v.co -= out[at[v.index]].normalized() * IN * pull[at[v.index]]
    # The covered faces go to the shirt, each corner taking the paint of the shirt's nearest point.
    find = KDTree(len(t.vertices))
    for v in t.vertices:
        find.insert(v.co, v.index)
    find.balance()
    paint = {lp.vertex_index: t.uv_layers.active.data[lp.index].uv.copy() for lp in t.loops}
    for lp in s.loops:
        s.uv_layers.active.data[lp.index].uv = paint[find.find(s.vertices[lp.vertex_index].co)[1]]
    under = {p.index for p, c in zip(s.polygons, corner) if min(c) > 0.5}
    lining = body.copy()
    lining.data = s.copy()
    bpy.context.collection.objects.link(lining)
    for o, keep in ((body, False), (lining, True)):
        b = bmesh.new()
        b.from_mesh(o.data)
        b.faces.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[q for q in b.faces if (q.index in under) is not keep], context="FACES")
        b.to_mesh(o.data)
        b.free()
    lining.data.materials.clear()
    lining.data.materials.append(top.material_slots[0].material)
    lining.data.uv_layers.active.name = t.uv_layers.active.name
    bpy.ops.object.select_all(action="DESELECT")
    top.select_set(True)
    lining.select_set(True)
    bpy.context.view_layer.objects.active = top
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(OUT / f.name), export_format="GLB", export_yup=True)
    print("tidied", f.name, len(under), "faces")
