"""
Tilt's 3D models (the 3D engine's pilot, 14 Dec 2026; display only, never read by a sim). The Strategy gallery's
signed-off look (#714): today's round walnut disc on a slim brass ring, gold-topped brass walls, clear raised ice,
glass marbles, brass-lipped cups, keys, and pits the marble drops into.

Every prop is modelled in its own unit frame (glTF's y up, the disc's face at y = 0) and sized to the sim at run time
by src/lib/three/games/tilt3d.ts, so one file serves every maze:

  disc    the walnut face, radius 1, its top at y = 0 (a Cycles bake of a procedural walnut: rings, figure and pores)
  ring    the brass ring round it (a torus, major radius 1)
  wall    a wall strip: x, z −0.5 … 0.5, y 0 … 1 (stretched along its cell edge); its top a lit gold
  ice     a clear ice plate: x, z −0.5 … 0.5, y 0 … 1 (a cell's square, a thin slab)
  pit     an open box below the face: x, z −0.5 … 0.5, y −1 … 0, faces inward (a black hole's walls and floor)
  marble  a glass sphere of radius 1 (tinted blue or amber at run time)
  cup     a brass lip and a glass floor, radius 1 (tinted with its marble's colour)
  key     a small key, inside x, z −1 … 1 (tinted with its gate's colour)

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/tilt.py [--check]
Writes public/3d/tilt/tilt.glb and src/lib/three/games/tilt3d.data.ts (common.py: quantized, deterministic).
"""
import math
import os
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh  # noqa: E402 (bmesh needs bpy loaded first)

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import assign, export_glb, fresh_scene, hexc, principled, quantize_glb, write_outputs  # noqa: E402

TEX = 512


def mesh_object(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


# ------------------------------------------------------------------------------------------------------ textures


def _value_noise(n, cells, seed):
    """Smooth value noise on an n x n grid from a fixed seed (numpy, bit for bit the same every run)."""
    import numpy as np

    rng = np.random.default_rng(seed)
    g = rng.random((cells + 1, cells + 1))
    t = np.linspace(0.0, cells, n, endpoint=False)
    i = t.astype(np.int64)
    f = t - i
    f = f * f * (3 - 2 * f)
    a = g[i][:, i]
    b = g[i][:, i + 1]
    c = g[i + 1][:, i]
    d = g[i + 1][:, i + 1]
    fx = f[None, :]
    fy = f[:, None]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def bake_walnut(path):
    """The walnut face: rings round a heart off the centre, wavy figure, fine pores; today's 2D lacquer colours.

    Worked out in numpy (not a Cycles bake, whose float noise made --check differ), so the PNG is the same every run."""
    import numpy as np

    n = TEX
    y, x = np.mgrid[0:n, 0:n] / n * 2.0 - 1.0
    warp = 0.32 * (_value_noise(n, 4, 7) - 0.5) + 0.12 * (_value_noise(n, 9, 11) - 0.5)
    r = np.hypot((x + 0.9), (y - 0.2) * 1.3) + warp
    rings = 0.5 + 0.5 * np.sin(r * 7.5 * 2 * np.pi)
    figure = _value_noise(n, 6, 13)
    pores = _value_noise(n, 128, 3) * 0.5 + _value_noise(n, 256, 5) * 0.5
    fac = rings * 0.3 + figure * 0.4 + pores * 0.3
    # Today's 2D walnut (tiltArt.renderer.ts: WALNUT_GRAIN #3A2213, WALNUT_DISC #4E2C18, WALNUT_DISC_LIT #7A4A2B), a
    # touch redder and calmer, as the 2D disc reads under its lamp.
    stops = [(0.2, "#3E1F13"), (0.5, "#56291A"), (0.85, "#6A3522")]
    cols = np.array([[int(h[i : i + 2], 16) for i in (1, 3, 5)] for _, h in stops], dtype=np.float64)
    pos = np.array([p for p, _ in stops])
    rgb = np.stack([np.interp(fac, pos, cols[:, k]) for k in range(3)], axis=-1)
    px = np.round(rgb).clip(0, 255).astype(np.uint8)
    img = bpy.data.images.new("walnut", n, n, alpha=False, float_buffer=False)
    rgba = np.concatenate([px, np.full((n, n, 1), 255, np.uint8)], axis=-1)[::-1]
    img.pixels.foreach_set((rgba.reshape(-1) / 255.0).astype(np.float32))
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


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
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.0)
    ob = bpy.context.active_object
    ob.name = "marble"
    ob.data.name = "marble"
    smooth(ob)
    assign(ob, mat)
    return ob


def cup(brass, glass):
    """A brass lip (a lathe of a rounded profile) round a glass floor just above the face."""
    bm = bmesh.new()
    segs = 48
    profile = [(0.80, 0.02), (0.84, 0.14), (0.92, 0.20), (1.0, 0.14), (1.0, 0.0)]
    rings = []
    for k in range(segs):
        a = 2 * math.pi * k / segs
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
    for k in range(segs):
        a, b = rings[k], rings[(k + 1) % segs]
        for i in range(len(profile) - 1):
            f = bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
            f.material_index = 0
    floor = [bm.verts.new((0.8 * math.cos(2 * math.pi * k / segs), 0.8 * math.sin(2 * math.pi * k / segs), 0.02)) for k in range(segs)]
    f = bm.faces.new(floor)
    f.material_index = 1
    bmesh.ops.triangulate(bm, faces=[f])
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
    with tempfile.TemporaryDirectory() as tmp:
        walnut_png = os.path.join(tmp, "walnut.png")
        bake_walnut(walnut_png)
        walnut_img = bpy.data.images.load(walnut_png)
        walnut_img.name = "walnut"
        walnut = principled("walnut", (1, 1, 1, 1), roughness=0.38)
        nt = walnut.node_tree
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = walnut_img
        nt.links.new(tex.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
        brass = principled("brass", "#D8B25A", metallic=1.0, roughness=0.32)
        wall = principled("wall", "#D8B25A", metallic=0.7, roughness=0.42)
        wall_top = principled("wall-top", "#F8E6AE", metallic=1.0, roughness=0.22)
        ice = principled("ice", "#D6F0FF", roughness=0.05, alpha=0.16)
        ice_top = principled("ice-top", "#FFFFFF", roughness=0.03, alpha=0.1)
        pit = principled("pit", "#0B0603", roughness=0.9)
        pit_floor = principled("pit-floor", "#000000", roughness=1.0)
        glass = principled("marble", "#FFFFFF", roughness=0.06, coat=1.0)
        cup_glass = principled("cup-glass", "#FFFFFF", roughness=0.12, alpha=0.85)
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
