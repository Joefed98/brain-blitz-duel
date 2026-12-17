"""
Bomb Defusal's 3D case (the Attention redesign, 14 Dec 2026, Joe's gallery #719 round 3; display only, never read by a
sim). Brushed aluminium with a lit chamfer, rubber corner guards, cross-head screws, a recessed tray, a green circuit
board with chips and capacitors, terminal blocks with brass terminal screws and ferrules, insulated wires, domed keys,
a glass LED, a slide switch and the display's bezel and glass.

Every prop is modelled in its own unit frame (glTF's y up) and laid out at run time by src/lib/three/games/bomb3d.ts
from the 2D case's own geometry (bombCase.tsx `caseGeometry`), so one file serves every size, layout and wire count:

  shell, tray, pcb, deck, bezel, face, block, chip, slot, knob   a box with a small chamfer: x, z −0.5 … 0.5, y 0 … 1
                                                                (one each, for its material)
  corner   a rubber corner guard: x, z −0.5 … 0.5, y 0 … 1 (a deeper rounding)
  screw    a cross-head screw: radius 1, y 0 … 0.5
  terminal a slotted brass terminal screw: radius 1, y 0 … 0.6
  ferrule  a brass ferrule along x: x −0.5 … 0.5, radius 1 about y = 0
  wire     a length of insulated wire along x: x 0 … 1, radius 1 about y = 0 (tinted with its colour at run time)
  copper   a cut wire's bare copper end along x: x 0 … 1, radius 1
  cap      a capacitor: radius 1, y 0 … 1, a silver top
  key      a domed key cap: x, z −1 … 1, y 0 … 1 (tinted with its colour at run time)
  led      the LED's glass dome: radius 1, y 0 … 1 (tinted and lit at run time)
  socket   the LED's dark socket: radius 1, y 0 … 1

Usage (Blender as a Python module, outside the project):
    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy
    <dir>/bpyvenv/bin/python scripts/three-art/bomb.py [--check]
Writes public/3d/bomb/bomb.glb and src/lib/three/games/bomb3d.data.ts (common.py: quantized, deterministic).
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


def smooth(ob, angle=0.7):
    for p in ob.data.polygons:
        p.use_smooth = True
    try:
        ob.data.set_sharp_from_angle(angle=angle)
    except AttributeError:
        pass


def chamfer_box(name, bevel, segments=2, top_index=None):
    """A box x, y −0.5 … 0.5, z 0 … 1 (Blender z up: glTF's y) with its edges bevelled by `bevel`."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 0.5))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, profile=0.5, affect="EDGES", clamp_overlap=True)
    if top_index is not None:
        for f in bm.faces:
            f.material_index = top_index if f.normal.z > 0.9 else 0
    bm.normal_update()
    ob = mesh_object(name, bm, slots=2 if top_index is not None else 1)
    smooth(ob)
    return ob


def lathe(name, profile, segs=32, slots=1, index_of=None):
    """A solid of revolution about z from (r, z) points, closed at the axis where r = 0."""
    bm = bmesh.new()
    rings = []
    for k in range(segs):
        a = 2 * math.pi * k / segs
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
    for k in range(segs):
        a, b = rings[k], rings[(k + 1) % segs]
        for i in range(len(profile) - 1):
            f = bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
            if index_of:
                f.material_index = index_of(i)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    ob = mesh_object(name, bm, slots=slots)
    smooth(ob)
    return ob


def along_x(ob):
    """Turns a prop modelled about z to lie along x (its axis was z, its length 0 … 1)."""
    ob.rotation_euler = (0, math.pi / 2, 0)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def screw(mat, slot_mat):
    # A low dome head with a cross cut into it (the cut a dark inset ring of faces drawn by the second material).
    ob = lathe("screw", [(0.0, 0.5), (0.45, 0.48), (0.8, 0.38), (1.0, 0.18), (1.0, 0.0), (0.0, 0.0)], segs=24, slots=2)
    assign(ob, mat, slot_mat)
    bm = bmesh.new()
    for sx, sy in ((1.4, 0.24), (0.24, 1.4)):
        g = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, verts=g["verts"], vec=(sx, sy, 0.12))
        bmesh.ops.translate(bm, verts=g["verts"], vec=(0, 0, 0.5))
    for f in bm.faces:
        f.material_index = 1
    cross = mesh_object("screw-cross", bm, slots=2)
    assign(cross, mat, slot_mat)
    return join(ob, cross)


def join(a, *rest):
    bpy.ops.object.select_all(action="DESELECT")
    for o in (a, *rest):
        o.select_set(True)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.join()
    ob = bpy.context.active_object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return ob


def terminal(mat, slot_mat):
    ob = lathe("terminal", [(0.0, 0.6), (0.7, 0.58), (0.95, 0.45), (1.0, 0.2), (1.0, 0.0), (0.0, 0.0)], segs=24, slots=2)
    assign(ob, mat, slot_mat)
    bm = bmesh.new()
    g = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=g["verts"], vec=(1.5, 0.22, 0.14))
    bmesh.ops.translate(bm, verts=g["verts"], vec=(0, 0, 0.6))
    for f in bm.faces:
        f.material_index = 1
    cut = mesh_object("terminal-slot", bm, slots=2)
    assign(cut, mat, slot_mat)
    return join(ob, cut)


def tube(name, mat, r_end=1.0, ridges=0):
    """A cylinder about z, z 0 … 1, radius 1 (`ridges` crimp rings for a ferrule), then laid along x."""
    prof = [(0.0, 0.0), (r_end * 0.9, 0.0), (1.0, 0.04)]
    for i in range(ridges):
        z = (i + 1) / (ridges + 1)
        prof += [(1.0, z - 0.06), (1.08, z), (1.0, z + 0.06)]
    prof += [(1.0, 0.96), (r_end * 0.9, 1.0), (0.0, 1.0)]
    ob = lathe(name, prof, segs=20)
    assign(ob, mat)
    along_x(ob)
    return ob


def ferrule(mat):
    ob = tube("ferrule", mat, ridges=2)
    bmesh_shift(ob, (-0.5, 0, 0))
    return ob


def bmesh_shift(ob, vec):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.translate(bm, verts=bm.verts, vec=vec)
    bm.to_mesh(ob.data)
    bm.free()


def cap(body, top):
    ob = lathe(
        "cap",
        [(0.0, 0.0), (0.9, 0.0), (1.0, 0.06), (1.0, 0.84), (0.94, 0.9), (0.96, 0.95), (0.85, 1.0), (0.0, 1.0)],
        segs=24,
        slots=2,
        index_of=lambda i: 1 if i >= 5 else 0,
    )
    assign(ob, body, top)
    return ob


def key_cap(mat):
    # A rounded square cap with a gently domed top.
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 1.0))
    bmesh.ops.scale(bm, verts=bm.verts, vec=(1, 1, 0.42))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.28, segments=4, profile=0.5, affect="EDGES", clamp_overlap=True)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if all(v.co.z > 0.83 for v in e.verts)], cuts=2, use_grid_fill=True)
    for v in bm.verts:
        if v.co.z > 0.8:
            d = min(1.0, (v.co.x ** 2 + v.co.y ** 2) ** 0.5)
            v.co.z += 0.16 * (1 - d * d)
    zmax = max(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z /= zmax
    bm.normal_update()
    ob = mesh_object("key", bm)
    smooth(ob, angle=1.2)
    assign(ob, mat)
    return ob


def dome(name, mat, segs=28):
    prof = [(0.0, 1.0)] + [(math.sin(a), math.cos(a)) for a in [k * (math.pi / 2) / 8 for k in range(1, 9)]] + [(0.0, 0.0)]
    ob = lathe(name, prof, segs=segs)
    assign(ob, mat)
    return ob


def main():
    fresh_scene()
    # The 2D case's colours (bombCase.tsx), as solid materials lit by the scene.
    alu = principled("aluminium", "#5B6377", metallic=0.8, roughness=0.42)
    alu_top = principled("aluminium-lit", "#7A8399", metallic=0.8, roughness=0.36)
    rubber = principled("rubber", "#17191F", roughness=0.9)
    tray = principled("tray", "#0E1119", metallic=0.2, roughness=0.8)
    pcb = principled("pcb", "#124733", metallic=0.1, roughness=0.55)
    deck = principled("deck", "#30364A", metallic=0.6, roughness=0.45)
    bezel = principled("bezel", "#2A2F3E", metallic=0.7, roughness=0.35)
    face = principled("glass", "#07080C", metallic=0.1, roughness=0.25)
    block = principled("block", "#3C4256", metallic=0.5, roughness=0.5)
    chip = principled("chip", "#1A1B22", metallic=0.2, roughness=0.6)
    slot = principled("slot", "#0B0F1C", metallic=0.2, roughness=0.8)
    chrome = principled("chrome", "#DDE3F0", metallic=0.8, roughness=0.3)
    brass = principled("brass", "#D6A647", metallic=1.0, roughness=0.3)
    dark = principled("recess", "#2B303D", metallic=0.6, roughness=0.5)
    insulation = principled("insulation", "#FFFFFF", roughness=0.42)
    copper = principled("copper", "#E89A4A", metallic=1.0, roughness=0.35)
    cap_body = principled("cap-body", "#3C6FD6", metallic=0.2, roughness=0.35)
    cap_top = principled("cap-top", "#C9CED8", metallic=1.0, roughness=0.3)
    keycap = principled("keycap", "#FFFFFF", metallic=0.15, roughness=0.3)
    led_glass = principled("led", "#FFFFFF", roughness=0.15)
    socket = principled("socket", "#0B0F1C", metallic=0.3, roughness=0.6)

    obs = []
    shell = chamfer_box("shell", 0.04, segments=2, top_index=1)
    assign(shell, alu, alu_top)
    obs.append(shell)
    for name, m, bev in (
        ("tray", tray, 0.02),
        ("pcb", pcb, 0.01),
        ("deck", deck, 0.04),
        ("bezel", bezel, 0.05),
        ("face", face, 0.03),
        ("block", block, 0.06),
        ("chip", chip, 0.08),
        ("slot", slot, 0.12),
        ("knob", chrome, 0.15),
    ):
        ob = chamfer_box(name, bev)
        assign(ob, m)
        obs.append(ob)
    corner = chamfer_box("corner", 0.2, segments=4)
    assign(corner, rubber)
    obs.append(corner)
    obs += [
        screw(chrome, dark),
        terminal(brass, dark),
        ferrule(brass),
        tube("wire", insulation),
        tube("copper", copper),
        cap(cap_body, cap_top),
        key_cap(keycap),
        dome("led", led_glass),
        lathe_socket(socket),
    ]
    with tempfile.TemporaryDirectory() as out:
        path = Path(out) / "bomb.glb"
        export_glb(path, obs)
        raw = path.read_bytes()
    write_outputs("bomb", quantize_glb(raw))


def lathe_socket(mat):
    ob = lathe("socket", [(0.0, 1.0), (0.8, 1.0), (1.0, 0.85), (1.0, 0.0), (0.0, 0.0)], segs=24)
    assign(ob, mat)
    return ob


if __name__ == "__main__":
    main()
