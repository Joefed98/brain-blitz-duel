"""
Downhill's 3D models (Sports, Dec 2026; display only, never read by a sim). Joe's signed-off gallery (#724, round 5):
two-pole slalom gates with numbered cloth panels, gold flags, and Captain Joulz on skis (his jointed body is built at run
time from the gallery's bones, src/lib/three/games/downhill3dWorld.ts; the hard parts are modelled here).

Every prop is modelled in its own unit frame (glTF's y up) and placed at run time by downhill3dWorld.ts:

  pole     a slalom pole: radius 1, height 1 (y 0 … 1), a white tip band over the top 12 % and a white hinge collar
           at the foot (material 0 the gate's colour, 1 white); scaled to the sim's pole (DH_POLE_R, 0.05 m) and 1.85 m
  pennant  the gold flag's pennant: from its pole's side at x = 0 out to x = 1, y 0 … -0.61 (the gallery's 0.75 by 0.46,
           unit length)
  ski      one ski, 1 long along -z (tail at z = 0.5, tip at -0.5, turned up), 0.057 wide, 0.02 thick (material 0 the
           black base, 1 the gold top stripe); scaled to the gallery's 1.75 m
  boot     a ski boot: x -0.5 … 0.5, y 0 … 1, z -0.5 … 0.5, rounded at the toe; scaled to 0.15 × 0.2 × 0.32 m
  helmet   the helmet: radius 1 about the origin (the gallery's 0.13 × 0.135 × 0.14 m), the cyan visor band over the front
           (-z) and the gold crest over the top front to back (materials 0 black shell, 1 visor, 2 gold crest)

The world behind (the lit range and four pines) is the gallery's Blender renders (scripts/three-art/downhill_world.py),
packed here as WebP: give --renders=<dir> (the PNGs that script wrote) to pack them again; without it the WebPs already in
public/3d/downhill/ are kept and only their hashes are read.

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/downhill.py [--renders=<dir>] [--check]
Writes public/3d/downhill/downhill.glb and src/lib/three/games/downhill3d.data.ts (common.py: quantized, deterministic).
"""
import hashlib
import io
import math
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh  # noqa: E402 (bmesh needs bpy loaded first)

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ROOT, assign, export_glb, fresh_scene, principled, quantize_glb, write_outputs  # noqa: E402

RENDERS = [("range", "dh-range.png", (2048, 512)), ("pine0", "dh-pine-0.png", None), ("pine1", "dh-pine-1.png", None), ("pine2", "dh-pine-2.png", None), ("pine3", "dh-pine-3.png", None)]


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


def ring(bm, r, z, segs):
    return [bm.verts.new((r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), z)) for k in range(segs)]


def tube(bm, rings, index_of, cap_top=True, cap_bottom=True):
    """Side faces between successive vertex rings (Blender frame: z up); index_of(i) gives the band's material."""
    segs = len(rings[0])
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(segs):
            f = bm.faces.new((a[k], a[(k + 1) % segs], b[(k + 1) % segs], b[k]))
            f.material_index = index_of(i)
    if cap_bottom:
        f = bm.faces.new(list(reversed(rings[0])))
        f.material_index = index_of(0)
    if cap_top:
        f = bm.faces.new(rings[-1])
        f.material_index = index_of(len(rings) - 2)


def pole(colour, white):
    """Radius 1, height 1 (Blender z up → glTF y up); the white tip band and the hinge collar at the foot."""
    bm = bmesh.new()
    segs = 12
    # The hinge collar is drawn inside the pole's radius (the pole's full radius is the sim's), so it adds no width.
    hs = [0.0, 0.05, 0.05, 0.88, 0.88, 1.0]
    rings = [ring(bm, 1.0, h, segs) for h in hs]
    tube(bm, rings, lambda i: 1 if i in (0, 4) else 0)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object("pole", bm, 2)
    smooth(ob)
    assign(ob, colour, white)
    return ob


def pennant(gold):
    """A flat triangle from x 0 (its pole) to x 1, hanging y 0 … -0.61 (Blender: x right, z up, a sliver thick in y)."""
    bm = bmesh.new()
    t = 0.01
    pts = [(0.0, 0.0), (1.0, -0.293), (0.0, -0.613)]
    front = [bm.verts.new((x, -t, z)) for x, z in pts]
    back = [bm.verts.new((x, t, z)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for k in range(3):
        a, b = k, (k + 1) % 3
        bm.faces.new((front[a], back[a], back[b], front[b]))
    bm.normal_update()
    ob = mesh_object("pennant", bm, 1)
    assign(ob, gold)
    return ob


def box_into(bm, x0, x1, y0, y1, z0, z1, index=0):
    v = {}
    for i, x in enumerate((x0, x1)):
        for j, y in enumerate((y0, y1)):
            for k, z in enumerate((z0, z1)):
                v[(i, j, k)] = bm.verts.new((x, y, z))
    faces = [
        ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)),
        ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)),
        ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)),
        ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)),
        ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)),
        ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)),
    ]
    for f in faces:
        face = bm.faces.new([v[k] for k in f])
        face.material_index = index


def ski(base, stripe):
    """Blender frame: the ski along -y (glTF -z after export's y-up turn is +y here → -z there), tip turned up."""
    bm = bmesh.new()
    w = 0.057 / 2
    # The plank: tail at y = -0.5 … the tip's root at y = 0.44 (glTF z = 0.5 … -0.44).
    box_into(bm, -w, w, -0.5, 0.44, 0.0, 0.02, 0)
    # The tip: a short plank turned up 0.5 rad from the root.
    l = 0.12
    c, s = math.cos(0.5), math.sin(0.5)
    v = [bm.verts.new((x, 0.44 + dy * c, dy * s + z)) for x in (-w, w) for (dy, z) in ((0.0, 0.0), (0.0, 0.02), (l, 0.0), (l, 0.02))]
    # v: x=-w: [root-bottom, root-top, tip-bottom, tip-top], x=w: same
    L, R = v[:4], v[4:]
    for quad in ((L[0], L[2], L[3], L[1]), (R[0], R[1], R[3], R[2]), (L[1], L[3], R[3], R[1]), (L[0], R[0], R[2], L[2]), (L[2], R[2], R[3], L[3])):
        bm.faces.new(quad)
    # The gold stripe on the top.
    box_into(bm, -w * 0.4, w * 0.4, -0.46, 0.42, 0.02, 0.022, 1)
    bm.normal_update()
    ob = mesh_object("ski", bm, 2)
    assign(ob, base, stripe)
    return ob


def boot(gold):
    bm = bmesh.new()
    box_into(bm, -0.5, 0.5, -0.5, 0.5, 0.0, 1.0, 0)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.12, segments=2, affect="EDGES")
    bm.normal_update()
    ob = mesh_object("boot", bm, 1)
    smooth(ob)
    assign(ob, gold)
    return ob


def helmet(shell, visor, crest):
    """A unit sphere shell; the visor band over the front (Blender -y → glTF +z? no: export turns Blender +y into glTF -z),
    so the visor sits at Blender +y (glTF -z, the way he faces) and the crest runs over the top from front to back."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=1.0)
    for f in bm.faces:
        c = f.calc_center_median()
        # The visor: the front band (Blender +y), a little below the middle.
        if c.y > 0.45 and -0.45 < c.z < 0.2:
            f.material_index = 1
        # The crest: a narrow strip over the top, front to back.
        elif abs(c.x) < 0.14 and c.z > 0.25:
            f.material_index = 2
    bm.normal_update()
    ob = mesh_object("helmet", bm, 3)
    smooth(ob)
    assign(ob, shell, visor, crest)
    return ob


def pack_renders():
    """The gallery's Blender renders as WebP in public/3d/downhill/ (packed again only with --renders=<dir>)."""
    out_dir = ROOT / "public" / "3d" / "downhill"
    src = next((a[10:] for a in sys.argv[1:] if a.startswith("--renders=")), None)
    lines = []
    for key, name, size in RENDERS:
        path = out_dir / name.replace(".png", ".webp")
        if src and "--check" not in sys.argv:
            from PIL import Image  # noqa: E402 (only when packing)

            im = Image.open(Path(src) / name).convert("RGBA")
            if size:
                im = im.resize(size, Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, "WEBP", quality=80, method=6)
            out_dir.mkdir(parents=True, exist_ok=True)
            path.write_bytes(buf.getvalue())
        data = path.read_bytes()
        h = hashlib.sha256(data).hexdigest()[:10]
        lines.append(f'  {key}: "/3d/downhill/{path.name}?v={h}",')
    return (
        "/** The gallery's Blender renders (scripts/three-art/downhill_world.py), packed as WebP: the range and four pines. */\n"
        "export const DOWNHILL_3D_RENDERS = {\n" + "\n".join(lines) + "\n} as const;\n"
    )


def main():
    with tempfile.TemporaryDirectory():
        fresh_scene()
        red = principled("gate", "#E5303F", roughness=0.3)
        white = principled("white", "#F4F6FB", roughness=0.4)
        gold = principled("gold", "#F2C75C", metallic=0.5, roughness=0.3)
        base = principled("ski", "#10131C", metallic=0.2, roughness=0.35)
        stripe = principled("ski-stripe", "#F2C75C", metallic=0.7, roughness=0.3)
        bootm = principled("boot", "#E0B55A", metallic=1.0, roughness=0.26)
        shell = principled("helmet", "#10131C", roughness=0.28, coat=1.0)
        visor = principled("visor", "#5FE6FF", roughness=0.2)
        crest = principled("crest", "#E0B55A", metallic=1.0, roughness=0.26)
        obs = [pole(red, white), pennant(gold), ski(base, stripe), boot(bootm), helmet(shell, visor, crest)]
        with tempfile.TemporaryDirectory() as out:
            path = Path(out) / "downhill.glb"
            export_glb(path, obs)
            raw = path.read_bytes()
    write_outputs("downhill", quantize_glb(raw), pack_renders())


if __name__ == "__main__":
    main()
