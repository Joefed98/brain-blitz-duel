"""
Vertigo's 3D models (Dec 2026; display only, never read by a sim). The signed round-3 mockup (#752,
docs/mockups/new-games-dec-2026/src/3d/vertigo.py): the Dart and the course's small pieces, each modelled in its own
unit frame (Blender z up, exported y up: Blender (x, y, z) is scene (x, z, -y)) and placed and sized at run time by
src/lib/three/games/vertigo3d.ts, so what is drawn is what collides (the bounds rule). The course's decks, glass,
tiles, platforms and gate depend on the deal and are built there from the same layout the sim's pieces give
(vertigoView.ts).

  dart     the mockup's hull (its own nine points, unscaled: x across -0.21 ... 0.21, ahead -0.15 ... 0.26), the gold
           leading edges and fin, the cyan spine and wing-tip lights (inside the span), the canopy and the engine. The
           view scales it so its half span is the sim's VG_DART_HW (0.3 course units): what is drawn is what takes a gem.
  flame    the boost's flame behind the engine (shown only while a boost runs)
  gem      an octahedron of radius 1 (the view scales it to VG_GEM_R across)
  mast     a mast beside the course: a tapered post 0 ... 12.6 high (the mockup's -9 ... 3.6) with rungs and a red
           beacon on top (its beacon material is swapped at run time)

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/vertigo.py [--check]
Writes public/3d/vertigo/vertigo.glb and src/lib/three/games/vertigo3d.data.ts (common.py: quantized, deterministic).
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh  # noqa: E402 (bmesh needs bpy loaded first)
from mathutils import Matrix, Vector  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import assign, export_glb, fresh_scene, principled, quantize_glb, write_outputs  # noqa: E402


def mesh_object(name, bm, slots=1):
    me = bpy.data.meshes.new(name)
    for _ in range(slots):
        me.materials.append(None)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def finish(name, bm, mats, smooth=True):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bm.normal_update()
    ob = mesh_object(name, bm, len(mats))
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    assign(ob, *mats)
    return ob


def mark(made, index):
    for f in {f for v in made["verts"] for f in v.link_faces}:
        f.material_index = index


def rod(bm, a, b, r, index, sides=6, r2=None):
    """A tapered rod from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    m = Matrix.Translation((a + b) / 2) @ rot
    made = bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r if r2 is None else r2, depth=d.length, matrix=m)
    mark(made, index)


def ball(bm, centre, r, index, scale=(1.0, 1.0, 1.0), segs=12):
    m = Matrix.Translation(centre) @ Matrix.Diagonal((*scale, 1.0))
    made = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(4, segs // 2), radius=r, matrix=m)
    mark(made, index)


HULL = [(0, 0.26, 0.015), (0, 0.0, 0.085), (0, -0.15, 0.06), (-0.21, -0.15, 0.0), (0.21, -0.15, 0.0), (0, 0.0, -0.045), (0, -0.14, -0.025), (-0.08, 0.04, 0.03), (0.08, 0.04, 0.03)]
HULL_F = [(0, 7, 1), (7, 3, 1), (1, 3, 2), (0, 1, 8), (8, 1, 4), (1, 2, 4), (0, 5, 7), (7, 5, 3), (5, 6, 3), (0, 8, 5), (8, 4, 5), (5, 4, 6), (3, 6, 2), (4, 2, 6)]


def dart(hull, gold, engine, canopy):
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in HULL]
    for f in HULL_F:
        face = bm.faces.new([vs[i] for i in f])
        face.material_index = 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # The gold leading edges (kept inside the hull's span) and the fin.
    for sd in (-1, 1):
        rod(bm, (0.03 * sd, 0.2, 0.02), (0.195 * sd, -0.14, 0.006), 0.008, 1, sides=5)
        ball(bm, (0.19 * sd, -0.145, 0.004), 0.018, 2, segs=8)
    rod(bm, (0, -0.05, 0.08), (0, -0.15, 0.15), 0.01, 1, sides=4)
    # The cyan spine, the canopy and the engine.
    rod(bm, (0, 0.2, 0.035), (0, 0.0, 0.092), 0.007, 2, sides=5)
    rod(bm, (0, 0.0, 0.092), (0, -0.14, 0.066), 0.007, 2, sides=5)
    ball(bm, (0, 0.05, 0.07), 0.05, 3, scale=(0.7, 1.5, 0.55))
    ball(bm, (0, -0.155, 0.02), 0.045, 2, scale=(1.2, 0.5, 0.6))
    return finish("dart", bm, [hull, gold, engine, canopy], smooth=False)


def flame(fire):
    bm = bmesh.new()
    rod(bm, (0, -0.16, 0.02), (0, -0.6, 0.02), 0.045, 0, sides=10, r2=0.002)
    return finish("flame", bm, [fire])


def gem(mat):
    bm = bmesh.new()
    pts = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
    v = [bm.verts.new(p) for p in pts]
    for a in (0, 1):
        for b in (2, 3):
            for c in (4, 5):
                bm.faces.new([v[a], v[b], v[c]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish("gem", bm, [mat], smooth=False)


def mast(metal, beacon):
    bm = bmesh.new()
    rod(bm, (0, 0, 0), (0, 0, 12.6), 0.12, 0, sides=6, r2=0.06)
    for k in range(1, 9):
        z = 12.6 * k / 9
        rod(bm, (0, 0, z), (0, 0, z + 0.02), 0.16 - 0.01 * k, 0, sides=6)
    ball(bm, (0, 0, 12.72), 0.11, 1, segs=10)
    return finish("mast", bm, [metal, beacon])


def main():
    with tempfile.TemporaryDirectory():
        fresh_scene()
        hull = principled("hull", "#D1DAF0", metallic=0.35, roughness=0.22, coat=1.0)
        gold = principled("hull-gold", "#FFC56A", metallic=1.0, roughness=0.2)
        engine = principled("engine", "#9CF4FF", roughness=0.2)
        canopy = principled("canopy", "#06101E", roughness=0.03, coat=1.0)
        fire = principled("flame", "#FFB060", roughness=0.4)
        gemm = principled("gem", "#5FE4FF", roughness=0.05)
        metal = principled("mast", "#0F0D1C", metallic=0.8, roughness=0.4)
        bea = principled("beacon", "#FF3350", roughness=0.3)
        obs = [dart(hull, gold, engine, canopy), flame(fire), gem(gemm), mast(metal, bea)]
        with tempfile.TemporaryDirectory() as out:
            path = Path(out) / "vertigo.glb"
            export_glb(path, obs)
            raw = path.read_bytes()
    write_outputs("vertigo", quantize_glb(raw))


if __name__ == "__main__":
    main()
