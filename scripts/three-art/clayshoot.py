"""
Pull!'s 3D models (the Speed redesign, 14 Dec 2026; display only, never read by a sim). Joe's Speed gallery (#718, round
4): the low first-person view of the clay range with a side-by-side double-barrelled shotgun at the bottom of the frame,
blued barrels on a ventilated rib with a gold bead, a silver action and a walnut fore-end and stock; a red clay
target; the concrete trap house; a red shell with a brass head.

Every prop is modelled in its own unit frame (glTF's y up) and placed at run time by src/lib/three/games/clayshoot3d.ts:

  barrels  the two barrels, the rib and the bead: the breech at the origin, the muzzles along -z to z = -1, the
           barrels' axes at x = -0.045 and 0.045, their tops near y = 0.045 (the gun breaks open about the x axis here)
  stock    the silver action and the walnut fore-end and stock behind the breech, z 0 … 0.75 (below and behind)
  clay     a clay target, radius 1, its dome up (y 0 … 0.32)
  trap     the trap house: x -1 … 1, y 0 … 0.7, z -0.6 … 0.6, its dark mouth on +z
  shell    a shell, length 1 along -z from its brass head at the origin, radius 0.18

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/clayshoot.py [--check]
Writes public/3d/clayshoot/clayshoot.glb and src/lib/three/games/clayshoot3d.data.ts (common.py: quantized, deterministic).
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh  # noqa: E402 (bmesh needs bpy loaded first)
from mathutils import Matrix  # noqa: E402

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


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def lathe(bm, profile, segs, index=0, axis="z", centre=(0.0, 0.0, 0.0), cap_end=False):
    """A surface of revolution of (radius, along) pairs about an axis through `centre`; returns the faces made."""
    cx, cy, cz = centre
    rings = []
    for k in range(segs):
        a = 2 * math.pi * k / segs
        ring = []
        for r, t in profile:
            if axis == "z":
                ring.append(bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), cz + t)))
            else:  # "y"
                ring.append(bm.verts.new((cx + r * math.cos(a), cy + t, cz + r * math.sin(a))))
        rings.append(ring)
    made = []
    for k in range(segs):
        a, b = rings[k], rings[(k + 1) % segs]
        for i in range(len(profile) - 1):
            f = bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
            f.material_index = index
            made.append(f)
    if cap_end:
        f = bm.faces.new([rings[k][-1] for k in range(segs)])
        f.material_index = index
        made.append(f)
    return made


def box_into(bm, x0, x1, y0, y1, z0, z1, index=0):
    v = {}
    for i, x in enumerate((x0, x1)):
        for j, y in enumerate((y0, y1)):
            for k, z in enumerate((z0, z1)):
                v[i, j, k] = bm.verts.new((x, y, z))
    quads = [
        ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)),
        ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)),
        ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)),
        ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)),
        ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)),
        ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)),
    ]
    for q in quads:
        f = bm.faces.new([v[c] for c in q])
        f.material_index = index


def barrels(blued, rib, bead):
    """Two barrels along -z (breech at z = 0, muzzle at z = -1), tapering, hollow at the muzzle; a rib and a gold bead."""
    bm = bmesh.new()
    segs = 28
    for side in (-1, 1):
        x = side * 0.045
        # (radius, z): the breech's thicker chamber end, then the taper to the muzzle, then the bore back inside.
        outer = [(0.052, 0.0), (0.050, -0.08), (0.042, -0.25), (0.036, -1.0)]
        lathe(bm, outer, segs, 0, "z", (x, 0.0, 0.0))
        bore = [(0.036, -1.0), (0.026, -1.0), (0.026, -0.94)]
        lathe(bm, bore, segs, 0, "z", (x, 0.0, 0.0))
    # The ventilated rib: a thin strip along the top between the barrels, with posts.
    box_into(bm, -0.012, 0.012, 0.040, 0.052, -1.0, -0.02, 1)
    for n in range(1, 10):
        z = -n / 10.0
        box_into(bm, -0.010, 0.010, 0.030, 0.042, z - 0.012, z + 0.012, 1)
    # The gold bead at the muzzle.
    made = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=0.012, matrix=Matrix.Translation((0.0, 0.062, -0.985)))
    for f in {f for v in made["verts"] for f in v.link_faces}:
        f.material_index = 2
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object("barrels", bm, 3)
    smooth(ob)
    assign(ob, blued, rib, bead)
    return ob


def stock(silver, walnut):
    """The action (a silver block at the breech) and the walnut fore-end under the barrels and the stock behind."""
    bm = bmesh.new()
    # The receiver: just behind the breech.
    box_into(bm, -0.075, 0.075, -0.06, 0.05, 0.0, 0.16, 0)
    # The fore-end under the barrels' first third (rounded by a lathe about z, flattened on top).
    fore = [(0.0, 0.0), (0.07, 0.0), (0.078, -0.06), (0.075, -0.30), (0.06, -0.36), (0.0, -0.36)]
    faces = lathe(bm, fore, 24, 1, "z", (0.0, -0.045, 0.0))
    for f in faces:
        for v in f.verts:
            if v.co.y > -0.02:
                v.co.y = -0.02
    # The stock: from the receiver back and down to the shoulder.
    prof = [(0.06, 0.16), (0.07, 0.30), (0.085, 0.55), (0.095, 0.75)]
    faces = lathe(bm, prof, 24, 1, "z", (0.0, -0.06, 0.0), cap_end=True)
    for f in faces:
        for v in f.verts:
            t = (v.co.z - 0.16) / 0.59
            v.co.y -= 0.16 * max(0.0, t) ** 1.4
            v.co.x *= 0.72
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object("stock", bm, 2)
    smooth(ob)
    assign(ob, silver, walnut)
    return ob


def clay(orange, rim):
    """A clay target: a shallow dome on a ridged rim, radius 1, the underside flat."""
    bm = bmesh.new()
    prof = [(0.0, 0.32), (0.35, 0.30), (0.62, 0.24), (0.80, 0.16), (0.86, 0.15), (0.92, 0.10), (1.0, 0.06), (1.0, 0.0), (0.0, 0.0)]
    faces = lathe(bm, prof, 40, 0, "y")
    for f in faces:
        if all(abs(v.co.y) < 1e-6 for v in f.verts) or all(v.co.y <= 0.10 and math.hypot(v.co.x, v.co.z) > 0.9 for v in f.verts):
            f.material_index = 1
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object("clay", bm, 2)
    smooth(ob)
    assign(ob, orange, rim)
    return ob


def trap(concrete, roof, mouth):
    """The trap house: a low concrete box, a lighter roof slab, a dark mouth in its front face."""
    bm = bmesh.new()
    box_into(bm, -1.0, 1.0, 0.0, 0.60, -0.6, 0.6, 0)
    box_into(bm, -1.08, 1.08, 0.60, 0.70, -0.66, 0.66, 1)
    box_into(bm, -0.45, 0.45, 0.28, 0.50, 0.6, 0.62, 2)
    bm.normal_update()
    ob = mesh_object("trap", bm, 3)
    assign(ob, concrete, roof, mouth)
    return ob


def shell(hull, brass):
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.2, 0.0), (0.2, -0.22), (0.18, -0.24)], 20, 1, "z")
    lathe(bm, [(0.18, -0.24), (0.18, -0.98), (0.12, -1.0), (0.0, -1.0)], 20, 0, "z")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object("shell", bm, 2)
    smooth(ob)
    assign(ob, hull, brass)
    return ob


def main():
    with tempfile.TemporaryDirectory():
        fresh_scene()
        blued = principled("blued", "#2C3850", metallic=0.9, roughness=0.32)
        rib = principled("rib", "#141A26", metallic=0.8, roughness=0.5)
        bead = principled("bead", "#FFD66B", metallic=1.0, roughness=0.2)
        silver = principled("silver", "#C8D0DE", metallic=1.0, roughness=0.25)
        walnut = principled("walnut", "#7A3E16", roughness=0.42, coat=0.6)
        orange = principled("clay", "#FF6A1E", roughness=0.55)
        rim = principled("clay-rim", "#A83E12", roughness=0.6)
        concrete = principled("concrete", "#8E929C", roughness=0.9)
        roof = principled("roof", "#C4C8D0", roughness=0.85)
        mouth = principled("mouth", "#12151C", roughness=1.0)
        hull = principled("hull", "#C9283C", roughness=0.45)
        brass = principled("brass", "#D9A84E", metallic=1.0, roughness=0.3)
        obs = [barrels(blued, rib, bead), stock(silver, walnut), clay(orange, rim), trap(concrete, roof, mouth), shell(hull, brass)]
        with tempfile.TemporaryDirectory() as out:
            path = Path(out) / "clayshoot.glb"
            export_glb(path, obs)
            raw = path.read_bytes()
    write_outputs("clayshoot", quantize_glb(raw))


if __name__ == "__main__":
    main()
