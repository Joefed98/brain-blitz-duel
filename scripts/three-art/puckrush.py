"""
Puck Rush's 3D models (Dec 2026; display only, never read by a sim). The signed round-3 mockup (#752,
docs/mockups/new-games-dec-2026/src/3d/puckrush.py): the arena air-hockey table's pieces, each modelled in its own
unit frame (Blender z up, exported y up) and placed and sized at run time by src/lib/three/games/puckrush3d.ts from the
sim's own radii, so what is drawn is what collides (the bounds rule):

  puck     a red rubber puck with a chrome rim and a white ring on its top: radius 1, height 0 … 0.38
  keeper   the keeper bot: a gunmetal drum of radius 1 (its collision radius), height 0 … 0.5, a cyan rim light round
           its top edge, a dark dome inside the rim and a lit eye facing your end (-z after export: toward the camera)
  mallet   your gold mallet (display only, it never collides): radius 1, a felt base, a gold body, the handle and a
           polished knob up to y = 1.5
  pillar   a pillar (Hard, Expert): radius 1, height 0 … 2, dark metal with a cyan band near the top
  bar      the sliding bar (Expert): x -1 … 1, y 0 … 1, z -1 … 1 (scaled to the bar's half length, height, half thickness)
  beacon   the goal's beacon: a lamp dome on a post, y 0 … 1, radius 0.3 (its lamp material is swapped at run time)

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/puckrush.py [--check]
Writes public/3d/puckrush/puckrush.glb and src/lib/three/games/puckrush3d.data.ts (common.py: quantized, deterministic).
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


def lathe(bm, profile, segs, index=0, centre=(0.0, 0.0, 0.0)):
    """A surface of revolution about the z axis of (radius, height) pairs; a zero radius closes the end."""
    cx, cy, cz = centre
    rings = []
    for k in range(segs):
        a = 2 * math.pi * k / segs
        rings.append([bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), cz + t)) for r, t in profile])
    made = []
    for k in range(segs):
        a, b = rings[k], rings[(k + 1) % segs]
        for i in range(len(profile) - 1):
            quad = (a[i], b[i], b[i + 1], a[i + 1])
            # A zero-radius end: drop the doubled vertex (a triangle fan).
            uniq = []
            for v in quad:
                if all((v.co - u.co).length > 1e-9 for u in uniq):
                    uniq.append(v)
            if len(uniq) < 3:
                continue
            f = bm.faces.new(uniq)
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


def finish(name, bm, mats):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bm.normal_update()
    ob = mesh_object(name, bm, len(mats))
    smooth(ob)
    assign(ob, *mats)
    return ob


def puck(rubber, chrome, ring):
    """Red rubber with a chrome side band and a white ring inlaid on its top (radius 1, height 0.38)."""
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.97, 0.0), (1.0, 0.03)], 48, 0)
    lathe(bm, [(1.0, 0.03), (1.0, 0.33)], 48, 1)
    lathe(bm, [(1.0, 0.33), (0.96, 0.38), (0.66, 0.38)], 48, 0)
    lathe(bm, [(0.66, 0.38), (0.5, 0.38)], 48, 2)
    lathe(bm, [(0.5, 0.38), (0.0, 0.38)], 48, 0)
    return finish("puck", bm, [rubber, chrome, ring])


def keeper(gunmetal, rim, dome, eye):
    """The keeper bot: a drum of radius 1 (its collision radius), a cyan rim light, a dome and a lit eye toward you."""
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.98, 0.0), (1.0, 0.04), (1.0, 0.38)], 56, 0)
    lathe(bm, [(1.0, 0.38), (1.0, 0.45), (0.9, 0.45)], 56, 1)
    lathe(bm, [(0.9, 0.45), (0.86, 0.5), (0.62, 0.58), (0.3, 0.63), (0.0, 0.64)], 56, 2)
    # The eye: a small bright lozenge on the dome's front (Blender -y: toward your end, -z after export... see below).
    made = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=0.13, matrix=Matrix.Translation((0.0, -0.62, 0.5)) @ Matrix.Diagonal((1.4, 0.5, 0.6, 1.0)))
    for f in {f for v in made["verts"] for f in v.link_faces}:
        f.material_index = 3
    return finish("keeper", bm, [gunmetal, rim, dome, eye])


def mallet(felt, gold, knob):
    """Your mallet: a felt base, a gold body with a raised lip, the handle and a polished knob (radius 1, up to 1.5)."""
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.96, 0.0), (0.98, 0.04)], 48, 0)
    lathe(bm, [(0.98, 0.04), (1.0, 0.12), (1.0, 0.36), (0.94, 0.42), (0.8, 0.42), (0.78, 0.38), (0.4, 0.36), (0.32, 0.42)], 48, 1)
    lathe(bm, [(0.32, 0.42), (0.26, 0.6), (0.24, 1.0), (0.28, 1.08)], 32, 1)
    lathe(bm, [(0.28, 1.08), (0.4, 1.14), (0.44, 1.26), (0.38, 1.4), (0.22, 1.48), (0.0, 1.5)], 32, 2)
    return finish("mallet", bm, [felt, gold, knob])


def pillar(metal, band):
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.55)], 40, 0)
    lathe(bm, [(1.0, 1.55), (1.02, 1.6), (1.02, 1.75), (1.0, 1.8)], 40, 1)
    lathe(bm, [(1.0, 1.8), (1.0, 1.92), (0.9, 2.0), (0.0, 2.0)], 40, 0)
    return finish("pillar", bm, [metal, band])


def bar(metal, band):
    bm = bmesh.new()
    box_into(bm, -1.0, 1.0, -1.0, 1.0, 0.0, 0.8, 0)
    box_into(bm, -1.0, 1.0, -1.0, 1.0, 0.8, 1.0, 1)
    return finish("bar", bm, [metal, band])


def beacon(post, lamp):
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.1, 0.0), (0.08, 0.7)], 24, 0)
    lathe(bm, [(0.08, 0.7), (0.3, 0.7), (0.3, 0.76), (0.26, 0.9), (0.14, 0.98), (0.0, 1.0)], 32, 1)
    return finish("beacon", bm, [post, lamp])


def main():
    with tempfile.TemporaryDirectory():
        fresh_scene()
        rubber = principled("puck", "#C21420", roughness=0.45, coat=0.3)
        chrome = principled("chrome", "#DADDE6", metallic=1.0, roughness=0.12)
        ring = principled("ring", "#F4F1EA", roughness=0.4)
        gunmetal = principled("keeper", "#45506A", metallic=0.9, roughness=0.22, coat=0.5)
        rim = principled("keeper-rim", "#40D8FF", roughness=0.3)
        dome = principled("keeper-dome", "#1A2030", metallic=0.6, roughness=0.3)
        eye = principled("keeper-eye", "#7FEBFF", roughness=0.2)
        felt = principled("felt", "#8C5714", roughness=0.85)
        gold = principled("mallet", "#E0B256", metallic=1.0, roughness=0.2)
        knob = principled("knob", "#F2CE7C", metallic=1.0, roughness=0.12)
        metal = principled("pillar", "#161A26", metallic=0.8, roughness=0.25, coat=0.5)
        band = principled("band", "#40D8FF", roughness=0.3)
        post = principled("post", "#1B2233", metallic=0.8, roughness=0.3)
        lamp = principled("lamp", "#C9D2E3", roughness=0.25)
        obs = [
            puck(rubber, chrome, ring),
            keeper(gunmetal, rim, dome, eye),
            mallet(felt, gold, knob),
            pillar(metal, band),
            bar(metal, band),
            beacon(post, lamp),
        ]
        with tempfile.TemporaryDirectory() as out:
            path = Path(out) / "puckrush.glb"
            export_glb(path, obs)
            raw = path.read_bytes()
    write_outputs("puckrush", quantize_glb(raw))


if __name__ == "__main__":
    main()
