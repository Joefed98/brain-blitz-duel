"""Tilt's models for the engine's scene (one maze cell = 1 unit), exported as one .glb the repo's own loader reads."""
from kit import *

bpy.ops.wm.read_factory_settings(use_empty=True)
BRASS = pbr("brass", "#E3A012", metal=1, rough=0.22)
WALNUT = pbr("walnut", "#6B3A1E", rough=0.34, coat=0.6)
DARK = pbr("dark", "#1A1210", rough=0.5)
PAIR = pbr("pair", "#FFFFFF", rough=0.25, coat=0.6)
GLASS = pbr("glass", "#FFFFFF", rough=0.12, coat=1)
KEY = pbr("key", "#FFC445", metal=1, rough=0.2)


def join(name, parts):
    for o in parts:
        active(o)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join(); o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def lathe(name, prof, mats, n=56):
    """prof: (radius, height, material index of the band that starts here)."""
    V, F, M = [], [], []
    for r, z, _ in prof: V += [(r * math.cos(k / n * math.tau), r * math.sin(k / n * math.tau), z) for k in range(n)]
    for b in range(len(prof) - 1):
        for k in range(n):
            q = (k + 1) % n; F.append((b * n + k, b * n + q, (b + 1) * n + q, (b + 1) * n + k)); M.append(prof[b][2])
    o = link(name, V, F, None, True)
    for m in mats: o.data.materials.append(m)
    for p, m in zip(o.data.polygons, M): p.material_index = m
    active(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o


out = []
# The key: a trefoil bow, a collared shaft and two teeth, lying flat.
p = [torus("a", 0.108, 0.05, (x, y, 0.06), KEY, a=28, b=10) for x, y in ((-0.27, 0.0), (-0.16, 0.115), (-0.16, -0.115))]
p += [cyl("s", 0.052, 0.5, (0.12, 0, 0.05), KEY, 16, rot=(0, math.pi / 2, 0)), ball("t", 0.06, (0.37, 0, 0.05), KEY, seg=16), cyl("c", 0.085, 0.06, (-0.04, 0, 0.05), KEY, 20, rot=(0, math.pi / 2, 0))]
p += [box("b", (0.09, 0.17, 0.07), (0.3, -0.1, 0.05), KEY, 0.01), box("b", (0.08, 0.13, 0.07), (0.16, -0.08, 0.05), KEY, 0.01)]
out.append(join("key", p))
# The plate: a shallow dark dish with rings of its pair's colour, plainly a dish and never a marble.
out.append(lathe("dish", [(0.0, -0.07, 0), (0.09, -0.069, 1), (0.21, -0.06, 0), (0.25, -0.05, 1), (0.32, -0.03, 0), (0.355, 0.03, 0), (0.42, 0.04, 2), (0.45, 0.02, 2), (0.47, -0.01, 2)], [PAIR, DARK, BRASS]))
# The cup: a lit well in a broad ring of the marble's colour.
out.append(lathe("cup", [(0.0, -0.3, 3), (0.2, -0.29, 3), (0.31, -0.2, 3), (0.33, -0.04, 0), (0.345, 0.05, 0), (0.455, 0.055, 1), (0.49, 0.0, 1), (0.49, -0.02, 1)], [PAIR, BRASS, DARK, pbr("well", "#FFFFFF", rough=0.3, coat=0.6)]))
# The pit's lip.
out.append(lathe("lip", [(0.31, -0.5, 1), (0.31, -0.02, 0), (0.33, 0.028, 0), (0.365, 0.028, 0), (0.39, -0.005, 0)], [BRASS, DARK]))
# The gate: two capped posts that stay, and the barred leaf that drops.
out.append(join("gate-posts", [q for s in (-1, 1) for q in (cyl("p", 0.095, 0.62, (s * 0.46, 0, 0.31), BRASS, 24, 0.012), cyl("r", 0.105, 0.09, (s * 0.46, 0, 0.5), PAIR, 24, 0.01), ball("k", 0.105, (s * 0.46, 0, 0.66), PAIR, seg=20))]))
# One door of the pair, hinged at the origin and reaching along +x: a stout frame with bars.
out.append(join("gate-leaf", [box("t", (0.38, 0.17, 0.1), (0.2, 0, 0.54), PAIR, 0.03), box("m", (0.38, 0.12, 0.07), (0.2, 0, 0.15), PAIR, 0.02), box("e", (0.05, 0.14, 0.5), (0.37, 0, 0.3), PAIR, 0.015)] + [cyl("v", 0.03, 0.46, (x, 0, 0.3), PAIR, 14) for x in (0.1, 0.19, 0.28)]))
# A pip for a maze: a jewel in a brass bezel.
out.append(join("pip-bezel", [torus("b", 0.13, 0.035, (0, 0, 0.02), BRASS, a=32, b=10)]))
out.append(join("pip", [ball("j", 0.12, (0, 0, 0.0), GLASS, (1, 1, 0.55), 24)]))
# The pad: brass bezel, a dark dish and the ball the thumb pushes (radius 1).
out.append(lathe("pad", [(0.0, -0.10, 1), (0.45, -0.09, 1), (0.76, -0.03, 1), (0.84, 0.03, 0), (0.88, 0.075, 0), (0.95, 0.075, 0), (1.0, 0.02, 0), (1.0, -0.03, 0)], [BRASS, DARK], 80))
t = [cyl("t", 0.018, 0.012, (0, 0, 0), BRASS, 10) for _ in range(0)]
marks = [box("m", (0.14, 0.022, 0.02), (0.68 * math.cos(k * math.pi / 4), 0.68 * math.sin(k * math.pi / 4), -0.045), BRASS, 0, (0, 0, k * math.pi / 4)) for k in range(8)]
out.append(join("pad-marks", marks))
out.append(join("knob", [ball("k", 0.27, (0, 0, 0.17), BRASS, seg=48), torus("n", 0.2, 0.03, (0, 0, -0.03), BRASS, a=40, b=10)]))
out.append(join("marble", [ball("m", 1, (0, 0, 0), GLASS, seg=48)]))


def frame(C, Rw):
    """Walnut rails between two gold beads, with a gold band outside and gold corner straps."""
    t, hgt, parts = 0.36, 0.66, []
    for s in (-1, 1):
        parts.append(box("h", (C + 2 * t, t, hgt + 0.5), (0, s * (Rw / 2 + t / 2), hgt / 2 - 0.25), WALNUT, 0.07))
        parts.append(box("v", (t, Rw + 0.02, hgt + 0.5), (s * (C / 2 + t / 2), 0, hgt / 2 - 0.25), WALNUT, 0.07))
        # A gold bead along both top edges of the rail, and a gold band round the outside of the table.
        for off, w in ((0.045, 0.09), (t - 0.045, 0.09)):
            parts.append(box("bh", (C + 2 * off, w, 0.09), (0, s * (Rw / 2 + off), hgt), BRASS, 0.03)); parts.append(box("bv", (w, Rw + 2 * off, 0.09), (s * (C / 2 + off), 0, hgt), BRASS, 0.03))
        for zz in (0.36, -0.3):
            parts.append(box("oh", (C + 2 * t, 0.05, 0.1), (0, s * (Rw / 2 + t), zz), BRASS, 0.015)); parts.append(box("ov", (0.05, Rw + 2 * t, 0.1), (s * (C / 2 + t), 0, zz), BRASS, 0.015))
        for q in (-1, 1):
            x, y = s * (C / 2 + t / 2), q * (Rw / 2 + t / 2)
            parts.append(box("c", (t + 0.06, t + 0.06, hgt + 0.54), (x, y, hgt / 2 - 0.25), BRASS, 0.08)); parts.append(cyl("cs", 0.07, 0.04, (x, y, hgt + 0.03), BRASS, 20, 0.012))
    return join(f"frame-{C}x{Rw}", parts)


out += [frame(11, 12), frame(11, 17), frame(9, 13)]
bpy.ops.object.select_all(action="DESELECT")
for o in out: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(ART, "tilt.glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
print("ok", os.path.getsize(os.path.join(ART, "tilt.glb")))
