"""
Tilt's walnut table (December 2026, the signed look for tiltRev 15; display only, never read by a sim). The mockup's own
models (branch claude/strategy-mockups-dec-2026, docs/design/mockups-dec-2026/claude/strategy/src/blender/tilt_models.py),
the same sizes and shapes with fewer sides for phones. Own work throughout: no outside meshes, textures or data.

One unit is one of the table's own squares (the frame is 9 across and 13 down, y up in the file):

  frame       walnut rails between two gold beads, a gold band outside, gold corner straps
  gate-posts  a gate's two capped posts, 0.46 each side of its middle
  gate-leaf   one door of the pair, hinged at the origin and reaching along +x
  key         a trefoil bow, a collared shaft and two teeth, lying flat
  dish        a pressure plate's dish
  cup         a lit well in a broad ring
  pip-bezel, pip   a maze's jewel in its brass bezel
  pad, pad-marks, knob   the pad (radius 1) and the ball the thumb pushes
  marble      a glass sphere of radius 1

Usage (Blender as a Python module, outside the project; docs/three-engine.md):
    <dir>/bpyvenv/bin/python scripts/three-art/tilttable.py [--check]
Writes public/3d/tilttable/tilttable.glb and src/lib/three/games/tilttable3d.data.ts (common.py: quantized, deterministic).
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import export_glb, fresh_scene, principled, quantize_glb, write_outputs  # noqa: E402

M = {}


def active(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def bevel(o, w, seg=2, angle=30):
    m = o.modifiers.new("b", "BEVEL")
    m.width, m.segments, m.limit_method, m.angle_limit = w, seg, "ANGLE", math.radians(angle)
    m.harden_normals = False


def shade(o, deg=35):
    active(o)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))


def box(size, at, mat, bev=0.0, rot=(0, 0, 0), seg=1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(M[mat])
    if bev:
        bevel(o, bev, seg)
        shade(o)
    return o


def cyl(r, h, at, mat, n=16, bev=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=at, vertices=n, rotation=rot)
    o = bpy.context.object
    o.data.materials.append(M[mat])
    if bev:
        bevel(o, bev, 1)
    shade(o)
    return o


def ball(r, at, mat, scale=(1, 1, 1), seg=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=seg, ring_count=seg // 2)
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.shade_smooth()
    o.data.materials.append(M[mat])
    return o


def torus(big, r, at, mat, a=24, b=8):
    bpy.ops.mesh.primitive_torus_add(major_radius=big, minor_radius=r, location=at, major_segments=a, minor_segments=b)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(M[mat])
    return o


def join(name, parts):
    for o in parts:
        active(o)
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def lathe(name, prof, mats, n=32):
    """prof: (radius, height, material index of the band that starts here)."""
    verts, faces, idx = [], [], []
    for r, z, _ in prof:
        verts += [(r * math.cos(k / n * math.tau), r * math.sin(k / n * math.tau), z) for k in range(n)]
    for b in range(len(prof) - 1):
        for k in range(n):
            q = (k + 1) % n
            faces.append((b * n + k, b * n + q, (b + 1) * n + q, (b + 1) * n + k))
            idx.append(prof[b][2])
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        me.materials.append(M[m])
    for p, m in zip(me.polygons, idx):
        p.use_smooth = True
        p.material_index = m
    active(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    shade(o, 40)
    return o


def frame(c, r):
    t, hgt, parts = 0.36, 0.66, []
    for s in (-1, 1):
        parts.append(box((c + 2 * t, t, hgt + 0.5), (0, s * (r / 2 + t / 2), hgt / 2 - 0.25), "walnut", 0.07))
        parts.append(box((t, r + 0.02, hgt + 0.5), (s * (c / 2 + t / 2), 0, hgt / 2 - 0.25), "walnut", 0.07))
        # A gold bead along both top edges of the rail, and a gold band round the outside of the table.
        for off in (0.045, t - 0.045):
            parts.append(box((c + 2 * off, 0.09, 0.09), (0, s * (r / 2 + off), hgt), "brass", 0.03, seg=2))
            parts.append(box((0.09, r + 2 * off, 0.09), (s * (c / 2 + off), 0, hgt), "brass", 0.03, seg=2))
        for z in (0.36, -0.3):
            parts.append(box((c + 2 * t, 0.05, 0.1), (0, s * (r / 2 + t), z), "brass", 0.015))
            parts.append(box((0.05, r + 2 * t, 0.1), (s * (c / 2 + t), 0, z), "brass", 0.015))
        for q in (-1, 1):
            x, y = s * (c / 2 + t / 2), q * (r / 2 + t / 2)
            parts.append(box((t + 0.06, t + 0.06, hgt + 0.54), (x, y, hgt / 2 - 0.25), "brass", 0.08, seg=2))
            parts.append(cyl(0.07, 0.04, (x, y, hgt + 0.03), "brass", 12, 0.012))
    return join("frame", parts)


def main():
    fresh_scene()
    M["brass"] = principled("brass", "#E3A012", metallic=1, roughness=0.22)
    M["walnut"] = principled("walnut", "#6B3A1E", roughness=0.34, coat=0.6)
    M["dark"] = principled("dark", "#1A1210", roughness=0.5)
    M["pair"] = principled("pair", "#FFFFFF", roughness=0.25, coat=0.6)
    M["glass"] = principled("glass", "#FFFFFF", roughness=0.12, coat=1)
    M["key"] = principled("key", "#FFC445", metallic=1, roughness=0.2)
    M["well"] = principled("well", "#FFFFFF", roughness=0.3, coat=0.6)
    side = (0, math.pi / 2, 0)
    key = [torus(0.108, 0.05, (x, y, 0.06), "key", 18, 7) for x, y in ((-0.27, 0.0), (-0.16, 0.115), (-0.16, -0.115))]
    key += [cyl(0.052, 0.5, (0.12, 0, 0.05), "key", 10, rot=side), ball(0.06, (0.37, 0, 0.05), "key", seg=10), cyl(0.085, 0.06, (-0.04, 0, 0.05), "key", 12, rot=side)]
    key += [box((0.09, 0.17, 0.07), (0.3, -0.1, 0.05), "key", 0.01), box((0.08, 0.13, 0.07), (0.16, -0.08, 0.05), "key", 0.01)]
    posts = [q for s in (-1, 1) for q in (cyl(0.095, 0.62, (s * 0.46, 0, 0.31), "brass", 14), cyl(0.105, 0.09, (s * 0.46, 0, 0.5), "pair", 14, 0.01), ball(0.105, (s * 0.46, 0, 0.66), "pair", seg=12))]
    leaf = [box((0.38, 0.17, 0.1), (0.2, 0, 0.54), "pair", 0.03, seg=2), box((0.38, 0.12, 0.07), (0.2, 0, 0.15), "pair", 0.02), box((0.05, 0.14, 0.5), (0.37, 0, 0.3), "pair", 0.015)]
    leaf += [cyl(0.03, 0.46, (x, 0, 0.3), "pair", 8) for x in (0.1, 0.19, 0.28)]
    marks = [box((0.14, 0.022, 0.02), (0.68 * math.cos(k * math.pi / 4), 0.68 * math.sin(k * math.pi / 4), -0.045), "brass", 0, (0, 0, k * math.pi / 4)) for k in range(8)]
    obs = [
        join("key", key),
        lathe("dish", [(0.0, -0.07, 0), (0.09, -0.069, 1), (0.21, -0.06, 0), (0.25, -0.05, 1), (0.32, -0.03, 0), (0.355, 0.03, 0), (0.42, 0.04, 2), (0.45, 0.02, 2), (0.47, -0.01, 2)], ["pair", "dark", "brass"]),
        lathe("cup", [(0.0, -0.3, 3), (0.2, -0.29, 3), (0.31, -0.2, 3), (0.33, -0.04, 0), (0.345, 0.05, 0), (0.455, 0.055, 1), (0.49, 0.0, 1), (0.49, -0.02, 1)], ["pair", "brass", "dark", "well"], 40),
        join("gate-posts", posts),
        join("gate-leaf", leaf),
        join("pip-bezel", [torus(0.13, 0.035, (0, 0, 0.02), "brass", 20, 7)]),
        join("pip", [ball(0.12, (0, 0, 0.0), "glass", (1, 1, 0.55), 16)]),
        lathe("pad", [(0.0, -0.10, 1), (0.45, -0.09, 1), (0.76, -0.03, 1), (0.84, 0.03, 0), (0.88, 0.075, 0), (0.95, 0.075, 0), (1.0, 0.02, 0), (1.0, -0.03, 0)], ["brass", "dark"], 72),
        join("pad-marks", marks),
        join("knob", [ball(0.27, (0, 0, 0.17), "brass", seg=32), torus(0.2, 0.03, (0, 0, -0.03), "brass", 24, 6)]),
        join("marble", [ball(1, (0, 0, 0), "glass", seg=32)]),
        frame(9, 13),
    ]
    with tempfile.TemporaryDirectory() as out:
        path = Path(out) / "tilttable.glb"
        export_glb(path, obs)
        raw = path.read_bytes()
    write_outputs("tilttable", quantize_glb(raw))


if __name__ == "__main__":
    main()
