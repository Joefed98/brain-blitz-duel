"""
Slipstream's 3D models (Sports, Dec 2026; display only, never read by a sim). Joe's signed-off gallery (#725, round 3):
track bikes and their riders' helmets (the riders' jointed bodies, kits and Captain Joulz's cape are built at run time
from the gallery's bones, src/lib/three/games/slipstream3dWorld.ts; the hard parts are modelled here).

Every prop is modelled in the rider's own frame in metres (glTF's y up; +x forward along the bike, +z to the rider's
right; Blender's -y), placed at run time by slipstream3dWorld.ts with no scale:

  frame    the track frame: seat, down and top tubes, chain and seat stays, the fork and the stem, from the bottom
           bracket at (0, 0.3, 0) (the gallery's tubes); material 0 the frame's carbon
  saddle   the saddle over the seat tube: 0.26 × 0.04 × 0.1 m at (-0.17, 0.9, 0) (material 0)
  bars     the drop bars across the stem at (0.52, 0.76, 0), 0.4 m wide (material 0 the bright trim)
  disc     the rear disc wheel: radius 0.33, 0.035 thick across z, round its hub at the origin (material 0 its rim's
           side, 1 its two faces, UV-mapped flat so the team's mark sits on each)
  tri      the three-spoke front wheel's blades: three 0.034 × 0.3 m carbon blades from the hub (material 0)
  helmet   the aero helmet: a teardrop drawn back over the shoulders, radius 1 about its middle (scaled by the world to
           the gallery's 0.236 × 0.128 × 0.135 m), the visor band over the front low (material 1) and the stripe over
           the top front to back (material 2); material 0 the shell

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/slipstream.py [--check]
Writes public/3d/slipstream/slipstream.glb and src/lib/three/games/slipstream3d.data.ts (common.py: quantized,
deterministic).
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh  # noqa: E402 (bmesh needs bpy loaded first)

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


def B(x, y, z):
    """The rider's frame (glTF: x forward, y up, z right) in Blender's (x, -z, y)."""
    return (x, -z, y)


def tube_between(bm, a, b, r, segs=10, index=0):
    """A closed cylinder of radius r from a to b (rider-frame points)."""
    ax, ay, az = B(*a)
    bx, by, bz = B(*b)
    d = (bx - ax, by - ay, bz - az)
    ln = math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2)
    u = (d[0] / ln, d[1] / ln, d[2] / ln)
    # Two axes across the tube.
    ref = (0.0, 0.0, 1.0) if abs(u[2]) < 0.9 else (1.0, 0.0, 0.0)
    p = (u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0])
    pl = math.sqrt(sum(c * c for c in p))
    p = tuple(c / pl for c in p)
    q = (u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0])
    rings = []
    for (cx, cy, cz) in ((ax, ay, az), (bx, by, bz)):
        ring = []
        for k in range(segs):
            t = 2 * math.pi * k / segs
            c, s = math.cos(t) * r, math.sin(t) * r
            ring.append(bm.verts.new((cx + p[0] * c + q[0] * s, cy + p[1] * c + q[1] * s, cz + p[2] * c + q[2] * s)))
        rings.append(ring)
    a0, a1 = rings
    for k in range(segs):
        f = bm.faces.new((a0[k], a0[(k + 1) % segs], a1[(k + 1) % segs], a1[k]))
        f.material_index = index
    f = bm.faces.new(list(reversed(a0)))
    f.material_index = index
    f = bm.faces.new(a1)
    f.material_index = index


def box_into(bm, x0, x1, y0, y1, z0, z1, index=0):
    """A box in the rider's frame (x forward, y up, z right)."""
    v = {}
    for i, x in enumerate((x0, x1)):
        for j, y in enumerate((y0, y1)):
            for k, z in enumerate((z0, z1)):
                v[(i, j, k)] = bm.verts.new(B(x, y, z))
    faces = [
        ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)),
        ((0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)),
        ((0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)),
        ((0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)),
        ((0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)),
        ((1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)),
    ]
    for f in faces:
        face = bm.faces.new([v[k] for k in f])
        face.material_index = index


BB = (0.0, 0.3, 0.0)
SEAT = (-0.17, 0.86, 0.0)
HEAD = (0.42, 0.8, 0.0)
REAR = (-0.5, 0.34, 0.0)
FRONT = (0.52, 0.34, 0.0)


def frame(carbon):
    bm = bmesh.new()
    tube_between(bm, BB, SEAT, 0.03)
    tube_between(bm, BB, HEAD, 0.034)
    tube_between(bm, SEAT, HEAD, 0.024)
    for side in (-0.045, 0.045):
        tube_between(bm, (BB[0], BB[1], side), (REAR[0], REAR[1], side), 0.018)
        tube_between(bm, (SEAT[0], SEAT[1], side * 0.5), (REAR[0], REAR[1], side), 0.016)
        tube_between(bm, (HEAD[0], HEAD[1], side * 0.4), (FRONT[0], FRONT[1], side), 0.02)
    tube_between(bm, HEAD, (0.5, 0.76, 0.0), 0.02)
    bm.normal_update()
    ob = mesh_object("frame", bm, 1)
    smooth(ob)
    assign(ob, carbon)
    return ob


def saddle(black):
    bm = bmesh.new()
    box_into(bm, -0.3, -0.04, 0.88, 0.92, -0.05, 0.05)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.012, segments=2, affect="EDGES")
    bm.normal_update()
    ob = mesh_object("saddle", bm, 1)
    smooth(ob)
    assign(ob, black)
    return ob


def bars(trim):
    bm = bmesh.new()
    tube_between(bm, (0.52, 0.76, -0.2), (0.52, 0.76, 0.2), 0.016)
    # The drops: a short hook down and back at each end.
    for z in (-0.2, 0.2):
        tube_between(bm, (0.52, 0.76, z), (0.6, 0.7, z), 0.015)
        tube_between(bm, (0.6, 0.7, z), (0.54, 0.64, z), 0.015)
    bm.normal_update()
    ob = mesh_object("bars", bm, 1)
    smooth(ob)
    assign(ob, trim)
    return ob


def disc(side, face):
    """Radius 0.33 about the hub, 0.035 thick across the rider's z; the faces UV-mapped flat (u, v = 0.5 ± x, y / 0.66)."""
    bm = bmesh.new()
    segs = 40
    r, h = 0.33, 0.0175
    uv = bm.loops.layers.uv.new("UVMap")
    rings = []
    for z in (-h, h):
        rings.append([bm.verts.new(B(r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), z)) for k in range(segs)])
    a, b = rings
    for k in range(segs):
        f = bm.faces.new((a[k], b[k], b[(k + 1) % segs], a[(k + 1) % segs]))
        f.material_index = 0
    for ring, rev in ((a, True), (b, False)):
        f = bm.faces.new(list(reversed(ring)) if rev else ring)
        f.material_index = 1
        for loop in f.loops:
            co = loop.vert.co
            # Blender (x, y, z) = rider (x, -z, y): the face's plane is rider x, y.
            loop[uv].uv = (0.5 + co.x / (2 * r), 0.5 + co.z / (2 * r))
    bm.normal_update()
    ob = mesh_object("disc", bm, 2)
    assign(ob, side, face)
    return ob


def tri(carbon):
    bm = bmesh.new()
    for i in range(3):
        a = math.pi / 2 + i * 2 * math.pi / 3
        c, s = math.cos(a), math.sin(a)
        # A blade 0.034 wide (along its turn) and 0.024 deep, from the hub out 0.3.
        pts = []
        for (rr, w) in ((0.0, 0.017), (0.3, 0.017)):
            for sgn in (-1, 1):
                pts.append((c * rr - s * w * sgn, s * rr + c * w * sgn))
        v = {}
        for j, (x, y) in enumerate(pts):
            for k, z in enumerate((-0.012, 0.012)):
                v[(j, k)] = bm.verts.new(B(x, y, z))
        # pts: 0 hub-, 1 hub+, 2 tip-, 3 tip+
        quads = [(0, 2, 3, 1)]
        for q in quads:
            bm.faces.new([v[(j, 0)] for j in q])
            bm.faces.new([v[(j, 1)] for j in reversed(q)])
        for (p0, p1) in ((0, 2), (2, 3), (3, 1), (1, 0)):
            bm.faces.new((v[(p0, 0)], v[(p0, 1)], v[(p1, 1)], v[(p1, 0)]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    ob = mesh_object("tri", bm, 1)
    assign(ob, carbon)
    return ob


def helmet(shell, visor, stripe):
    """A teardrop of radius 1 about its middle: round at the front (+x), drawn to a tail behind; the visor low at the
    front, the stripe over the top."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=16, radius=1.0)
    for vert in bm.verts:
        x, y, z = vert.co  # Blender: rider x = x, rider y (up) = z, rider z = -y
        if x < 0:
            # The tail: drawn back and narrowed (the gallery's 1.75 long teardrop).
            k = -x
            vert.co.x = -k
            vert.co.y = y * (1 - 0.5 * k * k)
            vert.co.z = z * (1 - 0.45 * k * k) - 0.08 * k * k
    for f in bm.faces:
        c = f.calc_center_median()
        if c.x > 0.55 and -0.55 < c.z < 0.15:
            f.material_index = 1
        elif abs(c.y) < 0.12 and c.z > 0.3:
            f.material_index = 2
    bm.normal_update()
    ob = mesh_object("helmet", bm, 3)
    smooth(ob)
    assign(ob, shell, visor, stripe)
    return ob


def main():
    fresh_scene()
    carbon = principled("carbon", "#232838", metallic=0.3, roughness=0.3, coat=1.0)
    black = principled("saddle", "#101218", roughness=0.5)
    trim = principled("trim", "#D8DDE8", metallic=0.9, roughness=0.25)
    side = principled("disc-side", "#1A1D27", metallic=0.5, roughness=0.3)
    face = principled("disc-face", "#2A2F3E", metallic=0.4, roughness=0.3, coat=1.0)
    shell = principled("helmet", "#E8374A", metallic=0.2, roughness=0.25, coat=1.0)
    vis = principled("visor", "#223058", metallic=0.9, roughness=0.08)
    stripe = principled("stripe", "#F5F5F7", roughness=0.35)
    obs = [frame(carbon), saddle(black), bars(trim), disc(side, face), tri(carbon), helmet(shell, vis, stripe)]
    with tempfile.TemporaryDirectory() as out:
        path = Path(out) / "slipstream.glb"
        export_glb(path, obs)
        raw = path.read_bytes()
    write_outputs("slipstream", quantize_glb(raw))


if __name__ == "__main__":
    main()
