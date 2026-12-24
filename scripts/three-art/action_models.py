"""
The Action games' models (December 2026 looks build; display only, never read by a sim): Iron Wall's tanks and gun, Orbit's
craft, Vertigo's ball, gate and stones.

    python scripts/three-art/action_models.py <mockup source> <game> [--check]

<mockup source> is the signed mockup's own folder, checked out outside the repo with its art/*.py run once
(docs/design/mockups-dec-2026/claude/action/source on claude/action-mockups-a-dec22, 810bc8e0). Its models are full size; here
each is cut down for a phone, its paint made smaller, and packed by common.py. No outside data: every shape and texture is the
mockup's own. Writes public/3d/<game>/<file>.glb and src/lib/three/games/<file>.data.ts.
"""
import hashlib
import io
import json
import math
import sys
import tempfile
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE)]
import common as C  # noqa: E402  (first: it brings bpy)
import bmesh  # noqa: E402
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

SRC = Path(sys.argv[1]).resolve()
GAME = sys.argv[2]
VERBOSE = "--verbose" in sys.argv
OUT = C.ROOT if "--out" not in sys.argv else Path(sys.argv[sys.argv.index("--out") + 1])
TMP = Path(tempfile.mkdtemp(prefix="action-models-"))


def gun_only(v):
    """The part of Iron Wall's gun that swings (shoot.mjs's show=gun), told apart in the gun's own metres. v: Blender's."""
    a, b, gs = math.radians(-17), math.radians(7), 0.9
    x, y, z = v[0] - 0.02, v[1] - 1.62, v[2] - 7.2
    x, y = x * math.cos(b) + y * math.sin(b), -x * math.sin(b) + y * math.cos(b)
    y, z = y * math.cos(a) + z * math.sin(a), -y * math.sin(a) + z * math.cos(a)
    x, y, z = x / gs, y / gs, z / gs
    return (y < 0.10 and abs(x) < 0.27 and z > -0.27) or (abs(x) < 0.242 and not (x < -0.18 and z > 0.09))


# prop: (file under assets/, node's first letters, triangles kept (paint, bare steel), texture and its size, which faces stay)
def below(h):
    return lambda v, h=h: v[2] < h


JOBS = {
    "bastion": ("bastionValley3d", "bastion/bastion", 80, [
        ("scout_hull", "bastion/c-scout", "hull", (2300, 1900), 512, None),
        ("scout_turret", "bastion/c-scout", "turret", (800, 100), 512, below(0.62)),
        ("medium_hull", "bastion/t-medium", "hull", (2600, 1900), 512, None),
        ("medium_turret", "bastion/t-medium", "turret", (1500, 100), 512, below(1.35)),
        ("heavy_hull", "bastion/c-heavy", "hull", (3200, 1900), 512, None),
        ("heavy_turret", "bastion/c-heavy", "turret", (1700, 100), 512, below(1.35)),
        ("gun", "bastion/gun", "gun", (5600, 0), 768, gun_only),
    ]),
    "orbit": ("orbitSun3d", "orbit/craft", 80, [("craft", "orbit/craft", 3600)]),
    "vertigo": ("vertigoStone3d", "vertigo/stone", 78, [
        *((f"isle{i}", f"vertigo/isle{i}", "isle", (1500, 0), 384, None) for i in range(4)),
        ("gate", "vertigo/gate", "gate", (3600, 0), 512, None),
        ("grille", "vertigo/grille", "grille", (1500, 0), 256, None),
        ("slab", "vertigo/slab", "slab", (260, 0), 192, None),
        ("weak0", "vertigo/weak0", "weak0", (300, 0), 192, None),
        ("weak1", "vertigo/weak1", "weak1", (300, 0), 192, None),
        ("plat", "vertigo/plat", "plat", (620, 0), 192, None),
        ("kerb", "vertigo/kerb", "kerb", (180, 0), 192, None),
        ("ball", "vertigo/ball", 5200),
        ("pine", "vertigo/pine0", "bastion/needle", 2),
        ("oak", "vertigo/oak0", "bastion/leaf", 2),
        ("bush", "vertigo/bush0", "bastion/leaf", 1),
        ("tuft", "vertigo/tuft0", "bastion/grass", 1),
        ("paving", "vertigo/paving", (512, 1024)),
    ]),
}


def picture(name, im, m, socket, colour=True):
    """A picture on a material, from memory."""
    p = TMP / f"{name}.png"
    im.save(p)
    t = m.node_tree.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(str(p))
    bsdf = m.node_tree.nodes["Principled BSDF"]
    if not colour:
        t.image.colorspace_settings.name = "Non-Color"
        n = m.node_tree.nodes.new("ShaderNodeNormalMap")
        m.node_tree.links.new(t.outputs["Color"], n.inputs["Color"])
        m.node_tree.links.new(n.outputs["Normal"], bsdf.inputs["Normal"])
        return
    m.node_tree.links.new(t.outputs["Color"], bsdf.inputs[socket])
    if im.mode == "RGBA":
        m.node_tree.links.new(t.outputs["Alpha"], bsdf.inputs["Alpha"])


def solid(name, verts, faces, mats):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        me.materials.append(m)
    return o


def cards(name, file, leaf, nth):
    """What grows (the mockup's crossed cards: place, normal, picture place, eight numbers a corner): every nth, made that much wider."""
    b = np.fromfile(SRC / "assets" / f"{file}.bin", dtype="<f4").reshape(-1, 4, 8)[::nth].copy()
    mid = b[:, :, :3].mean(1, keepdims=True)
    b[:, :, :3] = mid + (b[:, :, :3] - mid) * (1.3 if nth > 1 else 1)
    v = b.reshape(-1, 8)
    key = "card-" + leaf.split("/")[-1]
    m = bpy.data.materials.get(key)
    if not m:
        m = bpy.data.materials.new(key)
        m.use_nodes = True
        im = Image.open(SRC / "assets" / f"{leaf}.webp").convert("RGBA")
        picture(key, im.resize((im.width * 192 // im.height, 192), Image.LANCZOS), m, "Base Color")
    o = solid(name, [tuple(map(float, q[:3])) for q in v], [(i, i + 1, i + 2, i + 3) for i in range(0, len(v), 4)], [m])
    uv = o.data.uv_layers.new(name="UVMap")
    for k, q in enumerate(o.data.loops):
        uv.data[k].uv = (float(v[q.vertex_index][6]), float(v[q.vertex_index][7]))
    o.data.normals_split_custom_set_from_vertices([tuple(map(float, q[3:6])) for q in v])
    print(name, len(b) * 2)
    return o


def paving(name, file, size):
    """The road's stone: one square that carries its two pictures, colour and relief."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    for tail, colour in (("c", True), ("n", False)):
        picture(f"{name}-{tail}", Image.open(SRC / "assets" / f"{file}-{tail}.webp").convert("RGB").resize(size if colour else (size[0] * 3 // 4, size[1] * 3 // 4), Image.LANCZOS), m, "Base Color", colour)
    o = solid(name, [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [(0, 1, 2, 3)], [m])
    uv = o.data.uv_layers.new(name="UVMap")
    for k, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[k].uv = q
    return o


def whole(name, file, tris):
    """A model of plain metals, no picture on it (Orbit's craft): its pieces joined, each metal kept, and the smooth skins cut
    down harder than the small hard parts that make it read as a machine."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(SRC / "assets" / f"{file}.glb"))
    got = [o for o in bpy.data.objects if o not in before]
    # The rows of vents along its back are far under a pixel at play size: they only flicker.
    vent = lambda o: o.name == "box" or (o.name.startswith("box.") and int(o.name[4:]) < 28)  # noqa: E731
    mine = [o for o in got if o.type == "MESH" and not vent(o)]
    rest = [o.name for o in got if o.type != "MESH" or vent(o)]
    count = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)  # noqa: E731
    have = sum(map(count, mine))
    small = sum(count(o) for o in mine if count(o) <= 200)
    share = max(0.02, (tris - small) / (have - small))
    for o in mine:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        world = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = world
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        if count(o) > 200:
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            bm.to_mesh(o.data)
            bm.free()
            d = o.modifiers.new("d", "DECIMATE")
            d.ratio = share
            d.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier="d")
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(36))
    for o in mine:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mine[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    for n in rest:
        bpy.data.objects.remove(bpy.data.objects[n])
    o.name = o.data.name = name
    print(name, have, "->", count(o), len(o.data.vertices))
    return o


def display(v):
    v = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.clip(v, 0, 1) ** (1 / 2.4) - 0.055)
    return Image.fromarray((v * 255 + 0.5).astype("uint8")).convert("RGB")


def gun_coated(a):
    """The gun's own coat (iron.js gunModel), worked out at full size: its paint never changes, so this is its colour."""
    a = a / 255.0
    o = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    w = np.array([0.3, 0.59, 0.11])
    lum = (o @ w)[..., None]
    k = np.clip((lum - 0.012) / 0.028, 0, 1)
    k = k * k * (3 - 2 * k)
    green = np.array([0.0595, 0.0742, 0.0395])  # #454d38
    c = (np.array([0.022, 0.023, 0.028]) + o * 0.35) * (1 - k) + green * (0.55 + 0.45 * np.clip(lum * 5, 0.3, 1.7)) * k
    q = np.clip((o.max(-1, keepdims=True) - o.min(-1, keepdims=True) - 0.1) / 0.1, 0, 1)
    q = q * q * (3 - 2 * q)
    c = c * (1 - q) + o * 1.25 * q
    return display((c @ w)[..., None] * 0.38 + c * 0.62)


def coated(a):
    """The mockup's coat (iron-parts.js), worked out at full size: grey is how much paint, black is bare steel. Shrunk first,
    a track's dark gaps would average up into paint. As display values; the view multiplies them back by 1.7."""
    a = a / 255.0
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    lum = lin @ np.array([0.3, 0.59, 0.11])
    k = np.clip((lum - 0.03) / 0.045, 0, 1)
    v = k * k * (3 - 2 * k) * (0.72 + 0.28 * np.clip(lum * 5, 0.3, 1.7)) / 1.7
    return display(v)


def paint(file, size, coat):
    """The mockup's colour sheet, smaller, as a material."""
    name = "coat-" + file.split("/")[-1]
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    im = Image.open(SRC / "assets" / f"{file}-c.webp").convert("RGB")
    if coat:
        im = coat(np.asarray(im))
    im = im.resize((size, size), Image.LANCZOS)
    p = TMP / f"{name}.png"
    im.save(p)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(str(p))
    m.node_tree.links.new(t.outputs["Color"], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def bare_steel(o, bm, file):
    """Tracks, wheels and rails: the loose pieces the coat leaves bare. They carry their own plain material, so cutting their
    small links down can never drag paint on to them."""
    lum = (np.asarray(Image.open(SRC / "assets" / f"{file}-c.webp").convert("RGB")) / 255.0) ** 2.2 @ np.array([0.3, 0.59, 0.11])
    n, uv, slot = lum.shape[0], bm.loops.layers.uv.active, len(o.material_slots)
    o.data.materials.append(plain("steel"))
    done = set()
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        if f.index in done:
            continue
        piece, todo = [], [f]
        done.add(f.index)
        while todo:
            q = todo.pop()
            piece.append(q)
            for e in q.edges:
                for k in e.link_faces:
                    if k.index not in done:
                        done.add(k.index)
                        todo.append(k)
        area = paint = 0.0
        for q in piece:
            u = sum(c[uv].uv[0] for c in q.loops) / len(q.loops)
            v = sum(c[uv].uv[1] for c in q.loops) / len(q.loops)
            a = q.calc_area()
            area += a
            paint += a * (lum[int((1 - v) * n) % n, int(u * n) % n] > 0.05)
        if paint < 0.3 * area and o.material_slots[piece[0].material_index].material.name.split(".")[0] not in ("lamp", "lens"):
            for q in piece:
                q.material_index = slot


def cross(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def belts(k):
    """Each track's hundreds of small links as one ridged belt round the same outline: cut down one by one they vanish."""
    bm = bmesh.new()
    bm.from_mesh(k.data)
    done, sides = set(), {-1: [], 1: []}
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        if f.index in done:
            continue
        piece, todo = [], [f]
        done.add(f.index)
        while todo:
            q = todo.pop()
            piece.append(q)
            for e in q.edges:
                for n in e.link_faces:
                    if n.index not in done:
                        done.add(n.index)
                        todo.append(n)
        vs = {v for q in piece for v in q.verts}
        co = np.array([v.co for v in vs])
        size = co.max(0) - co.min(0)
        if max(size[1], size[2]) < 0.36:
            sides[-1 if co[:, 0].mean() < 0 else 1].append((piece, co))
    for small in sides.values():
        # The links are the many alike; what else is small (bolts, hooks) is not track.
        kind = Counter((len(p), round(float(np.ptp(c[:, 0])), 2)) for p, c in small)
        if VERBOSE:
            print("  small pieces", kind.most_common(4))
        wide = max((k for k, n in kind.items() if n >= 30), key=lambda k: k[1], default=None)
        links = [(p, c) for p, c in small if wide and abs(np.ptp(c[:, 0]) - wide[1]) < 0.02 and len(p) == wide[0]]
        if len(links) < 40:
            continue
        co = np.concatenate([c for _, c in links])
        x0, x1 = np.percentile(co[:, 0], [3, 97])
        pts = sorted({(round(float(y), 3), round(float(z), 3)) for y, z in co[:, 1:]})
        hull = []
        for seq in (pts, pts[::-1]):
            part = []
            for q in seq:
                while len(part) > 1 and cross(part[-2], part[-1], q) <= 0:
                    part.pop()
                part.append(q)
            hull += part[:-1]
        ring = np.array([*hull, hull[0]])
        far = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(ring, axis=0).T))])
        n = 56
        at = np.array([[np.interp(u, far, ring[:, c]) for c in (0, 1)] for u in np.arange(n) / n * far[-1]])
        d = np.roll(at, -1, 0) - np.roll(at, 1, 0)
        out = np.stack([d[:, 1], -d[:, 0]], 1) / np.maximum(1e-6, np.hypot(*d.T))[:, None]
        outer, inner = at - out * np.where(np.arange(n) % 2, 0.055, 0)[:, None], at - out * 0.13
        rows = [[bm.verts.new((x, *p)) for p in loop] for x, loop in ((x0, inner), (x0, outer), (x1, outer), (x1, inner))]
        for a in range(4):
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((rows[a][i], rows[a][j], rows[(a + 1) % 4][j], rows[(a + 1) % 4][i]))
        bmesh.ops.delete(bm, geom=[q for piece, _ in small for q in piece if len(piece) < 60], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(k.data)
    bm.free()


def plain(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    return m


def prop(name, file, node, tris, size, keep):
    before = set(bpy.data.objects)
    mats = set(bpy.data.materials)
    bpy.ops.import_scene.gltf(filepath=str(SRC / "assets" / f"{file}.glb"))
    got = [o for o in bpy.data.objects if o not in before]
    mine = [o for o in got if o.type == "MESH" and o.name.startswith(node)]
    assert mine, (name, [o.name for o in got])
    for o in got:
        o.select_set(o in mine)
    bpy.context.view_layer.objects.active = mine[0]
    if len(mine) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    if keep is not gun_only:
        o.matrix_world.identity()  # a turret turns on its own ring; the view stands it on the hull
    else:
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if keep:
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not all(keep(v.co) for v in f.verts)], context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    if GAME == "bastion" and keep is not gun_only:
        bare_steel(o, bm, file)
    bm.to_mesh(o.data)
    bm.free()
    o.data.validate()
    for i, s in enumerate(o.material_slots):
        n = s.material.name
        s.material = plain("lamp") if "lamp" in n else plain("lens") if "lens" in n else plain("steel") if n == "steel" else paint(file, size, None if GAME != "bastion" else gun_coated if keep is gun_only else coated)
    # Lamps, glass and bare steel stand aside: the paint keeps its own share of the triangles, so its big plates stay whole.
    aside = []
    for i, m in enumerate(o.material_slots):
        n = m.material.name
        if n in ("lamp", "lens", "steel") and any(p.material_index == i for p in o.data.polygons):
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="DESELECT")
            o.active_material_index = i
            bpy.ops.object.material_slot_select()
            others = set(bpy.data.objects)
            bpy.ops.mesh.separate(type="SELECTED")
            bpy.ops.object.mode_set(mode="OBJECT")
            got_one = next(iter(set(bpy.data.objects) - others))
            if n == "steel" and tris[1] > 500:
                belts(got_one)
            aside.append((got_one, tris[1] if n == "steel" else 60))
    have, made = 0, 0
    for k, budget in [(o, tris[0]), *aside]:
        n = sum(len(p.vertices) - 2 for p in k.data.polygons)
        bpy.context.view_layer.objects.active = k
        if budget and n > budget:
            d = k.modifiers.new("d", "DECIMATE")
            d.ratio = budget / n
            d.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier="d")
        have, made = have + n, made + len(k.data.polygons)
        for q in bpy.context.selected_objects:
            q.select_set(False)
        k.select_set(True)
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
        if k is not o:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(24))
        else:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    bpy.ops.object.select_all(action="DESELECT")
    for k in [o, *(a for a, _ in aside)]:
        k.select_set(True)
    bpy.context.view_layer.objects.active = o
    if aside:
        bpy.ops.object.join()
    bpy.ops.object.material_slot_remove_unused()
    for k in list(got):
        if k is not o and k.name in bpy.data.objects:
            bpy.data.objects.remove(k)
    for m in set(bpy.data.materials) - mats:
        if m.users == 0:
            bpy.data.materials.remove(m)
    if GAME == "vertigo":
        o.data.validate()
    o.name = name
    o.data.name = name
    print(name, have, "->", len(o.data.polygons), len(o.data.vertices))
    return o


ts_name, glb_path, quality, jobs = JOBS[GAME]
C.fresh_scene()
make = lambda j: prop if len(j) == 6 else cards if len(j) == 4 else paving if isinstance(j[2], tuple) else whole  # noqa: E731
objs = [make(j)(*j) for j in jobs]
for o in bpy.data.objects:
    o.select_set(o in objs)
raw = TMP / "raw.glb"
bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", use_selection=True, export_image_format="WEBP", export_image_quality=quality,
                          export_yup=True, export_apply=True, export_animations=False, export_tangents=False)
glb = C.quantize_glb(raw.read_bytes())
KEY = ts_name.replace("3d", "_3D").upper()
ts = (f"/** {GAME}'s models, cut down from the signed mockup's (scripts/three-art/action_models.py; display only, never read by a sim). */\n"
      f'export const {KEY}_URL = "/3d/{glb_path}.glb?v={hashlib.sha256(glb).hexdigest()[:10]}";\n'
      f"/** The .glb's size in bytes. */\nexport const {KEY}_BYTES = {len(glb)};\n"
      "/** Each prop's bounds in its own frame (y up), read from the exported file. */\n"
      f"export const {KEY}_BOUNDS: Readonly<Record<string, {{ min: readonly number[]; max: readonly number[] }}>> = {json.dumps(C.glb_bounds(glb), sort_keys=True)};\n")
out = {OUT / "public/3d" / f"{glb_path}.glb": glb, OUT / "src/lib/three/games" / f"{ts_name}.data.ts": ts.encode()}
if "--check" in sys.argv:
    bad = [str(p) for p, b in out.items() if not p.exists() or p.read_bytes() != b]
    print(f"FAIL: stale {bad}" if bad else f"PASS: {GAME}'s models rebuild byte for byte")
    sys.exit(1 if bad else 0)
for p, b in out.items():
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b)
print(f"{glb_path}.glb {len(glb)} bytes")
