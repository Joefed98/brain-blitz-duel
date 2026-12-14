"""
Tilt's 3D models (the 3D engine's pilot, 14 Dec 2026; display only, never read by a sim). The Strategy gallery's
signed-off look (#714): today's round walnut disc on a slim brass ring, gold-topped brass walls, clear raised ice,
glass marbles, brass-lipped cups, keys, and pits the marble drops into.

Every prop is modelled in its own unit frame (glTF's y up, the disc's face at y = 0) and sized to the sim at run time
by src/lib/three/games/tilt3d.ts, so one file serves every maze:

  disc    the lacquered face, radius 1, its top at y = 0 (its walnut is today's 2D image, laid on at run time)
  ring    the brass ring round it (a torus, major radius 1)
  wall    a wall strip: x, z −0.5 … 0.5, y 0 … 1 (stretched along its cell edge); its top a lit gold
  ice     a clear ice plate: x, z −0.5 … 0.5, y 0 … 1 (a cell's square, a thin slab)
  pit     an open box below the face: x, z −0.5 … 0.5, y −1 … 0, faces inward (a black hole's walls and floor)
  marble  a glass sphere of radius 1 (tinted blue or amber at run time)
  cup     a brass lip round a glass bowl sunk below the face, radius 1 (the bowl tinted with its marble's colour)
  key     a small key, inside x, z −1 … 1 (tinted with its gate's colour)

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/tilt.py [--check]
Writes public/3d/tilt/tilt.glb and src/lib/three/games/tilt3d.data.ts (common.py: quantized, deterministic).
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh  # noqa: E402 (bmesh needs bpy loaded first)

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import assign, export_glb, fresh_scene, hexc, principled, quantize_glb, write_outputs  # noqa: E402



def mesh_object(name, bm, slots=2):
    me = bpy.data.meshes.new(name)
    # Empty material slots first: with none, to_mesh clamps every face's material index to 0 (a prop's second
    # material, the wall's top or the cup's bowl, was lost). assign() fills the slots, keeping the indices.
    for _ in range(slots):
        me.materials.append(None)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


# ------------------------------------------------------------------------------------------------------ textures


# ------------------------------------------------------------------------------------------------------ props


def disc(mat):
    bm = bmesh.new()
    segs = 96
    top = [bm.verts.new((math.cos(2 * math.pi * k / segs), math.sin(2 * math.pi * k / segs), 0.0)) for k in range(segs)]
    bot = [bm.verts.new((v.co.x, v.co.y, -0.06)) for v in top]
    face = bm.faces.new(top)
    for k in range(segs):
        bm.faces.new((top[k], bot[k], bot[(k + 1) % segs], top[(k + 1) % segs]))
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for loop in f.loops:
            loop[uv].uv = ((loop.vert.co.x + 1) / 2, (loop.vert.co.y + 1) / 2)
    bmesh.ops.triangulate(bm, faces=[face])
    ob = mesh_object("disc", bm)
    assign(ob, mat)
    return ob


def ring(mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.022, major_segments=96, minor_segments=8)
    ob = bpy.context.active_object
    ob.name = "ring"
    ob.data.name = "ring"
    smooth(ob)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    assign(ob, mat)
    return ob


def box(name, z0, z1, inward=False, open_top=False):
    bm = bmesh.new()
    xs = (-0.5, 0.5)
    v = {}
    for i, x in enumerate(xs):
        for j, y in enumerate(xs):
            for k, z in enumerate((z0, z1)):
                v[i, j, k] = bm.verts.new((x, y, z))
    quads = [
        ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)),  # bottom
        ((0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)),  # top
        ((0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)),
        ((1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)),
        ((1, 1, 0), (1, 1, 1), (0, 1, 1), (0, 1, 0)),
        ((0, 1, 0), (0, 1, 1), (0, 0, 1), (0, 0, 0)),
    ]
    faces = []
    for n, q in enumerate(quads):
        if open_top and n == 1:
            continue
        f = bm.faces.new([v[c] for c in q])
        f.material_index = 1 if n == 1 else 0
        faces.append(f)
    bm.normal_update()
    if inward:
        bmesh.ops.reverse_faces(bm, faces=faces)
    return mesh_object(name, bm)


def marble(mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0)
    ob = bpy.context.active_object
    ob.name = "marble"
    ob.data.name = "marble"
    smooth(ob)
    assign(ob, mat)
    return ob


def cup(brass, glass):
    """A real recessed cup: a brass lip (a lathe of a rounded profile) round a glass bowl sunk below the face.

    The bowl is a hemisphere-like lathe opening at radius 0.8 down to y = -0.55 (faces inward); the view cuts the disc's
    face over it with a stencil, as the pits are, so the bowl reads as a hole in the board."""
    bm = bmesh.new()
    segs = 48
    lip = [(0.80, 0.0), (0.80, 0.06), (0.86, 0.16), (0.94, 0.19), (1.0, 0.12), (1.0, 0.0)]
    bowl = [(0.80, 0.0), (0.78, -0.12), (0.70, -0.30), (0.52, -0.46), (0.28, -0.54), (0.0, -0.56)]

    def lathe(profile, index, inward):
        rings = []
        for k in range(segs):
            a = 2 * math.pi * k / segs
            rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
        made = []
        for k in range(segs):
            a, b = rings[k], rings[(k + 1) % segs]
            for i in range(len(profile) - 1):
                f = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]) if inward else (a[i], b[i], b[i + 1], a[i + 1]))
                f.material_index = index
                made.append(f)
        return made

    lathe(lip, 0, False)
    lathe(bowl, 1, True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object("cup", bm)
    smooth(ob)
    assign(ob, brass, glass)
    return ob


def key(mat):
    parts = []
    bpy.ops.mesh.primitive_torus_add(major_radius=0.32, minor_radius=0.11, major_segments=24, minor_segments=6, location=(-0.56, 0, 0.12))
    parts.append(bpy.context.active_object)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.2, 0, 0.12), scale=(1.1, 0.16, 0.12))
    parts.append(bpy.context.active_object)
    for x in (0.55, 0.78):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, -0.16, 0.12), scale=(0.12, 0.22, 0.12))
        parts.append(bpy.context.active_object)
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    ob = bpy.context.active_object
    ob.name = "key"
    ob.data.name = "key"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    assign(ob, mat)
    return ob


def main():
    fresh_scene()
    if True:
        # The face's walnut is today's 2D one (public/strategy/tilt-disc.webp, the Strategy overhaul's Cycles render),
        # laid on at run time, so the 3D wood is the 2D wood; here the disc only carries its lacquer.
        walnut = principled("walnut", "#FFFFFF", roughness=0.42, coat=1.0)
        brass = principled("brass", "#D8B25A", metallic=1.0, roughness=0.32)
        # The 2D strips' gold (TOY_BRASS over TOY_BRASS_DARK): warm brass sides under a bright gold top.
        wall = principled("wall", "#B98A2E", metallic=0.85, roughness=0.36)
        wall_top = principled("wall-top", "#FFD66E", metallic=1.0, roughness=0.2)
        # Clear ice (Joe: clearer): a faint cold tint, the walnut showing through.
        ice = principled("ice", "#C4DDF0", roughness=0.05, alpha=0.17)
        ice_top = principled("ice-top", "#EEF8FF", roughness=0.03, alpha=0.11)
        # The pit's sides: dark end-grain walnut, so its depth reads under the leaned camera (round 3); the floor black.
        pit = principled("pit", "#4A2A16", roughness=0.85)
        pit_floor = principled("pit-floor", "#000000", roughness=1.0)
        glass = principled("marble", "#FFFFFF", roughness=0.06, coat=1.0)
        cup_glass = principled("cup-glass", "#FFFFFF", roughness=0.1)
        key_mat = principled("key", "#FFFFFF", metallic=0.7, roughness=0.3)

        obs = [disc(walnut), ring(brass)]
        w = box("wall", 0.0, 1.0)
        assign(w, wall, wall_top)
        i = box("ice", 0.0, 1.0)
        assign(i, ice, ice_top)
        # The pit's faces point inward; its "top" index is unused (open), its bottom gets the floor material.
        p = box("pit", -1.0, 0.0, inward=True, open_top=True)
        for poly in p.data.polygons:
            poly.material_index = 1 if abs(poly.normal.z) > 0.5 else 0
        assign(p, pit, pit_floor)
        obs += [w, i, p, marble(glass), cup(brass, cup_glass), key(key_mat)]
        with tempfile.TemporaryDirectory() as out:
            path = Path(out) / "tilt.glb"
            export_glb(path, obs)
            raw = path.read_bytes()
    write_outputs("tilt", quantize_glb(raw))


if __name__ == "__main__":
    main()
