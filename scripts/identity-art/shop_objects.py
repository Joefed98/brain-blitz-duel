"""
The shop art build's other pieces (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): the four celebrations'
stages, Captain's Calls' plates, the Neon Bolt pin, Circuit Trace's board and the Twin currents card back.

    <bpy venv>/bin/python scripts/identity-art/shop_objects.py [piece …] [--samples=N] [--scale=0.5] [--out=dir] [--check]

A master keeps its key when a piece is redone; what the app loads takes a new name (PUBLISHED_AS): phones keep files. Moving light is cut into layers
(<piece>.<layer>.webp, black where there is none, added by the app). Masters: docs/art/blender/shop-dec24/, the
celebrations beside the others in docs/art/blender/celebrations/.
"""
import io
import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import celebrations as C  # noqa: E402
import shop_kit as K  # noqa: E402
import shop_shine as shine  # noqa: E402
import studio  # noqa: E402
from shop_kit import ball, box, bsdf, bump, cyl, grid_mesh, hexc, link, meshw, mth, noise, off, pos_sep, prism, spot, wire  # noqa: E402

MASTERS = ROOT / "docs/art/blender/shop-dec24"
CELEBRATIONS = ROOT / "docs/art/blender/celebrations"  # beside the other three, for render_all.py


def master(key):
    return CELEBRATIONS / f"{key[5:]}.webp" if key.startswith("cel5.") else MASTERS / f"{key}.webp"


PUBLISHED = ROOT / "public/cosmetics/redrawn"
SAMPLES = 24
MORE = {"cel5.spotlight": 32, "card-back.twin-currents": 32}  # what their masters were made with

# The shine pass (25 Dec 2026) redid every piece: version 7 of each.
PUBLISHED_AS = (("cel5.", "cel7."), ("emote6.", "emote7."), ("acc5.", "acc7."), ("tile5.", "tile7."), ("card-back.twin", "card-back7.twin"))


def published_name(key):
    a, b = next(p for p in PUBLISHED_AS if key.startswith(p[0]))
    return b + key[len(a):]


def samples_of(name):
    return MORE.get(name, SAMPLES)


def lamp(name, colour, k, glow=0.0):
    """A light of one colour: its glass is that colour too, so the stage's own lamps never wash it white."""
    c = hexc(colour)
    dark = "#" + "".join(f"{int((v * 0.10) ** (1 / 2.2) * 255):02X}" for v in c[:3])
    return bsdf(name, dark, rough=0.4, spec=0.2, emit=colour, emit_k=k)[0]


def point(*a, **k):
    """A light that is felt, not seen: no round white ghost of it in the wet floor."""
    ob = K.point(*a, **k)
    ob.visible_glossy = ob.visible_camera = False
    return ob


# ================================================================================================= the stages


def _stage(key=0.9, rim=1.1, fill=0.6):
    """The celebrations' own stage (celebrations.py): the drum, the Captain, the avatar's mount, the camera."""
    C.drum()
    C.the_captain()
    C.stage_rig(key=key, rim=rim, fill=fill)
    C.camera()
    C.avatar_mount()


def _beam(a, b, r0, r1, colour, k, name="beam"):
    """A shaft of light with soft sides: a cone that only shines, brightest at the lamp."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    em, tr, add = (nt.nodes.new(n) for n in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader"))
    em.inputs["Color"].default_value = hexc(colour)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    along = mth(nt, "SUBTRACT", 1.0, mth(nt, "DIVIDE", mth(nt, "ADD", sep.outputs[2], L / 2), L))
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = 0.5
    soft = mth(nt, "POWER", mth(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 2.4)
    dust = mth(nt, "ADD", 0.65, mth(nt, "MULTIPLY", noise(nt, tc.outputs["Object"], 1.3, 5.0), 0.7))
    nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", soft, dust), mth(nt, "MULTIPLY", mth(nt, "POWER", mth(nt, "MAXIMUM", along, 0.0), 1.1), k)), em.inputs["Strength"])
    nt.links.new(em.outputs[0], add.inputs[0])
    nt.links.new(tr.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r0, radius2=r1, depth=L, end_fill_type="NOTHING")
    ob = bpy.context.object
    ob.data.shade_smooth()
    ob.data.materials.append(m)
    ob.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    ob.location = (a + b) / 2
    ob.visible_shadow = False
    return ob


def spotlight(layer=None):
    """Spotlight: four lamps on a truss, crossing on the winner: warm gold from the ends, white from the middle, and
    ribbons of gold foil turning in the light. Layers: "a" (the gold pair) and "b" (the white pair)."""
    studio.world(0.05)
    C.floor(studio.enamel("#06060E", 0.06, "stage"))
    _stage(key=0.5, rim=1.2, fill=0.2)
    blk, _, _ = bsdf("can", "#1A1C28", 0.8, 0.3, coat=0.5)
    steel, _, _ = bsdf("truss", "#50566E", 1.0, 0.3)
    for z in (2.50, 2.72):
        wire([(-6, 1.2, z), (6, 1.2, z)], 0.035, steel)
    for i in range(41):
        x = -6 + i * 0.3
        wire([(x, 1.2, 2.50 + 0.22 * (i % 2)), (x + 0.3, 1.2, 2.50 + 0.22 * ((i + 1) % 2))], 0.016, steel, res=1)
    for x, c, which, aim in ((-2.45, "#FFA81C", "a", (0.55, 0, 0.9)), (-0.98, "#DCE6FF", "b", (0.32, 0, 0.9)), (0.98, "#DCE6FF", "b", (-0.32, 0, 0.9)), (2.45, "#FFA81C", "a", (-0.55, 0, 0.9))):
        o = Vector((x, 1.1, 2.24))
        d = (Vector(aim) - o).normalized()
        q = d.to_track_quat("Z", "Y").to_euler()
        cyl(o - d * 0.16, 0.19, 0.42, blk, q, 48, 0.02)
        cyl(o + d * 0.06, 0.215, 0.08, steel, q, 48, 0.01)
        wire([o + Vector((-0.21, 0, 0)), o + Vector((-0.21, 0, 0.26)), o + Vector((0.21, 0, 0.26)), o + Vector((0.21, 0, 0))], 0.02, steel)
        on = layer == which
        cyl(o + d * 0.095, 0.175, 0.02, lamp("lens" + c, "#FFC050" if which == "a" else "#F4F6FF", 9.0, 1.2) if on else off("lens" + c, c), q, 48)
        if on:
            _beam(o + d * 0.12, o + d * 5.0, 0.17, 0.70, "#FF9408" if which == "a" else c, 0.42 if which == "a" else 0.26)
            _beam(o + d * 0.12, o + d * 4.0, 0.10, 0.24, "#FFD070" if which == "a" else "#FFFFFF", 0.55)
            spot(o + d * 0.2, aim, 620 if which == "a" else 380, c, 26, 0.5)
    # Two lamps on the floor at each side throwing gold straight back up, and rings of gold let into the stage.
    for s in (-1, 1):
        for x, aim, k in ((2.75, (1.9, 0.6, 3.2), 0.55), (3.25, (3.4, 0.6, 3.2), 0.40)):
            o = Vector((s * x, 0.6, 0.12))
            d = (Vector((s * aim[0], aim[1], aim[2])) - o).normalized()
            q = d.to_track_quat("Z", "Y").to_euler()
            cyl(o, 0.15, 0.24, blk, q, 40, 0.02)
            cyl(o + d * 0.125, 0.125, 0.02, lamp("up", "#FFB020", 6.0) if layer == "a" else off("up", "#FFB020"), q, 40)
            if layer == "a":
                _beam(o + d * 0.14, o + d * 3.4, 0.12, 0.50, "#FF9A10", k)
    for r_, w_, k in ((1.35, 0.026, 2.2), (1.75, 0.012, 1.4), (2.35, 0.030, 1.8), (3.1, 0.014, 1.0)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r_, minor_radius=w_, location=(0, 0, 0.01), major_segments=200)
        bpy.ops.object.shade_smooth()
        bpy.context.object.data.materials.append(lamp(f"inlay{r_}", "#FF9A14", k) if layer == "a" else bsdf("inlay", "#A86A14", 1.0, 0.25)[0])
    rng = np.random.default_rng(99)
    foil, _, _ = bsdf("foil", "#FFB42C", 1.0, 0.12, emit="#FF9A10", emit_k=0.30 if layer else 0.45)
    for i in range(150):
        x, z = rng.uniform(-3.2, 3.2), rng.uniform(0.5, 3.0)
        if abs(x) < 0.75 and z < 2.1 or (-2.5 < x < -1.0 and z < 1.9):
            continue
        y = rng.uniform(-1.6, 1.0)
        n, L, w = 16, rng.uniform(0.12, 0.40), rng.uniform(0.024, 0.050)
        a0, tw = rng.uniform(0, 6), rng.uniform(2.5, 6.5)
        R = Matrix.Rotation(rng.uniform(0, 6), 3, "Z") @ Matrix.Rotation(rng.uniform(-1, 1), 3, "X")
        X, Y, Z = (np.zeros((n, 2)) for _ in range(3))
        for j, t in enumerate(np.linspace(-0.5, 0.5, n)):
            c = Vector((t * L, 0.05 * math.sin(t * 7), 0.05 * math.cos(t * 6)))
            side = Vector((0, math.cos(a0 + tw * t), math.sin(a0 + tw * t))) * w
            for k, s in enumerate((-1, 1)):
                X[j, k], Y[j, k], Z[j, k] = R @ (c + side * s) + Vector((x, y, z))
        grid_mesh("foil", X, Y, Z, foil)


def fireworks(layer=None):
    """Fireworks: a red, a gold and a turquoise shell over the city across the water, each a sphere of falling threads
    with a bright bead at every end, the river giving them back. Layers: "a", "b", "c", one shell each."""
    studio.world(0.07)
    water, nt, p = bsdf("river", "#03040E", rough=0.10, coat=1.0, spec=0.9)
    comb = nt.nodes.new("ShaderNodeMapping")
    comb.inputs["Scale"].default_value = (1.0, 5.0, 1.0)
    nt.links.new(pos_sep(nt)[0], comb.inputs[0])
    bump(nt, p, noise(nt, comb.outputs[0], 1.4, 4.0), 0.10, 0.1)
    C.floor(water, 80)
    _stage()
    rng = np.random.default_rng(100)
    dark, _, _ = bsdf("town", "#0A0C1C", 0.4, 0.4)
    win = {c: bsdf("w" + c, c, emit=c, emit_k=1.6)[0] for c in ("#FFC46A", "#FFE6B8", "#6AB8FF")}
    lights = {c: [] for c in win}
    x = -9.0
    while x < 9.0:
        w = rng.uniform(0.22, 0.55)
        h = 0.35 + 1.05 * rng.random() ** 1.6 + 0.35 * math.exp(-((x - 1.0) / 2.5) ** 2)
        box((x + w / 2, 10.0, h / 2), (w * 0.94, 0.5, h), dark)
        for _ in range(int(h * w * 34)):
            lights[rng.choice(list(win))].append((x + w * rng.uniform(0.14, 0.86), rng.uniform(0.08, h - 0.06)))
        if rng.random() < 0.18:
            wire([(x + w / 2, 10, h), (x + w / 2, 10, h + 0.4)], 0.012, dark)
        x += w
    for c, at_ in lights.items():  # every lit window of one colour is one mesh
        q = [(px + dx * 0.014, 9.73, pz + dz * 0.018) for px, pz in at_ for dx, dz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        meshw("windows", q, [tuple(range(i, i + 4)) for i in range(0, len(q), 4)], win[c])
    # The sky over the town still holds the smoke of the last ones, lit from below.
    K.halo_wall(11.4, (-4.0, 0.9), 2.0, "#C01040", 0.22, flat=0.42)
    K.halo_wall(11.5, (0.4, 0.9), 2.4, "#E04808", 0.26, flat=0.42)
    K.halo_wall(11.6, (4.4, 0.9), 2.0, "#0868A0", 0.26, flat=0.42)
    from shop_scenes import swarm

    shells = {"a": ((-3.05, 7.2, 2.55), 1.55, ("#FF1830", "#FF6A50")), "b": ((0.15, 8.4, 3.05), 1.95, ("#FF6E04", "#FFB040")), "c": ((3.3, 7.2, 2.35), 1.45, ("#00C8D8", "#80FFF0"))}
    if layer:
        c0, R, (c1, c2) = shells[layer]
        hot, tip = lamp("trail", c1, 2.0, 0.5), lamp("tip", c2, 7.0, 1.0)
        core = lamp("heart", c2, 11.0)
        for i in range(46):  # the heart: short, white-hot threads
            u = rng.normal(size=3)
            u /= np.linalg.norm(u)
            wire([tuple(np.array(c0) + u * R * q) for q in (0.02, 0.12, rng.uniform(0.2, 0.34))], 0.012, core, radii=[1.4, 1.0, 0.2], res=1)
        K.halo_wall(c0[1] + 0.4, (c0[0], c0[2]), R * 0.60, c1, 0.30)
        ends = []
        n = 210
        for i in range(n):
            zz = 1 - 2 * (i + 0.5) / n
            rad = math.sqrt(1 - zz * zz)
            a = i * math.pi * (3 - math.sqrt(5))
            d = np.array([rad * math.cos(a), rad * math.sin(a), zz])
            r = R * rng.uniform(0.86, 1.04) * (1.0 if i % 3 else 0.62)
            t = np.linspace(0.16, 1, 16)
            pts = np.array(c0) + d * r * (1 - (1 - t[:, None]) ** 1.5) - np.array([0, 0, 0.42 * R]) * t[:, None] ** 2.4 * 0.7
            wire(pts, 0.013, hot, radii=np.linspace(0.25, 1.25, 16), res=1)
            ends.append(Vector(pts[-1]))
        swarm(ends, [0.026] * len(ends), tip, sub=2)
        wire([(c0[0] + 0.06 * math.sin(q * 5), c0[1], q * c0[2]) for q in np.linspace(0.25, 0.94, 18)], 0.012, hot, radii=np.linspace(0.1, 1, 18), res=1)
        point(c0, 700, c1, 0.6)
        point((c0[0] * 0.8, 2.5, 3.0), 90, c1, 0.6)


def shockwave(layer=None):
    """Shockwave: a ring of violet force stands open behind the winner, spun from hundreds of threads, slabs of the
    stage thrown up round it, and its pressure goes out over the black floor in ripples. Layers: "ring" (the great
    ring) and "floor" (the ripples)."""
    studio.world(0.07)
    fl, nt, p = bsdf("glassfloor", "#05040E", rough=0.05, coat=1.0, spec=0.9)
    _, sep = pos_sep(nt)
    d = mth(nt, "SQRT", mth(nt, "ADD", mth(nt, "POWER", sep.outputs[0], 2.0), mth(nt, "POWER", sep.outputs[1], 2.0)))
    fade = mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "DIVIDE", d, 6.0)), 0.0)
    bump(nt, p, mth(nt, "MULTIPLY", mth(nt, "SINE", mth(nt, "MULTIPLY", d, 11.0)), fade), 0.35, 0.08)
    C.floor(fl)
    _stage(key=0.8)
    rng = np.random.default_rng(101)
    on = layer == "ring"
    c = Vector((0.0, 1.35, 1.52))
    R = 1.98
    if on:
        for col, k, n, sp, th in (("#7A08F0", 1.1, 90, 0.24, 0.009), ("#C814FF", 2.4, 40, 0.09, 0.011), ("#FF9CF8", 8.0, 9, 0.02, 0.018)):
            m = lamp("ring" + col, col, k, 0.45)
            for _ in range(n):
                a0, span = rng.uniform(0, math.tau), rng.uniform(1.0, 4.5)
                r = R + abs(rng.normal()) * sp * (1 if rng.random() < 0.72 else -0.6)
                y = rng.normal() * 0.06
                t = np.linspace(0, 1, 60)
                wob = 0.02 * np.sin(t * rng.uniform(4, 12) + a0)
                wire([(c.x + (r + w + 0.10 * sp * 6 * q) * math.cos(a0 + span * q), c.y + y, c.z + (r + w + 0.10 * sp * 6 * q) * math.sin(a0 + span * q)) for q, w in zip(t, wob)], th, m, radii=np.sin(t * math.pi) + 0.03, res=1)
        K.halo_wall(1.9, (c.x, c.z), 2.45, "#4A06A0", 0.34, rays=0.8, seed=3.0, power=4.0)
        for a, dr in ((0.25, 0.1), (math.pi - 0.25, 0.1), (-0.5, 0.2), (math.pi + 0.5, 0.2), (1.2, 0.0), (2.2, 0.05)):  # where it tears the air
            K.halo_wall(1.2, (c.x + (R + dr) * math.cos(a), c.z + (R + dr) * math.sin(a)), 0.75, "#D010D0", 0.5, rays=0.4, seed=a)
        for _ in range(260):  # force thrown off outwards
            a = rng.uniform(0, math.tau)
            r0 = R + rng.uniform(0.12, 0.5)
            L = rng.exponential(0.32) + 0.08
            u = Vector((math.cos(a), 0, math.sin(a)))
            wire([c + u * r0, c + u * (r0 + L)], 0.010, lamp("ray", "#C020FF", 2.0, 0.4), radii=[1.0, 0.1], res=1)
        for a in np.arange(10) / 10 * math.tau:
            point(c + Vector((math.cos(a) * R, -0.35, math.sin(a) * R)), 15, "#8A18FF", 0.3)
    if layer == "floor":
        for i, (r, k) in enumerate(((1.32, 3.4), (1.62, 1.2), (1.95, 2.6), (2.75, 1.8), (3.7, 1.2), (4.9, 0.8))):
            bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.020, location=(0, 0, 0.012), major_segments=200)
            bpy.context.object.data.materials.append(lamp(f"wave{i}", "#B018FF", k, 0.6))
            bpy.ops.object.shade_smooth()
        for a in np.arange(9) / 9 * math.tau:
            point((2.3 * math.cos(a), 2.3 * math.sin(a), 0.35), 5, "#7A14FF", 0.3)
    slab, snt, sp_ = bsdf("slab", "#1A1430", 0.2, 0.35, coat=0.6)
    for i in range(64):
        a = rng.uniform(-0.45, math.pi + 0.45)
        r = R + rng.uniform(0.32, 1.2)
        K.put(K.rock_mesh(i, 1.0, sub=2), c + Vector((r * math.cos(a) * 1.08, rng.uniform(-0.6, 0.5), r * math.sin(a))), (rng.uniform(0.04, 0.15), rng.uniform(0.03, 0.08), rng.uniform(0.03, 0.11)), tuple(rng.uniform(0, 3, 3)), slab)


def circuit(layer=None):
    """Circuit Overload: the whole stage is a board. Blue-green current races in from the left and pink from the
    right, up the back wall and over the floor, and the two meet as an arc across the winner. Layers: "a" (left), "b"
    (right), "arc" (the discharge between the two coils)."""
    studio.world(0.06)
    board = studio.enamel("#050810", 0.10, "board")
    C.floor(board)
    bpy.ops.mesh.primitive_plane_add(size=24, location=(0, 3.4, 0), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(bsdf("wall", "#04060E", rough=0.55, spec=0.3)[0])
    _stage(key=0.75)
    rng = np.random.default_rng(104)
    sets = {"a": (-1, "#00A8F0", "#18F0F0"), "b": (1, "#FF0080", "#FF38B0")}
    pad, _, _ = bsdf("pad", "#7A86A8", 1.0, 0.25)
    for name, (s, c1, c2) in sets.items():
        on = layer == name
        m = lamp("trk" + name, c1, 2.0, 0.45) if on else off("trk" + name, c1)
        h = lamp("hot" + name, c2, 3.4, 0.6) if on else off("hot" + name, c2)
        for wall in (True, False):
            n = 21 if wall else 13
            for i in range(n):
                # From the outside edge: straight, a 45-degree step towards the middle, straight; no two cross.
                lane = (0.34 + i * 0.21) if wall else (-1.35 + i * 0.30)
                x0, x1 = 6.0, (2.55 - 0.055 * i) + rng.uniform(-0.2, 0.25)
                step = 0.55 + 0.05 * ((i * 7) % 5)
                xs = 3.6 + 0.09 * i
                end = max(x1 - step, 1.25 + (0.3 if wall else 0.0) * abs(i - n / 2) / n)
                rise = step * (1 if i > n * 0.42 else -1) * 0.6
                pts = [(x0, lane), (xs, lane), (xs - abs(rise), lane + rise), (end, lane + rise)]
                q = [(s * x, 3.36, z) if wall else (s * x, z, 0.02) for x, z in pts]
                wire(q, (0.026 if i % 4 else 0.044) if wall else 0.018, h if i % 4 == 0 else m, res=2)
                e = q[-1]
                cyl(e, 0.085, 0.04, pad, (math.pi / 2, 0, 0) if wall else (0, 0, 0), 32)
                cyl((e[0], e[1] - (0.02 if wall else 0), e[2] + (0 if wall else 0.02)), 0.045, 0.04, h, (math.pi / 2, 0, 0) if wall else (0, 0, 0), 24)
        for r_, k in ((1.30, 3.0), (1.62, 1.2), (2.25, 2.0)):  # rings round the winner, each side its own colour
            a0 = math.pi / 2 if s < 0 else -math.pi / 2
            wire([(r_ * math.cos(q), r_ * math.sin(q), 0.015) for q in np.linspace(a0 + 0.05, a0 + math.pi - 0.05, 70)], 0.022, lamp(f"ring{name}{r_}", c1, k) if on else off(f"ring{name}{r_}", c1), res=2)
        if on:
            K.halo_wall(3.3, (s * 2.9, 1.5), 1.6, c1, 0.06 if s < 0 else 0.035, power=2.0)
        # The coil it feeds: a finned pillar with a ball on top.
        x = s * 1.92
        body, _, _ = bsdf("coil" + name, "#20263C", 0.8, 0.28, coat=0.6)
        cyl((x, 1.0, 0.75), 0.11, 1.5, body)
        for k in range(9):
            cyl((x, 1.0, 0.25 + k * 0.15), 0.23 - 0.007 * k, 0.05, body, bevel=0.012)
            cyl((x, 1.0, 0.325 + k * 0.15), 0.135, 0.045, m)
        ball((x, 1.0, 1.72), 0.20, lamp("ball" + name, c1, 3.0, 0.6) if on or layer == "arc" else off("ball" + name, c1), 48)
        if on:
            for y, z in ((2.9, 0.9), (2.9, 2.3), (-0.6, 0.4), (1.2, 0.4)):
                point((s * 3.0, y, z), 11 if s < 0 else 7, c1, 0.4)
            point((s * 1.5, -0.6, 1.8), 9, c1, 0.4)
    if layer == "arc":
        K.halo_wall(1.6, (-1.92, 1.9), 0.55, "#0090E0", 1.0, rays=0.5)
        K.halo_wall(1.6, (1.92, 1.9), 0.55, "#E00080", 1.0, rays=0.5, seed=2.0)
        from shop_scenes import _arc

        r2 = np.random.default_rng(6)
        for k, (th, up) in enumerate(((0.030, 0.62), (0.020, 0.85), (0.018, 0.42), (0.012, 1.05))):
            a, mid, b = Vector((-1.92, 1.0, 1.9)), Vector((r2.uniform(-0.2, 0.2), 0.9, 1.95 + up)), Vector((1.92, 1.0, 1.9))
            left, right = _arc(a, mid, r2, 0.2), _arc(mid, b, r2, 0.2)
            wire(left + right[:4], th, lamp("al", "#48E0FF", 12.0, 0.8), res=2)
            wire(right[3:], th, lamp("ar", "#FF4CB4", 12.0, 0.8), res=2)
        for s, c in ((-1, "#20D8FF"), (1, "#FF2CA8")):
            for _ in range(5):
                a = Vector((s * 1.92, 1.0, 1.75))
                b = a + Vector((s * r2.uniform(-0.2, 1.3), r2.uniform(-0.3, 0.3), r2.uniform(0.2, 1.3)))
                pt = _arc(a, b, r2, 0.25, 4)
                wire(pt, 0.013, lamp("s" + c, c, 5.0, 0.5), radii=np.linspace(1.1, 0.2, len(pt)), res=1)
        point((0, 0.4, 2.6), 25, "#C0A0FF", 0.4)


# ================================================================================================= Captain's Calls

CALL_W = (102, 114, 96, 144)
CALL_TOP = ("#FFC23C", "#48D0FF", "#FF62AE", "#3CF09C")
CALL_LOOK = (("#F08C00", "#A85000", -4.0, 0.24), ("#00A0E4", "#045A98", 3.0, 0.72), ("#F0207E", "#9A0C4C", -3.0, 0.66), ("#06B864", "#046A3C", 3.0, 0.30))


def _round(w, h, r, n=10):
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in np.linspace(a0, a0 + 90, n)]
    return out


def call(i):
    def build(layer=None):
        """One of the Captain's calls: a thick enamel plate with a white edge and a tail, tipped a few degrees."""
        w, (c, deep, ang, tail) = CALL_W[i], CALL_LOOK[i]
        studio.world(0.55)
        U = 0.02
        rot = Matrix.Rotation(math.radians(-ang), 4, "Z")
        pw, ph = w - 9.0, 31.0
        tx = (tail - 0.5) * pw
        lean = -1 if tail < 0.5 else 1

        def shape(g):
            q = _round((pw + g) * U, (ph + g) * U, (9.0 + g / 2) * U)
            # The tail grows out of the lower edge.
            k = next(j for j, (x, y) in enumerate(q) if j >= 30)
            t = [((tx - 7 - g / 2) * U, -(ph + g) / 2 * U), ((tx + lean * 7) * U, -(ph / 2 + 7.5 + g * 0.6) * U), ((tx + 7 + g / 2) * U, -(ph + g) / 2 * U)]
            return q[:30] + t + q[30:]

        white, _, _ = bsdf("edge", "#FFFFFF", rough=0.16, coat=1.0)
        side, _, _ = bsdf("side", deep, rough=0.25, coat=0.6)
        face, nt, p = bsdf("face", c, rough=0.45, coat=0.5, coat_rough=0.35, spec=0.25, emit=c, emit_k=0.16)
        # Lit from its top edge down, as a glazed badge is.
        _, sep = pos_sep(nt)
        t_ = mth(nt, "ADD", 0.5, mth(nt, "DIVIDE", sep.outputs[2], 34 * U))
        nt.links.new(K.ramp(nt, [(0.0, c), (0.55, c), (0.80, CALL_TOP[i]), (1.0, "#FFFFFF")], t_), p.inputs["Emission Color"])
        nt.links.new(K.ramp(nt, [(0.0, "#303030"), (0.5, "#484848"), (0.80, "#8C8C8C"), (1.0, "#D0D0D0")], t_), p.inputs["Emission Strength"])
        for g, z0, z1, m, b, dy in ((3.4, 0.0, 0.10, side, 0.02, -2.6), (3.4, 0.06, 0.20, white, 0.03, 0.0), (-0.6, 0.18, 0.245, face, 0.022, 0.0)):
            ob = prism(shape(g), z0, z1, m, b)
            # Seen straight on by a camera along +y: the plate's flat faces the viewer.
            ob.matrix_world = Matrix.Translation((0, 0, dy * U + 3.2 * U)) @ Matrix.Rotation(math.pi / 2, 4, "X") @ rot
        studio.rig(scale=0.5, target=(0, 0, 0), key=0.55, rim=0.8, fill=0.35)
        studio.ortho_box((0, 0, w, 46), U, origin=(w / 2, 23), depth=10)

    return build


# ================================================================================================= the Neon Bolt pin


def pin(layer=None):
    """Neon Bolt (avatar accessory): an enamel pin. The bolt is split along its length into hot pink and electric blue
    glass, kept apart by a gold wire, in a raised pale-gold rim with real thickness."""
    studio.world(0.8)
    S = 0.02
    gold = shine.metal("rim", "#C8C0F0", "#1C1440", "#FFFFFF", 0.10, edge=0.8, crease=0.2, grain=0.0)
    out = [(x * S, y * S) for x, y in ((13, 46), (-24, -7), (-5, -7), (-13, -47), (25, 11), (6, 11), (22, 46))]
    cx, cy = (sum(p[j] for p in out) / len(out) for j in (0, 1))

    def grow(k):
        """The outline moved out by k along its edges' normals (a true rim, the same width all round)."""
        n, res = len(out), []
        for i in range(n):
            p0, p1, p2 = (Vector(out[(i + j) % n]) for j in (-1, 0, 1))
            a, b = (p1 - p0).normalized(), (p2 - p1).normalized()
            na, nb = Vector((a.y, -a.x)), Vector((b.y, -b.x))
            m = (na + nb).normalized()
            res.append(tuple(p1 + m * k / max(0.45, m.dot(na))))
        return res

    area2 = sum(out[i][0] * out[(i + 1) % 7][1] - out[(i + 1) % 7][0] * out[i][1] for i in range(7))
    s = 1 if area2 > 0 else -1
    turn = Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Rotation(math.radians(-9), 4, "Z")
    parts = [prism(grow(s * 0.054), 0.0, 0.26, gold, 0.05)]
    pink, _, _ = bsdf("pink", "#600060", rough=0.2, coat=0.6, coat_rough=0.05, spec=0.3, emit="#FF0090", emit_k=0.42)
    blue, _, _ = bsdf("blue", "#001A77", rough=0.2, coat=0.6, coat_rough=0.05, spec=0.3, emit="#0078FF", emit_k=0.42)
    inner = grow(-s * 0.018)
    # The glass, cut along a line from the top to the point: pink on its left, blue on its right.
    a, b = Vector((17.5 * S, 46 * S)), Vector((-13 * S, -47 * S))
    from mathutils.geometry import delaunay_2d_cdt

    n = len(inner)
    mids = [Vector(p) for p in inner]
    zig = [a, Vector((1.0 * S, 2 * S)) + Vector((-0.02, 0.1)), b]
    # Densely triangulate the outline and give each triangle its side's colour.
    pts = list(mids)
    xs = np.linspace(min(p[0] for p in inner), max(p[0] for p in inner), 60)
    ys = np.linspace(min(p[1] for p in inner), max(p[1] for p in inner), 110)
    pts += [Vector((x, y)) for x in xs for y in ys]
    v, _, f, _, _, _ = delaunay_2d_cdt(pts, [(i, (i + 1) % n) for i in range(n)], [list(range(n))], 1, 1e-6)
    side = lambda q: (a.x - b.x) * (q.y - b.y) - (a.y - b.y) * (q.x - b.x) > 0
    fm = [0 if side(sum((v[i] for i in t), Vector((0, 0))) / 3) else 1 for t in f]
    glass = meshw("glass", [(p.x, p.y, 0.285) for p in v], [tuple(t) if (v[t[1]] - v[t[0]]).cross(v[t[2]] - v[t[0]]) > 0 else tuple(t)[::-1] for t in f], mats=[pink, blue], fmat=fm)
    parts.append(glass)
    parts.append(wire([(a.x, a.y, 0.29), (b.x, b.y, 0.29)], 0.012, gold))
    # Lightning caught in the glass: a forked thread of light down each half.
    pinkv, bluev = lamp("vein.pink", "#FF9CE4", 4.0, 0.0), lamp("vein.blue", "#8CF0FF", 4.0, 0.0)
    for m_, thread in ((pinkv, ((11, 40), (4, 27), (6, 21), (-6, 8), (-4, 3), (-14, -4))), (pinkv, ((6, 21), (9, 12), (5, 4))), (pinkv, ((-6, 8), (-13, 2))), (bluev, ((19, 9), (12, 3), (13, -3), (4, -14), (5, -20), (-8, -40))), (bluev, ((4, -14), (-1, -13), (-3, -22))), (bluev, ((12, 3), (6, 1), (5, -6)))):
        parts.append(wire([(x * S, y * S, 0.293) for x, y in thread], 0.029 if len(thread) > 4 else 0.018, m_, radii=np.linspace(1, 0.35, len(thread))))
    for ob in parts:
        ob.matrix_world = turn @ ob.matrix_world
    studio.rig(scale=0.6, target=(0, 0, 0), key=0.45, rim=1.3, fill=0.45)
    studio.ortho_box((0, 0, 36, 48), 0.0445, origin=(18, 24), depth=10)


# ================================================================================================= Circuit Trace


def trace_tile(layer=None):
    """Circuit Trace (tile style): the game's own art sits in the middle, so the middle is a sunk plate of dark glass
    and everything happens round it: a dozen luminous glass keys on the rim, tracks running from each to the plate's
    lit edge, blue-green on one side and pink on the other, in a bevelled metal case."""
    studio.world(0.35)
    U = 0.02
    P = lambda x, y, z=0.0: Vector((x * U, -z * U, -y * U))
    face = Matrix.Rotation(math.pi / 2, 4, "X")

    def slab(outline, z0, z1, m, b=0.0, at=(0, 0)):
        ob = prism([(x * U, y * U) for x, y in outline], z0 * U, z1 * U, m, b * U)
        ob.matrix_world = Matrix.Translation(P(*at)) @ face
        return ob

    case, _, _ = bsdf("case", "#4A5A8C", 1.0, 0.26)
    board, nt, p = bsdf("board", "#050A24", rough=0.5, coat=0.5, coat_rough=0.25, spec=0.2)
    plate, _, _ = bsdf("plate", "#04203A", rough=0.30, coat=0.5, coat_rough=0.3, emit="#0088D8", emit_k=0.10)
    slab(_round(84, 84, 18, 16), -4, 0, board)
    ring = _round(81.5, 81.5, 16.8, 20)
    wire([P(x, y, 1.0) for x, y in ring], 2.1 * U, case, closed=True, res=6)
    cy, pk = lamp("cy", "#10E0FF", 5.0), lamp("pk", "#FF1C9C", 5.0)
    slab(_round(55, 55, 12, 14), 0, 2.6, case, 0.8)
    slab(_round(51, 51, 10.4, 14), 1.0, 2.9, plate, 0.3)
    q = _round(52.6, 52.6, 11, 24)
    left = [t for t in q if t[0] + t[1] * 0.25 <= 0]
    for side, m in ((-1, cy), (1, pk)):
        half = [(x, y) for x, y in _round(52.6, 52.6, 11, 24)]
        half = [t for t in half if (t[0] > 0) == (side > 0)]
        half.sort(key=lambda t: math.atan2(t[1], t[0] * side))
        wire([P(x, y, 3.0) for x, y in half], 0.55 * U, m, res=3)
    keys = [(-34, -15), (-34, 0), (-34, 15), (34, -15), (34, 0), (34, 15), (-15, -34), (0, -34), (15, -34), (-15, 34), (0, 34), (15, 34)]
    kc = {s: bsdf(f"key{s}", c, rough=0.08, coat=1.0, coat_rough=0.02, emit=e, emit_k=0.95, glow=0.2)[0] for s, c, e in ((-1, "#006CA0", "#00B4F0"), (1, "#A00058", "#FF0890"))}
    for x, y in keys:
        s = -1 if x + 0.01 * y <= 0 else 1
        m = cy if s < 0 else pk
        slab(_round(9.4, 9.4, 2.8, 8), 0, 1.6, case, 0.4, (x, y))
        slab(_round(7.6, 7.6, 2.2, 8), 1.2, 3.4, kc[s], 0.8, (x, y))
        side_ = abs(x) > abs(y)
        sg = math.copysign(1, x if side_ else y)
        for o in (-1.9, 1.9):  # two tracks from the key to the plate
            a, b = 29.3, 26.6
            pts = [(sg * a, y + o), (sg * b, y + o)] if side_ else [(x + o, sg * a), (x + o, sg * b)]
            wire([P(u, v, 0.6) for u, v in pts], 0.42 * U, m, res=2)
    # Between the keys: tracks that leave the plate, step at 45 degrees and end on a pad in the corners.
    for sx in (-1, 1):
        for sy in (-1, 1):
            m = cy if sx < 0 else pk
            for (x0, y0), (x1, y1), (x2, y2) in (((23, 27), (24.5, 28.5), (24.5, 35)), ((26.5, 23), (28, 24.5), (35, 24.5)), ((25.4, 25.4), (31, 31), (32.2, 32.2)), ((7.5, 27), (7.5, 31), (7.5, 37)), ((27, 7.5), (31, 7.5), (37, 7.5))):
                wire([P(sx * a, sy * b, 0.6) for a, b in ((x0, y0), (x1, y1), (x2, y2))], 0.42 * U, m, res=2)
                slab([(1.5 * math.cos(t), 1.5 * math.sin(t)) for t in np.arange(20) / 20 * math.tau], 0, 1.4, case, 0.2, (sx * x2, sy * y2))
                slab([(0.8 * math.cos(t), 0.8 * math.sin(t)) for t in np.arange(16) / 16 * math.tau], 1.2, 1.7, m, 0.0, (sx * x2, sy * y2))
    # Fine tracks between them all, stepping round the keys, so the board reads as wired edge to edge.
    for sx in (-1, 1):
        for sy in (-1, 1):
            m = cy if sx < 0 else pk
            for pts in (((28.5, 21), (31, 23.4), (38.6, 23.4)), ((21, 28.5), (23.4, 31), (23.4, 38.6)), ((28.0, 29.8), (33.2, 35.0)), ((29.8, 28.0), (35.0, 33.2)), ((28, 3.8), (29.6, 5.4), (29.6, 9.6), (28, 11.2)), ((3.8, 28), (5.4, 29.6), (9.6, 29.6), (11.2, 28)), ((39.2, 6.0), (39.2, 9.2)), ((6.0, 39.2), (9.2, 39.2)), ((39.2, 21), (39.2, 27.5), (36.5, 31.5)), ((21, 39.2), (27.5, 39.2), (31.5, 36.5))):
                wire([P(sx * a, sy * b, 0.4) for a, b in pts], 0.26 * U, m, res=2)
    studio.rig(scale=0.9, target=(0, 0, 0), key=0.45, rim=0.9, fill=0.15)
    studio.ortho_box((-42, -42, 84, 84), U, origin=(0, 0), depth=10)


# ================================================================================================= Twin currents


def koi_back(layer=None):
    """Twin currents (new, F, a card back): two silver koi circling each other in red lacquer, every scale its own
    piece, water inlaid in silver line round them. Turned upside down it is the same card, as a back should be."""
    studio.world(0.5)
    U = 0.02
    P = lambda x, y, z=0.0: Vector((x * U, -z * U, -y * U))  # card units, 84 x 118, the middle at 0; y down
    face = Matrix.Rotation(math.pi / 2, 4, "X")
    lacq, nt, p = bsdf("lacquer", "#E00418", rough=0.10, coat=1.0, coat_rough=0.02, spec=0.8, emit="#FF0818", emit_k=0.10)
    deep, _, _ = bsdf("deep", "#16030A", rough=0.6, coat=0.0, spec=0.15)  # flat: a gloss would mirror the lamps' edges
    ag, _, _ = bsdf("silver", "#F0F5FF", 1.0, 0.10, coat=0.6)
    dk, _, _ = bsdf("silver.dark", "#5C6888", 1.0, 0.22)
    ink, _, _ = bsdf("ink", "#14060A", rough=0.6, coat=0.0, spec=0.15)
    field, _, _ = bsdf("field", "#120206", rough=0.4, coat=0.3, spec=0.2)

    def plate(outline, z0, z1, m, b=0.0):
        ob = prism([(x * U, y * U) for x, y in outline], z0 * U, z1 * U, m, b * U)
        ob.matrix_world = face
        return ob

    plate([(-45, -62), (45, -62), (45, 62), (-45, 62)], -3, 0, ink)
    plate(_round(75.5, 109.5, 5.5, 12), -1, 1.0, deep, 0.3)
    wire([P(x, y, 1.3) for x, y in _round(76.5, 110.5, 6, 14)], 1.0 * U, ag, closed=True, res=4)
    wire([P(x, y, 1.3) for x, y in _round(71.5, 105.5, 4.5, 14)], 0.45 * U, ag, closed=True, res=3)
    # Waves in low relief over the whole ground: rows of three-ring fans, red on red.
    for r in range(-1, 15):
        for c in range(-1, 8):
            x, y = -36 + c * 12 + (6 if r % 2 else 0), -50 + r * 7.4
            if abs(x) > 35 or abs(y) > 51 or math.hypot(x, y) < 38.0:
                continue
            for q in (6.0, 4.0, 2.0):
                pts = [(x + q * math.cos(a), y - q * math.sin(a)) for a in np.linspace(0.12, math.pi - 0.12, 14)]
                pts = [t for t in pts if abs(t[0]) < 34.4 and abs(t[1]) < 51.4]
                if len(pts) > 3:
                    wire([P(*t, 1.0) for t in pts], 0.72 * U, lacq, res=2)
    disc = lambda r, z0, z1, m, b=0.3: plate([(r * math.cos(t), r * math.sin(t)) for t in np.arange(120) / 120 * math.tau], z0, z1, m, b)
    disc(37.0, 0, 1.9, ag, 0.5)
    disc(35.8, 1.0, 2.2, field, 0.2)
    # The currents: spiral lines of silver laid into the lacquer.
    for k in range(2):
        for j, off_ in enumerate((0.0, 0.17, 0.34, 1.35, 1.52, 2.0, 2.3)):
            pts = []
            for t in np.linspace(0, 1, 70):
                a = k * math.pi + off_ + 0.55 + t * 2.6
                r = 4.5 + 30.0 * t ** (0.9 + 0.08 * j)
                pts.append(P(r * math.cos(a), r * math.sin(a), 2.25))
            wire(pts, (0.9 if j in (1, 3) else 0.5) * U, lacq if j != 2 else dk, radii=np.sin(np.linspace(0.05, math.pi - 0.05, 70)) + 0.1, res=2)
    scale_me = K.lathe([(0.0, 0.34), (0.55, 0.28), (0.88, 0.12), (1.0, 0.0)], ag, seg=20).data
    for ob in [o for o in bpy.data.objects if o.data == scale_me]:
        bpy.data.objects.remove(ob)

    def fish(half):
        """A koi along an arc about the middle, drawn once and turned half a circle for its twin."""
        turn_ = Matrix.Rotation(half * math.pi, 4, "Y") @ Matrix.Scale(1.17, 4)
        R0 = 19.2
        a_of = lambda t: math.radians(-128 + 212 * t)  # the head at t 0
        rad = lambda t: R0 + 1.6 * math.sin(t * math.pi * 1.9) + 3.2 * t * t
        cen = lambda t: np.array([rad(t) * math.cos(a_of(t)), rad(t) * math.sin(a_of(t))])
        wid = lambda t: float(np.interp(t, [0, 0.04, 0.12, 0.25, 0.42, 0.62, 0.8, 0.9, 1.0], [2.6, 6.2, 10.6, 14.2, 14.6, 10.8, 6.2, 4.4, 4.2]))

        def frame(t):
            a, b = cen(max(t - 0.004, 0)), cen(min(t + 0.004, 1))
            d = (b - a) / np.linalg.norm(b - a)
            return d, np.array([-d[1], d[0]])

        def at_(t, s, lift=0.0):
            d, n = frame(t)
            w = wid(t)
            c = cen(t) + n * s * w / 2
            return P(c[0], c[1], 2.2 + math.sqrt(max(0, 1 - s * s)) * w * 0.40 + lift)

        ts = np.linspace(0, 1, 90)
        ss = np.sin(np.linspace(-math.pi / 2, math.pi / 2, 21))
        G = np.array([[at_(t, s) for s in ss] for t in ts])
        obs = [grid_mesh("body", G[..., 0], G[..., 1], G[..., 2], dk)]
        # Scales, from the tail forward, so each lies over the one behind it.
        rows = 30
        for i in range(rows):
            t = 0.93 - i / (rows - 1) * 0.74
            w = wid(t)
            m = 4 if i % 2 else 5
            for j in range(m):
                s = (j - (m - 1) / 2) / 2.65
                p0, p1 = at_(t, s, 0.12), at_(t + 0.012, s, 0.12)
                d = (p1 - p0).normalized()
                e = (at_(t, s + 0.05, 0.12) - at_(t, s - 0.05, 0.12)).normalized()
                n = d.cross(e)
                n = -n if n.y > 0 else n
                r = max(1.05, w * 0.135) * U
                M = Matrix((e, d, n)).transposed().to_4x4()
                M = Matrix.Translation(p0) @ M @ Matrix.Rotation(math.radians(-11), 4, "X") @ Matrix.Diagonal((r, r * 1.18, r * 1.3, 1))
                ob = link(bpy.data.objects.new("scale", scale_me))
                ob.matrix_world = M
                obs.append(ob)
        # The head: smooth, its gill line, eyes, barbels.
        for s in (-0.74, 0.74):
            obs.append(ball(at_(0.075, s, 0.25), 1.05 * U, ag, 24))
            obs.append(ball(at_(0.072, s * 1.03, 0.75), 0.68 * U, ink, 20))
            b0 = at_(0.012, s * 0.8)
            d, n = frame(0.0)
            q = [np.array(cen(0.012)) + n * s * 1.4 - d * (4.6 * u) + n * s * (3.4 * math.sin(u * 2.4)) for u in np.linspace(0, 1, 12)]
            obs.append(wire([P(c[0], c[1], 3.0) for c in q], 0.34 * U, ag, radii=np.linspace(1, 0.25, 12), res=2))
        obs.append(wire([at_(0.165 - 0.035 * (1 - (s / 0.96) ** 2), s, 0.35) for s in np.linspace(-0.96, 0.96, 26)], 0.45 * U, ag, res=2))
        obs.append(wire([at_(0.012 + 0.012 * abs(s), s, 0.1) for s in np.linspace(-0.7, 0.7, 10)], 0.3 * U, ink, res=2))

        def fin(t, s, ang, L, spread, n, curl=0.0, z=1.6):
            """A fan of rays with skin between them."""
            d, nn = frame(t)
            c = cen(t) + nn * s * wid(t) / 2 * 0.72
            base = math.atan2(d[1], d[0])
            rays = []
            for i in range(n):
                f = i / (n - 1) - 0.5
                a = base + math.radians(ang) + f * math.radians(spread)
                l = L * (1 - 0.55 * abs(f + 0.1) ** 1.4)
                pts = []
                for u in np.linspace(0, 1, 12):
                    aa = a + curl * u * u
                    pts.append(c + np.array([math.cos(aa), math.sin(aa)]) * l * u)
                rays.append(pts)
            G = np.array([[P(q[0], q[1], z + 0.9 + 0.5 * math.sin(k / 11 * 3)) for k, q in enumerate(r)] for r in rays])
            obs.append(grid_mesh("skin", G[..., 0], G[..., 1], G[..., 2], dk))
            for r in rays:
                obs.append(wire([P(q[0], q[1], z + 1.2 + 0.5 * math.sin(k / 11 * 3)) for k, q in enumerate(r)], 0.30 * U, ag, radii=np.linspace(1.1, 0.4, 12), res=1))

        fin(0.24, 1, 52, 13.0, 62, 9, 0.35)
        fin(0.24, -1, -52, 11.0, 58, 9, -0.35)
        fin(0.60, 1, 42, 7.5, 44, 6, 0.3)
        fin(0.60, -1, -42, 6.5, 44, 6, -0.3)
        fin(0.985, 0.2, 26, 16.0, 40, 8, 0.45, 2.0)
        fin(0.985, -0.2, -20, 13.5, 40, 8, -0.2, 2.0)
        ridge = [at_(t, 0.0, 0.3 + 1.7 * math.sin(math.pi * (t - 0.28) / 0.34)) for t in np.linspace(0.28, 0.62, 24)]  # the back fin
        obs.append(wire(ridge, 0.75 * U, ag, radii=np.sin(np.linspace(0.1, math.pi - 0.1, 24)) + 0.15, res=3))
        for ob in obs:
            ob.matrix_world = turn_ @ ob.matrix_world

    fish(0)
    fish(1)
    # A pearl between them, and a lotus bud at each end.
    ball(P(0, 0, 2.6), 3.0 * U, bsdf("pearl", "#FFF2F0", rough=0.14, coat=1.0, sheen=0.4)[0], 48)
    wire([P(4.2 * math.cos(a), 4.2 * math.sin(a), 2.3) for a in np.linspace(0, math.tau, 40, endpoint=False)], 0.45 * U, ag, closed=True)
    for s in (-1, 1):
        for k in range(-2, 3):
            a = math.radians(90 + k * 27)
            L = 7.6 - abs(k) * 0.9
            c = np.array([0.0, s * 41.0])
            tip = c + np.array([math.cos(a) * L, -s * -1 * math.sin(a) * L * 1.0])
            sd = np.array([-(tip - c)[1], (tip - c)[0]]) / L
            o = [c + sd * 0.2, (c + tip) / 2 + sd * 1.7, tip, (c + tip) / 2 - sd * 1.7]
            plate([(q[0], -q[1]) for q in o], 1.0, 2.4 - 0.2 * abs(k), ag if k % 2 == 0 else dk, 0.5)
    studio.rig(scale=1.1, target=(0, 0, 0), key=1.15, rim=1.4, fill=0.4)
    studio.ortho_box((-42, -59, 84, 118), U, origin=(0, 0), depth=10)


# ================================================================================================= the list

# piece: (scene, width px, height px, see-through ground, light layers, how it is developed: K.develop)
PIECES = {
    "cel5.spotlight": (spotlight, 720, 450, False, ["a", "b"], {"bloom": 0.45, "start": 0.9, "sat": 1.08, "clarity": 0.2, "pop": 0.5}),
    "cel5.fireworks": (fireworks, 720, 450, False, ["a", "b", "c"], {"bloom": 0.5, "start": 0.8, "sat": 1.15, "clarity": 0.2, "pop": 0.4}),
    "cel5.shockwave": (shockwave, 720, 450, False, ["ring", "floor"], {"bloom": 0.6, "start": 0.7, "sat": 1.15, "clarity": 0.2, "pop": 0.4}),
    "cel5.circuit": (circuit, 720, 450, False, ["a", "b", "arc"], {"bloom": 0.5, "start": 0.8, "sat": 1.15, "clarity": 0.25, "pop": 0.45}),
    **{f"emote6.call-{i}": (call(i), CALL_W[i] * 3, 138, True, [], {"bloom": 0.0, "sat": 1.15, "clarity": 0.0, "pop": 0.25}) for i in range(4)},
    "acc5.bolt": (pin, 108, 144, True, [], {"ev": 0.0, "sat": 1.25, "bloom": 0.42, "start": 0.7, "deep": 1.35, "clarity": 0.3, "pop": 0.6, "spread": (0.02, 0.06, 0.12)}),
    "tile5.circuit": (trace_tile, 270, 270, False, [], {"bloom": 0.6, "start": 0.7, "sat": 1.2, "clarity": 0.3, "pop": 0.45}),
    "card-back.twin-currents": (koi_back, 336, 472, False, [], {"bloom": 0.2, "start": 0.9, "sat": 1.15, "clarity": 0.4, "pop": 0.5}),
}


def render(name, samples, scale=1.0, layer=None):
    from PIL import Image

    fn, w, h, clear, _, look = PIECES[name]
    studio.reset(round(w * scale), round(h * scale), samples=samples, transparent=clear)
    C.AVATAR_CENTRE, C.AVATAR_R = (360.0 * scale, 222.0 * scale), 54.0 * scale  # the mount is solved in pixels
    fn(layer)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "piece.png"
        studio.DEVELOP = lambda raw: shine.develop(raw, **look)  # the shine pass (25 Dec 2026)
        try:
            studio.render(png)
            img = Image.open(png)
            img.load()
        finally:
            studio.DEVELOP = None
        return img.convert("RGBA" if clear else "RGB")


def webp(img, quality):
    out = io.BytesIO()
    img.save(out, "WEBP", quality=quality, method=6, alpha_quality=90)
    return out.getvalue()


def main():
    import render_all
    from PIL import Image, ImageChops

    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opt = lambda k, d=None: next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{k}=")), d)
    check, out = "--check" in sys.argv, opt("out")
    asked, scale = opt("samples"), float(opt("scale", 1))
    MASTERS.mkdir(parents=True, exist_ok=True)
    failed = []
    for name in args or list(PIECES):
        samples = int(asked) if asked else samples_of(name)
        base = render(name, samples, scale)
        for layer, img in [(None, base)] + [(ly, ImageChops.subtract(render(name, samples, scale, ly), base)) for ly in PIECES[name][4]]:
            key = f"{name}.{layer}" if layer else name
            if out:
                img.save(Path(out) / f"{key}.png")
                continue
            if check:
                ok, why = render_all.same(Image.open(io.BytesIO(webp(img, 92))), Image.open(master(key)))
                print(f"{key}: {'ok' if ok else 'DIFFERS'} ({why})", flush=True)
                failed += [] if ok else [key]
                continue
            master(key).write_bytes(webp(img, 92))
            data = webp(img, 72 if layer else 86)
            (PUBLISHED / f"{published_name(key)}.webp").write_bytes(data)
            print(f"{key}: {len(data) / 1024:.1f} KB", flush=True)
    if check:
        print("shop_objects --check: " + ("FAIL " + ", ".join(failed) if failed else "every piece renders as its master"))
        sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
