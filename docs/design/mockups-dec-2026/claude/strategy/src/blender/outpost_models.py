"""Outpost's army set, toy scale (1 unit = 10 css px): every defence, attacker, pad, base, bridge and tree, exported as one
.glb for the engine's scene, and a small Cycles portrait of each piece for the wave row and the tray."""
from kit import *

bpy.ops.wm.read_factory_settings(use_empty=True)
M = dict(
    olive=pbr("olive", "#7F9A35", rough=0.42, coat=0.35), olive2=pbr("olive2", "#4E6420", rough=0.5, coat=0.2), accent=pbr("accent", "#FFFFFF", rough=0.25, coat=0.7),
    steel=pbr("steel", "#9AA7AE", metal=0.85, rough=0.28), dark=pbr("dark", "#252A2E", rough=0.5, coat=0.3), red=pbr("red", "#E3172B", rough=0.32, coat=0.6), red2=pbr("red2", "#8E0A1C", rough=0.42, coat=0.4),
    white=pbr("white", "#FFF6EA", rough=0.4, coat=0.4), visor=pbr("visor", "#1B2B45", rough=0.08, coat=1), tan=pbr("tan", "#DDBB7C", rough=0.8), tan2=pbr("tan2", "#C79F5D", rough=0.85), dirt=pbr("dirt", "#9A7443", rough=0.9),
    wood=pbr("wood", "#A9672F", rough=0.6), wood2=pbr("wood2", "#7C4519", rough=0.65), leaf=pbr("leaf", "#2F9A3C", rough=0.7), leaf2=pbr("leaf2", "#57BE45", rough=0.7), ice=pbr("ice", "#A9ECFF", rough=0.08, coat=1), crystal=pbr("crystal", "#63D4FF", rough=0.05, coat=1),
    lamp=pbr("lamp", "#FFD34D", rough=0.2, coat=1), heart=pbr("heart", "#FF3048", rough=0.2, coat=1), skin=pbr("skin", "#F2B78B", rough=0.6),
)
Y = (math.pi / 2, 0, 0)  # an axle or a barrel along y
X = (0, math.pi / 2, 0)
out = []


def join(name, parts):
    for o in parts:
        active(o)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    out.append(o); return o


def B(m, s, at, b=0.08, r=(0, 0, 0)): return box("b", s, at, M[m], b, r)
def C(m, r, h, at, rot=(0, 0, 0), b=0.05, n=28, r2=None): return cyl("c", r, h, at, M[m], n, b, rot, r2)
def S(m, r, at, sc=(1, 1, 1), seg=24): return ball("s", r, at, M[m], sc, seg)


def tilt(parts, pivot, ang):
    """Leans parts back about x at a point (a barrel's elevation)."""
    from mathutils import Matrix
    T = Matrix.Translation(pivot) @ Matrix.Rotation(ang, 4, "X") @ Matrix.Translation([-v for v in pivot])
    for o in parts: bpy.context.view_layer.update(); o.matrix_world = T @ o.matrix_world
    return parts


# ---- pads and defences (facing +y in Blender: up the screen)
bags = []
for lay, (n, R, z) in enumerate(((13, 2.55, 0.32), (13, 2.45, 0.8))):
    for k in range(n):
        if lay and k in (9, 10): continue
        a = (k + lay * 0.5) / n * math.tau
        o = S("tan" if (k + lay) % 3 else "tan2", 0.5, (math.cos(a) * R, math.sin(a) * R, z), (1.28, 0.78, 0.62), 20); o.rotation_euler = (0, 0, a + math.pi / 2); bags.append(o)
join("pad", bags + [C("dirt", 2.45, 0.22, (0, 0, 0.11), b=0.03, n=44)] + [B("wood2", (4.0 if abs(i) < 2 else 2.9, 0.62, 0.12), (0, i * 0.7, 0.27), 0.04) for i in range(-2, 3)])

base = lambda: [C("olive2", 1.75, 0.42, (0, 0, 0.5), b=0.09, n=40), C("olive", 1.42, 0.4, (0, 0, 0.85), b=0.1, n=40), C("accent", 1.68, 0.3, (0, 0, 0.72), b=0.08, n=48)]
join("bolt-base", base())
g = [B("olive", (1.7, 1.75, 0.95), (0, -0.25, 1.5), 0.2), B("olive2", (2.05, 0.95, 0.6), (0, -0.55, 1.45), 0.14), B("accent", (1.15, 1.3, 0.24), (0, -0.25, 2.02), 0.08), B("accent", (0.42, 0.8, 0.5), (-1.12, -0.5, 1.6), 0.08), B("accent", (0.42, 0.8, 0.5), (1.12, -0.5, 1.6), 0.08)]
bar = []
for s in (-0.42, 0.42): bar += [C("accent", 0.2, 2.4, (s, 1.6, 1.68), Y, 0.03), C("dark", 0.28, 0.32, (s, 1.0, 1.68), Y), C("dark", 0.26, 0.42, (s, 2.75, 1.68), Y), C("dark", 0.25, 0.14, (s, 2.2, 1.68), Y, 0.02)]
join("bolt-gun", g + bar + [S("visor", 0.3, (0, 0.55, 1.75), (1.3, 0.6, 0.6))])

join("frost-base", base())
g = [C("olive", 1.0, 1.5, (0, -0.35, 1.65), Y, 0.18, 36), C("accent", 1.07, 0.32, (0, 0.15, 1.65), Y, 0.05, 36), C("accent", 1.07, 0.32, (0, -0.85, 1.65), Y, 0.05, 36), S("ice", 0.72, (0, -0.45, 2.45), (1, 1, 0.85)), C("olive2", 0.78, 0.16, (0, -0.45, 2.3), b=0.04)]
g += [C("olive2", 0.5, 1.0, (0, 0.95, 1.7), Y, 0.06), C("ice", 0.52, 1.0, (0, 1.85, 1.7), (-math.pi / 2, 0, 0), 0.03, 36, 0.95), C("accent", 0.99, 0.2, (0, 2.32, 1.7), Y, 0.05, 36), C("ice", 0.82, 0.12, (0, 2.38, 1.7), Y, 0.02, 36)]
for s in (-1, 1): g += [C("olive2", 0.3, 1.5, (s * 1.12, -0.35, 1.35), Y, 0.08), C("accent", 0.33, 0.16, (s * 1.12, 0.1, 1.35), Y, 0.03)]
for x, y, h, r in ((-0.75, 1.0, 0.7, 0.35), (0.8, 0.9, 0.6, -0.4), (0.0, -1.2, 0.6, 0.0)): g.append(C("ice", 0.19, h, (x, y, 1.35 + h / 2), (0, r, 0), 0, 6, 0.0))
join("frost-gun", g)

join("mortar-base", base())
t = [C("olive", 0.98, 2.3, (0, 0, 2.05), b=0.12, n=40, r2=0.86), C("accent", 1.18, 0.5, (0, 0, 3.05), b=0.12, n=40), C("accent", 1.08, 0.5, (0, 0, 1.85), b=0.08, n=40), C("dark", 0.76, 0.1, (0, 0, 3.27), b=0.02, n=40), C("olive2", 1.1, 0.5, (0, 0, 1.05), b=0.12, n=40)]
g = tilt(t, (0, 0, 1.1), -0.5)
for s in (-1, 1): g += [B("olive2", (0.35, 1.7, 1.25), (s * 1.16, 0.05, 1.35), 0.12), C("accent", 0.27, 0.2, (s * 1.36, 0.15, 1.6), X, 0.04)]
for k in range(3): g += [C("accent", 0.2, 0.42, (-0.6 + k * 0.6, -1.5, 1.3), b=0.04, n=18), S("dark", 0.2, (-0.6 + k * 0.6, -1.5, 1.52), seg=16)]
join("mortar-gun", g)


# ---- attackers (facing -y: down the screen), about 3.8 units
def soldier(shield):
    p = []
    for s in (-1, 1): p += [B("red2", (0.5, 0.62, 0.95), (s * 0.4, 0.05 - s * 0.32, 0.5), 0.14), B("dark", (0.56, 0.92, 0.34), (s * 0.4, -0.08 - s * 0.32, 0.17), 0.12)]
    p += [B("red", (1.6, 1.05, 1.45), (0, 0, 1.65), 0.3), B("dark", (1.66, 1.1, 0.24), (0, 0, 1.12), 0.06), B("red2", (1.2, 0.62, 1.15), (0, 0.75, 1.75), 0.18), B("dark", (1.0, 0.25, 0.3), (0, 1.05, 2.0), 0.06)]
    p += [S("red", 0.98, (0, 0, 2.95), (1, 1.06, 0.92), 32), C("red2", 1.06, 0.16, (0, -0.04, 2.72), b=0.06, n=36), B("visor", (1.25, 0.5, 0.42), (0, -0.78, 2.62), 0.14), B("white", (0.26, 1.5, 0.12), (0, 0.05, 3.8), 0.05)]
    if shield:
        p += [B("red", (3.1, 0.34, 2.8), (0, -1.45, 1.6), 0.14), B("white", (2.75, 0.12, 0.34), (0, -1.6, 0.55), 0.03), B("steel", (3.3, 0.22, 0.24), (0, -1.45, 3.0), 0.07), B("steel", (3.3, 0.22, 0.24), (0, -1.45, 0.26), 0.07)]
        for s in (-1, 1): p += [B("white", (1.35, 0.14, 0.42), (s * 0.5, -1.62, 1.75), 0.04, (0, s * -0.6, 0)), B("red2", (0.42, 1.15, 0.42), (s * 0.92, -0.7, 1.75), 0.14), B("steel", (0.24, 0.24, 2.8), (s * 1.55, -1.45, 1.6), 0.07)]
        for s in (-1, 1): p.append(B("white", (3.0, 0.42, 0.06), (0, -1.45, 3.13), 0.02)) if s > 0 else None
    else:
        p += [B("red", (0.42, 1.0, 0.42), (-0.95, -0.45, 1.75), 0.14, (0, 0, -0.35)), B("red", (0.42, 0.95, 0.42), (0.95, -0.4, 1.75), 0.14, (0, 0, 0.45)), B("dark", (0.3, 2.3, 0.36), (0.5, -1.25, 1.72), 0.07, (0, 0, 0.12)), C("steel", 0.1, 0.9, (0.36, -2.7, 1.75), Y, 0.02), B("dark", (0.26, 0.4, 0.6), (0.55, -1.0, 1.4), 0.06)]
    return [q for q in p if q]


join("infantry", soldier(False)); join("carrier", soldier(True))
p = [B("red", (2.7, 4.1, 0.95), (0, 0, 1.05), 0.26), B("red", (2.3, 2.7, 0.6), (0, 0.45, 1.65), 0.24), B("red2", (2.78, 1.0, 0.3), (0, -1.6, 0.95), 0.1, (0.35, 0, 0)), B("visor", (1.6, 0.3, 0.32), (0, -0.98, 1.68), 0.08, (0.4, 0, 0)), B("white", (0.4, 1.35, 0.1), (0, 1.2, 1.97), 0.03)]
for s in (-1, 1):
    for y in (-1.35, 0.05, 1.45): p += [C("dark", 0.62, 0.5, (s * 1.42, y, 0.62), X, 0.12), C("steel", 0.28, 0.54, (s * 1.44, y, 0.62), X, 0.03)]
    p += [C("lamp", 0.2, 0.12, (s * 0.92, -2.08, 1.12), Y, 0.02), B("red2", (0.3, 3.9, 0.2), (s * 1.42, 0, 1.4), 0.07)]
join("car", p + [C("red2", 0.92, 0.6, (0, 0.2, 2.15), b=0.16, n=36), C("dark", 0.2, 2.3, (0, -1.5, 2.2), Y, 0.03), C("steel", 0.28, 0.35, (0, -2.6, 2.2), Y, 0.04), C("red", 0.42, 0.2, (0.2, 0.4, 2.52), b=0.07)])
p = []
for y in (-1.5, 1.45): p += [torus("w", 0.62, 0.26, (0, y, 0.8), M["dark"], (0, math.pi / 2, 0), 36, 14), C("steel", 0.42, 0.2, (0, y, 0.8), X, 0.04)]
p += [B("red", (0.7, 1.9, 0.72), (0, 0.05, 1.3), 0.24), B("red", (0.95, 1.0, 0.7), (0, -0.85, 1.55), 0.26, (0.3, 0, 0)), B("red", (0.6, 0.85, 0.25), (0, 1.5, 1.55), 0.1, (-0.2, 0, 0)), B("visor", (0.75, 0.2, 0.42), (0, -1.15, 1.98), 0.07, (-0.5, 0, 0)), C("steel", 0.08, 1.9, (0, -0.85, 1.98), X, 0.02), S("lamp", 0.2, (0, -1.4, 1.55), seg=16)]
for s in (-1, 1): p += [C("steel", 0.15, 1.7, (s * 0.46, 0.95, 0.75), Y, 0.04), B("dark", (0.34, 1.05, 0.4), (s * 0.42, 0.15, 1.35), 0.12, (0.3, 0, 0)), B("red2", (0.3, 1.15, 0.32), (s * 0.68, -0.35, 2.05), 0.12, (0.15, 0, s * 0.2))]
join("bike", p + [B("red2", (1.05, 0.85, 1.05), (0, 0.4, 2.15), 0.26, (0.35, 0, 0)), S("red", 0.62, (0, -0.1, 2.95), (1, 1.1, 0.95)), B("visor", (0.8, 0.35, 0.3), (0, -0.6, 2.85), 0.1), B("white", (0.2, 0.95, 0.1), (0, 0, 3.5), 0.03)])
p = [S("red", 1.0, (0, -0.35, 1.6), (0.92, 1.5, 0.85), 36), S("visor", 0.86, (0, -1.05, 1.75), (0.88, 1.0, 0.72), 32), C("red", 0.4, 2.5, (0, 1.95, 1.85), (-math.pi / 2, 0, 0), 0.04, 24, 0.16), B("red", (0.16, 0.7, 1.05), (0, 3.1, 2.2), 0.05, (-0.3, 0, 0)), B("red2", (1.5, 0.4, 0.12), (0, 2.75, 1.9), 0.04), C("red2", 0.42, 0.5, (0, -0.2, 2.55), b=0.1), C("dark", 0.13, 0.5, (0, -0.2, 2.9)), B("white", (0.34, 0.9, 0.08), (0, 0.35, 2.42), 0.03)]
for s in (-1, 1): p += [C("steel", 0.1, 2.9, (s * 0.85, -0.3, 0.35), Y, 0.04), C("steel", 0.07, 0.8, (s * 0.75, -0.9, 0.7), (0, s * -0.25, 0), 0), C("steel", 0.07, 0.8, (s * 0.75, 0.3, 0.7), (0, s * -0.25, 0), 0), C("dark", 0.24, 1.0, (s * 1.1, -0.35, 1.25), Y, 0.06), B("red2", (0.5, 0.6, 0.14), (s * 0.95, -0.3, 1.5), 0.04)]
join("heli", p)
join("rotor", [B("dark", (6.0, 0.32, 0.07), (0, 0, 0), 0.03), B("dark", (0.32, 6.0, 0.07), (0, 0, 0), 0.03), C("steel", 0.28, 0.2, (0, 0, 0.02), b=0.05)])
join("tail-rotor", [B("dark", (0.06, 1.5, 0.16), (0, 0, 0), 0.02)])

# ---- the command base, its crystal, whole and broken
p = [B("olive2", (11.6, 5.2, 1.0), (0, 0, 0.5), 0.25), B("olive", (10.9, 4.5, 1.0), (0, 0.1, 1.25), 0.3)]
for s in (-1, 1):
    p += [B("olive", (3.3, 3.5, 1.7), (s * 3.75, 0.2, 2.3), 0.3), B("olive2", (2.8, 3.0, 0.3), (s * 3.75, 0.2, 3.2), 0.12), B("accent", (3.36, 0.24, 0.3), (s * 3.75, -1.5, 2.8), 0.06), B("visor", (2.1, 0.2, 0.55), (s * 3.75, -1.55, 2.15), 0.08)]
    for k in range(4): p.append(S("tan" if k % 2 else "tan2", 0.52, (s * (2.4 + k * 1.02), -2.55, 0.42), (1.05, 0.7, 0.66), 18))
    p.append(C("olive2", 0.62, 0.3, (s * 2.1, 1.85, 2.0), b=0.06))
p += [C("steel", 2.15, 0.5, (0, 0.05, 1.95), b=0.12, n=48), C("accent", 1.95, 0.2, (0, 0.05, 2.25), b=0.05, n=48), C("dark", 1.6, 0.16, (0, 0.05, 2.33), b=0.03, n=48)]
for k in range(4): a = math.pi / 4 + k * math.pi / 2; p.append(B("steel", (0.36, 0.36, 1.5), (math.cos(a) * 1.75, 0.05 + math.sin(a) * 1.75, 2.75), 0.09, (math.sin(a) * 0.25, -math.cos(a) * 0.25, 0)))
dish = [S("steel", 1.05, (-3.9, 0.5, 4.3), (1, 1, 0.42), 32), C("dark", 0.13, 1.1, (-3.9, 0.5, 3.7)), S("accent", 0.2, (-3.9, 0.5, 4.75), seg=14)]
for x, h in ((3.2, 2.6), (4.2, 1.9)): p += [C("steel", 0.08, h, (x, 0.9, 3.3 + h / 2)), S("heart", 0.17, (x, 0.9, 3.35 + h), seg=14)]
join("base", p + tilt(dish[:1] + dish[2:], (-3.9, 0.5, 4.1), 0.5) + dish[1:2])


def gem(name, mat, h=4.0, r=1.15):
    V = [(0, 0, 0)] + [(math.cos(k / 6 * math.tau) * r, math.sin(k / 6 * math.tau) * r, h * 0.36) for k in range(6)] + [(math.cos(k / 6 * math.tau) * r * 0.92, math.sin(k / 6 * math.tau) * r * 0.92, h * 0.55) for k in range(6)] + [(0, 0, h)]
    F = [(0, 1 + (k + 1) % 6, 1 + k) for k in range(6)] + [(1 + k, 1 + (k + 1) % 6, 7 + (k + 1) % 6, 7 + k) for k in range(6)] + [(7 + k, 7 + (k + 1) % 6, 13) for k in range(6)]
    o = link(name, V, F, M[mat]); bevel(o, 0.04, 2); return o


join("crystal", [gem("g", "crystal")])
sh = []
for x, y, z, rx, ry, h, r in ((-0.45, 0, 0, 0.1, -0.42, 2.7, 0.75), (0.6, 0.1, 0, -0.1, 0.55, 2.2, 0.62), (0.05, -0.6, 0, 0.75, 0.1, 1.5, 0.5), (-1.5, -1.1, 0, 1.3, -0.5, 1.1, 0.34), (1.6, -1.0, 0, 1.2, 0.8, 0.9, 0.3)):
    o = gem("s", "crystal", h, r); o.location = (x, y, z); o.rotation_euler = (rx, ry, 0.4); sh.append(o)
join("shards", sh)
c = bpy.data.curves.new("h", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude, c.bevel_depth, c.bevel_resolution = 0.1, 0.07, 3
s = c.splines.new("POLY"); pts = [(16 * math.sin(t) ** 3 / 17, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in [k / 40 * math.tau for k in range(40)]]
s.points.add(39); s.use_cyclic_u = True
for q, (x, y) in zip(s.points, pts): q.co = (x * 0.62, y * 0.62, 0, 1)
o = bpy.data.objects.new("heart", c); bpy.context.collection.objects.link(o); c.materials.append(M["heart"]); active(o); bpy.ops.object.convert(target="MESH"); o = bpy.context.object; o.rotation_euler = (math.radians(38), 0, 0); join("heart", [o])

# ---- the valley
p = [B("wood" if k % 2 else "wood2", (6.6, 0.86, 0.34), (0, -4.6 + k * 0.92, 0.55), 0.09) for k in range(11)]
for s in (-1, 1): p += [B("wood2", (0.5, 10.4, 0.5), (s * 3.15, 0, 0.9), 0.1)] + [C("wood", 0.36, 1.7, (s * 3.15, y, 0.9), b=0.08, n=18) for y in (-4.9, -1.65, 1.65, 4.9)]
join("bridge", p)
join("tree", [C("wood2", 0.34, 1.0, (0, 0, 0.5)), C("leaf", 1.7, 2.1, (0, 0, 1.75), b=0.2, n=24, r2=0.75), C("leaf", 1.35, 1.8, (0, 0, 2.9), b=0.2, n=24, r2=0.5), C("leaf2", 0.95, 1.7, (0, 0, 4.0), b=0.15, n=24, r2=0.05)])

if "--glb" in sys.argv or len(sys.argv) < 2:
    bpy.ops.object.select_all(action="DESELECT")
    for o in out: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ART, "outpost.glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("glb", os.path.getsize(os.path.join(ART, "outpost.glb")) // 1024, "KB")

# ---- portraits
SETS = {"infantry": ["infantry"], "carrier": ["carrier"], "car": ["car"], "bike": ["bike"], "heli": ["heli", "rotor"], "bolt": ["bolt-base", "bolt-gun"], "frost": ["frost-base", "frost-gun"], "mortar": ["mortar-base", "mortar-gun"]}
HUE = {"bolt": "#FFB400", "frost": "#2CC6FF", "mortar": "#FF6A08"}
if "--faces" in sys.argv or len(sys.argv) < 2:
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = 40; s.cycles.use_denoising = True; s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = 240; s.view_settings.view_transform = "Khronos PBR Neutral"; s.render.image_settings.color_mode = "RGBA"
    world((0.75, 0.85, 1), 0.7); area((-6, -8, 12), (0, 0, 1), 1700, 5); area((7, -3, 5), (0, 0, 1), 400, 5, (0.8, 0.9, 1))
    for o in out: o.hide_render = True
    for n, names in SETS.items():
        obs = [o for o in out if o.name in names]
        for o in obs: o.hide_render = False
        for o in obs:
            if o.name == "rotor": o.location = (0, -0.2, 3.1); o.rotation_euler = (0, 0, 0.6)
        if n in HUE:
            b = M["accent"].node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*lin(HUE[n]), 1)
            for o in obs: o.rotation_euler = (0, 0, -0.75)
        else:
            for o in obs: o.rotation_euler = (0, 0, (0.6 if o.name == "rotor" else 0) - 0.55)
        cam((0, -9, 10), (0, 0, 1.6 if n != "heli" else 1.7), ortho=6.4 if n in HUE else 5.6 if n in ("car", "heli") else 5.2)
        bpy.context.view_layer.update()
        im = render("op-" + n); im = im.crop(im.getbbox()); im.thumbnail((132, 132), Image.LANCZOS); im.save(os.path.join(ART, f"op-{n}.webp"), "WEBP", quality=92)
        for o in obs: o.hide_render = True
